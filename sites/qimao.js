import { utils } from "@findrss/util";
import { Result, RSSScript } from "@findrss/core";

// hot/qimao.js
/** HOT */

const hot_category = "小说";

// rss/qimao.js

class rss_QimaoChaptersRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const book_id = ctx.params.book_id;
      if (typeof book_id !== "string" || !/^\d{1,24}$/.test(book_id)) {
        return Result.Err("book_id 必须为小说数字 ID", "INVALID_PARAMETER");
      }
      const link = "https://www.qimao.com/shuku/" + book_id + "/";
      const acquired = await ctx.cookies.get("qimao");
      if (acquired.error) return acquired;
      const detail = await rss_QimaoChaptersRSS.request_text(ctx, link, acquired.data, "https://www.qimao.com/");
      if (detail.error) return detail;
      const parsed = utils.document_nodes(detail.data);
      if (parsed.error) return parsed;
      const root = parsed.data;
      const title = utils.attribute(root, 'meta[property="og:novel:book_name"]', "content")
        || utils.field(root, ".book-information .wrap-txt .title .txt")
        || utils.field(root, "h1");
      if (!title.trim()) return Result.Err("七猫页面缺少小说标题", "UPSTREAM_INVALID_RESPONSE");
      const author_name = utils.attribute(root, 'meta[property="og:novel:author"]', "content")
        || utils.field(root, ".book-information .wrap-txt .sub-title .txt em a")
        || utils.field(root, ".book-information .wrap-txt .sub-title .txt em");
      const author = { name: author_name || title, uri: link };
      const image = utils.absolute_url(utils.attribute(root, 'meta[property="og:image"]', "content")
        || utils.attribute(root, ".book-information .wrap-pic img", "src"), link);
      if (image.error) return image;
      const fetched = await rss_QimaoChaptersRSS.request_text(ctx,
        "https://www.qimao.com/qimaoapi/api/book/chapter-list?book_id=" + book_id, acquired.data, link);
      if (fetched.error) return fetched;
      const data = parseJSON(fetched.data);
      if (data.error) return Result.Err("七猫章节接口未返回有效 JSON", "UPSTREAM_INVALID_RESPONSE");
      const chapters = utils.array_at(data.data, "data.chapters");
      if (chapters.error) return chapters;
      const items = [], seen = new Set();
      for (const chapter of chapters.data.slice().reverse()) {
        const id = utils.identity(chapter?.id);
        if (id.error) return id;
        if (!/^\d{1,24}$/.test(id.data) || typeof chapter.title !== "string" || !chapter.title.trim()) {
          return Result.Err("七猫章节缺少有效 ID 或标题", "UPSTREAM_INVALID_RESPONSE");
        }
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const updated = utils.timestamp(chapter.update_time);
        if (updated.error) return updated;
        items.push({
          id: "qimao:chapter:" + book_id + ":" + id.data,
          title: chapter.title.trim(),
          link: "https://www.qimao.com/shuku/" + book_id + "-" + id.data + "/",
          author,
          description: /^\d+$/.test(String(chapter.words ?? "")) ? chapter.words + " 字" : "",
          ...(updated.data == null ? {} : { published: updated.data, updated: updated.data }),
        });
      }
      ctx.log("七猫目录解析完成", { book_id, count: items.length });
      return Result.Ok({
        id: "qimao:book:" + book_id,
        title: title.trim() + " · 章节更新",
        link,
        description: utils.attribute(root, 'meta[name="description"]', "content") || title + "最新章节",
        language: "zh-cn",
        author,
        ...(image.data ? { image: image.data } : {}),
        items,
        extra: { view: "article", tags: ["小说", "七猫小说"] },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }

  static async request_text(ctx, url, cookies, referer) {
    const options = { headers: { Referer: referer }, transport: "tcp" };
    let fetched = await utils.request_text(ctx, url, { ...options, cookies });
    if (fetched.code === "SCRIPT_COOKIE_PERMISSION_REQUIRED") {
      // 同步数据里没有授权名称时不能携带 Cookie；七猫公开页面通常匿名也能读取。
      ctx.log("七猫未获得可用 Cookie，改为匿名请求", { url });
      fetched = await utils.request_text(ctx, url, options);
    }
    if (fetched.error) return fetched;
    if (/aliyun_waf_|AliyunCaptcha|<title>\s*(?:滑动验证页面|访问验证|Verification)\s*<\/title>/i.test(fetched.data)) {
      return Result.Err("七猫返回访问验证页，请手动完成官网验证，在后台同步有效的 qimao.com 验证 Cookie 并确认脚本 Cookie 授权；若仍失败，可能是上游限制了服务端 IP", "UPSTREAM_INVALID_RESPONSE");
    }
    return fetched;
  }
}

