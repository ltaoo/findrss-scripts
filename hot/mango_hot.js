/** HOT */
import { MgtvSite, hot_category as category } from "@findrss/sites/mgtv";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.0";

export { category };

export const order = 500;

// Favicon: https://www.mgtv.com/favicon.ico
export const platform = {
  name: "芒果TV",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"mango-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAERlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAIKADAAQAAAABAAAAIAAAAACshmLzAAAEhklEQVRYCbWXa4hVVRTHvZXjlGlZU1FGhaKVhRWZvaQakSLSghT6kkhiSX60wCgiqA99S6y+TfSCMih6KBhGpOMrylDJonJq0pmK1HLSdCofTb/fmb1O2zsP7F77w+/utffZZ+111n6ccytDMvXMKSoVfsfAVLgWTodu2ARroA1+hyGVV/ytTw5WKA3uYHPhARgLJ0GoB+NX2AqrYQN8AbvhSK3BFAGkwc/F0WKYBSdCqAtjC/jko2Ei2Pdv2A6fQGsqv6c8AMecnUoafBj3PAMLvDnTR9hPwkZwGhrgPLgCmuFGuASGg4FGdtZjm51dMGh2IoDpdHwDdBTajGE22qvTm62V07g+HqaAwUwCAzQ7O8DsrE5lv9kxAOf5JbgXQjqYDy+kBqfqUnCQI/A5tME+cG2ooeDUXAX9ZceMtMKH4Po57IM5uDddA7lM3bqswXlfCgbhgL/BN6BD+5nyLhx28EAd2MvA7IwDg47sPIZ9N0yDn6EIwJSdaSXTQWznPDQTw8FVBUbBdYmHKBfDIgbvSdMVQW6kzfXzPER2vOZuKmQGdHZyb3XA36YBr/Q+xAyuPws/VPdLAR2mvTNxVBcDqEWuA58k7jfV0+BlOEpkQJm168G19TXshSJbJ2DUop3c9HF2o+eGc9uYBswuFaYZXAIfwEp4GibYt9YA/sTB22AZck1MiIplFswdVK+EETAZFsFz0FRrAN7nVvoKQmdhmIV8YKsu8HkQ0+XiPgRXw+X1BPATDt6BXLdTOTtvwHZt+NSh5RhuwQZorDUAnbkIV0C5pbAvgykQWTgVczYMtQ0Z9GvgIi5UTwAuvK2wttdV8TuM35kQAzZjS8iAv4Ry3NKIHv+x9MB6C9znIQccDwZzP5wCyky9CH9ZCdUbgH7WwLfhkNIT71Zw398MofcxPgUzVypWZtlQg9HJPabW13LoHoybYGRq2Ef5KpRzn9r/nYtoqLF8j/scJDQJw1d8qBVjfVTy8nhMgf42wWeZY9Mc2e3GbgHLPjpeAezHsyejW7Na7pJVWWMjtmdAoWMNwJOrX6W3ndc85zuqOrk7lsL+rJ/fHp6a7obuSBN2H1WyFufwPvAsH0jtXHAt3AJ7wEOnDTz54mA6A3MOOEVd8KMB+IqsTt0o2i6CHaB0Mh/uhD9A56a9kE/Hi8cV/jjo0/k2a8UHaXopeSo+AVNBfQc7/Sb0+FwJoyGXh8aDcDAN4DUjLwLOUmp7H6VBDcaDaCIsgFngKamPhbDEDr4YOqE6APfyNmjBmSlVsY8baPNe/8jo0NT6DaiPkdAEHkjO9YUwDuwbcmG+bkUnHpHvgu/zXMOpPAV3gafYL3ABOD3ngwOeAx65ptcnNRizNJjaufgo7LZT/C/Q8Zsw2cb/SWZvAzySyuLfkxlQbp+HoQUuhnrlovZFdQhc7S44d4hp3wXlX7eKlbRgNP1scqU2gymulvtax36KefRqu4YOgA/h3t4OXrPuTvG66dYuB9ZWRQC9ZhmI83kD3AZOjdKhT+F60fFe8MPUJ3SBGphB9RnAtsH0DyLcJrCcrPk/AAAAAElFTkSuQmCC\" data-n=\"mango-hot-favicon\"/></svg>",
};

export class MangoHotRank extends HotRankScript {
  fetch(ctx) { return new MgtvSite(ctx).mango(); }
}

const script = new MangoHotRank();

export const routes = [
  {
    "name": "芒果TV · 热搜榜",
    "path": "/mango/pc/suggest/v1",
    "url": "so.mgtv.com",
    "maintainers": ["findrss"],
    "example": "/mango/pc/suggest/v1",
    "parameters": {
      label: "查询参数：榜单分组，默认 热门内容；可选 热门内容、综艺、电视剧、电影、动漫"
    },
    "description": "读取芒果TV搜索热搜榜各分组，保留排名；?label=综艺 切换到综艺榜。",
    handler: ctx => script.run(ctx),
  }
];
