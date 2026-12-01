import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";

export const version = "1.3.0";
export const config_schema = {
  type: "object",
  additionalProperties: false,
  required: ["api_url", "auth_token", "detail_url"],
  properties: {
    detail_url: {
      type: "string",
      title: "视频解析接口",
      description: "完整 HTTPS 上游详情接口，例如 https://tout.funzm.com/api/channels/feed/detail；按填写的完整地址 GET 请求，通过 oid+nid 或 eid 获取最新地址，复用 auth_token 鉴权",
      pattern: "^https://[^/\\s?#@\\\\:]+(?::[0-9]+)?(?:/[^\\s?#\\\\]*)?$",
    },
    api_url: {
      type: "string",
      title: "完整接口地址",
      description:
        "完整 HTTPS 接口地址，例如 https://dhub.funzm.com/api/wxchannels/contact/feed/list",
      pattern: "^https://[^\\s?#@]+$",
    },
    auth_token: {
      type: "string",
      title: "Auth Token",
      description: "接口 Bearer 令牌，仅填写令牌本身",
      pattern: "^\\S+$",
      writeOnly: true,
    },
    PlayerHostname: {
      type: "string",
      title: "视频播放地址",
      description:
        "完整播放页地址，例如 https://player.example.com/video.html；留空使用 /video.html",
      default: "/video.html",
    },
  },
};
export const platform = {
  name: "视频号",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 512 512" data-n="wxchannels-platform-icon"><path fill="none" stroke="#fa9d3b" stroke-linecap="round" stroke-linejoin="round" stroke-width="42" d="M256 256C214 214 174 112 122 112c-46 0-70 54-44 139 28 140 82 260 142 33l36-76M256 256c42-42 82-144 134-144 46 0 70 54 44 139-28 140-82 260-142 33l-36-76" data-n="wxchannels-icon-path-1" /></svg>',
};

export class WechatChannelsRSS extends RSSScript {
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
    const media = WechatChannelsRSS.feed_media(item);
    const media_type = Number(
      item?.object_desc?.media_type ?? media?.media_type,
    );
    return Number.isFinite(media_type)
      ? [
          WechatChannelsRSS.VIDEO_MEDIA_TYPE,
          WechatChannelsRSS.LIVE_MEDIA_TYPE,
        ].includes(media_type)
      : true;
  }
  static media_cover_url(item) {
    const media = WechatChannelsRSS.feed_media(item);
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
    play_endpoint = WechatChannelsRSS.PLAY_ENDPOINT,
    resolve_url = "",
  ) {
    const media_url = String(media?.url || "");
    if (media_url === "" && !resolve_url) {
      return "";
    }
    const video_url = WechatChannelsRSS.media_signed_url(media);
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
      `<iframe data-n="wxchannels-player" src="${WechatChannelsRSS.html_attribute_escape(play_url)}" title="${WechatChannelsRSS.html_attribute_escape(title)}" ` +
      `allow="autoplay; fullscreen; encrypted-media; picture-in-picture" frameborder="0" allowfullscreen></iframe>`
    );
  }
  static build_channel(
    data,
    username,
    public_origin = "",
    play_endpoint = WechatChannelsRSS.PLAY_ENDPOINT,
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
      const caption = WechatChannelsRSS.feed_caption(item);
      const title = caption || "未命名视频";
      const is_video = WechatChannelsRSS.item_is_video(item);
      const is_live =
        Number(
          item?.object_desc?.media_type ??
            WechatChannelsRSS.feed_media(item)?.media_type,
        ) === WechatChannelsRSS.LIVE_MEDIA_TYPE;
      const media = is_live
        ? {
            url: String(item?.live_info?.stream_url || ""),
          }
        : WechatChannelsRSS.feed_media(item);
      const cover_url = WechatChannelsRSS.media_cover_url(item);
      const source_url = WechatChannelsRSS.item_source_url(item);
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
        ? WechatChannelsRSS.media_play_url(media, cover_url, play_endpoint, resolve_url)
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
              images: gallery.map(WechatChannelsRSS.media_signed_url),
              live_photos: gallery
                .filter(function (value) {
                  return value.livephoto?.url;
                })
                .map(function (value) {
                  return {
                    image: WechatChannelsRSS.media_signed_url(value),
                    video: WechatChannelsRSS.media_signed_url(value.livephoto),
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
            : WechatChannelsRSS.play_frame_html(play_url, title),
        enclosure:
          play_url === ""
            ? undefined
            : {
                url: WechatChannelsRSS.media_signed_url(media) || source_url,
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
    const channel_link = WechatChannelsRSS.DEFAULT_CHANNEL_LINK;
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
        uri: WechatChannelsRSS.DEFAULT_CHANNEL_LINK,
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
          referer: WechatChannelsRSS.DEFAULT_CHANNEL_LINK,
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
        WechatChannelsRSS.build_channel(
          data,
          username,
          ctx.public_origin,
          ctx.config?.PlayerHostname?.trim() || WechatChannelsRSS.PLAY_ENDPOINT,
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
const script = new WechatChannelsRSS();
export const routes = [{
  path: "/wxchannels/:account",
  name: "微信视频号",
  example_name: "富贵姨姨",
  url: "channels.weixin.qq.com",
  maintainers: ["findrss"],
  example:
    "/wxchannels/v2_060000231003b20faec8c5e1811ac5d4c803ee35b077b115ba7f22bad44fca23255c1a271f23@finder",
  parameters: {
    account: "视频号 username",
    offset: "分页游标，默认为空",
  },
  description:
    "获取视频号指定作者的视频、图集、Live Photo 与直播列表；视频通过 enclosure.resolve_url 在播放时解析最新地址和密钥，url/key 保留采集时快照；需配置 detail_url 并使用支持 resolve_url 的播放器",
  handler: (ctx) => script.run(ctx),
}, {
  path: "/wxchannels/media/refresh",
  name: "视频号播放地址刷新",
  url: "channels.weixin.qq.com",
  maintainers: ["findrss"],
  example: "/wxchannels/media/refresh?oid=14819096805414996657&nid=8609277293449234222_0_146_0_0",
  example_name: "视频号视频详情",
  response_type: "json",
  cache: false,
  parameters: { oid: "作品 ID，与 nid 配合", nid: "作品 nonce ID，保留完整字符串", eid: "加密作品 ID", url: "视频号页面或分享链接，与 oid+nid、eid 三选一" },
  description: "播放前按单条作品实时刷新，返回 {url,key,poster,type}；不使用订阅快照或共享响应缓存，不代理媒体流",
  handler: (ctx) => WechatChannelsRSS.refresh(ctx),
}];
