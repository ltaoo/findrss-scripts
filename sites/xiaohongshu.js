import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";
import { get } from "@findrss/get";

// rss/xiaohongshu.js

const rss_permissions = {
  cookies: [
    {
      id: "account_0",
      origin: "https://www.xiaohongshu.com",
      path_prefix: "/",
      names: ["web_session", "a1", "webId", "gid"],
      purpose: "读取用户授权的 小红书用户笔记 页面或接口",
    },
  ],
};

class rss_XiaohongshuUserRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const uid = String(ctx.params?.uid || "").toLowerCase();
      if (!/^[a-f0-9]{24}$/.test(uid)) {
        return Result.Err(
          "uid 必须为用户主页中的 24 位十六进制 ID",
          "INVALID_PARAMETER",
        );
      }
      const full_content = /^(1|true)$/i.test(String(ctx.query?.full_content || ""));
      const link = "https://www.xiaohongshu.com/user/profile/" + uid;
      const login_message = "小红书上游未提供可用的用户资料或笔记详情 ID，请重新登录并同步 xiaohongshu.com Cookie，完成风控验证后重试。";
      let user;
      try {
        const result_1 = await rss_XiaohongshuUserRSS.request_text(ctx, link);
        if (result_1.error) throw result_1.error;
        const html = result_1.data;
        const result_2 = rss_XiaohongshuUserRSS.initial_state(html);
        if (result_2.error) throw result_2.error;
        user = result_2.data?.user;
        if (!user?.userPageData?.basicInfo && (user?.loggedIn === false || user?.userInfo?.guest === true)) {
          return Result.Err(login_message, "UPSTREAM_AUTH_REQUIRED");
        }
        if (!user?.userPageData?.basicInfo || !Array.isArray(user.notes)) {
          throw Object.assign(
            new Error("初始状态缺少用户资料或 notes 笔记数组"),
            {
              name: "FeedError",
              code: "UPSTREAM_INVALID_RESPONSE",
            },
          );
        }
      } catch (error) {
        return Result.Err(
          "小红书笔记读取失败：" +
            (error.message || "请求或响应解析失败") +
            "；请同步有效的 xiaohongshu.com Cookie，风控验证需手动完成。",
          error.code ?? "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const basic = user.userPageData.basicInfo;
      const name = String(basic.nickname || uid);
      const seen = new Set();
      const items = [];
      for (const entry of user.notes.flat()) {
        const card = entry?.noteCard || entry?.note_card;
        if (!card) {
          continue;
        }
        const id = String(
          card.noteId || card.note_id || entry.id || "",
        ).toLowerCase();
        let item_id = id;
        if (!id && (user.loggedIn === false || user.userInfo?.guest === true)) {
          if (full_content) return Result.Err(login_message, "UPSTREAM_AUTH_REQUIRED");
          const time = Number(card.time);
          const title = String(card.displayTitle || card.display_title || card.title || "").trim();
          if (!Number.isSafeInteger(time) || time <= 0 || !title) {
            return Result.Err("小红书游客笔记缺少有效的发布时间或标题", "UPSTREAM_INVALID_RESPONSE");
          }
          // shortcut: 游客隐藏 noteId，以用户、时间和标题标识；标题变更会产生新条目，精确标识需登录 Cookie。
          item_id = "guest:" + uid + ":" + time + ":" + encodeURIComponent(title);
        } else if (!/^[a-f0-9]{24}$/.test(id)) {
          return Result.Err(
            "小红书笔记缺少有效的 noteId",
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
        if (seen.has(item_id)) {
          continue;
        }
        seen.add(item_id);
        const token = String(
          entry.xsecToken ||
            entry.xsec_token ||
            card.xsecToken ||
            card.xsec_token ||
            "",
        );
        const note_link = !id ? link.replace("www.xiaohongshu.com", "www.rednote.com") :
          "https://www.xiaohongshu.com/explore/" +
          id +
          (token
            ? "?xsec_token=" +
              encodeURIComponent(token) +
              "&xsec_source=pc_user"
            : "");
        let note = card;
        if (full_content) {
          // 主页卡片只有摘要和封面；正文、完整图集和视频流来自详情页。
          const detail = await rss_XiaohongshuUserRSS.request_text(ctx, note_link, {
            headers: { Referer: link },
          });
          if (detail.error) return detail;
          const state = rss_XiaohongshuUserRSS.initial_state(detail.data);
          if (state.error) {
            return Result.Err(
              "小红书笔记 " + id + " 详情读取失败：" +
                state.error.message +
                "；请同步有效 Cookie，风控验证需手动完成。",
              state.error.code ?? "UPSTREAM_INVALID_RESPONSE",
            );
          }
          note = state.data?.note?.noteDetailMap?.[id]?.note;
          if (
            String(note?.noteId || note?.note_id || "").toLowerCase() !== id ||
            typeof note?.desc !== "string"
          ) {
            return Result.Err(
              "小红书笔记 " + id + " 详情缺少正文或 noteId 不匹配",
              "UPSTREAM_INVALID_RESPONSE",
            );
          }
        }
        const image_list = full_content ? note.imageList || note.image_list : [];
        const images = (Array.isArray(image_list) ? image_list : []).map(
          (value) => rss_XiaohongshuUserRSS.cover_url(value),
        );
        const video = rss_XiaohongshuUserRSS.video_url(note.video);
        if (
          full_content && (
            images.some((value) => !value) ||
            (note.type === "video" && !video) ||
            (note.type === "normal" && !images.length)
          )
        ) {
          return Result.Err(
            "小红书笔记 " + id + " 详情缺少完整图片或视频地址",
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
        const image = images[0] || rss_XiaohongshuUserRSS.cover_url(card.cover);
        const title = String(
          note.title ||
            card.displayTitle ||
            card.display_title ||
            card.title ||
            "小红书笔记 " + id,
        );
        const description = full_content ? note.desc : String(card.desc || title);
        const content =
          (description
            ? "<p>" +
              utils.escape_html(description).replace(/\n/g, "<br>") +
              "</p>"
            : "") +
          (video
            ? '<video controls preload="none"' +
              (image ? ' poster="' + utils.escape_html(image) + '"' : "") +
              ' src="' + utils.escape_html(video) + '"></video>'
            : images
                .map((value) =>
                  '<img src="' + utils.escape_html(value) + '" alt="">',
                )
                .join(""));
        items.push({
          id: "xiaohongshu:note:" + item_id,
          type: video ? "video" : images.length > 1 ? "gallery" : "article",
          title,
          link: note_link,
          published: note.time ?? card.time,
          description,
          ...(full_content ? { content } : {}),
          image: image || undefined,
          images: video ? [] : images,
          author: {
            name: String(note.user?.nickname || card.user?.nickname || name),
            uri: link,
          },
          ...(video
            ? {
                enclosure: {
                  url: video,
                  type: "video/mp4",
                },
              }
            : {}),
        });
      }
      return Result.Ok({
        id: "xiaohongshu:user:" + uid,
        title: name + " 的小红书笔记",
        link,
        description: String(basic.desc || ""),
        language: "zh-cn",
        author: {
          name,
          uri: link,
        },
        image:
          rss_XiaohongshuUserRSS.public_url(basic.imageb || basic.images) ||
          (ctx.public_origin || "") + "/findrss-logo.png",
        updated: items[0]?.published || null,
        items,
        extra: {
          view: "timeline",
          show_thumbnails: true,
          proxy_images: true,
          headers: {
            referer: "https://www.xiaohongshu.com/",
          },
          tags: ["小红书"],
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static public_url(value) {
    const url = String(value || "")
      .replace(/^\/\//, "https://")
      .replace(/^http:\/\//, "https://");
    return /^https:\/\//i.test(url) ? url : "";
  }
  static initial_state(html) {
    try {
      for (const script of String(html).matchAll(
        /<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi,
      )) {
        const match = script[1].match(
          /^\s*window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]*\})\s*;?\s*$/,
        );
        if (!match) {
          continue;
        }
        const json = match[1].replace(
          /("(?:\\.|[^"\\])*")|\bundefined\b|\bnew\s+Set\(\s*\[\s*\]\s*\)/g,
          function (value, quoted) {
            return quoted || (value === "undefined" ? "null" : "[]");
          },
        );
        try {
          const result_3 = parseJSON(json);
          if (result_3.error) throw result_3.error;
          return Result.Ok(result_3.data);
        } catch {
          return Result.Err(
            "小红书初始状态不是可解析的 JSON",
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
      }
      return Result.Err(
        "小红书页面缺少 __INITIAL_STATE__，可能为登录或验证页面",
        "UPSTREAM_INVALID_RESPONSE",
      );
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static cover_url(cover) {
    const info = cover?.infoList || cover?.info_list;
    return rss_XiaohongshuUserRSS.public_url(
      (Array.isArray(info)
        ? info.find(function (item) {
            return (item?.imageScene || item?.image_scene) === "WB_DFT";
          })?.url || info[info.length - 1]?.url
        : "") ||
        cover?.urlDefault ||
        cover?.url_default ||
        cover?.url ||
        cover?.urlPre,
    );
  }
  static video_url(video) {
    const stream = video?.media?.stream;
    // 优先使用浏览器和阅读器普遍支持的 H.264 MP4，再选其他编码。
    for (const variants of [stream?.h264, stream?.h265, stream?.h266, stream?.av1]) {
      const candidates = (Array.isArray(variants) ? variants : [])
        .filter((value) => !value.format || value.format === "mp4")
        .map((value) => ({
          url: [
            value.masterUrl,
            value.master_url,
            ...(value.backupUrls || value.backup_urls || []),
          ]
            .map((url) => rss_XiaohongshuUserRSS.public_url(url))
            .find(Boolean),
          quality: (Number(value.width) || 0) * (Number(value.height) || 0),
          bitrate: Number(value.avgBitrate || value.avg_bitrate) || 0,
        }))
        .filter((value) => value.url)
        .sort((a, b) => b.quality - a.quality || b.bitrate - a.bitrate);
      if (candidates.length) return candidates[0].url;
    }
    return (
      rss_XiaohongshuUserRSS.public_url(video?.url) ||
      rss_XiaohongshuUserRSS.public_url(video?.consumer?.originVideoKey)
    );
  }
  static async request_text(ctx, url, options = {}) {
    options = {
      ...options,
      headers: {
        // 上游按浏览器 Accept 返回包含用户资料和笔记的服务端页面。
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
        Referer: "https://www.xiaohongshu.com/",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36",
        ...options.headers,
      },
    };
    const permission = rss_permissions.cookies.find((entry) =>
      String(url).startsWith(entry.origin + "/"),
    );
    if (permission) {
      const acquired = await ctx.cookies.get(permission.id);
      if (!acquired.error) {
        const fetched = await utils.request_text(ctx, url, {
          ...options,
          cookies: acquired.data,
        });
        if (fetched.code !== "SCRIPT_COOKIE_PERMISSION_REQUIRED") return fetched;
      }
      url = String(url).replace(permission.origin, "https://www.rednote.com");
      options.headers.Referer = options.headers.Referer.replace(permission.origin, "https://www.rednote.com");
    }
    return utils.request_text(ctx, url, options);
  }
}

// get/xiaohongshu.js

export class XiaohongshuSite {
  constructor(ctx) { this.ctx = ctx; }
  user() { return new rss_XiaohongshuUserRSS().fetch(this.ctx); }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(get.share_url(ctx.query.url), ["www.xiaohongshu.com", "xiaohongshu.com", "www.xhslink.com", "xhslink.com", "xhslink.cn", "www.xhslink.cn"]);
      const match = /^\/(?:explore|discovery\/item)\/([a-f0-9]{24})\/?$/i.exec(input.pathname);
      if (!match && !/^\w*\.?xhslink\.(?:com|cn)$/.test(input.hostname)) get.fail("需要小红书笔记或分享短链接", "INVALID_PARAMETER");
      const canonical = match ? "https://www.xiaohongshu.com/explore/" + match[1] + input.search : input.href;
      const response = await get.request(ctx, canonical, match ? {} : { include_headers: true });
      let html = typeof response === "string" ? response : response.text;
      const final = response.url ? get.url(response.url, ["www.xiaohongshu.com", "xiaohongshu.com"]) : input;
      if (!match && /^\/(?:explore|discovery\/item)\/[a-f0-9]{24}/i.test(final.pathname)) html = await get.request(ctx, "https://www.xiaohongshu.com/explore/" + final.pathname.split("/").pop() + final.search);
      const state = get.embedded(html, /window\.__INITIAL_STATE__\s*=/);
      const notes = Object.values(state.note?.noteDetailMap || {}).map(entry => entry.note).filter(Boolean);
      const id = match?.[1] || /^\/(?:explore|discovery\/item)\/([a-f0-9]{24})/i.exec(final.pathname)?.[1] || state.note?.currentNoteId || state.note?.firstNoteId;
      const note = notes.find(note => note.noteId?.toLowerCase() === id?.toLowerCase());
      if (!note) get.fail("小红书页面未包含指定笔记，可能需要登录或有效的 xsec_token");
      const link = "https://www.xiaohongshu.com/explore/" + id + final.search, items = [], videos = [];
      for (const [index, image] of (note.imageList || []).entries()) {
        const target = image.infoList?.find(info => info.imageScene === "WB_DFT")?.url || image.urlDefault || image.url || image.urlPre;
        items.push(get.image({ ...image, url: target }, "image-" + index, link));
        const motion = get.first_url(image.stream?.h264?.[0]?.masterUrl || image.livePhoto?.videoUrl);
        if (motion) { items.push(get.video(motion, "motion-" + index, link)); videos.push({ id: "motion-" + index, asset_keys: ["motion-" + index] }); }
      }
      if (note.type === "video") {
        for (const [codec, streams] of Object.entries(note.video?.media?.stream || {})) {
          for (const [index, stream] of streams.entries()) items.push(get.video(stream.masterUrl, codec + "-" + index, link, { width: Number(stream.width) || null, height: Number(stream.height) || null,
            length: stream.size == null ? null : String(stream.size), bitrate: Number(stream.avgBitrate) || null, codecs: stream.videoCodec || codec, quality: stream.qualityType || stream.streamDesc || "", backup_urls: stream.backupUrls || [] }));
        }
        if (!items.some(item => item?.has_video)) get.fail("小红书视频缺少可用媒体地址");
      }
      const result = get.media_result("xiaohongshu", id, note.title || note.desc?.slice(0, 100) || "小红书笔记", link, items, {
        content_type: note.type === "video" ? "video" : "album", description: note.desc || "", image: items.find(item => item?.type.startsWith("image/"))?.url || "",
        duration: Number(note.video?.media?.video?.duration || note.video?.capa?.duration || 0) / 1000, publish_time: Number(note.time) || null,
        account: get.account(note.user, { id: "userId", name: "nickname", base: link, profile: note.user?.userId ? "https://www.xiaohongshu.com/user/profile/" + note.user.userId : "" }), videos,
      });
      for (const [index, image] of (result.album?.images || []).entries()) {
        const item = items.find(item => item?.id === "motion-" + index);
        if (item) image.image_type = "live_photo", image.live_photo = { url: item.url, formats: [{ asset_key: item.id, url: item.url, size: null, duration_ms: null }] };
      }
      return Result.Ok(result);
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { rss_permissions };
