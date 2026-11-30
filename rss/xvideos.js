import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";

const origin = "https://www.xvideos.com";

export const platform = { name: "XVideos" };
export const version = "1.0.0";

// View 只渲染 Model 已解析的数据。
function render_item(item) {
  const escape = utils.escape_html;
  return '<p data-n="video-title">' + escape(item.title) + '</p>' +
    (item.duration ? '<p data-n="video-duration">时长：' + escape(item.duration) + '</p>' : '') +
    (item.image ? '<img data-n="video-cover" src="' + escape(item.image) +
      '" alt="' + escape(item.title) + '">' : '');
}

function is_challenge(value) {
  return /just a moment|attention required|age verification|verify your age|verify (?:your|you are)|age gate|年龄验证|年齡驗證|驗證您的|验证您的/i
    .test(String(value || ""));
}

export class XvideosPornstarRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const name = String(ctx.params?.name || "");
      const page = String(ctx.query?.page ?? "1");
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(name) || !/^[1-9]\d{0,3}$/.test(page)) {
        return Result.Err("演员标识必须是主页 /pornstars/ 后的字母、数字、下划线或连字符，page 必须是 1–9999 的整数", "INVALID_PARAMETER");
      }
      const profile = origin + "/pornstars/" + name;
      const headers = { Accept: "text/html", Referer: origin + "/", "Accept-Language": "en-US,en;q=0.9" };
      const profile_result = await utils.request_text(ctx, profile, { headers });
      if (profile_result.error) return profile_result;
      const parsed = utils.document_nodes(profile_result.data);
      if (parsed.error) return parsed;
      const root = parsed.data;
      if (is_challenge(utils.field(root, "title")) || utils.first(root, "#challenge-form")) {
        return Result.Err("XVideos 返回验证页，请稍后重试或更换网络环境", "UPSTREAM_AUTH_REQUIRED");
      }
      const actor = utils.field(root, ".with-aka .text-danger") || utils.field(root, ".with-aka strong");
      if (!actor) {
        return Result.Err("XVideos 缺少演员信息，请检查演员标识及页面结构", "UPSTREAM_INVALID_RESPONSE");
      }
      // 演员页的作品标签由页面脚本异步读取该 JSON 接口；页码从 0 开始。
      const list_link = origin + "/pornstars/" + name + "/videos/new/" + (Number(page) - 1);
      const fetched = await utils.request_text(ctx, list_link, {
        method: "POST",
        headers: {
          Accept: "application/json", Referer: profile,
          "X-Requested-With": "XMLHttpRequest", "Accept-Language": "en-US,en;q=0.9",
        },
      });
      if (fetched.error) return fetched;
      if (/^\s*</.test(fetched.data) && is_challenge(fetched.data)) {
        return Result.Err("XVideos 返回验证页，请稍后重试或更换网络环境", "UPSTREAM_AUTH_REQUIRED");
      }
      const payload_result = utils.parseJSON(fetched.data);
      if (payload_result.error) return payload_result;
      const payload = payload_result.data;
      if (!payload || payload.result !== true || !Array.isArray(payload.videos)) {
        return Result.Err("XVideos 作品列表结构已变化", "UPSTREAM_INVALID_RESPONSE");
      }
      const items = [];
      const seen = new Set();
      for (const video of payload.videos) {
        const video_id = String(video?.eid || "");
        // 接口标题带有 HTML 实体；u 可能是 /video.{id}/ 或统计跳转路径，末段都是作品 slug。
        const title = utils.decode_entities(String(video?.t ?? video?.tf ?? "").trim());
        const raw_link = String(video?.u || "");
        const slug = raw_link.split("/").pop();
        if (!/^[A-Za-z0-9]{5,32}$/.test(video_id) || !/^[A-Za-z0-9_.-]{1,500}$/.test(slug) || !title) {
          return Result.Err("XVideos 作品缺少有效链接、标识或标题", "UPSTREAM_INVALID_RESPONSE");
        }
        if (seen.has(video_id)) continue;
        seen.add(video_id);
        const image = utils.absolute_url(String(video?.i || ""), origin);
        if (image.error) return image;
        const duration = utils.decode_entities(String(video?.d || "").trim());
        const item = {
          id: "xvideos:video:" + video_id,
          title,
          link: origin + "/video." + video_id + "/" + slug,
          author: actor,
          image: image.data || undefined,
          description: title,
        };
        item.content = render_item({ ...item, duration });
        items.push(item);
      }
      return Result.Ok({
        id: "xvideos:pornstar:" + name,
        title: actor + " - XVideos 作品",
        link: profile, description: actor + " 的 XVideos 作品列表",
        language: "en", author: { name: actor, uri: profile },
        items,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

const script = new XvideosPornstarRSS();
export const routes = [{
  path: "/xvideos/pornstar/:name", name: "XVideos 演员作品",
  url: "www.xvideos.com", example: "/xvideos/pornstar/abella-danger",
  example_name: "Abella Danger",
  parameters: { name: "演员主页 https://www.xvideos.com/pornstars/ 后的标识", page: "作品页码，默认 1" },
  description: "读取演员最新作品的一页列表，?page=2 翻页；保留标题、封面、时长和官网链接。列表不提供绝对发布时间时不补造日期。",
  handler: ctx => script.run(ctx),
}];
