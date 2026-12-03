import { utils } from "@findrss/util";
import { Result, RSSScript, GetScript } from "@findrss/core";
import { get } from "@findrss/get";

// hot/douyin_hot.js
/** HOT */
const hot_category = "娱乐";

/*
Adapted from https://github.com/newsnext/newsnow/tree/0f95b2c998dffbfd2ddbc51b47b5809887dc6b97/server/sources
MIT License

Copyright (c) 2024 ourongxing

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
const hot_source = {
  id: "douyin",
  name: "抖音",
  home: "https://www.douyin.com",
};

// rss/douyin.js

const rss_permissions = {
  cookies: [
    {
      id: "account_0",
      origin: "https://www-hj.douyin.com",
      path_prefix: "/aweme/v1/web/aweme/post/",
      names: [
        "UIFID",
        "UIFID_TEMP",
        "sessionid",
        "sessionid_ss",
        "sid_guard",
        "msToken",
        "ttwid",
        "passport_csrf_token",
        "s_v_web_id",
      ],
      purpose: "读取用户授权的 抖音作者作品 页面或接口",
    },
  ],
};

class rss_DouyinUserRSS extends RSSScript {
  static USER_AGENT =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36";
  async fetch(ctx) {
    try {
      const uid = String(ctx.params?.sec_uid || "");
      if (!/^MS4wLj[A-Za-z0-9_-]{10,120}$/.test(uid)) {
        return Result.Err(
          "sec_uid 必须为抖音作者主页中的有效标识",
          "INVALID_PARAMETER",
        );
      }
      const count =
        ctx.query?.count === undefined || ctx.query.count === ""
          ? 18
          : Number(ctx.query.count);
      if (!Number.isInteger(count) || count < 1 || count > 30) {
        return Result.Err("count 必须为 1–30 的整数", "INVALID_PARAMETER");
      }
      const cursor = String(ctx.query?.max_cursor || "0");
      if (!/^\d{1,20}$/.test(cursor)) {
        return Result.Err("max_cursor 必须为数字游标", "INVALID_PARAMETER");
      }
      const link = "https://www.douyin.com/user/" + uid;
      const params = {
        device_platform: "webapp",
        aid: "6383",
        channel: "channel_pc_web",
        sec_user_id: uid,
        max_cursor: cursor,
        locate_query: "false",
        show_live_replay_strategy: "1",
        need_time_list: cursor === "0" ? "1" : "0",
        time_list_query: "0",
        whale_cut_token: "",
        cut_version: "1",
        count: String(count),
        publish_video_strategy_type: "2",
        from_user_page: "1",
        update_version_code: "170400",
        pc_client_type: "1",
        pc_libra_divert: "Mac",
        support_h265: "0",
        support_dash: "0",
        cpu_core_num: "10",
        version_code: "290100",
        version_name: "29.1.0",
        cookie_enabled: "true",
        screen_width: "1512",
        screen_height: "982",
        browser_language: "zh-CN",
        browser_platform: "MacIntel",
        browser_name: "Chrome",
        browser_version: "156.0.0.0",
        browser_online: "true",
        engine_name: "Blink",
        engine_version: "156.0.0.0",
        os_name: "Mac OS",
        os_version: "10.15.7",
        device_memory: "32",
        platform: "PC",
        downlink: "10",
        effective_type: "4g",
        round_trip_time: "100",
        msToken: "",
        timestamp: String(Math.floor(Date.now() / 1000)),
      };
      const query = Object.keys(params)
        .map(function (key) {
          return (
            encodeURIComponent(key) + "=" + encodeURIComponent(params[key])
          );
        })
        .join("&");
      let result;
      try {
        const result_1 = await rss_DouyinUserRSS.request_text(
          ctx,
          "https://www-hj.douyin.com/aweme/v1/web/aweme/post/?" + query,
          {
            headers: rss_DouyinUserRSS.request_headers(),
            douyin_sign: true,
          },
        );
        if (result_1.error) throw result_1.error;
        const text = result_1.data;
        const result_2 = parseJSON(text);
        if (result_2.error) throw result_2.error;
        result = result_2.data;
      } catch (error) {
        return Result.Err(
          "抖音作品接口请求失败：" +
            (error.message || "请求或响应解析失败") +
            "；请在 Cookie 管理同步有效的 .douyin.com Cookie，检查登录状态及上游风控。",
          error.code ?? "UPSTREAM_INVALID_RESPONSE",
        );
      }
      if (!result || result.status_code !== 0) {
        return Result.Err(
          "抖音作品接口拒绝请求：" +
            (result?.status_code ?? "无状态码") +
            " " +
            "上游拒绝请求" +
            "；请检查 Cookie 与上游风控",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      if (!Array.isArray(result.aweme_list)) {
        return Result.Err(
          "抖音作品接口缺少 aweme_list，不能作为空作品列表",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const author = result.aweme_list[0]?.author || {};
      const name = String(author.nickname || uid);
      const seen = new Set();
      const items = [];
      for (const aweme of result.aweme_list) {
        const result_3 = rss_DouyinUserRSS.numeric_id(aweme.aweme_id, "aweme_id");
        if (result_3.error) return result_3;
        const id = result_3.data;
        const owner = aweme.author?.sec_uid;
        if (owner && owner !== uid) {
          return Result.Err(
            "作品作者与请求的 sec_uid 不一致",
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
        if (seen.has(id)) {
          continue;
        }
        seen.add(id);
        const images = Array.isArray(aweme.images)
          ? aweme.images.map(rss_DouyinUserRSS.first_url).filter(Boolean)
          : [];
        const note = images.length > 0 || aweme.aweme_type === 68;
        const description = String(aweme.desc || "");
        const item = {
          id: "douyin:" + id,
          title: description || (note ? "抖音图集" : "抖音视频"),
          link: "https://www.douyin.com/" + (note ? "note/" : "video/") + id,
          author: {
            name: String(aweme.author?.nickname || name),
            uri: link,
          },
          description,
          published: aweme.create_time || undefined,
          updated: aweme.create_time || undefined,
          media_group: true,
          image:
            rss_DouyinUserRSS.first_url(aweme.video?.cover) ||
            rss_DouyinUserRSS.first_url(aweme.video?.origin_cover) ||
            images[0] ||
            "",
        };
        if (note) {
          item.images = images;
          if (images.length === 0) {
            return Result.Err(
              "图集 " + id + " 缺少图片地址",
              "UPSTREAM_INVALID_RESPONSE",
            );
          }
        } else {
          const address = aweme.video?.play_addr || aweme.video?.play_addr_h264;
          const url = rss_DouyinUserRSS.first_url(address);
          if (url) {
            item.enclosure = {
              url,
              type: "video/mp4",
              length: Number(address.data_size) || undefined,
            };
          } else {
            if (ctx.log) {
              ctx.log("视频缺少播放地址", id);
            }
          }
        }
        items.push(item);
      }
      if (ctx.log) {
        ctx.log("抖音分页", {
          count: items.length,
          has_more: result.has_more,
          max_cursor: result.max_cursor,
        });
      }
      return Result.Ok({
        id: "douyin:author:" + uid,
        title: name + " 的抖音作品",
        link,
        description: String(author.signature || "抖音作者最新投稿"),
        language: "zh-cn",
        author: {
          name,
          uri: link,
        },
        image:
          rss_DouyinUserRSS.first_url(author.avatar_larger) ||
          rss_DouyinUserRSS.first_url(author.avatar_thumb) ||
          (ctx.public_origin || "") + "/findrss-logo.png",
        updated: items[0]?.updated || null,
        items,
        extra: {
          view: "video",
          show_thumbnails: true,
          proxy_images: true,
          headers: {
            referer: "https://www.douyin.com/",
          },
          tags: ["抖音"],
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static request_headers() {
    return {
      Accept: "application/json, text/plain, */*",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      "User-Agent": rss_DouyinUserRSS.USER_AGENT,
      Referer: "https://www.douyin.com/",
      Origin: "https://www.douyin.com",
      "Cache-Control": "no-cache",
      Pragma: "no-cache",
      "sec-ch-ua":
        '"Not:A-Brand";v="8", "Chromium";v="156", "Google Chrome";v="156"',
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": '"macOS"',
      "sec-fetch-dest": "empty",
      "sec-fetch-mode": "cors",
      "sec-fetch-site": "same-site",
    };
  }
  static first_url(value) {
    const urls = Array.isArray(value)
      ? value
      : value?.url_list || value?.urlList || [];
    return (
      urls.find(function (url) {
        return typeof url === "string" && /^https?:\/\//.test(url);
      }) || ""
    );
  }
  static numeric_id(value, name) {
    try {
      if (typeof value === "number" && !Number.isSafeInteger(value)) {
        return Result.Err(
          name + " 超过安全整数范围，接口必须以字符串返回",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const id = String(value || "");
      if (!/^\d{1,24}$/.test(id)) {
        return Result.Err(name + " 无效", "UPSTREAM_INVALID_RESPONSE");
      }
      return Result.Ok(id);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static async request_text(ctx, url, options = {}) {
    const permission = rss_permissions.cookies.find((entry) =>
      String(url).startsWith(entry.origin + "/"),
    );
    if (permission) {
      const acquired = await ctx.cookies.get(permission.id);
      if (acquired.error) return acquired;
      return utils.request_text(ctx, url, {
        ...options,
        cookies: acquired.data,
      });
    }
    return utils.request_text(ctx, url, options);
  }
}

// get/douyin.js

class get_Extractor extends GetScript {
  async reflow(ctx, id, html, state) {
    const root = get.document(html), page = Object.entries(state?.loaderData || {}).find(([key, value]) => /(?:video|slides).*\/page$/.test(key) && value)?.[1] || {};
    const attr = (element_id, name) => utils.attribute(root, "#" + element_id, name.toLowerCase());
    const candidates = [...new Set([attr("douyin_reflow_webId", "webId"), page.webId, page.commonContext?.webId].map(String).filter(value => /^\d{16,24}$/.test(value)))];
    let config = {};
    try { config = get.parse_json(attr("douyin_reflow_tcc", "tccconfig") || "{}").token_encry_cooperation || {}; } catch {}
    for (const web_id of candidates) {
      let token_id = config.fe_key || "douyin_reflow_token";
      if (Number(web_id.slice(-3)) < Number(config.new_fe_key_ratio || 0)) token_id = config.new_fe_key || token_id;
      const token = attr(token_id, "xsstoken") || attr("douyin_reflow_token", "xsstoken");
      if (!token) continue;
      const key = [...web_id.slice(0, 16)].map(char => char.charCodeAt(0).toString(16)).join("");
      const encrypted = await get.crypto("aes-cbc-encrypt", { text: token, key, iv: key, encoding: "base64" });
      const query = page.query || {}, referer = "https://www.iesdouyin.com/share/video/" + id + "/";
      const values = { reflow_source: "reflow_page", web_id, device_id: web_id, aid: query.from_aid || "1128", use_new_select_scope: page.abParams?.select_pool_data?.use_new_select_scope || 0, item_ids: id, reflow_id: encrypted };
      for (const name of ["aweme_type", "share_scene", "share_token", "scene_from"]) if (query[name] != null) values[name] = query[name];
      if (query.did) values.from_did = query.did;
      const ip = attr("douyin_reflow_webId", "usercip"); if (ip) values.user_cip = ip;
      const response = await get.json(ctx, "https://www.iesdouyin.com/web/api/v2/aweme/iteminfo/?" + get.query(values), { session: true, headers: { ...get.headers(referer), "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1" } });
      const aweme = response.item_list?.find(row => String(row.aweme_id) === id);
      if (response.status_code === 0 && aweme) return aweme;
    }
    get.fail("抖音分享页未返回匹配作品的播放信息");
  }
  async fetch(ctx) {
    try {
      const input = get.url(get.share_url(ctx.query.url), ["www.douyin.com", "douyin.com", "www-hj.douyin.com", "v.douyin.com", "www.iesdouyin.com", "iesdouyin.com"]);
      const match = /^\/(?:video|note|share\/(?:video|slides))\/(\d+)\/?$/.exec(input.pathname);
      if (!match && input.hostname !== "v.douyin.com") get.fail("需要抖音作品或分享短链接", "INVALID_PARAMETER");
      const requested_id = match?.[1];
      const received = await get.request(ctx, input.href, requested_id ? { session: true } : { include_headers: true, session: true });
      let html = typeof received === "string" ? received : received.text;
      const final = received.url ? get.url(received.url, ["www.douyin.com", "douyin.com", "www-hj.douyin.com", "v.douyin.com", "www.iesdouyin.com", "iesdouyin.com"]) : input;
      let data = get.embedded(html, /(?:window\.)?_ROUTER_DATA\s*=/, true);
      let aweme = get.walk(data, row => row.aweme_id != null && (row.video || row.images || row.image_post_info))[0];
      const id = requested_id || /\/(?:video|note|slides)\/(\d+)/.exec(final.pathname)?.[1] || final.params.modal_id || String(aweme?.aweme_id || (get.walk(data, row => row.itemId || row.item_id)[0]?.itemId || get.walk(data, row => row.item_id)[0]?.item_id) || /(?:video|note|slides)\/(\d+)/.exec(html)?.[1] || "");
      if (!/^\d+$/.test(id)) get.fail("抖音分享页缺少作品 ID");
      if (!aweme) {
        try {
          html = await get.request(ctx, "https://www.iesdouyin.com/share/video/" + id + "/", { session: true, headers: { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148" } });
          data = get.embedded(html, /(?:window\.)?_ROUTER_DATA\s*=/, true);
          aweme = get.walk(data, row => String(row.aweme_id) === id && (row.video || row.images))[0];
        } catch (error) { ctx.log("抖音移动页读取失败", error.message); }
      }
      if (!aweme) {
        try { aweme = await this.reflow(ctx, id, html, data); }
        catch (error) { ctx.log("抖音分享接口失败", error.message); }
      }
      if (!aweme) {
        const response = await get.json(ctx, "https://www.douyin.com/aweme/v1/web/aweme/detail/?" + get.query({ device_platform: "webapp", aid: 6383, channel: "channel_pc_web", aweme_id: id, pc_client_type: 1, version_code: "290100", version_name: "29.1.0", cookie_enabled: "true", browser_language: "zh-CN", browser_platform: "Win32", browser_name: "Chrome", browser_version: "142.0.0.0", os_name: "Windows", os_version: "10" }), { douyin_sign: true });
        if (response.status_code !== 0) get.fail("抖音作品接口拒绝访问：" + (response.status_msg || response.status_code));
        aweme = response.aweme_detail;
      }
      if (String(aweme?.aweme_id) !== id) get.fail("抖音页面作品身份不匹配");
      const link = "https://www.douyin.com/" + (aweme.images?.length ? "note/" : "video/") + id;
      const items = [], groups = [], photos = aweme.images || aweme.image_post_info?.images || [];
      for (const [index, photo] of photos.entries()) {
        items.push(get.image(photo.display_image || photo, "image-" + index, link));
        const motion = get.video(photo.video?.play_addr || photo.live_photo?.play_addr, "motion-" + index, link);
        if (motion) { items.push(motion); groups.push({ id: "motion-" + index, asset_keys: [motion.id] }); }
      }
      if (!photos.length) {
        const video = aweme.video || {}, variants = video.bit_rate || [];
        if (video.play_addr || video.play_addr_h264) variants.unshift({ play_addr: video.play_addr || video.play_addr_h264, gear_name: "default" });
        const seen = new Set();
        for (const [index, variant] of variants.entries()) {
          const item = get.video(variant.play_addr, "video-" + index, link, { quality: variant.gear_name || "", bitrate: Number(variant.bit_rate) || null });
          if (item && !seen.has(item.url)) { seen.add(item.url); items.push(item); }
        }
        if (!items.some(item => item?.has_video)) get.fail("抖音未返回可播放视频地址");
      }
      const result = get.media_result("douyin", id, aweme.preview_title || aweme.desc || aweme.author?.nickname + "的作品", link, items, {
        content_type: photos.length ? "album" : "video", description: aweme.desc || "", image: get.absolute(get.first_url(aweme.video?.cover || aweme.images?.[0]), link),
        duration: Number(aweme.video?.duration || 0) / 1000, publish_time: Number(aweme.create_time || 0) * 1000 || null,
        account: get.account(aweme.author, { id: "uid", name: "nickname", avatar: "avatar_larger", base: link, profile: aweme.author?.sec_uid ? "https://www.douyin.com/user/" + aweme.author.sec_uid : "" }), videos: groups,
      });
      for (const [index, image] of (result.album?.images || []).entries()) {
        const motion = items.find(item => item?.id === "motion-" + index);
        if (motion) image.image_type = "live_photo", image.live_photo = { url: motion.url, formats: [{ asset_key: motion.id, url: motion.url, size: null, duration_ms: null }] };
      }
      return Result.Ok(result);
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export class DouyinSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const request_options = {};
      request_options.headers = {
        Referer: hot_source.home,
        ...request_options.headers,
      };
      const acquired = await ctx.cookies.get("douyin");
      if (acquired.error) return acquired;
      request_options.cookies = acquired.data;
      const fetched = await utils.request_json(
        ctx,
        "https://www.douyin.com/aweme/v1/web/hot/search/list/?device_platform=webapp&aid=6383&channel=channel_pc_web&detail_list=1",
        request_options,
      );
      if (fetched.error) return fetched;
      const data = fetched.data;
      if (!data || typeof data !== "object")
        return Result.Err("上游未返回数据对象", "UPSTREAM_INVALID_RESPONSE");
      if (data.need_force_login)
        return Result.Err(
          "上游要求登录，请更新并授权 Cookie",
          "UPSTREAM_AUTH_REQUIRED",
        );
      if (
        data.error ||
        data.errors?.length ||
        (typeof data.code === "number" && data.code < 0) ||
        (data.error_code !== undefined && data.error_code !== 0) ||
        (data.status_code !== undefined && data.status_code !== 0)
      )
        return Result.Err(
          "上游拒绝请求，请检查账户权限或验证页面",
          "UPSTREAM_INVALID_RESPONSE",
        );
      const list = utils.array_at(data, "data.word_list");
      if (list.error) return list;
      const rows = list.data;
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(row.sentence_id);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url(
          "https://www.douyin.com/hot/" + encodeURIComponent(id.data),
          hot_source.home,
        );
        if (link.error) return link;
        const pinned = false;
        const raw_rank = row.position;
        const rank = pinned
          ? null
          : raw_rank === undefined || raw_rank === null || raw_rank === ""
            ? null
            : Number(raw_rank);
        const heat_text = String(row.hot_value ?? "").trim();
        const heat_number =
          heat_text === "" ? NaN : Number(heat_text.replace(/,/g, ""));
        entries.push({
          id: hot_source.id + ":" + id.data,
          title: utils.plain_text(row.word),
          link: link.data,
          rank,
          pinned,
          heat: {
            value:
              Number.isFinite(heat_number) && heat_number >= 0
                ? heat_number
                : null,
            unit: "热度",
            text: heat_text,
          },
        });
      }
      ctx.log("榜单解析完成", {
        source: hot_source.id,
        count: entries.length,
        missing_rank: entries.filter(
          (entry) => entry.rank === null && !entry.pinned,
        ).length,
      });
      return Result.Ok({
        title: hot_source.name,
        category: hot_category,
        link: hot_source.home,
        entries,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  user() { return new rss_DouyinUserRSS().fetch(this.ctx); }
  get() { return new get_Extractor().fetch(this.ctx); }
}

export { hot_category, rss_permissions };
