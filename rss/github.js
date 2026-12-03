import { GithubSite } from "@findrss/sites/github";
import { RSSScript } from "@findrss/core";

export const version = "1.0.0";

export const platform = {
  name: "GitHub",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" data-n="github-platform-icon"><path data-n="github-icon-mark" d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.8.1-.8.1-.8 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.2-3.2 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0C17.4 4.9 18.4 5.2 18.4 5.2c.7 1.7.3 2.9.2 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.4c0 .3.2.7.8.6A12 12 0 0 0 12 .3Z"/></svg>',
};

export class GithubReleasesRSS extends RSSScript {
  fetch(ctx) { return new GithubSite(ctx).releases(); }
}

const script = new GithubReleasesRSS();

export const routes = [
  {
    path: "/github/:org/:pro/release",
    name: "GitHub 发布列表",
    url: "github.com",
    maintainers: ["findrss"],
    example: "/github/ltaoo/wx_channels_download/release",
    example_name: "wx_channels_download",
    parameters: { org: "GitHub 用户或组织名", pro: "仓库名" },
    description:
      "读取公开仓库的 Releases Atom 订阅，保留版本标题、更新说明、链接和上游时间，无需 Cookie。",
    handler: (ctx) => script.run(ctx),
  },
];
