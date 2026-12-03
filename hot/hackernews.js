/** HOT */
import { HackernewsSite, hot_category as category } from "@findrss/sites/hackernews";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 230;

// Favicon: https://news.ycombinator.com/y18.svg
export const platform = {
  name: "Hacker News",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"hackernews-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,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\" data-n=\"hackernews-favicon\"/></svg>",
};

export class HackernewsHotRank extends HotRankScript {
  fetch(ctx) { return new HackernewsSite(ctx).rank(); }
}

const script = new HackernewsHotRank();

export const route = {
  "name": "Hacker News",
  "path": "/hackernews",
  "url": "news.ycombinator.com",
  "maintainers": ["findrss"],
  "example": "/hackernews",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
