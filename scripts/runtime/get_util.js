import { utils } from "@findrss/util";

const user_agent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36";
function fail(message, code = "UPSTREAM_INVALID_RESPONSE") { throw Object.assign(new Error(message), { code }); }
function unwrap(result) {
  if (result?.error) {
    const error = result.error instanceof Error ? result.error : new Error(result.error.message || String(result.error));
    error.code = result.code || result.error.code || error.code; throw error;
  }
  return result.data;
}
function url(value, hosts) {
  const text = String(value || "").trim();
  const match = /^(https?):\/\/([a-z0-9.-]+)(?::(\d+))?(\/[^?#]*)?(\?[^#]*)?(?:#.*)?$/i.exec(text);
  if (!match || /[\s\\\u0000-\u001f]/.test(text) || text.length > 8192 || match[2].endsWith(".")
    || hosts && (!hosts.includes(match[2].toLowerCase()) || match[3])) fail("需要有效的官方 HTTP(S) 内容链接", "INVALID_PARAMETER");
  const params = Object.create(null);
  for (const part of (match[5] || "").slice(1).split("&").filter(Boolean)) {
    const separator = part.indexOf("="), key = decodeURIComponent(separator < 0 ? part : part.slice(0, separator));
    const value = decodeURIComponent((separator < 0 ? "" : part.slice(separator + 1)).replace(/\+/g, " "));
    if (Object.hasOwn(params, key) && params[key] !== value) fail("链接参数重复：" + key, "INVALID_PARAMETER");
    params[key] = value;
  }
  return { href: text.split("#")[0], origin: match[1].toLowerCase() + "://" + match[2].toLowerCase() + (match[3] ? ":" + match[3] : ""),
    hostname: match[2].toLowerCase(), pathname: match[4] || "/", search: match[5] || "", params };
}
function share_url(value) {
  const urls = String(value || "").match(/https?:\/\/[^\s<>]+/g) || [];
  if (urls.length !== 1) fail("分享文本须包含一个有效的来源链接", "INVALID_PARAMETER");
  return urls[0].replace(/[，。；！、]+$/, "");
}
function uint64_id(value) {
  if (/^\d+$/.test(value)) return value;
  if (!/^[A-Za-z0-9_-]{1,11}$/.test(value)) fail("视频号链接编号无效", "INVALID_PARAMETER");
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const source = value.replace(/-/g, "+").replace(/_/g, "/");
  let bits = 0, count = 0, result = 0n;
  for (const char of source) {
    bits = bits << 6 | alphabet.indexOf(char); count += 6;
    if (count >= 8) { count -= 8; result = result << 8n | BigInt(bits >>> count & 255); }
  }
  return result.toString();
}
function query(values) { return Object.entries(values).map(([key, value]) => encodeURIComponent(key) + "=" + encodeURIComponent(String(value))).join("&"); }
function absolute(value, base) {
  const decoded = utils.decode_entities(utils.decode_entities(String(value || "")));
  if (!decoded.trim()) return "";
  const resolved = utils.absolute_url(decoded, base);
  if (resolved.error) return "";
  try { return url(resolved.data).href; } catch { return ""; }
}
function headers(referer) { return { "User-Agent": user_agent, Referer: referer }; }
async function request(ctx, target, options = {}, permission = "") {
  if (!permission && !options.include_headers) permission = ctx.route.permissions?.cookies?.find(entry => entry.origin === url(target).origin)?.id || "";
  const outgoing = { ...options, headers: { ...headers(url(target).origin + "/"), ...options.headers } };
  if (permission) {
    const acquired = await ctx.cookies.get(permission);
    if (!acquired.error) outgoing.cookies = acquired.data;
    else if (options.require_cookies) throw acquired.error;
  }
  delete outgoing.require_cookies;
  if (!outgoing.cookies) delete outgoing.cookie_headers;
  let result = await utils.request_text(ctx, target, outgoing);
  if (outgoing.cookies && !options.require_cookies && ["COOKIE_REQUIRED", "SCRIPT_COOKIE_PERMISSION_REQUIRED"].includes(result.code || result.error?.code)) {
    delete outgoing.cookies; delete outgoing.cookie_headers;
    result = await utils.request_text(ctx, target, outgoing);
  }
  return unwrap(result);
}
async function page(ctx, target, options = {}) {
  try {
    const html = await request(ctx, target, options);
    if (!/<title>\s*(?:Just a moment|Attention Required)|_cf_chl_opt|id=["']challenge-form["']/i.test(html)) return html;
    fail("页面需要完成访问验证", "UPSTREAM_ACCESS_DENIED");
  } catch (error) {
    if (ctx.env?.BROWSER_ENABLED !== true || !["UPSTREAM_ACCESS_DENIED", "UPSTREAM_AUTH_REQUIRED", "COOKIE_REQUIRED", "SCRIPT_COOKIE_PERMISSION_REQUIRED"].includes(error.code)) throw error;
    ctx.log("页面访问验证，改用浏览器读取", { url: target });
    const rendered = unwrap(await ctx.puppeteer.navigate(target, { wait_ms: 2000 }));
    if (!rendered?.html || /<title>\s*(?:Just a moment|Attention Required)|_cf_chl_opt|id=["']challenge-form["']/i.test(rendered.html)) fail("浏览器仍需完成访问验证", "UPSTREAM_AUTH_REQUIRED");
    return rendered.html;
  }
}
async function json(ctx, target, options = {}, permission = "") {
  const value = await request(ctx, target, options, permission);
  return parse_json(typeof value === "string" ? value : value.text);
}
function parse_json(source) {
  let output = "", quoted = false, escaped = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) { output += char; if (escaped) escaped = false; else if (char === "\\") escaped = true; else if (char === '"') quoted = false; continue; }
    if (char === '"') { quoted = true; output += char; continue; }
    if (char === "-" || /\d/.test(char)) {
      const number = /^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(source.slice(i))?.[0];
      if (number) { output += /^-?\d+$/.test(number) && !Number.isSafeInteger(Number(number)) ? JSON.stringify(number) : number; i += number.length - 1; continue; }
    }
    if (source.startsWith("undefined", i) && /[\s,:\[]/.test(source[i - 1] || " ") && /[\s,}\]]/.test(source[i + 9] || " ")) { output += "null"; i += 8; continue; }
    output += char;
  }
  return unwrap(utils.parseJSON(output));
}
function embedded(html, marker, optional = false) {
  const match = new RegExp(marker.source, marker.flags.replace(/[gy]/g, "")).exec(html);
  if (!match) { if (optional) return null; fail("页面缺少初始化数据"); }
  const source = html.slice(match.index + match[0].length).trimStart();
  const encoded = /^JSON\.parse\(\s*("(?:[^"\\]|\\.)*")\s*\)/.exec(source);
  if (encoded) return parse_json(JSON.parse(encoded[1]));
  if (!/^[{\[]/.test(source)) fail("页面初始化数据不是对象");
  let depth = 0, quoted = "", escaped = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) { if (escaped) escaped = false; else if (char === "\\") escaped = true; else if (char === quoted) quoted = ""; }
    else if (char === '"' || char === "'") quoted = char;
    else if (char === "{" || char === "[") { if (++depth > 128) fail("初始化数据嵌套过深"); }
    else if ((char === "}" || char === "]") && --depth === 0) { const data = source.slice(0, i + 1); try { return parse_json(data); } catch { return literal(data); } }
  }
  fail("页面初始化数据不完整");
}
function literal(source, resolve = () => fail("初始化引用不存在")) {
  source = source.slice(0, 4 * 1024 * 1024 + 1);
  let offset = 0;
  const skip = () => { while (/\s/.test(source[offset] || "!") && offset < source.length) offset++; };
  const take = token => { skip(); if (!source.startsWith(token, offset)) throw new Error("初始化数据格式变化"); offset += token.length; };
  function read(depth = 0) {
    if (depth > 64 || offset > 4 * 1024 * 1024) throw new Error("初始化数据过大");
    skip();
    if (source.startsWith("$R[", offset)) {
      const match = /^\$R\[(\d+)\]/.exec(source.slice(offset));
      if (!match) fail("初始化引用无效");
      offset += match[0].length; skip();
      if (source[offset] === "=" && source[offset + 1] !== "=") { offset++; return read(depth + 1); }
      return resolve(Number(match[1]));
    }
    for (const [token, result] of [["!0", true], ["!1", false], ["void 0", null], ["undefined", null]]) {
      if (source.startsWith(token, offset)) { offset += token.length; return result; }
    }
    const start = source[offset++];
    let value;
    if (start === "{" || start === "[") {
      const object = start === "{", end = object ? "}" : "]";
      value = object ? Object.create(null) : [];
      skip();
      while (source[offset] !== end) {
        let key;
        if (object) {
          if (source[offset] === "'" || source[offset] === '"') key = read(depth + 1);
          else { key = /^[A-Za-z_$][\w$]*/.exec(source.slice(offset))?.[0]; if (!key) throw new Error("初始化字段无效"); offset += key.length; }
          take(":");
        }
        const child = read(depth + 1);
        if (object) { if (Object.hasOwn(value, key)) throw new Error("初始化字段重复"); value[key] = child; }
        else value.push(child);
        skip();
        if (source[offset] !== ",") break;
        offset++; skip();
      }
      take(end);
    } else if (start === "'" || start === '"') {
      value = "";
      let closed = false;
      while (offset < source.length) {
        let char = source[offset++];
        if (char === start) { closed = true; break; }
        if (char === "\\") {
          char = source[offset++];
          if (char === "x" || char === "u") {
            const length = char === "x" ? 2 : 4, hex = source.slice(offset, offset + length);
            if (!new RegExp("^[0-9a-fA-F]{" + length + "}$").test(hex)) throw new Error("初始化转义无效");
            value += String.fromCharCode(parseInt(hex, 16)); offset += length; continue;
          }
          if (char === "\n") continue;
          if (char === "\r") { if (source[offset] === "\n") offset++; continue; }
          char = ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", "0": "\0" })[char] ?? char;
        }
        value += char;
      }
      if (!closed) throw new Error("初始化字符串不完整");
    } else {
      offset--;
      const token = /^(?:-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true\b|false\b|null\b)/.exec(source.slice(offset))?.[0];
      if (!token) throw new Error("初始化包含非字面量表达式");
      offset += token.length; value = /^-?\d+$/.test(token) && !Number.isSafeInteger(Number(token)) ? token : JSON.parse(token);
    }
    skip();
    if (source[offset] === "*") {
      take("*"); take("1");
      if (typeof value !== "string" && typeof value !== "number") throw new Error("初始化数字无效");
      value = Number(value);
      if (!Number.isFinite(value)) throw new Error("初始化数字无效");
    }
    return value;
  }
  const value = read();
  skip();
  return value;
}

function streamed_records(source) {
  const offsets = new Map([...source.matchAll(/\$R\[(\d+)\]\s*=(?!=)/g)].map(match => [Number(match[1]), match.index + match[0].length]));
  if (offsets.size > 50000) fail("初始化引用表过大");
  const cache = new Map(), active = new Set();
  function resolve(index) {
    if (cache.has(index)) return cache.get(index);
    if (active.has(index) || active.size > 64 || !offsets.has(index)) return null;
    active.add(index);
    let value = null;
    try { value = literal(source.slice(offsets.get(index)), resolve); } catch {}
    active.delete(index); cache.set(index, value); return value;
  }
  return [...offsets.keys()].map(resolve).filter(Boolean);
}
function walk(value, predicate, depth = 0, seen = new Set()) {
  if (!value || typeof value !== "object" || seen.has(value) || depth > 64) return [];
  seen.add(value);
  const matches = predicate(value) ? [value] : [];
  for (const child of Object.values(value)) if (child && typeof child === "object") matches.push(...walk(child, predicate, depth + 1, seen));
  return matches;
}
function document(html) { return unwrap(utils.document_nodes(html)); }
function meta(root, name) { return utils.select(root, "meta").find(node => node.attrs.property === name || node.attrs.name === name)?.attrs.content || ""; }
function mime(target, fallback = "image/jpeg") {
  const format = /[?&](?:wx_fmt|format)=(png|webp|gif|avif|jpeg)/i.exec(target)?.[1]
    || /(?:\.|mmbiz_)(png|webp|gif|avif|jpe?g|mp4|m4a|mp3|m3u8|webm|pdf|zip)(?:[/@?#]|$)/i.exec(target)?.[1];
  return ({ png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", jpeg: "image/jpeg", jpg: "image/jpeg",
    mp4: "video/mp4", m4a: "audio/mp4", mp3: "audio/mpeg", m3u8: "application/vnd.apple.mpegurl", webm: "video/webm", pdf: "application/pdf", zip: "application/zip" })[format?.toLowerCase()] || fallback;
}
function identifier(value) {
  if (typeof value === "number" && !Number.isSafeInteger(value)) fail("平台 ID 超出精确整数范围");
  if (!["string", "number", "bigint"].includes(typeof value) || !String(value).trim()) fail("平台缺少稳定 ID");
  return String(value);
}
function first_url(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return first_url(value[0]);
  return value ? first_url(value.url_list || value.urlList || value.url || value.src || value.baseUrl || value.base_url) : "";
}
function image(value, id, referer) {
  const target = absolute(first_url(value), referer);
  if (!target) return null;
  return { id: String(id), url: target, type: mime(target), width: Number(value?.width) || null, height: Number(value?.height) || null, headers: headers(referer) };
}
function video(value, id, referer, extra = {}) {
  const target = absolute(first_url(value), referer);
  if (!target) return null;
  return { id: String(id), url: target, type: mime(target, "video/mp4"), width: Number(value?.width) || null, height: Number(value?.height) || null,
    has_video: true, has_audio: true, headers: headers(referer), ...extra };
}
function images(items) {
  return items.filter(item => item?.type.startsWith("image/") && item.role !== "cover").map((item, index) => ({
    image_key: item.id, sort_order: index, url: item.url, width: item.width || null, height: item.height || null, image_type: "still",
  }));
}
function media_result(platform_id, id, title, link, items, extra = {}) {
  items = items.filter(Boolean);
  const raw = { platform_id, id: identifier(id), title: utils.plain_text(title), link, items, ...extra };
  if (!raw.title) fail("平台未返回内容标题");
  if (!raw.content_type) raw.content_type = raw.videos?.length > 1 ? "article" : items.some(item => item.has_video) ? "video" : images(items).length ? "album" : "article";
  if (raw.content_type === "album") raw.album = { description: raw.description || "", images: images(items) };
  if (raw.content_type === "album" && !raw.album.images.length) fail("平台未返回可用的图片或视频");
  if (raw.content_type === "article") {
    if (!raw.description?.trim() && !items.length) fail("平台未返回正文或媒体");
    raw.article = { type: "html", html: '<p data-n="post-text">' + utils.escape_html(raw.description || raw.title).replace(/\n/g, '<br data-n="post-line-break">') + "</p>" + images(items).map(image => '<img data-n="post-image" src="' + utils.escape_html(image.url) + '">').join(""),
      text: raw.description || raw.title, images: images(items) };
  }
  return raw;
}
function clean_html(value, base, options = {}) {
  const root = typeof value === "string" ? document(value) : value;
  const items = [], image_list = [];
  const allowed = /^(?:article|main|p|div|section|span|h[1-6]|br|hr|strong|b|em|i|u|s|del|blockquote|ul|ol|li|pre|code|table|thead|tbody|tr|th|td|a|img|video|audio|source|figure|figcaption|sub|sup)$/;
  function render(node, depth = 0) {
    if (depth > 128) fail("正文嵌套过深");
    if (node.tag === "text") return utils.escape_html(node.text);
    if (/^(?:script|style|iframe|object|embed|form|input|button|svg|math|nav|footer|header|aside)$/.test(node.tag)) return "";
    const children = node.children.map(child => render(child, depth + 1)).join("");
    if (!allowed.test(node.tag)) return children;
    const attrs = { "data-n": "content-" + node.tag };
    if (node.tag === "img") {
      const item = image(node.attrs["data-src"] || node.attrs["data-original"] || node.attrs.src, "image-" + (image_list.length + 1), base);
      if (!item) return "";
      let existing = items.find(current => current.url === item.url);
      if (!existing) { items.push(item); existing = item; image_list.push(...images([item]).map(image => ({ ...image, sort_order: image_list.length }))); }
      attrs.src = existing.url; attrs.alt = node.attrs.alt || "";
    }
    if (node.tag === "a") { const target = absolute(node.attrs.href, base); if (target) attrs.href = target; }
    if (["video", "audio", "source"].includes(node.tag)) {
      const target = absolute(node.attrs.src || node.attrs["data-src"], base);
      if (target) {
        attrs.src = target;
        const type = mime(target, node.tag === "audio" ? "audio/mpeg" : "video/mp4");
        if (!items.some(item => item.url === target)) items.push({ id: "media-" + (items.length + 1), url: target, type, has_video: type.startsWith("video/") || type.startsWith("application/"), has_audio: true, headers: headers(base) });
      }
      if (node.tag !== "source") attrs.controls = "controls";
    }
    for (const key of ["start", "colspan", "rowspan"]) if (/^\d{1,4}$/.test(node.attrs[key] || "")) attrs[key] = node.attrs[key];
    for (const key of ["class", "data-language"]) if (/^[\w -]{1,128}$/.test(node.attrs[key] || "")) attrs[key] = node.attrs[key];
    return "<" + node.tag + Object.entries(attrs).map(([key, value]) => " " + key + '="' + utils.escape_html(value) + '"').join("") + ">" + children + (/^(?:img|br|hr|source)$/.test(node.tag) ? "" : "</" + node.tag + ">");
  }
  const html = root.tag === "root" ? root.children.map(node => render(node)).join("") : render(root);
  const text = utils.plain_text(html);
  if (!text.trim() && !items.length && !options.allow_empty) fail("页面正文为空或只有验证组件");
  return { html, text, items, images: image_list };
}
function article(platform_id, id, title, link, body, extra = {}) {
  const cleaned = clean_html(body, link);
  const videos = cleaned.items.filter(item => item.has_video).map(item => ({ id: item.id, asset_keys: [item.id] }));
  return { platform_id, id: identifier(id), title: utils.plain_text(title), link, content_type: "article", subtype: "html", items: cleaned.items,
    article: { type: "html", html: cleaned.html, text: cleaned.text, images: cleaned.images }, videos, ...extra };
}
function collection(platform_id, id, title, link, entries, extra = {}) {
  if (!Array.isArray(entries) || !entries.length || entries.length > 10000) fail("目录为空或超过 10000 条");
  const seen = new Set();
  for (const entry of entries) {
    entry.id = identifier(entry.id); url(entry.url);
    if (!entry.title || seen.has(entry.id)) fail("目录标题缺失或 ID 重复");
    seen.add(entry.id);
  }
  return { platform_id, id: identifier(id), title: utils.plain_text(title), link, content_type: "collection", subtype: "collection", items: [], collection: { entries }, ...extra };
}
function account(value, fields = {}) {
  if (!value) return null;
  const id = value[fields.id || "id"] ?? value.uid ?? value.user_id;
  if (id === undefined || id === "") return null;
  return { external_id: identifier(id), nickname: String(value[fields.name || "name"] || value.nickname || value.username || ""),
    avatar_url: absolute(first_url(value[fields.avatar || "avatar"] || value.avatar_url || value.avatar_larger || value.avatar_thumb), fields.base),
    profile_url: fields.profile || "" };
}
function base64(value) {
  const bytes = Array.from(unescape(encodeURIComponent(value)), char => char.charCodeAt(0)), alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let result = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n = bytes[i] << 16 | (bytes[i + 1] || 0) << 8 | (bytes[i + 2] || 0);
    result += alphabet[n >>> 18] + alphabet[n >>> 12 & 63] + (i + 1 < bytes.length ? alphabet[n >>> 6 & 63] : "=") + (i + 2 < bytes.length ? alphabet[n & 63] : "=");
  }
  return result;
}
function base64_text(value) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", source = String(value).replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
  if (!/^[A-Za-z0-9+/]*$/.test(source) || source.length > 1024 * 1024) fail("Base64 数据无效");
  let bits = 0, count = 0, encoded = "";
  for (const char of source) {
    bits = bits << 6 | alphabet.indexOf(char); count += 6;
    if (count >= 8) { count -= 8; encoded += "%" + (bits >>> count & 255).toString(16).padStart(2, "0"); }
  }
  return decodeURIComponent(encoded);
}
function uuid() { return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, char => (char === "x" ? Math.random() * 16 | 0 : Math.random() * 4 | 8).toString(16)); }
function hls_attributes(line) { return Object.fromEntries([...line.matchAll(/([A-Z0-9-]+)=("[^"]*"|[^,]*)/g)].map(match => [match[1], match[2].replace(/^"|"$/g, "")])); }
async function hls(ctx, value, id, duration, referer, depth = 0) {
  if (depth > 4) fail("HLS 清单递归过深");
  const inline = String(value).trimStart().startsWith("#EXTM3U"), address = inline ? referer : absolute(value, referer);
  const body = inline ? value.trim() : (await request(ctx, address, { headers: headers(referer) })).trim();
  if (!body.startsWith("#EXTM3U") || body.length > 2 * 1024 * 1024) fail("HLS 清单无效或过大");
  const lines = body.split(/\r?\n/).map(line => line.trim()), variants = [], audios = [];
  for (const [index, line] of lines.entries()) {
    if (line.startsWith("#EXT-X-STREAM-INF:")) {
      const attrs = hls_attributes(line), target = lines.slice(index + 1).find(line => line && !line.startsWith("#"));
      if (target) variants.push({ url: absolute(target, address), bandwidth: Number(attrs.BANDWIDTH) || 0 });
    }
    if (line.startsWith("#EXT-X-MEDIA:")) { const attrs = hls_attributes(line); if (attrs.TYPE === "AUDIO" && attrs.URI) audios.push(absolute(attrs.URI, address)); }
    if (line.startsWith("#EXT-X-KEY:") && !["NONE", "AES-128"].includes(hls_attributes(line).METHOD)) fail("不支持 DRM/SAMPLE-AES HLS 片源");
  }
  if (variants.length) {
    variants.sort((a, b) => b.bandwidth - a.bandwidth);
    const result = await hls(ctx, variants[0].url, id, duration, referer, depth + 1);
    if (audios[0]) {
      const audio = await hls(ctx, audios[0], id + "-audio", duration, referer, depth + 1);
      for (const item of audio.items) if (item.role !== "key") { item.media_kind = "audio"; item.has_video = false; item.has_audio = true; }
      result.items.push(...audio.items); result.manifests.push(...audio.manifests);
    }
    return result;
  }
  const full_duration = lines.filter(line => line.startsWith("#EXTINF:")).reduce((sum, line) => sum + Number(line.slice(8).split(",")[0]), 0);
  if (!full_duration || !lines.includes("#EXT-X-ENDLIST")) fail("HLS 没有完整的有限媒体清单");
  if (duration > 0 && Math.abs(full_duration - duration) > Math.max(2, duration * 0.01)) fail("HLS 时长与完整内容不符，拒绝返回试看或截断片源");
  if (!inline) return { items: [video(address, id, referer, { type: "application/vnd.apple.mpegurl" })], manifests: [], duration: full_duration };
  const items = [], keys = [], segments = [];
  let encryption = null, sequence = Number(/#EXT-X-MEDIA-SEQUENCE:(\d+)/.exec(body)?.[1] || 0), segment_duration = null;
  for (const line of lines) {
    if (line.startsWith("#EXTINF:")) { segment_duration = Number(line.slice(8).split(",")[0]); continue; }
    if (line.startsWith("#EXT-X-KEY:")) {
      const attrs = hls_attributes(line);
      encryption = attrs.METHOD === "AES-128" ? { type: "aes-128-cbc", key_url: absolute(attrs.URI, address), ...(attrs.IV ? { iv: attrs.IV.replace(/^0x/, "").padStart(32, "0") } : {}) } : null;
      if (encryption && !keys.includes(encryption.key_url)) {
        if (!encryption.key_url) fail("HLS 密钥 URL 无效");
        keys.push(encryption.key_url); items.push({ id: id + "-key-" + keys.length, url: encryption.key_url, type: "application/octet-stream", role: "key", headers: headers(referer) });
      }
      continue;
    }
    if (line.startsWith("#EXT-X-MAP:")) {
      const target = absolute(hls_attributes(line).URI, address);
      if (!target) fail("HLS 初始化 URL 无效");
      items.push(video(target, id + "-init", referer, { has_video: false, has_audio: false, role: "initialization" })); continue;
    }
    if (!line || line.startsWith("#")) continue;
    const target = absolute(line, address);
    if (!target || segments.length >= 10000) fail("HLS 分段 URL 无效或数量过多");
    const asset_key = id + "-segment-" + segments.length;
    items.push(video(target, asset_key, referer, { type: /\.m4s(?:[?#]|$)/.test(target) ? "video/mp4" : "video/mp2t", segment: segments.length + 1,
      metadata: { manifest_id: id, ...(encryption ? { encryption: { ...encryption, iv: encryption.iv || sequence.toString(16).padStart(32, "0") } } : {}) } }));
    segments.push({ asset_key, url: target, duration: segment_duration, sequence: sequence++ });
  }
  if (!segments.length) fail("HLS 分段为空");
  for (const item of items) if (item?.segment) item.segments = segments.length;
  return { items, duration: full_duration, manifests: [{ id, type: "hls", body, source_url: address, segments }] };
}

// 同一模型在普通请求和浏览器会话中运行，浏览器仅负责平台要求的会话 Cookie。
async function drive_model(config, request_json) {
  const quark = config.platform_id === "quark", origin = quark ? "https://pan.quark.cn" : "https://drive.uc.cn";
  const api = quark ? "https://drive-pc.quark.cn" : "https://pc-api.uc.cn", suffix = quark ? "pr=ucpro&fr=pc" : "pr=UCBrowser&fr=pc";
  request_json ||= async (target, data) => {
    const response = await fetch(target, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    if (!response.ok) throw new Error("网盘接口 HTTP " + response.status);
    return JSON.parse((await response.text()).replace(/"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g, token => token.startsWith('"') || !/^-?\d+$/.test(token) || Number.isSafeInteger(Number(token)) ? token : JSON.stringify(token)));
  };
  const files = [], visited = new Set();
  let title = "", root_token = "", author = "";
  async function directory(parent, path, depth = 0) {
    if (depth > 64 || visited.has(parent)) throw new Error("网盘文件树重复或超过 64 层");
    visited.add(parent);
    for (let page = 1; ; page++) {
      if (page > 1000) throw new Error("网盘分页超过限制");
      const payload = await request_json(api + "/1/clouddrive/share/sharepage/v2/detail?" + suffix, {
        pwd_id: config.pwd_id, passcode: config.password, force: 0, page, size: 50, fetch_banner: 1, fetch_share: 1, fetch_total: 1,
        sort: "file_type:asc,file_name:asc", banner_platform: "other", pdir_fid: parent, web_platform: "mac", fetch_error_background: 1,
      });
      if (payload.code !== 0) throw new Error("网盘目录失败：" + (payload.message || payload.msg || payload.code));
      const data = payload.data, detail = data?.detail_info || {}, token = data?.token_info?.stoken || data?.stoken || detail.stoken || detail.share?.stoken || root_token;
      if (!data || !token) throw new Error("网盘缺少分享下载令牌");
      if (parent === "0") { root_token = token; title ||= detail.share?.title || config.pwd_id; author ||= data.token_info?.author?.nick_name || ""; }
      const rows = detail.list || data.list;
      if (!Array.isArray(rows)) throw new Error("网盘目录结构无效");
      for (const row of rows) {
        if (files.length >= 10000) throw new Error("网盘文件超过 10000 条");
        const id = String(row.fid || ""), name = row.file_name || id;
        if (!id || files.some(file => file.id === id)) throw new Error("网盘文件 ID 缺失或重复");
        const entry = { id, name, path: path + name, parent_id: parent, directory: row.dir === true || !row.file && row.file_type === 0,
          size: row.size == null ? null : String(row.size), mime: row.format_type || "application/octet-stream", token, share_fid_token: row.share_fid_token || "" };
        files.push(entry);
        if (entry.directory) await directory(id, entry.path + "/", depth + 1);
      }
      if (rows.length < 50) break;
    }
  }
  await directory("0", "");
  const downloadable = files.filter(file => !file.directory).sort((a, b) => a.token.localeCompare(b.token));
  let social_token = "";
  if (quark && downloadable.length) {
    try {
      const response = await request_json("https://drive-social-api.quark.cn/1/clouddrive/chat/conv/file/acquire_dl_token?pr=ucpro&fr=pc", { conversation_id: "300000" + Math.floor(Date.now() / 1000), conversation_type: 3, msg_id: Date.now() + "000" });
      if (response.code === 0) social_token = response.data?.token || "";
    } catch {}
  }
  for (let start = 0; start < downloadable.length;) {
    let end = start + 1;
    while (end < downloadable.length && end - start < 15 && downloadable[end].token === downloadable[start].token) end++;
    const batch = downloadable.slice(start, end);
    const response = await request_json(api + "/1/clouddrive/file/download?" + suffix + (quark ? "&sys=win32&ve=6.9.7.761" : "&entry=ft"), {
      fids: batch.map(file => file.id), fids_token: batch.map(file => file.share_fid_token), pwd_id: config.pwd_id, stoken: batch[0].token,
      ...(quark ? { speedup_session: "", token: social_token } : {}),
    });
    if (response.code !== 0 || !Array.isArray(response.data)) throw new Error("网盘下载地址不可用：" + (response.message || response.msg || response.code));
    for (const file of batch) {
      const returned = response.data.find(row => String(row.fid) === file.id);
      file.url = returned?.download_url || returned?.url;
      if (!file.url) throw new Error("网盘未返回文件下载地址：" + file.name);
    }
    start = end;
  }
  return { title, author, files: files.map(({ token, share_fid_token, ...file }) => file) };
}
async function drive(ctx, platform_id) {
  const quark = platform_id === "quark", host = quark ? "pan.quark.cn" : "drive.uc.cn";
  const input = url(ctx.query.url, [host]), pwd_id = /^\/s\/([a-zA-Z0-9_-]{6,64})\/?$/.exec(input.pathname)?.[1];
  if (!pwd_id) fail("需要网盘分享链接 /s/<ID>", "INVALID_PARAMETER");
  const link = "https://" + host + "/s/" + pwd_id, config = { platform_id, pwd_id, password: String(ctx.query.password || input.params.passcode || input.params.pwd || "") };
  let data;
  try {
    await request(ctx, link, { session: true });
    data = await drive_model(config, (target, body) => json(ctx, target, { session: true, method: "POST", headers: { ...headers("https://" + host + "/"), Origin: "https://" + host, "Content-Type": "application/json" }, body: JSON.stringify(body) }));
  } catch (error) {
    if (ctx.env?.BROWSER_ENABLED !== true) throw error;
    ctx.log("网盘读取需要浏览器会话", error.message);
    data = unwrap(await ctx.puppeteer.navigate(link, { wait_ms: 1000, args: [config] }, drive_model));
  }
  const items = data.files.filter(file => !file.directory).map(file => ({ id: "file-" + file.id, url: absolute(file.url, link), type: /^[a-z][a-z0-9.+-]*\/[a-z0-9.+-]+$/i.test(file.mime) ? file.mime : "application/octet-stream",
    length: file.size, headers: { ...headers("https://" + host + "/"), "User-Agent": quark ? user_agent + " QuarkPC/6.9.7.761 QuarkCloudDrivePC/6.9.7.761 quark-cloud-drive/2.5.40" : user_agent }, metadata: { path: file.path, filename: file.name } }));
  return collection(platform_id, pwd_id, data.title, link, data.files.map(file => ({ id: file.id, title: file.name, url: file.directory ? link + "?pdir_fid=" + encodeURIComponent(file.id) : absolute(file.url, link),
    type: file.directory ? "folder" : "file", path: file.path, parent_id: file.parent_id, size: file.size, ...(file.directory ? {} : { asset_key: "file-" + file.id }) })), { subtype: "folder", items, metadata: { author: data.author } });
}

function md5(value) {
  const bytes = Array.from(unescape(encodeURIComponent(value)), char => char.charCodeAt(0));
  const length = bytes.length;
  bytes.push(128);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 0; i < 8; i++) bytes.push(Math.floor(length * 8 / 2 ** (8 * i)) & 255);
  const state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
  const shifts = [[7, 12, 17, 22], [5, 9, 14, 20], [4, 11, 16, 23], [6, 10, 15, 21]];
  for (let offset = 0; offset < bytes.length; offset += 64) {
    const words = Array.from({ length: 16 }, (_, i) => bytes[offset + i * 4] | bytes[offset + i * 4 + 1] << 8 | bytes[offset + i * 4 + 2] << 16 | bytes[offset + i * 4 + 3] << 24);
    let [a, b, c, d] = state;
    for (let i = 0; i < 64; i++) {
      const group = i >> 4;
      const f = group === 0 ? (b & c) | (~b & d) : group === 1 ? (d & b) | (~d & c) : group === 2 ? b ^ c ^ d : c ^ (b | ~d);
      const index = group === 0 ? i : group === 1 ? (5 * i + 1) % 16 : group === 2 ? (3 * i + 5) % 16 : 7 * i % 16;
      const sum = (a + f + Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) + words[index]) | 0;
      const shift = shifts[group][i % 4];
      [a, b, c, d] = [d, (b + ((sum << shift) | (sum >>> (32 - shift)))) | 0, b, c];
    }
    for (const [i, word] of [a, b, c, d].entries()) state[i] = (state[i] + word) | 0;
  }
  return state.flatMap(word => [0, 8, 16, 24].map(shift => ((word >>> shift) & 255).toString(16).padStart(2, "0"))).join("");
}

export const get = Object.freeze({ user_agent, fail, unwrap, md5, url, share_url, uint64_id, query, absolute, headers, request, page, json, parse_json, embedded, literal, streamed_records, walk, document, meta, mime,
  identifier, first_url, image, video, images, media_result, clean_html, article, collection, account, base64, base64_text, uuid, drive, hls,
  crypto: async (operation, value) => JSON.parse(await __getCrypto(operation, JSON.stringify(value))),
});
