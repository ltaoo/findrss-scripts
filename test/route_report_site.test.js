import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

for (const with_assets of [true, false]) test(`Pages 仅打包公开报告，图标和响应详情可选：${with_assets}`, async t => {
  const root = await mkdtemp(join(tmpdir(), "findrss-report-site-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "reports"));
  const files = ["index.html", "routes.json", "routes.md"];
  for (const file of [...files, "cookie-sync-setup.json"]) {
    await writeFile(join(root, "reports", file), file);
  }
  const directories = ["icons", "responses", "details"];
  if (with_assets) for (const directory of directories) {
    await mkdir(join(root, "reports", directory, "nested"), { recursive: true });
    await writeFile(join(root, "reports", directory, "nested/example.json"), directory);
  }
  if (with_assets) await writeFile(join(root, "reports/responses/nested/untrusted page.html"), "<script>alert(1)</script>");
  const workflow = await readFile(new URL("../.github/workflows/scripts.yml", import.meta.url), "utf8");
  assert.doesNotMatch(workflow, /publish_route_reports|contents: write/);
  const command = workflow.match(/      - name: Prepare report site\n[\s\S]*?        run: \|\n((?:          [^\n]*\n)+)/)?.[1];
  assert.ok(command, "Pages packaging step must exist");
  execFileSync("bash", ["-e", "-c", command], { cwd: root, env: { ...process.env, RUNNER_TEMP: root }, stdio: "pipe" });
  const site = join(root, "route-report-site");
  assert.deepEqual((await readdir(site)).sort(), [...files, ...(with_assets ? directories : [])].sort());
  for (const file of files) assert.equal(await readFile(join(site, file), "utf8"), file);
  if (with_assets) for (const directory of directories) {
    const suffix = directory === "responses" ? ".txt" : "";
    assert.equal(await readFile(join(site, directory, "nested/example.json" + suffix), "utf8"), directory);
  }
  if (with_assets) {
    assert.deepEqual((await readdir(join(site, "responses/nested"))).sort(), ["example.json.txt", "untrusted page.html.txt"]);
    assert.equal(await readFile(join(site, "responses/nested/untrusted page.html.txt"), "utf8"), "<script>alert(1)</script>");
    assert.equal(await readFile(join(root, "reports/responses/nested/untrusted page.html"), "utf8"), "<script>alert(1)</script>");
  }
});
