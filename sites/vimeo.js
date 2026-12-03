import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/vimeo.js
/** HOT */

const hot_category = "视频";

export class VimeoSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const fetched = await utils.request_text(ctx, "https://vimeo.com/channels/staffpicks/videos/rss");
      if (fetched.error) return fetched;
      const list = utils.feed_items(fetched.data, "https://vimeo.com/channels/staffpicks");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Vimeo 未返回内容列表", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        if (seen.has(row.id)) continue;
        seen.add(row.id);
        entries.push({ id: "vimeo:" + row.id, title: utils.plain_text(row.title), link: row.link,
          rank: null, pinned: false, heat: { value: null, unit: "热度", text: "" } });
      }
      return Result.Ok({ category: hot_category, title: "Vimeo · Staff Picks 精选", link: "https://vimeo.com/channels/staffpicks", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
