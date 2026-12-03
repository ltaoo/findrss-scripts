import { JavbusSite, rss_origin as origin } from "@findrss/sites/javbus";
import { RSSScript } from "@findrss/core";

// Favicon: https://www.javbus.com/favicon.ico
// 保留原图像素网格，确保颜色、透明度和轮廓与上游一致。
export const platform = {
  name: "JavBus",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 16 16" shape-rendering="crispEdges" data-n="javbus-platform-icon"><path fill="#cc0000" fill-opacity="0.3372549" d="M0 0h1v1h-1ZM15 0h1v1h-1ZM0 15h1v1h-1ZM15 15h1v1h-1Z" data-n="javbus-favicon-color-cc000056"/><path fill="#cc0000" fill-opacity="0.85882353" d="M1 0h1v1h-1ZM14 0h1v1h-1ZM0 1h1v1h-1ZM15 1h1v1h-1ZM0 14h1v1h-1ZM15 14h1v1h-1ZM1 15h1v1h-1ZM14 15h1v1h-1Z" data-n="javbus-favicon-color-cc0000db"/><path fill="#cc0000" d="M2 0h12v1h-12ZM1 1h14v1h-14ZM0 2h8v1h-8ZM10 2h6v1h-6ZM0 3h7v5h-7ZM11 3h5v1h-5ZM12 4h4v6h-4ZM0 8h4v1h-4ZM5 8h2v1h-2ZM0 9h3v3h-3ZM11 10h5v2h-5ZM0 12h4v1h-4ZM10 12h6v1h-6ZM0 13h5v1h-5ZM6 13h1v1h-1ZM9 13h7v1h-7ZM1 14h14v1h-14ZM2 15h12v1h-12Z" data-n="javbus-favicon-color-cc0000ff"/><path fill="#cb0000" d="M8 2h2v1h-2ZM11 4h1v6h-1ZM4 8h1v1h-1ZM3 11h1v1h-1ZM5 13h1v1h-1ZM8 13h1v1h-1Z" data-n="javbus-favicon-color-cb0000ff"/><path fill="#cd0404" d="M7 3h1v1h-1ZM4 12h1v1h-1Z" data-n="javbus-favicon-color-cd0404ff"/><path fill="#d94040" d="M8 3h1v1h-1Z" data-n="javbus-favicon-color-d94040ff"/><path fill="#dc5050" d="M9 3h1v1h-1Z" data-n="javbus-favicon-color-dc5050ff"/><path fill="#cf1010" d="M10 3h1v1h-1Z" data-n="javbus-favicon-color-cf1010ff"/><path fill="#cf0d0d" d="M7 4h1v5h-1Z" data-n="javbus-favicon-color-cf0d0dff"/><path fill="#f1baba" d="M8 4h1v1h-1Z" data-n="javbus-favicon-color-f1babaff"/><path fill="#fae8e8" d="M9 4h1v1h-1Z" data-n="javbus-favicon-color-fae8e8ff"/><path fill="#d52f2f" d="M10 4h1v1h-1Z" data-n="javbus-favicon-color-d52f2fff"/><path fill="#f2bebe" d="M8 5h1v4h-1Z" data-n="javbus-favicon-color-f2bebeff"/><path fill="#fbeded" d="M9 5h1v3h-1ZM9 9h1v1h-1Z" data-n="javbus-favicon-color-fbededff"/><path fill="#d63030" d="M10 5h1v4h-1Z" data-n="javbus-favicon-color-d63030ff"/><path fill="#fceded" d="M9 8h1v1h-1Z" data-n="javbus-favicon-color-fcededff"/><path fill="#cc0202" d="M3 9h1v1h-1Z" data-n="javbus-favicon-color-cc0202ff"/><path fill="#db4a4a" d="M4 9h1v1h-1Z" data-n="javbus-favicon-color-db4a4aff"/><path fill="#e67f7f" d="M5 9h1v1h-1Z" data-n="javbus-favicon-color-e67f7fff"/><path fill="#d42828" d="M6 9h1v1h-1Z" data-n="javbus-favicon-color-d42828ff"/><path fill="#ce0c0c" d="M7 9h1v1h-1Z" data-n="javbus-favicon-color-ce0c0cff"/><path fill="#f2bfbf" d="M8 9h1v1h-1Z" data-n="javbus-favicon-color-f2bfbfff"/><path fill="#d52e2e" d="M10 9h1v1h-1Z" data-n="javbus-favicon-color-d52e2eff"/><path fill="#cc0101" d="M3 10h1v1h-1ZM7 13h1v1h-1Z" data-n="javbus-favicon-color-cc0101ff"/><path fill="#ea9898" d="M4 10h1v1h-1Z" data-n="javbus-favicon-color-ea9898ff"/><path fill="#ffffff" d="M5 10h1v1h-1Z" data-n="javbus-favicon-color-ffffffff"/><path fill="#e88b8b" d="M6 10h1v1h-1Z" data-n="javbus-favicon-color-e88b8bff"/><path fill="#db4b4b" d="M7 10h1v1h-1Z" data-n="javbus-favicon-color-db4b4bff"/><path fill="#f9e1e1" d="M8 10h1v1h-1Z" data-n="javbus-favicon-color-f9e1e1ff"/><path fill="#f8dcdc" d="M9 10h1v1h-1Z" data-n="javbus-favicon-color-f8dcdcff"/><path fill="#d21d1d" d="M10 10h1v1h-1Z" data-n="javbus-favicon-color-d21d1dff"/><path fill="#da4848" d="M4 11h1v1h-1Z" data-n="javbus-favicon-color-da4848ff"/><path fill="#fbeaea" d="M5 11h1v1h-1Z" data-n="javbus-favicon-color-fbeaeaff"/><path fill="#fefcfc" d="M6 11h1v1h-1Z" data-n="javbus-favicon-color-fefcfcff"/><path fill="#fdf6f6" d="M7 11h1v1h-1Z" data-n="javbus-favicon-color-fdf6f6ff"/><path fill="#fefafa" d="M8 11h1v1h-1Z" data-n="javbus-favicon-color-fefafaff"/><path fill="#e78888" d="M9 11h1v1h-1Z" data-n="javbus-favicon-color-e78888ff"/><path fill="#cd0505" d="M10 11h1v1h-1Z" data-n="javbus-favicon-color-cd0505ff"/><path fill="#da4545" d="M5 12h1v1h-1Z" data-n="javbus-favicon-color-da4545ff"/><path fill="#e78989" d="M6 12h1v1h-1Z" data-n="javbus-favicon-color-e78989ff"/><path fill="#e99191" d="M7 12h1v1h-1Z" data-n="javbus-favicon-color-e99191ff"/><path fill="#df5e5e" d="M8 12h1v1h-1Z" data-n="javbus-favicon-color-df5e5eff"/><path fill="#cf0f0f" d="M9 12h1v1h-1Z" data-n="javbus-favicon-color-cf0f0fff"/></svg>',
};

