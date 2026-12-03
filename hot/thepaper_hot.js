/** HOT */
import { ThepaperSite, hot_category as category } from "@findrss/sites/thepaper";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 450;

// Favicon: https://www.thepaper.cn/favicon.ico
export const platform = {
  name: "澎湃新闻",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"thepaper-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAABVlBMVEUAAAAjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBUjGBVAnzxTAAAAcXRSTlMALLkcXOdMkfckPt9o7XZ0CARCoanvJg5szddQDGBuOCD1wwp8ZHqjEGbR1b14z/EatQI0RIMGKP2TFuM8mzrdInA2WOESgfkYx0a7SpflcumrLpUUTvtqKr8w86evUovry8liiZ+th0jTncGz2VYefu/podsAAAIiSURBVDjLfVL7WxJREB1K5JEZKgGaJOuiLKigiLCxKiKLPCXIWAhLTbLMnuf//6XZB4sffR/zy8ydOffemXOGaMIcT57SNJtxYnYqwAW3ZyrAi2dT6zSH53PzL3xGvPBfdXHJ/xK6BYiCoeWVV3ZlNfx6jV1EMMpYF4mi7DdswCafYhJRPLGF7R1jjEgSqV0bIM4zYi9NlN6HlzIHHuNSbPx5NqS/rN/MyW8Sxtt5BYdjwJHxdYijY5mDwglRMVV81H7Ee1ryx/JMgwooG0FO5fN2tUz7ZeunswrgkianTybVk+yq6KuWakCtLlYnCWqgSectVXUDzrdlV1vo8Djky7wbAS7wnrrcmtOvlKV1PWCeaFerxC1AFD2Weccb7CvRNipwm+N9gDYwAae4jFsBUvUa5K4FwEfriU/Aou7jEK4uRhLkeKBW1gQ0AePSNRTGQnX4zM1pjNQMaNC1PCyaYhYSZ0xd5WbMdFWAg9ejEfhsqs0qSbfCYEyE2EKfaAjxyAIcUDU0mO10bcQtayy1axQ2yu6QkfwC3I04/YpN+oZ7OoazBXkpkzOoZNlLFuAchZ78PU0LD81lQIPW07M/gJ82gC1M2evaL9n4ZYaTvzlULcCdPpwvuGf1iCTL72kDQsPuAaxH0yp36izWnxXc/I2MmtwGtrLU1/Ry+0pvcNi6fIiMiXBB9vJGc9tQ+npCGnarj1dG7N3rLqwqyfrkvv0DK+qSySkXbogAAAAASUVORK5CYII=\" data-n=\"thepaper-hot-favicon\"/></svg>",
};

export class ThepaperHotRank extends HotRankScript {
  fetch(ctx) { return new ThepaperSite(ctx).rank(); }
}

const script = new ThepaperHotRank();

export const route = {
  "name": "澎湃新闻 · 热榜",
  "path": "/thepaper/contentapi/wwwIndex/rightSidebar",
  "url": "www.thepaper.cn",
  "maintainers": ["findrss"],
  "example": "/thepaper/contentapi/wwwIndex/rightSidebar",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
