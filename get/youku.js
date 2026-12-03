import { YoukuSite } from "@findrss/sites/youku";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {"name": "优酷", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"youku-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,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\" data-n=\"youku-favicon\"/></svg>"};

export const config_schema = {"type": "object", "additionalProperties": false, "properties": {"cookie": {"type": "string", "writeOnly": true, "title": "平台 Cookie", "description": "可选；仅向优酷官方元数据接口发送，不返回或发送到媒体 CDN"}}};

class Extractor extends GetScript {
  fetch(ctx) { return new YoukuSite(ctx).get(); }
}

const script = new Extractor();

export const route = {
  path: "/youku/get", name: "优酷内容提取", url: "youku.com", maintainers: ["findrss"],
  example: "/youku/get?url=https%3A%2F%2Fv.youku.com%2Fv_nextstage%2Fid_bcaa87c7834c46f99e7b.html",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/youku，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
