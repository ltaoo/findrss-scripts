/** HOT */
import { AihotSite, hot_category as category } from "@findrss/sites/aihot";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 30;

// Favicon: https://aihot.virxact.com/favicon.ico
export const platform = {
  name: "AIHOT",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"aihot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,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\" data-n=\"aihot-favicon\"/></svg>",
};

export class AihotHotRank extends HotRankScript {
  fetch(ctx) { return new AihotSite(ctx).rank(); }
}

const script = new AihotHotRank();

export const route = {
  "name": "AIHOT",
  "path": "/aihot/feed/all.xml",
  "url": "aihot.virxact.com",
  "maintainers": ["findrss"],
  "example": "/aihot/feed/all.xml",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
