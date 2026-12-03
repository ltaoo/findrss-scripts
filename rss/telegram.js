import { TelegramSite } from "@findrss/sites/telegram";
import { RSSScript } from "@findrss/core";

export const version = "1.1.0";

export const platform = {
  name: "Telegram",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" data-n="telegram-platform-icon"><circle cx="16" cy="16" r="15" fill="#29a9ea" data-n="telegram-icon-circle-1" /><path fill="#fff" d="m7 15.1 17.4-6.6c.9-.3 1.5.3 1.2 1.5l-3 13.5c-.2 1-.8 1.2-1.6.7l-4.6-3.4-2.2 2.1c-.2.2-.4.4-.8.4l.3-4.4 8.3-7.5c.4-.3-.1-.5-.6-.2l-10.3 6.5-4.4-1.4c-1-.3-1-1 .2-1.4Z" data-n="telegram-icon-path-2" /></svg>',
};

export class TelegramChannelRSS extends RSSScript {
  fetch(ctx) { return new TelegramSite(ctx).channel(); }
}

const script = new TelegramChannelRSS();

export const route = {
  name: "Telegram 公开频道",
  path: "/telegram/channel/:username",
  url: "t.me",
  maintainers: ["findrss"],
  example: "/telegram/channel/telegram",
  example_name: "Telegram News",
  parameters: {
    username: "公开频道用户名，@ 可省略",
    before: "历史页消息 ID，默认读取最新一页",
  },
  description:
    "读取公开频道 Web 预览，保留文本、照片、视频与发布时间；不需要 Bot Token。",
  handler: (ctx) => script.run(ctx),
};
