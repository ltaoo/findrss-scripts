import { readFile, mkdir, rm, writeFile, appendFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import scripts from "../dist/scripts.js";

import { check_routes } from "./route_checks.js";
import { create_progress, render_report } from "./route_report.js";
import { render_report_html } from "./render_route_report.js";
import { route_report_model } from "./route_report_model.js";
import { sync_report_assets } from "./sync_report_assets.js";
import {
  LOCAL_BASE_URL,
  is_loopback_url,
  local_access_token,
  local_route_config,
} from "./check_routes_env.js";

const output_dir = fileURLToPath(
  new URL("../reports/responses/", import.meta.url),
);
const icon_dir = fileURLToPath(new URL("../reports/icons/", import.meta.url));
const details_dir = fileURLToPath(new URL("../reports/details/", import.meta.url));
const instagram_only = process.argv.includes("--instagram");
const exclude_instagram = process.argv.includes("--exclude-instagram");
const kind = process.argv.find(argument => argument.startsWith("--kind="))?.slice("--kind=".length);
assert.ok(!instagram_only || !exclude_instagram, "不能同时仅检查和排除 Instagram");
assert.ok(kind === undefined || ["rss", "hot", "clip", "detect", "get"].includes(kind), "未知巡检类型：" + kind);
assert.ok(!kind || !instagram_only, "不能同时指定 --kind 和 --instagram");
const previous = instagram_only
  ? JSON.parse(await readFile(new URL("../reports/routes.json", import.meta.url), "utf8"))
  : null;
if (instagram_only) assert.ok(Array.isArray(previous?.results), "待合并的巡检报告缺少 results");
await Promise.all(
  (instagram_only ? [] : [
    "routes.json",
    "routes.md",
    "README.md",
    "responses",
    "details",
    "icons",
  ]).map((name) =>
    rm(new URL("../reports/" + name, import.meta.url), {
      recursive: true,
      force: true,
    }),
  ),
);

const local = process.argv.includes("--local");
const base = instagram_only ? LOCAL_BASE_URL : process.env.CHECK_BASE_URL || (local ? LOCAL_BASE_URL : "");
if (!base || !/^https?:\/\//.test(base)) {
  throw new Error(
    "请设置 CHECK_BASE_URL 为 Worker URL，或使用 npm run check:local 连接本地 " +
      LOCAL_BASE_URL,
  );
}
const token =
  instagram_only ? "" : process.env.CHECK_ACCESS_TOKEN ||
  (await local_access_token(base, new URL("../.dev.vars", import.meta.url)));
const all_cases = JSON.parse(
  await readFile(new URL("../dist/routes.json", import.meta.url), "utf8"),
);
const cases = all_cases.filter(entry => (!kind || entry.kind === kind) && (instagram_only ? entry.file === "rss/instagram.js"
  : !exclude_instagram || entry.file !== "rss/instagram.js"));
assert.ok(cases.length, "没有可巡检的路由");
const config = JSON.parse(
  await readFile(
    process.env.ROUTE_CHECK_CONFIG ||
      new URL("../.github/route-checks.json", import.meta.url),
    "utf8",
  ),
);
const overrides = JSON.parse(process.env.ROUTE_CHECK_CASES || "{}");
for (const value of [config, overrides]) {
  assert.ok(
    value && typeof value === "object" && !Array.isArray(value),
    "巡检配置必须是对象",
  );
}
const private_config = await local_route_config(base, new URL("../.github/route-checks.local.json", import.meta.url));
const configuration = { ...config };
for (const [key, value] of Object.entries(private_config)) configuration[key] = Array.isArray(value) && Array.isArray(configuration[key]) ? [...configuration[key], ...value] : value;
Object.assign(configuration, overrides);
const known = new Set(all_cases.map(entry => entry.format + " " + entry.path));
for (const key of Object.keys(configuration)) assert.ok(known.has(key), "巡检覆盖配置引用了未知路由：" + key);
const selected = new Set(cases.map(entry => entry.format + " " + entry.path));
const route_config = Object.fromEntries(Object.entries(configuration).filter(([key]) => selected.has(key)));
const runner = instagram_only ? (await import("../worker/index.js")).default : null;
if (instagram_only) {
  await Promise.all(["responses", "details"].map(directory =>
    rm(new URL("../reports/" + directory + "/api/rss/instagram", import.meta.url), { recursive: true, force: true })));
}
await mkdir(output_dir, { recursive: true });
const progress = create_progress();
let report;
try {
  report = await check_routes(
    base,
    cases,
    route_config,
    {
      token,
      output_dir,
      details_dir,
      ...(runner ? { fetch_impl: (url, options) => runner.fetch(new Request(url, options), {}) } : {}),
      on_start: progress.start,
      on_result: progress.finish,
      on_wait: (entry, milliseconds) => console.log(`等待 ${Math.ceil(milliseconds / 1000)} 秒后检查 ${entry.example}`),
    },
  );
} finally {
  await progress.close();
}
if (previous) {
  report.results = [...previous.results.filter(entry => entry.file !== "rss/instagram.js"), ...report.results]
    .sort((a, b) => (a.file + a.path).localeCompare(b.file + b.path));
  report.total = report.results.length;
  report.passed = report.results.filter(entry => entry.output_valid).length;
  report.failed = report.total - report.passed;
}
report.mode = previous?.mode || (!process.argv.includes("--release") && (local || is_loopback_url(base)) ? "dev" : "release");
report.base = new URL(base).origin;
report.route_config = Object.fromEntries(Object.entries(configuration).filter(([key]) => selected.has(key)));
if (kind) report.scope = { kind };
const catalog = kind ? scripts.filter(script => script.metadata.kind === kind) : scripts;
report.scripts = catalog.map(({ file, metadata }) => ({
  file,
  version: metadata.version,
  platform: metadata.platform,
}));
for (const group of route_report_model(report).groups) {
  if (!group.icon) {
    continue;
  }
  const destination = join(icon_dir, group.icon_file.slice("icons/".length));
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, group.icon);
}
const markdown = render_report(report);
await mkdir(new URL("../reports/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../reports/routes.json", import.meta.url),
  JSON.stringify(report, null, 2) + "\n",
);
await writeFile(new URL("../reports/routes.md", import.meta.url), markdown);
await writeFile(new URL("../reports/README.md", import.meta.url), markdown);
await writeFile(
  new URL("../reports/index.html", import.meta.url),
  render_report_html(report, catalog, configuration),
);
await sync_report_assets();
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, markdown);
}
if (instagram_only && process.env.GITHUB_OUTPUT) {
  await appendFile(process.env.GITHUB_OUTPUT, "report_ready=true\n");
}
console.log(`路由巡检：${report.passed}/${report.total} 通过`);
if (report.failed) {
  process.exitCode = 1;
}
