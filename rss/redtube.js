import { RedtubeSite, rss_image_hosts as image_hosts } from "@findrss/sites/redtube";
import { RSSScript } from "@findrss/core";

export const platform = { name: "RedTube" };

export const version = "1.0.0";

export class RedtubePornstarRSS extends RSSScript {
  fetch(ctx) { return new RedtubeSite(ctx).pornstar(); }
}

const script = new RedtubePornstarRSS();

export const routes = [{
  path: "/redtube/pornstar/:name", name: "RedTube 演员作品",
  url: "www.redtube.com", example: "/redtube/pornstar/abella-danger",
  example_name: "Abella Danger",
  parameters: { name: "演员主页 https://www.redtube.com/pornstar/ 后的标识", page: "作品页码，默认 1" },
  description: "读取演员最新作品的一页列表，?page=2 翻页；保留标题、封面、时长和官网链接。列表不提供绝对发布时间时不补造日期。",
  handler: ctx => script.run(ctx),
}, {
  public: true,
  path: "/img/redtube", name: "RedTube 图片代理",
  example_name: "Abella Danger 头像",
  allowed_hosts: image_hosts,
  example: "/img/redtube?url=" + encodeURIComponent("https://ei.phncdn.com/(m=bLWsSeKlbyaT)(mh=KNwqq1UM9OtdLjqG)c978394e-3783-4103-b2b3-13d7e89f424d.jpg"),
  parameters: { url: "RedTube 图片 CDN 的完整 HTTPS 地址" },
  description: "携带 RedTube Referer 获取头像和封面。",
  handler: ctx => new RedtubeSite(ctx).image_proxy(),
}];
