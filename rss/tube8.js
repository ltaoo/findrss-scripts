import { Tube8Site, rss_image_hosts as image_hosts } from "@findrss/sites/tube8";
import { RSSScript } from "@findrss/core";

export const platform = { name: "Tube8" };

export const version = "1.0.0";

export class Tube8PornstarRSS extends RSSScript {
  fetch(ctx) { return new Tube8Site(ctx).pornstar(); }
}

const script = new Tube8PornstarRSS();

export const routes = [{
  path: "/tube8/pornstar/:name", name: "Tube8 演员作品",
  url: "www.tube8.com", example: "/tube8/pornstar/abella-danger",
  example_name: "Abella Danger",
  parameters: { name: "演员主页 https://www.tube8.com/pornstar/ 后的标识", page: "作品页码，默认 1" },
  description: "读取演员最新作品的一页列表，?page=2 翻页；保留标题、封面、时长和官网链接。列表不提供绝对发布时间时不补造日期。",
  handler: ctx => script.run(ctx),
}, {
  public: true,
  path: "/img/tube8", name: "Tube8 图片代理",
  example_name: "Abella Danger 头像",
  allowed_hosts: image_hosts,
  example: "/img/tube8?url=" + encodeURIComponent("https://ei.phncdn.com/(m=bLWsSeKlbyaT)(mh=KNwqq1UM9OtdLjqG)c978394e-3783-4103-b2b3-13d7e89f424d.jpg"),
  parameters: { url: "Tube8 图片 CDN 的完整 HTTPS 地址" },
  description: "携带 Tube8 Referer 获取头像和封面。",
  handler: ctx => new Tube8Site(ctx).image_proxy(),
}];
