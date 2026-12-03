import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/apple_charts.js
/** HOT */

const hot_category = "音乐";

const hot_types = { podcasts: "播客", songs: "歌曲", albums: "专辑" };

export class AppleChartsSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const country = String(ctx.params.country || "us").toLowerCase(), type = ctx.params.type || "podcasts";
      if (!/^[a-z]{2}$/.test(country) || !Object.hasOwn(hot_types, type)) return Result.Err("country 使用 us、jp 等地区代码；type 支持 podcasts、songs、albums", "INVALID_PARAMETER");
      const media = type === "podcasts" ? "podcasts" : "music";
      const fetched = await utils.request_json(ctx, "https://rss.marketingtools.apple.com/api/v2/" + country + "/" + media + "/" + (type === "podcasts" ? "top" : "most-played") + "/50/" + type + ".json");
      if (fetched.error) return fetched;
      const list = utils.array_at(fetched.data, "feed.results");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Apple 榜单为空或该地区未开放", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = utils.identity(row?.id);
        if (id.error) return id;
        if (!/^\d+$/.test(id.data)) return Result.Err("Apple 条目 ID 无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url(row.url), thumbnail = utils.absolute_url(row.artworkUrl100);
        if (link.error) return link;
        if (thumbnail.error) return thumbnail;
        entries.push({ id: "apple:" + type + ":" + id.data, title: utils.plain_text(row.name), link: link.data,
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}), rank: null, pinned: false, heat: { value: null, unit: "热度", text: "" } });
      }
      return Result.Ok({ category: type === "podcasts" ? "播客" : hot_category, title: "Apple · " + country.toUpperCase() + " · " + hot_types[type] + "榜",
        link: (type === "podcasts" ? "https://podcasts.apple.com/" : "https://music.apple.com/") + country + "/charts", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
