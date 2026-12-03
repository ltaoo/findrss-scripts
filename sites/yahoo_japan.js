import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/yahoo_japan.js
/** HOT */

const hot_category = "新闻";

export class YahooJapanSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const fetched = await utils.request_text(ctx, "https://news.yahoo.co.jp/rss/topics/top-picks.xml");
      if (fetched.error) return fetched;
      const list = utils.feed_items(fetched.data, "https://news.yahoo.co.jp/");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Yahoo! JAPAN News 未返回内容列表", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        if (seen.has(row.id)) continue;
        seen.add(row.id);
        entries.push({ id: "yahoo_japan:" + row.id, title: utils.plain_text(row.title), link: row.link,
          rank: null, pinned: false, heat: { value: null, unit: "热度", text: "" } });
      }
      return Result.Ok({ category: hot_category, title: "Yahoo! JAPAN · 主要话题", link: "https://news.yahoo.co.jp/", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
