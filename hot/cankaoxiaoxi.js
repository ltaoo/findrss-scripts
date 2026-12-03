/** HOT */
import { CankaoxiaoxiSite, hot_category as category } from "@findrss/sites/cankaoxiaoxi";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 80;

// Favicon: https://raw.githubusercontent.com/newsnext/newsnow/main/public/icons/cankaoxiaoxi.png
export const platform = {
  name: "参考消息",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"cankaoxiaoxi-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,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\" data-n=\"cankaoxiaoxi-favicon\"/></svg>",
};

export class CankaoxiaoxiHotRank extends HotRankScript {
  fetch(ctx) { return new CankaoxiaoxiSite(ctx).rank(); }
}

const script = new CankaoxiaoxiHotRank();

export const route = {
  "name": "参考消息",
  "path": "/cankaoxiaoxi/json/channel",
  "url": "china.cankaoxiaoxi.com",
  "maintainers": ["findrss"],
  "example": "/cankaoxiaoxi/json/channel",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
