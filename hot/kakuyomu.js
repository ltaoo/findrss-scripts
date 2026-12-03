/** HOT */
import { KakuyomuSite, hot_category as category } from "@findrss/sites/kakuyomu";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.0";

export { category };

export const order = 670;

// Favicon: https://www.google.com/s2/favicons?domain=kakuyomu.jp&sz=32
export const platform = { name: "カクヨム", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"kakuyomu-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABKklEQVR4nGNUn3TKi4GBYSvDwABvpgG0HAS2ghwwoIBpoB3Agkvi69//ODVxMzPS3gFusrw4NR199oV2Dvj69z/Y8rnBmlg1/PnPwOC7+BLDlXc/qBISTAwDDFgIKdh47Q3D9ZeoQX7/40+qpQMWQgpAlk+9+ApFjBTLYYkZlx4WYg0i18c6QhzwUKNrGvj69z9Dgo4ow+ZYPTC2luLBmrVZaOUAuAWMgzwXMI06gGHUASPdASy4JEC13oA4gJuZEVzfg6pcalc8RDkABkD1PbkVD1UcwE2ir2ENGVUhTriYpjgP+Q4gB/hpijL4a4nQPxd8JSPoYYBRfdKp/9RyBKjul+JmJakhy8JAJQBKM6AcA0u86HK4AAu1HECMZYOyJGQaDA7wHkD7vQE6UVgB6JoIXgAAAABJRU5ErkJggg==\" data-n=\"kakuyomu-favicon\"/></svg>" };

export const tags = ["小说", "排行榜", "日语"];

export class KakuyomuHotRank extends HotRankScript {
  fetch(ctx) { return new KakuyomuSite(ctx).rank(); }
}

const script = new KakuyomuHotRank();

export const route = {
  name: "カクヨム · 小说排行榜", path: "/kakuyomu/rankings/:genre?/:period?", url: "kakuyomu.jp",
  maintainers: ["findrss"], example: "/kakuyomu/rankings/all/daily",
  parameters: { period: "daily（默认）、weekly、monthly、yearly、entire", genre: "all（默认）、fantasy、action、sf、love_story、romance、drama、horror、mystery、nonfiction、history、criticism、others", length: "查询参数：long 长篇（默认）、short 短篇、all 全部" },
  description: "读取官网第一页榜单，保留作品大整数 ID、明确排名及总星标数；星标不是榜单计算得分。",
  handler: ctx => script.run(ctx),
};
