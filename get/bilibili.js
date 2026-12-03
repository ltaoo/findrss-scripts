import { BilibiliSite } from "@findrss/sites/bilibili";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {
  name: "哔哩哔哩",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" data-n="bilibili-platform-icon"><path fill="none" stroke="#00a1d6" stroke-linecap="round" stroke-width="3" d="m8 7-3-5m16 5 3-5" data-n="bilibili-icon-path-1" /><path fill="#00a1d6" d="M7 6h18a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V13a7 7 0 0 1 7-7Z" data-n="bilibili-icon-path-2" /><path fill="#fff" d="M6 10h20a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2Z" data-n="bilibili-icon-path-3" /><rect x="8" y="14" width="4" height="6" rx="2" fill="#00a1d6" data-n="bilibili-icon-rect-4" /><rect x="20" y="14" width="4" height="6" rx="2" fill="#00a1d6" data-n="bilibili-icon-rect-5" /></svg>',
};

export const permissions = {
  cookies: ["www.bilibili.com", "api.bilibili.com"].map((host, index) => ({
    id: "account_" + index, origin: "https://" + host, path_prefix: "/",
    names: ["SESSDATA", "bili_jct", "DedeUserID", "DedeUserID__ckMd5", "buvid3", "buvid4", "buvid_fp", "b_nut", "_uuid", "sid"],
    purpose: "读取用户授权的 B 站视频页面和播放地址，未提供 Cookie 时匿名提取公开视频",
  })),
};

class BilibiliGet extends GetScript {
  fetch(ctx) { return new BilibiliSite(ctx).get(); }
}

const script = new BilibiliGet();

export const route = {
  path: "/bilibili/get", name: "哔哩哔哩视频提取", url: "www.bilibili.com", maintainers: ["findrss"],
  example: "/bilibili/get?url=https%3A%2F%2Fwww.bilibili.com%2Fvideo%2FBV17x411w7KC%2F",
  example_name: "保加利亚妖王 AZIS 视频合辑 · P1",
  parameters: { url: "必填：B 站 BV/av 视频链接或 b23.tv 短链；视频链接可带 ?p=2 选择分 P，默认第 1 P" },
  cache: false,
  description: "先访问视频页，再获取所选分 P 的 DASH 视频、音频直链；兼容 durl 分段格式。返回的 items 包含下载所需请求头及音视频分离信息。可选已授权 Cookie，未提供时匿名提取；清晰度和可用性受账号、地区及风控限制。地址会过期，不合并或代理下载媒体，暂不支持番剧和课程。",
  handler: ctx => script.run(ctx),
};
