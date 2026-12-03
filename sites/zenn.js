import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/zenn.js
/** HOT */

const hot_category = "科技";

export class ZennSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const fetched = await utils.request_json(ctx, "https://zenn.dev/api/articles?order=trend");
      if (fetched.error) return fetched;
      const list = utils.array_at(fetched.data, "articles");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Zenn 趋势文章列表为空", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = utils.identity(row?.id);
        if (id.error) return id;
        if (!/^\d+$/.test(id.data)) return Result.Err("Zenn 文章 ID 无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        if (typeof row.path !== "string" || !/^\/[a-zA-Z0-9_-]+\/articles\/[a-zA-Z0-9_-]+$/.test(row.path)) return Result.Err("Zenn 文章路径无效", "UPSTREAM_INVALID_RESPONSE");
        entries.push({ id: "zenn:" + id.data, title: utils.plain_text(row.title), link: "https://zenn.dev" + row.path,
          rank: null, pinned: false, heat: { value: row.liked_count ?? null, unit: "点赞", text: String(row.liked_count ?? "") } });
      }
      return Result.Ok({ category: hot_category, title: "Zenn · 趋势文章", link: "https://zenn.dev/", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
