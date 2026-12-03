import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/lobsters.js
/** HOT */

const hot_category = "科技";

export class LobstersSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const fetched = await utils.request_json(ctx, "https://lobste.rs/hottest.json");
      if (fetched.error) return fetched;
      const list = utils.array_at(fetched.data);
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Lobsters 热门列表为空", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = row?.short_id;
        if (typeof id !== "string" || !/^[a-z0-9]+$/i.test(id)) return Result.Err("Lobsters 缺少有效帖子 ID", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id)) continue;
        seen.add(id);
        entries.push({ id: "lobsters:" + id, title: utils.plain_text(row.title), link: "https://lobste.rs/s/" + id,
          rank: null, pinned: false,
          heat: { value: Number.isFinite(row.score) && row.score >= 0 ? row.score : null, unit: "得分", text: String(row.score ?? "") } });
      }
      return Result.Ok({ category: hot_category, title: "Lobsters · 热门讨论", link: "https://lobste.rs/", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
