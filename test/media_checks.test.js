import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { normalize_get_result } from "findrss-worker/server/lib/script_output.js";
import { check_get_media } from "../scripts/media_checks.js";
import { check_route } from "../scripts/route_checks.js";

const mp4 = Buffer.from("000000186674797069736f6d0000020069736f6d", "hex");
const png = Buffer.from("89504e470d0a1a0a", "hex");
const webm = Buffer.from("1a45dfa39f4286810142f7810142f28104", "hex");
const value = items => {
  const result = normalize_get_result({kind:"get", platform_id:"youtube", id:"abcdefghijk", title:"Video", link:"https://www.youtube.com/watch?v=abcdefghijk",
    items: items.map(item => ({ id:item.id || "media", type:item.type, url:"https://media.example/" + (item.id || "media"), has_audio: item.type.startsWith("audio/") })) });
  for (const [index, item] of items.entries()) Object.assign(result.resources[index].endpoints[0], { url:item.url, headers:item.headers || {} });
  result.content.url = result.content_details[0].data.url = items[0].url;
  for (const variant of result.content_details[0].data.variants) variant.url = items.find(item => item.id === variant.variant_key)?.url || items[0].url;
  return result;
};
const video = { id: "video", type: "video/mp4", url: "https://media.example/video", headers: { Referer: "https://www.youtube.com/", "User-Agent": "media-check" } };
const response = (body, type = "video/mp4", status = 206) => new Response(body, { status, headers: {
  "Content-Type": type, ...(status === 206 ? { "Content-Range": "bytes 0-65535/1000000" } : {}),
} });

test("提取内容巡检逐项读取视频、音频、图片和封面，保留媒体请求头并限制并发", async () => {
  let active = 0, peak = 0;
  const checked = await check_get_media(value([video, { id: "audio", type: "audio/webm", url: "https://media.example/audio" },
    { id: "image", type: "image/png", url: "https://media.example/image" }, { id: "cover", type: "image/png", url: "https://media.example/cover" }]), {
    fetch_impl: async (url, options) => {
      active++; peak = Math.max(peak, active);
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(options.headers.get("Range"), "bytes=0-65535");
      assert.equal(options.headers.has("Authorization"), false);
      if (url.pathname === "/video") assert.equal(options.headers.get("Referer"), video.headers.Referer);
      active--;
      return url.pathname === "/video" ? response(mp4) : url.pathname === "/audio" ? response(webm, "audio/webm") : response(png, "image/png");
    },
  });
  assert.equal(checked.length, 4);
  assert.ok(checked.every(item => item.ok), JSON.stringify(checked));
  assert.equal(peak, 2);
  assert.equal(checked.at(-1).id, "youtube:abcdefghijk:cover");
});

test("Range 被忽略时只读 64KB 并取消流，不下载完整文件", async () => {
  let cancelled = false;
  const checked = await check_get_media(value([video]), { fetch_impl: async () => new Response(new ReadableStream({
    start(controller) { const bytes = new Uint8Array(100000); bytes.set(mp4); controller.enqueue(bytes); },
    cancel() { cancelled = true; },
  }), { headers: { "Content-Type": "application/octet-stream" } }) });
  assert.equal(checked[0].ok, true);
  assert.equal(checked[0].bytes, 65536);
  assert.equal(cancelled, true);
});

test("媒体失效、空内容、伪媒体错误页、错误文件头及请求失败均不能通过", async () => {
  for (const [fetch_impl, error] of [
    [async () => response("expired", "text/plain", 403), /403/],
    [async () => response("", "video/mp4", 200), /为空/],
    [async () => response("<html>captcha</html>", "text/html", 200), /错误页/],
    [async () => response("<html>captcha</html>", "video/mp4", 200), /文件头/],
    [async () => response(png, "image/png", 200), /Content-Type/],
    [async () => new Response(mp4, { status: 206 }), /Range/],
    [async () => { throw new DOMException("timeout", "TimeoutError"); }, /timeout/],
  ]) {
    const checked = await check_get_media(value([video]), { fetch_impl });
    assert.equal(checked[0].ok, false);
    assert.match(checked[0].error, error);
  }
});

test("媒体重定向逐跳校验，拒绝 Cookie、Authorization 和带凭据 URL", async () => {
  const requests = [];
  const checked = await check_get_media(value([video]), { fetch_impl: async (url, options) => {
    requests.push(url.href);
    assert.equal(options.redirect, "manual");
    assert.equal(options.headers.has("Authorization"), false);
    return requests.length === 1 ? new Response(null, { status: 302, headers: { Location: "https://cdn.example/video" } }) : response(mp4);
  } });
  assert.equal(checked[0].ok, true);
  assert.equal(requests.length, 2);
  for (const item of [{ ...video, headers: { Authorization: "secret" } }, { ...video, headers: { Cookie: "secret" } },
    { ...video, url: "https://secret@media.example/video" }]) {
    const [result] = await check_get_media(value([item]), { fetch_impl: () => assert.fail("无效资源不得出网") });
    assert.equal(result.ok, false);
  }
  const [invalid] = await check_get_media(value([video]), { fetch_impl: async () => new Response(null, { status: 302, headers: { Location: "file:///secret" } }) });
  assert.equal(invalid.ok, false);
});

