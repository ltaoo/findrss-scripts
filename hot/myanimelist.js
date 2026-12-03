/** HOT */
import { MyanimelistSite, hot_category as category } from "@findrss/sites/myanimelist";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.0";

export { category };

export const order = 890;

// Favicon: https://www.google.com/s2/favicons?domain=myanimelist.net&sz=32
export const platform = { name: "MyAnimeList", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"myanimelist-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAACoklEQVR4nO1WTUgUcRT/zex/HXdXbdO+UBI1QzZDqagQhMS+MOxDolsXO0hejI4VUkSylxSqQxcpEQ+BnaIP6BD0IdXBNDI9ZJZh+IXmstu4szuzxvtvs9uOuqu0sYfmBwvvvXm///vtmzdvRiir61xACiGmsrgpwOyA2QGzAwS21HLwKRpUbQEZkgXMIvAY+RQnn+I6KD4fDEELhReqzpmTVVhEAZnp0dwVCfApGhqOFqM4fy0ePh/Bi4EZpDMRBZvsOHPche9TPtzoHoLNKmLKp2L3liwcrtiMjTl2zu9+Ooy+EQ/amvbAKwdw9c77uCKYMeBVQjhUWYQd23NRe6AErhNd+DQXwMvOU8heY8PYuAfXuj7yvO6WauzbWxDDlySGBy09OHmklPsNt3rhWo2APyGlMdy9XAVNC/HiOqZ/BPC4dX+k+MXrz1Besp4X7x+ahNMafsUoARWJwBIl6EXoMBIUZomoqdrKzZsdb+Fu7off08SvK4qKueAwkvI27LjfxwvTz337VSRelhftxum6MsxMNEbFrRIsUcLZ5id8mjf8HjKC168tmz+vxLY96A/xwaZB1p+oVQl41DsNGxNQX1MYiX35Jkfub87OdsBmwUxPfcyc6Dh/rBBZGVaMTfjwenB2kQgxXnGbxHhxIpFNsNvTAEnEm74x3vYLjaWAg8Fhs0Y4Ouh626WDuHKuCpW78vi+MEIwfpLRYnHlZ8KZYcX4rB+jkzK/BU6HFUW5DnhlFe8+e1Bdvg7t7lo+hK33BrlPecT5OiGjYlt2ZDlR/MOIBz8VjdtxBegiCIIQJhvj1BGyaTkNjHrhtLNFHN3XYTwr7gywJYbFGCeb/ikVX4qz3BlJ/ShlKyzyzwQkA2JSTjEF/AVEpBiiKQD/u4BfjTDn5DlkX9EAAAAASUVORK5CYII=\" data-n=\"myanimelist-favicon\"/></svg>" };

export const tags = ["动漫", "漫画", "小说", "英语", "日语"];

export class MyanimelistHotRank extends HotRankScript {
  fetch(ctx) { return new MyanimelistSite(ctx).rank(); }
}

const script = new MyanimelistHotRank();

export const route = { name: "MyAnimeList · 动漫/轻小说榜", path: "/myanimelist/top/:type?", url: "myanimelist.net",
  maintainers: ["findrss"], example: "/myanimelist/top/anime", parameters: { type: "anime（默认）、manga、novels" },
  description: "官网评分榜第一页，保留明确名次和评分，封面来自页面；支持动画、漫画及轻小说。", handler: ctx => script.run(ctx) };
