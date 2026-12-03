import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";

const origin = "https://www.eporner.com";

export const platform = { name: "Eporner" };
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

// 卡片内可能有封面、标题等多个链接，按路径前缀找到作品页。
function find_href(card, pattern) {
  for (const node of utils.select(card, "a[href]")) {
    if (pattern.test(node.attrs.href)) return node.attrs.href;
  }
  return "";
}

export class EpornerPornstarRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const name = String(ctx.params?.name || "");
      const page = String(ctx.query?.page ?? "1");
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(name) || !/^[1-9]\d{0,3}$/.test(page)) {
        return Result.Err("演员标识必须是主页 /pornstar/ 后的字母、数字、下划线或连字符，page 必须是 1–9999 的整数", "INVALID_PARAMETER");
      }
      // 第 1 页使用无页码地址，其余页使用 /pornstar/{slug}/{page}/。
      const list_link = origin + "/pornstar/" + name + "/" +
        (page === "1" ? "" : page + "/");
      const fetched = await utils.request_text(ctx, list_link, {
        headers: { Accept: "text/html", Referer: origin + "/", "Accept-Language": "en-US,en;q=0.9" },
      });
      if (fetched.error) return fetched;
      const parsed = utils.document_nodes(fetched.data);
      if (parsed.error) return parsed;
      const root = parsed.data;
      if (is_challenge(utils.field(root, "title")) || utils.first(root, "#challenge-form")) {
        return Result.Err("Eporner 返回验证页，请稍后重试或更换网络环境", "UPSTREAM_AUTH_REQUIRED");
      }
      const list = utils.first(root, "#vidresults");
      const actor = utils.field(root, "h1");
      if (!list || !actor) {
        return Result.Err("Eporner 缺少演员信息或作品列表，请检查演员标识及页面结构", "UPSTREAM_INVALID_RESPONSE");
      }
      const cards = utils.select(list, ".mb");
      if (!cards.length &&
          (utils.first(list, "a[href]") ||
           (utils.text_of(list) && !/no videos|no results|没有影片|沒有影片|暂无|暫無|empty/i.test(utils.text_of(list))))) {
        return Result.Err("Eporner 作品列表结构已变化", "UPSTREAM_INVALID_RESPONSE");
      }
      const canonical = utils.attribute(root, "link[rel=canonical]", "href");
      const canonical_result = utils.absolute_url(canonical, list_link);
      if (canonical_result.error) return canonical_result;
      const link = canonical_result.data || list_link;
      const items = [];
      const seen = new Set();
      for (const card of cards) {
        // 作品页有两种路径：/video-{id}/ 与 /hd-porn/{id}/。
        const href = find_href(card, /\/(?:video-|hd-porn\/)[A-Za-z0-9]+\//);
        const video_id = href.match(/\/(?:video-|hd-porn\/)([A-Za-z0-9]+)\//)?.[1];
        const title = utils.field(card, ".mbtit a") || utils.attribute(card, ".mbimg img", "alt");
        if (!video_id || !title || seen.has(video_id)) {
          if (!video_id || !title) {
            return Result.Err("Eporner 作品缺少有效链接或标题", "UPSTREAM_INVALID_RESPONSE");
          }
          continue;
        }
        seen.add(video_id);
        let raw_image = utils.attribute(card, ".mbimg img", "src") ||
          utils.attribute(card, ".mbimg img", "data-src");
        if (/^data:/i.test(raw_image)) raw_image = "";
        const image = utils.absolute_url(raw_image, link);
        if (image.error) return image;
        const item_link = utils.absolute_url(href, link);
        if (item_link.error) return item_link;
        if (!/^https?:\/\/(?:www\.)?eporner\.com\//i.test(item_link.data)) {
          return Result.Err("Eporner 作品链接不属于本站", "UPSTREAM_INVALID_RESPONSE");
        }
        const duration = utils.field(card, ".mbtim");
        const item = {
          id: "eporner:video:" + video_id,
          title,
          link: item_link.data,
          author: actor,
          image: image.data || undefined,
          description: title,
        };
        item.content = render_item({ ...item, duration });
        items.push(item);
      }
      return Result.Ok({
        id: "eporner:pornstar:" + name,
        title: actor + " - Eporner 作品",
        link, description: actor + " 的 Eporner 作品列表",
        language: "en", author: { name: actor, uri: link },
        items,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

const script = new EpornerPornstarRSS();
export const routes = [{
  path: "/eporner/pornstar/:name", name: "Eporner 演员作品",
  url: "www.eporner.com", example: "/eporner/pornstar/abella-danger",
  example_name: "Abella Danger",
  parameters: { name: "演员主页 https://www.eporner.com/pornstar/ 后的标识", page: "作品页码，默认 1" },
  description: "读取演员最新作品的一页列表，?page=2 翻页；保留标题、封面、时长和官网链接。列表不提供绝对发布时间时不补造日期。",
  handler: ctx => script.run(ctx),
}];
