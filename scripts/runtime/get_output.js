const get_mime = /^[a-z][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+-]*$/i;
function get_error(message) { throw new Error("提取结果：" + message); }
function get_url(value, optional = false) {
  if (optional && (value === "" || value == null)) return "";
  let url;
  try { if (typeof value === "string") url = new URL(value); } catch {}
  if (!url || !["https:", "http:"].includes(url.protocol) || url.username || url.password) get_error("URL 必须是无凭据的 HTTP(S) 地址");
  return url.href;
}
function get_number(value, name) {
  if (value == null || value === "") return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || !["fps", "duration"].includes(name) && !Number.isSafeInteger(value)) get_error(name + " 必须是精确的非负数或 null");
  if (value === 0 && ["width", "height", "fps", "bitrate"].includes(name)) return null;
  return value;
}
function get_size(value) {
  if (value == null || value === "") return null;
  if (typeof value === "number" && !Number.isSafeInteger(value) || !/^\d+$/.test(String(value))) get_error("size 必须是精确的非负整数字符串");
  return String(value).replace(/^0+(?=\d)/, "");
}
function get_headers(value = {}) {
  if (!value || typeof value !== "object" || Array.isArray(value)) get_error("headers 必须是对象");
  const headers = {};
  for (const [name, text] of Object.entries(value)) {
    const key = name.toLowerCase();
    if (!["referer", "user-agent", "origin", "accept"].includes(key) || typeof text !== "string" || /[\r\n\0]/.test(text)) get_error("不支持的媒体请求头：" + name);
    if (Object.hasOwn(headers, key)) get_error("媒体请求头重复：" + key);
    headers[key] = text;
  }
  return headers;
}
function get_encryption(value) {
  if (value == null) return;
  if (!value || typeof value !== "object" || Array.isArray(value)) get_error("加密参数无效");
  if (value.type === "aes-128-cbc") {
    get_url(value.key_url);
    if (!/^[a-f0-9]{32}$/i.test(value.iv || "")) get_error("HLS IV 无效");
  } else if (value.type === "aes-gcm") {
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value.key || "") || ![24, 32, 44].includes(value.key.length) || !/^[A-Za-z0-9+/]+={0,2}$/.test(value.nonce || "") || value.nonce.length > 64) get_error("AES-GCM 密钥或 nonce 无效");
  } else if (value.type === "wechat-isaac64") {
    if (!/^\d{1,20}$/.test(value.seed || "") || BigInt(value.seed) > 18446744073709551615n || value.limit !== 131072) get_error("视频号加密参数无效");
  } else if (value.type === "mp4-cenc") {
    if (!/^[a-f0-9]{32}$/i.test(value.key || "")) get_error("CENC 密钥无效");
  } else get_error("不支持的加密方式");
}
function get_format(type) {
  return /mpegurl/i.test(type) ? "m3u8" : type === "application/dash+xml" ? "mpd" : type === "audio/mp4" ? "m4a" : type.split("/")[1].replace(/^x-/, "");
}
function get_expiration(url) {
  const parsed = new URL(url);
  const expires = parsed.searchParams.get("expire") || parsed.searchParams.get("deadline") || /\/expire\/(\d+)(?:\/|$)/.exec(parsed.pathname)?.[1];
  const milliseconds = Number(expires) * 1000;
  return expires && Number.isSafeInteger(milliseconds) && milliseconds > 0 ? milliseconds : null;
}
function build_get_result(value) {
  if (!/^[a-z0-9][a-z0-9_]*$/.test(value.platform_id || "") || typeof value.id !== "string" || !value.id.trim() || typeof value.title !== "string" || !value.title.trim() || !Array.isArray(value.items) || !["article", "album", "collection"].includes(value.content_type) && !value.items.length) get_error("必须包含平台、稳定 ID、标题和资源");
  const id = value.platform_id + ":" + value.id, items = [...value.items], cover = get_url(value.image, true);
  if (cover && !items.some(item => item.url === cover)) {
    const address = new URL(cover);
    const extension = /^(png|webp|gif|avif)$/.exec(address.searchParams.get("wx_fmt"))?.[1] || address.pathname.toLowerCase().match(/(?:\.|mmbiz_)(png|webp|gif|avif|svg)(?:@.*|\/.*)?$/)?.[1];
    items.push({ id: "cover", url: cover, type: extension ? "image/" + (extension === "svg" ? "svg+xml" : extension) : "image/jpeg", role: "cover" });
  }
  const resources = items.map((item, index) => {
    if (!item || !get_mime.test(item.type) || typeof item.id !== "string" || !item.id) get_error("资源需要稳定 ID 和媒体 MIME 类型");
    const mime = item.type.toLowerCase(), is_manifest = /application\/(?:vnd\.apple\.mpegurl|x-mpegurl|dash\+xml)/.test(mime);
    const kind = item.media_kind || (mime.startsWith("image/") ? "image" : mime.startsWith("audio/") ? "audio" : mime.startsWith("video/") || is_manifest ? "video" : "file");
    if (!["image", "audio", "video", "file"].includes(kind)) get_error("媒体种类无效");
    if (kind === "file" && item.role !== "key" && !["file", "collection", "article"].includes(value.content_type)) get_error("此内容类型不允许文件资源");
    const metadata = { ...(item.metadata || {}), width: get_number(item.width, "width"), height: get_number(item.height, "height"), fps: get_number(item.fps, "fps"), bitrate: get_number(item.bitrate, "bitrate"), codec: String(item.codecs || ""), quality: String(item.quality || ""), has_video: Number(kind === "video" && item.has_video !== false), has_audio: Number(kind === "audio" || item.has_audio === true), ...(item.segment === undefined ? {} : { segment: item.segment, segments: item.segments }) };
    return { resource: { content_id: id, unique_id: id + ":" + item.id, name: item.id, kind: mime, type: is_manifest ? "stream" : "file", size: get_size(item.length), merge_order: index, metadata },
      endpoints: [...new Set([item.url, ...(item.backup_urls || [])])].map(url => {
        const address = get_url(url); return { protocol: new URL(address).protocol.slice(0, -1), url: address, headers: get_headers(item.headers), enabled: 1 };
      }), content_assets: [{ kind, role: item.role || (kind === "video" ? "video_variant" : kind === "audio" ? "audio_variant" : kind === "image" ? "image" : "file"), asset_key: item.id, relation: "source" }] };
  });
  const videos = resources.filter(info => info.resource.metadata.has_video);
  const preference = (a, b) => Number(a.resource.type === "stream") - Number(b.resource.type === "stream") || (b.resource.metadata.height || 0) - (a.resource.metadata.height || 0) || (b.resource.metadata.bitrate || 0) - (a.resource.metadata.bitrate || 0);
  const document = ["article", "album", "collection"].includes(value.content_type);
  const selected = ["file", "audio"].includes(value.content_type) ? resources.find(info => info.content_assets[0].role !== "cover" && (value.content_type === "file" || info.resource.kind.startsWith("audio/"))) : [...videos].sort(preference)[0];
  if (!document && !selected) get_error("视频内容缺少视频资源");
  const url = document ? get_url(value.link) : selected.endpoints[0].url;
  const content = { id, platform_id: value.platform_id, external_id: value.id, type: value.content_type || "video", subtype: value.subtype || "long_video", title: value.title.trim(), description: String(value.description || ""), url, source_url: get_url(value.link), cover_url: cover, publish_time: get_number(value.publish_time, "publish_time"), view_count: get_number(value.view_count, "view_count"), metadata: value.metadata || {} };
  const account = value.account?.external_id ? { id: value.platform_id + ":" + value.account.external_id, platform_id: value.platform_id, external_id: String(value.account.external_id), nickname: String(value.account.nickname || ""), avatar_url: get_url(value.account.avatar_url, true), profile_url: get_url(value.account.profile_url, true) } : null;
  const video_detail = (video_id, sources, duration) => {
    const preferred = [...sources].sort(preference)[0];
    if (!preferred) get_error("视频详情缺少资源");
    const variants = sources.map(info => ({ video_id, variant_key: info.content_assets[0].asset_key, spec: info.resource.name, quality: info.resource.metadata.quality, width: info.resource.metadata.width, height: info.resource.metadata.height, fps: info.resource.metadata.fps, bitrate: info.resource.metadata.bitrate, size: info.resource.size, codec: info.resource.metadata.codec, format: get_format(info.resource.kind), stream_type: info.resource.type === "stream" ? "manifest" : info.resource.metadata.has_audio ? "progressive" : "video_only", has_video: 1, has_audio: info.resource.metadata.has_audio, is_default: Number(info === preferred), url: info.endpoints[0].url, url_expires_at: get_expiration(info.endpoints[0].url), metadata: info.resource.metadata }));
    const metadata = preferred.resource.metadata;
    return { id: video_id, ...(value.manifests?.length ? { manifests: value.manifests } : {}), duration: get_number(duration, "duration"), width: metadata.width, height: metadata.height, fps: metadata.fps, bitrate: metadata.bitrate, size: preferred.resource.size, codec: metadata.codec, format: get_format(preferred.resource.kind), url: preferred.endpoints[0].url, variants };
  };
  const extension = document ? value[content.type] : ["file", "audio"].includes(content.type) ? { id, url, size: selected.resource.size, format: get_format(selected.resource.kind), duration: get_number(value.duration, "duration") } : video_detail(id, videos, value.duration);
  if (!extension || !Array.isArray(extension.images) && ["article", "album"].includes(content.type)) get_error("文章或图集详情缺失");
  const data = content.type === "collection" ? { ...extension, id, entry_count: extension.entries?.length } : document ? { ...extension, id, image_count: extension.images.length, images: extension.images.map(image => ({ ...image, [content.type + "_id"]: id })) } : extension;
  const content_details = [{ type: content.type, key: id, data }];
  if (document) for (const video of value.videos || []) {
    const video_id = id + ":" + video.id;
    content_details.push({ type: "video", key: video_id, data: video_detail(video_id, videos.filter(info => video.asset_keys.includes(info.content_assets[0].asset_key)), video.duration), relation: { source_content_id: id, target_content_id: video_id, type: "contains" } });
  }
  return { kind: "get", schema_version: 1, content, account, content_details, resources };
}