test("HLS 验证代表性视频、独立音频、初始化段和媒体段，分段失效则整项失败", async () => {
  const hls = { id: "hls", type: "application/vnd.apple.mpegurl", url: "https://media.example/master.m3u8" };
  const master = '#EXTM3U\n#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",URI="audio.m3u8"\n#EXT-X-STREAM-INF:BANDWIDTH=1000,AUDIO="a"\nvideo.m3u8';
  const requests = [];
  const fetch_impl = async url => {
    requests.push(url.pathname);
    if (url.pathname === "/master.m3u8") return response(master, hls.type, 200);
    if (url.pathname.endsWith(".m3u8")) return response('#EXTM3U\n#EXT-X-MAP:URI="init.mp4"\n#EXTINF:1\nsegment.m4s', hls.type, 200);
    return response(mp4, "video/mp4", 200);
  };
  const [result] = await check_get_media(value([hls]), { fetch_impl });
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.ok(requests.includes("/audio.m3u8") && requests.includes("/video.m3u8") && requests.includes("/init.mp4") && requests.includes("/segment.m4s"));
  const [failed] = await check_get_media(value([hls]), { fetch_impl: async url => url.pathname.endsWith(".m3u8")
    ? response("#EXTM3U\n#EXTINF:1\ngone.ts", hls.type, 200) : response("expired", "text/plain", 403) });
  assert.equal(failed.ok, false);
  assert.match(failed.error, /403/);
  const [loop] = await check_get_media(value([hls]), { fetch_impl: async () => response("#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1000\nmaster.m3u8", hls.type, 200) });
  assert.equal(loop.ok, false);
  assert.match(loop.error, /循环/);
});

test("DASH 模板和 SegmentList 验证初始化段与首个媒体段", async () => {
  for (const segments of ['<SegmentTemplate initialization="init-$RepresentationID$.mp4" media="part-$Number%03d$.m4s" startNumber="4"/>',
    '<SegmentList><Initialization sourceURL="init-v.mp4"/><SegmentURL media="part-004.m4s"/></SegmentList>']) {
    const requests = [];
    const [result] = await check_get_media(value([{ id: "dash", type: "application/dash+xml", url: "https://media.example/main.mpd" }]), {
      fetch_impl: async url => {
        requests.push(url.pathname);
        return url.pathname.endsWith(".mpd") ? response('<MPD><Period><AdaptationSet mimeType="video/mp4">' + segments
          + '<Representation id="v" bandwidth="1000"/></AdaptationSet></Period></MPD>', "application/dash+xml", 200) : response(mp4);
      },
    });
    assert.equal(result.ok, true, JSON.stringify(result));
    assert.deepEqual(requests, ["/main.mpd", "/init-v.mp4", "/part-004.m4s"]);
  }
});

test("长视频 HLS 播放列表只读前缀并取消流，仍验证首个媒体段", async () => {
  let cancelled = false;
  const [result] = await check_get_media(value([{ id: "hls", type: "application/vnd.apple.mpegurl", url: "https://media.example/long.m3u8" }]), {
    fetch_impl: async url => url.pathname.endsWith(".m3u8") ? new Response(new ReadableStream({
      start(controller) { controller.enqueue(Buffer.from("#EXTM3U\n#EXTINF:5\nsegment.m4s\n" + "#EXTINF:5\nsegment.m4s\n".repeat(200000))); },
      cancel() { cancelled = true; },
    }), { headers: { "Content-Type": "application/vnd.apple.mpegurl" } }) : response(mp4),
  });
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(result.bytes, 65536);
  assert.equal(cancelled, true);
});

