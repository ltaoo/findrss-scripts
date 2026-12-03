import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/deezer.js
/** HOT */

const hot_category = "音乐";

export class DeezerSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const fetched = await utils.request_json(ctx, "https://api.deezer.com/chart/0/tracks?limit=30");
      if (fetched.error) return fetched;
      const list = utils.array_at(fetched.data, "data");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Deezer 歌曲榜为空", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = utils.identity(row?.id);
        if (id.error) return id;
        if (!/^\d+$/.test(id.data)) return Result.Err("Deezer 歌曲 ID 无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const thumbnail = utils.absolute_url(row.album?.cover_medium);
        if (thumbnail.error) return thumbnail;
        entries.push({ id: "deezer:track:" + id.data, title: utils.plain_text(row.title), link: "https://www.deezer.com/track/" + id.data,
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}), rank: row.position == null ? null : row.position, pinned: false,
          heat: { value: row.rank ?? null, unit: "流行度评分", text: String(row.rank ?? "") } });
      }
      return Result.Ok({ category: hot_category, title: "Deezer · 热门歌曲", link: "https://www.deezer.com/channels/charts", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
