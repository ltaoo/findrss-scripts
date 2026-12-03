/** HOT */
import { NiconicoSite, hot_category as category } from "@findrss/sites/niconico";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.0";

export { category };

export const order = 730;

// Favicon: https://www.google.com/s2/favicons?domain=www.nicovideo.jp&sz=32
export const platform = { name: "ニコニコ動画", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"niconico-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAB9ElEQVR4nO1Xv2sUQRj9vhmWaBoJqTyIhZjZHS5XyNr5B1hqqU1SJUQbS+2MnRZpFbXSRkstLWKRxggGq+P25sQqYCVa+YPbuSffMQdHkJ1TMWuxr9j5wXvfezPswAxTBMaY00R0SWv9tNfrfaQZYK096b2/QkTPnXMfqrgqVgzAfQDbZVnuWWuXZzBfLsvyjWgA3IvxVYzAzK9D95T3ftdau1JhviIcIloK2r1ofYoAABtjZCWboegnpdSFoij2p3lZluWj0eglgMXxypR6UBTFVWbG3+4ABoOBFNoOgRa996/SND0/4Uhf5ibmwu33+5sx8zGXfgPGmC0At8LwKzNfDKFeENF8ML/tnNuatSbLp91unxkOhzfEI7YrAM4R0bEw/BHaudB+Z+a3Ec8REbkkSe52u933HI5MF8ACHSGY+bPWuq2895eP2lwgnuKtJkemJixFT8G/hmoCUBOgZqgmADUBaoZqAlAT4D8IcFCj/4Fi5mdyP6vB/MvYW3pZlhnv/U1mllvxeA7AcSI6e1jFzPtTt+HDmAOQ/2L+HTN/C30AcFrrO0VRuMp3gTHmMYDVKfNHzrmNiOYhgPUpzRPn3Nof/YRJkqwzs7z1pNBOq9W6VsUXCEe4QbMrNWKaSnQ6nYU0Ta/neX5iVo1wRSPaGPknon/D6UfiaEYAAAAASUVORK5CYII=\" data-n=\"niconico-favicon\"/></svg>" };

export const tags = ["视频", "排行榜", "日语"];

export class NiconicoHotRank extends HotRankScript {
  fetch(ctx) { return new NiconicoSite(ctx).rank(); }
}

const script = new NiconicoHotRank();

export const route = { name: "ニコニコ動画 · 综合排行榜", path: "/niconico/ranking", url: "www.nicovideo.jp",
  maintainers: ["findrss"], example: "/niconico/ranking", parameters: {},
  description: "读取官网 server-response 中的综合 Teiban 榜，保留上游顺序和播放数；数据无显式数字排名字段，rank 为 null。", handler: ctx => script.run(ctx) };
