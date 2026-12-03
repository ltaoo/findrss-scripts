import { utils } from "@findrss/util";
import { HotRankScript, Result } from "@findrss/core";

// hot/qdmm.js
/** HOT */

const hot_category = "小说";

const hot_rank_names = {
  yuepiao: "月票榜",
  hotsales: "畅销榜",
  readindex: "阅读榜",
  newfans: "书友榜",
  rec: "推荐榜",
  update: "更新榜",
  collect: "收藏榜",
  free: "免费榜",
};

const hot_rank_paths = {
  yuepiao: "yuepiao",
  hotsales: "hotsales",
  readindex: "readindex",
  newfans: "newfans",
  rec: "recom",
  update: "vipup",
  collect: "collect",
  free: "free",
};

class hot_QdmmHotRank extends HotRankScript {
  constructor(type) {
    super();
    this.type = type;
  }

  async fetch(ctx) {
    try {
      const type = this.type;
      if (!Object.keys(hot_rank_names).includes(type)) {
        return Result.Err(
          "type 必须为女频官网榜单类型",
          "INVALID_PARAMETER",
        );
      }
      const category_id = String(ctx.query.category || "-1");
      const period = String(ctx.query.period || "");
      const periods =
        type === "rec"
          ? { week: "1", month: "2", all: "3" }
          : type === "newfans"
            ? { week: "1", month: "2" }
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
      const home = "https://www.qdmm.com";
      const segments = [];
      if (type !== "free" && category_id !== "-1")
        segments.push("chanId" + category_id);
      if (period)
        segments.push(
          type === "yuepiao"
            ? "year" + period.slice(0, 4) + "-month" + period.slice(4)
            : "dateType" + periods[period],
        );
      const link =
        home +
        (type === "free" ? "/free/" : "/rank/" + hot_rank_paths[type] + "/") +
        (segments.length ? segments.join("/") + "/" : "");
      const acquired = await ctx.cookies.get("qdmm");
      if (acquired.error) return acquired;
      const fetched = await utils.request_text(ctx, link, {
        cookies: acquired.data,
        headers: {
          Referer: home + "/",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
      });
      if (fetched.error) return fetched;
      const parsed = utils.document_nodes(fetched.data);
      if (parsed.error) return parsed;
      let list = utils.rows(parsed.data, ".book-img-text li[data-rid]");
      if (list.error) list = utils.rows(parsed.data, ".book-list li[data-rid]");
      if (list.error)
        return Result.Err(
          /probe\w*\.js|TCaptcha|访问验证|滑动验证/i.test(fetched.data)
            ? "起点女生网返回访问验证页，请同步有效的 qdmm.com Cookie 后重试"
            : "起点女生网未返回榜单内容",
          "UPSTREAM_INVALID_RESPONSE",
        );
      const entries = [],
        seen = new Set();
      for (const row of list.data) {
        const id = utils.identity(
          utils.attribute(row, "a[data-bid]", "data-bid"),
        );
        if (id.error) return id;
        if (!/^\d{1,24}$/.test(id.data))
          return Result.Err("起点书籍 ID 无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const book = utils.absolute_url(
          utils.attribute(row, "a[data-bid]", "href"),
          home,
        );
        if (book.error) return book;
        const cover = utils.absolute_url(
          utils.attribute(row, ".book-img-box img", "src"),
          home,
        );
        if (cover.error) return cover;
        const text = utils
          .field(row, ".book-right-info .total")
          .replace(/\s+/g, "");
        const heat = /^([\d,]+(?:\.\d+)?)(万|亿)?/.exec(text);
        entries.push({
          id: "qidian:book:" + id.data,
          title: utils.plain_text(
            utils.field(row, ".book-mid-info h2 a") || utils.field(row, "h2 a"),
          ),
          link: book.data,
          thumbnail:
            cover.data ||
            "https://bookcover.yuewen.com/qdbimg/349573/" + id.data + "/180",
          rank: Number(row.attrs["data-rid"]) || null,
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
                collect: "收藏",
              }[type] || "热度",
            text: heat ? text : "",
          },
        });
      }
      if (!entries.length)
        return Result.Err(
          "起点榜单为空，可能为验证页面",
          "UPSTREAM_INVALID_RESPONSE",
        );
      const filters = utils.rows(
        parsed.data,
        ".type-list a[data-filter-key=chanId]",
      );
      const category_label = filters.error
        ? ""
        : (() => {
            const item = filters.data.find(
              (node) => node.attrs["data-filter-value"] === category_id,
            );
            return item ? utils.text_of(item) : "";
          })();
      ctx.log("起点榜单解析完成", {
        type,
        gender: "female",
        category: category_id,
        period,
        count: entries.length,
      });
      return Result.Ok({
        category: hot_category,
        title:
          "起点 · 女频" +
          hot_rank_names[type] +
          (type !== "free" && category_id !== "-1"
            ? " · " + (category_label || category_id)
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

export class QdmmSite {
  constructor(ctx) { this.ctx = ctx; }
  rank(...args) { return new hot_QdmmHotRank(...args).fetch(this.ctx); }
}

export { hot_category };
