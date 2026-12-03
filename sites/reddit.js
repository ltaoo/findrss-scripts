import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/reddit.js
/** HOT */

const hot_category = "社交";

export class RedditSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const subreddit = ctx.params.subreddit || "popular", sort = ctx.params.sort || "hot", period = ctx.query.period || "day";
      if (!/^[a-zA-Z0-9_]{2,32}$/.test(subreddit) || !["hot", "top", "rising"].includes(sort) || !["day", "week", "month", "year", "all"].includes(period)
        || sort !== "top" && ctx.query.period) return Result.Err("subreddit 使用版块名称；sort 支持 hot、top、rising；period 仅 top 支持 day/week/month/year/all", "INVALID_PARAMETER");
      const link = "https://www.reddit.com/r/" + subreddit + "/" + sort + "/";
      const fetched = await utils.request_json(ctx, link.slice(0, -1) + ".json?limit=30&raw_json=1" + (sort === "top" ? "&t=" + period : ""),
        { headers: { "User-Agent": "findrss-worker/1.0 (HotRankScript)" } });
      if (fetched.error) return fetched;
      const list = utils.array_at(fetched.data, "data.children");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Reddit 榜单为空或未开放访问", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const item of list.data) {
        const row = item?.data;
        if (item?.kind !== "t3" || typeof row?.id !== "string" || !/^[a-z0-9]+$/.test(row.id)) return Result.Err("Reddit 帖子数据无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(row.id)) continue;
        seen.add(row.id);
        const score = row.score;
        const thumbnail = /^https?:\/\//i.test(row.thumbnail || "") ? utils.absolute_url(row.thumbnail) : Result.Ok("");
        if (thumbnail.error) return thumbnail;
        entries.push({ id: "reddit:post:" + row.id, title: utils.plain_text(row.title), link: "https://www.reddit.com/comments/" + row.id + "/",
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}), rank: null, pinned: row.stickied === true,
          heat: { value: typeof score === "number" && score >= 0 ? score : null, unit: "得分", text: String(score ?? "") } });
      }
      return Result.Ok({ category: hot_category, title: "Reddit · r/" + subreddit + " · " + sort, link, entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
