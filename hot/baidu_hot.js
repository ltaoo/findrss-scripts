/** HOT */
import { BaiduSite, hot_category as category } from "@findrss/sites/baidu";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.2";

export { category };

export const order = 40;

// Favicon: https://www.baidu.com/favicon.ico
export const platform = {
  name: "百度",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"baidu-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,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\" data-n=\"baidu-hot-favicon\"/></svg>",
};

export class BaiduHotRank extends HotRankScript {
  fetch(ctx) { return new BaiduSite(ctx).rank(); }
}

const script = new BaiduHotRank();

export const route = {
  "name": "百度热搜",
  "path": "/baidu/board",
  "url": "www.baidu.com",
  "maintainers": ["findrss"],
  "example": "/baidu/board",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
