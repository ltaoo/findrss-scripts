import { utils } from "@findrss/util";
import { Result, RSSScript } from "@findrss/core";
import { get } from "@findrss/get";

// hot/kuaishou_hot.js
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
  "id": "kuaishou",
  "name": "快手",
  "home": "https://www.kuaishou.com"
};

// rss/kuaishou.js

const rss_permissions = {
  cookies: [
    {
      id: "account_0",
      origin: "https://www.kuaishou.com",
      path_prefix: "/",
      names: [
        "kpf",
        "clientid",
        "did",
        "kwpsecproductname",
        "userId",
        "kpn",
        "kuaishou.server.web_st",
        "kuaishou.server.web_ph",
        "kuaishou.server.webday7_st",
        "kuaishou.server.webday7_ph",
        "kwfv1",
        "kwssectoken",
        "kwscode",
      ],
      purpose: "读取用户授权的 快手用户作品 页面或接口",
    },
  ],
};

class rss_KuaishouUserRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const user_id = String(ctx.params?.user_id || "");
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(user_id)) {
        return Result.Err("user_id 无效", "INVALID_PARAMETER");
      }
      const link = "https://www.kuaishou.com/profile/" + user_id;
      let result;
      try {
        const result_1 = await rss_KuaishouUserRSS.request_text(
          ctx,
          "https://www.kuaishou.com/rest/v/profile/feed",
          {
            method: "POST",
            kuaishou_sign: true,
            body: JSON.stringify({
              user_id,
              pcursor: "",
              page: "profile",
            }),
            cookie_headers: {
              kww: "kwfv1",
            },
            headers: {
              Accept: "application/json, text/plain, */*",
              "Content-Type": "application/json",
              Origin: "https://www.kuaishou.com",
              Referer: link,
              profile_referer: "",
              "User-Agent":
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Safari/537.36",
            },
          },
        );
        if (result_1.error) throw result_1.error;
        const result_2 = parseJSON(result_1.data);
        if (result_2.error) {
          const text = result_1.data.trim();
          return Result.Err(
            "快手作品接口" + (text.startsWith("<") ? "返回 HTML 页面，未返回 JSON；请在官网检查登录或访问验证状态" : text ? "返回的内容不是有效 JSON" : "返回空响应"),
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
        result = result_2.data;
        if (!result || typeof result !== "object" || Array.isArray(result)) {
          return Result.Err("快手作品接口返回的 JSON 不是数据对象", "UPSTREAM_INVALID_RESPONSE");
        }
        if (result.result === 109 && typeof result.loginUrl === "string" && result.loginUrl.trim()) {
          return Result.Err(
            "快手作品接口要求登录（result=109）；请在 Cookie 同步源浏览器登录快手并重新同步登录 Cookie（web_st 或 webday7_st）",
            "UPSTREAM_AUTH_REQUIRED",
          );
        }
        if (result?.result === 50) {
          return Result.Err(
            "快手作品接口签名验证失败（result=50）；主页 HTTP 200 不代表作品接口可用，请检查官方签名 SDK 版本及登录验证状态",
            "UPSTREAM_ACCESS_DENIED",
          );
        }
        if (result.result !== 1) {
          const status = typeof result.result === "number" ? result.result : "缺失或非数字";
          const reason = typeof result.error_msg === "string" ? result.error_msg.trim().slice(0, 200) : "";
          const rate_limited = /操作太快|请求过于频繁/.test(reason);
          return Result.Err(
            "快手作品接口返回失败状态（result=" + status + "）" + (reason ? "：" + reason : "；上游未提供错误说明") +
              (rate_limited ? "；请降低请求频率，稍后重试" : ""),
            rate_limited ? "UPSTREAM_RATE_LIMITED" : "UPSTREAM_INVALID_RESPONSE",
          );
        }
        if (!Array.isArray(result.feeds)) {
          return Result.Err(
            "快手作品接口返回成功状态（result=1），但" + (result.feeds === undefined ? "缺少 feeds 作品列表" : "feeds 作品列表不是数组") + "；接口结构可能已变化",
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
      } catch (error) {
        return Result.Err(
          "快手作品读取失败：" +
            (error.message || "请求或响应解析失败"),
          error.code ?? "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const account =
        result.feeds.find(function (feed) {
          return feed.author?.id === user_id;
        })?.author || {};
      const name = String(account.name || user_id);
      const seen = new Set();
      const items = [];
      for (const entry of result.feeds) {
        const photo = entry.photo || {};
        const id = String(photo.id || "");
        if (
          !/^[A-Za-z0-9_-]{1,128}$/.test(id) ||
          (typeof photo.id === "number" && !Number.isSafeInteger(photo.id))
        ) {
          return Result.Err("快手作品缺少有效 ID", "UPSTREAM_INVALID_RESPONSE");
        }
        if (seen.has(id)) {
          continue;
        }
        seen.add(id);
        const description = String(photo.caption || photo.originCaption || "");
        const video = rss_KuaishouUserRSS.public_url(
          photo.photoUrl || photo.photoUrls?.[0]?.url,
        );
        const published = Number(photo.timestamp);
        items.push({
          id: "kuaishou:photo:" + id,
          title: description || "快手作品 " + id,
          link: "https://www.kuaishou.com/short-video/" + id,
          description,
          image: rss_KuaishouUserRSS.public_url(photo.coverUrl) || undefined,
          author: {
            name: String(entry.author?.name || name),
            uri: link,
          },
          ...(Number.isFinite(published) && published > 0
            ? {
                published,
              }
            : {}),
          ...(video && !String(entry.type).toUpperCase().includes("IMAGE")
            ? {
                enclosure: {
                  url: video,
                  type: "video/mp4",
                },
              }
            : {}),
        });
      }
      items.sort(function (a, b) {
        return (b.published || 0) - (a.published || 0);
      });
      return Result.Ok({
        id: "kuaishou:user:" + user_id,
        title: name + " 的快手作品",
        link,
        description: "",
        language: "zh-cn",
        author: {
          name,
          uri: link,
        },
        image:
          rss_KuaishouUserRSS.public_url(account.headerUrl) ||
          (ctx.public_origin || "") + "/findrss-logo.png",
        updated: items[0]?.published || null,
        items,
        extra: {
          view: "video",
          show_thumbnails: true,
          proxy_images: true,
          headers: {
            referer: "https://www.kuaishou.com/",
          },
          tags: ["快手"],
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static public_url(value) {
    const url = String(value || "").replace(/^\/\//, "https://");
    return /^https?:\/\//i.test(url) ? url : "";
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

// get/kuaishou.js

export class KuaishouSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const request_options = {};
      request_options.headers = {
        Referer: hot_source.home,
        ...request_options.headers
      };
      const fetched = await utils.request_text(ctx, "https://www.kuaishou.com/?isHome=1", request_options);
      if (fetched.error) return fetched;
      const parsed = utils.embedded_json(fetched.data, /window\.__APOLLO_STATE__\s*=\s*/);
      if (parsed.error) return parsed;
      const data = parsed.data;
      if (!data || typeof data !== 'object') return Result.Err('上游未返回数据对象', 'UPSTREAM_INVALID_RESPONSE');
      if (data.need_force_login) return Result.Err('上游要求登录，请更新并授权 Cookie', 'UPSTREAM_AUTH_REQUIRED');
      if (data.error || data.errors?.length || (typeof data.code === 'number' && data.code < 0) || (data.error_code !== undefined && data.error_code !== 0)) return Result.Err('上游拒绝请求，请检查账户权限或验证页面', 'UPSTREAM_INVALID_RESPONSE');
      const client = data.defaultClient;
      const key = client?.ROOT_QUERY?.['visionHotRank({"page":"home"})']?.id;
      const list = utils.array_at(client?.[key], 'items');
      if (list.error) return list;
      const rows = list.data.map(ref => ({
        ...client?.[ref.id],
        id: ref.id
      }));
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(row.id.replace(/^VisionHotRankItem:/, ""));
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url('https://www.kuaishou.com/search/video?searchKey=' + encodeURIComponent(row.name), hot_source.home);
        if (link.error) return link;
        const pinned = row.tagType === '置顶';
        const raw_rank = row.rank;
        const rank = pinned ? null : raw_rank === undefined || raw_rank === null || raw_rank === '' ? null : Number(raw_rank);
        const heat_text = String(row.hotValue ?? '').trim();
        const heat_number = heat_text === '' ? NaN : Number(heat_text.replace(/,/g, ''));
        entries.push({
          id: hot_source.id + ':' + id.data,
          title: utils.plain_text(row.name),
          link: link.data,
          rank,
          pinned,
          heat: {
            value: Number.isFinite(heat_number) && heat_number >= 0 ? heat_number : null,
            unit: "热度",
            text: heat_text
          }
        });
      }
      ctx.log('榜单解析完成', {
        source: hot_source.id,
        count: entries.length,
        missing_rank: entries.filter(entry => entry.rank === null && !entry.pinned).length
      });
      return Result.Ok({
        title: hot_source.name,
        category: hot_category,
        link: hot_source.home,
        entries
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? 'UPSTREAM_INVALID_RESPONSE');
    }
  }
  user() { return new rss_KuaishouUserRSS().fetch(this.ctx); }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(get.share_url(ctx.query.url), ["www.kuaishou.com", "kuaishou.com", "v.kuaishou.com", "www.gifshow.com", "v.gifshow.com", "v.m.chenzhongtech.com"]);
      let requested = /\/(?:short-video|photo)\/([A-Za-z0-9_-]+)\/?$/.exec(input.pathname)?.[1];
      if (!requested && !input.hostname.startsWith("v.")) get.fail("需要快手视频或分享短链接", "INVALID_PARAMETER");
      const response = await get.request(ctx, input.href, { session: true, ...(!requested ? { include_headers: true } : {}), headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36", Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7", "Accept-Language": "zh-CN,zh;q=0.9", "Sec-Fetch-Dest": "document", "Sec-Fetch-Mode": "navigate", "Sec-Fetch-Site": "none", "Sec-Fetch-User": "?1" } });
      const html = typeof response === "string" ? response : response.text, root = get.document(html);
      if (!requested && response.url) {
        const final = get.url(response.url, ["www.kuaishou.com", "kuaishou.com", "www.gifshow.com", "v.kuaishou.com", "v.gifshow.com", "v.m.chenzhongtech.com"]);
        requested = /\/(?:short-video|photo)\/([A-Za-z0-9_-]+)\/?$/.exec(final.pathname)?.[1] || final.params.photoId;
      }
      const state = get.embedded(html, /window\.__APOLLO_STATE__\s*=/, true) || get.embedded(html, /window\.__INITIAL_STATE__\s*=/, true) || get.embedded(html, /window\.INIT_STATE\s*=/, true);
      const cache = state?.defaultClient || {};
      const rows = get.walk(state, row => row.photo && (row.photo.id || row.photo.photoId));
      const shared = get.walk(state, row => row.photo?.mainMvUrls && row.photo?.photoId)[0];
      const feed = rows.find(row => !requested || String(row.photo.id || row.photo.photoId) === requested);
      const cached_photo = cache["VisionVideoDetailPhoto:" + requested];
      const photo = shared?.photo || cached_photo || (feed?.photo && !cache[feed.photo.id] ? feed.photo : cache[feed?.photo?.id]) || get.walk(state, row => (row.photoUrl || row.mainMvUrls) && (!requested || String(row.id || row.photoId) === requested))[0];
      const id = requested || String(photo?.id || photo?.photoId || /^https?:\/\/[^/]+\/(?:short-video|photo)\/([\w-]+)/.exec(get.meta(root, "og:url"))?.[1] || "");
      if (!id || requested && !shared && !html.includes(requested)) get.fail("快手页面视频身份不匹配");
      const link = "https://www.kuaishou.com/short-video/" + id, items = [];
      const target = photo?.photoUrl || photo?.mainMvUrls?.[0]?.url || utils.attribute(root, "video", "src") || get.meta(root, "og:video:url") || get.meta(root, "og:video");
      if (target) items.push(get.video(target, "video", link));
      const manifests = [photo?.manifest?.json || photo?.manifest, photo?.manifestH265?.json || photo?.manifestH265, ...Object.values(photo?.videoResource?.json || {})].filter(Boolean).map(value => typeof value === "string" ? get.parse_json(value) : value);
      for (const [index, stream] of manifests.flatMap(manifest => manifest.adaptationSet?.[0]?.representation || []).entries()) items.push(get.video(stream.url, "stream-" + index, link, { width: Number(stream.width) || null, height: Number(stream.height) || null, bitrate: Number(stream.avgBitrate) || null, quality: stream.qualityType || "" }));
      if (!items.some(item => item?.has_video)) get.fail("快手详情页没有可播放视频，可能需要登录或验证");
      const detail = Object.values(cache).find(row => row.photo?.id === "VisionVideoDetailPhoto:" + id);
      const author = cache[detail?.author?.id] || feed?.author || photo?.author || (photo?.userId ? { id: String(photo.userId), name: photo.userName, headerUrl: photo.headUrl } : null);
      return Result.Ok(get.media_result("kuaishou", id, photo?.caption || get.meta(root, "og:title") || utils.field(root, "title"), link, items, {
        image: get.absolute(photo?.coverUrl || photo?.coverUrls?.[0]?.url || utils.attribute(root, "video", "poster") || get.meta(root, "og:image"), link),
        description: photo?.caption || get.meta(root, "description"), duration: Number(photo?.duration || 0) / 1000, publish_time: Number(photo?.timestamp) || null,
        account: get.account(author, { avatar: "headerUrl", base: link, profile: author?.id ? "https://www.kuaishou.com/profile/" + author.id : "" }),
      }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category, rss_permissions };
