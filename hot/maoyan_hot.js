/** HOT */
import { MaoyanSite, hot_category as category } from "@findrss/sites/maoyan";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.0";

export { category };

export const order = 510;

// Favicon: https://obj.pipi.cn/festatic/piaofang/moviepro/favicon.ico
export const platform = {
  name: "猫眼",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"maoyan-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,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\" data-n=\"maoyan-hot-favicon\"/></svg>",
};

export class MaoyanHotRank extends HotRankScript {
  fetch(ctx) { return new MaoyanSite(ctx).rank(); }
}

const script = new MaoyanHotRank();

export const routes = [
  {
    "name": "猫眼 · 实时票房榜",
    "path": "/maoyan/dashboard-ajax/movie",
    "url": "piaofang.maoyan.com",
    "maintainers": ["findrss"],
    "example": "/maoyan/dashboard-ajax/movie",
    "parameters": {},
    "description": "读取猫眼专业版实时票房榜，按综合票房排序，保留片名、排名与实时票房。",
    handler: ctx => script.run(ctx),
  }
];
