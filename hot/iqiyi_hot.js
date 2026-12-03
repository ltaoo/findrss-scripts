/** HOT */
import { IqiyiSite, hot_category as category } from "@findrss/sites/iqiyi";
import { HotRankScript } from "@findrss/core";
export const version = "1.1.1";

export { category };

export const order = 260;

// Favicon: https://www.iqiyi.com/favicon.ico
export const platform = {
  name: "爱奇艺",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"iqiyi-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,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\" data-n=\"iqiyi-hot-favicon\"/></svg>",
};

export const permissions = {
  cookies: [{
    id: "iqiyi",
    origin: "https://www.iqiyi.com",
    path_prefix: "/",
    names: ["P00001", "P00002", "P00003", "QC005"],
    purpose: "同步爱奇艺登录态，供本机 hgdownload 使用",
  }],
};

export class IqiyiHotRank extends HotRankScript {
  fetch(ctx) { return new IqiyiSite(ctx).rank(); }
}

export class IqiyiRankListHotRank extends HotRankScript {
  fetch(ctx) { return new IqiyiSite(ctx).rank_list(); }
}

const script = new IqiyiHotRank();

const rank_list_script = new IqiyiRankListHotRank();

export const routes = [
  {
    "name": "爱奇艺 · 热播榜",
    "path": "/iqiyi/portal/lw/v7/channel/card/videoTab",
    "url": "www.iqiyi.com",
    "maintainers": ["findrss"],
    "example": "/iqiyi/portal/lw/v7/channel/card/videoTab",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => script.run(ctx),
  },
  {
    "name": "爱奇艺 · 风云榜热播榜",
    "path": "/iqiyi/views_category/3.0/rank_list",
    "url": "www.iqiyi.com",
    "maintainers": ["findrss"],
    "example": "/iqiyi/views_category/3.0/rank_list",
    "parameters": { category_id: "查询参数：风云榜分类数字 ID，默认 -1（总榜）；1 电影、2 电视剧、3 纪录片、4 动漫、6 综艺、15 少儿、17 体育、912 知识" },
    "description": "读取爱奇艺风云榜热播榜前 20 名，保留封面、排名与热度；?category_id=2 切换到电视剧榜。",
    handler: ctx => rank_list_script.run(ctx),
  }
];
