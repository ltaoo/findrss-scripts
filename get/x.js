import { XSite } from "@findrss/sites/x";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {"name": "X", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"x-platform-icon\"><rect width=\"32\" height=\"32\" rx=\"8\" data-n=\"x-icon-rect-1\" /><path fill=\"#fff\" d=\"M7 7h5.2l4.2 5.6L22.3 7H25l-6.4 7.4L25.1 25h-5.2l-4.8-6.4L9.7 25H7l6.5-7.7z\" data-n=\"x-icon-path-2\" /></svg>"};

export const permissions = {"cookies": [{"id": "account_0", "origin": "https://x.com", "path_prefix": "/", "names": ["auth_token", "ct0", "twid", "guest_id", "kdt"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};

class Extractor extends GetScript {
  fetch(ctx) { return new XSite(ctx).get(); }
}

const script = new Extractor();

export const route = {
  path: "/x/get", name: "X内容提取", url: "x.com", maintainers: ["findrss"],
  example: "/x/get?url=https%3A%2F%2Fx.com%2Fjack%2Fstatus%2F20",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/x，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
