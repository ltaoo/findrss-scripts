import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/kakuyomu.js
/** HOT */

const hot_category = "小说";

const hot_periods = { daily: "日榜", weekly: "周榜", monthly: "月榜", yearly: "年榜", entire: "总榜" };

const hot_genres = { all: "综合", fantasy: "异世界奇幻", action: "现代奇幻", sf: "科幻", love_story: "恋爱", romance: "恋爱喜剧", drama: "现代剧", horror: "恐怖", mystery: "推理", nonfiction: "随笔纪实", history: "历史", criticism: "创作评论", others: "其他" };

export class KakuyomuSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const period = ctx.params.period || "daily", genre = ctx.params.genre || "all";
      const length = ctx.query.length || "long";
      if (!Object.hasOwn(hot_periods, period) || !Object.hasOwn(hot_genres, genre) || !["long", "short", "all"].includes(length)) {
        return Result.Err("period 支持 daily、weekly、monthly、yearly、entire；genre 使用官网分类代码；length 支持 long、short、all", "INVALID_PARAMETER");
      }
      const link = "https://kakuyomu.jp/rankings/" + genre + "/" + period + "?work_variation=" + length;
      const fetched = await utils.request_text(ctx, link);
      if (fetched.error) return fetched;
      const parsed = utils.document_nodes(fetched.data);
      if (parsed.error) return parsed;
      const list = utils.rows(parsed.data, 'li[class^="Rankings_item__"]');
      if (list.error) return list;
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const anchor = utils.first(row, 'h3 a[href^="/works/"]');
        const id = /^\/works\/(\d+)$/.exec(anchor?.attrs.href || "")?.[1];
        if (!id) return Result.Err("カクヨム作品链接无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id)) continue;
        seen.add(id);
        const rank = utils.field(row, '[class^="RankingWorkBox_rank__"]');
        const text = utils.field(row, 'a[href$="/reviews"]');
        entries.push({ id: "kakuyomu:work:" + id, title: utils.text_of(anchor), link: "https://kakuyomu.jp/works/" + id,
          rank: rank === "" ? null : Number(rank), pinned: false,
          heat: { value: text === "" ? null : Number(text.replace(/[★,\s]/g, "")), unit: "星标", text } });
      }
      return Result.Ok({ category: hot_category, title: "カクヨム · " + hot_genres[genre] + " · " + hot_periods[period]
        + (length === "short" ? " · 短篇" : length === "long" ? " · 长篇" : ""), link, entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
