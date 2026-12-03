import assert from "node:assert/strict";
import { read_script } from "./script_sources.js";
import { compile_script_module, execute_script } from "findrss-worker/server/infra/script_sandbox.js";

export async function run_get(stem, url, fetch_impl, config = {}, options = {}) {
  const source = read_script("get/" + stem + ".js"), compiled = await compile_script_module(source);
  assert.equal(compiled.error, "", stem);
  const original = globalThis.fetch;
  globalThis.fetch = fetch_impl;
  try {
    const result = await execute_script(source, { ...compiled.metadata, config }, null, { method: "GET", pathname: "/" + stem + "/get", query: { url }, params: {}, env: options.env }, [], "", null, undefined, options.navigate);
    return JSON.parse(result.output);
  } finally { globalThis.fetch = original; }
}
