import { XSite, rss_permissions as permissions } from "@findrss/sites/x";
import { RSSScript } from "@findrss/core";

export const version = "1.1.2";

export const platform = {
  name: "X",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" data-n="x-platform-icon"><rect width="32" height="32" rx="8" data-n="x-icon-rect-1" /><path fill="#fff" d="M7 7h5.2l4.2 5.6L22.3 7H25l-6.4 7.4L25.1 25h-5.2l-4.8-6.4L9.7 25H7l6.5-7.7z" data-n="x-icon-path-2" /></svg>',
};

export { permissions };

export class XUserRSS extends RSSScript {
  fetch(ctx) { return new XSite(ctx).user(); }
}

const script = new XUserRSS();

export const route = {
  name: "X 用户作品",
  path: "/x/:username",
  url: "x.com",
  maintainers: ["findrss"],
  example: "/x/NTCGoK9jFQURsEu",
  example_name: "K- GIF Archive",
  parameters: {
    username: "账号主页中的用户名，@ 可省略",
  },
  description:
    "按用户名读取主页内嵌作品，旧版页面回退 UserTweets；仅获取上游返回的一页，可在后台同步 x.com 的 auth_token 与 ct0 Cookie。",
  handler: (ctx) => script.run(ctx),
};
