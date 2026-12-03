import assert from "node:assert/strict";
import test from "node:test";
import { read_script } from "./support/script_sources.js";
import { compile_script_module, execute_script } from "findrss-worker/server/infra/script_sandbox.js";
import { normalize_get_result } from "findrss-worker/server/lib/script_output.js";

import { run_get } from "./support/get_runtime.js";

test("Get 共享工具保留大整数、字面 undefined、相对图片、代码换行和危险链接校验", async () => {
  const source = 'import { get } from "@findrss/get"; export const kind="get"; export const version="1.0.0"; export const platform={name:"Test",icon:""}; export const route={path:"/test",name:"Test",handler:()=>Result.Ok({kind:"get",...get.article("test","1","Title","https://example.com/page",\'<p onclick="evil()">text</p><pre><code>a\\nb</code></pre><img data-src="/a.png"><a href="javascript:evil()">link</a>\'),metadata:{parsed:get.parse_json(\'{"id":9007199254740993,"s":"undefined 9007199254740993","u":undefined}\'),md5:get.md5("中文"),url:get.url("https://example.com/a?x=a%2Bb").params.x}})};';
  const compiled = await compile_script_module(source);
  assert.equal(compiled.error, "");
  const value = JSON.parse((await execute_script(source, compiled.metadata, null, { query: {}, params: {} })).output);
  assert.deepEqual(value.content.metadata.parsed, { id: "9007199254740993", s: "undefined 9007199254740993", u: null });
  assert.equal(value.content.metadata.md5, "a7bac2239fcdcb3a067903d8077c4a07");
  assert.equal(value.content.metadata.url, "a+b");
  assert.equal(value.resources[0].endpoints[0].url, "https://example.com/a.png");
  assert.match(value.content_details[0].data.html, /a\nb/);
  assert.doesNotMatch(value.content_details[0].data.html, /onclick|javascript/);
});

test("央视 VDN 请求按页面 GUID 签名，保留视频段及独立音频", async () => {
  const guid = "0123456789abcdef0123456789abcdef", calls = [];
  const result = await run_get("cctv", "https://tv.cctv.com/2026/12/01/VIDEO.shtml", async target => {
    calls.push(String(target));
    if (calls.length === 1) return new Response('<title>央视视频</title><script>var guid="' + guid + '";</script>');
    const url = new URL(target);
    assert.equal(url.searchParams.get("pid"), guid);
    assert.match(url.searchParams.get("vc"), /^[A-F0-9]{32}$/);
    return Response.json({ ack: "yes", title: "视频", video: { totalLength: "60", chapters: [{ url: "https://cdn.example/1.mp4" }, { url: "https://cdn.example/2.mp4" }] }, manifest: { audio_mp3: "https://cdn.example/audio.mp3" } });
  });
  assert.equal(result.content.external_id, guid);
  assert.deepEqual(result.resources.map(info => info.resource.kind), ["video/mp4", "video/mp4", "audio/mpeg"]);
  assert.equal(result.resources[1].resource.metadata.segment, 2);
});

test("Civitai 按模型版本匹配原尺寸图片及生成参数", async () => {
  const result = await run_get("civitai", "https://civitai.com/models/7/example?modelVersionId=8", async target => {
    assert.match(String(target), /api\/v1\/models\/7/);
    return Response.json({ id: 7, name: "Model", creator: { username: "Artist" }, modelVersions: [
      { id: 9, name: "Other", images: [] }, { id: 8, name: "Requested", trainedWords: ["style"], images: [{ url: "https://image.civitai.com/id/original=true/a.jpeg", width: 832, height: 1216 }] },
    ] });
  });
  assert.equal(result.content.external_id, "version:8");
  assert.equal(result.content.type, "album");
  assert.equal(result.account.external_id, "Artist");
  assert.equal(result.content_details[0].data.images[0].width, 832);
});

test("抖音路由数据解析大 ID、多图和实况视频，不能把其他作品当成目标", async () => {
  const url = "https://www.douyin.com/note/7373689157334306089";
  const data = { loaderData: { "video_(id)/page": { videoInfoRes: { item_list: [{ aweme_id: "7373689157334306089", desc: "实况图", images: [
    { url_list: ["https://cdn.example/a.jpeg"], video: { play_addr: { url_list: ["https://cdn.example/motion.mp4"] } } },
  ] }] } } } };
  const result = await run_get("douyin", url, async () => new Response('<script>window._ROUTER_DATA=' + JSON.stringify(data) + ';</script>'));
  assert.equal(result.content.type, "album");
  assert.equal(result.content_details[0].data.images[0].image_type, "live_photo");
  assert.equal(result.content_details[1].data.variants.length, 1);
  data.loaderData["video_(id)/page"].videoInfoRes.item_list[0].aweme_id = "1";
  await assert.rejects(run_get("douyin", url, async () => new Response('<script>window._ROUTER_DATA=' + JSON.stringify(data) + ';</script>')), /身份不匹配/);
});

