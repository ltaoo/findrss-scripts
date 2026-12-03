import { utils } from "@findrss/util";
import { Result, RSSScript, GetScript } from "@findrss/core";

// hot/bilibili.js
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
const hot_hot_search_source = {
  "id": "bilibili-hot-search",
  "name": "哔哩哔哩 · 热搜",
  "home": "https://www.bilibili.com"
};

const hot_hot_video_source = {
  "id": "bilibili-hot-video",
  "name": "哔哩哔哩 · 热门视频",
  "home": "https://www.bilibili.com"
};

const hot_ranking_source = {
  "id": "bilibili-ranking",
  "name": "哔哩哔哩 · 排行榜",
  "home": "https://www.bilibili.com"
};

// rss/bilibili.js

const rss_permutation = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49,
  33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13, 37, 48, 7, 16, 24, 55, 40, 61,
  26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36,
  20, 34, 44, 52,
];

const rss_permissions = {
  cookies: [
    {
      id: "account_0",
      origin: "https://api.bilibili.com",
      path_prefix: "/",
      names: [
        "SESSDATA",
        "bili_jct",
        "DedeUserID",
        "DedeUserID__ckMd5",
        "buvid3",
        "buvid4",
        "buvid_fp",
        "b_nut",
        "_uuid",
        "sid",
        "rpdid",
        "b_lsid",
        "theme-tip-show",
        "theme-avatar-tip-show",
        "home_feed_column",
        "browser_resolution",
        "CURRENT_QUALITY",
        "CURRENT_FNVAL",
      ],
      purpose: "读取用户授权的 哔哩哔哩用户动态和视频 页面或接口",
    },
    {
      id: "account_1",
      origin: "https://space.bilibili.com",
      path_prefix: "/",
      names: ["SESSDATA", "bili_jct", "DedeUserID"],
      purpose: "读取用户授权的 哔哩哔哩用户动态和视频 页面或接口",
    },
  ],
};

class rss_BilibiliRSS extends RSSScript {
  static request_text(ctx, url, options = {}) {
    const permission = rss_permissions.cookies.find(entry => String(url).startsWith(entry.origin + "/"));
    return new BilibiliSite(ctx).request_text(url, { ...options, transport: "tcp" }, { permission: permission?.id || "", required: true });
  }
}

