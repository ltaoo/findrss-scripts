import { WeiboSite } from "@findrss/sites/weibo";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {"name": "微博", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"weibo-platform-icon\"><path fill=\"red\" d=\"M1 18c-1-5 3-9 9-10 1-3 4-5 7-4 3 1 3 4 2 6 5 1 9 4 9 8 0 6-8 11-16 11C5 29 1 25 1 18Z\" data-n=\"weibo-icon-path-1\" /><path fill=\"#fff\" d=\"M5 21c0-4 4-6 9-6s9 2 9 6-4 6-9 6-9-2-9-6Z\" data-n=\"weibo-icon-path-2\" /><circle cx=\"13\" cy=\"21\" r=\"3.2\" data-n=\"weibo-icon-circle-3\" /><circle cx=\"12\" cy=\"20\" r=\".8\" fill=\"#fff\" data-n=\"weibo-icon-circle-4\" /><path fill=\"none\" stroke=\"#ff0\" stroke-linecap=\"round\" stroke-width=\"1.6\" d=\"M22 9c3 1 5 3 6 6M23 6c4 1 7 4 8 8\" data-n=\"weibo-icon-path-5\" /></svg>"};

export const permissions = {"cookies": [{"id": "account_0", "origin": "https://weibo.com", "path_prefix": "/", "names": ["SUB", "SUBP", "ALF", "WBPSESS", "XSRF-TOKEN", "SCF", "SSOLoginState"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}, {"id": "account_1", "origin": "https://www.weibo.com", "path_prefix": "/", "names": ["SUB", "SUBP", "ALF", "WBPSESS", "XSRF-TOKEN", "SCF", "SSOLoginState"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}, {"id": "account_2", "origin": "https://m.weibo.cn", "path_prefix": "/", "names": ["SUB", "SUBP", "ALF", "WBPSESS", "XSRF-TOKEN", "SCF", "SSOLoginState"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};

class Extractor extends GetScript {
  fetch(ctx) { return new WeiboSite(ctx).get(); }
}

const script = new Extractor();

export const route = {
  path: "/weibo/get", name: "微博内容提取", url: "weibo.com", maintainers: ["findrss"],
  example: "/weibo/get?url=https%3A%2F%2Fweibo.com%2F6033575010%2FRfPH5emhW",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/weibo，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
