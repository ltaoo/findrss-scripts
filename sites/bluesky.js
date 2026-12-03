import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/bluesky.js
/** HOT */

const hot_category = "社交";

export class BlueskySite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const fetched = await utils.request_json(ctx, "https://public.api.bsky.app/xrpc/app.bsky.unspecced.getTrendingTopics?limit=25");
      if (fetched.error) return fetched;
      const list = utils.array_at(fetched.data, "topics");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Bluesky 未返回趋势话题", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        if (typeof row?.topic !== "string" || !row.topic.trim()) return Result.Err("Bluesky 趋势话题无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(row.topic)) continue;
        seen.add(row.topic);
        entries.push({ id: "bluesky:topic:" + row.topic, title: utils.plain_text(row.displayName || row.topic),
          link: "https://bsky.app/search?q=" + encodeURIComponent(row.topic), rank: null, pinned: false, heat: { value: null, unit: "热度", text: "" } });
      }
      return Result.Ok({ category: hot_category, title: "Bluesky · 趋势话题", link: "https://bsky.app/", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
