// 改编自 https://github.com/DIYgod/RSSHub/blob/master/lib/routes/apple/apps.ts
import { AppleSite } from "@findrss/sites/apple";
import { RSSScript } from "@findrss/core";

export const version = "1.1.0";

export const platform = {
  name: "Apple",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 302 302" data-n="apple-platform-icon"><path fill="#666" d="M202.56,8.19C198.03,9.32 193.48,9.65 189.06,11.31C175.4,16.44 162.25,28.89 155.31,41.69C150.82,49.98 148.44,58.79 148.44,68.19C148.44,69.48 148.09,71.66 149.06,72.69C150.89,74.63 159.12,73.22 161.56,72.81C179.08,69.89 195.75,50.53 201.69,34.69C203.05,31.04 204.17,27.05 204.81,23.19C205.17,21.07 206.31,10.02 205.06,8.69C204.47,8.06 203.4,8.19 202.56,8.19Z" data-n="apple-icon-leaf"/><path fill="#666" d="M196.56,76.06C190.71,76.79 184.75,77.78 179.06,79.44C174.6,80.74 152.66,88.9 150.56,88.81C147.4,88.68 139.43,85.43 136.06,84.31C129.64,82.17 123.15,79.96 116.56,78.31C98.43,73.78 77.7,78.94 63.56,91.31C48.8,104.23 40.12,121.55 36.19,140.44C34.87,146.75 34.81,153.46 34.81,159.94C34.81,190.49 43.59,221.49 59.81,247.44C68.18,260.83 79.68,278.16 93.81,285.81C97.26,287.68 104.35,290.06 108.31,289.56C111.56,289.16 114.72,288.09 117.81,287.19C120.97,286.27 124.16,285.61 127.31,284.69C135.17,282.4 142.61,279.21 150.81,278.19C153.61,277.84 156.59,278.23 159.31,278.69C165.53,279.72 171.75,281.04 177.81,283.06C187.18,286.19 196.7,289.78 206.81,288.94C210.09,288.66 213.57,286.77 216.31,285.06C233.06,274.59 246.6,253.24 255.31,235.81C256.61,233.21 264.05,216.63 263.19,214.81C262.72,213.83 260.91,213.34 259.94,212.81C254.94,210.11 250.16,206.94 245.94,203.06C231.96,190.25 224.61,170.94 226.19,152.06C227.3,138.72 232.16,126.05 241.31,116.06C244,113.13 247.15,110.56 250.31,108.19C251.46,107.33 255.18,105.61 255.81,104.56C256.06,104.14 255.96,103.49 255.81,103.06C255.12,100.98 250.36,96.23 248.69,94.56C238.21,84.09 224.45,77.42 209.69,76.19C205.37,75.83 200.91,76.06 196.56,76.06Z" data-n="apple-icon-body"/></svg>',
};

export class AppleAppsRSS extends RSSScript {
  fetch(ctx) { return new AppleSite(ctx).apps(); }
}

const script = new AppleAppsRSS();

const app_route = {
  path: "/apple/apps/update/:country/:id/:platform?",
  name: "Apple App Store 应用更新",
  url: "apps.apple.com",
  maintainers: ["EkkoG", "nczitzk"],
  example: "/apple/apps/update/us/id408709785",
  example_name: "GarageBand",
  parameters: {
    country: "App Store 地区代码，例如 us、cn",
    id: "应用 ID，例如 id408709785，也可只填数字",
    limit: "查询参数：版本记录数，默认 100，范围 1–1000",
    platform:
      "可选：all（默认）、ios、macos、tvos，或接口的平台标识；不支持的平台回退为全部平台",
  },
  description:
    "订阅应用的各平台版本历史、发布时间和更新说明。支持 ?limit=100，范围 1–1000；地区和应用 ID 可从 App Store 链接获取。",
  handler: (ctx) => script.run(ctx),
};

export const routes = [
  app_route,
  {
    public: true,
    path: "/img/apple",
    name: "Apple 应用图片代理",
    example_name: "GarageBand 应用图标",
    allowed_hosts: [
      "is1-ssl.mzstatic.com",
      "is2-ssl.mzstatic.com",
      "is3-ssl.mzstatic.com",
      "is4-ssl.mzstatic.com",
      "is5-ssl.mzstatic.com",
    ],
    example:
      "/img/apple?url=https%3A%2F%2Fis1-ssl.mzstatic.com%2Fimage%2Fthumb%2FPurpleSource221%2Fv4%2F22%2F2f%2F5b%2F222f5bfa-879a-87d6-8842-6182e5e64f42%2FPlaceholder.mill%2F400x400bb.webp",
    parameters: { url: "Apple 图片 CDN 的完整 HTTPS 地址" },
    handler: ctx => new AppleSite(ctx).image_proxy(),
  },
];
