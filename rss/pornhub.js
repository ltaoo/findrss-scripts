import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";

const origin = "https://www.pornhub.com";
const image_hosts = ["www.pornhub.com","ei.phncdn.com","ei.phprcdn.com","es.phncdn.com","pix-cdn77.phncdn.com"];

export const platform = { name: "Pornhub" };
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

export class PornhubPornstarRSS extends RSSScript {
  static proxy_image(ctx, url) {
    const https_url = String(url || "").replace(/^http:/i, "https:");
    const host = https_url.match(/^https:\/\/([^/:?#]+)(?::443)?\//i)?.[1];
    if (!host || !image_hosts.includes(host.toLowerCase())) return Result.Ok(url);
    if (!ctx.public_origin) {
      return Result.Err("Pornhub 图片代理需要配置 FINDRSS_HOSTNAME", "UPSTREAM_INVALID_RESPONSE");
    }
    return Result.Ok(ctx.public_origin + "/img/pornhub?url=" + encodeURIComponent(https_url));
  }

  async fetch(ctx) {
    try {
      const name = String(ctx.params?.name || "");
      const page = String(ctx.query?.page ?? "1");
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(name) || !/^[1-9]\d{0,3}$/.test(page)) {
        return Result.Err("演员标识必须是主页 /pornstar/ 后的字母、数字、下划线或连字符，page 必须是 1–9999 的整数", "INVALID_PARAMETER");
      }
      // shortcut: 只读取指定页的作品列表，不逐部请求详情。
      const link = origin + "/pornstar/" + name + "/videos" + (page === "1" ? "" : "?page=" + page);
      const fetched = await utils.request_text(ctx, link, {
        headers: { Accept: "text/html", Referer: origin + "/", "Accept-Language": "en-US,en;q=0.9" },
      });
      if (fetched.error) return fetched;
      const parsed = utils.document_nodes(fetched.data);
      if (parsed.error) return parsed;
      const root = parsed.data;
      const page_title = utils.field(root, "title");
      if (is_challenge(page_title) || utils.first(root, "#challenge-form")) {
        return Result.Err("Pornhub 返回验证页，请稍后重试或更换网络环境", "UPSTREAM_AUTH_REQUIRED");
      }
      const list = utils.first(root, "#mostRecentVideosSection");
      const actor = utils.field(root, "h1");
      if (!list || !actor) {
        return Result.Err("Pornhub 缺少演员信息或作品列表，请检查演员标识及页面结构", "UPSTREAM_INVALID_RESPONSE");
      }
      const cards = utils.select(list, "li.pcVideoListItem");
      if (!cards.length &&
          (utils.first(list, "a[href]") ||
           (utils.text_of(list) && !/no videos|no results|没有影片|沒有影片|暂无|暫無|empty/i.test(utils.text_of(list))))) {
        return Result.Err("Pornhub 作品列表结构已变化", "UPSTREAM_INVALID_RESPONSE");
      }
      const avatar_url = utils.attribute(root, "#getAvatar", "data-src") ||
        utils.attribute(root, "#getAvatar", "src");
      const avatar = utils.absolute_url(/^data:/i.test(avatar_url) ? "" : avatar_url, link);
      if (avatar.error) return avatar;
      const avatar_image = PornhubPornstarRSS.proxy_image(ctx, avatar.data);
      if (avatar_image.error) return avatar_image;
      const items = [];
      const seen = new Set();
      for (const card of cards) {
        const href = utils.attribute(card, ".phimage a", "href") ||
          utils.attribute(card, "a[href^='/view_video.php?viewkey=']", "href");
        const video_key = href.match(/[?&]viewkey=([A-Za-z0-9]+)/)?.[1];
        const title = utils.attribute(card, ".title a", "title") || utils.field(card, ".title a");
        if (!video_key || !title || seen.has(video_key)) {
          if (!video_key || !title) {
            return Result.Err("Pornhub 作品缺少有效链接或标题", "UPSTREAM_INVALID_RESPONSE");
          }
          continue;
        }
        seen.add(video_key);
        let raw_image = utils.attribute(card, "img", "data-image") ||
          utils.attribute(card, "img", "src");
        if (/^data:/i.test(raw_image)) raw_image = "";
        const image = utils.absolute_url(raw_image, link);
        if (image.error) return image;
        const cover = PornhubPornstarRSS.proxy_image(ctx, image.data);
        if (cover.error) return cover;
        const duration = utils.field(card, ".duration");
        const item = {
          id: "pornhub:video:" + video_key,
          title,
          link: origin + "/view_video.php?viewkey=" + video_key,
          author: actor,
          image: cover.data || undefined,
          description: title,
        };
        item.content = render_item({ ...item, duration });
        items.push(item);
      }
      return Result.Ok({
        id: "pornhub:pornstar:" + name,
        title: actor + " - Pornhub 作品",
        link, description: actor + " 的 Pornhub 作品列表",
        language: "en", author: { name: actor, uri: link },
        image: avatar_image.data || undefined,
        items,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

const script = new PornhubPornstarRSS();
export const routes = [{
  path: "/pornhub/pornstar/:name", name: "Pornhub 演员作品",
  url: "www.pornhub.com", example: "/pornhub/pornstar/abella-danger",
  example_name: "Abella Danger",
  parameters: { name: "演员主页 https://www.pornhub.com/pornstar/ 后的标识", page: "作品页码，默认 1" },
  description: "读取演员最新作品的一页列表，?page=2 翻页；保留标题、封面、时长和官网链接。列表不提供绝对发布时间时不补造日期。",
  handler: ctx => script.run(ctx),
}, {
  public: true,
  path: "/img/pornhub", name: "Pornhub 图片代理",
  example_name: "Abella Danger 头像",
  allowed_hosts: image_hosts,
  example: "/img/pornhub?url=" + encodeURIComponent("https://ei.phncdn.com/(m=bLWsSeKlbyaT)(mh=KNwqq1UM9OtdLjqG)c978394e-3783-4103-b2b3-13d7e89f424d.jpg"),
  parameters: { url: "Pornhub 图片 CDN 的完整 HTTPS 地址" },
  description: "携带 Pornhub Referer 获取头像和封面。",
  handler: ctx => ({ url: ctx.query.url, headers: { Referer: origin + "/" } }),
}];
