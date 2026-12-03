/** HOT */
import { SspaiSite, hot_category as category } from "@findrss/sites/sspai";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 420;

// Favicon: https://cdn-static.sspai.com/favicon/sspai.ico
export const platform = {
  name: "少数派",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"sspai-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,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\" data-n=\"sspai-hot-favicon\"/></svg>",
};

export class SspaiHotRank extends HotRankScript {
  fetch(ctx) { return new SspaiSite(ctx).rank(); }
}

const script = new SspaiHotRank();

export const route = {
  "name": "少数派",
  "path": "/sspai/api/v1/article/tag/page/get",
  "url": "sspai.com",
  "maintainers": ["findrss"],
  "example": "/sspai/api/v1/article/tag/page/get",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