test("页面提取 JSON 成功仍须媒体全部通过，巡检报告与详情保存失败资源且不发送站点令牌", async t => {
  const root = await mkdtemp(join(tmpdir(), "findrss-media-inspection-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const entry = { file: "get/youtube.js", format: "get", path: "/api/get/youtube/get", example: "/api/get/youtube/get?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Dabcdefghijk", route_index: 0 };
  const result = await check_route("https://scripts.example", entry, { token: "private-token", details_dir: root,
    fetch_impl: async (url, options) => {
      if (url.hostname === "media.example") {
        assert.equal(options.headers.has("Authorization"), false);
        return response("expired", "text/html", 403);
      }
      assert.equal(options.headers.Authorization, "Bearer private-token");
      assert.ok(url.pathname.startsWith("/debug/"));
      return Response.json({status:200,phase:"ok",elapsed_ms:1,request:{},lines:[],upstream_requests:[],script:{file:entry.file,route_index:0},output:JSON.stringify(value([video]))});
    },
  });
  assert.equal(result.format_valid, true);
  assert.equal(result.output_valid, false);
  assert.match(result.error, /video.*403/);
  const detail = JSON.parse(await readFile(join(root, result.detail_file), "utf8"));
  assert.equal(detail.inspection.media_checks[0].status, 403);
  assert.doesNotMatch(JSON.stringify(detail), /private-token/);
});

test("央视音频主清单直接指向 MP3 时验证音频，不误当作嵌套清单",async()=>{
 const hls={id:"hls",type:"application/vnd.apple.mpegurl",url:"https://media.example/audio.m3u8"};
 const [result]=await check_get_media(value([hls]),{fetch_impl:async url=>url.pathname.endsWith("m3u8")?response('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=32000\n32.mp3',hls.type,200):response(Buffer.from("ID3-audio"),"audio/mpeg",200)});
 assert.equal(result.ok,true,JSON.stringify(result));assert.equal(result.children[0].type,"audio/mpeg");
});

test("腾讯 CDN 使用 8183 字节范围读取，首块后停滞的连接不会拖到超时",async()=>{
  const result=value([{id:"hls",type:"application/vnd.apple.mpegurl",url:"https://media.example/a.m3u8"}]);
  result.resources[0].resource.metadata.http_range_bytes=8183;
  let cancelled=false;
  const [check]=await check_get_media(result,{fetch_impl:async(url,options)=>url.pathname.endsWith("m3u8")?response('#EXTM3U\n#EXTINF:60,\nsegment.ts\n#EXT-X-ENDLIST',"application/vnd.apple.mpegurl",200):new Response(new ReadableStream({start(controller){const body=Buffer.alloc(8183);body[0]=body[188]=71;controller.enqueue(body);},cancel(){cancelled=true;}}),{status:206,headers:{"Content-Type":"video/mp2t","Content-Range":"bytes 0-8182/100000"}})});
  assert.equal(check.ok,true,JSON.stringify(check));assert.equal(check.children[0].bytes,8183);assert.equal(cancelled,true);
});

test("音频和视频 MP4/WebM 的 CDN MIME 差异仍需通过相同容器文件头校验", async () => {
  for (const [type, bytes] of [["mp4", mp4], ["webm", webm]]) {
    const result = value([video, {id: "audio", type: "audio/" + type, url: "https://media.example/audio"}]);
    const checks = await check_get_media(result, {fetch_impl: async url => url.pathname === "/audio" ? response(bytes, "video/" + type) : response(mp4)});
    assert.ok(checks.every(item => item.ok), JSON.stringify(checks));
    const broken = await check_get_media(result, {fetch_impl: async () => response("invalid", "video/" + type)});
    assert.ok(broken.every(item => !item.ok));
  }
});

test("页面读取耗时不占用媒体验证阶段的超时预算", async () => {
  const entry = {file: "get/youtube.js", format: "get", path: "/api/get/youtube/get", example: "/api/get/youtube/get", route_index: 0};
  const result = await check_route("https://scripts.example", entry, {timeout_ms: 200, fetch_impl: async (url, options) => {
    await new Promise(resolve => setTimeout(resolve, 120)); options.signal.throwIfAborted();
    return url.hostname === "media.example" ? response(mp4) : Response.json(value([video]), {headers: {"X-FindRSS-Script": entry.file, "X-FindRSS-Route": "0"}});
  }});
  assert.equal(result.output_valid, true, result.error);
});

test("瞬时超时只重试一次并保存尝试记录，403 不重试", async () => {
 let calls=0;
 const [ok]=await check_get_media(value([video]),{fetch_impl:async()=>{if(++calls===1)throw new DOMException("timeout","TimeoutError");return response(mp4);}});
 assert.equal(ok.ok,true);assert.equal(calls,2);assert.deepEqual(ok.attempts.map(item=>item.ok),[false,true]);
 calls=0;
 const [denied]=await check_get_media(value([video]),{fetch_impl:async()=>{calls++;return response("denied","text/plain",403);}});
 assert.equal(denied.ok,false);assert.equal(calls,1);
});


test("附件里的视频同样验证媒体文件头，不能仅凭附件正文非空通过", async () => {
 const data=value([video]);data.resources[0].content_assets[0].role="file";
 const [invalid]=await check_get_media(data,{fetch_impl:async()=>response("not a video","video/mp4")});
 assert.equal(invalid.ok,false);assert.match(invalid.error,/文件头/);
 const [valid]=await check_get_media(data,{fetch_impl:async()=>response(mp4)});assert.equal(valid.ok,true);
});
