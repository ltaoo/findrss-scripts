import { WxchannelsSite } from "@findrss/sites/wxchannels";
import { RSSScript } from "@findrss/core";

export const version = "1.3.0";

export const config_schema = {
  type: "object",
  additionalProperties: false,
  required: ["api_url", "auth_token", "detail_url"],
  properties: {
    detail_url: {
      type: "string",
      title: "视频解析接口",
      description: "完整 HTTPS 上游详情接口，例如 https://tout.funzm.com/api/channels/feed/detail；按填写的完整地址 GET 请求，通过 oid+nid 或 eid 获取最新地址，复用 auth_token 鉴权",
      pattern: "^https://[^/\\s?#@\\\\:]+(?::[0-9]+)?(?:/[^\\s?#\\\\]*)?$",
    },
    api_url: {
      type: "string",
      title: "完整接口地址",
      description:
        "完整 HTTPS 接口地址，例如 https://dhub.funzm.com/api/wxchannels/contact/feed/list",
      pattern: "^https://[^\\s?#@]+$",
    },
    auth_token: {
      type: "string",
      title: "Auth Token",
      description: "接口 Bearer 令牌，仅填写令牌本身",
      pattern: "^\\S+$",
      writeOnly: true,
    },
    PlayerHostname: {
      type: "string",
      title: "视频播放地址",
      description:
        "完整播放页地址，例如 https://player.example.com/video.html；留空使用 /video.html",
      default: "/video.html",
    },
  },
};

export const platform = {
  name: "视频号",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 512 512" data-n="wxchannels-platform-icon"><path fill="none" stroke="#fa9d3b" stroke-linecap="round" stroke-linejoin="round" stroke-width="42" d="M256 256C214 214 174 112 122 112c-46 0-70 54-44 139 28 140 82 260 142 33l36-76M256 256c42-42 82-144 134-144 46 0 70 54 44 139-28 140-82 260-142 33l-36-76" data-n="wxchannels-icon-path-1" /></svg>',
};

export class WechatChannelsRSS extends RSSScript {
  fetch(ctx) { return new WxchannelsSite(ctx).wechat_channels(); }
}

const script = new WechatChannelsRSS();

export const routes = [{
  path: "/wxchannels/:account",
  name: "微信视频号",
  example_name: "富贵姨姨",
  url: "channels.weixin.qq.com",
  maintainers: ["findrss"],
  example:
    "/wxchannels/v2_060000231003b20faec8c5e1811ac5d4c803ee35b077b115ba7f22bad44fca23255c1a271f23@finder",
  parameters: {
    account: "视频号 username",
    offset: "分页游标，默认为空",
  },
  description:
    "获取视频号指定作者的视频、图集、Live Photo 与直播列表；视频通过 enclosure.resolve_url 在播放时解析最新地址和密钥，url/key 保留采集时快照；需配置 detail_url 并使用支持 resolve_url 的播放器",
  handler: (ctx) => script.run(ctx),
}, {
  path: "/wxchannels/media/refresh",
  name: "视频号播放地址刷新",
  url: "channels.weixin.qq.com",
  maintainers: ["findrss"],
  example: "/wxchannels/media/refresh?oid=14819096805414996657&nid=8609277293449234222_0_146_0_0",
  example_name: "视频号视频详情",
  response_type: "json",
  cache: false,
  parameters: { oid: "作品 ID，与 nid 配合", nid: "作品 nonce ID，保留完整字符串", eid: "加密作品 ID", url: "视频号页面或分享链接，与 oid+nid、eid 三选一" },
  description: "播放前按单条作品实时刷新，返回 {url,key,poster,type}；不使用订阅快照或共享响应缓存，不代理媒体流",
  handler: ctx => new WxchannelsSite(ctx).refresh(),
}];
