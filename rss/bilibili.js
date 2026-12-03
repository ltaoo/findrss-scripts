import { BilibiliSite, rss_permissions as permissions } from "@findrss/sites/bilibili";
import { RSSScript } from "@findrss/core";

export const version = "1.1.2";

export const platform = {
  name: "哔哩哔哩",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" data-n="bilibili-platform-icon"><path fill="none" stroke="#00a1d6" stroke-linecap="round" stroke-width="3" d="m8 7-3-5m16 5 3-5" data-n="bilibili-icon-path-1" /><path fill="#00a1d6" d="M7 6h18a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V13a7 7 0 0 1 7-7Z" data-n="bilibili-icon-path-2" /><path fill="#fff" d="M6 10h20a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2Z" data-n="bilibili-icon-path-3" /><rect x="8" y="14" width="4" height="6" rx="2" fill="#00a1d6" data-n="bilibili-icon-rect-4" /><rect x="20" y="14" width="4" height="6" rx="2" fill="#00a1d6" data-n="bilibili-icon-rect-5" /></svg>',
};

export { permissions };

export class BilibiliUserDynamicRSS extends RSSScript {
  fetch(ctx) { return new BilibiliSite(ctx).user_dynamic(); }
}

export class BilibiliUserVideoRSS extends RSSScript {
  fetch(ctx) { return new BilibiliSite(ctx).user_video(); }
}

const dynamic_script = new BilibiliUserDynamicRSS();

const video_script = new BilibiliUserVideoRSS();

export const routes = [
  {
    name: "哔哩哔哩用户动态",
    path: "/bilibili/:userid/dynamic",
    url: "space.bilibili.com",
    maintainers: ["findrss"],
    example: "/bilibili/650898515/dynamic",
    example_name: "果箱_Maggie",
    parameters: {
      userid: "UP 主数字 UID",
      offset: "下一页游标，默认读取最新一页",
    },
    description:
      "读取用户动态，保留图文、视频卡片、专栏和转发；Cookie 须由管理员确认后显式获取。",
    handler: (ctx) => dynamic_script.run(ctx),
  },
  {
    name: "哔哩哔哩用户视频",
    path: "/bilibili/:userid/upload/video",
    url: "space.bilibili.com",
    maintainers: ["findrss"],
    example: "/bilibili/650898515/upload/video",
    example_name: "果箱_Maggie",
    parameters: {
      userid: "UP 主数字 UID",
      pn: "页码，默认 1",
      ps: "每页视频数量，默认 30，最多 50",
    },
    description:
      "通过 WBI 签名接口获取 UP 主投稿列表，保留标题、简介、封面与视频页面链接；登录 Cookie 由脚本显式申请并经管理员确认授权。",
    handler: (ctx) => video_script.run(ctx),
  },
];
