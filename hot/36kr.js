/** HOT */
import { Site36krSite, hot_category as category } from "@findrss/sites/site_36kr";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.3";

export { category };

export const order = 10;

// Favicon: https://www.36kr.com/favicon.ico
export const platform = {
  name: "36氪",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"36kr-quick-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAyVBMVEUAAAAwhf0whv0vhf3///8whf0vhf0whv0whv0whf0xhv1Alf8whv0whv0zjP8vhv0whv1Jkv8vhv0vhvw1jf8vhv0vhv1Vqv8vhf0xh/8zhv8whv0whfwvhfwwhf8xif8whvwvh/8whvwwhf0whvwxhv8vh/0vhf0yh/8vhv01h/8whfwwhf0whv0wiP8vhv0whvwyh/8xhv8vhf01iv8vhv0vhf0whf0whvwxhv8whf07if8vhf0xh/wwhf0wiP8whv0whvwvhfxuG9jBAAAAQnRSTlMAhvriAZv53/BrfgzqcBTy4QeNYR341wOdUyj8y6xFNL5Gte+7OWz9QugiyZmeOs7AMxX3GN3YlatU6w1xYtZPmsrwc20MAAAA9ElEQVQ4y72TaVvCMAyAyyEoGyAgoG4iiCIglwd4IKD5/z+KpGxpd+Tr8mF5m7591q2pUllELg9QCLh4VgIoxwQswXnAF8hQiQlgBMdFdh1ZqBBXlSjU6oiXDVloEraUKFy1kTpdWbgmulGicOsh+EoW7gh6snBPuW/Kg4ch1G3hkfITz4+eaWwJY0oTnp/SAUSEF0ouCzM9n2fBm+sCLEJhiYPV6xsLYfAm33HRh/UVHD1TXKs0wTfFTVz4/KLntyj8bO3DShF+g+PeCUKhEWmYpNCKtlxC2OtXm6a1Bf3XDyfmtrcFvDjeX8B8cXA3/yqjOAJzWVJ58cAFyAAAAABJRU5ErkJggg==\" data-n=\"36kr-quick-favicon\"/></svg>",
};

export const permissions = {
  cookies: [{
    id: "kr36",
    origin: "https://36kr.com",
    path_prefix: "/hot-list/renqi/",
    names: ["_wafchallengeid", "_waf_verification_proof"],
    purpose: "携带 36氪访问验证 Cookie 读取人气榜",
  }],
};

export class Source36krQuickHotRank extends HotRankScript {
  fetch(ctx) { return new Site36krSite(ctx).source36kr_quick(); }
}

export class Source36krRenqiHotRank extends HotRankScript {
  fetch(ctx) { return new Site36krSite(ctx).source36kr_renqi(); }
}

const quick_script = new Source36krQuickHotRank();

const renqi_script = new Source36krRenqiHotRank();

export const routes = [
  {
    "name": "36氪 · 快讯",
    "path": "/36kr/newsflashes",
    "url": "36kr.com",
    "maintainers": ["findrss"],
    "example": "/36kr/newsflashes",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => quick_script.run(ctx),
  },
  {
    "name": "36氪 · 人气榜",
    "path": "/36kr/hot-list/renqi",
    "url": "36kr.com",
    "maintainers": ["findrss"],
    "example": "/36kr/hot-list/renqi",
    "parameters": {},
    "description": "读取人气榜第一页，保留上游排名与热度；未知值为 null。需授权 36kr.com 验证 Cookie；遇到验证页请在浏览器完成验证后同步 Cookie。",
    handler: ctx => renqi_script.run(ctx),
  }
];
