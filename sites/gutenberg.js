import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/gutenberg.js
/** HOT */

const hot_category = "小说";

const hot_periods = { day: { section: "books-last1", name: "昨日" }, week: { section: "books-last7", name: "近 7 天" }, month: { section: "books-last30", name: "近 30 天" } };

export class GutenbergSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const period = ctx.params.period || "day";
      if (!Object.hasOwn(hot_periods, period)) return Result.Err("period 支持 day（默认）、week、month", "INVALID_PARAMETER");
      const selected = hot_periods[period], link = "https://www.gutenberg.org/browse/scores/top";
      const fetched = await utils.request_text(ctx, link);
      if (fetched.error) return fetched;
      const parsed = utils.document_nodes(fetched.data);
      if (parsed.error) return parsed;
      const heading = utils.first(parsed.data, "#" + selected.section);
      if (!heading) return Result.Err("Gutenberg 页面缺少指定周期的图书榜单", "UPSTREAM_INVALID_RESPONSE");
      const siblings = heading.parent.children;
      const ordered_list = siblings.slice(siblings.indexOf(heading) + 1).find(node => node.tag !== "text");
      if (ordered_list?.tag !== "ol") return Result.Err("Gutenberg 图书榜单结构已变更", "UPSTREAM_INVALID_RESPONSE");
      const list = utils.rows(ordered_list, "li a");
      if (list.error) return list;
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = /^\/ebooks\/(\d+)$/.exec(row.attrs.href || "")?.[1];
        if (!id) return Result.Err("Gutenberg 图书链接无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id)) continue;
        seen.add(id);
        const text = utils.text_of(row), match = /^(.*?)\s+\(([\d,]+)\)$/.exec(text);
        entries.push({ id: "gutenberg:book:" + id, title: match ? match[1] : text, link: "https://www.gutenberg.org/ebooks/" + id,
          rank: null, pinned: false,
          heat: { value: match ? Number(match[2].replace(/,/g, "")) : null, unit: "下载", text: match?.[2] || "" } });
      }
      return Result.Ok({ category: hot_category, title: "Project Gutenberg · " + selected.name + "下载 Top 100", link: link + "#" + selected.section, entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
