import { WebsiteSite } from "@findrss/sites/website";
import { DetectScript } from "@findrss/core";

export const kind = "detect";

export const version = "1.0.1";

export const platform = {
  name: "通用网页",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#98a0ae\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-n=\"website-platform-icon\"><circle cx=\"12\" cy=\"12\" r=\"8.5\" data-n=\"website-icon-circle-1\" /><ellipse cx=\"12\" cy=\"12\" rx=\"3.6\" ry=\"8.5\" data-n=\"website-icon-ellipse-2\" /><path d=\"M3.7 9.4h16.6M3.7 14.6h16.6\" data-n=\"website-icon-path-3\" /></svg>",
};

class WebsiteTextDetect extends DetectScript {
  fetch(ctx) { return new WebsiteSite(ctx).detect(); }
}

const script = new WebsiteTextDetect();

export const route = {
  path: "/web/text/detect", name: "网页正文内容检测",
  example: "/web/text/detect?url=https%3A%2F%2Fexample.com%2F&selector=body",
  parameters: { url: "必填：网页 HTTP(S) 地址", selector: "网页区域的 CSS 选择器，默认 body" },
  description: "普通 HTTP 读取静态 HTML，提取指定区域并忽略脚本、样式及空白差异；支持简单 CSS 选择器。",
  handler: ctx => script.run(ctx),
};