test("小红书笔记保留 token，跨 codec 的视频格式独立关联，undefined 不影响内容解析", async () => {
  const id = "664da8e00000000014012982", url = "https://www.xiaohongshu.com/explore/" + id + "?xsec_token=a%2Bb";
  const state = { note: { noteDetailMap: { [id]: { note: { noteId: id, type: "video", title: "Video", desc: "Desc", user: { userId: "u", nickname: "Author" }, imageList: [{ urlDefault: "https://cdn.example/cover.webp" }],
    video: { media: { video: { duration: 3000 }, stream: { h264: [{ masterUrl: "https://cdn.example/video.mp4", width: 1080, height: 1920, size: "9007199254740993" }] } } } } } } } };
  const result = await run_get("xiaohongshu", url, async target => { assert.equal(target, url); return new Response('<script>window.__INITIAL_STATE__=' + JSON.stringify(state).replace('"title":"Video"', '"title":"Video","unused":undefined') + ';</script>'); });
  assert.equal(result.content_details[0].data.duration, 3);
  assert.equal(result.content_details[0].data.variants[0].size, "9007199254740993");
  assert.match(result.content.source_url, /xsec_token=a%2Bb/);
});

test("快手从 SSR 页面直接提取视频，校验来源域名与作品身份", async () => {
  const url = "https://www.kuaishou.com/short-video/3abc";
  const state = { feed: { photo: { id: "3abc", caption: "快手", photoUrl: "https://cdn.example/video.mp4", duration: 6000 }, author: { id: "u", name: "Author" } } };
  const result = await run_get("kuaishou", url, async () => new Response('<script>window.__APOLLO_STATE__=' + JSON.stringify(state) + ';</script>'));
  assert.equal(result.content.external_id, "3abc");
  assert.equal(result.content_details[0].data.duration, 6);
  await assert.rejects(run_get("kuaishou", "https://www.kuaishou.com.evil/short-video/3abc", () => assert.fail("must not fetch")), /官方/);
});

test("Instagram shortcode 以 BigInt 转换；多视频轮播保留各自详情", async () => {
  const code = "ABCDEF", alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const id = [...code].reduce((value, char) => value * 64n + BigInt(alphabet.indexOf(char)), 0n).toString();
  let calls = 0;
  const result = await run_get("instagram", "https://www.instagram.com/reel/" + code + "/", async target => {
    if (++calls === 1) return new Response("<title>Instagram</title>");
    assert.match(String(target), new RegExp("/media/" + id + "/info/"));
    return Response.json({ status: "ok", items: [{ pk: id, code, user: { pk: "author", username: "Author" }, caption: { text: "轮播" }, carousel_media: [1, 2].map(index => ({ media_type: 2, image_versions2: { candidates: [{ url: "https://cdn.example/" + index + ".jpg" }] }, video_versions: [{ url: "https://cdn.example/" + index + ".mp4" }] })) }] });
  });
  assert.equal(result.content.type, "article");
  assert.equal(result.content_details.length, 3);
  assert.equal(result.resources.filter(info => info.resource.kind === "video/mp4").length, 2);
});

test("微博保留纯文字内容；X 校验目标 ID，保留公开帖子图片", async () => {
  let calls = 0;
  const weibo = await run_get("weibo", "https://weibo.com/123/Abc123", async () => ++calls === 1 ? new Response("page") : Response.json({ idstr: "9007199254740993", mblogid: "Abc123", text_raw: "纯文字", user: { idstr: "123", screen_name: "Author" } }));
  assert.equal(weibo.content.type, "article");
  assert.equal(weibo.resources.length, 0);
  calls = 0;
  const x = await run_get("x", "https://x.com/jack/status/20", async () => ++calls === 1 ? new Response("page") : Response.json({ id_str: "20", text: "Post", user: { id_str: "12", name: "Jack", screen_name: "jack" }, mediaDetails: [{ type: "photo", media_url_https: "https://pbs.twimg.com/image.jpg" }] }));
  assert.equal(x.content.type, "album");
  assert.match(x.resources[0].endpoints[0].url, /name=orig/);
});

test("集合和普通文件使用统一详情，文件大小保留精度且不冒充视频", () => {
  const result = normalize_get_result({ kind: "get", platform_id: "69shuba", id: "book:1", title: "Book", link: "https://example.com/book", content_type: "collection", items: [],
    collection: { entries: [{ id: "chapter:1", title: "第一章", url: "https://example.com/chapter/1" }] } });
  assert.equal(result.content_details[0].data.entry_count, 1);
  const file = normalize_get_result({ kind: "get", platform_id: "quark", id: "file:1", title: "Archive", link: "https://pan.quark.cn/s/abc", content_type: "file",
    items: [{ id: "file", url: "https://cdn.example/file.zip", type: "application/zip", length: "9007199254740993" }] });
  assert.equal(file.content.type, "file");
  assert.equal(file.resources[0].content_assets[0].kind, "file");
  assert.equal(file.resources[0].resource.metadata.has_video, 0);
  assert.equal(file.content_details[0].data.size, "9007199254740993");
});