class rss_BilibiliUserDynamicRSS extends rss_BilibiliRSS {
  async fetch(ctx) {
    try {
      const uid = String(ctx.params?.userid || "");
      const offset = String(ctx.query?.offset || "");
      if (!/^\d{1,20}$/.test(uid)) {
        return Result.Err("userid 必须为数字", "INVALID_PARAMETER");
      }
      if (offset && !/^\d{1,30}$/.test(offset)) {
        return Result.Err("offset 必须为数字游标", "INVALID_PARAMETER");
      }
      const homepage = "https://space.bilibili.com/" + uid;
      const link = homepage + "/dynamic";
      let result;
      try {
        const result_1 = await rss_BilibiliUserDynamicRSS.request_text(
          ctx,
          "https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/space?host_mid=" +
            uid +
            "&timezone_offset=-480&features=itemOpusStyle" +
            (offset ? "&offset=" + offset : ""),
          {
            headers: {
              Accept: "application/json, text/plain, */*",
              Referer: link,
              "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
              "User-Agent":
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36",
            },
          },
        );
        if (result_1.error) throw result_1.error;
        const text = result_1.data;
        try {
          const result_2 = parseJSON(text);
          if (result_2.error) throw result_2.error;
          result = result_2.data;
        } catch {
          throw Object.assign(new Error("接口返回非 JSON 内容，可能为验证页"), {
            name: "FeedError",
            code: "UPSTREAM_INVALID_RESPONSE",
          });
        }
        if (result?.code !== 0) {
          throw Object.assign(
            new Error(
              "接口拒绝请求（" +
                result?.code +
                "）：" +
                "请检查登录状态、账号权限或上游验证",
            ),
            {
              name: "FeedError",
              code: "UPSTREAM_INVALID_RESPONSE",
            },
          );
        }
        if (!Array.isArray(result.data?.items)) {
          throw Object.assign(new Error("接口缺少 data.items 动态数组"), {
            name: "FeedError",
            code: "UPSTREAM_INVALID_RESPONSE",
          });
        }
      } catch (error) {
        return Result.Err(
          "B 站动态读取失败：" +
            (error.message || "请求或响应解析失败") +
            "；请同步有效的 .bilibili.com Cookie，或完成上游验证后重试。",
          error.code ?? "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const seen = new Set();
      const items = [];
      for (const card of result.data.items) {
        if (!card || typeof card !== "object") {
          continue;
        }
        const result_3 = rss_BilibiliUserDynamicRSS.dynamic_item(card, uid);
        if (result_3.error) return result_3;
        const item = result_3.data;
        if (!seen.has(item.id)) {
          seen.add(item.id);
          items.push(item);
        }
      }
      items.sort(function (a, b) {
        return (Number(b.published) || 0) - (Number(a.published) || 0);
      });
      const author = result.data.items.find(function (card) {
        return String(card?.modules?.module_author?.mid || "") === uid;
      })?.modules.module_author;
      ctx.log("B 站动态分页", {
        has_more: result.data.has_more,
        offset: result.data.offset,
      });
      return Result.Ok({
        id: "bilibili:dynamic:channel:" + uid,
        title: (author?.name || uid) + " 的 B 站动态",
        link,
        description: "UP 主 " + uid + " 的最新动态",
        language: "zh-cn",
        author: {
          name: String(author?.name || uid),
          uri: homepage,
        },
        image:
          rss_BilibiliUserDynamicRSS.public_url(author?.face) ||
          (ctx.public_origin || "") + "/findrss-logo.png",
        updated: items[0]?.published || null,
        items,
        extra: {
          view: "timeline",
          show_thumbnails: true,
          proxy_images: true,
          headers: {
            referer: "https://www.bilibili.com/",
          },
          tags: ["哔哩哔哩"],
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
  static dynamic_body(card) {
    const dynamic = card?.modules?.module_dynamic || {};
    const major = dynamic.major || {};
    const opus = major.opus;
    const archive = major.archive;
    const article = major.article;
    const common = major.common;
    const title = String(
      opus?.title || archive?.title || article?.title || common?.title || "",
    );
    const text = String(
      dynamic.desc?.text ||
        opus?.summary?.text ||
        archive?.desc ||
        article?.desc ||
        common?.desc ||
        "",
    );
    const pictures = major.draw?.items || opus?.pics || [];
    const images = [
      ...new Set(
        (Array.isArray(pictures) ? pictures : [])
          .map(function (pic) {
            return rss_BilibiliUserDynamicRSS.public_url(pic?.src || pic?.url);
          })
          .filter(Boolean),
      ),
    ];
    const covers = article?.covers;
    const image =
      images[0] ||
      rss_BilibiliUserDynamicRSS.public_url(
        archive?.cover ||
          (Array.isArray(covers) ? covers[0] : "") ||
          common?.cover,
      );
    return {
      title,
      text,
      images,
      image,
      link: rss_BilibiliUserDynamicRSS.public_url(
        archive?.jump_url ||
          article?.jump_url ||
          common?.jump_url ||
          opus?.jump_url,
      ),
    };
  }
  static dynamic_item(card, uid) {
    try {
      const id = String(card.id_str || "");
      if (!/^\d+$/.test(id)) {
        return Result.Err(
          "B 站动态缺少有效的 id_str",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const author = card.modules?.module_author || {};
      const published = utils.timestamp(author.pub_ts);
      if (published.error) {
        return Result.Err(
          "B 站动态 " + id + " 的发布时间无效：" + published.error.message,
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const body = rss_BilibiliUserDynamicRSS.dynamic_body(card);
      const original = card.orig
        ? rss_BilibiliUserDynamicRSS.dynamic_body(card.orig)
        : null;
      const quoted = original
        ? "转发 @" +
          (card.orig.modules?.module_author?.name || "原作者") +
          "：" +
          (original.text || original.title || "原动态不可访问")
        : "";
      const description = [body.text || body.title, quoted]
        .filter(Boolean)
        .join("\n\n");
      const images = [
        ...new Set([...body.images, ...(original?.images || [])]),
      ];
      const original_link =
        original?.link ||
        (card.orig?.id_str ? "https://t.bilibili.com/" + card.orig.id_str : "");
      let content =
        "<p>" +
        utils.escape_html(body.text || body.title).replace(/\n/g, "<br>") +
        "</p>";
      if (quoted) {
        content +=
          "<blockquote>" +
          utils.escape_html(quoted).replace(/\n/g, "<br>") +
          "</blockquote>";
      }
      const target = body.link || original_link;
      if (target) {
        content +=
          '<p><a href="' + utils.escape_html(target) + '">查看原文</a></p>';
      }
      return Result.Ok({
        id: "bilibili:dynamic:" + id,
        link: "https://t.bilibili.com/" + id,
        title:
          Array.from(body.title || description)
            .slice(0, 100)
            .join("") || "B 站动态 " + id,
        description,
        content,
        published: published.data,
        author: {
          name: String(author.name || uid),
          uri: "https://space.bilibili.com/" + (author.mid || uid),
        },
        image: body.image || original?.image || undefined,
        images,
        categories: card.type ? [String(card.type)] : [],
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

class rss_BilibiliUserVideoRSS extends rss_BilibiliRSS {
  static md5_ascii(value) {
    const bytes = [];
    for (let i = 0; i < value.length; i++) {
      bytes.push(value.charCodeAt(i));
    }
    const length = bytes.length;
    bytes.push(128);
    while (bytes.length % 64 !== 56) {
      bytes.push(0);
    }
    for (let i = 0; i < 8; i++) {
      bytes.push(Math.floor((length * 8) / Math.pow(256, i)) & 255);
    }
    let state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
    const shifts = [
      [7, 12, 17, 22],
      [5, 9, 14, 20],
      [4, 11, 16, 23],
      [6, 10, 15, 21],
    ];
    for (let offset = 0; offset < bytes.length; offset += 64) {
      const words = [];
      for (let i = 0; i < 16; i++) {
        const p = offset + i * 4;
        words.push(
          bytes[p] |
            (bytes[p + 1] << 8) |
            (bytes[p + 2] << 16) |
            (bytes[p + 3] << 24),
        );
      }
      let [a, b, c, d] = state;
      for (let i = 0; i < 64; i++) {
        let f;
        let g;
        if (i < 16) {
          f = (b & c) | (~b & d);
          g = i;
        } else {
          if (i < 32) {
            f = (d & b) | (~d & c);
            g = (5 * i + 1) % 16;
          } else {
            if (i < 48) {
              f = b ^ c ^ d;
              g = (3 * i + 5) % 16;
            } else {
              f = c ^ (b | ~d);
              g = (7 * i) % 16;
            }
          }
        }
        const sum =
          (a +
            f +
            Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) +
            words[g]) |
          0;
        const shift = shifts[Math.floor(i / 16)][i % 4];
        const next = (b + ((sum << shift) | (sum >>> (32 - shift)))) | 0;
        a = d;
        d = c;
        c = b;
        b = next;
      }
      state = state.map(function (v, i) {
        return (v + [a, b, c, d][i]) | 0;
      });
    }
    return state
      .map(function (v) {
        return [0, 8, 16, 24]
          .map(function (s) {
            return ((v >>> s) & 255).toString(16).padStart(2, "0");
          })
          .join("");
      })
      .join("");
  }
  static headers(referer) {
    return {
      Accept: "text/html,application/xhtml+xml",
      "Accept-Language": "zh-CN,zh;q=0.9",
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36",
      Referer: referer,
    };
  }
  static integer(value, fallback, max, name) {
    try {
      if (value === undefined || value === "") {
        return Result.Ok(fallback);
      }
      if (
        !/^\d+$/.test(String(value)) ||
        Number(value) < 1 ||
        Number(value) > max
      ) {
        return Result.Err(
          name + " 必须为 1–" + max + " 的整数",
          "INVALID_PARAMETER",
        );
      }
      return Result.Ok(Number(value));
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static image_url(value) {
    const url = String(value || "")
      .replace(/^\/\//, "https://")
      .replace(/^http:\/\//, "https://");
    return /^https:\/\//.test(url) ? url : "";
  }
  static avatar_url(value) {
    return rss_BilibiliUserVideoRSS.image_url(
      String(value || "").replace(/@[^/?#]*$/, ""),
    );
  }
  async fetch(ctx) {
    try {
      const uid = String(ctx.params?.userid || "");
      if (!/^\d{1,20}$/.test(uid)) {
        return Result.Err("userid 必须为数字", "INVALID_PARAMETER");
      }
      const result_1 = rss_BilibiliUserVideoRSS.integer(
        ctx.query?.pn,
        1,
        10000,
        "pn",
      );
      if (result_1.error) return result_1;
      const pn = result_1.data;
      const result_2 = rss_BilibiliUserVideoRSS.integer(
        ctx.query?.ps,
        30,
        50,
        "ps",
      );
      if (result_2.error) return result_2;
      const ps = result_2.data;
      const link = "https://space.bilibili.com/" + uid + "/upload/video";
      const space = "https://space.bilibili.com/" + uid;
      async function request(url) {
        const started_at = Date.now();
        const options = {
          transport: "tcp",
          timeout_ms: 10000,
          headers: rss_BilibiliUserVideoRSS.headers(link),
        };
        try {
          const result_3 = await rss_BilibiliUserVideoRSS.request_text(
            ctx,
            url,
            options,
          );
          if (result_3.error) throw result_3.error;
          const text = result_3.data;
          const result_4 = parseJSON(text);
          if (result_4.error) throw result_4.error;
          const result = result_4.data;
          if (!result || typeof result !== "object") {
            throw new Error("返回值不是 JSON 对象");
          }
          return Result.Ok(result);
        } catch (error) {
          if (ctx.route?.debug_request && ctx.log) {
            ctx.log("B 站 API 请求失败", {
              url,
              elapsed_ms: Date.now() - started_at,
            });
            ctx.log("B 站 API 请求参数", options);
          }
          return Result.Err(
            "B 站请求失败（" +
              url.split("?")[0] +
              "）：" +
              error.message +
              (error?.code === "UPSTREAM_TIMEOUT"
                ? "（请求超时预算 " + options.timeout_ms / 1000 + " 秒）"
                : ""),
            error?.code ?? "UPSTREAM_INVALID_RESPONSE",
          );
        }
      }
      const result_5 = await request(
        "https://api.bilibili.com/x/web-interface/nav",
      );
      if (result_5.error) return result_5;
      const nav = result_5.data;
      const images = nav.data?.wbi_img;

      function key(url) {
        return (
          String(url || "").match(
            /\/([a-fA-F0-9]{32})\.[^/?]+(?:\?.*)?$/,
          )?.[1] || ""
        );
      }
      const original = key(images?.img_url) + key(images?.sub_url);
      if (original.length !== 64) {
        return Result.Err(
          new Error(
            "B 站未返回 WBI 签名密钥；请检查 Cookie 管理中的 .bilibili.com 登录 Cookie 与上游风控。",
          ),
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const mixin = rss_permutation
        .map(function (i) {
          return original[i];
        })
        .join("")
        .slice(0, 32);
      const params = {
        mid: uid,
        pn,
        ps,
        order: "pubdate",
        tid: 0,
        special_type: "",
        index: 0,
        keyword: "",
        order_avoided: true,
        platform: "web",
        web_location: "333.1387",
        "x-bili-locale-json":
          '{"c_locale":{"language":"zh","script":"Hans"},"always_translate":false}',
        "x-bili-device-req-json":
          '{"platform":"web","device":"pc","spmid":"333.1387","mobi_app":"web_cn"}',
        // shortcut: 沿用成功 HAR 的设备指纹，上游校验变化时更新采样。
        dm_img_list: "[]",
        dm_img_str: "V2ViR0wgMS4wIChPcGVuR0wgRVMgMi4wIENocm9taXVtKQ",
        dm_cover_img_str:
          "QU5HTEUgKEFwcGxlLCBBTkdMRSBNZXRhbCBSZW5kZXJlcjogQXBwbGUgTTEgUHJvLCBVbnNwZWNpZmllZCBWZXJzaW9uKUdvb2dsZSBJbmMuIChBcHBsZS",
        dm_img_inter: '{"ds":[],"wh":[4921,5252,61],"of":[216,432,216]}',
        wts: Math.floor(Date.now() / 1000),
      };
      const query = Object.keys(params)
        .sort()
        .map(function (k) {
          return (
            encodeURIComponent(k) +
            "=" +
            encodeURIComponent(String(params[k]).replace(/[!'()*]/g, ""))
          );
        })
        .join("&");
      const result_6 = await request(
        "https://api.bilibili.com/x/space/wbi/arc/search?" +
          query +
          "&w_rid=" +
          rss_BilibiliUserVideoRSS.md5_ascii(query + mixin),
      );
      if (result_6.error) return result_6;
      const result = result_6.data;
      if (result.code !== 0) {
        return Result.Err(
          new Error(
            "B 站视频接口拒绝请求（" +
              result.code +
              "）：" +
              (result.message || "未知错误") +
              "；请更新 .bilibili.com 登录 Cookie 或稍后重试。",
          ),
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const videos = result.data?.list?.vlist;
      if (!Array.isArray(videos)) {
        return Result.Err(
          new Error("B 站视频接口缺少 list.vlist，无法读取投稿列表"),
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const list_author = String(videos[0]?.author || uid);
      const items = [];
      let snapshot = 0;
      let face = rss_BilibiliUserVideoRSS.avatar_url(videos[0]?.face);
      for (const video of videos) {
        const bvid = String(video.bvid || "");
        const aid = String(video.aid || "");
        const is_bvid = /^BV[A-Za-z0-9]+$/.test(bvid);
        if (!is_bvid && !/^\d+$/.test(aid)) {
          return Result.Err(
            new Error("B 站视频缺少有效的 bvid/aid"),
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
        const id = is_bvid ? bvid : "av" + aid;
        const result_7 = utils.timestamp(video.created);
        if (result_7.error) return result_7;
        const published = result_7.data;
        const description = String(video.description || "");
        const cover = rss_BilibiliUserVideoRSS.image_url(video.pic);
        const item = {
          id: "bilibili:" + id,
          type: "video",
          title: String(video.title || id),
          link: "https://www.bilibili.com/video/" + id,
          author: {
            name: String(video.author || list_author),
            uri: space,
          },
          published,
          updated: published,
          // description/content 直接传原始文本，XML 转义由服务端完成。
          description,
          content: description
            ? "<p>" + description.replace(/\r?\n/g, "<br>") + "</p>"
            : undefined,
          image: cover || undefined,
        };
        if (published && published > snapshot) {
          snapshot = published;
        }
        items.push(item);
      }
      if (!face) {
        try {
          const result_8 = await request(
            "https://api.bilibili.com/x/web-interface/card?mid=" + uid,
          );
          if (result_8.error) throw result_8.error;
          const card = result_8.data;
          face = rss_BilibiliUserVideoRSS.avatar_url(card.data?.card?.face);
        } catch (error) {
          if (ctx.log) {
            ctx.log("UP 主头像获取失败", uid, error.message);
          }
        }
      }
      const feed = {
        id: "bilibili:channel:" + uid,
        title: list_author + " 的 B 站视频",
        link,
        description: "UP 主 " + uid + " 的最新投稿视频",
        language: "zh-CN",
        author: {
          name: list_author,
          uri: space,
        },
        updated: snapshot || undefined,
        items,
      };
      if (face) {
        feed.image = {
          url: face,
          title: list_author,
          link: space,
        };
      }
      return Result.Ok(feed);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

// get/bilibili.js

const get_user_agent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36";

class get_BilibiliGet extends GetScript {
  async fetch(ctx) {
    try {
      const input = String(ctx.query.url || "");
      const match = /^https:\/\/(?:(?:www|m)\.)?bilibili\.com\/video\/(BV[0-9A-Za-z]{10}|av[1-9]\d{0,19})\/?(?:\?([^#]*))?(?:#.*)?$/.exec(input);
      const short = /^https:\/\/b23\.tv\/[A-Za-z0-9]+(?:\?([^#]*))?(?:#.*)?$/.exec(input);
      if (!match && !short) return Result.Err("需要有效的 B 站 BV/av 视频或 b23.tv 链接 url", "INVALID_PARAMETER");
      const requested_page = /(?:^|&)p=([^&]*)/.exec(match?.[2] || short?.[1] || "")?.[1];
      if (requested_page !== undefined && (!/^[1-9]\d{0,3}$/.test(requested_page)))
        return Result.Err("分 P 参数 p 必须为 1–9999 的整数", "INVALID_PARAMETER");
      const page_url = match ? "https://www.bilibili.com/video/" + match[1] + "/" + (requested_page ? "?p=" + requested_page : "") : input;
      const headers = { "User-Agent": get_user_agent, Referer: "https://www.bilibili.com/" };
      const fetched = await get_BilibiliGet.request_text(ctx, page_url, { headers }, match ? "account_0" : "");
      if (fetched.error) return fetched;
      let state = {};
      if (/\b__INITIAL_STATE__\s*=/.test(fetched.data)) {
        const parsed = utils.embedded_json(fetched.data, /\b__INITIAL_STATE__\s*=/);
        if (parsed.error) return parsed;
        state = parsed.data;
      }
      let video = state.videoData;
      if (!video?.bvid || !Array.isArray(video.pages)) {
        if (!match) return Result.Err("B 站短链未返回视频信息，请使用完整 BV/av 链接", "UPSTREAM_INVALID_RESPONSE");
        const parameter = match[1].startsWith("BV") ? "bvid=" + match[1] : "aid=" + match[1].slice(2);
        const result = await get_BilibiliGet.request_json(ctx, "https://api.bilibili.com/x/web-interface/view?" + parameter, { headers });
        if (result.error) return result;
        video = result.data;
      }
      if (!/^BV[0-9A-Za-z]{10}$/.test(video?.bvid || "") || !video.title || !Array.isArray(video.pages))
        return Result.Err("B 站缺少视频标题、BV 号或分 P 列表", "UPSTREAM_INVALID_RESPONSE");
      if (match && (match[1].startsWith("BV") ? video.bvid !== match[1] : String(video.aid) !== match[1].slice(2)))
        return Result.Err("B 站页面视频 ID 不匹配", "UPSTREAM_INVALID_RESPONSE");
      const page_number = Number(requested_page || (short ? state.p : 1) || 1);
      const part = video.pages.find(page => page.page === page_number);
      if (!part) return Result.Err("B 站视频不存在第 " + page_number + " P", "INVALID_PARAMETER");
      if (!/^[1-9]\d*$/.test(String(part.cid)) || typeof part.cid === "number" && !Number.isSafeInteger(part.cid))
        return Result.Err("B 站分 P 缺少有效 CID", "UPSTREAM_INVALID_RESPONSE");
      const link = "https://www.bilibili.com/video/" + video.bvid + "/" + (page_number > 1 ? "?p=" + page_number : "");
      const media_headers = { "User-Agent": get_user_agent, Referer: link };
      const played = await get_BilibiliGet.request_json(ctx,
        "https://api.bilibili.com/x/player/playurl?otype=json&fnver=0&fnval=4048&qn=80&bvid=" + video.bvid + "&cid=" + part.cid,
        { headers: media_headers });
      if (played.error) return played;
      const items = get_BilibiliGet.media_items(played.data, media_headers);
      if (!items.some(item => item.has_video)) return Result.Err("B 站未返回可用视频地址，请检查登录、地区或付费限制", "UPSTREAM_INVALID_RESPONSE");
      const owner = video.owner || state.upData;
      return Result.Ok({ platform_id: "bilibili", id: video.bvid + "-" + part.cid, title: video.title + (video.pages.length > 1 ? " · " + part.part : ""),
        link, description: video.desc || "", image: String(part.first_frame || video.pic || "").replace(/^\/\//, "https://"),
        publish_time: video.pubdate ? Number(video.pubdate) * 1000 : null, view_count: video.stat?.view === undefined ? null : Number(video.stat.view),
        account: owner?.mid ? { external_id: String(owner.mid), nickname: owner.name || "", avatar_url: String(owner.face || "").replace(/^\/\//, "https://"),
          profile_url: "https://space.bilibili.com/" + encodeURIComponent(owner.mid) } : null,
        duration: Number(part.duration || 0), metadata: { page: page_number, cid: String(part.cid), bvid: video.bvid }, items });
    } catch (error) {
      return Result.Err(error, "UPSTREAM_INVALID_RESPONSE");
    }
  }

  static request_text(ctx, url, options, permission = "account_1") {
    return new BilibiliSite(ctx).request_text(url, options, { permission });
  }

  static async request_json(ctx, url, options) {
    const result = await get_BilibiliGet.request_text(ctx, url, options);
    if (result.error) return result;
    const parsed = parseJSON(result.data);
    if (parsed.error) return parsed;
    if (parsed.data?.code !== 0) return Result.Err("B 站接口拒绝请求（" + parsed.data?.code + "）：" + (parsed.data?.message || "未知错误"), "UPSTREAM_INVALID_RESPONSE");
    return Result.Ok(parsed.data.data);
  }

  static media_items(data, headers) {
    const items = [];
    for (const kind of ["video", "audio"]) {
      for (const stream of data?.dash?.[kind] || []) {
        const candidates = [stream.baseUrl || stream.base_url, ...(stream.backupUrl || stream.backup_url || [])].filter(Boolean);
        // MCDN 是面向播放器的 P2P 节点；下载使用接口同时提供的普通 CDN 镜像。
        const urls = candidates.filter(url => !/^https?:\/\/[^/]*\.mcdn\.bilivideo\.cn(?::\d+)?\//i.test(url));
        const url = urls[0];
        if (!url || stream.drm_type) continue;
        items.push({ id: kind + "-" + stream.id + "-" + (stream.codecid || stream.codecs || ""), url,
          type: stream.mimeType || stream.mime_type || kind + "/mp4", codecs: stream.codecs || "",
          quality: data.support_formats?.find(format => format.quality === stream.id)?.new_description || String(stream.id),
          width: stream.width || 0, height: stream.height || 0, bitrate: stream.bandwidth || 0,
          fps: String(stream.frameRate || stream.frame_rate || "0").split("/").reduce((value, part, index) => index ? value / Number(part) : Number(part), 0),
          backup_urls: urls.slice(1),
          has_video: kind === "video", has_audio: kind === "audio", headers });
      }
    }
    if (!items.some(item => item.has_video)) {
      for (const [index, segment] of (data?.durl || []).entries()) {
        if (!segment.url) continue;
        items.push({ id: "segment-" + (index + 1), url: segment.url,
          type: /flv/i.test(data.format || "") ? "video/x-flv" : "video/mp4",
          quality: String(data.quality || ""), length: String(segment.size || ""), segment: index + 1,
          segments: data.durl.length, has_video: true, has_audio: true, headers });
      }
    }
    return items;
  }
}

export class BilibiliSite {
  constructor(ctx) { this.ctx = ctx; }
  async request_text(url, options = {}, { permission = "", required = false } = {}) {
    const acquired = permission ? await this.ctx.cookies.get(permission) : null;
    if (required && acquired?.error) return acquired;
    const cookies = acquired && !acquired.error ? acquired.data : undefined;
    const result = await utils.request_text(this.ctx, url, { ...options, ...(cookies ? { cookies } : {}) });
    if (!required && cookies && result.error?.code === "SCRIPT_COOKIE_PERMISSION_REQUIRED") return utils.request_text(this.ctx, url, options);
    return result;
  }
  async request_json(url, options = {}) {
    const result = await this.request_text(url, options);
    return result.error ? result : utils.parseJSON(result.data);
  }

  async hot_search() {
    const ctx = this.ctx;
    try {
      const request_options = {};
      request_options.headers = {
        Referer: hot_hot_search_source.home,
        ...request_options.headers
      };
      const fetched = await new BilibiliSite(ctx).request_json( "https://s.search.bilibili.com/main/hotword?limit=30", request_options);
      if (fetched.error) return fetched;
      const data = fetched.data;
      if (!data || typeof data !== 'object') return Result.Err('上游未返回数据对象', 'UPSTREAM_INVALID_RESPONSE');
      if (data.need_force_login) return Result.Err('上游要求登录，请更新并授权 Cookie', 'UPSTREAM_AUTH_REQUIRED');
      if (data.error || data.errors?.length || (typeof data.code === 'number' && data.code < 0) || (data.error_code !== undefined && data.error_code !== 0) || (data.code !== undefined && data.code !== 0)) return Result.Err('上游拒绝请求，请检查账户权限或验证页面', 'UPSTREAM_INVALID_RESPONSE');
      const list = utils.array_at(data, "list");
      if (list.error) return list;
      const rows = list.data;
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(row.keyword);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url('https://search.bilibili.com/all?keyword=' + encodeURIComponent(id.data), hot_hot_search_source.home);
        if (link.error) return link;
        const pinned = false;
        const raw_rank = row.position;
        const rank = pinned ? null : raw_rank === undefined || raw_rank === null || raw_rank === '' ? null : Number(raw_rank);
        const heat_text = String('' ?? '').trim();
        const heat_number = heat_text === '' ? NaN : Number(heat_text.replace(/,/g, ''));
        entries.push({
          id: hot_hot_search_source.id + ':' + id.data,
          title: utils.plain_text(row.show_name || row.keyword),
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
        source: hot_hot_search_source.id,
        count: entries.length,
        missing_rank: entries.filter(entry => entry.rank === null && !entry.pinned).length
      });
      return Result.Ok({
        title: hot_hot_search_source.name,
        category: hot_category,
        link: hot_hot_search_source.home,
        entries
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? 'UPSTREAM_INVALID_RESPONSE');
    }
  }
  async hot_video() {
    const ctx = this.ctx;
    try {
      const request_options = {};
      request_options.headers = {
        Referer: hot_hot_video_source.home,
        ...request_options.headers
      };
      const fetched = await new BilibiliSite(ctx).request_json( "https://api.bilibili.com/x/web-interface/popular", request_options);
      if (fetched.error) return fetched;
      const data = fetched.data;
      if (!data || typeof data !== 'object') return Result.Err('上游未返回数据对象', 'UPSTREAM_INVALID_RESPONSE');
      if (data.need_force_login) return Result.Err('上游要求登录，请更新并授权 Cookie', 'UPSTREAM_AUTH_REQUIRED');
      if (data.error || data.errors?.length || (typeof data.code === 'number' && data.code < 0) || (data.error_code !== undefined && data.error_code !== 0) || (data.code !== 0)) return Result.Err('上游拒绝请求，请检查账户权限或验证页面', 'UPSTREAM_INVALID_RESPONSE');
      const list = utils.array_at(data, "data.list");
      if (list.error) return list;
      const rows = list.data;
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(row.bvid);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url('https://www.bilibili.com/video/' + encodeURIComponent(id.data), hot_hot_video_source.home);
        if (link.error) return link;
        const pinned = false;
        const raw_rank = row.rank;
        const rank = pinned ? null : raw_rank === undefined || raw_rank === null || raw_rank === '' ? null : Number(raw_rank);
        const heat_text = String(row.stat?.view ?? '').trim();
        const heat_number = heat_text === '' ? NaN : Number(heat_text.replace(/,/g, ''));
        entries.push({
          id: hot_hot_video_source.id + ':' + id.data,
          title: utils.plain_text(row.title),
          link: link.data,
          rank,
          pinned,
          heat: {
            value: Number.isFinite(heat_number) && heat_number >= 0 ? heat_number : null,
            unit: "播放量",
            text: heat_text
          }
        });
      }
      ctx.log('榜单解析完成', {
        source: hot_hot_video_source.id,
        count: entries.length,
        missing_rank: entries.filter(entry => entry.rank === null && !entry.pinned).length
      });
      return Result.Ok({
        title: hot_hot_video_source.name,
        category: hot_category,
        link: hot_hot_video_source.home,
        entries
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? 'UPSTREAM_INVALID_RESPONSE');
    }
  }
  async ranking() {
    const ctx = this.ctx;
    try {
      const request_options = {};
      request_options.headers = {
        Referer: hot_ranking_source.home,
        ...request_options.headers
      };
      const fetched = await new BilibiliSite(ctx).request_json( "https://api.bilibili.com/x/web-interface/ranking/v2", request_options);
      if (fetched.error) return fetched;
      const data = fetched.data;
      if (!data || typeof data !== 'object') return Result.Err('上游未返回数据对象', 'UPSTREAM_INVALID_RESPONSE');
      if (data.need_force_login) return Result.Err('上游要求登录，请更新并授权 Cookie', 'UPSTREAM_AUTH_REQUIRED');
      if (data.error || data.errors?.length || (typeof data.code === 'number' && data.code < 0) || (data.error_code !== undefined && data.error_code !== 0) || (data.code !== 0)) return Result.Err('上游拒绝请求，请检查账户权限或验证页面', 'UPSTREAM_INVALID_RESPONSE');
      const list = utils.array_at(data, "data.list");
      if (list.error) return list;
      const rows = list.data;
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(row.bvid);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url('https://www.bilibili.com/video/' + encodeURIComponent(id.data), hot_ranking_source.home);
        if (link.error) return link;
        const pinned = false;
        const raw_rank = row.rank;
        const rank = pinned ? null : raw_rank === undefined || raw_rank === null || raw_rank === '' ? null : Number(raw_rank);
        const heat_text = String(row.pts ?? '').trim();
        const heat_number = heat_text === '' ? NaN : Number(heat_text.replace(/,/g, ''));
        entries.push({
          id: hot_ranking_source.id + ':' + id.data,
          title: utils.plain_text(row.title),
          link: link.data,
          rank,
          pinned,
          heat: {
            value: Number.isFinite(heat_number) && heat_number >= 0 ? heat_number : null,
            unit: "综合得分",
            text: heat_text
          }
        });
      }
      ctx.log('榜单解析完成', {
        source: hot_ranking_source.id,
        count: entries.length,
        missing_rank: entries.filter(entry => entry.rank === null && !entry.pinned).length
      });
      return Result.Ok({
        title: hot_ranking_source.name,
        category: hot_category,
        link: hot_ranking_source.home,
        entries
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? 'UPSTREAM_INVALID_RESPONSE');
    }
  }
  user_dynamic() { return new rss_BilibiliUserDynamicRSS().fetch(this.ctx); }
  user_video() { return new rss_BilibiliUserVideoRSS().fetch(this.ctx); }
  get() { return new get_BilibiliGet().fetch(this.ctx); }
}

export { hot_category, rss_permissions };
