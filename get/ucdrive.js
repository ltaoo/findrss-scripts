import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "UC 网盘", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#98a0ae\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-n=\"website-platform-icon\"><circle cx=\"12\" cy=\"12\" r=\"8.5\" data-n=\"website-icon-circle-1\" /><ellipse cx=\"12\" cy=\"12\" rx=\"3.6\" ry=\"8.5\" data-n=\"website-icon-ellipse-2\" /><path d=\"M3.7 9.4h16.6M3.7 14.6h16.6\" data-n=\"website-icon-path-3\" /></svg>"};
export const permissions = {"cookies": [{"id": "account_0", "origin": "https://drive.uc.cn", "path_prefix": "/", "names": ["__puus", "__pus", "__kp", "__kps", "__ktd", "__uid", "ctoken", "web-grey-id", "tfstk", "b-user-id"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}, {"id": "account_1", "origin": "https://pc-api.uc.cn", "path_prefix": "/", "names": ["__puus", "__pus", "__kp", "__kps", "__ktd", "__uid", "ctoken", "web-grey-id", "tfstk", "b-user-id"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};

class Extractor extends GetScript {
  async fetch(ctx) {
    try { return Result.Ok(await get.drive(ctx, "ucdrive")); }
    catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/ucdrive/get", name: "UC 网盘", url: "drive.uc.cn", maintainers: ["findrss"],
  example: "/ucdrive/get?url=https%3A%2F%2Fdrive.uc.cn%2Fs%2Fa737ef26ca9b4%23%2Flist%2Fshare",
  parameters: { url: "必填：网盘分享链接", password: "可选：分享提取码" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/ucdrive，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
