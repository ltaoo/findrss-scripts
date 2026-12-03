import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// 固定生产运行时，升级时同时运行脚本夹具测试和 Workers 构建检查。
const revision = "c199adb0130d13988eacc438e9c01921b5d5cb1a";
const root = fileURLToPath(new URL("../.runtime/", import.meta.url));
const runtime = root + "findrss-worker";
const run = (command, args, cwd = runtime) => execFileSync(command, args, { cwd, stdio: "inherit" });
mkdirSync(root, { recursive: true });
if (!existsSync(runtime + "/.git")) {
  run("git", ["clone", "--no-checkout", "https://github.com/ltaoo/findrss-worker.git", runtime], root);
}
run("git", ["checkout", "--detach", revision]);
const patches = ["douyin-hj", "debug-version", "inline-cookies", "core-module", "debug-url", "browser-session", "tcp-obs-fold", "fetch-timeout", "debug-timing", "browser-enabled", "response-headers", "example-name", "fetch-body-timeout", "fetch-rate-limit", "instagram-headers", "media-resolver", "get", "sites"]
  .map(name => fileURLToPath(new URL("./patches/" + name + ".patch", import.meta.url)));
// 巡检保留旧运行时：仅重建补丁管理的文件，避免新版补丁叠加到旧补丁而失败。
for (const patch of patches) if (!readFileSync(patch, "utf8").trim()) throw new Error("运行时补丁为空：" + patch);
const managed = [...new Set(patches.flatMap(path => [...readFileSync(path, "utf8").matchAll(/^--- a\/(.+)$/gm)].map(match => match[1])))];
run("git", ["restore", "--source=" + revision, "--worktree", "--", ...managed]);
for (const patch of patches) run("git", ["apply", patch]);
writeFileSync(runtime + "/server/infra/script_get.js", "export function script_get_source() { return " + JSON.stringify(readFileSync(new URL("./runtime/get_util.js", import.meta.url), "utf8")) + "; }\n");
const site_directory = new URL("../sites/", import.meta.url);
const site_sources = Object.fromEntries(readdirSync(site_directory).filter(name => name.endsWith(".js")).sort().map(name => ["@findrss/sites/" + name.slice(0, -3), readFileSync(new URL(name, site_directory), "utf8")]));
writeFileSync(runtime + "/server/infra/script_sites.js", "const sources = " + JSON.stringify(site_sources) + "; export function script_site_source(name) { return Object.hasOwn(sources, name) ? sources[name] : null; }\n");
const catalogs = Object.fromEntries(["iqiyi", "vqq", "youku"].map(name => ["@findrss/catalog/" + name, readFileSync(new URL("../rss/" + name + ".js", import.meta.url), "utf8")]));
writeFileSync(runtime + "/server/infra/script_catalog.js", "const sources = " + JSON.stringify(catalogs) + "; export function script_catalog_source(name) { return Object.hasOwn(sources, name) ? sources[name] : null; }\n");
for (const file of ["get_session.js", "get_output.js", "get_crypto.js", "hongguo_signing.js", "hongguo_sm3.js", "youku_environment.js"]) writeFileSync(runtime + "/server/infra/" + file, readFileSync(new URL("./runtime/" + file, import.meta.url)));
const lock = readFileSync(runtime + "/package-lock.json", "utf8");
const stamp = runtime + "/node_modules/.findrss-runtime-lock";
if (!existsSync(stamp) || readFileSync(stamp, "utf8") !== lock) {
  run("npm", ["ci", "--omit=dev", "--no-audit", "--no-fund"]);
  writeFileSync(stamp, lock);
}
