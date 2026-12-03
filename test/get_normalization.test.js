import assert from "node:assert/strict";
import test from "node:test";
import { normalize_get_result, script_output } from "findrss-worker/server/lib/script_output.js";

const raw = () => ({ kind: "get", platform_id: "youtube", id: "video-id", title: " Title ", link: "https://www.youtube.com/watch?v=video-id",
  image: "https://image.example/cover.webp", duration: 12.5, publish_time: 1700000000000,
  account: { external_id: "channel", nickname: "Author", profile_url: "https://www.youtube.com/channel/channel" },
  items: [
    { id: "hls", type: "application/vnd.apple.mpegurl", url: "https://media.example/master.m3u8", has_video: true, has_audio: true },
    { id: "video1080", type: "video/mp4", url: "https://media.example/video?expire=1700000000", height: 1080, has_video: true, has_audio: false,
      length: "9007199254740993", headers: { Referer: "https://www.youtube.com/", "User-Agent": "test" }, backup_urls: ["https://backup.example/video"] },
    { id: "video720", type: "video/webm", url: "https://media.example/video720", height: 720, has_video: true, has_audio: false },
    { id: "audio", type: "audio/mp4", url: "https://media.example/audio", has_audio: true, bitrate: 192000 },
    { id: "image", type: "image/png", url: "https://image.example/picture.png" },
  ],
});

test("所有平台统一为 Content/Account/ContentDetail/ResourceInfo，保留音频、图片、封面和镜像", () => {
  for (const platform_id of ["youtube", "bilibili"]) {
    const result = normalize_get_result({ ...raw(), platform_id });
    assert.deepEqual(Object.keys(result), ["kind", "schema_version", "content", "account", "content_details", "resources"]);
    assert.equal(result.content.id, platform_id + ":video-id");
    assert.equal(result.account.id, platform_id + ":channel");
    assert.equal(result.content.title, "Title");
    assert.equal(result.content.publish_time, 1700000000000);
    assert.equal(result.content.source_url, raw().link);
    const detail = result.content_details[0];
    assert.equal(detail.key, result.content.id);
    assert.equal(detail.data.id, result.content.id);
    assert.equal(detail.data.duration, 12.5);
    assert.equal(detail.data.variants.length, 3);
    const selected = detail.data.variants.find(variant => variant.is_default === 1);
    assert.equal(selected.variant_key, "video1080");
    assert.equal(selected.size, "9007199254740993");
    assert.equal(selected.width, null);
    assert.equal(selected.url_expires_at, 1700000000000);
    assert.equal(selected.stream_type, "video_only");
    assert.equal(detail.data.variants[0].stream_type, "manifest");
    assert.equal(result.resources.length, 6);
    assert.equal(result.resources[1].endpoints.length, 2);
    assert.deepEqual(result.resources[1].endpoints[0].headers, { referer: "https://www.youtube.com/", "user-agent": "test" });
    assert.equal(result.resources[3].resource.kind, "audio/mp4");
    assert.equal(result.resources.at(-1).content_assets[0].role, "cover");
    assert.equal(result.resources.at(-1).resource.kind, "image/webp");
    assert.deepEqual(normalize_get_result(structuredClone(result)), result);
    assert.deepEqual(JSON.parse(script_output({ kind: "get" }, result).body), result);
  }
});

test("未提供账号时返回 null；媒体分段顺序与原始平台元数据保留", () => {
  const data = raw();
  delete data.account;
  data.metadata = { page: 2, cid: "123" };
  data.items = [{ id: "segment-1", type: "video/x-flv", url: "https://media.example/1.flv", segment: 1, segments: 2, has_audio: true },
    { id: "segment-2", type: "video/x-flv", url: "https://media.example/2.flv", segment: 2, segments: 2, has_audio: true }];
  const result = normalize_get_result(data);
  assert.equal(result.account, null);
  assert.deepEqual(result.content.metadata, { page: 2, cid: "123" });
  assert.deepEqual(result.resources.slice(0, 2).map(info => [info.resource.merge_order, info.resource.metadata.segment, info.resource.metadata.segments]), [[0, 1, 2], [1, 2, 2]]);
});

test("规范化拒绝不精确数值、非法请求头、重复身份和关系不一致的结果", () => {
  for (const change of [
    data => { data.items[1].length = 9007199254740992; },
    data => { data.items[1].height = -1; },
    data => { data.items[1].headers = { Cookie: "secret" }; },
    data => { data.items[1].backup_urls = ["https://secret@backup.example/video"]; },
    data => { data.items[1].id = "hls"; },
  ]) { const data = raw(); change(data); assert.throws(() => normalize_get_result(data), /提取/); }
  for (const change of [
    result => { result.schema_version = 2; },
    result => { result.content.id = "other"; },
    result => { result.account.platform_id = "other"; },
    result => { result.resources[0].resource.content_id = "other"; },
    result => { result.resources[0].endpoints[0].protocol = "http"; },
    result => { result.resources[0].endpoints[0].enabled = 0; },
    result => { result.content_details[0].key = "other"; },
    result => { result.content_details[0].data.variants[2].url = result.content.cover_url; },
    result => { result.content_details[0].data.variants[1].has_audio = 1; },
  ]) { const result = normalize_get_result(raw()); change(result); assert.throws(() => normalize_get_result(result), /提取/); }
});


test("大型文档保留超过 256 个资源，仍限制视频资源数量", () => {
  const data = raw();
  data.content_type = "article";
  data.article = {type: "html", html: "<p>附件</p>", text: "附件", images: []};
  data.items = Array.from({length: 300}, (_, i) => ({id: "file-" + i, type: "application/pdf", url: "https://media.example/" + i + ".pdf"}));
  assert.equal(normalize_get_result(data).resources.length, 301);
  const video = raw(); video.items = Array.from({length: 257}, (_, i) => ({...video.items[1], id: "video-" + i}));
  assert.throws(() => normalize_get_result(video), /最多 256/);
});
