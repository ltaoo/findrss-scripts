import { utils } from "@findrss/util";
import { RSSScript, Result, GetScript } from "@findrss/core";
import { get } from "@findrss/get";

// rss/hongguo.js

/**
 * 红果（hongguoduanju.com）网页版短剧订阅。
 *
 * 搜索与分集都来自官网公开页面/接口，不需要登录或签名：
 * - 搜索：`/api/search/result`
 * - 分集：服务端渲染页 `_ROUTER_DATA` 里的 `seriesDetail.vid_list`
 * - 播放：`/player/:series_id/:vid` 页内 JSON-LD VideoObject.contentUrl（官网公开的
 *   360p MP4）。付费/加密集官网只返回预览片段或不提供直链，此时播放路由明确报错。
 *
 * 播放通过 `/hongguo/video/:series_id/:vid` 媒体代理转发，并带上官网 Referer；
 * 该路由声明 allowed_hosts，由 FindRSS 的媒体代理按 Range 流式返回。
 */
class rss_HongguoDramaRSS extends RSSScript {
  static SITE = "https://hongguoduanju.com";
  static WEB_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
  static WEB_REFERER = "https://hongguoduanju.com/";
  static ID_PATTERN = /^\d{1,30}$/;
  static SERIES_PATTERN = /^\d{6,}$/;

  static headers() {
    return {
      "User-Agent": rss_HongguoDramaRSS.WEB_UA,
      Referer: rss_HongguoDramaRSS.WEB_REFERER,
      "Accept-Language": "zh-CN,zh;q=0.9",
    };
  }

