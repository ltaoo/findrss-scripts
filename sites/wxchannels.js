import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";
import { get } from "@findrss/get";

// rss/wxchannels.js

class rss_WechatChannelsRSS extends RSSScript {
  static PLAY_ENDPOINT = "/video.html";
  static DEFAULT_CHANNEL_LINK = "https://channels.weixin.qq.com/";
  static VIDEO_MEDIA_TYPE = 4;
  static LIVE_MEDIA_TYPE = 9;
  static feed_media(item) {
    const media = item?.object_desc?.media;
    return Array.isArray(media) && media.length > 0 ? media[0] : null;
  }
  static feed_caption(item) {
    return String(item?.object_desc?.description ?? "");
  }
  static item_is_video(item) {
    const media = rss_WechatChannelsRSS.feed_media(item);
    const media_type = Number(
      item?.object_desc?.media_type ?? media?.media_type,
    );
    return Number.isFinite(media_type)
      ? [
          rss_WechatChannelsRSS.VIDEO_MEDIA_TYPE,
          rss_WechatChannelsRSS.LIVE_MEDIA_TYPE,
        ].includes(media_type)
      : true;
  }
  static media_cover_url(item) {
    const media = rss_WechatChannelsRSS.feed_media(item);
    return String(
      media?.cover_url ||
        media?.thumb_url ||
        media?.full_cover_url ||
        media?.url ||
        "",
    );
  }
  static media_signed_url(media) {
    const url = String(media?.url || "");
    return url ? url + String(media?.url_token ?? media?.token ?? "") : "";
  }
  static media_play_url(
    media,
    cover,
    play_endpoint = rss_WechatChannelsRSS.PLAY_ENDPOINT,
    resolve_url = "",
  ) {
    const media_url = String(media?.url || "");
    if (media_url === "" && !resolve_url) {
      return "";
    }
    const video_url = rss_WechatChannelsRSS.media_signed_url(media);
    const decode_key = String(media?.decode_key ?? "");
    return (
      `${play_endpoint}?url=${encodeURIComponent(video_url)}&key=${encodeURIComponent(decode_key)}` +
      `&poster=${encodeURIComponent(cover)}` +
      (resolve_url ? `&resolve_url=${encodeURIComponent(resolve_url)}` : "")
    );
  }
  static item_source_url(item) {
    const id = String(item?.id ?? "");
    const nonce_id = String(item?.object_nonce_id ?? item?.objectNonceId ?? "");
    if (id && nonce_id) {
      return `https://channels.weixin.qq.com/web/pages/feed?oid=${encodeURIComponent(id)}&nid=${encodeURIComponent(nonce_id)}`;
    }
    const eid = String(item?.encrypted_objectid || item?.eid || id);
    return eid === ""
      ? ""
      : `https://channels.weixin.qq.com/web/pages/feed?eid=${encodeURIComponent(eid)}`;
  }
  static html_attribute_escape(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }
  static play_frame_html(play_url, title) {
    return (
      `<iframe data-n="wxchannels-player" src="${rss_WechatChannelsRSS.html_attribute_escape(play_url)}" title="${rss_WechatChannelsRSS.html_attribute_escape(title)}" ` +
      `allow="autoplay; fullscreen; encrypted-media; picture-in-picture" frameborder="0" allowfullscreen></iframe>`
    );
  }
  static build_channel(
    data,
    username,
    public_origin = "",
    play_endpoint = rss_WechatChannelsRSS.PLAY_ENDPOINT,
    refresh_endpoint = "",
  ) {
    const contact =
      data.contact && typeof data.contact === "object" ? data.contact : {};
    const objects = Array.isArray(data.object) ? data.object : [];
    const channel_title = String(
      contact.nickname || contact.username || username,
    );
    const avatar_url = String(contact.head_url || "");
    const items = objects.map(function (item, index) {
      const caption = rss_WechatChannelsRSS.feed_caption(item);
      const title = caption || "未命名视频";
      const is_video = rss_WechatChannelsRSS.item_is_video(item);
      const is_live =
        Number(
          item?.object_desc?.media_type ??
            rss_WechatChannelsRSS.feed_media(item)?.media_type,
        ) === rss_WechatChannelsRSS.LIVE_MEDIA_TYPE;
      const media = is_live
        ? {
            url: String(item?.live_info?.stream_url || ""),
          }
        : rss_WechatChannelsRSS.feed_media(item);
      const cover_url = rss_WechatChannelsRSS.media_cover_url(item);
      const source_url = rss_WechatChannelsRSS.item_source_url(item);
      const nonce_id = String(item?.object_nonce_id ?? item?.objectNonceId ?? "");
      const eid = String(item?.encrypted_objectid || item?.eid || (/^[0-9]+$/.test(String(item?.id ?? "")) ? "" : item?.id || ""));
      let resolve_url = "";
      // shortcut: 仅刷新普通视频；需要刷新直播或 Live Photo 时接入对应详情接口。
      if (is_video && !is_live && refresh_endpoint) {
        if (nonce_id) {
          resolve_url = `${refresh_endpoint}?oid=${encodeURIComponent(item.id)}&nid=${encodeURIComponent(nonce_id)}`;
        } else if (eid) {
          resolve_url = `${refresh_endpoint}?eid=${encodeURIComponent(eid)}`;
        } else {
          throw new Error("视频号视频缺少 object_nonce_id 或 eid，无法在播放时重新解析");
        }
      }
      const play_url = is_video
        ? rss_WechatChannelsRSS.media_play_url(media, cover_url, play_endpoint, resolve_url)
        : "";
      const decode_key = is_video ? String(media?.decode_key ?? "") : "";
      const gallery =
        !is_video && Array.isArray(item?.object_desc?.media)
          ? item.object_desc.media.filter(function (value) {
              return value && Number(value.media_type ?? 2) === 2 && value.url;
            })
          : [];
      const guid = String(item?.id ?? "");
      const publish_time = Number(item?.createtime);
      return {
        id: guid,
        type: is_live ? "live" : is_video ? "video" : "gallery",
        // 视频号没有单独的标题，用文案当标题；空文案才回退到默认值。
        title,
        link: source_url,
        description: caption,
        // 秒 / 毫秒都直接透传，渲染端统一格式化；非法值省略 published。
        published:
          Number.isFinite(publish_time) && publish_time > 0
            ? publish_time
            : undefined,
        image: cover_url || undefined,
        ...(gallery.length
          ? {
              images: gallery.map(rss_WechatChannelsRSS.media_signed_url),
              live_photos: gallery
                .filter(function (value) {
                  return value.livephoto?.url;
                })
                .map(function (value) {
                  return {
                    image: rss_WechatChannelsRSS.media_signed_url(value),
                    video: rss_WechatChannelsRSS.media_signed_url(value.livephoto),
                    key: String(value.livephoto.decode_key ?? ""),
                    width: value.livephoto.width,
                    height: value.livephoto.height,
                  };
                }),
            }
          : {}),
        // content 是结构化视频资源缺失时的回退：阅读端优先用 enclosure 解出的
        // video_url/video_key/video_poster 渲染自己的视频帧，并把正文里的这个 iframe 剥掉。
        content:
          play_url === ""
            ? undefined
            : rss_WechatChannelsRSS.play_frame_html(play_url, title),
        enclosure:
          play_url === ""
            ? undefined
            : {
                url: rss_WechatChannelsRSS.media_signed_url(media) || source_url,
                type: is_live ? "video/x-flv" : "video/mp4",
                key: decode_key,
                ...(resolve_url ? { resolve_url } : {}),
              },
      };
    });
    const published_ms = function (item) {
      const time = item.published ?? 0;
      return time < 1_000_000_000_000 ? time * 1000 : time;
    };
    items.sort(function (left, right) {
      return published_ms(right) - published_ms(left);
    });
    const channel_link = rss_WechatChannelsRSS.DEFAULT_CHANNEL_LINK;
    const channel_description = String(
      contact.signature || channel_title + " 的视频号动态",
    );
    return {
      id: "wxchannels:channel:" + username,
      title: channel_title,
      link: channel_link,
      description: channel_description,
      language: "zh-cn",
      author: {
        name: channel_title,
        uri: rss_WechatChannelsRSS.DEFAULT_CHANNEL_LINK,
      },
      image: avatar_url || public_origin + "/findrss-logo.png",
      updated: items[0]?.published || null,
      // 添加订阅时的建议值；阅读端仍允许用户修改，已有订阅不会被轮询覆盖。
      items,
      extra: {
        view: "video",
        show_thumbnails: true,
        proxy_images: true,
        headers: {
          referer: rss_WechatChannelsRSS.DEFAULT_CHANNEL_LINK,
        },
        tags: ["视频号"],
        category: ["视频号"],
      },
    };
  }
  async fetch(ctx) {
    try {
      const path_account =
        typeof ctx.params?.account === "string"
          ? ctx.params.account.trim()
          : "";
      const query_username =
        typeof ctx.query.username === "string" ? ctx.query.username.trim() : "";
      const requested_username = path_account || query_username;
      const offset =
        typeof ctx.query.offset === "string" ? ctx.query.offset.trim() : "";
      if (requested_username === "") {
        return Result.Err("缺少 query 参数 username", "INVALID_PARAMETER");
      }
      const username = requested_username.endsWith("@finder")
        ? requested_username
        : requested_username + "@finder";
      let result_1;
      // 只读列表在上游超时或回包中断后重试一次，JSON 和业务校验在重试之外。
      for (let attempt = 0; attempt < 2; attempt++) {
        result_1 = await utils.request_text(ctx, ctx.config.api_url, {
          method: "POST",
          // 设备采集可能超过 10 秒，HTTP/1.1 统一处理完整回包和连接错误。
          timeout_ms: 60000,
          transport: "tcp",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + ctx.config.auth_token,
          },
          body: JSON.stringify({ username, offset }),
        });
        if (!["UPSTREAM_TIMEOUT", "UPSTREAM_FETCH_FAILED", "UPSTREAM_INVALID_RESPONSE"].includes(result_1.code)) break;
      }
      if (result_1.error) return result_1;
      const data = JSON.parse(result_1.data);
      if (data === null || typeof data !== "object" || Array.isArray(data)) {
        return Result.Err(
          "接口返回了无效的视频号数据",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      if (
        data.BaseResponse?.Ret !== undefined &&
        Number(data.BaseResponse.Ret) !== 0
      )
        return Result.Err("视频号接口拒绝请求", "UPSTREAM_INVALID_RESPONSE");
      if (!Array.isArray(data.object))
        return Result.Err(
          "视频号回包缺少 object 列表",
          "UPSTREAM_INVALID_RESPONSE",
        );
      for (const item of data.object) {
        const id = utils.identity(item?.id);
        if (id.error) return id;
        const nonce_id = item?.object_nonce_id ?? item?.objectNonceId;
        if (nonce_id !== undefined) {
          const nonce = utils.identity(nonce_id);
          if (nonce.error) return nonce;
        }
      }
      return Result.Ok(
        rss_WechatChannelsRSS.build_channel(
          data,
          username,
          ctx.public_origin,
          ctx.config?.PlayerHostname?.trim() || rss_WechatChannelsRSS.PLAY_ENDPOINT,
          (ctx.public_origin || "") + "/wxchannels/media/refresh",
        ),
      );
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static async refresh(ctx) {
    try {
      const oid = String(ctx.query?.oid || "").trim();
      const nid = String(ctx.query?.nid || "").trim();
      const eid = String(ctx.query?.eid || "").trim();
      const source_url = String(ctx.query?.url || "").trim();
      let query;
      if (oid && nid) {
        if (!/^[A-Za-z0-9_+/=-]{1,512}$/.test(oid) || !/^[A-Za-z0-9_-]{1,128}$/.test(nid)) {
          return Result.Err("oid 或 nid 无效", "INVALID_PARAMETER");
        }
        query = "oid=" + encodeURIComponent(oid) + "&nid=" + encodeURIComponent(nid);
      } else if (eid) {
        if (!/^[A-Za-z0-9_+/=-]{1,512}$/.test(eid) || /^[0-9]+$/.test(eid)) {
          return Result.Err("eid 必须是加密作品 ID，数字 oid 需配合 nid", "INVALID_PARAMETER");
        }
        query = "eid=" + encodeURIComponent(eid);
      } else if (source_url && /^https:\/\/(?:channels\.weixin\.qq\.com\/(?:web\/pages\/feed|finder-preview\/pages\/sph)|weixin\.qq\.com\/sph\/)[^\s\\<>"']*$/.test(source_url)) {
        query = "url=" + encodeURIComponent(source_url);
      } else {
        return Result.Err("必须提供 oid+nid、eid 或视频号页面 url", "INVALID_PARAMETER");
      }
      const response = await utils.request_text(ctx, ctx.config.detail_url + "?" + query, {
        timeout_ms: 60000, transport: "tcp",
        headers: { Authorization: "Bearer " + ctx.config.auth_token, "Cache-Control": "no-cache" },
      });
      if (response.error) return response;
      let object = JSON.parse(response.data);
      for (let depth = 0; depth < 5; depth++) {
        if (!object || typeof object !== "object" || Array.isArray(object)) throw new Error("视频号详情响应无效");
        for (const code of [object.code, object.errCode, object.BaseResponse?.Ret]) {
          if (code !== undefined && Number(code) !== 0) throw new Error("视频号详情接口拒绝请求");
        }
        if (object.objectDesc || object.object_desc) break;
        object = object.object || object.data;
      }
      const desc = object?.objectDesc || object?.object_desc;
      const media = desc?.media?.[0];
      if (!media || Number(desc.mediaType ?? desc.media_type ?? media.mediaType ?? media.media_type ?? 4) !== 4) {
        throw new Error("视频号详情中没有可播放的视频");
      }
      if (/^[0-9]+$/.test(oid)) {
        const id = utils.identity(object.id);
        if (id.error || id.data !== oid) throw new Error("视频号详情作品 ID 不匹配");
      }
      const url = String(media.url || "") + String(media.urlToken ?? media.url_token ?? media.token ?? "");
      if (!/^https:\/\/[^/?#@\s\\<>"']+(?:[/?#][^\s\\<>"']*)?$/.test(url)) throw new Error("视频号详情返回了无效的媒体 URL");
      const raw_key = media.decodeKey ?? media.decode_key ?? "";
      const key = String(raw_key);
      if (typeof raw_key === "number" && !Number.isSafeInteger(raw_key) || key && (!/^(?:0x[0-9a-f]+|[0-9]+)$/i.test(key) || BigInt(key) > 0xffffffffffffffffn)) {
        throw new Error("视频号详情返回了无效的解密密钥");
      }
      return Result.Ok({ url, key, poster: String(media.coverUrl || media.cover_url || media.thumbUrl || media.thumb_url || ""), type: "video/mp4" });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

// get/wxchannels.js

export class WxchannelsSite {
  constructor(ctx) { this.ctx = ctx; }
  wechat_channels() { return new rss_WechatChannelsRSS().fetch(this.ctx); }
  refresh() { return ((ctx) => rss_WechatChannelsRSS.refresh(ctx))(this.ctx); }
  async get() {
    const ctx = this.ctx;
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
