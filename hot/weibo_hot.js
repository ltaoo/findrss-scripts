/** HOT */
import { WeiboSite, hot_category as category } from "@findrss/sites/weibo";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.2";

export { category };

export const order = 520;

export const platform = {"name": "微博", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"weibo-platform-icon\"><path fill=\"red\" d=\"M1 18c-1-5 3-9 9-10 1-3 4-5 7-4 3 1 3 4 2 6 5 1 9 4 9 8 0 6-8 11-16 11C5 29 1 25 1 18Z\" data-n=\"weibo-icon-path-1\" /><path fill=\"#fff\" d=\"M5 21c0-4 4-6 9-6s9 2 9 6-4 6-9 6-9-2-9-6Z\" data-n=\"weibo-icon-path-2\" /><circle cx=\"13\" cy=\"21\" r=\"3.2\" data-n=\"weibo-icon-circle-3\" /><circle cx=\"12\" cy=\"20\" r=\".8\" fill=\"#fff\" data-n=\"weibo-icon-circle-4\" /><path fill=\"none\" stroke=\"#ff0\" stroke-linecap=\"round\" stroke-width=\"1.6\" d=\"M22 9c3 1 5 3 6 6M23 6c4 1 7 4 8 8\" data-n=\"weibo-icon-path-5\" /></svg>"};

export const permissions = {
  "cookies": [{
    "id": "weibo",
    "origin": "https://s.weibo.com",
    "path_prefix": "/top/",
    "names": ["SUB", "SUBP"],
    "purpose": "读取微博实时热搜榜"
  }]
};

export class WeiboHotRank extends HotRankScript {
  fetch(ctx) { return new WeiboSite(ctx).rank(); }
}

const script = new WeiboHotRank();

export const route = {
  "name": "微博 · 实时热搜",
  "path": "/weibo/top/summary",
  "url": "weibo.com",
  "maintainers": ["findrss"],
  "example": "/weibo/top/summary",
  "parameters": {},
  "description": "实时热搜快照 JSON，跳过广告，保留上游顺序、置顶、排名与热度（含带分类的热度）；未知排名和热度为 null。需授权 Cookie；遇到游客验证页请先在官网完成验证并同步有效 Cookie。",
  handler: ctx => script.run(ctx),
};