  static clean_text(value) {
    return String(value ?? "")
      .replace(/<[^>]*>/g, "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#0?39;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
  }

  static clean_url(value) {
    return String(value ?? "")
      .replace(/\\u002F/gi, "/")
      .replace(/\\\//g, "/")
      .replace(/\\u0026/gi, "&")
      .replace(/&amp;/g, "&")
      .trim();
  }

  /** 官网封面/媒体地址只接受 https 绝对地址。 */
  static https_url(value) {
    const url = rss_HongguoDramaRSS.clean_url(value);
    return /^https:\/\/[^\s"'<>]+$/i.test(url) ? url : "";
  }

  static async request_text(ctx, url) {
    const result = await utils.request_text(ctx, url, {
      headers: rss_HongguoDramaRSS.headers(),
      timeout_ms: 10000,
    });
    if (result.error) throw result.error;
    return String(result.data ?? "");
  }

  /** 读取 Next.js 服务端渲染页里的 `window._ROUTER_DATA`。 */
  static router_data(html) {
    const text = String(html ?? "");
    const match = /(?:window\.)?_ROUTER_DATA\s*=\s*(\{)/.exec(text);
    if (!match) return null;
    const start = match.index + match[0].length - 1;
    let depth = 0;
    let quoted = false;
    let escaped = false;
    for (let index = start; index < text.length; index += 1) {
      const character = text[index];
      if (quoted) {
        if (escaped) escaped = false;
        else if (character === "\\") escaped = true;
        else if (character === '"') quoted = false;
      } else if (character === '"') quoted = true;
      else if (character === "{") depth += 1;
      else if (character === "}" && --depth === 0) {
        try {
          return JSON.parse(text.slice(start, index + 1));
        } catch {
          return null;
        }
      }
    }
    return null;
  }

  /** 分集页与详情页共用的 loader 对象，必须与请求的剧集一致。 */
  static page_for_series(html, series_id) {
    const loader_data = rss_HongguoDramaRSS.router_data(html)?.loaderData;
    if (!loader_data || typeof loader_data !== "object") return null;
    for (const page of Object.values(loader_data)) {
      if (!page || typeof page !== "object" || page.isSuccess === false)
        continue;
      const detail = page.seriesDetail;
      if (!detail || typeof detail !== "object") continue;
      if (String(detail.series_id ?? "") !== series_id) continue;
      if (!Array.isArray(detail.vid_list)) continue;
      return page;
    }
    return null;
  }

  static page_for_episode(html, series_id, vid) {
    const loader_data = rss_HongguoDramaRSS.router_data(html)?.loaderData;
    if (!loader_data || typeof loader_data !== "object") return null;
    for (const page of Object.values(loader_data)) {
      if (!page || typeof page !== "object" || page.isSuccess === false)
        continue;
      if (String(page.vid ?? "") !== vid) continue;
      if (String(page.series_id ?? "") !== series_id) continue;
      if (String(page.seriesDetail?.series_id ?? series_id) !== series_id)
        continue;
      return page;
    }
    return null;
  }

  static json_ld(html) {
    const values = [];
    for (const script of String(html ?? "").matchAll(
      /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,
    )) {
      if (!/application\/ld\+json/i.test(script[1])) continue;
      try {
        const value = JSON.parse(script[2]);
        if (Array.isArray(value)) values.push(...value);
        else if (value && typeof value === "object") values.push(value);
      } catch {
        // 单个损坏的 JSON-LD 不影响其他候选。
      }
    }
    return values;
  }

  /** 只接受当前剧集、当前分集在官网上公开的 MP4 直链。 */
  static media_url(html, series_id, vid) {
    for (const value of rss_HongguoDramaRSS.json_ld(html)) {
      if (value["@type"] !== "VideoObject") continue;
      if (
        value.url &&
        !rss_HongguoDramaRSS.player_link_matches(value.url, series_id, vid)
      )
        continue;
      if (
        value["@id"] &&
        !rss_HongguoDramaRSS.player_link_matches(value["@id"], series_id, vid)
      )
        continue;
      const url = rss_HongguoDramaRSS.clean_url(value.contentUrl);
      const match =
        /^https:\/\/hongguoduanju\.com\/video\/public\/(\d{1,30})\/[^/?#\s]+\.mp4(?:\?[^\s#]*)?$/i.exec(
          url,
        );
      if (match && match[1] === vid) return url;
    }
    return "";
  }

  static player_link_matches(value, series_id, vid) {
    const match =
      /^https:\/\/hongguoduanju\.com\/player\/(\d{1,30})(?:\/(\d{1,30}))?(?:[/?#]|$)/i.exec(
        String(value ?? "").trim(),
      );
    return (
      Boolean(match) &&
      match[1] === series_id &&
      (!match[2] || match[2] === vid)
    );
  }

  static async series_page(ctx, series_id) {
    const urls = [
      `${rss_HongguoDramaRSS.SITE}/player/${encodeURIComponent(series_id)}`,
      `${rss_HongguoDramaRSS.SITE}/detail?series_id=${encodeURIComponent(series_id)}`,
    ];
    let failure = null;
    for (const url of urls) {
      try {
        const html = await rss_HongguoDramaRSS.request_text(ctx, url);
        if (rss_HongguoDramaRSS.page_for_series(html, series_id)) return html;
      } catch (error) {
        failure = error;
      }
    }
    if (failure) throw failure;
    return "";
  }

  static build_series_feed(page, series_id, public_origin) {
    const detail = page.seriesDetail;
    const title =
      rss_HongguoDramaRSS.clean_text(detail.series_name) || "未命名短剧";
    const cover = rss_HongguoDramaRSS.https_url(detail.series_cover);
    const description = rss_HongguoDramaRSS.clean_text(detail.series_intro);
    const tags = Array.isArray(detail.tags)
      ? detail.tags.map(rss_HongguoDramaRSS.clean_text).filter(Boolean).slice(0, 6)
      : [];
    const origin = String(public_origin ?? "").replace(/\/+$/, "");
    const vids = detail.vid_list.map(String);
    // 无逐集发布时间，按集数倒序输出，最新一集排在前面（排序器对无时间条目保持原序）。
    const items = vids.map(function (vid, index) {
      const episode = index + 1;
      const player_link =
        rss_HongguoDramaRSS.SITE +
        "/player/" +
        encodeURIComponent(series_id) +
        "/" +
        encodeURIComponent(vid);
      const video_url = origin
        ? origin +
          "/hongguo/video/" +
          encodeURIComponent(series_id) +
          "/" +
          encodeURIComponent(vid)
        : "";
      const content =
        video_url === ""
          ? undefined
          : '<video controls preload="none" playsinline' +
            (cover ? ' poster="' + utils.escape_html(cover) + '"' : "") +
            ' src="' +
            utils.escape_html(video_url) +
            '"></video>' +
            '<p><a href="' +
            utils.escape_html(player_link) +
            '">在红果官网播放第 ' +
            episode +
            " 集</a></p>";
      return {
        id: "hongguo:" + series_id + ":" + vid,
        title: title + " 第" + episode + "集",
        link: player_link,
        description: "第 " + episode + " 集",
        ...(cover ? { image: cover } : {}),
        type: "video",
        ...(video_url === ""
          ? {}
          : {
              enclosure: { url: video_url, type: "video/mp4" },
              content,
            }),
        ...(tags.length ? { categories: tags } : {}),
      };
    });
    items.reverse();
    return {
      id: "hongguo:series:" + series_id,
      title,
      link:
        rss_HongguoDramaRSS.SITE +
        "/detail?series_id=" +
        encodeURIComponent(series_id),
      description: description || title + " 短剧分集",
      language: "zh-cn",
      ...(cover ? { image: cover } : {}),
      items,
      extra: rss_HongguoDramaRSS.feed_extra(),
    };
  }

  static feed_extra() {
    return {
      view: "video",
      show_thumbnails: true,
      proxy_images: true,
      headers: { referer: rss_HongguoDramaRSS.WEB_REFERER },
      tags: ["短剧", "红果短剧"],
      category: ["短剧"],
    };
  }

  static parse_search(payload, keyword) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw Object.assign(new Error("红果搜索返回了无效数据"), {
        code: "UPSTREAM_INVALID_RESPONSE",
      });
    }
    if (!Array.isArray(payload.searchList)) {
      throw Object.assign(new Error("红果搜索回包缺少结果列表"), {
        code: "UPSTREAM_INVALID_RESPONSE",
      });
    }
    const seen = new Set();
    const items = [];
    for (const entry of payload.searchList) {
      const video =
        entry?.video_data &&
        typeof entry.video_data === "object" &&
        Object.keys(entry.video_data).length
          ? entry.video_data
          : entry;
      const series_id = String(
        video?.series_id ?? entry?.series_id ?? entry?.keyword ?? "",
      ).trim();
      const title = rss_HongguoDramaRSS.clean_text(
        video?.series_title ??
          video?.series_name ??
          entry?.name ??
          video?.title,
      );
      if (
        !rss_HongguoDramaRSS.SERIES_PATTERN.test(series_id) ||
        !title ||
        seen.has(series_id)
      )
        continue;
      seen.add(series_id);
      const cover = rss_HongguoDramaRSS.https_url(
        video?.series_cover ?? video?.cover,
      );
      const intro = rss_HongguoDramaRSS.clean_text(video?.series_intro);
      const published = RSSScript.timestamp(
        Number(video?.create_time),
      ).data;
      const tags = Array.isArray(video?.category_list)
        ? video.category_list
            .map((item) => rss_HongguoDramaRSS.clean_text(item?.name))
            .filter(Boolean)
            .slice(0, 6)
        : [];
      items.push({
        id: "hongguo:series:" + series_id,
        title,
        link:
          rss_HongguoDramaRSS.SITE +
          "/detail?series_id=" +
          encodeURIComponent(series_id),
        description: intro || title,
        ...(cover ? { image: cover } : {}),
        ...(published ? { published } : {}),
        ...(tags.length ? { categories: tags } : {}),
      });
    }
    return items;
  }

  async fetch(ctx) {
    try {
      const series_id = String(ctx.params?.series_id ?? "").trim();
      if (!rss_HongguoDramaRSS.ID_PATTERN.test(series_id)) {
        return Result.Err("series_id 需为数字剧集编号", "INVALID_PARAMETER");
      }
      const html = await rss_HongguoDramaRSS.series_page(ctx, series_id);
      const page = rss_HongguoDramaRSS.page_for_series(html, series_id);
      if (!page) {
        return Result.Err(
          "红果页面未返回该剧集的分集数据，可能已下架或页面结构已变化",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      if (!page.seriesDetail.vid_list.length) {
        return Result.Err("该短剧暂无分集", "UPSTREAM_INVALID_RESPONSE");
      }
      return Result.Ok(
        rss_HongguoDramaRSS.build_series_feed(page, series_id, ctx.public_origin),
      );
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }

  static async search(ctx) {
    try {
      const keyword = rss_HongguoDramaRSS.clean_text(ctx.params?.keyword ?? "");
      if (
        keyword === "" ||
        keyword.length > 80 ||
        /[\u0000-\u001f\u007f]/.test(keyword)
      ) {
        return Result.Err("搜索词需为 1 至 80 字的文本", "INVALID_PARAMETER");
      }
      const page = Number(ctx.query?.page ?? 1);
      if (!Number.isInteger(page) || page < 1 || page > 50) {
        return Result.Err("页码需为 1 至 50 的整数", "INVALID_PARAMETER");
      }
      const url =
        rss_HongguoDramaRSS.SITE +
        "/api/search/result?aid=8662&query=" +
        encodeURIComponent(keyword) +
        "&page=" +
        page;
      const result = await utils.request_json(ctx, url, {
        headers: rss_HongguoDramaRSS.headers(),
        timeout_ms: 10000,
      });
      if (result.error) throw result.error;
      return Result.Ok({
        id: "hongguo:search:" + keyword + ":" + page,
        title: "红果短剧搜索：" + keyword,
        link:
          rss_HongguoDramaRSS.SITE + "/search?query=" + encodeURIComponent(keyword),
        description: "搜索“" + keyword + "”的第 " + page + " 页结果",
        language: "zh-cn",
        items: rss_HongguoDramaRSS.parse_search(result.data, keyword),
        extra: {
          show_thumbnails: true,
          proxy_images: true,
          headers: { referer: rss_HongguoDramaRSS.WEB_REFERER },
          tags: ["短剧", "红果短剧"],
          category: ["短剧"],
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }

  static async media(ctx) {
    try {
      const series_id = String(ctx.params?.series_id ?? "").trim();
      const vid = String(ctx.params?.vid ?? "").trim();
      if (!rss_HongguoDramaRSS.ID_PATTERN.test(series_id)) {
        return Result.Err("series_id 需为数字剧集编号", "INVALID_PARAMETER");
      }
      if (!rss_HongguoDramaRSS.ID_PATTERN.test(vid)) {
        return Result.Err("vid 需为数字分集编号", "INVALID_PARAMETER");
      }
      const html = await rss_HongguoDramaRSS.request_text(
        ctx,
        rss_HongguoDramaRSS.SITE +
          "/player/" +
          encodeURIComponent(series_id) +
          "/" +
          encodeURIComponent(vid),
      );
      if (!rss_HongguoDramaRSS.page_for_episode(html, series_id, vid)) {
        return Result.Err(
          "红果播放页与该剧集不匹配，可能已下架或页面结构已变化",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const url = rss_HongguoDramaRSS.media_url(html, series_id, vid);
      if (!url) {
        return Result.Err(
          "该集在官网未提供可直接播放的地址（付费集或仅预览）",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      return Result.Ok({
        kind: "video",
        url,
        headers: {
          referer: rss_HongguoDramaRSS.WEB_REFERER,
          "user-agent": rss_HongguoDramaRSS.WEB_UA,
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

// get/hongguo.js

class get_Extractor extends GetScript {
  async register(ctx) {
    const spec = await get.crypto("hongguo-registration", {});
    const response = await get.json(ctx, spec.url, { method: "POST", headers: spec.headers, body_base64: spec.body_base64, timeout_ms: 10000 });
    const device_id = response.device_id_str || response.device_id, iid = response.install_id_str || response.install_id;
    if (Number(response.code ?? response.Code ?? 0) !== 0 || !/^\d{1,30}$/.test(String(device_id || "")) || !/^\d{1,30}$/.test(String(iid || "")) || /^0+$/.test(String(device_id))) get.fail("红果匿名播放设备注册失败");
    return { device_id: get.identifier(device_id), iid: get.identifier(iid), cdid: spec.cdid };
  }
  async app_model(ctx, vid) {
    const body = JSON.stringify({ biz_param: { detail_page_version: 0, device_level: 3, disable_digg_stat: false, need_all_video_definition: true, need_mp4_align: false, use_os_player: false, use_server_dns: false, video_platform: 1024 }, mixed_video_id_map: { "1004": [vid] } });
    let payload, last_error;
    for (const host of ["api5-normal-sinfonlineb.fqnovel.com", "api5-normal-hl.fqnovel.com"]) {
      try {
        const identity = await this.register(ctx), spec = await get.crypto("hongguo-sign", { body, identity, host });
        payload = await get.json(ctx, spec.url, { method: "POST", headers: spec.headers, body, timeout_ms: 25000 }); break;
      } catch (error) { last_error = error; }
    }
    if (!payload) throw last_error || new Error("红果 App 播放接口无响应");
    if (Number(payload.code ?? payload.Code ?? 0) !== 0 || !payload.data?.[vid]?.video_model) get.fail("红果没有返回指定分集的播放模型");
    let model = payload.data[vid].video_model;
    if (typeof model === "string") model = get.parse_json(model);
    const streams = value => Array.isArray(value) ? value : value && typeof value === "object" ? Object.values(value) : [];
    const rows = streams(model.video_list);
    const missing_encryption = rows.some(row => row.main_url && row.spade_a === undefined && row.encrypt === undefined && !row.encrypt_info);
    if ((!rows.length || missing_encryption) && model.fallback_api) {
      let target = model.fallback_api;
      if (typeof target === "string" && target.trim().startsWith("{")) target = get.parse_json(target);
      if (typeof target === "object") target = target.fallback_api || target.url;
      const address = get.url(target);
      if (address.origin !== "https://" + address.hostname || !/(?:^|\.)(?:fqnovel|snssdk)\.com$/.test(address.hostname)) get.fail("红果备用接口不属于官方 HTTPS 域名");
      const response = await get.json(ctx, address.href), inner = typeof response.video_info === "string" ? get.parse_json(response.video_info) : response.video_info;
      let fallback = inner?.data; if (typeof fallback === "string") fallback = get.parse_json(fallback);
      if (Number(response.code ?? response.Code ?? 0) !== 0 || Number(inner?.code ?? inner?.Code ?? 0) !== 0 || !fallback?.video_id) get.fail("红果备用片源无效");
      if (model.video_id && fallback.video_id !== model.video_id || Number(model.video_duration) && Math.abs(Number(fallback.video_duration) - Number(model.video_duration)) > 0.5) get.fail("红果备用片源身份或时长不一致");
      model = fallback;
    }
    if (!model.video_id || !Number(model.video_duration)) get.fail("红果播放模型缺少视频身份或完整时长");
    return { model, rows: streams(model.video_list) };
  }
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url, ["hongguoduanju.com", "www.hongguoduanju.com"]);
      const player = /^\/player\/(\d{1,30})(?:\/(\d{1,30}|v1_[A-Za-z0-9_-]{10,100}))?\/?$/.exec(input.pathname);
      const series_id = player?.[1] || (input.pathname === "/detail" ? input.params.series_id : ""), vid = player?.[2];
      if (!/^\d{1,30}$/.test(series_id || "")) get.fail("需要红果 detail 或 player 系列/分集链接", "INVALID_PARAMETER");
      const html = await get.request(ctx, "https://hongguoduanju.com/player/" + series_id + (vid ? "/" + vid : "")), root = get.document(html), state = get.embedded(html, /(?:window\.)?_ROUTER_DATA\s*=/);
      const series = get.walk(state, row => String(row.series_id) === series_id && Array.isArray(row.vid_list))[0];
      if (!series || !series.series_name || !series.vid_list.length || series.vid_list.some(id => !/^(?:\d{1,30}|v1_[A-Za-z0-9_-]{10,100})$/.test(String(id)))) get.fail("红果官网没有提供完整分集列表");
      const total = Number(series.series_episode_info?.episode_total_cnt || series.episode_cnt || series.vid_list.length);
      if (total !== series.vid_list.length) get.fail("红果官网仅公开 " + series.vid_list.length + "/" + total + " 集，无法取得完整分集目录", "SOURCE_UNAVAILABLE");
      const link = "https://hongguoduanju.com/player/" + series_id;
      if (!vid) return Result.Ok(get.collection("hongguo", "series:" + series_id, series.series_name, link, series.vid_list.map((id, index) => ({ id: get.identifier(id), title: series.series_name + " 第" + (index + 1) + "集", order: index + 1, url: link + "/" + id })), {
        subtype: "series", image: get.absolute(get.meta(root, "og:image"), input.href),
      }));
      const episode_order = series.vid_list.map(String).indexOf(vid) + 1;
      if (!episode_order) get.fail("红果指定分集不属于当前系列");
      if (!/^\d+$/.test(vid)) get.fail("红果当前仅提供受保护的分集编号，无法取得完整片源", "SOURCE_UNAVAILABLE");
      const { model, rows } = await this.app_model(ctx, vid), items = [];
      const sorted = rows.map(row => ({ ...row, codec: String(row.codec_type || row.video_meta?.codec_type || "").toLowerCase(),
        width: Number(row.vwidth || row.width || row.video_meta?.vwidth || row.video_meta?.width), height: Number(row.vheight || row.height || row.video_meta?.vheight || row.video_meta?.height) }))
        .filter(row => ["h264", "avc", "avc1", "hevc", "h265", "hvc1", "hev1", "bytevc1"].includes(row.codec) && row.width > 0 && row.width <= 16384 && row.height > 0 && row.height <= 16384)
        .sort((a, b) => Math.min(b.width, b.height) - Math.min(a.width, a.height));
      for (const [index, row] of sorted.entries()) {
        const spade = row.spade_a || row.encrypt_info?.spade_a, encrypt = row.encrypt ?? row.encrypt_info?.encrypt;
        if (!spade && ![false, 0, "0", "false"].includes(encrypt)) continue;
        const urls = [row.main_url, row.backup_url, ...(row.backup_url_list || [])].filter(Boolean), decoded = [];
        let content_key = "";
        for (const value of urls) {
          const data = await get.crypto("hongguo-decode", { url: value, seed: model.key_seed || "", spade: spade || "" }), address = get.url(data.url);
          if (address.origin !== "https://" + address.hostname || !/(?:^|\.)(?:qznovelvod|fqnovelvod|douyinvod)\.com$/.test(address.hostname)) get.fail("红果媒体地址不属于官方 CDN");
          decoded.push(address.href); content_key ||= data.key;
        }
        if (decoded.length) items.push(get.video(decoded[0], "video-" + index, link, { width: row.width, height: row.height, codecs: row.codec,
          backup_urls: decoded.slice(1), metadata: content_key ? { encryption: { type: "mp4-cenc", key: content_key } } : {} }));
      }
      if (!items.length) get.fail("红果未提供兼容编码、可确认加密信息的完整片源");
      return Result.Ok(get.media_result("hongguo", vid, series.series_name + " 第" + episode_order + "集", link + "/" + vid, items, { duration: Number(model.video_duration), subtype: "episode",
        image: get.absolute(get.meta(root, "og:image"), input.href), metadata: { series_id, episode_order, source_video_id: model.video_id } }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export class HongguoSite {
  constructor(ctx) { this.ctx = ctx; }
  drama() { return new rss_HongguoDramaRSS().fetch(this.ctx); }
  search() { return ((ctx) => rss_HongguoDramaRSS.search(ctx))(this.ctx); }
  media() { return ((ctx) => rss_HongguoDramaRSS.media(ctx))(this.ctx); }
  get() { return new get_Extractor().fetch(this.ctx); }
}
