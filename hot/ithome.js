/** HOT */
import { IthomeSite, hot_category as category } from "@findrss/sites/ithome";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 270;

// Favicon: https://www.ithome.com/favicon.ico
export const platform = {
  name: "IT之家",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"ithome-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAP1BMVEX////SIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiLSIiL///98UY6AAAAAE3RSTlMAAJj89fZm7vJzavtFJtoRuwSViAzMggAAAF5JREFUOMtjYCAEGAkAwgqYmIXxAGYmBrzyQBUMwgQAsQpEQABGw8BgVYDOHlVAdQUEEwweBSz45VkZ2NjxyXNwYsk4XNwgKXw5i4edgAJGXj4CChj5BQgoYBQUgrEAweQ7K+Q4xvEAAAAASUVORK5CYII=\" data-n=\"ithome-favicon\"/></svg>",
};

export class IthomeHotRank extends HotRankScript {
  fetch(ctx) { return new IthomeSite(ctx).rank(); }
}

const script = new IthomeHotRank();

export const route = {
  "name": "IT之家",
  "path": "/ithome/list",
  "url": "www.ithome.com",
  "maintainers": ["findrss"],
  "example": "/ithome/list",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
