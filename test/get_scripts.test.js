import assert from "node:assert/strict";
import test from "node:test";
import { read_script } from "./support/script_sources.js";
import { compile_script_module, execute_script } from "findrss-worker/server/infra/script_sandbox.js";
import { ScriptModel } from "findrss-worker/server/domain/script.js";
import { ScriptDebugRequestModel } from "findrss-worker/server/domain/script_debug_request.js";
import { script_output, normalize_get_result } from "findrss-worker/server/lib/script_output.js";
import { check_output, parse_response } from "../scripts/route_checks.js";
import worker from "../worker/index.js";

const source = read_script("get/youtube.js");
const compiled = await compile_script_module(source);
assert.equal(compiled.error, "");
const url = "https://www.youtube.com/watch?v=b2AhH-24nHI";
const context = { method: "GET", pathname: "/youtube/get", params: {}, query: { url } };
const details = { videoId: "b2AhH-24nHI", title: 'Learn English {"in sleep"}', lengthSeconds: "300", channelId: "UCtest", author: "测试频道", viewCount: "12345", thumbnail: { thumbnails: [{ url: "https://i.ytimg.com/vi/b2AhH-24nHI/hqdefault.jpg" }] } };
const video = { itag: 137, url: "https://media.example/video.mp4?sig=ready", mimeType: 'video/mp4; codecs="avc1.640028"', qualityLabel: "1080p", height: 1080 };
const player = { videoDetails: details, playabilityStatus: { status: "OK" }, streamingData: {
  hlsManifestUrl: "https://media.example/master.m3u8",
  adaptiveFormats: [video, { itag: 140, url: "https://media.example/audio.m4a", mimeType: "audio/mp4" },
    { ...video, itag: 138, url: video.url + "&n=unsolved" }, { ...video, url: undefined, signatureCipher: "s=encrypted&url=unusable" },
    { ...video, drmFamilies: ["WIDEVINE"] }, { ...video, type: "FORMAT_STREAM_TYPE_OTF" }],
} };
const page = initial => '<script>ytcfg.set("initialInnerWidth",window.innerWidth);ytcfg.set({"INNERTUBE_API_KEY":"page-key"});ytcfg.set({"VISITOR_DATA":"page-visitor"});ytcfg.set({"CSI_SERVICE_NAME":\'youtube\'});var ytInitialPlayerResponse = ' + JSON.stringify(initial) + ';</script>';
const run = async (query = { url }, metadata = compiled.metadata) => JSON.parse((await execute_script(source, metadata, null, { ...context, query })).output);

test("Get 类型、基类推断、平台和版本导出，以及 API/短前缀 Debug", () => {
  assert.equal(compiled.metadata.kind, "get");
  assert.equal(ScriptModel.fromRow({ script: source }).kind, "get");
  assert.ok(ScriptModel.TYPES.includes("get"));
  assert.equal(compiled.metadata.version, "1.0.0");
  for (const prefix of ["/api/get", "/get"]) {
    const selected = ScriptDebugRequestModel({ request_url: prefix + compiled.metadata.example }).resolve(compiled.metadata.routes);
    assert.equal(selected.ok, true);
    assert.equal(selected.context.query.url, url);
  }
});

test("YouTube 先请求观看页，透传页面 key/visitor，再返回清单和音视频直链", async t => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (target, options) => {
    calls.push(target);
    if (calls.length === 1) { assert.equal(target, url); assert.match(new Headers(options.headers).get("User-Agent"), /Version\/15\.5/); return new Response(page({ videoDetails: details })); }
    const endpoint = new URL(target);
    assert.equal(endpoint.pathname, "/youtubei/v1/player");
    assert.equal(endpoint.searchParams.get("key"), "page-key");
    const headers = new Headers(options.headers);
    assert.equal(headers.get("X-Goog-Visitor-Id"), "page-visitor");
    assert.equal(headers.get("X-YouTube-Client-Name"), "101");
    assert.equal(options.method, "POST");
    const body = JSON.parse(options.body);
    assert.equal(body.videoId, details.videoId);
    assert.equal(body.context.client.clientName, "VISIONOS");
    assert.equal(body.context.client.visitorData, "page-visitor");
    return Response.json(player);
  });
  const result = await run();
  assert.equal(calls.length, 2);
  assert.equal(result.kind, "get");
  assert.equal(result.content.title, details.title);
  assert.equal(result.content.id, "youtube:" + details.videoId);
  assert.equal(result.account.id, "youtube:UCtest");
  assert.equal(result.account.nickname, "测试频道");
  assert.equal(result.content.view_count, 12345);
  assert.equal(result.content_details[0].data.variants.length, 2);
  assert.equal(result.content_details[0].data.variants.find(variant => variant.is_default).url, video.url);
  assert.equal(Object.hasOwn(result, "items"), false);
  assert.equal(result.content_details[0].data.duration, 300);
  assert.deepEqual(result.resources.map(info => [info.resource.kind, info.resource.metadata.has_video, info.resource.metadata.has_audio]), [
    ["application/vnd.apple.mpegurl", 1, 1], ["video/mp4", 1, 0], ["audio/mp4", 0, 1], ["image/jpeg", 0, 0],
  ]);
  const output = script_output(compiled.metadata, result);
  check_output({ format: "get", source_host: "www.youtube.com" }, parse_response({ format: "get" }, output.content_type, output.body));
});