export function normalize_get_result(value) {
  if (value?.kind !== "get") get_error("kind 必须为 get");
  if (value.schema_version === undefined) value = build_get_result(value);
  if (value.schema_version !== 1) get_error("schema_version 必须为 1");
  const { content, account, content_details, resources } = value;
  if (!content || !/^[a-z0-9][a-z0-9_]*$/.test(content.platform_id || "") || typeof content.external_id !== "string" || !content.external_id || content.id !== content.platform_id + ":" + content.external_id || !["video", "live", "article", "album", "collection", "file", "audio"].includes(content.type) || typeof content.title !== "string" || !content.title.trim()) get_error("content 的类型、身份或标题无效");
  for (const key of ["url", "source_url", "cover_url"]) get_url(content[key], key === "cover_url");
  for (const key of ["publish_time", "view_count"]) get_number(content[key], key);
  if (account && (account.platform_id !== content.platform_id || account.id !== content.platform_id + ":" + account.external_id)) get_error("account 身份无效");
  if (account) for (const key of ["avatar_url", "profile_url"]) get_url(account[key], true);
  const resource_limit = ["article", "album", "collection"].includes(content.type) || content_details?.[0]?.data?.manifests?.length ? 10000 : 256;
  if (!Array.isArray(resources) || !["article", "album", "collection"].includes(content.type) && !resources.length || resources.length > resource_limit) get_error("资源数量无效（最多 " + resource_limit + " 个，纯文字文章允许为空）");
  const identities = new Set(), urls = new Set(), assets = new Map();
  for (const info of resources) {
    const resource = info?.resource;
    if (!resource || resource.content_id !== content.id || typeof resource.unique_id !== "string" || !resource.unique_id || identities.has(resource.unique_id) || !get_mime.test(resource.kind) || !["file", "stream"].includes(resource.type)) get_error("资源身份、MIME 类型或资源类型无效");
    identities.add(resource.unique_id);
    if (resource.size !== null && typeof resource.size !== "string") get_error("size 必须是字符串或 null");
    get_size(resource.size);
    if (!Number.isSafeInteger(resource.merge_order) || resource.merge_order < 0 || !resource.metadata || ![0, 1].includes(resource.metadata.has_video) || ![0, 1].includes(resource.metadata.has_audio)) get_error("资源顺序或媒体标记无效");
    for (const key of ["width", "height", "fps", "bitrate"]) get_number(resource.metadata[key], key);
    get_encryption(resource.metadata.encryption);
    if (!Array.isArray(info.endpoints) || !info.endpoints.length || info.endpoints.length > 16 || !info.endpoints.some(endpoint => endpoint.enabled === 1)) get_error("资源必须包含 1–16 个端点和启用端点");
    for (const endpoint of info.endpoints) {
      const url = get_url(endpoint.url);
      if (![0, 1].includes(endpoint.enabled) || endpoint.protocol !== new URL(url).protocol.slice(0, -1)) get_error("端点协议或状态无效");
      endpoint.headers = get_headers(endpoint.headers);
      if (endpoint.enabled === 1) urls.add(url);
    }
    if (!Array.isArray(info.content_assets) || !info.content_assets.length || info.content_assets.some(asset => !["video", "audio", "image", "file"].includes(asset.kind) || !asset.asset_key || !asset.role || asset.relation !== "source")) get_error("资源资产引用无效");
    for (const asset of info.content_assets) { if (assets.has(asset.asset_key)) get_error("资源资产键重复"); assets.set(asset.asset_key, info); }
  }
  if (!["article", "album", "collection"].includes(content.type) && !urls.has(content.url) || content.cover_url && !urls.has(content.cover_url)) get_error("content URL 必须对应资源端点");
  if (!Array.isArray(content_details) || !content_details.length || content_details.length > 257 || content_details[0]?.key !== content.id || content_details[0]?.type !== content.type || content_details[0]?.data?.id !== content.id) get_error("content_details 关联无效");
  const detail_keys = new Set();
  for (const entry of content_details) {
    if (detail_keys.has(entry.key) || entry.data?.id !== entry.key) get_error("详情身份重复或无效");
    detail_keys.add(entry.key); const detail = entry.data;
    if (entry.key !== content.id && (entry.type !== "video" || entry.relation?.type !== "contains" || entry.relation.source_content_id !== content.id || entry.relation.target_content_id !== entry.key)) get_error("子视频关系无效");
    if (entry.type === "collection") {
      if (!Array.isArray(detail.entries) || !detail.entries.length || detail.entries.length > 10000 || detail.entry_count !== detail.entries.length) get_error("目录条目无效");
      const ids = new Set();
      for (const member of detail.entries) { if (typeof member.id !== "string" || !member.id || ids.has(member.id) || typeof member.title !== "string" || !member.title.trim()) get_error("目录身份或标题无效"); ids.add(member.id); get_url(member.url); if (member.asset_key && !assets.has(member.asset_key)) get_error("目录文件资源关联无效"); }
      continue;
    }
    if (["file", "audio"].includes(entry.type)) {
      if (!urls.has(get_url(detail.url)) || detail.url !== content.url) get_error("文件或音频地址关联无效");
      get_size(detail.size); get_number(detail.duration, "duration"); continue;
    }
    if (["article", "album"].includes(entry.type)) {
      if (!Array.isArray(detail.images) || detail.image_count !== detail.images.length) get_error("图片列表无效");
      if (entry.type === "article" && (detail.type !== "html" || typeof detail.html !== "string" || typeof detail.text !== "string" || !detail.html.trim() && !resources.length)) get_error("文章正文无效");
      if (entry.type === "album" && !detail.images.length) get_error("图集图片为空");
      const keys = new Set();
      for (const image of detail.images) {
        if (image[entry.type + "_id"] !== content.id || keys.has(image.image_key) || !["still", "live_photo"].includes(image.image_type) || !assets.get(image.image_key)?.endpoints.some(endpoint => endpoint.enabled === 1 && endpoint.url === get_url(image.url)) || !assets.get(image.image_key).resource.kind.startsWith("image/") || !Number.isSafeInteger(image.sort_order) || image.sort_order < 0) get_error("图片资源关联无效");
        keys.add(image.image_key); for (const key of ["width", "height"]) get_number(image[key], key);
        if (image.image_type === "live_photo") {
          if (!image.live_photo?.formats?.length || !image.live_photo.formats.some(format => format.url === image.live_photo.url)) get_error("实况图格式无效");
          for (const format of image.live_photo.formats) { if (!assets.get(format.asset_key)?.resource.metadata.has_video || !assets.get(format.asset_key).endpoints.some(endpoint => endpoint.enabled === 1 && endpoint.url === get_url(format.url))) get_error("实况图视频关联无效"); get_number(format.duration_ms, "duration_ms"); get_size(format.size); }
        }
      }
      continue;
    }
    get_number(detail.duration, "duration");
    if (detail.manifests !== undefined) {
      if (!Array.isArray(detail.manifests) || detail.manifests.length > 32) get_error("播放清单数量无效");
      const ids = new Set();
      for (const manifest of detail.manifests) {
        if (typeof manifest.id !== "string" || !manifest.id || ids.has(manifest.id) || manifest.type !== "hls" || typeof manifest.body !== "string" || !manifest.body.startsWith("#EXTM3U") || manifest.body.length > 2 * 1024 * 1024 || !Array.isArray(manifest.segments) || !manifest.segments.length || manifest.segments.length > 10000) get_error("播放清单无效");
        ids.add(manifest.id); get_url(manifest.source_url); const keys = new Set();
        for (const segment of manifest.segments) {
          const source = assets.get(segment.asset_key);
          if (keys.has(segment.asset_key) || source?.resource.metadata.manifest_id !== manifest.id || !source.endpoints.some(endpoint => endpoint.enabled === 1 && endpoint.url === get_url(segment.url)) || !(segment.duration > 0) || !Number.isFinite(segment.duration) || !Number.isSafeInteger(segment.sequence) || segment.sequence < 0) get_error("播放清单分段关联无效");
          keys.add(segment.asset_key);
        }
      }
    }
    if (!Array.isArray(detail.variants) || !detail.variants.length) get_error("视频必须包含 variants");
    const keys = new Set();
    for (const variant of detail.variants) {
      const source = assets.get(variant.variant_key);
      if (variant.video_id !== entry.key || !variant.variant_key || keys.has(variant.variant_key) || !urls.has(get_url(variant.url)) || !["progressive", "video_only", "manifest"].includes(variant.stream_type) || variant.has_video !== 1 || ![0, 1].includes(variant.has_audio) || ![0, 1].includes(variant.is_default) || !source?.resource.metadata.has_video || variant.has_audio !== source.resource.metadata.has_audio || !source.endpoints.some(endpoint => endpoint.enabled === 1 && endpoint.url === variant.url)) get_error("视频变体无效");
      keys.add(variant.variant_key); for (const key of ["width", "height", "fps", "bitrate", "url_expires_at"]) get_number(variant[key], key); get_size(variant.size);
    }
    if (detail.variants.filter(variant => variant.is_default).length !== 1 || entry.key === content.id && detail.url !== content.url || !detail.variants.some(variant => variant.is_default && variant.url === detail.url)) get_error("默认视频变体不一致");
  }
  return { kind: "get", schema_version: 1, content, account: account || null, content_details, resources };
}
