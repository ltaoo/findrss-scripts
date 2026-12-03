import { FeishuSite } from "@findrss/sites/feishu";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {"name": "飞书文档", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#98a0ae\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-n=\"website-platform-icon\"><circle cx=\"12\" cy=\"12\" r=\"8.5\" data-n=\"website-icon-circle-1\" /><ellipse cx=\"12\" cy=\"12\" rx=\"3.6\" ry=\"8.5\" data-n=\"website-icon-ellipse-2\" /><path d=\"M3.7 9.4h16.6M3.7 14.6h16.6\" data-n=\"website-icon-path-3\" /></svg>"};

export const config_schema = {"type": "object", "additionalProperties": false, "properties": {"tenant_origin": {"type": "string", "title": "租户地址", "description": "需要登录时填写，例如 https://example.feishu.cn"}, "cookie": {"type": "string", "title": "租户 Cookie", "writeOnly": true, "description": "可选，仅向 tenant_origin 指定的租户发送，不返回到结果"}}};

class Extractor extends GetScript {
  fetch(ctx) { return new FeishuSite(ctx).get(); }
}

const script = new Extractor();

export const route = {
  path: "/feishu/get", name: "飞书文档", url: "feishu.cn", maintainers: ["findrss"],
  example: "/feishu/get?url=https%3A%2F%2Fgofurther.feishu.cn%2Fdocx%2FEnofdl25BotoVrxth8ec4rNBn5c",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 pkg/scraper/feishu，解析 docx / wiki、完整分块分页、图文、列表、代码及附件。加密图片保留 AES-GCM 下载参数；需要登录时配置限定租户的 Cookie，附件下载可能仍需同一账号权限。",
  handler: ctx => script.run(ctx),
};
