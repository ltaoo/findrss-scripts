import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/hatena.js
/** HOT */

const hot_category = "社交";

const hot_topics = { all: "综合", general: "综合资讯", social: "社会", economics: "经济", life: "生活", knowledge: "知识", it: "科技", fun: "趣闻", entertainment: "娱乐", game: "动漫游戏" };

export class HatenaSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const topic = ctx.params.topic || "all";
      if (!Object.hasOwn(hot_topics, topic)) return Result.Err("topic 支持 all、general、social、economics、life、knowledge、it、fun、entertainment、game", "INVALID_PARAMETER");
      const link = "https://b.hatena.ne.jp/hotentry/" + topic;
      const fetched = await utils.request_text(ctx, link + ".rss");
      if (fetched.error) return fetched;
      const parsed = utils.document_nodes(fetched.data, true);
      if (parsed.error) return parsed;
      const list = utils.rows(parsed.data, "rdf:rdf > item");
      if (list.error) return list;
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const entry_link = utils.absolute_url(utils.field(row, "link"), link);
        if (entry_link.error) return entry_link;
        if (!entry_link.data) return Result.Err("Hatena 热门条目缺少链接", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(entry_link.data)) continue;
        seen.add(entry_link.data);
        const text = utils.field(row, "hatena:bookmarkcount");
        entries.push({ id: "hatena:" + entry_link.data, title: utils.plain_text(utils.field(row, "title")), link: entry_link.data,
          rank: null, pinned: false, heat: { value: text === "" ? null : Number(text), unit: "书签", text } });
      }
      return Result.Ok({ category: hot_category, title: "はてなブックマーク · " + hot_topics[topic], link, entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
