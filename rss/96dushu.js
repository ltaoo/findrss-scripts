import { Site96dushuSite, rss_source as source } from "@findrss/sites/site_96dushu";
import { RSSScript } from "@findrss/core";

export const version = "1.0.0";

export const platform = { name: source.name, icon: "" };

export class NovelChaptersRSS extends RSSScript {
  fetch(ctx) { return new Site96dushuSite(ctx).chapters(); }
}

const script = new NovelChaptersRSS();

export const route = {
  name: source.name + "小说章节",
  path: "/" + source.key + "/book/" + (source.category ? ":category/" : "") + ":book_id",
  url: source.origin.replace(/^https?:\/\//, ""), maintainers: ["findrss"],
  example: "/" + source.key + "/book/" + source.example,
  example_name: source.example_name || source.name + " · " + source.example,
  parameters: { book_id: "小说详情页 " + source.book + " 中的 book_id", ...(source.category ? { category: "小说详情页路径中 book_id 前的数字分组" } : {}) },
  description: "订阅小说章节标题和原站链接，读取完整目录并倒序输出，不抓取正文。分页失败会返回错误；访问验证可启用 BROWSER_ENABLED。",
  handler: ctx => script.run(ctx),
};
