import { utils } from "@findrss/util";
import { HotRankScript, Result, RSSScript } from "@findrss/core";

// hot/qidian.js
/** HOT */

const hot_category = "小说";

const hot_rank_names = {
  yuepiao: "月票榜",
  hotsales: "畅销榜",
  readindex: "阅读榜",
  newfans: "书友榜",
  rec: "推荐榜",
  update: "更新榜",
  sign: "签约榜",
  newbook: "新书榜",
  newauthor: "新人榜",
};

class hot_QidianHotRank extends HotRankScript {
  constructor(type) {
    super();
    this.type = type;
  }

  async fetch(ctx) {
    try {
      const type = this.type;
      if (!Object.keys(hot_rank_names).includes(type)) {
        return Result.Err(
          "type 必须为男频官网榜单类型",
          "INVALID_PARAMETER",
        );
      }
      const category_id = String(ctx.query.category || "-1");
      const period = String(ctx.query.period || "");
      const periods =
        type === "rec"
          ? { week: "3", month: "2", all: "1" }
          : type === "newfans"
            ? { week: "3", month: "2" }
            : {};
      if (
        !/^(?:-1|[1-9]\d{0,5})$/.test(category_id) ||
        (period &&
          !(type === "yuepiao"
            ? /^20\d{2}(?:0[1-9]|1[0-2])$/.test(period)
            : Object.keys(periods).includes(period)))
      ) {
        return Result.Err(
          "category 必须为官网分类数字 ID；period：月票榜用 YYYYMM，推荐榜用 week/month/all，书友榜用 week/month",
          "INVALID_PARAMETER",
        );
      }
      const home = "https://m.qidian.com";
      const link =
        home +
        "/rank/" +
        type +
        "/" +
        (category_id !== "-1" || period ? "catid" + category_id + "/" : "") +
        (period ? (type === "yuepiao" ? period : periods[period]) + "/" : "");
      const page_marker =
        /<script\b[^>]*\bid=["']vite-plugin-ssr_pageContext["'][^>]*>/i;
      const headers = {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      };
      let fetched = await utils.request_text(ctx, link, {
        headers: { ...headers, Referer: home + "/" },
      });
      if (fetched.error) return fetched;
      let context = utils.embedded_json(fetched.data, page_marker);
      if (context.error) {
        // m.qidian.com 对非移动 UA 携带 Referer 时返回 SEO 跳转页（无内嵌 JSON），
        // 去掉 Referer 重试一次可拿到服务端渲染榜单。
        fetched = await utils.request_text(ctx, link, { headers });
        if (fetched.error) return fetched;
        context = utils.embedded_json(fetched.data, page_marker);
        if (context.error)
          return Result.Err(
            /location\.replace|source=m_jump|TCaptcha|probe\w*\.js|yw_risk_verify/i.test(
              fetched.data,
            )
              ? "起点返回访问验证或跳转页，请稍后重试"
              : "起点返回的榜单页缺少内嵌数据",
            "UPSTREAM_INVALID_RESPONSE",
          );
      }
      const page = context.data.pageContext?.pageProps?.pageData;
      if (page?.gender && page.gender !== "male")
        return Result.Err(
          "起点返回了其他频道榜单",
          "UPSTREAM_INVALID_RESPONSE",
        );
      const list = utils.array_at(
        context.data,
        "pageContext.pageProps.pageData.records",
      );
      if (list.error) return list;
      if (!list.data.length)
        return Result.Err(
          "起点榜单为空，可能为验证页面",
          "UPSTREAM_INVALID_RESPONSE",
        );
      const entries = [],
        seen = new Set();
      for (const row of list.data) {
        const id = utils.identity(row.bid);
        if (id.error) return id;
        if (!/^\d{1,24}$/.test(id.data))
          return Result.Err("起点书籍 ID 无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const text = String(row.rankCnt ?? "").trim();
        const heat = /^([\d,]+(?:\.\d+)?)(万|亿)?/.exec(text);
        entries.push({
          id: "qidian:book:" + id.data,
          title: utils.plain_text(row.bName),
          link: home + "/book/" + id.data + "/",
          thumbnail:
            "https://bookcover.yuewen.com/qdbimg/349573/" + id.data + "/180",
          rank:
            row.rankNum == null || row.rankNum === ""
              ? null
              : Number(row.rankNum),
          pinned: false,
          heat: {
            value: heat
              ? Number(heat[1].replace(/,/g, "")) *
                (heat[2] === "亿" ? 1e8 : heat[2] === "万" ? 1e4 : 1)
              : null,
            unit:
              {
                yuepiao: "月票",
                newfans: "书友",
                rec: "推荐",
                update: "更新字数",
              }[type] || "热度",
            text,
          },
        });
      }
      ctx.log("起点榜单解析完成", {
        type,
        gender: "male",
        category: category_id,
        period,
        count: entries.length,
      });
      return Result.Ok({
        category: hot_category,
        title:
          "起点 · " +
          hot_rank_names[type] +
          (category_id !== "-1"
            ? " · " +
              (page?.filters
                ?.find((filter) => filter.key === "catId")
                ?.items?.find((item) => String(item.value) === category_id)
                ?.text || category_id)
            : "") +
          (period
            ? " · " +
              ({ week: "周榜", month: "月榜", all: "总榜" }[period] || period)
            : ""),
        link,
        entries,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

// rss/qidian.js

const rss_permissions = {
  cookies: [
    {
      id: "account_0",
      origin: "https://m.qidian.com",
      path_prefix: "/",
      names: ["QDLogin", "QDInfo", "ywguid", "ywkey", "_csrfToken"],
      purpose: "读取用户授权的 起点中文网章节 页面或接口",
    },
  ],
};

class rss_QidianChaptersRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const result_1 = rss_QidianChaptersRSS.numeric_id(
        ctx.params.book_id,
        "book_id",
      );
      if (result_1.error) return result_1;
      const book_id = result_1.data;
      const link = "https://m.qidian.com/book/" + book_id + "/";
      const result_2 = await rss_QidianChaptersRSS.fetch_html(
        ctx,
        link + "catalog/",
        link,
      );
      if (result_2.error) {
        return result_2;
      }
      const html = result_2.data;
      const result_3 = rss_QidianChaptersRSS.page_data(html);
      if (result_3.error) {
        return result_3;
      }
      const data = result_3.data;
      if (
        String(data.bookId) !== book_id ||
        !data.bookName ||
        !Array.isArray(data.vs)
      ) {
        return Result.Err(
          "起点页面缺少小说标题或完整目录，可能为验证页面",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const author = {
        name: String(data.authorInfo?.authorName || data.bookName),
        uri: link,
      };
      const items = [];
      const seen = new Set();
      for (const volume of data.vs) {
        if (!Array.isArray(volume.cs)) {
          return Result.Err(
            "起点章节目录格式无效",
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
        for (const chapter of volume.cs) {
          const result_4 = rss_QidianChaptersRSS.numeric_id(
            chapter.id,
            "章节 ID",
            "UPSTREAM_INVALID_RESPONSE",
          );
          if (result_4.error) {
            return result_4;
          }
          const chapter_id = result_4.data;
          if (seen.has(chapter_id)) {
            continue;
          }
          if (typeof chapter.cN !== "string" || !chapter.cN.trim()) {
            return Result.Err("起点章节缺少标题", "UPSTREAM_INVALID_RESPONSE");
          }
          seen.add(chapter_id);
          const original =
            "https://m.qidian.com/chapter/" + book_id + "/" + chapter_id + "/";
          const result_5 = rss_QidianChaptersRSS.publication_time(chapter.uT);
          if (result_5.error) {
            return result_5;
          }
          const published = result_5.data;
          items.push({
            id: "qidian:chapter:" + original,
            title: chapter.cN.trim(),
            link: ctx.public_origin
              ? ctx.public_origin +
                "/qidian/chapter/" +
                book_id +
                "/" +
                chapter_id
              : original,
            author,
            description: "",
            ...(published == null
              ? {}
              : {
                  published,
                  updated: published,
                }),
          });
        }
      }
      if (Number(data.chapterTotalCnt) > items.length) {
        return Result.Err(
          "起点章节目录不完整，拒绝输出截断目录",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const result_6 = utils.document_nodes(html);
      if (result_6.error) {
        return result_6;
      }
      const root = result_6.data;
      ctx.log("起点目录解析", {
        book_id,
        title: data.bookName,
        chapters: items.length,
      });
      return Result.Ok({
        id: "qidian:book:" + book_id,
        title: data.bookName + " · 章节更新",
        link,
        description:
          rss_QidianChaptersRSS.meta(root, "description") ||
          data.bookName + "最新章节",
        language: "zh-cn",
        author,
        image: "https://bookcover.yuewen.com/qdbimg/349573/" + book_id + "/180",
        updated:
          items.reduce(function (latest, item) {
            return Math.max(latest, item.updated || 0);
          }, 0) || null,
        items: items.reverse(),
        extra: {
          view: "article",
          show_thumbnails: true,
          proxy_images: true,
          tags: ["小说", "起点中文网"],
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static async fetch_chapter(ctx) {
    try {
      const result_7 = rss_QidianChaptersRSS.numeric_id(
        ctx.params.book_id,
        "book_id",
      );
      if (result_7.error) {
        return result_7;
      }
      const book_id = result_7.data;
      const result_8 = rss_QidianChaptersRSS.numeric_id(
        ctx.params.chapter_id,
        "chapter_id",
      );
      if (result_8.error) {
        return result_8;
      }
      const chapter_id = result_8.data;
      const link =
        "https://m.qidian.com/chapter/" + book_id + "/" + chapter_id + "/";
      const result_9 = await rss_QidianChaptersRSS.fetch_html(
        ctx,
        link,
        "https://m.qidian.com/book/" + book_id + "/",
      );
      if (result_9.error) {
        return result_9;
      }
      const html = result_9.data;
      const result_10 = rss_QidianChaptersRSS.page_data(html);
      if (result_10.error) {
        return result_10;
      }
      const data = result_10.data;
      if (String(data.bookInfo?.bookId) !== book_id || !data.chapterInfo) {
        return Result.Err(
          "起点页面缺少章节信息，可能为验证页面",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const result_11 = utils.document_nodes(html);
      if (result_11.error) {
        return result_11;
      }
      const root = result_11.data;
      const body = rss_QidianChaptersRSS.nodes(root, function (node) {
        return node.tag === "main" && node.attrs.id === "c-" + chapter_id;
      })[0];
      const title = String(data.chapterInfo.chapterName || "").trim();
      const paragraphs = body
        ? rss_QidianChaptersRSS.nodes(body, function (node) {
            return node.tag === "p";
          })
            .map(rss_QidianChaptersRSS.text)
            .filter(Boolean)
        : [];
      ctx.log("起点正文解析", {
        book_id,
        chapter_id,
        title,
        paragraphs: paragraphs.length,
      });
      if (
        !paragraphs.length &&
        data.chapterInfo.vipStatus === 1 &&
        !data.chapterInfo.isBuy
      ) {
        return Result.Err(
          "起点章节需要登录并订阅，请在后台更新具有该章节阅读权限的 Cookie",
          data.isLogin === 0
            ? "UPSTREAM_AUTH_REQUIRED"
            : "UPSTREAM_ACCESS_DENIED",
        );
      }
      if (!title || !paragraphs.length) {
        return Result.Err(
          "起点页面缺少章节标题或正文，可能为验证页面",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      if (
        /[\uE000-\uF8FF\u{F0000}-\u{FFFFD}\u{100000}-\u{10FFFD}\uFFFD]/u.test(
          title + paragraphs.join(""),
        )
      ) {
        return Result.Err(
          "起点正文含未识别的字体编码或解码损坏，拒绝输出乱码",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const seconds = data.chapterInfo.updateTimestamp;
      const result_13 = await (async () => {
        if (
          Number.isSafeInteger(seconds) &&
          Number.isFinite(new Date(seconds * 1000).getTime())
        ) {
          return Result.Ok(seconds * 1000);
        }
        const result_12 = rss_QidianChaptersRSS.publication_time(
          data.chapterInfo.updateTime,
        );
        if (result_12.error) {
          return result_12;
        }
        return Result.Ok(result_12.data);
      })();
      if (result_13.error) {
        return result_13;
      }
      const published = result_13.data;
      return Result.Ok({
        title,
        paragraphs,
        published,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static async proxy_content(ctx) {
    try {
      const result_14 = await rss_QidianChaptersRSS.fetch_chapter(ctx);
      if (result_14.error) {
        return result_14;
      }
      const chapter = result_14.data;
      const title = utils.escape_html(chapter.title);
      const published = chapter.published;
      return Result.Ok({
        content_type: "text/html; charset=utf-8",
        body:
          '<!doctype html><html lang="zh-CN" data-n="chapter-page"><head data-n="chapter-head">' +
          '<meta charset="utf-8" data-n="chapter-charset"><meta name="viewport" content="width=device-width, initial-scale=1" data-n="chapter-viewport">' +
          '<title data-n="chapter-page-title">' +
          title +
          '</title></head><body data-n="chapter-body"><article data-n="chapter-article">' +
          '<h1 data-n="chapter-title">' +
          title +
          "</h1>" +
          (published == null
            ? ""
            : '<time data-n="chapter-published" datetime="' +
              new Date(published).toISOString() +
              '">' +
              new Date(published + 8 * 3600000)
                .toISOString()
                .slice(0, 19)
                .replace("T", " ") +
              "</time>") +
          chapter.paragraphs
            .map(function (paragraph) {
              return (
                '<p data-n="chapter-paragraph">' +
                utils.escape_html(paragraph) +
                "</p>"
              );
            })
            .join("\n") +
          "</article></body></html>",
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static numeric_id(value, name, code = "INVALID_PARAMETER") {
    try {
      if (
        (typeof value === "number" && !Number.isSafeInteger(value)) ||
        !/^\d{1,24}$/.test(String(value ?? ""))
      ) {
        return Result.Err(name + " 无效", code);
      }
      return Result.Ok(String(value));
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static async fetch_html(ctx, url, referer) {
    try {
      ctx.log("起点页面请求", url);
      const result_15 = await rss_QidianChaptersRSS.request_text(ctx, url, {
        headers: {
          Referer: referer,
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "zh-CN,zh;q=0.9",
          "User-Agent":
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
        },
      });
      if (result_15.error) {
        return result_15;
      }
      return Result.Ok(result_15.data);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static page_data(html) {
    try {
      const source =
        /<script\b[^>]*\bid\s*=\s*["']vite-plugin-ssr_pageContext["'][^>]*>([\s\S]*?)<\/script\s*>/i.exec(
          html,
        );
      try {
        const result_16 = parseJSON(source?.[1] || "");
        if (result_16.error) {
          throw result_16.error;
        }
        const data = result_16.data.pageContext?.pageProps?.pageData;
        if (data && typeof data === "object" && !Array.isArray(data)) {
          return Result.Ok(data);
        }
      } catch {}
      return Result.Err(
        "起点页面缺少有效数据，可能为验证页面，请在后台更新 qidian.com Cookie",
        "UPSTREAM_INVALID_RESPONSE",
      );
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static nodes(root, matches) {
    const result = [];
    for (const child of root.children) {
      if (matches(child)) {
        result.push(child);
      }
      result.push(...rss_QidianChaptersRSS.nodes(child, matches));
    }
    return result;
  }
  static raw_text(node) {
    return node
      ? node.text + node.children.map(rss_QidianChaptersRSS.raw_text).join("")
      : "";
  }
  static text(node) {
    return rss_QidianChaptersRSS.raw_text(node).replace(/\s+/g, " ").trim();
  }
  static meta(root, name) {
    return (
      rss_QidianChaptersRSS.nodes(root, function (node) {
        return (
          node.tag === "meta" &&
          (node.attrs.property === name || node.attrs.name === name)
        );
      })[0]?.attrs.content || ""
    );
  }
  static publication_time(value) {
    if (!/^\d{4}[-/]\d{2}[-/]\d{2}/.test(String(value || "")))
      return Result.Ok(undefined);
    return utils.timestamp(value);
  }
  static async request_text(ctx, url, options = {}) {
    const permission = rss_permissions.cookies.find((entry) =>
      String(url).startsWith(entry.origin + "/"),
    );
    if (permission) {
      const acquired = await ctx.cookies.get(permission.id);
      if (acquired.error) {
        return acquired;
      }
      return utils.request_text(ctx, url, {
        ...options,
        cookies: acquired.data,
      });
    }
    return utils.request_text(ctx, url, options);
  }
}

export class QidianSite {
  constructor(ctx) { this.ctx = ctx; }
  rank(...args) { return new hot_QidianHotRank(...args).fetch(this.ctx); }
  chapters() { return new rss_QidianChaptersRSS().fetch(this.ctx); }
  proxy_content() { return ((ctx) => rss_QidianChaptersRSS.proxy_content(ctx))(this.ctx); }
}

export { hot_category, rss_permissions };
