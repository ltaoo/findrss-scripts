import { ZhihuSite, rss_permissions as permissions } from "@findrss/sites/zhihu";
import { RSSScript } from "@findrss/core";

export const version = "1.1.1";

export const platform = {
  name: "知乎",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" data-n="zhihu-platform-icon"><defs data-n="zhihu-icon-defs-1"><linearGradient id="zhihu-bg" x1="0" y1="1" x2="1" y2="0" data-n="zhihu-icon-linearGradient-2"><stop stop-color="#06f" data-n="zhihu-icon-stop-3" /><stop offset=".3" stop-color="#06f" data-n="zhihu-icon-stop-4" /><stop offset="1" stop-color="#00a5ff" data-n="zhihu-icon-stop-5" /></linearGradient></defs><rect width="24" height="24" rx="4.5" fill="url(#zhihu-bg)" data-n="zhihu-icon-rect-6" /><path fill="#fff" d="M7.685 4.078c-.271.73-.5 1.434-.68 2.11h4.587c.545-.006.445 1.168.445 1.171H9.384a58.104 58.104 0 0 1-.112 3.797h2.712c.388.023.393 1.251.393 1.266H9.183a9.223 9.223 0 0 1-.408 2.102l.757-.604c.452.456 1.512 1.712 1.906 2.177.473.681.063 2.081.063 2.081l-2.794-3.382c-.653 2.518-1.845 3.607-1.845 3.607-.523.468-1.58.82-2.64.516 2.218-1.73 3.44-3.917 3.667-6.497H4.491c0-.015.197-1.243.806-1.266h2.71c.024-.32.086-3.254.086-3.797H6.598c-.136.406-.158.447-.268.753-.594 1.095-1.603 1.122-1.907 1.155.906-1.821 1.416-3.6 1.591-4.064.425-1.124 1.671-1.125 1.671-1.125zM13.078 6h6.377v11.33h-2.573l-2.184 1.373-.401-1.373h-1.219zm1.313 1.219v8.86h.623l.263.937 1.455-.938h1.456v-8.86z" data-n="zhihu-icon-path-7" /></svg>',
};

export { permissions };

export class ZhihuRSS extends RSSScript {
  constructor(...args) { super(); this.site_args = args; }
  fetch(ctx) { return new ZhihuSite(ctx).feed(...this.site_args); }
}

export const routes = [
  ["activities", "用户动态", "/people/:user", "/people/zhihu", "user"],
  [
    "answers",
    "用户回答",
    "/people/:user/answers",
    "/people/zhihu/answers",
    "user",
  ],
  [
    "zvideos",
    "用户视频",
    "/people/:user/zvideos",
    "/people/TonyVolcano/zvideos",
    "user",
  ],
  ["asks", "用户提问", "/people/:user/asks", "/people/zhihu/asks", "user"],
  ["posts", "用户文章", "/people/:user/posts", "/people/TonyVolcano/posts", "user"],
  [
    "column",
    "专栏",
    "/column/:column_id",
    "/column/googledevelopers",
    "column_id",
  ],
  ["pins", "用户想法", "/people/:user/pins", "/people/TonyVolcano/pins", "user"],
  [
    "collection",
    "收藏夹",
    "/collection/:collection_id",
    "/collection/26444956",
    "collection_id",
  ],
].map(([kind, name, path, example, parameter]) => {
  const script = new ZhihuRSS(kind);
  return {
    name: "知乎" + name,
    path: "/zhihu" + path,
    url: "www.zhihu.com",
    maintainers: [{ nickname: "findrss", url: "", avatar: "" }],
    example: "/zhihu" + example,
    example_name: {
      activities: "木子白", answers: "木子白", asks: "木子白",
      zvideos: "潇湘夜雨", posts: "潇湘夜雨", pins: "潇湘夜雨",
      column: "谷歌开发者社区", collection: "总有一天能用到的资料",
    }[kind],
    parameters: {
      [parameter]: {
        user: "用户主页 /people/ 后的标识",
        column_id: "专栏主页中的标识",
        collection_id: "收藏夹页面中的数字 ID",
      }[parameter],
      ...(kind === "activities" ? { limit: "动态数量，默认 20，最多 50" } : {}),
    },
    description:
      "读取最新一页" +
      name +
      (kind === "activities" ? "，默认 20 条，可通过 limit 调整至 50 条" : "") +
      "；Cookie 须由管理员确认后显式获取。",
    handler: (ctx) => script.run(ctx),
  };
});
