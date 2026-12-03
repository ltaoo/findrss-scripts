/** HOT */
import { QidianSite, hot_category as category } from "@findrss/sites/qidian";
import { HotRankScript } from "@findrss/core";

export const version = "1.3.1";

export { category };

export const order = 370;

export const platform = {
  name: "起点",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" role="img" aria-labelledby="qidian-title" data-n="qidian-platform-icon">\n  <title id="qidian-title" data-n="qidian-title">起点中文网</title>\n  <defs data-n="qidian-palette">\n    <linearGradient id="qidian-red" x1="0" y1="0" x2="0" y2="1" data-n="qidian-red-gradient">\n      <stop stop-color="#f32236" data-n="qidian-red-top"/>\n      <stop offset="1" stop-color="#e60012" data-n="qidian-red-bottom"/>\n    </linearGradient>\n  </defs>\n  <rect width="32" height="32" rx="4.8" fill="url(#qidian-red)" data-n="qidian-background"/>\n  <path fill="#fff" d="M6 9.2h1.2v2H9v1.1H7.2v2.1h2v1.1h-2v2.1h2v1.1h-2v2.4H6v-5.6H3.5v-1.1H6v-2.1H3.8v-1.1H6Zm-2.5 8.1h1.2v2.4c1.1 1.1 2.2 1.5 4.1 1.5h6.1v1.1H8.8c-2.1 0-3.4-.4-4.6-1.5l-.5 1.4H2.5c.7-1.4 1-3 1-4.9Zm6.6-7.2h4.6v5h-3.4v4.2h2.3v-2.9h1.1v3.3c0 .5-.3.7-.8.7h-2.9c-.6 0-.9-.3-.9-.9v-5.5h3.4v-2.8h-3.4Z" data-n="qidian-character-qi"/>\n  <path fill="#fff" fill-rule="evenodd" d="M21.2 9.2h1.2v1.4h5.3v1.2h-5.3v1.5h6.1v5.3H18v-5.3h3.2Zm-2 5.3v2.9h8.1v-2.9Z" data-n="qidian-character-dian-body"/>\n  <path fill="#fff" d="m18.1 19.8 1.1.3-.8 2.1-1.1-.3Zm3.1.2h1.1v2h-1.1Zm3 0h1.1l.2 2h-1.1Zm3.1-.1 1.1-.2.6 2.1-1.1.2Z" data-n="qidian-character-dian-dots"/>\n</svg>',
};

export const tags = ["小说", "排行榜"];

export class QidianHotRank extends HotRankScript {
  constructor(...args) { super(); this.site_args = args; }
  fetch(ctx) { return new QidianSite(ctx).rank(...this.site_args); }
}

const rank_metadata = {
  parameters: { category: "查询参数：分类数字 ID，默认 -1（全部）",
    period: "查询参数：月票榜使用 YYYYMM；推荐榜支持 week/month/all；书友榜支持 week/month；默认当前榜单" },
  url: "m.qidian.com",
  maintainers: ["findrss"],
  description:
    "读取官网移动端榜单第一页并返回封面。?category=21 按分类；?period=YYYYMM（月票）或 week/month/all（推荐）、week/month（书友）；未知排名和热度为 null。",
};

export const routes = [
  {
    ...rank_metadata,
    name: "起点 · 月票榜",
    path: "/qidian/yuepiao",
    handler: (ctx) => new QidianHotRank("yuepiao").run(ctx),
  },
  {
    ...rank_metadata,
    name: "起点 · 畅销榜",
    path: "/qidian/hotsales",
    handler: (ctx) => new QidianHotRank("hotsales").run(ctx),
  },
  {
    ...rank_metadata,
    name: "起点 · 阅读榜",
    path: "/qidian/readindex",
    handler: (ctx) => new QidianHotRank("readindex").run(ctx),
  },
  {
    ...rank_metadata,
    name: "起点 · 书友榜",
    path: "/qidian/newfans",
    handler: (ctx) => new QidianHotRank("newfans").run(ctx),
  },
  {
    ...rank_metadata,
    name: "起点 · 推荐榜",
    path: "/qidian/rec",
    handler: (ctx) => new QidianHotRank("rec").run(ctx),
  },
  {
    ...rank_metadata,
    name: "起点 · 更新榜",
    path: "/qidian/update",
    handler: (ctx) => new QidianHotRank("update").run(ctx),
  },
  {
    ...rank_metadata,
    name: "起点 · 签约榜",
    path: "/qidian/sign",
    handler: (ctx) => new QidianHotRank("sign").run(ctx),
  },
  {
    ...rank_metadata,
    name: "起点 · 新书榜",
    path: "/qidian/newbook",
    handler: (ctx) => new QidianHotRank("newbook").run(ctx),
  },
  {
    ...rank_metadata,
    name: "起点 · 新人榜",
    path: "/qidian/newauthor",
    handler: (ctx) => new QidianHotRank("newauthor").run(ctx),
  },
];
