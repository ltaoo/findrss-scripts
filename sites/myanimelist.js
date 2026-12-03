import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/myanimelist.js
/** HOT */

const hot_category = "动漫";

export class MyanimelistSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const type = ctx.params.type || "anime";
      if (!["anime", "manga", "novels"].includes(type)) return Result.Err("type 支持 anime（默认）、manga、novels", "INVALID_PARAMETER");
      const link = "https://myanimelist.net/" + (type === "anime" ? "topanime.php" : "topmanga.php" + (type === "novels" ? "?type=novels" : ""));
      const fetched = await utils.request_text(ctx, link);
      if (fetched.error) return fetched;
      const parsed = utils.document_nodes(fetched.data);
      if (parsed.error) return parsed;
      const list = utils.rows(parsed.data, "tr.ranking-list");
      if (list.error) return list;
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const match = /^https:\/\/myanimelist\.net\/(anime|manga)\/(\d+)(?:\/|$)/.exec(utils.attribute(row, "h3 a", "href"));
        if (!match || match[1] !== (type === "anime" ? "anime" : "manga")) return Result.Err("MyAnimeList 作品链接无效", "UPSTREAM_INVALID_RESPONSE");
        const id = match[2];
        if (seen.has(id)) continue;
        seen.add(id);
        const thumbnail = utils.absolute_url(utils.attribute(row, ".title img", "data-src") || utils.attribute(row, ".title img", "src"));
        if (thumbnail.error) return thumbnail;
        const rank = utils.field(row, ".rank span"), text = utils.field(row, "td.score .score-label");
        entries.push({ id: "myanimelist:" + match[1] + ":" + id, title: utils.field(row, "h3 a"), link: "https://myanimelist.net/" + match[1] + "/" + id,
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}), rank: rank === "" ? null : Number(rank), pinned: false,
          heat: { value: text === "" || text === "N/A" ? null : Number(text), unit: "评分", text } });
      }
      return Result.Ok({ category: type === "novels" ? "小说" : hot_category, title: "MyAnimeList · " + ({ anime: "动画", manga: "漫画", novels: "轻小说" })[type] + "评分榜", link, entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
