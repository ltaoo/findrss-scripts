/** HOT */
import { YoutubeSite, hot_category as category } from "@findrss/sites/youtube";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.1";

export { category };

export const order = 700;

export const platform = { name: "YouTube", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"youtube-platform-icon\"><rect width=\"32\" height=\"22\" y=\"5\" rx=\"5\" fill=\"#ff0033\" data-n=\"youtube-icon-rect-1\" /><path fill=\"#fff\" d=\"m13 12 8 4-8 5z\" data-n=\"youtube-icon-path-2\" /></svg>" };

export const tags = ["视频", "英语", "日语"];

export const config_schema = { type: "object", additionalProperties: false, required: ["api_key"], properties: {
  api_key: { type: "string", title: "YouTube Data API Key", description: "必填，需启用 YouTube Data API v3；密钥仅放请求头，不放 URL。", writeOnly: true, minLength: 1, maxLength: 256, pattern: "\\S" },
} };

export class YoutubeHotRank extends HotRankScript {
  fetch(ctx) { return new YoutubeSite(ctx).rank(); }
}

const script = new YoutubeHotRank();

export const route = {
  name: "YouTube · 热门视频", path: "/youtube/hot/:region?/:category?", url: "www.youtube.com",
  maintainers: ["findrss"], example: "/youtube/hot/US/0", parameters: { region: "US（默认）、JP、GB 等地区代码", category: "官方数字视频分类，默认 0；如 10 音乐、20 游戏" },
  description: "官方 videos.list mostPopular 前 50 条，需配置 API Key；当前榜单侧重音乐、电影和游戏，非已下线的旧 Trending 全站榜。保留累计播放数，无数字排名字段，rank 为 null。",
  handler: ctx => script.run(ctx),
};
