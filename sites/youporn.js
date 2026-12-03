import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";

// rss/youporn.js

const rss_origin = "https://www.youporn.com";

const rss_image_hosts = ["www.youporn.com","ei.phncdn.com","ea.ypncdn.com","fi1.ypncdn.com","fi1-ph.ypncdn.com","pix-cdn77.ypncdn.com"];

// View 只渲染 Model 已解析的数据。
function rss_render_item(item) {
  const escape = utils.escape_html;
  return '<p data-n="video-title">' + escape(item.title) + '</p>' +
    (item.duration ? '<p data-n="video-duration">时长：' + escape(item.duration) + '</p>' : '') +
    (item.image ? '<img data-n="video-cover" src="' + escape(item.image) +
      '" alt="' + escape(item.title) + '">' : '');
}

function rss_is_challenge(value) {
  return /just a moment|attention required|age verification|verify your age|verify (?:your|you are)|age gate|年龄验证|年齡驗證|驗證您的|验证您的/i
    .test(String(value || ""));
}

// 卡片内可能有封面、标题等多个链接，按路径前缀找到作品页。
function rss_find_href(card, pattern) {
  for (const node of utils.select(card, "a[href]")) {
    if (pattern.test(node.attrs.href)) return node.attrs.href;
  }
  return "";
}

class rss_YoupornPornstarRSS extends RSSScript {
  static proxy_image(ctx, url) {
    const https_url = String(url || "").replace(/^http:/i, "https:");
    const host = https_url.match(/^https:\/\/([^/:?#]+)(?::443)?\//i)?.[1];
    if (!host || !rss_image_hosts.includes(host.toLowerCase())) return Result.Ok(url);
    if (!ctx.public_origin) {
      return Result.Err("YouPorn 图片代理需要配置 FINDRSS_HOSTNAME", "UPSTREAM_INVALID_RESPONSE");
    }
    return Result.Ok(ctx.public_origin + "/img/youporn?url=" + encodeURIComponent(https_url));
  }

  async fetch(ctx) {
    try {
      const name = String(ctx.params?.name || "");
      const page = String(ctx.query?.page ?? "1");
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(name) || !/^[1-9]\d{0,3}$/.test(page)) {
        return Result.Err("演员标识必须是主页 /pornstar/ 后的字母、数字、下划线或连字符，page 必须是 1–9999 的整数", "INVALID_PARAMETER");
      }
      const link = rss_origin + "/pornstar/" + name + "/?page=" + page;
      const fetched = await utils.request_text(ctx, link, {
        headers: { Accept: "text/html", Referer: rss_origin + "/", "Accept-Language": "en-US,en;q=0.9" },
      });
      if (fetched.error) return fetched;
      const parsed = utils.document_nodes(fetched.data);
      if (parsed.error) return parsed;
      const root = parsed.data;
      if (rss_is_challenge(utils.field(root, "title")) || utils.first(root, "#challenge-form")) {
        return Result.Err("YouPorn 返回验证页，请稍后重试或更换网络环境", "UPSTREAM_AUTH_REQUIRED");
      }
      const list = utils.first(root, ".full-row-thumbs");
      const actor = utils.field(root, "h1");
      if (!list || !actor) {
        return Result.Err("YouPorn 缺少演员信息或作品列表，请检查演员标识及页面结构", "UPSTREAM_INVALID_RESPONSE");
      }
      const cards = utils.select(list, "article.video-box");
      if (!cards.length &&
          (utils.first(list, "a[href]") ||
           (utils.text_of(list) && !/no videos|no results|没有影片|沒有影片|暂无|暫無|empty/i.test(utils.text_of(list))))) {
        return Result.Err("YouPorn 作品列表结构已变化", "UPSTREAM_INVALID_RESPONSE");
      }
      const avatar_url = utils.attribute(root, ".avatar-wrapper img", "data-src") ||
        utils.attribute(root, ".avatar-wrapper img", "src");
      const avatar = utils.absolute_url(/^data:/i.test(avatar_url) ? "" : avatar_url, link);
      if (avatar.error) return avatar;
      const avatar_image = rss_YoupornPornstarRSS.proxy_image(ctx, avatar.data);
      if (avatar_image.error) return avatar_image;
      const items = [];
      const seen = new Set();
      for (const card of cards) {
        const href = rss_find_href(card, /\/watch\//);
        const video_id = href.match(/\/watch\/([A-Za-z0-9_-]{3,64})\/?/)?.[1];
        const title = utils.field(card, ".video-title-text") || utils.attribute(card, "a", "title");
        if (!video_id || !title || seen.has(video_id)) {
          if (!video_id || !title) {
            return Result.Err("YouPorn 作品缺少有效链接或标题", "UPSTREAM_INVALID_RESPONSE");
          }
          continue;
        }
        seen.add(video_id);
        let raw_image = utils.attribute(card, "img", "data-poster") ||
          utils.attribute(card, "img", "data-src") || utils.attribute(card, "img", "src");
        if (/^data:/i.test(raw_image)) raw_image = "";
        const image = utils.absolute_url(raw_image, link);
        if (image.error) return image;
        const cover = rss_YoupornPornstarRSS.proxy_image(ctx, image.data);
        if (cover.error) return cover;
        const duration = utils.field(card, ".video-duration");
        const item = {
          id: "youporn:video:" + video_id,
          title,
          link: rss_origin + "/watch/" + video_id + "/",
          author: actor,
          image: cover.data || undefined,
          description: title,
        };
        item.content = rss_render_item({ ...item, duration });
        items.push(item);
      }
      return Result.Ok({
        id: "youporn:pornstar:" + name,
        title: actor + " - YouPorn 作品",
        link, description: actor + " 的 YouPorn 作品列表",
        language: "en", author: { name: actor, uri: link },
        image: avatar_image.data || undefined,
        items,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

export class YoupornSite {
  constructor(ctx) { this.ctx = ctx; }
  pornstar() { return new rss_YoupornPornstarRSS().fetch(this.ctx); }
  image_proxy() { return (ctx => ({ url: ctx.query.url, headers: { Referer: rss_origin + "/" } }))(this.ctx); }
}

export { rss_image_hosts };
