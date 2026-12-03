import { FanqienovelSite } from "@findrss/sites/fanqienovel";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {"name": "番茄小说", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" role=\"img\" aria-labelledby=\"fanqienovel-title\" data-n=\"fanqienovel-platform-icon\">\n  <title id=\"fanqienovel-title\" data-n=\"fanqienovel-title\">番茄小说</title>\n  <defs data-n=\"fanqienovel-palette\">\n    <radialGradient id=\"fanqienovel-tomato\" cx=\"52%\" cy=\"77%\" r=\"73%\" data-n=\"fanqienovel-tomato-gradient\">\n      <stop stop-color=\"#e92102\" data-n=\"fanqienovel-tomato-center\"/>\n      <stop offset=\".55\" stop-color=\"#ff4b0a\" data-n=\"fanqienovel-tomato-middle\"/>\n      <stop offset=\"1\" stop-color=\"#ff8027\" data-n=\"fanqienovel-tomato-edge\"/>\n    </radialGradient>\n  </defs>\n  <rect x=\"1\" y=\"1\" width=\"30\" height=\"30\" rx=\"6.5\" fill=\"#fff\" data-n=\"fanqienovel-background\"/>\n  <path fill=\"#f05223\" d=\"M19.4 1h5.5v6.6l-2.7-1.7-2.8 1.7Z\" data-n=\"fanqienovel-bookmark\"/>\n  <path fill=\"url(#fanqienovel-tomato)\" d=\"M1 18.7C5.2 15 10.8 11.6 16 11.6S26.9 15 31 18.7v5.8a6.5 6.5 0 0 1-6.5 6.5h-17A6.5 6.5 0 0 1 1 24.5Z\" data-n=\"fanqienovel-tomato\"/>\n  <path fill=\"#fff7ee\" d=\"M15.1 18.6c0-1.1.4-2.1.9-2.1s1 1 1 2.1-.5 2-1 2-.9-.9-.9-2Zm-4.8 1c-.8-.8-1.2-.8-1.5-.5-.5.4-.1 1.3.5 2s2 1.4 2.2 1.2-.5-1.9-1.2-2.7Zm11.5-.6c-.4-.3-1.2.1-1.9.9s-1.2 2-1 2.3 1.5-.3 2.3-1.1 1-1.8.6-2.1ZM8.8 24.1c-1-.1-1.8.3-1.8.8s.8 1 1.9 1 2.2-.5 2.2-.8-1.3-.9-2.3-1Zm14.2 0c-1 .1-2.1.7-2.1 1s1.2.8 2.3.8 1.8-.5 1.8-1-.9-.9-2-.8Z\" data-n=\"fanqienovel-seeds\"/>\n</svg>"};

class Extractor extends GetScript {
  fetch(ctx) { return new FanqienovelSite(ctx).get(); }
}

const script = new Extractor();

export const route = {
  path: "/fanqienovel/get", name: "番茄小说内容提取", url: "fanqienovel.com", maintainers: ["findrss"],
  example: "/fanqienovel/get?url=https%3A%2F%2Ffanqienovel.com%2Fpage%2F7143038691944959011",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/fanqienovel，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
