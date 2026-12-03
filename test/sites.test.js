import assert from "node:assert/strict";
import test from "node:test";
import { read_script, script_names } from "./support/script_sources.js";
import { compile_script_module, execute_script } from "findrss-worker/server/infra/script_sandbox.js";

async function run_site(source) {
  const script = source + '\nexport const kind="rss";export const route={path:"/site-test",name:"Site test",handler:run};';
  const compiled = await compile_script_module(script);
  assert.equal(compiled.error, "");
  return JSON.parse((await execute_script(script, compiled.metadata)).output);
}

test("所有类型的入口通过 Site 采集，路由层不再直接发请求或解析页面", () => {
  for (const kind of ["rss", "hot", "clip", "detect", "get"]) for (const name of script_names(kind)) {
    const source = read_script(kind + "/" + name);
    assert.match(source, /from ["']@findrss\/sites\/[a-z0-9_]+["']/, kind + "/" + name);
    assert.match(source, /new [A-Za-z0-9]+Site\(ctx\)/, kind + "/" + name);
    assert.doesNotMatch(source, /\b(?:utils|ctx)\.(?:request_text|request_json|fetchText|puppeteer|document_nodes)\b/, kind + "/" + name);
    assert.doesNotMatch(source, /@findrss\/catalog\//, kind + "/" + name);
  }
});

test("Site 模块只能导入已注册的本地来源，拒绝未知模块和目录穿越", async () => {
  for (const name of ["missing", "../server/private", "github.js"]) {
    const compiled = await compile_script_module('import { Site } from "@findrss/sites/' + name + '";export const route={path:"/test",name:"test",handler(){return Site;}};');
    assert.match(compiled.error, /不支持导入模块/);
  }
});

test("同一沙箱里的 GithubSite 实例各自使用自己的请求参数", async t => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async url => {
    requests.push(url);
    const id = new URL(url).pathname;
    return new Response('<feed><entry><id>' + id + '</id><title>release</title><link href="https://github.com' + id + '"/><content>notes</content></entry></feed>');
  });
  const result = await run_site(`import { GithubSite } from "@findrss/sites/github";
async function run(ctx) {
  const a = new GithubSite({...ctx,params:{org:"alpha",pro:"one"}});
  const b = new GithubSite({...ctx,params:{org:"beta",pro:"two"}});
  const results = await Promise.all([a.releases(),b.releases()]);
  return {title:"Sites",link:"https://github.com",items:results.map(result=>result.data.items[0])};
}`);
  assert.deepEqual(result.items.map(item => item.id), ["/alpha/one/releases.atom", "/beta/two/releases.atom"]);
  assert.equal(requests.length, 2);
});

test("小说站点共用采集模型，多个 Site 并行时不会串用站点配置", async t => {
  t.mock.method(globalThis, "fetch", async url => new Response('<meta property="og:novel:book_name" content="' + new URL(url).hostname + '"><div class="catalog"><div><ul><li><a href="/chapter/1.html">第一章</a></li></ul></div></div><ul id="chapterList"><li><a href="/chapter/1.html">第一章</a></li></ul>'));
  const result = await run_site(`import { Site0xsSite } from "@findrss/sites/site_0xs";import { Site96dushuSite } from "@findrss/sites/site_96dushu";
async function run(ctx) {
  const a = new Site0xsSite({...ctx,params:{category:"1",book_id:"123"}});
  const b = new Site96dushuSite({...ctx,params:{book_id:"456"}});
  const results = await Promise.all([a.chapters(),b.chapters()]);
  return {title:"Sites",link:"https://example.com",items:results.map(result=>({id:result.data.id,title:result.data.title,link:result.data.link}))};
}`);
  assert.deepEqual(result.items.map(item => item.id), ["0xs:book:123", "96dushu:book:456"]);
  assert.deepEqual(result.items.map(item => new URL(item.link).hostname), ["www.0xs.net", "www.96dushu.com"]);
});

test("调用同平台的其他 Site 方法不会取得其他脚本的 Cookie 权限", async t => {
  const { WorkerCookieAccess } = await import("../worker/cookies.js");
  for (const required of [true, false]) {
    let calls = 0;
    t.mock.method(globalThis, "fetch", async (url, options) => {
      calls++;
      assert.equal(new Headers(options.headers).has("Cookie"), false);
      return new Response("public");
    });
    const source = `import { BilibiliSite } from "@findrss/sites/bilibili";
export const kind="rss";export const permissions={cookies:[]};
export const route={path:"/scope",name:"scope",handler:async ctx=>{
 const fetched=await new BilibiliSite(ctx).request_text("https://api.bilibili.com/x/web-interface/view?bvid=BV17x411w7KC",{}, {permission:"account_0",required:${required}});
 if(fetched.error)return fetched;
 return {title:"public",link:"https://www.bilibili.com",items:[{id:"1",title:"public",link:"https://www.bilibili.com",content:fetched.data}]};
}};`;
    const compiled = await compile_script_module(source);
    assert.equal(compiled.error, "");
    const access = new WorkerCookieAccess({ permissions: compiled.metadata.permissions,
      cookies: () => [{ name: "SESSDATA", value: "cross-script-fixture", domain: ".bilibili.com", path: "/", secure: true }], assert_grant() {} });
    const operation = execute_script(source, compiled.metadata, null, undefined, [], "", access);
    if (required) { await assert.rejects(operation, /Cookie|权限|permission/i); assert.equal(calls, 0); }
    else { const result = await operation; assert.equal(calls, 1); assert.doesNotMatch(result.output, /cross-script-fixture/); }
  }
});
