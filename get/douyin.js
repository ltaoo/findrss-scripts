import { DouyinSite } from "@findrss/sites/douyin";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {"name": "抖音", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 512 512\" data-n=\"douyin-platform-icon\"><rect width=\"512\" height=\"512\" rx=\"15%\" data-n=\"douyin-icon-rect-1\" /><defs data-n=\"douyin-icon-defs-2\"><path id=\"douyin-note\" d=\"M219 200a117 117 0 1 0 101 115v-128a150 150 0 0 0 88 28v-63a88 88 0 0 1-88-88h-64v252a54 54 0 1 1-37-51z\" data-n=\"douyin-icon-path-3\" /></defs><use href=\"#douyin-note\" fill=\"#ff0050\" x=\"18\" y=\"15\" data-n=\"douyin-icon-use-4\" /><use href=\"#douyin-note\" fill=\"#00faf0\" x=\"-10\" data-n=\"douyin-icon-use-5\" /><use href=\"#douyin-note\" fill=\"#fff\" x=\"4\" y=\"7\" data-n=\"douyin-icon-use-6\" /></svg>"};

export const permissions = {"cookies": [{"id": "account_0", "origin": "https://www.douyin.com", "path_prefix": "/", "names": ["UIFID", "UIFID_TEMP", "sessionid", "sessionid_ss", "sid_guard", "sid_tt", "uid_tt", "ttwid", "msToken", "__ac_nonce", "__ac_signature"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};

class Extractor extends GetScript {
  fetch(ctx) { return new DouyinSite(ctx).get(); }
}

const script = new Extractor();

export const route = {
  path: "/douyin/get", name: "抖音内容提取", url: "www.douyin.com", maintainers: ["findrss"],
  example: "/douyin/get?url=https%3A%2F%2Fwww.douyin.com%2Fvideo%2F7665709251414971258",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/douyin，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
