import assert from "node:assert/strict";
import test from "node:test";
import { read_script } from "./support/script_sources.js";
import { compile_script_module, execute_script } from "findrss-worker/server/infra/script_sandbox.js";
import { normalize_get_result } from "findrss-worker/server/lib/script_output.js";
import { check_output } from "../scripts/route_checks.js";

const source = read_script("get/wxmp.js");
const compiled = await compile_script_module(source);
assert.equal(compiled.error, "");
const url = "https://mp.weixin.qq.com/s/SXyNocq1-K4WkFcI-0aD6w";
const image = "https://mmbiz.qpic.cn/image/0?wx_fmt=png";
const video = "https://mpvideo.qpic.cn/video.mp4?auth_key=public&dis_t=123";
const base = () => ({ base_resp: { ret: 0 }, bizuin: "Mzg3MDYyMTIyNQ==", mid: 2247484047, idx: 1, title: "公众号测试", user_name: "gh_example",
  nick_name: "作者", ori_create_time: 1771247066, cdn_url: image, content_noencode: '<p>正文</p><ol start="2"><li>第一步</li></ol><pre><code class="language-js">const x = 1;\nconsole.log(x);</code></pre><img data-src="' + image + '" data-w="640" data-h="480">' });
const run = async (query = { url }) => JSON.parse((await execute_script(source, compiled.metadata, null, { method: "GET", pathname: "/wxmp/get", params: {}, query })).output);
const mock_page = (t, data) => t.mock.method(globalThis, "fetch", async () => new Response('<script>window.cgiDataNew = ' + JSON.stringify(data) + ';</script>'));