export const version = "1.0.0";

export const config_schema = {
    type: "object",
    properties: {
        use_cookies: {
            type: "boolean",
            title: "使用已授权的站点 Cookie",
            default: false,
            description:
                "可导入社区公开的 dv=1; existmag=all; age=verified，确认本站 Cookie 权限后启用。",
        },
    },
};

export const permissions = {
    cookies: [
        {
            id: "site",
            origin,
            path_prefix: "/",
            names: [
                "PHPSESSID",
                "cf_clearance",
                "__cf_bm",
                "age",
                "dv",
                "existmag",
            ],
            purpose: "读取已通过站点验证的演员作品列表",
        },
    ],
};

export class JavbusActorRSS extends RSSScript {
  fetch(ctx) { return new JavbusSite(ctx).actor(); }
}

const script = new JavbusActorRSS();

export const routes = [
    {
        path: "/javbus/star/:id",
        name: "JavBus 演员作品",
        url: origin.replace("https://", ""),
        example: "/javbus/star/2jv",
        example_name: "波多野結衣",
        parameters: { id: "演员主页 /star/ 后的本站 ID，各站 ID 不通用" },
        description:
            "读取演员一页作品，?page=2 翻页；保留番号、标题、封面和发行日期。不提供日期时不补造时间。JavBus 列表遵循本站 Cookie 的磁力筛选设置。",
        handler: (ctx) => script.run(ctx),
    },
    {
        public: true,
        path: "/img/javbus",
        name: "JavBus 图片代理",
        example_name: "波多野結衣头像",
        allowed_hosts: [origin.replace("https://", "")],
        example:
            "/img/javbus?url=" + encodeURIComponent(origin + "/pics/actress/2jv_a.jpg"),
        parameters: { url: "JavBus 图片的完整 HTTPS 地址" },
        description: "携带 JavBus Referer 获取头像和封面。",
        handler: ctx => new JavbusSite(ctx).image_proxy(),
    },
];
