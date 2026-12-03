import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "通用网页", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#98a0ae\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-n=\"website-platform-icon\"><circle cx=\"12\" cy=\"12\" r=\"8.5\" data-n=\"website-icon-circle-1\" /><ellipse cx=\"12\" cy=\"12\" rx=\"3.6\" ry=\"8.5\" data-n=\"website-icon-ellipse-2\" /><path d=\"M3.7 9.4h16.6M3.7 14.6h16.6\" data-n=\"website-icon-path-3\" /></svg>"};

class Extractor extends GetScript {
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url), html = await get.request(ctx, input.href), root = get.document(html);
      const candidates = ["article", "main", '[role="main"]', ".article-content", ".post-content", ".entry-content", "#content"]
        .flatMap(selector => utils.select(root, selector)).sort((a, b) => utils.text_of(b).length - utils.text_of(a).length);
      const body = candidates[0] || utils.first(root, "body");
      if (!body) get.fail("网页缺少正文");
      const canonical = get.absolute(utils.attribute(root, 'link[rel="canonical"]', "href"), input.href);
      const link = canonical && get.url(canonical).origin === input.origin ? canonical : input.href;
      const title = get.meta(root, "og:title") || get.meta(root, "twitter:title") || utils.field(root, "title") || utils.field(root, "h1") || input.hostname;
      const result = get.article("webpage", get.md5(link), title, link, body, { image: get.absolute(get.meta(root, "og:image"), link),
        description: get.meta(root, "description") || get.meta(root, "og:description"), publish_time: get.unwrap(utils.timestamp(get.meta(root, "article:published_time") || utils.attribute(root, "time", "datetime"))) || null,
        metadata: { requested_url: input.href, language: utils.attribute(root, "html", "lang"), site_name: get.meta(root, "og:site_name"), author: get.meta(root, "author") },
      });
      return Result.Ok(result);
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/webpage/get", name: "通用网页", url: "example.com", maintainers: ["findrss"],
  example: "/webpage/get?url=https%3A%2F%2Fexample.com%2F",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 pkg/scraper/webpage，读取网页主内容、HTML、纯文本、图片、音视频及元数据。保留列表和代码块，移除脚本、导航和事件属性；验证页、空正文或非网页响应会报错。",
  handler: ctx => script.run(ctx),
};
