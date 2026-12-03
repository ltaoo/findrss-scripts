import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/techmeme.js
/** HOT */

const hot_category = "科技";

export class TechmemeSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const fetched = await utils.request_text(ctx, "https://www.techmeme.com/feed.xml");
      if (fetched.error) return fetched;
      const list = utils.feed_items(fetched.data, "https://www.techmeme.com/");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Techmeme 未返回头条列表", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        if (seen.has(row.id)) continue;
        seen.add(row.id);
        entries.push({ id: "techmeme:" + row.id, title: utils.plain_text(row.title), link: row.link,
          rank: null, pinned: false, heat: { value: null, unit: "热度", text: "" } });
      }
      return Result.Ok({ category: hot_category, title: "Techmeme · 科技头条", link: "https://www.techmeme.com/", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