test("公众号文章保留有序列表、代码换行和图片；凭证参数原样传递", async t => {
  const input = "http://mp.weixin.qq.com/s?__biz=Mzg3MDYyMTIyNQ==&mid=2247484047&idx=1&sn=abc&chksm=a%2Bb&scene=27#wechat_redirect";
  t.mock.method(globalThis, "fetch", async (target, options) => {
    assert.equal(target, input.replace(/^http:/, "https:").split("#")[0]);
    assert.match(new Headers(options.headers).get("User-Agent"), /Chrome\/143/);
    assert.doesNotMatch(new Headers(options.headers).get("User-Agent"), /MicroMessenger/);
    assert.match(new Headers(options.headers).get("Accept"), /text\/html/);
    return new Response('<script>window.cgiDataNew = ' + JSON.stringify(base()).replace('"mid":2247484047', "mid:'2247484047' * 1") + ';</script>');
  });
  const result = await run({ url: input });
  assert.equal(result.content.type, "article");
  assert.equal(result.content.id, "wxmp:Mzg3MDYyMTIyNQ==_2247484047_1");
  assert.equal(result.account.id, "wxmp:gh_example");
  assert.equal(result.content.publish_time, 1771247066000);
  assert.equal(result.content.url, result.content.source_url);
  const detail = result.content_details[0].data;
  assert.match(detail.html, /<ol[^>]*start="2"[^>]*><li/);
  assert.match(detail.html, /<code[^>]*class="language-js"[^>]*>const x = 1;\nconsole.log\(x\);/);
  assert.match(detail.html, /<img[^>]*src="https:\/\/mmbiz.qpic.cn/);
  assert.ok(!detail.html.includes("data-src"));
  assert.equal(detail.images.length, 1);
  assert.equal(detail.images[0].article_id, result.content.id);
  assert.equal(result.resources[0].resource.kind, "image/png");
  assert.equal(result.resources[0].endpoints[0].headers.referer, "https://mp.weixin.qq.com/");
  assert.deepEqual(normalize_get_result(structuredClone(result)), result);
  check_output({ format: "get", source_host: "mp.weixin.qq.com" }, result);
});

test("公众号多图、实况图关联原图和所有视频格式", async t => {
  const data = { ...base(), page_type: 2, picture_page_info_list: [
    { cdn_url: image, width: 640, height: 480, live_photo: { vid: "live_1", type: 1, format_info: [
      { format_id: 10004, url: video, file_size: "1234", duration: 3000, width: 640, height: 480 },
      { format_id: 0, url: video + "&original=1", file_size: "5678", duration: 3090, width: 2880, height: 2160 },
    ] } }, { cdn_url: image.replace("/image/", "/second/"), width: 600, height: 800 },
  ] };
  mock_page(t, data);
  const result = await run();
  assert.equal(result.content.type, "album");
  const album = result.content_details[0].data;
  assert.equal(album.image_count, 2);
  assert.equal(album.images[0].album_id, result.content.id);
  assert.equal(album.images[0].image_type, "live_photo");
  assert.equal(album.images[0].live_photo.height, 2160);
  assert.equal(album.images[0].live_photo.duration_ms, 3090);
  assert.equal(album.images[0].live_photo.formats.length, 2);
  assert.equal(result.content_details[1].relation.source_content_id, result.content.id);
  assert.equal(result.content_details[1].data.duration, 3.09);
  assert.equal(result.content_details[1].data.variants.length, 2);
  const invalid = structuredClone(result);
  invalid.content_details[0].data.images[0].live_photo.formats[0].asset_key = "missing";
  assert.throws(() => normalize_get_result(invalid), /实况图/);
});

test("公众号正文视频与独立视频页都使用页面公开的播放地址", async t => {
  const info = { video_id: "wxv_123", mp_video_trans_info: [{ format_id: 10002, url: video.replace("&", "&amp;"), duration_ms: 53000, filesize: 12345, width: 720, height: 1280 }] };
  mock_page(t, { ...base(), content_noencode: base().content_noencode + '<iframe data-mpvid="wxv_123"></iframe>', video_page_infos: [info, info] });
  const article = await run();
  assert.equal(article.content.type, "article");
  assert.equal(article.content_details.length, 2);
  assert.equal(article.content_details[1].data.url, video);
  assert.equal(article.content_details[1].data.duration, 53);
  assert.match(article.content_details[0].data.html, /<video[^>]*src="https:\/\/mpvideo.qpic.cn/);
  mock_page(t, { ...base(), content_noencode: "", page_type: 2, video_page_info: info });
  const standalone = await run();
  assert.equal(standalone.content.type, "video");
  assert.equal(standalone.content.url, video);
  assert.equal(standalone.content_details[0].data.duration, 53);
});

test("公众号旧版完整链接从页面链接补全身份，链接与页面不匹配时报错", async t => {
  const data = base();
  delete data.bizuin; delete data.mid; delete data.idx;
  data.link = "https://mp.weixin.qq.com/s?__biz=Mzg3MDYyMTIyNQ==&amp;mid=2247484047&amp;idx=1&amp;sn=abc";
  mock_page(t, data);
  const result = await run({ url: data.link.replace(/&amp;/g, "&") });
  assert.equal(result.content.external_id, "Mzg3MDYyMTIyNQ==_2247484047_1");
  await assert.rejects(run({ url: data.link.replace(/&amp;/g, "&").replace("mid=2247484047", "mid=123") }), /不匹配/);
});

test("公众号正文清除脚本、事件及危险 URL，纯文字文章允许没有媒体", async t => {
  mock_page(t, { ...base(), cdn_url: "", content_noencode: '<p onclick="alert(1)">正文</p><script>evil()</script><iframe src="https://evil.example"></iframe><a href="javascript:alert(1)">链接</a><img src="data:image/svg+xml,evil">' });
  const result = await run();
  assert.equal(result.resources.length, 0);
  assert.match(result.content_details[0].data.html, /正文/);
  assert.doesNotMatch(result.content_details[0].data.html, /evil|onclick|javascript|iframe|script|data:image/);
  check_output({ format: "get", source_host: "mp.weixin.qq.com" }, result);
});

test("公众号在出网前拒绝非法来源；验证页、空正文及页面代码不能伪装成功", async t => {
  t.mock.method(globalThis, "fetch", () => assert.fail("非法来源不得出网"));
  for (const input of [undefined, "https://mp.weixin.qq.com.evil/s/abc", "https://user@mp.weixin.qq.com/s/abc", "https://mp.weixin.qq.com/other", "https://example.com/s/abc"])
    await assert.rejects(run({ url: input }), /公众号文章链接/);
  for (const html of ["请完成验证", "<script>window.cgiDataNew = {title: fetch('https://evil.example')};</script>", "<script>window.cgiDataNew = {title:'x'}.constructor();</script>"] ) {
    t.mock.method(globalThis, "fetch", async () => new Response(html));
    await assert.rejects(run(), /验证|字面量/);
  }
  mock_page(t, { ...base(), cdn_url: "", content_noencode: "" });
  await assert.rejects(run(), /正文为空/);
  mock_page(t, { ...base(), video_page_infos: [{ video_id: "wxv_unavailable", mp_video_trans_info: [] }] });
  await assert.rejects(run(), /未返回可用地址/);
});
