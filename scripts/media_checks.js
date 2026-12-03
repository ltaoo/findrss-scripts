import assert from "node:assert/strict";
import { decrypt_prefix } from "./media_crypto.js";
import { XMLParser, XMLValidator } from "fast-xml-parser";

const prefix_limit = 64 * 1024;
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "", removeNSPrefix: true });
const array = value => value === undefined ? [] : Array.isArray(value) ? value : [value];
const http_url = (value, base) => {
  const url = new URL(value, base);
  assert.ok(["http:", "https:"].includes(url.protocol) && !url.username && !url.password, "媒体链接必须是无凭据的 HTTP(S) 地址");
  return url;
};

export function check_media_body(type, bytes) {
  const buffer = Buffer.from(bytes);
  const ascii = buffer.toString("ascii", 0, 16);
  const hex = buffer.subarray(0, 8).toString("hex");
  const mp4 = /^(ftyp|styp|moov|moof|mdat|sidx|free)$/.test(ascii.slice(4, 8));
  const webm = /^(1a45dfa3|1f43b675)/.test(hex);
  const framed_audio = buffer.length > 2 && buffer[0] === 255 && (buffer[1] & 224) === 224;
  let valid;
  if (type.startsWith("image/")) {
    valid = type === "image/png" ? hex === "89504e470d0a1a0a"
      : type === "image/jpeg" ? hex.startsWith("ffd8ff")
      : type === "image/gif" ? /^GIF8[79]a/.test(ascii)
      : type === "image/webp" ? ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP"
      : ["image/x-icon", "image/vnd.microsoft.icon"].includes(type) ? hex.startsWith("00000100")
      : type === "image/avif" ? mp4 && /avif|avis/.test(buffer.toString("ascii", 8, 64))
      : type === "image/svg+xml" ? XMLValidator.validate(buffer.toString("utf8")) === true && !!parser.parse(buffer.toString("utf8")).svg
      : false;
    assert.ok(valid, "图片正文与 Content-Type 不符");
    return;
  }
  if (type.startsWith("video/")) {
    valid = /webm|matroska/.test(type) ? webm
      : /flv/.test(type) ? ascii.startsWith("FLV")
      : /mp2t/.test(type) ? buffer[0] === 71 && buffer[188] === 71
      : /mpeg$/.test(type) ? hex.startsWith("000001") : mp4;
  } else if (type.startsWith("audio/")) {
    valid = /webm/.test(type) ? webm : /ogg/.test(type) ? ascii.startsWith("OggS")
      : /flac/.test(type) ? ascii.startsWith("fLaC") : /wav/.test(type) ? ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WAVE"
      : /mpeg|aac|aacp/.test(type) ? ascii.startsWith("ID3") || framed_audio : mp4;
  } else {
    valid = mp4 || webm || ascii.startsWith("FLV") || ascii.startsWith("OggS") || ascii.startsWith("ID3") || framed_audio
      || buffer[0] === 71 && buffer[188] === 71;
  }
  assert.ok(valid, "媒体正文不是声明格式的有效文件头");
}

async function read_prefix(response, limit, complete) {
  const reader = response.body?.getReader();
  assert.ok(reader, "媒体响应没有正文流");
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (complete) assert.ok(size + value.length <= limit, "需完整读取的资源超过大小限制");
      const chunk = value.subarray(0, limit - size);
      chunks.push(chunk);
      size += chunk.length;
      if (!complete && size === limit) break;
    }
  } finally { await reader.cancel().catch(() => {}); }
  assert.ok(size > 0, "媒体正文为空");
  return Buffer.concat(chunks);
}

