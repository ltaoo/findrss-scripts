import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { access, cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

for (const { mode, base, args } of [
  { mode: "release", base: "https://scripts.example", args: [] },
  { mode: "dev", base: "", args: ["--local"] },
  { mode: "dev", base: "http://localhost:8081", args: [] },
]) test(`巡检入口读取配置、保存失败报告及环境，重新渲染沿用产物 prefix：${mode} ${base}`, async t => {
  const root = await mkdtemp(join(tmpdir(), "findrss-report-generation-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await cp(new URL("../scripts/", import.meta.url), join(root, "scripts"), { recursive: true });
  await cp(new URL("../assets/", import.meta.url), join(root, "assets"), { recursive: true });
  await symlink(new URL("../node_modules/", import.meta.url), join(root, "node_modules"));
  await symlink(new URL("../.runtime/", import.meta.url), join(root, ".runtime"));
  await symlink(new URL("../worker/", import.meta.url), join(root, "worker"));
  await mkdir(join(root, "dist"));
  await mkdir(join(root, ".github"));
  await writeFile(join(root, ".github/route-checks.json"), JSON.stringify({
    "hot /api/hot/passed": [{ name: "账号一", example: "/configured/one" }, { name: "账号二", example: "/configured/two" }],
    "hot /api/hot/failed": [{ example: "/unused" }],
  }));
  await mkdir(join(root, "reports/icons"), { recursive: true });
  await mkdir(join(root, "reports/responses"), { recursive: true });
  await mkdir(join(root, "reports/details"), { recursive: true });
  const old_results = ["routes.json", "routes.md", "README.md", "index.html", "icons/stale.svg", "responses/stale.json", "details/stale.json"];
  for (const file of old_results) await writeFile(join(root, "reports", file), "old result");
  await writeFile(join(root, "reports/cookie-sync-setup.json"), "private setup");
  await writeFile(join(root, "package.json"), '{"type":"module"}');
  const file = "hot/example.js";
  const icon = '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h24v24H0z"/></svg>';
  await writeFile(join(root, "dist/scripts.js"), "export default " + JSON.stringify([
    { file, source: "private-source", metadata: { kind: "hot", version: "2.3.4", platform: { name: "Example", icon }, config: "private-config",
      routes: ["passed", "failed"].map((name, route_index) => ({ path: "/" + name, example: "/" + name, example_name: "默认 " + name, route_index })) } },
  ]));
  await writeFile(join(root, "dist/routes.json"), JSON.stringify(["passed", "failed"].map((name, route_index) => ({
    file, format: "hot", path: "/api/hot/" + name, example: "/api/hot/" + name, example_name: "默认 " + name, route_index,
  }))));
  await writeFile(join(root, "fetch.js"), `import assert from "node:assert/strict";
import { existsSync } from "node:fs";
globalThis.fetch = async url => {
  for (const file of ${JSON.stringify(old_results.filter(file => file !== "index.html"))}) assert.equal(existsSync("reports/" + file), false, file + " must be removed before requests");
  assert.equal(existsSync("reports/index.html"), true, "keep the report file watched by local dev");
  if (url.pathname.startsWith("/debug/")) return Response.json({ status: url.pathname.endsWith("failed") ? 503 : 200,
    script: { file: "hot/example.js", route_index: 0 }, phase: "ok", elapsed_ms: 10, request: {}, lines: [], upstream_requests: [],
    timing: { elapsed_ms: 10, stages: [{ name: "脚本执行", started_ms: 0, duration_ms: 10 }], operations: [] } },
    { status: url.pathname.endsWith("failed") ? 503 : 200 });
  return url.pathname.endsWith("failed")
    ? new Response("Unavailable", { status: 503 })
    : !["/api/hot/passed", "/configured/one", "/configured/two"].includes(url.pathname) ? new Response("Unexpected request", { status: 400 })
    : Response.json({ kind: "hot_rank", title: "Example", link: "https://example.com", entries: [
      { id: "1", title: "Article", link: "https://example.com/1", rank: null, pinned: false, heat: { value: null, unit: "", text: "" } }
    ] }, { headers: { "X-FindRSS-Script": "hot/example.js", "X-FindRSS-Route": "0" } });
};`);
  assert.throws(() => execFileSync(process.execPath, ["--import", "./fetch.js", "scripts/check_routes.js", ...args], {
    cwd: root, env: { ...process.env, CHECK_BASE_URL: base, ROUTE_CHECK_CONFIG: ".github/route-checks.json",
      ROUTE_CHECK_CASES: JSON.stringify({ "hot /api/hot/failed": { name: "失败账号", example: "/configured/failed" } }), GITHUB_STEP_SUMMARY: "" },
    stdio: "pipe",
  }), error => error.status === 1);
  const report = JSON.parse(await readFile(join(root, "reports/routes.json"), "utf8"));
  assert.equal(report.mode, mode);
  assert.deepEqual([report.total, report.passed, report.failed], [2, 1, 1]);
  const passed = report.results.find(result => result.output_valid);
  assert.deepEqual(passed.samples.map(sample => sample.example), ["/api/hot/passed", "/configured/one", "/configured/two"]);
  assert.deepEqual(passed.samples.map(sample => sample.name), ["默认 passed", "账号一", "账号二"]);
  const failed = report.results.find(result => !result.output_valid);
  assert.deepEqual(failed.samples.map(sample => [sample.name, sample.example]), [
    ["默认 failed", "/api/hot/failed"], ["失败账号", "/configured/failed"],
  ]);
  assert.deepEqual(report.scripts, [{ file, version: "2.3.4", platform: { name: "Example", icon } }]);
  assert.deepEqual(await readdir(join(root, "reports/icons")), ["script-0.svg"]);
  assert.equal(await readFile(join(root, "reports/icons/script-0.svg"), "utf8"), icon);
  const markdown = await readFile(join(root, "reports/README.md"), "utf8");
  assert.equal(await readFile(join(root, "reports/routes.md"), "utf8"), markdown);
  assert.match(markdown, /版本：2\.3\.4/);
  assert.match(markdown, /HTTP 503/);
  assert.match(markdown, /账号一/);
  assert.match(markdown, /失败账号/);
  const html = await readFile(join(root, "reports/index.html"), "utf8");
  assert.equal(await readFile(join(root, "dist/report-assets/index.html"), "utf8"), html);
  assert.match(html, /版本：2\.3\.4/);
  assert.match(html, /data:image\/svg\+xml;base64,/);
  assert.match(html, /脚本市场 \(Script Market\)/);
  assert.match(html, /data-n="open-example"[^>]*>账号一<\/button>/);
  assert.match(html, /data-n="open-example"[^>]*>失败账号<\/button>/);
  assert.doesNotMatch(html, /private-source/);
  assert.doesNotMatch(html, /private-config/);
  assert.equal([...html.matchAll(/<a data-n="artifact-link"/g)].length, 3);
  assert.equal([...html.matchAll(/<a data-n="detail-link"/g)].length, 5);
  const page_data = JSON.parse(html.match(/<script data-n="market-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  const defaults = page_data.scripts[0].inspection_rows.map(row => row.request.examples.find(example => example.source === "script"));
  assert.deepEqual(defaults.map(example => [example.name, example.ok]), [["默认 failed", false], ["默认 passed", true]]);
  for (const sample of [...passed.samples, ...failed.samples]) {
    const detail = JSON.parse(await readFile(join(root, "reports/details", sample.detail_file), "utf8"));
    assert.equal(detail.debug.elapsed_ms, 10);
    assert.equal(detail.inspection.output_valid, sample.output_valid);
    assert.equal(detail.inspection.name, sample.name);
    assert.equal(await readFile(join(root, "dist/report-assets/details", sample.detail_file), "utf8"), await readFile(join(root, "reports/details", sample.detail_file), "utf8"));
    if (sample.output_file) assert.equal(await readFile(join(root, "dist/report-assets/responses", sample.output_file), "utf8"), await readFile(join(root, "reports/responses", sample.output_file), "utf8"));
  }
  assert.match(html, /responses\/configured\/one.json/);
  assert.equal([...html.matchAll(/<button data-n="inspect-script"/g)].length, 1);
  assert.equal([...html.matchAll(/<tr data-n="example-result"/g)].length, 5);
  const prefix = mode === "dev" ? "./" : "https://ltaoo.github.io/findrss-scripts/";
  const artifact = html.match(/<a data-n="artifact-link"[^>]*href="([^"]+)"/)[1];
  assert.equal(artifact, prefix + "responses/api/hot/passed.json" + (mode === "dev" ? "" : ".txt"));
  const detail_links = [...html.matchAll(/<a data-n="detail-link"[^>]*href="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(detail_links.sort(), ["api/hot/passed", "api/hot/failed", "configured/failed", "configured/one", "configured/two"]
    .map(path => prefix + "details/" + path + ".json").sort());
  assert.ok(markdown.includes('src="' + prefix + 'icons/script-0.svg"'));
  if (mode === "dev") {
    assert.ok(await readFile(join(root, "reports", artifact), "utf8"));
    for (const link of detail_links) assert.ok(JSON.parse(await readFile(join(root, "reports", link), "utf8")).debug);
  }
  execFileSync(process.execPath, ["scripts/render_route_report.js"], { cwd: root, stdio: "pipe" });
  assert.equal(await readFile(join(root, "reports/index.html"), "utf8"), html);
  await writeFile(join(root, ".github/route-checks.json"), "invalid json");
  assert.throws(() => execFileSync(process.execPath, ["scripts/check_routes.js", ...args], {
    cwd: root, env: { ...process.env, CHECK_BASE_URL: base, ROUTE_CHECK_CONFIG: ".github/route-checks.json" }, stdio: "pipe",
  }), error => error.status === 1);
  for (const file of ["routes.json", "routes.md", "README.md", "icons", "responses", "details"]) {
    await assert.rejects(access(join(root, "reports", file)), { code: "ENOENT" });
  }
  assert.equal(await readFile(join(root, "reports/index.html"), "utf8"), html);
  assert.equal(await readFile(join(root, "reports/cookie-sync-setup.json"), "utf8"), "private setup");
});

test("--local --kind=get 仅请求并报告 Get，过滤其他类型和其配置样本", async t => {
  const root = await mkdtemp(join(tmpdir(), "findrss-get-only-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await cp(new URL("../scripts/", import.meta.url), join(root, "scripts"), { recursive: true });
  await cp(new URL("../assets/", import.meta.url), join(root, "assets"), { recursive: true });
  for (const name of ["node_modules", ".runtime", "worker"]) await symlink(new URL("../" + name + "/", import.meta.url), join(root, name));
  await mkdir(join(root, "dist"));
  await mkdir(join(root, ".github"));
  await writeFile(join(root, "package.json"), '{"type":"module"}');
  const scripts = ["get", "rss"].map(kind => ({ file: kind + "/example.js", metadata: { kind, version: "1.0.0", platform: { name: kind, icon: "" },
    routes: [{ path: "/" + kind, example: "/" + kind, route_index: 0, name: kind }] } }));
  await writeFile(join(root, "dist/scripts.js"), "export default " + JSON.stringify(scripts));
  await writeFile(join(root, "dist/routes.json"), JSON.stringify(scripts.map(script => ({ file: script.file, kind: script.metadata.kind,
    format: script.metadata.kind === "rss" ? "rss_json" : "get", path: "/api/" + script.metadata.kind + "/example", example: "/api/" + script.metadata.kind + "/example", route_index: 0 }))));
  await writeFile(join(root, ".github/route-checks.json"), JSON.stringify({ "rss_json /api/rss/example": [{ example: "/rss-must-not-run" }] }));
  await writeFile(join(root, "fetch.js"), `import assert from "node:assert/strict";
globalThis.fetch = async url => {
  assert.equal(url.origin, "http://127.0.0.1:8801");
  assert.ok(url.pathname === "/api/get/example" || url.pathname === "/debug/api/get/example", "不得请求其他脚本：" + url.pathname);
  return new Response("unavailable", { status: 503 });
};`);
  assert.throws(() => execFileSync(process.execPath, ["--import", "./fetch.js", "scripts/check_routes.js", "--local", "--kind=get"], {
    cwd: root, env: { ...process.env, CHECK_BASE_URL: "", ROUTE_CHECK_CASES: "", CHECK_ACCESS_TOKEN: "" }, stdio: "pipe",
  }), error => error.status === 1);
  const report = JSON.parse(await readFile(join(root, "reports/routes.json"), "utf8"));
  assert.deepEqual(report.scope, { kind: "get" });
  assert.equal(report.base, "http://127.0.0.1:8801");
  assert.equal(report.total, 1);
  assert.equal(report.results[0].file, "get/example.js");
  assert.deepEqual(report.scripts.map(script => script.file), ["get/example.js"]);
  const html = await readFile(join(root, "reports/index.html"), "utf8");
  assert.doesNotMatch(html, /rss\/example\.js/);
  assert.match(html, /id="tab-get"[^>]*aria-selected="true"/);
  execFileSync(process.execPath, ["scripts/render_route_report.js"], { cwd: root, stdio: "pipe" });
  assert.equal(await readFile(join(root, "reports/index.html"), "utf8"), html);
});
