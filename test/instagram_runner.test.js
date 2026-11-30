import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import scripts from "../dist/scripts.js";
import { api_route_cases } from "../worker/catalog.js";

test("InstaBox 排除 Instagram，runner 匿名执行真实脚本并合并成功或失败报告", async t => {
  const root = await mkdtemp(join(tmpdir(), "findrss-instagram-runner-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const directory of ["scripts", "assets", "worker"]) {
    await cp(new URL("../" + directory, import.meta.url), join(root, directory), { recursive: true });
  }
  for (const directory of ["node_modules", ".runtime"]) {
    await symlink(new URL("../" + directory, import.meta.url), join(root, directory));
  }
  await mkdir(join(root, "dist"));
  await mkdir(join(root, ".github"));
  await writeFile(join(root, "package.json"), '{"type":"module"}');
  const instagram = scripts.find(script => script.file === "rss/instagram.js");
  const other = { file: "hot/example.js", metadata: { kind: "hot", version: "1.0.0", platform: { name: "Example" },
    routes: [{ path: "/example", example: "/example", route_index: 0 }] } };
  const catalog = [other, instagram];
  await writeFile(join(root, "dist/scripts.js"), "export default " + JSON.stringify(catalog));
  await writeFile(join(root, "dist/routes.json"), JSON.stringify(api_route_cases(catalog)));
  const config = Object.fromEntries(api_route_cases(catalog).map(entry => [entry.format + " " + entry.path, { example: entry.example }]));
  await writeFile(join(root, ".github/route-checks.json"), JSON.stringify(config));
  await cp(new URL("./fixtures/instagram_profile.json", import.meta.url), join(root, "instagram.json"));
  await writeFile(join(root, ".dev.vars"), "ACCESS_TOKEN=private-local-token\nSCRIPT_COOKIES=private-local-cookies\n");
  await writeFile(join(root, "fetch.js"), `import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
globalThis.fetch = async (url, options) => {
  if (process.env.RUNNER_TEST === "1") {
    assert.equal(typeof url, "string");
    assert.ok(url.startsWith("https://www.instagram.com/"), "runner must execute the script on this host");
    assert.equal(options.headers.Cookie, undefined);
    assert.equal(options.headers.Authorization, undefined);
    if (url.endsWith("/graphql/query")) return new Response(readFileSync("instagram.json"));
    return new Response(process.env.FAIL_INSTAGRAM ? "<html>Login</html>" : '["LSD",[],{"token":"anonymous-lsd"}]');
  }
  assert.ok(!url.pathname.includes("instagram"), "InstaBox must not inspect Instagram");
  const feed = { kind: "hot_rank", title: "Example", link: "https://example.com", entries: [
    { id: "1", title: "Post", link: "https://example.com/1", rank: null, pinned: false, heat: { value: null, unit: "", text: "" } }
  ] };
  return url.pathname.startsWith("/debug/")
    ? Response.json({ status: 200, phase: "ok", elapsed_ms: 1, request: {}, lines: [], upstream_requests: [], script: { file: "hot/example.js" } })
    : Response.json(feed, { headers: { "X-FindRSS-Script": "hot/example.js", "X-FindRSS-Route": "0" } });
};`);
  const run = (args, env = {}) => spawnSync(process.execPath, ["--import",
    fileURLToPath(new URL("./support/worker_runtime.js", import.meta.url)), "--import", "./fetch.js", "scripts/check_routes.js", ...args], {
    cwd: root, encoding: "utf8", timeout: 15000,
    env: { ...process.env, CHECK_BASE_URL: "https://inspection.example", CHECK_ACCESS_TOKEN: "private-check-token",
      ROUTE_CHECK_CONFIG: ".github/route-checks.json", ROUTE_CHECK_CASES: "{}", GITHUB_STEP_SUMMARY: "",
      GITHUB_OUTPUT: join(root, "outputs"), ...env },
  });
  const read_report = async () => JSON.parse(await readFile(join(root, "reports/routes.json"), "utf8"));
  const excluded = run(["--exclude-instagram", "--release"]);
  assert.equal(excluded.status, 0, excluded.stdout + excluded.stderr);
  const previous = await read_report();
  assert.equal(previous.total, 1);
  assert.deepEqual(previous.results.map(entry => entry.file), [other.file]);
  const other_result = previous.results[0];
  const artifact = await readFile(join(root, "reports/responses", other_result.output_file), "utf8");
  const diagnostic = await readFile(join(root, "reports/details", other_result.detail_file), "utf8");

  // 同一脚本的旧结果及产物必须被替换，其他脚本的产物必须保留。
  previous.results.push({ file: instagram.file, path: "/api/rss/instagram/:username", output_valid: false, error: "stale failure" });
  await writeFile(join(root, "reports/routes.json"), JSON.stringify(previous));
  await mkdir(join(root, "reports/responses/api/rss/instagram"), { recursive: true });
  const stale = join(root, "reports/responses/api/rss/instagram/stale.json");
  await writeFile(stale, "stale response");
  for (const fail of [false, true]) {
    await writeFile(join(root, "outputs"), "");
    const checked = run(["--instagram", "--release"], { RUNNER_TEST: "1", ...(fail ? { FAIL_INSTAGRAM: "1" } : {}) });
    assert.equal(checked.status, fail ? 1 : 0, checked.stdout + checked.stderr);
    assert.equal(await readFile(join(root, "outputs"), "utf8"), "report_ready=true\n");
    const report = await read_report();
    assert.equal(report.mode, "release");
    assert.deepEqual([report.total, report.passed, report.failed], fail ? [2, 1, 1] : [2, 2, 0]);
    assert.deepEqual(report.results.find(entry => entry.file === other.file), other_result);
    assert.equal(await readFile(join(root, "reports/responses", other_result.output_file), "utf8"), artifact);
    assert.equal(await readFile(join(root, "reports/details", other_result.detail_file), "utf8"), diagnostic);
    await assert.rejects(readFile(stale), { code: "ENOENT" });
    const result = report.results.find(entry => entry.file === instagram.file);
    assert.equal(result.output_valid, !fail);
    const detail = JSON.parse(await readFile(join(root, "reports/details", result.detail_file), "utf8"));
    assert.ok(detail.debug.upstream_requests.every(trace => trace.credentials.source === "none"));
    assert.doesNotMatch(JSON.stringify(detail), /private-local|private-check|anonymous-lsd/);
    if (fail) {
      assert.equal(result.code, "UPSTREAM_INVALID_RESPONSE");
      assert.equal(result.output_file, undefined);
    } else {
      const feed = JSON.parse(await readFile(join(root, "reports/responses", result.output_file), "utf8"));
      assert.ok(feed.items.length > 0);
    }
    for (const file of ["routes.md", "README.md", "index.html"]) {
      const content = await readFile(join(root, "reports", file), "utf8");
      assert.match(content, /instagram/i);
      assert.match(content, /example/i);
      assert.doesNotMatch(content, /stale failure/);
    }
  }
  const completed = await readFile(join(root, "reports/routes.json"), "utf8");
  await writeFile(join(root, "outputs"), "");
  const invalid = run(["--instagram"], { RUNNER_TEST: "1", ROUTE_CHECK_CASES: '{"rss_json /unknown":{}}' });
  assert.equal(invalid.status, 1);
  assert.equal(await readFile(join(root, "outputs"), "utf8"), "");
  assert.equal(await readFile(join(root, "reports/routes.json"), "utf8"), completed);
});
