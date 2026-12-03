/** HOT */
import { BilibiliSite, hot_category as category } from "@findrss/sites/bilibili";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.2";

export { category };

export const order = 50;

export const platform = {"name": "哔哩哔哩", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"bilibili-platform-icon\"><path fill=\"none\" stroke=\"#00a1d6\" stroke-linecap=\"round\" stroke-width=\"3\" d=\"m8 7-3-5m16 5 3-5\" data-n=\"bilibili-icon-path-1\" /><path fill=\"#00a1d6\" d=\"M7 6h18a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V13a7 7 0 0 1 7-7Z\" data-n=\"bilibili-icon-path-2\" /><path fill=\"#fff\" d=\"M6 10h20a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2Z\" data-n=\"bilibili-icon-path-3\" /><rect x=\"8\" y=\"14\" width=\"4\" height=\"6\" rx=\"2\" fill=\"#00a1d6\" data-n=\"bilibili-icon-rect-4\" /><rect x=\"20\" y=\"14\" width=\"4\" height=\"6\" rx=\"2\" fill=\"#00a1d6\" data-n=\"bilibili-icon-rect-5\" /></svg>"};

export class BilibiliHotSearchHotRank extends HotRankScript {
  fetch(ctx) { return new BilibiliSite(ctx).hot_search(); }
}

export class BilibiliHotVideoHotRank extends HotRankScript {
  fetch(ctx) { return new BilibiliSite(ctx).hot_video(); }
}

export class BilibiliRankingHotRank extends HotRankScript {
  fetch(ctx) { return new BilibiliSite(ctx).ranking(); }
}

const hot_search_script = new BilibiliHotSearchHotRank();

const hot_video_script = new BilibiliHotVideoHotRank();

const ranking_script = new BilibiliRankingHotRank();

export const routes = [
  {
    "name": "哔哩哔哩 · 热搜",
    "path": "/bilibili/main/hotword",
    "url": "www.bilibili.com",
    "maintainers": ["findrss"],
    "example": "/bilibili/main/hotword",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => hot_search_script.run(ctx),
  },
  {
    "name": "哔哩哔哩 · 热门视频",
    "path": "/bilibili/x/web-interface/popular",
    "url": "www.bilibili.com",
    "maintainers": ["findrss"],
    "example": "/bilibili/x/web-interface/popular",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => hot_video_script.run(ctx),
  },
  {
    "name": "哔哩哔哩 · 排行榜",
    "path": "/bilibili/x/web-interface/ranking/v2",
    "url": "www.bilibili.com",
    "maintainers": ["findrss"],
    "example": "/bilibili/x/web-interface/ranking/v2",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => ranking_script.run(ctx),
  }
];