test("YouTube 同 itag 的普通、DRC 和不同语言音轨拥有独立稳定身份", async t => {
  const data = { ...player, streamingData: { adaptiveFormats: [video,
    { itag: 140, mimeType: "audio/mp4", url: "https://media.example/original" },
    { itag: 140, mimeType: "audio/mp4", url: "https://media.example/drc", isDrc: true },
    { itag: 140, mimeType: "audio/mp4", url: "https://media.example/translated", audioTrack: { id: "fr.1" } },
  ] } };
  t.mock.method(globalThis, "fetch", async target => target === url ? new Response(page({ videoDetails: details })) : Response.json(data));
  const result = await run();
  const audio = result.resources.filter(info => info.resource.kind === "audio/mp4");
  assert.deepEqual(audio.map(info => info.resource.name), ["140", "140-drc", "140:fr.1"]);
  assert.equal(new Set(audio.map(info => info.resource.unique_id)).size, 3);
});

test("YouTube 接受短链接/Shorts，播放器失败时保留可用页面格式", async t => {
  t.mock.method(globalThis, "fetch", async target => target === url ? new Response(page(player)) : new Response("unavailable", { status: 503 }));
  for (const link of [url, "https://youtu.be/b2AhH-24nHI?t=1", "https://www.youtube.com/shorts/b2AhH-24nHI"]) {
    const result = await run({ url: link });
    assert.equal(result.content.source_url, url);
    assert.equal(result.resources.length, 4);
  }
});

test("YouTube 参数在出网前校验；登录、损坏数据、错视频和请求失败报错", async t => {
  t.mock.method(globalThis, "fetch", () => assert.fail("非法参数不得出网"));
  for (const link of [undefined, "https://example.com/watch?v=b2AhH-24nHI", "https://youtube.com.evil/watch?v=b2AhH-24nHI", "https://user@youtube.com/watch?v=b2AhH-24nHI", "https://youtube.com/watch?v=%ZZ", "https://youtu.be/invalid"]) {
    await assert.rejects(run({ url: link }), /YouTube|URI|malformed/i);
  }
  for (const [html, api, error] of [
    [page({}), { playabilityStatus: { status: "LOGIN_REQUIRED", reason: "Sign in to confirm" } }, /Sign in/],
    ["<script>ytInitialPlayerResponse = {bad};</script>", {}, /property name/],
    ["<html>captcha</html>", {}, /未返回可用视频地址/],
    [page({ videoDetails: details }), { ...player, videoDetails: { ...details, videoId: "other-video" } }, /ID 不匹配/],
    [page({ ...player, videoDetails: { ...details, videoId: "other-video" } }), {}, /ID 不匹配/],
  ]) {
    t.mock.method(globalThis, "fetch", async target => target === url ? new Response(html) : Response.json(api));
    await assert.rejects(run(), error);
  }
  t.mock.method(globalThis, "fetch", async () => new Response("upstream failed", { status: 503 }));
  await assert.rejects(run(), /503/);
});

test("宿主校验 Get 资源、URL 和 Result，不能通过自定义 handler 绕过", async () => {
  const value = { kind: "get", platform_id: "youtube", id: "abcdefghijk", title: "Video", link: url, items: [{ id: "video", url: video.url, type: "video/mp4" }] };
  for (const invalid of [{ ...value, title: "" }, { ...value, items: [] }, { ...value, items: Array(257).fill(value.items[0]) },
    { ...value, link: "file:///secret" }, { ...value, items: [{ ...value.items[0], url: "https://secret@media.example/file" }] },
    { ...value, items: [{ ...value.items[0], type: "text/html" }] }]) {
    assert.throws(() => normalize_get_result(invalid), /提取/);
  }
  for (const body of ['return Result.Ok({title:"missing media"})', 'return {title:"not Result"}']) {
    const script = `import { GetScript } from "@findrss/core"; export const kind="get"; export const version="1.0.0"; export const platform={name:"test",icon:""}; class Example extends GetScript { async fetch() {${body}} } const script=new Example(); export const route={path:"/example",name:"example",handler:ctx=>script.run(ctx)};`;
    const compiled = await compile_script_module(script);
    assert.equal(compiled.error, "");
    await assert.rejects(execute_script(script, compiled.metadata, null, context), /提取|Result/);
  }
  const script = 'export const kind="get"; export const version="1.0.0"; export const platform={name:"test",icon:""}; export const route={path:"/example",name:"example",handler:()=>Result.Ok({kind:"get",title:"missing media"})};';
  const custom = await compile_script_module(script);
  assert.equal(custom.error, "");
  await assert.rejects(execute_script(script, custom.metadata, null, context), /提取/);
});

test("Worker GET/POST 支持 Get 规范前缀、短前缀、直接路由与 Debug", async t => {
  t.mock.method(globalThis, "fetch", async target => target === url ? new Response(page({ videoDetails: details })) : Response.json(player));
  for (const prefix of ["/api/get", "/get", ""]) {
    for (const method of ["GET", "POST"]) {
      const request = new Request("https://scripts.example" + prefix + "/youtube/get" + (method === "GET" ? "?url=" + encodeURIComponent(url) : ""), {
        method, ...(method === "POST" ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) } : {}),
      });
      const response = await worker.fetch(request, {});
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("Cache-Control"), "no-store");
      assert.equal((await response.json()).kind, "get");
    }
  }
  const response = await worker.fetch(new Request("https://scripts.example/debug/api/get" + compiled.metadata.example), {});
  assert.equal(response.status, 200);
  assert.match(await response.text(), /get\/youtube\.js/);
});
