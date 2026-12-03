import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/anilist.js
/** HOT */

const hot_category = "动漫";

export class AnilistSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const type = ctx.params.type || "anime";
      if (!["anime", "manga"].includes(type)) return Result.Err("type 支持 anime（默认）、manga", "INVALID_PARAMETER");
      const fetched = await utils.request_json(ctx, "https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "query ($type: MediaType) { Page(page: 1, perPage: 30) { media(type: $type, sort: TRENDING_DESC, isAdult: false) { id title { romaji english native } siteUrl coverImage { large } trending } } }", variables: { type: type.toUpperCase() } }) });
      if (fetched.error) return fetched;
      if (fetched.data?.errors?.length) return Result.Err("AniList GraphQL 返回错误", "UPSTREAM_INVALID_RESPONSE");
      const list = utils.array_at(fetched.data, "data.Page.media");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("AniList 趋势榜为空", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = utils.identity(row?.id);
        if (id.error) return id;
        if (!/^\d+$/.test(id.data)) return Result.Err("AniList 作品 ID 无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const thumbnail = utils.absolute_url(row.coverImage?.large);
        if (thumbnail.error) return thumbnail;
        entries.push({ id: "anilist:" + type + ":" + id.data, title: utils.plain_text(row.title?.native || row.title?.english || row.title?.romaji), link: "https://anilist.co/" + type + "/" + id.data,
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}), rank: null, pinned: false,
          heat: { value: row.trending ?? null, unit: "趋势活跃度", text: String(row.trending ?? "") } });
      }
      return Result.Ok({ category: hot_category, title: "AniList · " + (type === "anime" ? "动画" : "漫画") + "趋势榜", link: "https://anilist.co/search/" + type + "/trending", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
