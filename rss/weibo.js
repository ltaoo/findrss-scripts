import { WeiboSite, rss_permissions as permissions } from "@findrss/sites/weibo";
import { RSSScript } from "@findrss/core";

export const version = "1.1.1";

export const platform = {
  name: "微博",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" data-n="weibo-platform-icon"><path fill="red" d="M1 18c-1-5 3-9 9-10 1-3 4-5 7-4 3 1 3 4 2 6 5 1 9 4 9 8 0 6-8 11-16 11C5 29 1 25 1 18Z" data-n="weibo-icon-path-1" /><path fill="#fff" d="M5 21c0-4 4-6 9-6s9 2 9 6-4 6-9 6-9-2-9-6Z" data-n="weibo-icon-path-2" /><circle cx="13" cy="21" r="3.2" data-n="weibo-icon-circle-3" /><circle cx="12" cy="20" r=".8" fill="#fff" data-n="weibo-icon-circle-4" /><path fill="none" stroke="#ff0" stroke-linecap="round" stroke-width="1.6" d="M22 9c3 1 5 3 6 6M23 6c4 1 7 4 8 8" data-n="weibo-icon-path-5" /></svg>',
};

export { permissions };

export class WeiboRSS extends RSSScript {
  fetch(ctx) { return new WeiboSite(ctx).feed(); }
}

const script = new WeiboRSS();

export const routes = [
  {
    path: "/weibo/u/:uid",
    name: "微博用户列表",
    url: "weibo.com",
    maintainers: ["findrss"],
    example: "/weibo/u/1992429663",
    example_name: "这是邱天",
    parameters: {
      uid: "微博用户 UID，例如 1992429663",
    },
    description:
      "使用域名匹配的登录 Cookie 获取用户主页微博列表，解析 HTML；新版应用壳回退到同域列表接口。",
    handler: (ctx) => script.run(ctx),
  },
  {
    public: true,
    path: "/img/weibo",
    name: "微博图片代理",
    example_name: "影视飓风MediaStorm 微博配图",
    allowed_hosts: [
      "wx1.sinaimg.cn",
      "wx2.sinaimg.cn",
      "wx3.sinaimg.cn",
      "wx4.sinaimg.cn",
      "ww1.sinaimg.cn",
      "ww2.sinaimg.cn",
      "ww3.sinaimg.cn",
      "ww4.sinaimg.cn",
      "tva1.sinaimg.cn",
      "tva2.sinaimg.cn",
      "tva3.sinaimg.cn",
      "tva4.sinaimg.cn",
      "tvax1.sinaimg.cn",
      "tvax2.sinaimg.cn",
      "tvax3.sinaimg.cn",
      "tvax4.sinaimg.cn",
      "face.t.sinajs.cn",
    ],
    example:
      "/img/weibo?url=https%3A%2F%2Fwx2.sinaimg.cn%2Forj480%2F3e49243bly1ij588hbsivj20zk0k07m6.jpg",
    parameters: {
      url: "微博图片 CDN 的完整 HTTPS 地址",
    },
    description: "",
    handler: ctx => new WeiboSite(ctx).proxy_img(),
  },
];
