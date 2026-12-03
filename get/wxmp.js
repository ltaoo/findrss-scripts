import { WxmpSite } from "@findrss/sites/wxmp";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {
  name: "公众号",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" data-n="wxmp-platform-icon"><path fill="#1aad19" d="M16 2C7.7 2 1 7.8 1 15.5S7.7 29 16 29s15-5.8 15-13.5S24.3 2 16 2ZM6 24l-1 7 7-5C9.4 25.5 7.3 24.8 6 24Z" data-n="wxmp-icon-path-1" /><ellipse cx="9" cy="11.5" rx="1.5" ry="2" fill="#fff" data-n="wxmp-icon-ellipse-2" /><ellipse cx="23" cy="11.5" rx="1.5" ry="2" fill="#fff" data-n="wxmp-icon-ellipse-3" /></svg>',
};

class WxmpGet extends GetScript {
  fetch(ctx) { return new WxmpSite(ctx).get(); }
}

const script = new WxmpGet();

export const route = {
  path: "/wxmp/get", name: "公众号内容提取", url: "mp.weixin.qq.com", maintainers: ["findrss"],
  example: "/wxmp/get?url=https%3A%2F%2Fmp.weixin.qq.com%2Fs%2FSXyNocq1-K4WkFcI-0aD6w", example_name: "凤求凰 · 多图",
  parameters: { url: "必填：公众号文章短链接或保留 __biz、mid、idx、sn 等参数的完整链接" }, cache: false,
  description: "访问公众号页面，提取文章 HTML、正文图片、图集、实况图及页面公开的视频格式；保留有序列表和代码块。返回统一内容、账号、详情和可下载资源，媒体请求头随端点提供；删除、验证及受限内容会报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
