import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/devto.js
/** HOT */

const hot_category = "科技";

const hot_periods = { day: { days: 1, name: "日榜" }, week: { days: 7, name: "周榜" }, month: { days: 30, name: "月榜" }, year: { days: 365, name: "年榜" } };

export class DevtoSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const period = ctx.params.period || "week";
      if (!Object.hasOwn(hot_periods, period)) return Result.Err("period 支持 day、week（默认）、month、year", "INVALID_PARAMETER");
      const selected = hot_periods[period];
      const fetched = await utils.request_json(ctx, "https://dev.to/api/articles?top=" + selected.days + "&per_page=30");
      if (fetched.error) return fetched;
      const list = utils.array_at(fetched.data);
      if (list.error) return list;
      if (!list.data.length) return Result.Err("DEV 热门文章列表为空", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = utils.identity(row?.id);
        if (id.error) return id;
        if (!/^\d+$/.test(id.data)) return Result.Err("DEV 文章 ID 无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url(row.url, "https://dev.to/");
        if (link.error) return link;
        const thumbnail = utils.absolute_url(row.cover_image, "https://dev.to/");
        if (thumbnail.error) return thumbnail;
        entries.push({ id: "devto:" + id.data, title: utils.plain_text(row.title), link: link.data,
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}), rank: null, pinned: false,
          heat: { value: row.public_reactions_count ?? null, unit: "互动", text: String(row.public_reactions_count ?? "") } });
      }
      return Result.Ok({ category: hot_category, title: "DEV Community · " + selected.name, link: "https://dev.to/top/" + period, entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
