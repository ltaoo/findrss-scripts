import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { compile_script_module } from "findrss-worker/server/infra/script_sandbox.js";
import { script_names } from "./support/script_sources.js";

test("五类脚本均可独立加载，只依赖宿主 SDK，不引入其他脚本或平台模块", async () => {
  const sdk = new Set(["@findrss/core", "@findrss/util", "@findrss/get"]);
  const files = ["rss", "hot", "clip", "detect", "get"].flatMap(kind =>
    script_names(kind).map(name => kind + "/" + name));
  const bundled = await build({
    absWorkingDir: fileURLToPath(new URL("../", import.meta.url)),
    entryPoints: files, outbase: ".", outdir: "dist/standalone-check",
    bundle: true, write: false, format: "esm", platform: "neutral",
    plugins: [{ name: "host-sdk-only", setup(builder) {
      builder.onResolve({ filter: /.*/ }, args => {
        if (args.kind === "entry-point") return;
        assert.ok(sdk.has(args.path), args.importer + " 引入了非宿主模块：" + args.path);
        return { path: args.path, external: true };
      });
    } }],
  });
  assert.equal(bundled.outputFiles.length, files.length);
});

test("宿主拒绝加载 Site、目录模块和其他脚本路径", async () => {
  for (const name of ["@findrss/sites/bilibili", "@findrss/catalog/iqiyi", "../rss/vqq.js"]) {
    const compiled = await compile_script_module('import { Model } from "' + name + '";export const route={path:"/test",name:"test",handler(){return Model;}};');
    assert.match(compiled.error, /不支持导入模块/);
  }
});
