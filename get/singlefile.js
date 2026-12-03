import { SinglefileSite } from "@findrss/sites/singlefile";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {"name": "网页归档", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#98a0ae\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-n=\"website-platform-icon\"><circle cx=\"12\" cy=\"12\" r=\"8.5\" data-n=\"website-icon-circle-1\" /><ellipse cx=\"12\" cy=\"12\" rx=\"3.6\" ry=\"8.5\" data-n=\"website-icon-ellipse-2\" /><path d=\"M3.7 9.4h16.6M3.7 14.6h16.6\" data-n=\"website-icon-path-3\" /></svg>"};

class Extractor extends GetScript {
  fetch(ctx) { return new SinglefileSite(ctx).get(); }
}

const script = new Extractor();

export const route = {
  path: "/singlefile/get", name: "网页归档", url: "example.com", maintainers: ["findrss"],
  example: "/singlefile/get?url=https%3A%2F%2Fexample.com%2F",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 pkg/scraper/singlefile，通过浏览器取得渲染后的完整 DOM，snapshot_html 保留原始归档 HTML，html 为移除脚本的可阅读正文；需要 BROWSER 绑定，不声称已将远程资源嵌入文件。",
  handler: ctx => script.run(ctx),
};
