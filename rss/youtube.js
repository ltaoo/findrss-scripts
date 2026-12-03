import { YoutubeSite } from "@findrss/sites/youtube";
import { RSSScript } from "@findrss/core";

export const version = "1.1.2";

export const platform = {
  name: "YouTube",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" data-n="youtube-platform-icon"><rect width="32" height="22" y="5" rx="5" fill="#ff0033" data-n="youtube-icon-rect-1" /><path fill="#fff" d="m13 12 8 4-8 5z" data-n="youtube-icon-path-2" /></svg>',
};

export const permissions = {
  cookies: [
    {
      id: "account_0",
      origin: "https://www.youtube.com",
      path_prefix: "/",
      names: [
        "PREF",
        "LOGIN_INFO",
        "SID",
        "__Secure-1PSID",
        "__Secure-3PSID",
        "HSID",
        "SSID",
        "APISID",
        "SAPISID",
        "__Secure-1PAPISID",
        "__Secure-3PAPISID",
        "__Secure-BUCKET",
        "__Secure-1PSIDTS",
        "__Secure-3PSIDTS",
        "SIDCC",
        "__Secure-1PSIDCC",
        "__Secure-3PSIDCC",
      ],
      purpose: "读取用户授权的 YouTube 频道视频页面",
    },
  ],
};

export class YoutubeRSS extends RSSScript {
  constructor(...args) { super(); this.site_args = args; }
  fetch(ctx) { return new YoutubeSite(ctx).feed(...this.site_args); }
}

export const routes = ["videos", "shorts"].map(function (kind) {
  const shorts = kind === "shorts";
  const script = new YoutubeRSS(kind);
  const suffix = shorts ? "/shorts" : "";
  return {
    path: "/youtube/:handle" + suffix,
    name: shorts ? "YouTube 频道 Shorts" : "YouTube 频道视频",
    url: "www.youtube.com",
    maintainers: ["findrss"],
    example: shorts ? "/youtube/@Brookemonk/shorts?detail=1" : "/youtube/@goldfishbrain?detail=1",
    example_name: shorts ? "Brooke Monk" : "金魚腦Goldfish Brain",
    parameters: {
      handle: "频道 handle，例如 @goldfishbrain（@ 可省略）",
      detail: "查询参数：1 时逐条补查缺失的条目发布时间，默认不补查",
    },
    description: shorts
      ? "解析频道 /shorts 页面内嵌的短视频首屏列表，包含标题、封面、观看量及内嵌播放器。默认不补查发布时间；添加 ?detail=1 时优先通过轻量元数据补齐发布时间，缺少客户端信息时兼容详情页，补查限制并发与总耗时，失败时保留条目，不估算日期。"
      : "解析频道 /videos 页面内嵌的视频首屏列表，包含标题、封面、作者、YouTube 播放地址及 content 内嵌播放器。发布时间根据页面中英文相对时间估算，月、年按 30、365 天计算；添加 ?detail=1 时对缺少发布时间的条目逐条补查真实日期，补查限制并发与总耗时，失败时保留条目。",
    handler: (ctx) => script.run(ctx),
  };
});
