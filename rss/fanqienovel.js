import { FanqienovelSite } from "@findrss/sites/fanqienovel";
import { RSSScript } from "@findrss/core";

export const version = "1.1.0";

export const platform = {
  name: "番茄小说",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" role="img" aria-labelledby="fanqienovel-title" data-n="fanqienovel-platform-icon">\n  <title id="fanqienovel-title" data-n="fanqienovel-title">番茄小说</title>\n  <defs data-n="fanqienovel-palette">\n    <radialGradient id="fanqienovel-tomato" cx="52%" cy="77%" r="73%" data-n="fanqienovel-tomato-gradient">\n      <stop stop-color="#e92102" data-n="fanqienovel-tomato-center"/>\n      <stop offset=".55" stop-color="#ff4b0a" data-n="fanqienovel-tomato-middle"/>\n      <stop offset="1" stop-color="#ff8027" data-n="fanqienovel-tomato-edge"/>\n    </radialGradient>\n  </defs>\n  <rect x="1" y="1" width="30" height="30" rx="6.5" fill="#fff" data-n="fanqienovel-background"/>\n  <path fill="#f05223" d="M19.4 1h5.5v6.6l-2.7-1.7-2.8 1.7Z" data-n="fanqienovel-bookmark"/>\n  <path fill="url(#fanqienovel-tomato)" d="M1 18.7C5.2 15 10.8 11.6 16 11.6S26.9 15 31 18.7v5.8a6.5 6.5 0 0 1-6.5 6.5h-17A6.5 6.5 0 0 1 1 24.5Z" data-n="fanqienovel-tomato"/>\n  <path fill="#fff7ee" d="M15.1 18.6c0-1.1.4-2.1.9-2.1s1 1 1 2.1-.5 2-1 2-.9-.9-.9-2Zm-4.8 1c-.8-.8-1.2-.8-1.5-.5-.5.4-.1 1.3.5 2s2 1.4 2.2 1.2-.5-1.9-1.2-2.7Zm11.5-.6c-.4-.3-1.2.1-1.9.9s-1.2 2-1 2.3 1.5-.3 2.3-1.1 1-1.8.6-2.1ZM8.8 24.1c-1-.1-1.8.3-1.8.8s.8 1 1.9 1 2.2-.5 2.2-.8-1.3-.9-2.3-1Zm14.2 0c-1 .1-2.1.7-2.1 1s1.2.8 2.3.8 1.8-.5 1.8-1-.9-.9-2-.8Z" data-n="fanqienovel-seeds"/>\n</svg>',
};

export class FanqienovelChaptersRSS extends RSSScript {
  fetch(ctx) { return new FanqienovelSite(ctx).chapters(); }
}

const script = new FanqienovelChaptersRSS();

export const routes = [
  {
    name: "番茄小说章节",
    path: "/fanqienovel/book/:book_id",
    url: "fanqienovel.com",
    maintainers: ["findrss"],
    example: "/fanqienovel/book/7143038691944959011",
    example_name: "十日终焉",
    parameters: {
      book_id: "小说详情页 /page/ 后的数字 ID",
    },
    description:
      "通过完整目录接口获取全部卷，按章节序号降序输出；正文由独立路由代理。",
    handler: (ctx) => script.run(ctx),
  },
  {
    name: "番茄小说正文",
    path: "/fanqienovel/chapter/:chapter_id",
    public: true,
    url: "fanqienovel.com",
    maintainers: ["findrss"],
    example: "/fanqienovel/chapter/7173216089122439711",
    example_name: "十日终焉 · 第1章 空屋",
    parameters: {
      chapter_id: "章节 /reader/ 后的数字 ID",
    },
    description: "获取章节正文并替换混淆字符，直接返回 HTML 页面。",
    handler: ctx => new FanqienovelSite(ctx).proxy_content(),
  },
];