function dash_targets(body, url) {
  assert.equal(XMLValidator.validate(body), true, "DASH 清单 XML 无效");
  const mpd = parser.parse(body).MPD;
  assert.ok(mpd, "DASH 清单缺少 MPD");
  const base_url = (node, base) => {
    const value = array(node.BaseURL)[0];
    return value ? http_url(typeof value === "string" ? value : value["#text"], base).href : base;
  };
  const targets = [];
  const kinds = new Set();
  for (const period of array(mpd.Period)) {
    for (const adaptation of array(period.AdaptationSet)) {
      const representation = array(adaptation.Representation)[0];
      if (!representation) continue;
      const type = representation.mimeType || adaptation.mimeType || "application/octet-stream";
      const kind = adaptation.contentType || type.split("/")[0];
      if (kinds.has(kind)) continue;
      kinds.add(kind);
      const base = base_url(representation, base_url(adaptation, base_url(period, base_url(mpd, url))));
      const template = { ...period.SegmentTemplate, ...adaptation.SegmentTemplate, ...representation.SegmentTemplate };
      const list = representation.SegmentList || adaptation.SegmentList || period.SegmentList;
      if (template.media) {
        const expand = value => value.replace(/\$\$/g, "\0").replace(/\$(RepresentationID|Bandwidth|Number|Time)(?:%0(\d+)d)?\$/g, (_, key, width) => {
          const values = { RepresentationID: representation.id, Bandwidth: representation.bandwidth,
            Number: template.startNumber || 1, Time: array(template.SegmentTimeline?.S)[0]?.t || 0 };
          assert.ok(values[key] !== undefined, "DASH 模板缺少 " + key);
          return String(values[key]).padStart(Number(width || 0), "0");
        }).replace(/\0/g, "$");
        for (const value of [template.initialization, template.media].filter(Boolean)) targets.push({ url: http_url(expand(value), base).href, type });
      } else if (list) {
        for (const value of [list.Initialization?.sourceURL, array(list.SegmentURL)[0]?.media].filter(Boolean)) targets.push({ url: http_url(value, base).href, type });
      } else if (base !== url) targets.push({ url: base, type });
    }
  }
  assert.ok(targets.length, "DASH 清单没有可验证的媒体分段");
  return targets;
}

