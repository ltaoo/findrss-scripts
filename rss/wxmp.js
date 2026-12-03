import { WxmpSite } from "@findrss/sites/wxmp";
import { RSSScript } from "@findrss/core";

export const version = "1.2.0";

export const config_schema = {
  type: "object",
  additionalProperties: false,
  required: ["api_url", "auth_token"],
  properties: {
    api_url: {
      type: "string",
      title: "完整接口地址",
      description:
        "完整 HTTPS 接口地址，例如 https://dhub.funzm.com/api/wxmp/biz/msg/list",
      pattern: "^https://[^\\s?#@]+$",
    },
    auth_token: {
      type: "string",
      title: "Auth Token",
      description: "接口 Bearer 令牌，仅填写令牌本身",
      pattern: "^\\S+$",
      writeOnly: true,
    },
  },
};

export const platform = {
  name: "公众号",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" data-n="wxmp-platform-icon"><path fill="#1aad19" d="M16 2C7.7 2 1 7.8 1 15.5S7.7 29 16 29s15-5.8 15-13.5S24.3 2 16 2ZM6 24l-1 7 7-5C9.4 25.5 7.3 24.8 6 24Z" data-n="wxmp-icon-path-1" /><ellipse cx="9" cy="11.5" rx="1.5" ry="2" fill="#fff" data-n="wxmp-icon-ellipse-2" /><ellipse cx="23" cy="11.5" rx="1.5" ry="2" fill="#fff" data-n="wxmp-icon-ellipse-3" /></svg>',
};

export class WechatOfficialRSS extends RSSScript {
  fetch(ctx) { return new WxmpSite(ctx).wechat_official(); }
}

const script = new WechatOfficialRSS();

export const routes = [
  {
    path: "/wxmp/:account?",
    name: "微信公众号",
    url: "mp.weixin.qq.com",
    maintainers: ["findrss"],
    example: "/wxmp/wow36kr",
    example_name: "36氪",
    parameters: {
      account:
        "公众号微信号（如 wow36kr、zhihuribao）或原始 ID（如 gh_0a171c96fdbb、图集号 phacct_…）；也可继续用 ?username= 参数",
      offset: "分页游标，默认为空",
      username: "查询参数：未提供路径 account 时使用的公众号标识",
    },
    description:
      "通过配置的 HTTP 接口获取公众号回包 JSON；同一 route 覆盖文章与图集（按每条是否带 PicUrls 映射），/rss 输出 RSS 2.0，/atom 输出 Atom 1.0。",
    handler: (ctx) => script.run(ctx),
  },
  {
    public: true,
    path: "/img/wxmp",
    name: "微信公众号图片代理",
    example_name: "公众号文章封面",
    allowed_hosts: ["mmbiz.qpic.cn", "wx.qlogo.cn"],
    example:
      "/img/wxmp?url=https%3A%2F%2Fmmbiz.qpic.cn%2Fsz_mmbiz_jpg%2Fo02wSnKAPeGMHexZclJTrcLKL2lHicsXib9Hqaj5eMaXHdCNgL3STm8jvzOrRnY0dChSL9OVmwld2BVkVicLctXtuXNqibkiceXibiclE7jyndFxWY%2F300%3Fwxtype%3Djpeg%26wxfrom%3D25",
    parameters: {
      url: "微信图片 CDN 的完整 HTTPS 地址",
    },
    description: "",
    handler: ctx => new WxmpSite(ctx).proxy_img(),
  },
];
