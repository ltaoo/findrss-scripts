import { WxchannelsSite } from "@findrss/sites/wxchannels";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {"name": "视频号", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 512 512\" data-n=\"wxchannels-platform-icon\"><path fill=\"none\" stroke=\"#fa9d3b\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"42\" d=\"M256 256C214 214 174 112 122 112c-46 0-70 54-44 139 28 140 82 260 142 33l36-76M256 256c42-42 82-144 134-144 46 0 70 54 44 139-28 140-82 260-142 33l-36-76\" data-n=\"wxchannels-icon-path-1\" /></svg>"};

export const permissions = {"cookies": [{"id": "yuanbao", "origin": "https://yuanbao.tencent.com", "path_prefix": "/", "names": ["hy_user", "hy_token", "hy_ticket", "hy_user_id", "sessionid", "uin", "skey", "p_uin", "p_skey"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};

export const config_schema = {"type": "object", "additionalProperties": false, "properties": {"detail_url": {"type": "string", "title": "详情接口", "description": "可选，已有视频号详情服务的完整接口；否则使用元宝分享解析或设备桥接"}, "auth_token": {"type": "string", "title": "详情服务令牌", "writeOnly": true}}};

class Extractor extends GetScript {
  fetch(ctx) { return new WxchannelsSite(ctx).get(); }
}

const script = new Extractor();

export const route = {
  path: "/wxchannels/get", name: "视频号内容提取", url: "weixin.qq.com", maintainers: ["findrss"],
  example: "/wxchannels/get?url=https%3A%2F%2Fweixin.qq.com%2Fsph%2FAg1RtH4PS8",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/wxchannels，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
