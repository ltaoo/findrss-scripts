import { WebsiteSite } from "@findrss/sites/website";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {"name": "通用网页", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#98a0ae\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-n=\"website-platform-icon\"><circle cx=\"12\" cy=\"12\" r=\"8.5\" data-n=\"website-icon-circle-1\" /><ellipse cx=\"12\" cy=\"12\" rx=\"3.6\" ry=\"8.5\" data-n=\"website-icon-ellipse-2\" /><path d=\"M3.7 9.4h16.6M3.7 14.6h16.6\" data-n=\"website-icon-path-3\" /></svg>"};

class Extractor extends GetScript {
  fetch(ctx) { return new WebsiteSite(ctx).get(); }
}

const script = new Extractor();

export const route = {
  path: "/webpage/get", name: "通用网页", url: "example.com", maintainers: ["findrss"],
  example: "/webpage/get?url=https%3A%2F%2Fexample.com%2F",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 pkg/scraper/webpage，读取网页主内容、HTML、纯文本、图片、音视频及元数据。保留列表和代码块，移除脚本、导航和事件属性；验证页、空正文或非网页响应会报错。",
  handler: ctx => script.run(ctx),
};
