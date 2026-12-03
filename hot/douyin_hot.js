/** HOT */
import { DouyinSite, hot_category as category } from "@findrss/sites/douyin";
import { HotRankScript } from "@findrss/core";
export const version = "1.1.1";

export { category };

export const order = 160;

export const platform = {
  name: "抖音",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 512 512" data-n="douyin-platform-icon"><rect width="512" height="512" rx="15%" data-n="douyin-icon-rect-1" /><defs data-n="douyin-icon-defs-2"><path id="douyin-note" d="M219 200a117 117 0 1 0 101 115v-128a150 150 0 0 0 88 28v-63a88 88 0 0 1-88-88h-64v252a54 54 0 1 1-37-51z" data-n="douyin-icon-path-3" /></defs><use href="#douyin-note" fill="#ff0050" x="18" y="15" data-n="douyin-icon-use-4" /><use href="#douyin-note" fill="#00faf0" x="-10" data-n="douyin-icon-use-5" /><use href="#douyin-note" fill="#fff" x="4" y="7" data-n="douyin-icon-use-6" /></svg>',
};

export const permissions = {
  cookies: [
    {
      id: "douyin",
      origin: "https://www.douyin.com",
      path_prefix: "/aweme/v1/web/hot/",
      names: [
        "sessionid",
        "sessionid_ss",
        "sid_guard",
        "UIFID",
        "msToken",
        "ttwid",
      ],
      purpose: "读取授权登录态下的抖音热榜",
    },
  ],
};

export class DouyinHotRank extends HotRankScript {
  fetch(ctx) { return new DouyinSite(ctx).rank(); }
}

const script = new DouyinHotRank();

export const route = {
  name: "抖音",
  path: "/douyin/aweme/v1/web/hot/search/list",
  url: "www.douyin.com",
  maintainers: ["findrss"],
  example: "/douyin/aweme/v1/web/hot/search/list",
  parameters: {},
  description:
    "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: (ctx) => script.run(ctx),
};
