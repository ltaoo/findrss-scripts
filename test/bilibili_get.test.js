import assert from "node:assert/strict";
import test from "node:test";
import { read_script } from "./support/script_sources.js";
import { compile_script_module, execute_script } from "findrss-worker/server/infra/script_sandbox.js";
import { WorkerCookieAccess } from "../worker/cookies.js";
import { check_output } from "../scripts/route_checks.js";
import worker from "../worker/index.js";

const source = read_script("get/bilibili.js");
const compiled = await compile_script_module(source);
assert.equal(compiled.error, "");
const url = "https://www.bilibili.com/video/BV17x411w7KC/";
const video = { bvid: "BV17x411w7KC", aid: 170001, title: '测试视频 {"title"}', desc: "视频简介", pubdate: 1720000000, owner: { mid: 123, name: "UP 主", face: "https://i0.hdslb.com/face.jpg" }, stat: { view: 1234 }, pic: "https://i0.hdslb.com/cover.jpg", pages: [
  { page: 1, cid: 279786, part: "第一段", duration: 199 }, { page: 2, cid: 275431, part: "第二段", duration: 205 },
] };
const page = (video_data = video, p = 1) => '<script>window.__INITIAL_STATE__=' + JSON.stringify({ videoData: video_data, p }) + ';(function(){})();</script>';
const dash = { quality: 80, support_formats: [{ quality: 80, new_description: "1080P 高清" }], dash: {
  video: [{ id: 80, baseUrl: "https://cdn.example/video.m4s", mimeType: "video/mp4", width: 1920, height: 1080, codecid: 7 },
    { id: 64, base_url: "https://cdn.example/video720.m4s", mime_type: "video/mp4", height: 720, codecid: 7 }],
  audio: [{ id: 30280, baseUrl: "https://cdn.example/audio.m4s", mimeType: "audio/mp4", bandwidth: 192000 }],
} };
const run = async (link = url, cookies = []) => {
  const access = new WorkerCookieAccess({ permissions: compiled.metadata.permissions, cookies: () => cookies, assert_grant() {} });
  return JSON.parse((await execute_script(source, compiled.metadata, null, {
    method: "GET", pathname: "/bilibili/get", params: {}, query: { url: link },
  }, [], "", access)).output);
};

test("B 站先访问视频页，再按分 P CID 请求 DASH，匿名返回可下载请求头", async t => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (target, options) => {
    calls.push(target);
    assert.equal(new Headers(options.headers).has("Cookie"), false);
    if (calls.length === 1) { assert.equal(target, url + "?p=2"); return new Response(page()); }
    const endpoint = new URL(target);
    assert.equal(endpoint.pathname, "/x/player/playurl");
    assert.deepEqual(Object.fromEntries(endpoint.searchParams), { otype: "json", fnver: "0", fnval: "4048", qn: "80", bvid: video.bvid, cid: "275431" });
    return Response.json({ code: 0, data: dash });
  });
  const result = await run(url + "?p=2&share_source=copy_web");
  assert.equal(calls.length, 2);
  assert.equal(result.kind, "get");
  assert.equal(result.schema_version, 1);
  assert.equal(result.content.platform_id, "bilibili");
  assert.equal(result.content.publish_time, 1720000000000);
  assert.equal(result.account.id, "bilibili:123");
  assert.equal(result.account.nickname, "UP 主");
  assert.equal(result.content.metadata.page, 2);
  assert.equal(result.content.metadata.cid, "275431");
  assert.equal(result.content_details[0].data.duration, 205);
  assert.equal(result.content.title, video.title + " · 第二段");
  assert.equal(result.content.source_url, url + "?p=2");
  assert.equal(result.content_details[0].data.variants[0].quality, "1080P 高清");
  assert.deepEqual(result.resources.map(info => [info.resource.kind, info.resource.metadata.has_video, info.resource.metadata.has_audio]), [
    ["video/mp4", 1, 0], ["video/mp4", 1, 0], ["audio/mp4", 0, 1], ["image/jpeg", 0, 0],
  ]);
  assert.ok(result.resources.slice(0, -1).every(info => info.endpoints[0].headers.referer === result.content.source_url && info.endpoints[0].headers["user-agent"].includes("Chrome")));
  check_output({ format: "get", source_host: "www.bilibili.com" }, result);
});

test("B 站 av 链接兼容缺少初始数据的页面，通过 view 接口查询视频", async t => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async target => {
    calls.push(target);
    if (calls.length === 1) return new Response("<html></html>");
    if (calls.length === 2) {
      assert.equal(target, "https://api.bilibili.com/x/web-interface/view?aid=170001");
      return Response.json({ code: 0, data: video });
    }
    return Response.json({ code: 0, data: dash });
  });
  const result = await run("https://www.bilibili.com/video/av170001");
  assert.equal(calls.length, 3);
  assert.equal(result.content.id, "bilibili:" + video.bvid + "-279786");
  assert.equal(result.content.source_url, url);
});

