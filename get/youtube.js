import { YoutubeSite } from "@findrss/sites/youtube";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {
  name: "YouTube",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" data-n="youtube-platform-icon"><rect width="32" height="22" y="5" rx="5" fill="#ff0033" data-n="youtube-icon-rect-1" /><path fill="#fff" d="m13 12 8 4-8 5z" data-n="youtube-icon-path-2" /></svg>',
};

class YoutubeGet extends GetScript {
  fetch(ctx) { return new YoutubeSite(ctx).get(); }
}

const script = new YoutubeGet();

export const route = {
  path: "/youtube/get", name: "YouTube 视频提取", url: "www.youtube.com", maintainers: ["findrss"],
  example: "/youtube/get?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Db2AhH-24nHI",
  example_name: "How to Learn English in Your Sleep",
  parameters: { url: "必填：YouTube 观看页、Shorts 或 youtu.be 视频链接" },
  cache: false,
  description: "先访问观看页，再通过 VISIONOS 播放器接口提取视频、音频直链和 HLS/DASH 清单。items 标明 MIME 类型及音视频是否分离；地址会过期。跳过 DRM、OTF 和需要签名或 n challenge 的格式；登录、地区或风控限制会报错。无需浏览器绑定。",
  handler: ctx => script.run(ctx),
};
