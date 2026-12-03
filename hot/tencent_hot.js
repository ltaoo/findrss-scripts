/** HOT */
import { TencentSite, hot_category as category } from "@findrss/sites/tencent";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 440;

// Favicon: https://mat1.gtimg.com/qqcdn/qqindex2021/favicon.ico
export const platform = {
  name: "腾讯新闻",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"tencent-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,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\" data-n=\"tencent-hot-favicon\"/></svg>",
};

export class TencentHotRank extends HotRankScript {
  fetch(ctx) { return new TencentSite(ctx).rank(); }
}

const script = new TencentHotRank();

export const route = {
  "name": "腾讯新闻 · 综合早报",
  "path": "/tencent/web_backend/v2/getTagInfo",
  "url": "news.qq.com",
  "maintainers": ["findrss"],
  "example": "/tencent/web_backend/v2/getTagInfo",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
