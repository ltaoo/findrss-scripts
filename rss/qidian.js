import { QidianSite, rss_permissions as permissions } from "@findrss/sites/qidian";
import { RSSScript } from "@findrss/core";

export const version = "1.1.0";

export const platform = {
  name: "起点",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" role="img" aria-labelledby="qidian-title" data-n="qidian-platform-icon">\n  <title id="qidian-title" data-n="qidian-title">起点中文网</title>\n  <defs data-n="qidian-palette">\n    <linearGradient id="qidian-red" x1="0" y1="0" x2="0" y2="1" data-n="qidian-red-gradient">\n      <stop stop-color="#f32236" data-n="qidian-red-top"/>\n      <stop offset="1" stop-color="#e60012" data-n="qidian-red-bottom"/>\n    </linearGradient>\n  </defs>\n  <rect width="32" height="32" rx="4.8" fill="url(#qidian-red)" data-n="qidian-background"/>\n  <path fill="#fff" d="M6 9.2h1.2v2H9v1.1H7.2v2.1h2v1.1h-2v2.1h2v1.1h-2v2.4H6v-5.6H3.5v-1.1H6v-2.1H3.8v-1.1H6Zm-2.5 8.1h1.2v2.4c1.1 1.1 2.2 1.5 4.1 1.5h6.1v1.1H8.8c-2.1 0-3.4-.4-4.6-1.5l-.5 1.4H2.5c.7-1.4 1-3 1-4.9Zm6.6-7.2h4.6v5h-3.4v4.2h2.3v-2.9h1.1v3.3c0 .5-.3.7-.8.7h-2.9c-.6 0-.9-.3-.9-.9v-5.5h3.4v-2.8h-3.4Z" data-n="qidian-character-qi"/>\n  <path fill="#fff" fill-rule="evenodd" d="M21.2 9.2h1.2v1.4h5.3v1.2h-5.3v1.5h6.1v5.3H18v-5.3h3.2Zm-2 5.3v2.9h8.1v-2.9Z" data-n="qidian-character-dian-body"/>\n  <path fill="#fff" d="m18.1 19.8 1.1.3-.8 2.1-1.1-.3Zm3.1.2h1.1v2h-1.1Zm3 0h1.1l.2 2h-1.1Zm3.1-.1 1.1-.2.6 2.1-1.1.2Z" data-n="qidian-character-dian-dots"/>\n</svg>',
};

export { permissions };

export class QidianChaptersRSS extends RSSScript {
  fetch(ctx) { return new QidianSite(ctx).chapters(); }
}

const script = new QidianChaptersRSS();

export const routes = [
  {
    name: "起点中文网章节列表",
    path: "/qidian/book/:book_id",
    url: "m.qidian.com",
    maintainers: ["findrss"],
    example: "/qidian/book/1036526469",
    example_name: "长生从炼丹宗师开始",
    parameters: {
      book_id: "小说详情页 /book/ 后的数字 ID",
    },
    description:
      "读取移动端完整跨卷目录，按目录倒序输出，章节链接指向正文代理；Cookie 须由管理员确认后显式获取。",
    handler: (ctx) => script.run(ctx),
  },
  {
    name: "起点中文网正文",
    path: "/qidian/chapter/:book_id/:chapter_id",
    url: "m.qidian.com",
    maintainers: ["findrss"],
    public: true,
    example: "/qidian/chapter/1036526469/745825165",
    example_name: "长生从炼丹宗师开始 · 第一章 散修罗尘",
    parameters: {
      book_id: "小说数字 ID",
      chapter_id: "章节数字 ID",
    },
    description:
      "获取移动端可阅读的章节正文，直接返回 HTML；付费章节需有效阅读权限，不输出字体乱码。",
    handler: ctx => new QidianSite(ctx).proxy_content(),
  },
];
