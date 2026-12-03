import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/slashdot.js
/** HOT */

const hot_category = "科技";

export class SlashdotSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const fetched = await utils.request_text(ctx, "https://rss.slashdot.org/Slashdot/slashdotMain");
      if (fetched.error) return fetched;
      const list = utils.feed_items(fetched.data, "https://slashdot.org/");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Slashdot 未返回内容列表", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        if (seen.has(row.id)) continue;
        seen.add(row.id);
        entries.push({ id: "slashdot:" + row.id, title: utils.plain_text(row.title), link: row.link,
          rank: null, pinned: false, heat: { value: null, unit: "热度", text: "" } });
      }
      return Result.Ok({ category: hot_category, title: "Slashdot · 科技资讯", link: "https://slashdot.org/", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
