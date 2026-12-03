/** HOT */
import { FanqienovelSite, hot_category as category } from "@findrss/sites/fanqienovel";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.1";

export { category };

export const order = 170;

export const platform = {
  name: "番茄小说",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" role="img" aria-labelledby="fanqienovel-title" data-n="fanqienovel-platform-icon">\n  <title id="fanqienovel-title" data-n="fanqienovel-title">番茄小说</title>\n  <defs data-n="fanqienovel-palette">\n    <radialGradient id="fanqienovel-tomato" cx="52%" cy="77%" r="73%" data-n="fanqienovel-tomato-gradient">\n      <stop stop-color="#e92102" data-n="fanqienovel-tomato-center"/>\n      <stop offset=".55" stop-color="#ff4b0a" data-n="fanqienovel-tomato-middle"/>\n      <stop offset="1" stop-color="#ff8027" data-n="fanqienovel-tomato-edge"/>\n    </radialGradient>\n  </defs>\n  <rect x="1" y="1" width="30" height="30" rx="6.5" fill="#fff" data-n="fanqienovel-background"/>\n  <path fill="#f05223" d="M19.4 1h5.5v6.6l-2.7-1.7-2.8 1.7Z" data-n="fanqienovel-bookmark"/>\n  <path fill="url(#fanqienovel-tomato)" d="M1 18.7C5.2 15 10.8 11.6 16 11.6S26.9 15 31 18.7v5.8a6.5 6.5 0 0 1-6.5 6.5h-17A6.5 6.5 0 0 1 1 24.5Z" data-n="fanqienovel-tomato"/>\n  <path fill="#fff7ee" d="M15.1 18.6c0-1.1.4-2.1.9-2.1s1 1 1 2.1-.5 2-1 2-.9-.9-.9-2Zm-4.8 1c-.8-.8-1.2-.8-1.5-.5-.5.4-.1 1.3.5 2s2 1.4 2.2 1.2-.5-1.9-1.2-2.7Zm11.5-.6c-.4-.3-1.2.1-1.9.9s-1.2 2-1 2.3 1.5-.3 2.3-1.1 1-1.8.6-2.1ZM8.8 24.1c-1-.1-1.8.3-1.8.8s.8 1 1.9 1 2.2-.5 2.2-.8-1.3-.9-2.3-1Zm14.2 0c-1 .1-2.1.7-2.1 1s1.2.8 2.3.8 1.8-.5 1.8-1-.9-.9-2-.8Z" data-n="fanqienovel-seeds"/>\n</svg>',
};

export const tags = ["小说", "排行榜"];

export class FanqienovelHotRank extends HotRankScript {
  fetch(ctx) { return new FanqienovelSite(ctx).rank(); }
}

const script = new FanqienovelHotRank();

export const route = {
  name: "番茄小说排行榜",
  path: "/fanqienovel/rank/:rank_id?",
  url: "fanqienovel.com",
  maintainers: ["findrss"],
  example: "/fanqienovel/rank/1_2_1141",
  parameters: { rank_id: "peak 为巅峰榜；分类榜为官网 /rank/ 后的 性别_榜单_分类：1 男频、0 女频，2 阅读榜、1 新书榜。默认 1_2_1141；覆盖官网全部分类" },
  description: "支持巅峰榜及全部男女频分类阅读/新书榜，返回封面。分类榜读取第一页；巅峰榜读取官方接口完整列表，未提供排名或得分时为 null 并保留接口顺序。标题沿用 RSS 字体映射解码。",
  handler: ctx => script.run(ctx),
};