function check_file_body(type, bytes) {
  const text = bytes.toString("utf8").trimStart();
  assert.ok(!/^(?:<!doctype html|<html|<\?xml[^>]*>\s*<Error|\{\s*"(?:error|code|message)"\s*:)/i.test(text), "附件返回 HTML/JSON 错误页");
  if (type === "application/pdf") assert.ok(bytes.subarray(0, 5).toString() === "%PDF-", "PDF 文件头无效");
  else if (/zip|officedocument/.test(type)) assert.ok(bytes[0] === 80 && bytes[1] === 75, "ZIP 文件头无效");
  else if (type.startsWith("text/")) assert.ok(!text.includes("\0") && !text.includes("\ufffd"), "文本编码无效");
}

async function probe_media(item, options, depth = 0, visited = new Set()) {
  const started = Date.now();
  const result = { id: item.id, url: item.url, type: item.type, ok: false };
  let response;
  try {
    assert.ok(depth <= 4 && !visited.has(item.url), "播放清单递归过深或存在循环");
    visited = new Set([...visited, item.url]);
    const headers = new Headers(item.headers || {});
    for (const name of headers.keys()) assert.ok(["referer", "user-agent", "origin", "accept"].includes(name), "媒体巡检不接受请求头：" + name);
    const range_limit = item.range_bytes || prefix_limit;
    assert.ok([8183, prefix_limit].includes(range_limit), "媒体读取范围无效");
    const signal = AbortSignal.any([options.signal, AbortSignal.timeout(15000)]);
    const manifest = /application\/(?:vnd\.apple\.mpegurl|x-mpegurl|dash\+xml)/i.test(item.type);
    let complete = item.encryption?.type === "aes-gcm" || item.role === "key" || /dash\+xml/i.test(item.type) || item.type === "image/svg+xml";
    if (!manifest && !complete) headers.set("Range", "bytes=0-" + (range_limit - 1));
    let url = http_url(item.url);
    for (let redirects = 0; ; redirects++) {
      response = await options.fetch_impl(url, { headers, signal, redirect: "manual" });
      if (![301, 302, 303, 307, 308].includes(response.status)) break;
      await response.body?.cancel();
      assert.ok(redirects < 5 && response.headers.get("Location"), "媒体重定向过多或缺少 Location");
      url = http_url(response.headers.get("Location"), url);
    }
    result.status = response.status;
    result.content_type = (response.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
    if (![200, 206].includes(response.status)) {
      await response.body?.cancel();
      throw new Error("媒体 HTTP " + response.status);
    }
    if (response.status === 206) assert.match(response.headers.get("Content-Range") || "", /^bytes 0-\d+\/(?:\d+|\*)$/, "媒体 Range 响应无效");
    complete ||= result.content_type === "image/svg+xml";
    let bytes = await read_prefix(response, item.encryption?.type === "aes-gcm" ? 10 * 1024 * 1024 : complete ? 1024 * 1024 : manifest ? prefix_limit : range_limit, complete);
    result.bytes = bytes.length;
    assert.ok(item.role === "file" && item.type === result.content_type || !/^(text\/html|application\/(?:json|problem\+json))$/.test(result.content_type), "媒体返回 HTML/JSON 错误页");
    if (manifest) {
      const body = bytes.toString("utf8").trim();
      let targets;
      if (/dash\+xml/i.test(item.type)) targets = dash_targets(body, url.href);
      else {
        assert.ok(body.startsWith("#EXTM3U"), "HLS 清单缺少 EXTM3U");
        const first = body.split(/\r?\n/).map(line => line.trim()).find(line => line && !line.startsWith("#"));
        assert.ok(first, "HLS 清单没有播放列表或媒体分段");
        const playlist = /#EXT-X-STREAM-INF:/.test(body);
        const prefix = body.slice(0, body.indexOf(first));
        const key_line = [...prefix.matchAll(/^#EXT-X-KEY:([^\r\n]*)/gm)].at(-1)?.[1];
        let encryption;
        if (key_line && !/(?:^|,)METHOD=NONE(?:,|$)/.test(key_line)) {
          assert.ok(/(?:^|,)METHOD=AES-128(?:,|$)/.test(key_line), "不支持的 HLS 加密方式");
          const uri = /(?:^|,)URI="([^"]+)"/.exec(key_line)?.[1];
          assert.ok(uri, "HLS 缺少密钥 URL");
          encryption = { type: "aes-128-cbc", key_url: http_url(uri, url).href,
            iv: /(?:^|,)IV=0x([a-f0-9]+)/i.exec(key_line)?.[1]?.padStart(32, "0")
              || BigInt(/#EXT-X-MEDIA-SEQUENCE:(\d+)/.exec(body)?.[1] || 0).toString(16).padStart(32, "0") };
        }
        const direct_audio = /\.(mp3|aac|m4a|ogg|wav)(?:[?#]|$)/i.exec(first)?.[1]?.toLowerCase();
        targets = [{ url: http_url(first, url).href, type: direct_audio ? ({ mp3: "audio/mpeg", aac: "audio/aac", m4a: "audio/mp4", ogg: "audio/ogg", wav: "audio/wav" })[direct_audio] : playlist ? item.type : "application/octet-stream", encryption }];
        for (const match of body.matchAll(/^#EXT-X-(MAP|MEDIA):([^\r\n]*)/gm)) {
          if (match[1] === "MEDIA" && !/(?:^|,)TYPE=AUDIO(?:,|$)/.test(match[2])) continue;
          const uri = /(?:^|,)URI="([^"]+)"/.exec(match[2])?.[1];
          if (uri && !targets.some(target => target.role === match[1])) targets.push({ url: http_url(uri, url).href,
            type: match[1] === "MEDIA" ? item.type : "application/octet-stream", role: match[1] });
        }
      }
      result.children = [];
      for (const target of targets) result.children.push(await probe_media({ ...target, headers: item.headers, range_bytes: item.range_bytes }, options, depth + 1, visited));
      assert.ok(result.children.every(child => child.ok), "播放清单引用的媒体无效：" + result.children.filter(child => !child.ok).map(child => child.error).join("；"));
    } else {
      if (item.role === "key") {
        assert.equal(bytes.length, 16, "HLS AES-128 密钥必须为 16 字节");
        options.keys.set(item.url, bytes); result.validation = "key_length";
        result.ok = true; result.duration_ms = Date.now() - started; return result;
      }
      let key;
      if (item.encryption?.type === "aes-128-cbc") {
        const key_result = await probe_media({ id: item.id + ":key", url: item.encryption.key_url, type: "application/octet-stream", role: "key", headers: item.headers }, options, depth + 1, visited);
        result.key_check = key_result;
        assert.ok(key_result.ok, "HLS 密钥无效：" + key_result.error);
        key = options.keys.get(item.encryption.key_url);
      }
      bytes = decrypt_prefix(bytes, item.encryption, key);
      // CDN 可协商转码图片；实际响应 MIME 必须通过对应文件头校验。
      let type = item.type?.startsWith("image/") && result.content_type.startsWith("image/") ? result.content_type
        : item.type && item.type !== "application/octet-stream" ? item.type : result.content_type || "application/octet-stream";
      if (item.encryption?.type === "aes-gcm" && item.type.startsWith("image/")) {
        const hex = bytes.subarray(0, 8).toString("hex"), ascii = bytes.toString("ascii", 0, 16);
        type = hex === "89504e470d0a1a0a" ? "image/png" : hex.startsWith("ffd8ff") ? "image/jpeg"
          : /^GIF8[79]a/.test(ascii) ? "image/gif" : ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP" ? "image/webp"
          : ascii.slice(4, 8) === "ftyp" && /avif|avis/.test(bytes.toString("ascii", 8, 64)) ? "image/avif" : type;
        result.detected_content_type = type;
      }
      assert.ok(item.encryption || !result.content_type || result.content_type === "application/octet-stream"
        || result.content_type === "binary/octet-stream" || result.content_type === type
        || /^(?:audio|video)\/(mp4|webm)$/.test(type) && type.split("/")[1] === result.content_type.split("/")[1] && /^(audio|video)\//.test(result.content_type)
        || /^(video|audio)\//.exec(type)?.[1] === /^(video|audio)\//.exec(result.content_type)?.[1] && /^(video|audio)\//.test(type), "媒体 Content-Type 与声明不符");
      if (item.role === "file" && !/^(image|video|audio)\//.test(type)) { check_file_body(type, bytes); result.validation = "file_prefix"; }
      else { check_media_body(type, bytes); result.validation = item.encryption && item.encryption.type !== "mp4-cenc" ? "decrypted_header" : "container_header"; }
      if (item.encryption) result.encryption = item.encryption.type;
      if (item.coverage) result.coverage = item.coverage;
    }
    result.ok = true;
  } catch (error) { result.error = error.message; }
  finally { await response?.body?.cancel().catch(() => {}); }
  result.duration_ms = Date.now() - started;
  return result;
}

export async function check_get_media(value, { fetch_impl = fetch, signal = AbortSignal.timeout(120000) } = {}) {
  const sampled = new Set();
  const resources = value.resources.filter(info => {
    const group = info.resource.metadata?.manifest_id;
    if (!group || !info.resource.metadata.segment) return true;
    if (sampled.has(group)) return false;
    sampled.add(group); return true;
  });
  const items = resources.flatMap(info => info.endpoints.filter(endpoint => endpoint.enabled === 1).map((endpoint, index) => ({
    id: info.resource.unique_id + (info.endpoints.length > 1 ? ":endpoint-" + index : ""),
    url: endpoint.url, type: info.resource.kind, headers: endpoint.headers,
    range_bytes: info.resource.metadata?.http_range_bytes, role: info.content_assets?.[0]?.role, encryption: info.resource.metadata?.encryption,
    ...(info.resource.metadata?.manifest_id && info.resource.metadata.segment ? { coverage: { manifest_id: info.resource.metadata.manifest_id, sampled_segments: 1, total_segments: info.resource.metadata.segments } } : {}),
  })));
  const results = new Array(items.length), keys = new Map();
  let next = 0;
  await Promise.all(Array.from({ length: 2 }, async () => {
    for (let index; (index = next++) < items.length;) {
      const first = await probe_media(items[index], { fetch_impl, signal, keys });
      if (!signal.aborted && !first.ok && (/timeout|fetch failed|ECONNRESET|EAI_AGAIN/i.test(first.error) || [500, 502, 503, 504].includes(first.status))) {
        const retry = await probe_media(items[index], { fetch_impl, signal, keys });
        retry.attempts = [first, { ...retry }].map(({ ok, status, error, duration_ms }) => ({ ok, status, error, duration_ms }));
        results[index] = retry;
      } else results[index] = first;
    }
  }));
  return results;
}