test("B 站 b23 短链跟随重定向，从页面保留分 P", async t => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async target => {
    calls.push(target);
    if (target === "https://b23.tv/example") return new Response(null, { status: 302, headers: { Location: url + "?p=2" } });
    if (target.startsWith(url)) return new Response(page(video, 2));
    assert.equal(new URL(target).searchParams.get("cid"), "275431");
    return Response.json({ code: 0, data: dash });
  });
  const result = await run("https://b23.tv/example");
  assert.equal(calls.length, 3);
  assert.equal(result.content.source_url, url + "?p=2");
});

test("B 站已授权 Cookie 仅发送给页面和 API，不出现在媒体结果", async t => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (target, options) => {
    calls.push(target);
    assert.match(new Headers(options.headers).get("Cookie"), /SESSDATA=private-bilibili/);
    return target.startsWith(url) ? new Response(page()) : Response.json({ code: 0, data: dash });
  });
  const result = await run(url, [{ name: "SESSDATA", value: "private-bilibili", domain: ".bilibili.com", path: "/", secure: true }]);
  assert.equal(calls.length, 2);
  assert.doesNotMatch(JSON.stringify(result), /private-bilibili|SESSDATA/);
});

test("B 站 durl 多段按原顺序完整返回，不丢弃较小分段", async t => {
  t.mock.method(globalThis, "fetch", async target => target.startsWith(url) ? new Response(page()) : Response.json({ code: 0, data: {
    format: "flv720", quality: 64, durl: [{ url: "https://cdn.example/1.flv", size: 900 }, { url: "https://cdn.example/2.flv", size: 100 }],
  } }));
  const result = await run();
  assert.deepEqual(result.resources.slice(0, -1).map(info => [info.resource.metadata.segment, info.resource.metadata.segments, info.resource.kind, info.resource.metadata.has_audio]), [[1, 2, "video/x-flv", 1], [2, 2, "video/x-flv", 1]]);
});

test("B 站非法链接和分 P 在出网前拒绝，错视频、缺失 CID、接口及格式错误报错", async t => {
  t.mock.method(globalThis, "fetch", () => assert.fail("非法参数不得出网"));
  for (const link of ["", "https://bilibili.com.evil/video/BV17x411w7KC", "https://user@www.bilibili.com/video/BV17x411w7KC", "https://www.bilibili.com/video/BVbad", url + "?p=0", url + "?p=-1", url + "?p=1.5"]) {
    await assert.rejects(run(link), /B 站|分 P/);
  }
  for (const [html, api, link, error] of [
    [page({ ...video, bvid: "BV1xx411c7mD" }), {}, url, /ID 不匹配/],
    [page(), {}, url + "?p=3", /不存在第 3 P/],
    [page({ ...video, pages: [{ page: 1, cid: 9007199254740992 }] }), {}, url, /CID/],
    [page(), { code: -10403, message: "地区限制" }, url, /地区限制/],
    [page(), { code: 0, data: { dash: { audio: dash.dash.audio } } }, url, /未返回可用视频地址/],
    [page(), { code: 0, data: { dash: { video: [{ ...dash.dash.video[0], baseUrl: "https://secret@cdn.example/video" }] } } }, url, /无凭据/],
  ]) {
    t.mock.method(globalThis, "fetch", async target => target.startsWith(url) ? new Response(html) : Response.json(api));
    await assert.rejects(run(link), error);
  }
  t.mock.method(globalThis, "fetch", async () => new Response("failed", { status: 503 }));
  await assert.rejects(run(), /503/);
});

test("B 站 Get 在 Worker 支持 GET/POST 和路由别名", async t => {
  t.mock.method(globalThis, "fetch", async target => target.startsWith(url) ? new Response(page()) : Response.json({ code: 0, data: dash }));
  for (const prefix of ["/api/get", "/get", ""]) {
    for (const method of ["GET", "POST"]) {
      const response = await worker.fetch(new Request("https://scripts.example" + prefix + "/bilibili/get" + (method === "GET" ? "?url=" + encodeURIComponent(url) : ""), {
        method, ...(method === "POST" ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) } : {}),
      }), {});
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("Cache-Control"), "no-store");
      assert.equal((await response.json()).kind, "get");
    }
  }
});

test("B 站 P2P 主地址改用同一格式的普通 CDN 镜像，不输出不可独立下载的 MCDN",async t=>{
  const data=structuredClone(dash);
  data.dash.video[0].baseUrl="https://xy1.mcdn.bilivideo.cn/video.m4s";
  data.dash.video[0].backupUrl=["https://upos.bilivideo.com/video.m4s","https://xy2.mcdn.bilivideo.cn/video.m4s"];
  t.mock.method(globalThis,"fetch",async target=>target.startsWith(url)?new Response(page()):Response.json({code:0,data}));
  const result=await run();
  assert.equal(result.resources[0].endpoints[0].url,"https://upos.bilivideo.com/video.m4s");
  assert.doesNotMatch(JSON.stringify(result),/\.mcdn\./);
});
