import { PixivSite } from "@findrss/sites/pixiv";
import { RSSScript } from "@findrss/core";

export const version = "1.0.1";

export const platform = {
  name: "Pixiv",
};

export class PixivUserIllustRSS extends RSSScript {
  fetch(ctx) { return new PixivSite(ctx).user_illust(); }
}

const script = new PixivUserIllustRSS();

export const route = {
  name: "Pixiv 用户插画",
  path: "/pixiv/users/:uid",
  url: "www.pixiv.net",
  maintainers: ["findrss"],
  example: "/pixiv/users/882569",
  example_name: "赤倉＠画集発売中",
  parameters: {
    uid: "用户主页 https://www.pixiv.net/users/ 后的数字 ID（/illustrations 列表页同属该用户）",
    limit: "查询参数：返回的最新作品数量，1–100，默认 30",
    full: "查询参数：默认读取多图作品的完整图集，false 或 0 时仅返回封面",
  },
  description:
    "读取 Pixiv 用户插画列表（/users/:uid 与 /users/:uid/illustrations），通过公开 AJAX 接口批量获取标题、封面、标签和发布时间；默认获取多图作品完整图集，添加 ?full=false 可仅返回封面。",
  handler: ctx => script.run(ctx),
};
