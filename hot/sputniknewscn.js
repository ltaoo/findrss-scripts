/** HOT */
import { SputniknewscnSite, hot_category as category } from "@findrss/sites/sputniknewscn";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 410;

// Favicon: https://cdn.sputniknews.cn/i/favicon/favicon-192x192.png
export const platform = {
  name: "卫星通讯社",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"sputniknewscn-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAABklBMVEUAAAD/kwD/lQD/lgD/lAD/mgD/lwD/kgD/ngD/iAD/mAD/lgD/lgD/lAD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lQD/lgD/lgD/lgD/lgD/lgD/lgD/lQD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lQD/lgD/lgD/lgD/lQD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lQD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgD/lgB9GTbpAAAAhXRSTlMAAAAAAAAAAAAAAAkjAR9golkTSpjc+4kGCjeBy/alDgMmarjuwR0YVOLZMg0/jNP660wtdPL3ax5erej+iwUSSZfa/KkQNX/JxiAEJGi27d02nuBRu/lw+JAH1K6Rykb1Ou9WgnUBOZUIDL2zFHPOLuMGr/FbY3oCmwqhF1XSKhrYQ4RicMtzEgAAAWpJREFUOMt1klVDAkEUhZe5K6KAYCEGCiKYKHaArN2Kih2o2N3dMf/bYYnd2dk9r9+Ze24Mx2lJhxCA0aSFEQ9gzrFYc1UpnwGgz8svKLQV2VVKA1FxSWmZA+PyClBWBhLsdFW6qzCRxwu0AWWS0tU11losqq4ekF5G9aR0g6+xyZ/AuLmF2Klge2ubpx2n1NEJ6QBxpq7ungCWFOwNJTmKzyT09Q8MYrmGhpOc1DGOjI45MK3xiVQDk1PTM2Gs1OxcusH5SJDBOLwgNbjIYry0rJM2ZFlhDatrsg161xm+Icg3bNhU8qhJtkEy5tY2zSM7QJ0IhCjFY7s053j9npz79w+UJ4bDmMxwdAzMHzk5lfjZOcO5LLhI80sXsAYEV6kzX/sgG6n88JvbBL+7V3kvHvxBvJft8UmVkwxTJG54flHnxOF8Jdz9psVJxrsff3wCIA0DD1/fgR8waHGSYf79oy7IZgghrQb+Aaqws6/rS6ADAAAAAElFTkSuQmCC\" data-n=\"sputniknewscn-favicon\"/></svg>",
};

export class SputniknewscnHotRank extends HotRankScript {
  fetch(ctx) { return new SputniknewscnSite(ctx).rank(); }
}

const script = new SputniknewscnHotRank();

export const route = {
  "name": "卫星通讯社",
  "path": "/sputniknewscn/services/widget/lenta",
  "url": "sputniknews.cn",
  "maintainers": ["findrss"],
  "example": "/sputniknewscn/services/widget/lenta",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
