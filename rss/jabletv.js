import { JabletvSite, rss_origin as origin } from "@findrss/sites/jabletv";
import { RSSScript } from "@findrss/core";

export const platform = { name: "Jable.TV" };

export const version = "1.1.0";

export const config_schema = {
  type: "object",
  properties: {
    use_cookies: {
      type: "boolean",
      title: "使用已授权的站点 Cookie",
      default: false,
      description: "可手动启用已同步 Cookie；Chrome 验证成功后，宿主自动保存并复用验证状态。",
    },
    user_agent: {
      type: "string", title: "Cookie 对应浏览器的 User-Agent",
      default: "Mozilla/5.0", minLength: 1, maxLength: 4096,
      description: "使用 cf_clearance 时填写取得该 Cookie 的浏览器 User-Agent。",
    },
  },
};

export const permissions = {
  cookies: [{
    id: "site", origin, path_prefix: "/",
    names: ["PHPSESSID", "cf_clearance", "__cf_bm"],
    purpose: "读取已通过站点验证的演员作品列表",
  }],
};

export class JabletvModelRSS extends RSSScript {
  fetch(ctx) { return new JabletvSite(ctx).model(); }
}

const script = new JabletvModelRSS();

export const routes = [{
  path: "/jabletv/models/:id", name: "Jable.TV 演员作品",
  url: "jable.tv", example: "/jabletv/models/e82b22cd3275fd0e569147d82fa1999d",
  example_name: "彩月七緒",
  parameters: { id: "演员主页 https://jable.tv/models/ 后的本站 ID" },
  description: "读取演员首页作品，保留标题、封面、时长和官网链接；列表不提供绝对发布时间时不补造日期。优先 HTTP 读取，验证时启用 BROWSER_ENABLED 回退浏览器；InstaBox 巡检支持 Python 浏览器验证，也可手动同步 Cookie 并配置对应 User-Agent。",
  handler: ctx => script.run(ctx),
}];
