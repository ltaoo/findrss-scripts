import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/google_news.js
/** HOT */

const hot_category = "新闻";

const hot_editions = {
  us: { hl: "en-US", gl: "US", ceid: "US:en", name: "美国" },
  gb: { hl: "en-GB", gl: "GB", ceid: "GB:en", name: "英国" },
  jp: { hl: "ja", gl: "JP", ceid: "JP:ja", name: "日本" },
};

const hot_topics = { top: "头条", world: "国际", nation: "国内", business: "商业", technology: "科技", entertainment: "娱乐", sports: "体育", science: "科学", health: "健康" };

export class GoogleNewsSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const edition = ctx.params.edition || "us", topic = ctx.params.topic || "top";
      if (!Object.hasOwn(hot_editions, edition) || !Object.hasOwn(hot_topics, topic)) {
        return Result.Err("edition 支持 us、gb、jp；topic 支持 top、world、nation、business、technology、entertainment、sports、science、health", "INVALID_PARAMETER");
      }
      const selected = hot_editions[edition];
      const suffix = (topic === "top" ? "" : "/headlines/section/topic/" + topic.toUpperCase())
        + "?hl=" + selected.hl + "&gl=" + selected.gl + "&ceid=" + selected.ceid;
      const fetched = await utils.request_text(ctx, "https://news.google.com/rss" + suffix);
      if (fetched.error) return fetched;
      const list = utils.feed_items(fetched.data, "https://news.google.com/");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Google News 未返回新闻列表", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        if (seen.has(row.id)) continue;
        seen.add(row.id);
        entries.push({ id: "google-news:" + row.id, title: utils.plain_text(row.title), link: row.link,
          rank: null, pinned: false, heat: { value: null, unit: "热度", text: "" } });
      }
      return Result.Ok({ category: hot_category, title: "Google News · " + selected.name + " · " + hot_topics[topic],
        link: "https://news.google.com/" + suffix.replace(/^\//, ""), entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
