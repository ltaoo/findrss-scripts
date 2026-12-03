/** HOT */
import { XueqiuHotstockSite, hot_category as category } from "@findrss/sites/xueqiu_hotstock";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 530;

// Favicon: https://xueqiu.com/favicon.ico
export const platform = {
  name: "雪球",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"xueqiu-hotstock-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAHMUlEQVRYw43Xe4xdVRUH4G+dc2fuvEqhlIAaUUqF6UNFiRpDatSgIRqjBgURTawGURAMiEbLTJ3QFh+YGkVEjY+YqDGgESRGiUYNAgIaIghtwRZQkbShxdZ2ptOZe8/yj3OmcztE6k5Ocu/ea6/3+q21w1HW6nVpup9WF8nAIJMHDbcKSzINS6UwXbJ723/sO+0YUk079Qj9J7H9+vif/ONoCrzv4nTvSZS1sDV4HVbgeAyhxCE8g8dwN+7U8a/o19VBwdYN8f8pMDqWiopuSWS9V06K7oiL8TkcexSdp/AP3Czd9NiUh04dZjCZDrYsUKRYePsNG6j6kNo4LumbGVZgWY/wCpPYh704gNnmbAijGBN+tGzYRRGGpwq2DDyHB0bH0zQGEOF5mT6BNfhF8pWoFbgKbTyErcEzWQtejOV4JV6FU3uMm8R3I2zKtOuMM7j/fh7dVItuHdYkaCfJ86TP4f0Nk5cGizuViaqytmxTds00eXakNR392bIKb8danIxhXJJpCFc/8KBdh6YWeGDFeEpkGonwBXxkQXgO4fqsbIyWfe2TeOCjR6bQ6FiKpApa/Ypq1muSMZzT8Ori610+U6TJwLaNoVh+WepOceAOIlyAD/RceLqJdxuXRuHqnLVoZierrj3SB9s2hhP7eGQv3Y4q+WOkS3BTw6PE2pLzywGiw5kfTsXMLsoRRl5nNS5vkkgT+/fg183/QVwWpbFq1uLqEGfccGQIfj8RVh5Hf9a+Sf6OT+P2hmQEl1fTVlb9vOJbFIOn0ZlR4jysagifkDap/DbClfhNsz+Aj0XpquwanN7JqokjM+FgMFNHpi8ZyfD3YCP+2ZC8THhXdBV3jlFEULa8AOc2Qa3w3ZnCn6OkYotwWY8SQ7hcOLeqKMt68/T16eQvpXZScEIyFuEHkd7Wf8i9+F4Ts8B5UXi+mE+01+LFze/tmX7erlTHVhRJpm24An9oaI7BhWXp+Nmm+qdGGNpLsrRKn8W6phoumWkblG7Bjub+KVnLVEyPgLN6Yn9fq2uL5J5WrXLWWflQci3+09CtyLQ8Ey9Nw/sRlgYbcHFPiW/Plplu5SHc1+PFs6YXUQzsc4waZKhB5f5uy2wGJsK2Bjqr+vyBHgUWNZ+V70TleKzHh3qE3xps1jFTljVv84i5fGjSokJhqbqxwDS2z5UVnD6WspEedRMaaWgnm0+ySOGzavzoa85/hiuTx3sA5W+NDFiSlROKprzmULqTdVc7vDJp1TW1HJ8y3w/+luGxqqY5Hx9shCdukz6Jx0rzaJHpGTW+wGCmwZYjO+Lh3yvG8zAaZTpV2Iw391j/wzLtSk5M3quGXPildGWwo1uxrcH80fGFwF2vljDV45YyWDKnSaPqMuE6vK0nT75ThZuy5rks6kYEe6UvCts7FcWCZh9hiRoR4WCEqZbwtLSn2RzAS+aSLupy2awupznh35CuKTjQ+GtYHrb+QIZHA1HwyIZnWb+8J9x7pN3F7Kz95uuzD2dmqW+2xpRP9Ajv4Du4Rtiz7cI6PzLtV88D1Pjw8rmkGx1P3p0yyFI/zuxJ0h1DI/YXfXXB3KWeZODV0bWqrC8s7xH+zWRc2j25CKMhkkg7sGVOgWBdxepowvims5tQdK1UzwpzOXTX5IE5JAx343FzMecd7Zap4Abcgk0RJoLdU8cy1NjbHqBKu/FD7G/ur8GXI4xWwZNPMtNVRO3JUxuaJzLdk2hJouOpbLkZK9VKrZ2dcftsx239pd9lmC7o9AfbrprPrE6Hojbhp+ox7Ao1yp0tXV+Ej1dpS194tXpAKdRV+RPhqUCxZhNVn0q6GQ82vE/GeF/LizIcQOdAMrmgkh6eCAMnEaWDWbkOX+upqLMzbRbeqO4LL2r2/xrcHHSHhynuv4hihqJtC77ak1Dn4PNzFwfx6NO8fkH7/culFG2Kln3ZsbFR4mBz/Kbgx3hLT+y/urXt4QLT0w3wjI7VE0RVGS4K1+LSpl4Tv5I2FtzToYqmoT6ysbfI0xk3Mr2TnLU4CuPCx9ST1Nzq4sYIn85mJNu6IeaRb/n61KoITsywST2azYHGP9T9/NZu18NlWQ+lC1fV0l9UdGa1W6UJfLRxXoXvY10Rdu7dx1NfWTAVl8kJXZ5u2RXp6qwRcq26+ZyMcfUM8Cd1V9se7M3QJy3BiqJjNQ61Sl9Kron63fBW3JFpc4SdL34h27vzSj/7vfTJNNqmYLiqh9TLsXoBbadJtm6zXzaWzmHQdV0+U1SKCCPCZKaZPXvYfeNRXkYrBxgsyDD56FO+jQvUQ8ZW82DVajyzWI1+wz28/p3s2NdWKczi35iJYOnSZ4ftfz5OV6xPRdA0lTIrLxDOUk9Pp6ib1kDjhSnsUb+W7qjSHWVlasuZOPe537/PebpqIrXbTPW8ZJaewK5dFhdhacFAhm4w2Q17htqmpg+SQV+Xg/3smHhuBf4Le1u0KpRtK6cAAAAASUVORK5CYII=\" data-n=\"xueqiu-hotstock-favicon\"/></svg>",
};

export const permissions = {
  "cookies": [{
    "id": "xueqiu",
    "origin": "https://stock.xueqiu.com",
    "path_prefix": "/v5/stock/hot_stock/",
    "names": ["xq_a_token", "xq_r_token", "u"],
    "purpose": "读取雪球热门股票列表"
  }]
};

export class XueqiuHotstockHotRank extends HotRankScript {
  fetch(ctx) { return new XueqiuHotstockSite(ctx).rank(); }
}

const script = new XueqiuHotstockHotRank();

export const route = {
  "name": "雪球 · 热门股票",
  "path": "/xueqiu/v5/stock/hot_stock/list.json",
  "url": "xueqiu.com",
  "maintainers": ["findrss"],
  "example": "/xueqiu/v5/stock/hot_stock/list.json",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
