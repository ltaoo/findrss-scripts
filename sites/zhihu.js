import { utils } from "@findrss/util";
import { Result, RSSScript } from "@findrss/core";
import { get } from "@findrss/get";

// hot/zhihu_hot.js
/** HOT */
const hot_category = "社区";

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
  "id": "zhihu",
  "name": "知乎",
  "home": "https://www.zhihu.com"
};

// rss/zhihu.js

const rss_permissions = {
  cookies: [
    {
      id: "account_0",
      origin: "https://www.zhihu.com",
      path_prefix: "/",
      names: ["z_c0", "d_c0", "__zse_ck", "_xsrf"],
      purpose: "读取用户授权的 知乎用户作品 页面或接口",
    },
    {
      id: "account_1",
      origin: "https://zhuanlan.zhihu.com",
      path_prefix: "/",
      names: ["z_c0", "d_c0", "__zse_ck", "_xsrf"],
      purpose: "读取用户授权的知乎专栏",
    },
    {
      id: "account_2",
      origin: "https://api.zhihu.com",
      path_prefix: "/pins/",
      names: ["z_c0", "d_c0", "__zse_ck", "_xsrf"],
      purpose: "读取用户授权的知乎想法",
    },
  ],
};

class rss_ZhihuRSS extends RSSScript {
  constructor(kind) {
    super();
    this.kind = kind;
  }
  async fetch(ctx) {
    try {
      const kind = this.kind;
      const parameter =
        kind === "column"
          ? "column_id"
          : kind === "collection"
            ? "collection_id"
            : "user";
      const id = String(ctx.params?.[parameter] || "");
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
        return Result.Err(parameter + " 无效", "INVALID_PARAMETER");
      }
      if (kind === "collection" && !/^\d+$/.test(id)) {
        return Result.Err("collection_id 必须为数字", "INVALID_PARAMETER");
      }
      const homepage =
        kind === "column"
          ? (id.startsWith("c_")
              ? "https://www.zhihu.com/column/"
              : "https://zhuanlan.zhihu.com/") + id
          : "https://www.zhihu.com/" +
            (kind === "collection" ? "collection/" : "people/") +
            id;
      const link = ["column", "collection", "activities"].includes(kind)
        ? homepage
        : homepage + "/" + kind;
      const limit =
        kind === "activities" ? String(ctx.query?.limit ?? "20") : "20";
      if (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 50) {
        return Result.Err("limit 必须为 1–50 的整数", "INVALID_PARAMETER");
      }
      const query = {
        limit: String(Number(limit)),
        offset: "0",
      };
      let channel;
      if (kind === "collection") {
        const fetched = await rss_ZhihuRSS.request_text(ctx, homepage, {
          headers: rss_ZhihuRSS.request_headers(homepage, false),
        });
        if (fetched.error) return fetched;
        const parsed = utils.document_nodes(fetched.data);
        if (parsed.error) return parsed;
        const header = utils.first(parsed.data, ".CollectionDetailPageHeader");
        const title = utils.field(header, ".CollectionDetailPageHeader-title");
        const name = utils.attribute(header, 'meta[itemprop="name"]', "content") || utils.field(header, ".AuthorInfo-name");
        const uri = utils.absolute_url(utils.attribute(header, ".AuthorInfo-name a", "href") || utils.attribute(header, ".AuthorInfo-avatarWrapper a", "href"), homepage);
        if (!title || !name || uri.error || !/^https:\/\/www\.zhihu\.com\/people\/[A-Za-z0-9_-]{1,128}\/?$/.test(uri.data) || /\/undefined\/?$/.test(uri.data)) {
          return Result.Err("知乎收藏夹页面缺少标题或创建者资料，请检查登录或验证状态", "UPSTREAM_INVALID_RESPONSE");
        }
        channel = {
          title,
          description: utils.field(header, ".CollectionDetailPageHeader-description"),
          author: { name, uri: uri.data },
          image: rss_ZhihuRSS.public_url(utils.attribute(header, 'meta[itemprop="image"]', "content") || utils.attribute(header, ".AuthorInfo-avatarWrapper img", "src")),
        };
      }
      if (kind === "column") {
        const fetched = await rss_ZhihuRSS.request_text(ctx, "https://zhuanlan.zhihu.com/api/columns/" + id, {
          headers: rss_ZhihuRSS.request_headers(homepage, false),
        });
        if (fetched.error) return fetched;
        const parsed = parseJSON(fetched.data);
        if (parsed.error) return parsed;
        const column = parsed.data;
        if (!column || typeof column.title !== "string" || !column.title.trim() || !column.author?.name) {
          return Result.Err("知乎专栏接口缺少标题或作者资料", "UPSTREAM_INVALID_RESPONSE");
        }
        const uri = utils.absolute_url(column.author.url_token ? "/people/" + column.author.url_token : column.author.url, "https://www.zhihu.com");
        if (uri.error || !/^https:\/\/www\.zhihu\.com\/people\/[A-Za-z0-9_-]{1,128}\/?$/.test(uri.data)) {
          return Result.Err("知乎专栏作者主页地址无效", "UPSTREAM_INVALID_RESPONSE");
        }
        channel = {
          title: utils.plain_text(column.title),
          description: utils.plain_text(column.description || column.intro),
          author: { name: String(column.author.name), uri: uri.data },
          image: rss_ZhihuRSS.public_url(column.image_url || column.author.avatar_url),
        };
      }
      if (kind === "answers") {
        query.sort_by = "created";
        query.include =
          "data[*].excerpt,comment_count,created_time,updated_time;data[*].question.title";
      }
      if (kind === "posts") {
        query.sort_by = "created";
        query.include =
          "data[*].excerpt,comment_count,voteup_count,created,updated";
      }
      if (kind === "zvideos") {
        query.similar_aggregation = "true";
      }
      if (kind === "activities") {
        query.desktop = "true";
        query.ws_qiangzhisafe = "0";
      }
      const endpoint =
        kind === "activities"
          ? "https://www.zhihu.com/api/v3/moments/" + id + "/activities"
          : kind === "column"
            ? "https://zhuanlan.zhihu.com/api/columns/" + id + "/items"
            : kind === "collection"
              ? "https://www.zhihu.com/api/v4/collections/" + id + "/items"
              : kind === "pins"
                ? "https://api.zhihu.com/pins/" + id + "/moments"
                : "https://www.zhihu.com/api/v4/members/" +
                  id +
                  "/" +
                  ({ posts: "articles", asks: "questions" }[kind] || kind);
      let result;
      try {
        const result_1 = await rss_ZhihuRSS.request_text(
          ctx,
          endpoint +
            "?" +
            Object.entries(query)
              .map(function ([key, value]) {
                return key + "=" + encodeURIComponent(value);
              })
              .join("&"),
          {
            headers: rss_ZhihuRSS.request_headers(link, kind === "activities"),
          },
        );
        if (result_1.error) throw result_1.error;
        const result_2 = parseJSON(result_1.data);
        if (result_2.error) throw result_2.error;
        result = result_2.data;
        if (result?.need_force_login) {
          throw Object.assign(
            new Error("知乎要求登录，请同步有效的 zhihu.com Cookie"),
            {
              name: "FeedError",
              code: "UPSTREAM_AUTH_REQUIRED",
            },
          );
        }
        if (result?.error || !Array.isArray(result?.data)) {
          throw Object.assign(
            new Error(
              "知乎接口拒绝请求或没有返回作品列表，请检查账号权限与上游验证",
            ),
            {
              name: "FeedError",
              code: "UPSTREAM_INVALID_RESPONSE",
            },
          );
        }
      } catch (error) {
        return Result.Err(
          "知乎作品读取失败：" +
            (error.message || "请求或响应解析失败") +
            "；请同步有效的 zhihu.com Cookie 并检查上游风控",
          error.code ?? "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const account = result.data.find(function (item) {
        return (
          item?.actor ||
          item?.author ||
          item?.target?.author ||
          item?.content?.author
        );
      });
      let author =
        account?.actor ||
        account?.author ||
        account?.target?.author ||
        account?.content?.author ||
        {};
      if (!author.name && !channel) {
        const fetched = await rss_ZhihuRSS.request_text(ctx, homepage, { headers: rss_ZhihuRSS.request_headers(homepage, false) });
        if (fetched.error) return fetched;
        const parsed = utils.document_nodes(fetched.data);
        if (parsed.error) return parsed;
        const name = utils.field(parsed.data, ".ProfileHeader-name");
        if (!name) return Result.Err("知乎用户主页缺少用户名称，请检查登录或验证状态", "UPSTREAM_INVALID_RESPONSE");
        author = { name, headline: utils.field(parsed.data, ".ProfileHeader-headline"),
          avatar_url: utils.attribute(parsed.data, ".ProfileHeader-avatar img", "src") || utils.attribute(parsed.data, ".ProfileHeader-avatar", "src") };
      }
      const name = String(author.name || id);
      const seen = new Set();
      const items = [];
      for (const entry of result.data) {
        if (kind === "activities" && !entry?.target) continue;
        const converted = rss_ZhihuRSS.item(entry, kind, name, homepage);
        if (converted.error) return converted;
        const item = converted.data;
        if (seen.has(item.id)) {
          continue;
        }
        seen.add(item.id);
        items.push(item);
        if (kind === "activities" && items.length >= Number(limit)) break;
      }
      items.sort(function (a, b) {
        return (b.published || 0) - (a.published || 0);
      });
      return Result.Ok({
        id: ["column", "collection"].includes(kind)
          ? "zhihu:" + kind + ":" + id
          : "zhihu:user:" + id + ":" + kind,
        title: channel ? channel.title : ["column", "collection"].includes(kind)
          ? "知乎" + (kind === "column" ? "专栏 " : "收藏夹 ") + id
          : name +
            " 的知乎" +
            {
              activities: "动态",
              answers: "回答",
              posts: "文章",
              zvideos: "视频",
              asks: "提问",
              pins: "想法",
            }[kind],
        link,
        description: channel ? channel.description : String(
          author.headline ||
            (kind === "activities"
              ? author.description || "知乎用户 " + id + " 的动态"
              : ""),
        ),
        language: "zh-cn",
        author: channel ? channel.author : {
          name,
          uri: homepage,
        },
        image:
          (channel ? channel.image : rss_ZhihuRSS.public_url(author.avatar_url)) ||
          (ctx.public_origin || "") + "/findrss-logo.png",
        updated: items[0]?.updated || items[0]?.published || null,
        items,
        extra: {
          view:
            kind === "zvideos"
              ? "video"
              : kind === "activities"
                ? "timeline"
                : "article",
          show_thumbnails: true,
          proxy_images: true,
          headers: {
            referer: "https://www.zhihu.com/",
          },
          tags: ["知乎"],
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static item(row, kind, name, homepage) {
    const entry =
      kind === "activities"
        ? row.target
        : kind === "collection"
          ? row?.content
          : kind === "pins"
            ? row?.target || row
            : row;
    const type =
      entry?.type ||
      {
        answers: "answer",
        posts: "article",
        zvideos: "zvideo",
        asks: "question",
        pins: "pin",
      }[kind];
    const identity = ["column", "roundtable", "people", "member"].includes(type)
      ? /^[A-Za-z0-9_-]{1,128}$/.test(String(entry?.id || ""))
        ? Result.Ok(String(entry.id))
        : Result.Err("知乎条目 ID 无效", "UPSTREAM_INVALID_RESPONSE")
      : rss_ZhihuRSS.numeric_id(entry?.id);
    if (identity.error) return identity;
    const id = identity.data;
    let link;
    let title =
      entry.title ||
      entry.question?.title ||
      entry.name ||
      entry.subject ||
      entry.excerpt_title;
    let content =
      typeof entry.content === "string"
        ? entry.content
        : entry.detail ||
          entry.description ||
          entry.introduction ||
          entry.intro ||
          "";
    let image = rss_ZhihuRSS.public_url(entry.image_url || entry.thumbnail);
    if (type === "answer") {
      const question = rss_ZhihuRSS.numeric_id(entry.question?.id);
      if (question.error) return question;
      link =
        "https://www.zhihu.com/question/" + question.data + "/answer/" + id;
    } else if (type === "article") {
      link = "https://zhuanlan.zhihu.com/p/" + id;
    } else if (
      [
        "question",
        "pin",
        "zvideo",
        "collection",
        "topic",
        "roundtable",
      ].includes(type)
    ) {
      link = "https://www.zhihu.com/" + type + "/" + id;
    } else if (type === "column") {
      link = "https://zhuanlan.zhihu.com/" + id;
    } else if (type === "live") {
      link = "https://www.zhihu.com/lives/" + id;
    } else if (["people", "member"].includes(type)) {
      link =
        "https://www.zhihu.com/people/" +
        encodeURIComponent(entry.url_token || id);
    } else {
      link = rss_ZhihuRSS.public_url(entry.url);
      if (!link)
        return Result.Err(
          "知乎条目类型或原文链接无效",
          "UPSTREAM_INVALID_RESPONSE",
        );
    }
    if (type === "pin" && Array.isArray(entry.content)) {
      content = entry.content
        .map((part) => {
          if (part.type === "text")
            return (
              "<p>" +
              utils
                .escape_html(part.own_text || part.text || "")
                .replace(/\n/g, "<br>") +
              "</p>"
            );
          const url = rss_ZhihuRSS.public_url(part.url);
          if (!url) return "";
          if (part.type === "image") {
            if (!image) image = url;
            return '<p><img src="' + utils.escape_html(url) + '"></p>';
          }
          return (
            '<p><a href="' +
            utils.escape_html(url) +
            '">' +
            utils.escape_html(part.title || url) +
            "</a></p>"
          );
        })
        .join("");
    }
    title = String(
      (kind === "activities" ? utils.plain_text(title) : title) ||
        utils.plain_text(entry.excerpt || content).slice(0, 100) ||
        "知乎作品 " + id,
    );
    const published = Number(
      kind === "activities"
        ? row.created_time || row.created_at
        : entry.created_time ||
            entry.created ||
            entry.published_at ||
            entry.created_at,
    );
    const updated = Number(
      entry.updated_time || entry.updated || entry.updated_at,
    );
    return Result.Ok({
      id:
        kind === "activities"
          ? "zhihu:activity:" +
            (row.id || [row.verb, type, id, published || ""].join(":"))
          : "zhihu:" + type + ":" + id,
      title:
        kind === "activities"
          ? String(row.actor?.name || name) +
            String(row.action_text || row.verb || "发布动态") +
            "：" +
            title
          : title,
      link,
      description: String(
        entry.excerpt || entry.description || utils.plain_text(content),
      ),
      content: content || undefined,
      author: {
        name: String(entry.author?.name || row.actor?.name || name),
        uri: rss_ZhihuRSS.public_url(entry.author?.url) || homepage,
      },
      image: image || undefined,
      ...(Number.isFinite(published) && published > 0 ? { published } : {}),
      ...(Number.isFinite(updated) && updated > 0 ? { updated } : {}),
    });
  }
  static request_headers(link, activities) {
    const headers = {
      Accept: "application/json, text/plain, */*",
      "Accept-Language": activities
        ? "zh-CN,zh;q=0.9,en;q=0.8"
        : "zh-CN,zh;q=0.9",
      Referer: link,
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36",
    };
    if (activities) {
      Object.assign(headers, {
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
        "sec-ch-ua":
          '"Chromium";v="154", "Google Chrome";v="154", "Not A(Brand";v="99"',
        "sec-ch-ua-mobile": "?0",
        "sec-ch-ua-platform": '"macOS"',
        "sec-fetch-dest": "empty",
        "sec-fetch-mode": "cors",
        "sec-fetch-site": "same-origin",
      });
    }
    return headers;
  }
  static public_url(value) {
    const url = String(value || "").replace(/^\/\//, "https://");
    return /^https?:\/\//i.test(url) ? url : "";
  }
  static numeric_id(value) {
    try {
      if (typeof value === "number" && !Number.isSafeInteger(value)) {
        return Result.Err(
          "知乎作品 ID 必须以字符串返回",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const id = String(value || "");
      if (!/^\d+$/.test(id)) {
        return Result.Err("知乎作品 ID 无效", "UPSTREAM_INVALID_RESPONSE");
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

// get/zhihu.js

export class ZhihuSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const request_options = {};
      request_options.headers = {
        Referer: hot_source.home,
        ...request_options.headers
      };
      const fetched = await utils.request_json(ctx, "https://www.zhihu.com/api/v3/feed/topstory/hot-list-web?limit=20&desktop=true", request_options);
      if (fetched.error) return fetched;
      const data = fetched.data;
      if (!data || typeof data !== 'object') return Result.Err('上游未返回数据对象', 'UPSTREAM_INVALID_RESPONSE');
      if (data.need_force_login) return Result.Err('上游要求登录，请更新并授权 Cookie', 'UPSTREAM_AUTH_REQUIRED');
      if (data.error || data.errors?.length || (typeof data.code === 'number' && data.code < 0) || (data.error_code !== undefined && data.error_code !== 0)) return Result.Err('上游拒绝请求，请检查账户权限或验证页面', 'UPSTREAM_INVALID_RESPONSE');
      const list = utils.array_at(data, "data");
      if (list.error) return list;
      const rows = list.data;
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(row.target?.link?.url);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url(row.target?.link?.url, hot_source.home);
        if (link.error) return link;
        const pinned = false;
        const raw_rank = row.rank;
        const rank = pinned ? null : raw_rank === undefined || raw_rank === null || raw_rank === '' ? null : Number(raw_rank);
        const heat_text = String(row.target?.metrics_area?.text ?? '').trim();
        const heat_number = heat_text === '' ? NaN : Number(heat_text.replace(/,/g, ''));
        entries.push({
          id: hot_source.id + ':' + id.data,
          title: utils.plain_text(row.target?.title_area?.text),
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
  feed(...args) { return new rss_ZhihuRSS(...args).fetch(this.ctx); }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url, ["www.zhihu.com", "zhihu.com", "zhuanlan.zhihu.com"]);
      const answer = /^\/(?:question\/(\d+)\/)?answer\/(\d+)\/?$/.exec(input.pathname), article = /^\/p\/(\d+)\/?$/.exec(input.pathname), question = /^\/question\/(\d+)\/?$/.exec(input.pathname), zvideo = /^\/zvideo\/(\d+)\/?$/.exec(input.pathname);
      if (!answer && !article && !question && !zvideo) get.fail("需要知乎回答、问题、专栏文章或视频链接", "INVALID_PARAMETER");
      const response = await get.request(ctx, input.href, { ...(answer ? { include_headers: true } : {}), session: true, headers: {
        "User-Agent": "ZhihuHybrid com.zhihu.android/Futureve/10.57.0 Mozilla/5.0", Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9", "Cache-Control": "no-cache", "Sec-Fetch-Dest": "document", "Sec-Fetch-Mode": "navigate", "Sec-Fetch-Site": "none",
      } });
      const html = typeof response === "string" ? response : response.text;
      const initial = get.embedded(html, /<script\b[^>]*id=["']js-initialData["'][^>]*>/i, true) || get.embedded(html, /window\.__INITIAL_STATE__\s*=/, true);
      const entities = initial?.initialState?.entities || initial?.entities || {};
      const kind = answer ? "answer" : article ? "article" : question ? "question" : "zvideo", id = answer?.[2] || article?.[1] || question?.[1] || zvideo?.[1];
      const record = entities[{ answer: "answers", article: "articles", question: "questions", zvideo: "zvideos" }[kind]]?.[id] || (article ? entities.posts?.[id] || initial?.initialState?.post?.[id] : null);
      if (!record || String(record.id) !== id) get.fail("知乎页面未包含指定内容，可能需要登录或完成验证");
      if (record.is_truncated === true || record.isFullContent === false || record.is_full_content === false || article && (record.contentNeedTruncated === true || record.content_need_truncated === true)) get.fail("知乎正文被截断，拒绝当作完整内容");
      if (typeof record.author === "string") record.author = entities.users?.[record.author];
      const title = record.title || record.question?.title || entities.questions?.[answer?.[1]]?.title;
      let body = record.content || record.detail || "";
      if (kind === "question" && !body) body = '<p data-n="question-text">' + utils.escape_html(title || "") + "</p>";
      const video_ids = new Set();
      const parsed_body = get.document(body);
      for (const node of utils.descendants(parsed_body)) {
        const video_id = node.attrs["data-lens-id"] || node.attrs["data-video-id"] || /lens\.zhihu\.com\/(?:api\/v4\/videos\/)?(\d+)/.exec(node.attrs.href || "")?.[1];
        if (/^\d+$/.test(video_id || "")) video_ids.add(video_id);
      }
      if (kind === "zvideo") video_ids.add(String(record.video?.id || record.videoId || record.id));
      if (!body && kind === "zvideo") body = '<p data-n="zvideo-title">' + utils.escape_html(title || "知乎视频") + "</p>";
      const result = get.article("zhihu", kind + ":" + id, title || "知乎视频", input.href, body, { description: record.excerpt || "", image: get.absolute(record.titleImage || record.imageUrl || record.image?.url, input.href),
        publish_time: get.unwrap(utils.timestamp(record.createdTime || record.created || record.publishedTime)) || null,
        account: get.account(record.author, { id: "id", name: "name", avatar: "avatarUrl", base: input.href, profile: record.author?.urlToken ? "https://www.zhihu.com/people/" + record.author.urlToken : "" }),
        metadata: { content_type: kind, question_id: answer?.[1] || null },
      });
      for (const video_id of video_ids) {
        const payload = await get.json(ctx, "https://lens.zhihu.com/api/v4/videos/" + video_id, { headers: get.headers(input.href) });
        if (payload.id != null && String(payload.id) !== video_id) get.fail("知乎视频身份不匹配");
        const keys = [], formats = payload.playlist || payload.playlist_v2 || {};
        for (const [quality, format] of Object.entries(formats)) {
          const item = get.video(format.play_url || format.playUrl, "video-" + video_id + "-" + quality, input.href, { width: Number(format.width) || null, height: Number(format.height) || null, quality });
          if (item) { result.items.push(item); keys.push(item.id); }
        }
        if (!keys.length) get.fail("知乎视频缺少可播放地址");
        result.videos.push({ id: "video-" + video_id, asset_keys: keys, duration: Number(payload.duration) || null });
        result.article.html += '<video data-n="zhihu-video" controls src="' + utils.escape_html(result.items.find(item => item.id === keys[0]).url) + '"></video>';
      }
      return Result.Ok(result);
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category, rss_permissions };
