import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/dailymotion.js
/** HOT */

const hot_category = "视频";

export class DailymotionSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const country = String(ctx.params.country || "us").toLowerCase();
      if (!/^[a-z]{2}$/.test(country)) return Result.Err("country 使用 us、jp 等两位地区代码", "INVALID_PARAMETER");
      const fetched = await utils.request_json(ctx, "https://api.dailymotion.com/videos?sort=trending&fields=id,title,url,thumbnail_240_url,views_total&limit=30&country=" + country);
      if (fetched.error) return fetched;
      const list = utils.array_at(fetched.data, "list");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Dailymotion 热门视频列表为空", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = row?.id;
        if (typeof id !== "string" || !/^[a-zA-Z0-9]+$/.test(id)) return Result.Err("Dailymotion 视频 ID 无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id)) continue;
        seen.add(id);
        const thumbnail = utils.absolute_url(row.thumbnail_240_url);
        if (thumbnail.error) return thumbnail;
        entries.push({ id: "dailymotion:" + id, title: utils.plain_text(row.title), link: "https://www.dailymotion.com/video/" + id,
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}), rank: null, pinned: false,
          heat: { value: row.views_total ?? null, unit: "累计播放", text: String(row.views_total ?? "") } });
      }
      return Result.Ok({ category: hot_category, title: "Dailymotion · " + country.toUpperCase() + " · 热门视频", link: "https://www.dailymotion.com/", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
