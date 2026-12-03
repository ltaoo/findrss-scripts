import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "视频号", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 512 512\" data-n=\"wxchannels-platform-icon\"><path fill=\"none\" stroke=\"#fa9d3b\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"42\" d=\"M256 256C214 214 174 112 122 112c-46 0-70 54-44 139 28 140 82 260 142 33l36-76M256 256c42-42 82-144 134-144 46 0 70 54 44 139-28 140-82 260-142 33l-36-76\" data-n=\"wxchannels-icon-path-1\" /></svg>"};
export const permissions = {"cookies": [{"id": "yuanbao", "origin": "https://yuanbao.tencent.com", "path_prefix": "/", "names": ["hy_user", "hy_token", "hy_ticket", "hy_user_id", "sessionid", "uin", "skey", "p_uin", "p_skey"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};
export const config_schema = {"type": "object", "additionalProperties": false, "properties": {"detail_url": {"type": "string", "title": "详情接口", "description": "可选，已有视频号详情服务的完整接口；否则使用元宝分享解析或设备桥接"}, "auth_token": {"type": "string", "title": "详情服务令牌", "writeOnly": true}}};

class Extractor extends GetScript {
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url, ["weixin.qq.com", "channels.weixin.qq.com"]);
      const share = input.hostname === "weixin.qq.com" && /^\/sph\/[A-Za-z0-9_-]+\/?$/.test(input.pathname);
      const oid = input.params.oid || input.params.objectId ? get.uint64_id(input.params.oid || input.params.objectId) : "", nid = /^(?:\d+|[A-Za-z0-9_-]{11})$/.test(input.params.nid || input.params.nonceId || "") ? get.uint64_id(input.params.nid || input.params.nonceId) : input.params.nid || input.params.nonceId || "", eid = input.params.eid || "";
      if (!share && input.hostname !== "channels.weixin.qq.com" || !share && !eid && (!oid || !nid)) get.fail("需要视频号 sph 分享链接或带 oid/nid、eid 的内容链接", "INVALID_PARAMETER");
      let payload;
      if (ctx.config.detail_url) {
        const target = get.url(ctx.config.detail_url);
        if (!target.origin.startsWith("https:") && !["127.0.0.1", "localhost"].includes(target.hostname)) get.fail("视频号详情服务必须使用 HTTPS 或本地回环地址", "INVALID_PARAMETER");
        payload = await get.json(ctx, target.href + (target.search ? "&" : "?") + get.query({ oid, nid, eid, url: input.href }), { headers: ctx.config.auth_token ? { Authorization: "Bearer " + ctx.config.auth_token } : {} });
      } else if (share) {
        const parsed = await get.json(ctx, "https://yuanbao.tencent.com/api/weixin/get_parse_result", { method: "POST", require_cookies: true,
          headers: { ...get.headers("https://yuanbao.tencent.com/"), Origin: "https://yuanbao.tencent.com", "Content-Type": "application/json" },
          body: JSON.stringify({ type: "video_channel_url", url: input.href, scene: 1 }),
        }, "yuanbao");
        if (parsed.code !== 0 || !parsed.data?.playable_url) get.fail("元宝未能解析视频号分享链接，请检查登录状态");
        const address = get.url(parsed.data.playable_url, ["channels.weixin.qq.com"]), token = address.params.token, export_id = address.params.eid || parsed.data.wx_export_id;
        if (!token || !export_id) get.fail("视频号分享解析缺少 generalToken 或 exportId");
        payload = await get.json(ctx, "https://channels.weixin.qq.com/finder-preview/api/feed/get_feed_info?" + get.query({ _rid: Math.floor(Date.now() / 1000).toString(16) + "-" + get.uuid().slice(0, 8), _pageUrl: "https://channels.weixin.qq.com/finder-preview/pages/feed" }), {
          method: "POST", headers: { ...get.headers(parsed.data.playable_url), Origin: "https://channels.weixin.qq.com", "Content-Type": "application/json" }, body: JSON.stringify({ baseReq: { generalToken: token }, exportId: export_id }),
        });
      } else if (input.params.token && eid) {
        payload = await get.json(ctx, "https://channels.weixin.qq.com/finder-preview/api/feed/get_feed_info", { method: "POST", headers: { ...get.headers(input.href), "Content-Type": "application/json" }, body: JSON.stringify({ baseReq: { generalToken: input.params.token }, exportId: eid }) });
      } else {
        const detail = await ctx.invoke("key:channels:feed_profile", { objectId: oid, nonceId: nid, url: input.href, encryptedObjectId: eid });
        if (detail.error) get.fail("视频号详情需要在线设备：请配置 DEVICE_BRIDGE_URL，或配置 get/wxchannels.js 的 detail_url；SPH 分享链接需要元宝登录 Cookie", "DEVICE_UNAVAILABLE");
        payload = get.unwrap(detail);
      }
      if (typeof payload === "string") payload = get.parse_json(payload);
      if (payload.errCode || payload.error || payload.data?.errMsg?.type) get.fail("视频号详情不可用：" + utils.plain_text(payload.errMsg || payload.data?.errMsg?.content || "请检查权限"));
      const object = get.walk(payload, row => row.id != null && (row.objectDesc || row.liveInfo))[0];
      if (!object || oid && get.identifier(object.id) !== oid) get.fail("视频号内容身份缺失或与链接不一致");
      const id = get.identifier(object.id), desc = object.objectDesc || {}, media = desc.media || object.files || [], contact = object.contact || object.anchorContact, items = [], videos = [];
      for (const [index, entry] of media.entries()) {
        const target = get.absolute(String(entry.url || "") + String(entry.urlToken || ""), input.href);
        if (!target) continue;
        if (Number(entry.mediaType || desc.mediaType) === 2) { items.push(get.image({ url: target, width: entry.width, height: entry.height }, "image-" + index, input.href)); continue; }
        const key = entry.decodeKey ? get.identifier(entry.decodeKey) : "";
        if (key && (!/^\d+$/.test(key) || BigInt(key) > 0xffffffffffffffffn)) get.fail("视频号解密 key 无效或丢失精度");
        const item = get.video(target, "video-" + index, input.href, { width: Math.round(Number(entry.width)) || null, height: Math.round(Number(entry.height)) || null, length: entry.fileSize == null ? null : String(entry.fileSize),
          metadata: key ? { encryption: { type: "wechat-isaac64", seed: key, limit: 131072 } } : {} });
        items.push(item); videos.push({ id: "video-" + index, asset_keys: [item.id], duration: Number(entry.videoPlayLen) || null });
      }
      const live = Number(desc.mediaType) === 9 || !!object.liveInfo;
      if (live && !items.length) {
        const record = get.walk(object.liveInfo, row => row.liveCdnUrl || row.live_cdn_url)[0], target = record?.liveCdnUrl || record?.live_cdn_url;
        if (target) items.push(get.video(target, "live", input.href, { type: get.mime(target, "video/x-flv") }));
      }
      if (!items.length) get.fail("视频号没有可用媒体地址，请检查可见范围和登录设备");
      return Result.Ok(get.media_result("wxchannels", id, desc.description || object.liveInfo?.description || contact?.nickname + "的视频号", input.href, items, {
        ...(live ? { content_type: "live", subtype: "live" } : {}), description: desc.description || "", duration: videos[0]?.duration || null, videos,
        image: get.absolute(media[0]?.coverUrl || media[0]?.thumbUrl, input.href), publish_time: Number(object.createtime || 0) * 1000 || null,
        account: get.account(contact, { id: "username", name: "nickname", avatar: "headUrl", base: input.href }),
      }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/wxchannels/get", name: "视频号内容提取", url: "weixin.qq.com", maintainers: ["findrss"],
  example: "/wxchannels/get?url=https%3A%2F%2Fweixin.qq.com%2Fsph%2FAg1RtH4PS8",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/wxchannels，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
