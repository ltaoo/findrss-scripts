import { EpornerSite } from "@findrss/sites/eporner";
import { RSSScript } from "@findrss/core";

export const platform = { name: "Eporner" };

export const version = "1.0.0";

export class EpornerPornstarRSS extends RSSScript {
  fetch(ctx) { return new EpornerSite(ctx).pornstar(); }
}

const script = new EpornerPornstarRSS();

export const routes = [{
  path: "/eporner/pornstar/:name", name: "Eporner 演员作品",
  url: "www.eporner.com", example: "/eporner/pornstar/abella-danger",
  example_name: "Abella Danger",
  parameters: { name: "演员主页 https://www.eporner.com/pornstar/ 后的标识", page: "作品页码，默认 1" },
  description: "读取演员最新作品的一页列表，?page=2 翻页；保留标题、封面、时长和官网链接。列表不提供绝对发布时间时不补造日期。",
  handler: ctx => script.run(ctx),
}];
