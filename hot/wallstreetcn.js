/** HOT */
import { WallstreetcnSite, hot_category as category } from "@findrss/sites/wallstreetcn";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.2";

export { category };

export const order = 490;

// Favicon: https://static.wscn.net/wscn/_static/favicon.png
export const platform = {
  name: "华尔街见闻",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"wallstreetcn-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAACAVBMVEUAAAAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePAUePATd/ARdvASd/Aog/FNmfRQm/Q5jfIWefATePAlgvG31frp8v5Rm/QYe/BXn/SOvviPvvhoqPW61/uw0voYevAwiPLD3fv////4+/9WnvRHlfPn8f1bofUigPEng/EmgvEXevAPdfBVnfT0+f7w9v5Ck/OUwvjL4fzH3/vZ6f1/tfcZe/AffvEdffEcffAgf/HA2/v+/v+fyPna6v18tPcafPDj7/01i/KGuffF3vvE3fuBt/dvrPb9/v/7/f/f7f3U5vyXw/g2i/LY6PyLvPgth/KcxvkQdvBjpfXq8/5JlvN/tvchf/GQv/jx9/5aoPQVefAae/C21fq82PsbfPA3jPL2+v5XnvQOdPBDk/Ps9P692fuMvfhGlfMOdfBFlPNrqvanzPmv0fqIu/fc6/2SwPiTwfgrhfFPmvTy+P48j/NkpvXN4vyKvPj+///X6PyRwPi82fuEuPcphPF6svZpqfXB2/v5/P9ElPP8/f/O4/yAtvfJ4PxaoPWz1PrV5/zv9v4/kfPl8P1lpvX6/P9fo/Wly/nT5vwRd/A+kPOpzfmBtvfI4Pzu9f5AkfNYn/R9tPet0PqmzPk0ivJEk/OjWvxIAAAAFXRSTlMAAAQvc7Pe9gM8nuP9HZHtO8hHLpBNmdCMAAACOElEQVQ4y4VT518TQRC9lEsuuSTU3dsgXETsMkBMJFZiQCkKGntFFBEsYEXEgoUoiooFGzbs9a909vY2BOUn78u2t1PezCgKhwPhdLlVj5cQr0d1u5z8RskCD5rPrweIjYDu92k5DNwGQ3lkGvJCwSwDN/kF5B8U5NsMXAo9ZAZ4Ci0G/z/9nRoGEwzLBvr/y364ZE5pmfAS5AQtJF9Mg4NF5pbPo+ImpCHBJ+OvmL8AsXBRePGSpRTBc/E5FKc/a3tZJQBUVddEl7NYOL6iFq/8TsWlW9Y5EitXAaxes3ZdjJTUJden8F53KW6uX6q+AbFhYyNAU3PLJsPc3NjaxlMJuBWV/49s2ZpO120j23cA7NzVxmh89x4Rp6pYGrC9+9D9/sSBJC4HCWk/1HHYEFooXms1juBLupMdBeg61m32HD9x0rQevIpIgJ1qBejtO33mLJw7f6H/YsdAu52aTSDdzWjiUlnFYNPlK1fZteQQkwThghjXbwBEb/bfGs7cvlPTMmJLiS7sQpkNd9HEvdH7Dx7CWGX0kSFLaqVpmRh4DPDk6fizLiQ+75HqqkIoXuShFwBjLwdfTaAUr2WIKFSRbu9ZBr++eUvfAbwflSGg1NliTX4oBxiOJPp6ISNT4MWaKnftR4BPkzT2+ctXGSIvt0MrlmF+q5ooZcT4/iMlDVgNk2052jn+E1uNxn/JCETLTTUtrf7NnVMZgWja3LZn8mtu288+OGL0iv8zerMPrz3+RTOO/x8JlYBlSoQRsgAAAABJRU5ErkJggg==\" data-n=\"wallstreetcn-hot-favicon\"/></svg>",
};

export class WallstreetcnHotRank extends HotRankScript {
  fetch(ctx) { return new WallstreetcnSite(ctx).rank(); }
}

export class WallstreetcnNewsHotRank extends HotRankScript {
  fetch(ctx) { return new WallstreetcnSite(ctx).news(); }
}

export class WallstreetcnQuickHotRank extends HotRankScript {
  fetch(ctx) { return new WallstreetcnSite(ctx).quick(); }
}

const hot_script = new WallstreetcnHotRank();

const news_script = new WallstreetcnNewsHotRank();

const quick_script = new WallstreetcnQuickHotRank();

export const routes = [
  {
    "name": "华尔街见闻 · 最热",
    "path": "/wallstreetcn/apiv1/content/articles/hot",
    "url": "wallstreetcn.com",
    "maintainers": ["findrss"],
    "example": "/wallstreetcn/apiv1/content/articles/hot",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => hot_script.run(ctx),
  },
  {
    "name": "华尔街见闻 · 最新",
    "path": "/wallstreetcn/apiv1/content/information-flow",
    "url": "wallstreetcn.com",
    "maintainers": ["findrss"],
    "example": "/wallstreetcn/apiv1/content/information-flow",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => news_script.run(ctx),
  },
  {
    "name": "华尔街见闻 · 快讯",
    "path": "/wallstreetcn/apiv1/content/lives",
    "url": "wallstreetcn.com",
    "maintainers": ["findrss"],
    "example": "/wallstreetcn/apiv1/content/lives",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => quick_script.run(ctx),
  }
];