export class QimaoSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const gender = ctx.params.gender || "boy";
      const type = ctx.params.type || "hot";
      const period = ctx.params.period || "date";
      if (!["boy", "girl"].includes(gender) || !["hot", "new", "over", "collect", "update"].includes(type)
        || !["date", "month"].includes(period) || ["collect", "update"].includes(type) && period !== "date") {
        return Result.Err("gender 仅支持 boy、girl；type 支持 hot、new、over、collect、update；前三类支持 date/month，收藏和更新榜使用 date", "INVALID_PARAMETER");
      }
      const link = "https://www.qimao.com/paihang/" + gender + "/" + type + "/" + period + "/";
      const acquired = await ctx.cookies.get("qimao");
      if (acquired.error) return acquired;
      const options = { headers: { Referer: "https://www.qimao.com/" }, transport: "tcp" };
      let fetched = await utils.request_text(ctx, link, { ...options, cookies: acquired.data });
      if (fetched.code === "SCRIPT_COOKIE_PERMISSION_REQUIRED") {
        // 同步数据里没有授权名称时不能携带 Cookie；七猫公开页面通常匿名也能读取。
        ctx.log("七猫未获得可用 Cookie，改为匿名请求", { url: link });
        fetched = await utils.request_text(ctx, link, options);
      }
      if (fetched.error) return fetched;
      if (/aliyun_waf_|AliyunCaptcha|<title>\s*(?:滑动验证页面|访问验证|Verification)\s*<\/title>/i.test(fetched.data)) {
        return Result.Err("七猫返回访问验证页，请手动完成官网验证，在后台同步有效的 qimao.com 验证 Cookie 并确认脚本 Cookie 授权；若仍失败，可能是上游限制了服务端 IP", "UPSTREAM_INVALID_RESPONSE");
      }
      const parsed = utils.document_nodes(fetched.data);
      if (parsed.error) return parsed;
      const list = utils.rows(parsed.data, ".rank-list .rank-list-item");
      if (list.error) return list;
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const book = utils.absolute_url(utils.attribute(row, "a.s-book-title", "href"), link);
        if (book.error) return book;
        const id = /^https:\/\/www\.qimao\.com\/shuku\/(\d+)\/?$/.exec(book.data)?.[1];
        if (!id) return Result.Err("七猫书籍链接无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id)) continue;
        seen.add(id);
        const thumbnail = utils.absolute_url(utils.attribute(row, ".pic img", "data-src") || utils.attribute(row, ".pic img", "src"), link);
        if (thumbnail.error) return thumbnail;
        const rank = utils.field(row, ".rank-number");
        const text = utils.field(row, ".rank-num") + utils.field(row, ".rank-unit");
        const heat = /^([\d,]+(?:\.\d+)?)(万|亿)?$/.exec(text);
        entries.push({
          id: "qimao:book:" + id,
          title: utils.field(row, "a.s-book-title"),
          link: book.data,
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}),
          rank: rank === "" ? null : Number(rank),
          pinned: false,
          heat: {
            value: heat ? Number(heat[1].replace(/,/g, "")) * (heat[2] === "亿" ? 1e8 : heat[2] === "万" ? 1e4 : 1) : null,
            unit: type === "collect" ? "收藏" : type === "update" ? "更新字数" : "热度",
            text,
          },
        });
      }
      const title = "七猫小说 · " + (gender === "boy" ? "男频" : "女频") + ({ hot: "大热榜", new: "新书榜", over: "完结榜", collect: "收藏榜", update: "更新榜" })[type] + (period === "month" ? " · 月榜" : "");
      ctx.log("七猫榜单解析完成", { gender, type, period, count: entries.length });
      return Result.Ok({ category: hot_category, title, link, entries });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  chapters() { return new rss_QimaoChaptersRSS().fetch(this.ctx); }
}

export { hot_category };
