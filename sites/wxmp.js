import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";
import { get } from "@findrss/get";

// rss/wxmp.js

class rss_WechatOfficialRSS extends RSSScript {
  static account_id_pattern = /^[A-Za-z0-9_-]+$/;
  static proxy_img(ctx) {
    return {
      url: ctx.query.url,
      headers: {
        Referer: "https://mp.weixin.qq.com/",
      },
    };
  }
  static article_id_of(article_url) {
    try {
      const address = article_url.split("#", 1)[0];
      const query_start = address.indexOf("?");
      if (query_start < 0) {
        return article_url;
      }
      const values = {};
      for (const part of address.slice(query_start + 1).split("&")) {
        const separator = part.indexOf("=");
        if (separator < 0) {
          continue;
        }
        const key = decodeURIComponent(
          part.slice(0, separator).replace(/\+/g, " "),
        );
        if (
          !["__biz", "mid", "idx"].includes(key) ||
          values[key] !== undefined
        ) {
          continue;
        }
        values[key] = decodeURIComponent(
          part.slice(separator + 1).replace(/\+/g, " "),
        );
      }
      if (values.__biz && values.mid && values.idx) {
        return ["wxmp", values.__biz, values.mid, values.idx]
          .map(encodeURIComponent)
          .join(":");
      }
    } catch {}
    return article_url;
  }
  static article_idx_of(article_url) {
    const match = article_url.split("#", 1)[0].match(/[?&]idx=(\d+)(?:&|$)/);
    const idx = match ? Number(match[1]) : NaN;
    return Number.isSafeInteger(idx) && idx > 0 ? idx : Number.MAX_SAFE_INTEGER;
  }
  static escape_html_attribute(value) {
    return value
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }
  static digest_html(value) {
    const topic_pattern =
      /<a\b[^>]*\bclass\s*=\s*(["'])([^"']*)\1[^>]*>([^<]*)<\/a\s*>/gi;
    let result = "";
    let offset = 0;
    for (const match of value.matchAll(topic_pattern)) {
      if (!match[2].split(/\s+/).includes("wx_topic_link")) {
        continue;
      }
      result += rss_WechatOfficialRSS.escape_html_attribute(
        value.slice(offset, match.index),
      );
      result += `<a class="wx_topic_link" style="color: #576b95;">${rss_WechatOfficialRSS.escape_html_attribute(match[3])}</a>`;
      offset = match.index + match[0].length;
    }
    return (
      result + rss_WechatOfficialRSS.escape_html_attribute(value.slice(offset))
    ).replace(/\r\n|\r|\n/g, "<br />");
  }
  static detail_infos_of(msg) {
    return Array.isArray(msg?.AppMsg?.DetailInfo) ? msg.AppMsg.DetailInfo : [];
  }
  static count_details(list) {
    return (Array.isArray(list?.Msg) ? list.Msg : []).reduce(function (n, msg) {
      return n + rss_WechatOfficialRSS.detail_infos_of(msg).length;
    }, 0);
  }
  static pick_msg_list(data) {
    if (!data?.HideMsgList) {
      return data?.MsgList;
    }
    let best = data?.MsgList;
    for (const tab of [data?.ArticleTab?.MsgList, data?.PictextTab?.MsgList]) {
      if (
        rss_WechatOfficialRSS.count_details(tab) >
        rss_WechatOfficialRSS.count_details(best)
      ) {
        best = tab;
      }
    }
    return best;
  }
  static proxy_image(ctx, value) {
    try {
      const url = String(value || "");
      if (
        !/^https:\/\/(?:mmbiz\.qpic\.cn|wx\.qlogo\.cn)(?::443)?\//i.test(url)
      ) {
        return Result.Ok(url);
      }
      if (!ctx.public_origin) {
        return Result.Err(
          "公众号图片代理需要配置 FINDRSS_HOSTNAME",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      return Result.Ok(
        ctx.public_origin + "/img/wxmp?url=" + encodeURIComponent(url),
      );
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  async fetch(ctx) {
    try {
      const path_account =
        typeof ctx.params?.account === "string"
          ? ctx.params.account.trim()
          : "";
      const query_username =
        typeof ctx.query.username === "string" ? ctx.query.username.trim() : "";
      const username = path_account || query_username;
      const offset =
        typeof ctx.query.offset === "string" ? ctx.query.offset.trim() : "";
      if (username === "") {
        return Result.Err(
          "缺少公众号账号：请提供路径参数 account 或 query 参数 username",
          "INVALID_PARAMETER",
        );
      }
      if (!rss_WechatOfficialRSS.account_id_pattern.test(username)) {
        return Result.Err(
          "公众号账号格式无效：请填写公众号微信号或 gh_xx ID，仅支持字母、数字、下划线和连字符",
          "INVALID_PARAMETER",
        );
      }
      const result_1 = await utils.request_json(ctx, ctx.config.api_url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + ctx.config.auth_token,
        },
        body: JSON.stringify({ username, offset }),
      });
      if (result_1.error) return result_1;
      const data = result_1.data;
      if (
        data?.BaseResponse?.Ret !== undefined &&
        Number(data.BaseResponse.Ret) !== 0
      )
        return Result.Err("公众号接口拒绝请求", "UPSTREAM_INVALID_RESPONSE");
      if (data === null || typeof data !== "object" || Array.isArray(data)) {
        return Result.Err(
          "接口返回了无效的公众号数据",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const account =
        data.AccountInfo && typeof data.AccountInfo === "object"
          ? data.AccountInfo
          : {};
      if (offset === "" && !account.UserName) {
        const ret = Number(data.BaseResponse?.Ret);
        const why = data.BaseResponse?.ErrMsg?.String
          ? " " + data.BaseResponse.ErrMsg.String
          : "";
        return Result.Err(
          `服务端没有返回该账号的资料（BaseResponse.Ret=${Number.isFinite(ret) ? ret : 0}${why}）：` +
            "这个 gh_/微信号在微信里查不到。请填「公众号资料页」上的微信号（形如 wow36kr）或 gh_ 开头的 id，" +
            "不要填公众号显示名",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const list = rss_WechatOfficialRSS.pick_msg_list(data);
      const msgs = Array.isArray(list?.Msg) ? list.Msg : [];
      const items = [];
      for (const msg of msgs) {
        const publish_time =
          Number(msg?.BaseInfo?.DateTime) ||
          Number(msg?.AppMsg?.BaseInfo?.CreateTime) ||
          0;
        for (const detail of rss_WechatOfficialRSS.detail_infos_of(msg)) {
          const article_url = String(detail?.ContentUrl || "");
          const pictures = Array.isArray(detail?.PicUrls?.PicInfoList)
            ? detail.PicUrls.PicInfoList.filter(function (pic) {
                return String(pic?.PicUrl || "") !== "";
              })
            : [];
          const values_3 = pictures;
          const result_4 = utils.map_results(values_3, function (pic) {
            try {
              const result_2 = rss_WechatOfficialRSS.proxy_image(ctx, pic.PicUrl);
              if (result_2.error) return result_2;
              return Result.Ok(result_2.data);
            } catch (error) {
              return Result.Err(
                error,
                error?.code ?? "UPSTREAM_INVALID_RESPONSE",
              );
            }
          });
          if (result_4.error) return result_4;
          const images = result_4.data;
          const values_6 = pictures.filter(function (pic) {
            return pic?.livephoto?.url;
          });
          const result_7 = utils.map_results(values_6, function (pic) {
            try {
              const result_5 = rss_WechatOfficialRSS.proxy_image(ctx, pic.PicUrl);
              if (result_5.error) return result_5;
              return Result.Ok({
                image: result_5.data,
                video:
                  String(pic.livephoto.url) +
                  String(pic.livephoto.url_token ?? pic.livephoto.token ?? ""),
                key: String(pic.livephoto.decode_key ?? ""),
                width: pic.livephoto.width ?? pic.Width,
                height: pic.livephoto.height ?? pic.Height,
              });
            } catch (error) {
              return Result.Err(
                error,
                error?.code ?? "UPSTREAM_INVALID_RESPONSE",
              );
            }
          });
          if (result_7.error) return result_7;
          const live_photos = result_7.data;
          const is_gallery =
            detail != null &&
            Object.prototype.hasOwnProperty.call(detail, "PicUrls");
          const description = String(detail?.Digest || "");
          const cover_url = String(
            detail?.CoverImgUrl || detail?.CoverImgUrl_1_1 || "",
          );
          const result_8 = rss_WechatOfficialRSS.proxy_image(ctx, cover_url);
          if (result_8.error) return result_8;
          items.push({
            id: rss_WechatOfficialRSS.article_id_of(article_url),
            type: is_gallery ? "gallery" : "article",
            title: String(
              detail?.Title || (is_gallery ? "未命名图集" : "未命名文章"),
            ),
            link: article_url,
            description,
            // 秒 / 毫秒 / ISO 串都可以，渲染端统一格式化。
            published:
              Number.isFinite(publish_time) && publish_time > 0
                ? publish_time
                : undefined,
            image: result_8.data || undefined,
            images: is_gallery ? images : undefined,
            ...(live_photos.length
              ? {
                  live_photos,
                }
              : {}),
            content: is_gallery
              ? [
                  ...(description.trim()
                    ? [`<p>${rss_WechatOfficialRSS.digest_html(description)}</p>`]
                    : []),
                  ...images.map(function (image) {
                    return `<img src="${rss_WechatOfficialRSS.escape_html_attribute(image)}" style="max-width:100%;height:auto;" />`;
                  }),
                ].join("\n")
              : undefined,
          });
        }
      }
      const published_ms = function (item) {
        const time = item.published ?? 0;
        return time < 1_000_000_000_000 ? time * 1000 : time;
      };
      items.sort(function (left, right) {
        // 同一批推送发布时间相同，按 idx 升序排列，头条在前。
        return (
          published_ms(right) - published_ms(left) ||
          rss_WechatOfficialRSS.article_idx_of(left.link) -
            rss_WechatOfficialRSS.article_idx_of(right.link)
        );
      });
      const channel_title = String(
        account.NickName || account.UserName || username,
      );
      const channel_description = String(
        account.Signature || channel_title + " 的公众号内容",
      );
      const result_9 = rss_WechatOfficialRSS.proxy_image(ctx, account.HeadImgUrl);
      if (result_9.error) return result_9;
      return Result.Ok({
        id: "wxmp:channel:" + username,
        title: channel_title,
        link: String(items[0]?.link || "https://mp.weixin.qq.com/"),
        description: channel_description,
        language: "zh-cn",
        author: {
          name: channel_title,
          uri: "https://mp.weixin.qq.com/",
        },
        image: result_9.data || (ctx.public_origin || "") + "/findrss-logo.png",
        updated: items[0]?.published || null,
        items,
        extra: {
          view: "timeline",
          show_thumbnails: true,
          proxy_images: true,
          headers: {
            referer: "https://mp.weixin.qq.com/",
          },
          tags: ["微信公众号"],
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

// get/wxmp.js

const get_user_agent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36 NetType/WIFI MicroMessenger/7.0.20.1781(0x6700143B) WindowsWechat(0x63090a13) UnifiedPCWindowsWechat(0xf2541022) XWEB/16467 Flue";

// 页面对象不是 JSON；只读取字面量和数字转换，禁止执行页面脚本。
function get_read_literal(source) {
  source = source.slice(0, 1024 * 1024 + 1);
  let offset = 0;
  const skip = () => { while (/\s/.test(source[offset] || "!") && offset < source.length) offset++; };
  const take = token => { skip(); if (!source.startsWith(token, offset)) throw new Error("公众号页面数据格式变化"); offset += token.length; };
  function read(depth = 0) {
    if (depth > 64 || offset > 1024 * 1024) throw new Error("公众号页面数据过大");
    skip();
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
          else { key = /^[A-Za-z_$][\w$]*/.exec(source.slice(offset))?.[0]; if (!key) throw new Error("公众号页面字段无效"); offset += key.length; }
          take(":");
        }
        const child = read(depth + 1);
        if (object) { if (Object.hasOwn(value, key)) throw new Error("公众号页面字段重复"); value[key] = child; }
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
            if (!new RegExp("^[0-9a-fA-F]{" + length + "}$").test(hex)) throw new Error("公众号页面转义无效");
            value += String.fromCharCode(parseInt(hex, 16)); offset += length; continue;
          }
          if (char === "\n") continue;
          if (char === "\r") { if (source[offset] === "\n") offset++; continue; }
          char = ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", "0": "\0" })[char] ?? char;
        }
        value += char;
      }
      if (!closed) throw new Error("公众号页面字符串不完整");
    } else {
      offset--;
      const token = /^(?:-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true\b|false\b|null\b)/.exec(source.slice(offset))?.[0];
      if (!token) throw new Error("公众号页面包含非字面量表达式");
      offset += token.length; value = JSON.parse(token);
    }
    skip();
    if (source[offset] === "*") {
      take("*"); take("1");
      if (typeof value !== "string" && typeof value !== "number") throw new Error("公众号页面数字无效");
      value = Number(value);
      if (!Number.isFinite(value)) throw new Error("公众号页面数字无效");
    }
    return value;
  }
  const value = read();
  skip();
  if (source[offset] !== ";" && offset !== source.length) throw new Error("公众号页面包含非字面量表达式");
  return value;
}

function get_media_url(value) {
  const text = utils.decode_entities(utils.decode_entities(String(value || ""))).trim();
  const absolute = utils.absolute_url(text, "https://mp.weixin.qq.com/");
  if (absolute.error || !absolute.data) return "";
  return absolute.data.replace(/^http:/, "https:");
}

function get_image_type(url) {
  const format = /[?&]wx_fmt=(png|webp|gif|avif)/.exec(url)?.[1] || /(?:\.|mmbiz_)(png|webp|gif|avif)(?:[/?#]|$)/i.exec(url)?.[1];
  return "image/" + (format || "jpeg");
}

function get_identity_parameters(url) {
  const values = {};
  for (const match of utils.decode_entities(String(url || "")).matchAll(/[?&](__biz|mid|idx)=([^&#]*)/g)) {
    const value = decodeURIComponent(match[2]);
    if (values[match[1]] !== undefined && values[match[1]] !== value) throw new Error("公众号链接身份参数重复");
    values[match[1]] = value;
  }
  return values;
}

export class WxmpSite {
  constructor(ctx) { this.ctx = ctx; }
  wechat_official() { return new rss_WechatOfficialRSS().fetch(this.ctx); }
  proxy_img() { return ((ctx) => rss_WechatOfficialRSS.proxy_img(ctx))(this.ctx); }
  async get() {
    const ctx = this.ctx;
    try {
      const input = String(ctx.query.url || "");
      if (!/^https?:\/\/mp\.weixin\.qq\.com\/s(?:\/[A-Za-z0-9_-]+\/?|\?(?=[^#]*\b__biz=)[^#]+)(?:\?[^#]*)?(?:#.*)?$/.test(input))
        return Result.Err("需要有效的微信公众号文章链接 url", "INVALID_PARAMETER");
      const link = input.replace(/^http:/, "https:").split("#")[0];
      const headers = { "User-Agent": get_user_agent, Referer: "https://mp.weixin.qq.com/" };
      // 旧微信客户端 UA 会进入 nwr_flag 渲染，正文改用桌面导航头。
      const page_headers = { ...headers, "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8", "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        "Cache-Control": "no-cache", Pragma: "no-cache", "Upgrade-Insecure-Requests": "1" };
      const page = await get.request(ctx, link, { headers: page_headers, session: true });
      const marker = /\bwindow\.cgiDataNew\s*=\s*/.exec(page);
      if (!marker) return Result.Err("公众号未返回文章数据，可能已删除、限制访问或需要验证", "UPSTREAM_INVALID_RESPONSE");
      const data = get_read_literal(page.slice(marker.index + marker[0].length));
      const supplied = get_identity_parameters(link), embedded = get_identity_parameters(data.link);
      data.bizuin ||= embedded.__biz || supplied.__biz;
      data.mid ||= Number(embedded.mid || supplied.mid);
      data.idx ||= Number(embedded.idx || supplied.idx);
      if (supplied.__biz && supplied.__biz !== data.bizuin || supplied.mid && Number(supplied.mid) !== data.mid || supplied.idx && Number(supplied.idx) !== data.idx)
        throw new Error("公众号页面文章身份与链接不匹配");
      if (!data.title || !data.bizuin || !Number.isSafeInteger(data.mid) || data.mid <= 0 || !Number.isSafeInteger(data.idx) || data.idx <= 0)
        return Result.Err("公众号缺少文章标题或 bizuin/mid/idx", "UPSTREAM_INVALID_RESPONSE");
      if (data.base_resp?.ret) return Result.Err("公众号拒绝访问：" + data.base_resp.errmsg, "UPSTREAM_INVALID_RESPONSE");
      const id = data.bizuin + "_" + data.mid + "_" + data.idx;
      const items = [], images = [], videos = [];
      const add_image = (url, width, height) => {
        url = get_media_url(url);
        if (!url) return null;
        const image_identity = value => value.replace(/#.*$/, "").replace(/^(https:\/\/mmbiz\.qpic\.cn\/[^?]+)\/\d+(?:\?.*)?$/, "$1");
        let image = images.find(image => image_identity(image.url) === image_identity(url));
        if (!image) {
          const key = "image-" + (images.length + 1);
          image = { image_key: key, sort_order: images.length, url, width: Number(width) || null, height: Number(height) || null, image_type: "still" };
          images.push(image); items.push({ id: key, url, type: get_image_type(url), width: image.width, height: image.height, headers });
        }
        return image;
      };
      for (const picture of data.picture_page_info_list || []) {
        const image = add_image(picture.cdn_url, picture.width, picture.height);
        const live = picture.live_photo;
        if (!image || !live?.format_info?.length) continue;
        image.image_type = "live_photo";
        const formats = live.format_info.filter(format => get_media_url(format.url)).map(format => ({
          asset_key: image.image_key + "-motion-" + format.format_id, format_id: String(format.format_id), url: get_media_url(format.url),
          width: Number(format.width) || null, height: Number(format.height) || null, size: String(format.file_size || "0"), duration_ms: Number(format.duration) || null,
        }));
        formats.sort((a, b) => (b.height || 0) - (a.height || 0));
        if (!formats.length) throw new Error("实况图缺少视频地址");
        image.live_photo = { vid: live.vid || "", type: live.type, ...formats[0], formats };
        for (const format of formats) items.push({ id: format.asset_key, url: format.url, type: "video/mp4", width: format.width, height: format.height,
          length: format.size, has_video: true, has_audio: true, headers });
        videos.push({ id: image.image_key + "-motion", asset_keys: formats.map(format => format.asset_key), duration: (formats[0].duration_ms || 0) / 1000 });
      }
      const video_infos = [data.video_page_info, ...(data.video_page_infos || [])];
      const parsed = utils.document_nodes(data.content_noencode || "");
      if (parsed.error) return parsed;
      const allowed = /^(?:p|div|section|span|h[1-6]|br|hr|strong|b|em|i|u|s|del|blockquote|ul|ol|li|pre|code|table|thead|tbody|tr|th|td|a|img|video|audio|source|figure|figcaption|sub|sup)$/;
      const render = (node, depth = 0) => {
        if (depth > 128) throw new Error("公众号正文嵌套过深");
        if (node.tag === "text") return utils.escape_html(node.text);
        if (node.tag === "iframe" && node.attrs["data-mpvid"]) {
          const video = video_infos.find(video => video?.video_id === node.attrs["data-mpvid"]);
          const format = [...(video?.mp_video_trans_info || [])].filter(format => get_media_url(format.url)).sort((a, b) => Number(b.height) - Number(a.height))[0];
          if (!format) throw new Error("正文视频缺少播放地址");
          return '<video data-n="article-video" controls src="' + utils.escape_html(get_media_url(format.url)) + '"></video>';
        }
        if (/^(?:script|style|iframe|object|embed|form|input|button|svg|math)$/.test(node.tag)) return "";
        const children = node.children.map(child => render(child, depth + 1)).join("");
        if (!allowed.test(node.tag)) return children;
        const attrs = { "data-n": "article-" + node.tag };
        if (node.tag === "img") {
          const image = add_image(node.attrs["data-src"] || node.attrs.src, node.attrs["data-w"] || node.attrs.width, node.attrs["data-h"] || node.attrs.height);
          if (!image) return "";
          attrs.src = image.url; attrs.alt = node.attrs.alt || "";
        }
        if (node.tag === "a") { const href = get_media_url(node.attrs.href); if (href) attrs.href = href; }
        for (const key of ["start", "colspan", "rowspan"]) if (/^\d{1,4}$/.test(node.attrs[key] || "")) attrs[key] = node.attrs[key];
        for (const key of ["class", "data-language"]) if (/^[\w -]{1,128}$/.test(node.attrs[key] || "")) attrs[key] = node.attrs[key];
        return "<" + node.tag + Object.entries(attrs).map(([key, value]) => " " + key + '="' + utils.escape_html(value) + '"').join("") + ">" + children + (/^(?:img|br|hr|source)$/.test(node.tag) ? "" : "</" + node.tag + ">");
      };
      const html = parsed.data.children.map(node => render(node)).join("");
      const seen_videos = new Set();
      for (const video of video_infos) {
        if (!video?.video_id || seen_videos.has(video.video_id)) continue;
        seen_videos.add(video.video_id);
        const formats = video.mp_video_trans_info || [];
        const keys = [];
        for (const format of formats) {
          const url = get_media_url(format.url);
          if (!url) continue;
          const key = video.video_id + "-" + format.format_id;
          keys.push(key); items.push({ id: key, url, type: "video/mp4", width: Number(format.width) || null, height: Number(format.height) || null,
            length: String(format.filesize || "0"), quality: format.video_quality_wording || "", has_video: true, has_audio: true, headers });
        }
        if (!keys.length) throw new Error("文章视频未返回可用地址：" + video.video_id);
        videos.push({ id: video.video_id, asset_keys: keys, duration: Number(formats[0]?.duration_ms || 0) / 1000 });
        add_image(video.cover_url);
      }
      if (!html.trim() && !images.length && !videos.length) throw new Error("公众号正文为空");
      const standalone_video = !data.content_noencode && !!data.video_page_info?.video_id;
      const album = data.page_type === 2 && !standalone_video;
      const cover = get_media_url(data.cdn_url);
      if (cover && !items.some(item => item.url === cover)) items.push({ id: "cover", role: "cover", url: cover, type: get_image_type(cover), headers });
      return Result.Ok({ platform_id: "wxmp", id, content_type: standalone_video ? "video" : album ? "album" : "article", subtype: standalone_video ? "long_video" : album ? "image_album" : "html",
        title: utils.plain_text(data.title), description: utils.plain_text(utils.decode_entities(data.desc || "")), link,
        image: cover, publish_time: Number(data.ori_create_time) > 0 ? Number(data.ori_create_time) * 1000 : null,
        account: data.user_name ? { external_id: data.user_name, nickname: data.nick_name, avatar_url: get_media_url(data.round_head_img || data.ori_head_img_url), profile_url: "" } : null,
        metadata: { bizuin: data.bizuin, mid: String(data.mid), idx: data.idx, author: data.author || "" },
        duration: standalone_video ? videos[0]?.duration : null,
        article: { type: "html", html, text: utils.plain_text(html), images }, album: { description: utils.plain_text(html), images }, videos, items });
    } catch (error) { return Result.Err(error, "UPSTREAM_INVALID_RESPONSE"); }
  }
}
