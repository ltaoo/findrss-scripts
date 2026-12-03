import { CivitaiSite } from "@findrss/sites/civitai";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {"name": "Civitai", "icon": ""};

class Extractor extends GetScript {
  fetch(ctx) { return new CivitaiSite(ctx).get(); }
}

const script = new Extractor();

export const route = {
  path: "/civitai/get", name: "Civitai 模型预览与图片提取", url: "civitai.com", maintainers: ["findrss"],
  example: "/civitai/get?url=https%3A%2F%2Fcivitai.com%2Fmodels%2F4384%2Fdreamshaper",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/civitai，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
