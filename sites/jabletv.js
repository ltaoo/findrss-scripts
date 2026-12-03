import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";

// rss/jabletv.js

const rss_origin = "https://jable.tv";

function rss_render_item(item, duration) {
  const escape = utils.escape_html;
  return '<p data-n="video-title">' + escape(item.title) + '</p>' +
    (duration ? '<p data-n="video-duration">时长：' + escape(duration) + '</p>' : '') +
    (item.image ? '<img data-n="video-cover" src="' + escape(item.image) +
      '" alt="' + escape(item.title) + '">' : '');
}

class rss_JabletvModelRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const id = String(ctx.params?.id || "");
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
        return Result.Err("演员 ID 必须是主页 /models/ 后的字母、数字、下划线或连字符", "INVALID_PARAMETER");
      }
      const link = rss_origin + "/models/" + id + "/";
      const options = { headers: {
        Accept: "text/html", Referer: rss_origin + "/", "User-Agent": ctx.config?.user_agent || "Mozilla/5.0",
      } };
      if (ctx.config?.use_cookies) {
        const acquired = await ctx.cookies.get("site");
        if (acquired.error) return acquired;
        options.cookies = acquired.data;
      }
      const fetched = await utils.request_text(ctx, link, options);
      let parsed = fetched.error ? fetched : utils.document_nodes(fetched.data);
      if (ctx.env?.BROWSER_ENABLED && (["UPSTREAM_ACCESS_DENIED", "UPSTREAM_AUTH_REQUIRED", "SCRIPT_COOKIE_PERMISSION_REQUIRED", "COOKIE_REQUIRED"].includes(parsed.code) ||
          (!parsed.error && rss_JabletvModelRSS.requires_verification(parsed.data)))) {
        ctx.log("Jable.TV 访问验证，改用浏览器读取", { url: link });
        const rendered = await rss_JabletvModelRSS.navigate(ctx, link, {
          selector: "#list_videos_common_videos_list", wait_ms: 0,
        });
        if (rendered.error) return rendered;
        parsed = utils.document_nodes(rendered.data);
      }
      if (parsed.error) return parsed;
      const root = parsed.data;
      const page_title = utils.field(root, "title");
      if (rss_JabletvModelRSS.requires_verification(root)) {
        return Result.Err("Jable.TV 仍需完成访问验证，请启用 BROWSER_ENABLED 或同步有效 Cookie 并启用 use_cookies", "UPSTREAM_AUTH_REQUIRED");
      }
      // HAR 没有响应正文；卡片选择器参考 RSSHub 的 Jable 解析器。
      // 只读取演员列表区域，避免混入页面其他推荐作品。
      const list = utils.first(root, "#list_videos_common_videos_list");
      const actor = page_title.match(/^(.+?)\s+出演的AV/)?.[1]?.trim();
      if (!list || !actor) {
        return Result.Err("Jable.TV 缺少演员信息或作品列表，请检查演员 ID 及站点验证状态", "UPSTREAM_INVALID_RESPONSE");
      }
      const cards = utils.select(list, ".video-img-box");
      if (!cards.length && (utils.first(list, "a[href]") ||
          (utils.text_of(list) && !/没有影片|沒有影片|没有视频|沒有視頻|暂无|暫無|空的列表|no videos|no results/i.test(utils.text_of(list))))) {
        return Result.Err("Jable.TV 作品列表结构已变化", "UPSTREAM_INVALID_RESPONSE");
      }
      const items = [];
      for (const card of cards) {
        const title_link = utils.first(card, ".detail h6.title a");
        const title = utils.text_of(title_link);
        const resolved = utils.absolute_url(title_link?.attrs.href, link);
        if (resolved.error) return resolved;
        const path = resolved.data.startsWith(rss_origin + "/") ? resolved.data.slice(rss_origin.length) : "";
        const video_id = path.match(/^\/videos\/([A-Za-z0-9_-]+)\/?(?:[?#].*)?$/)?.[1];
        if (!video_id || !title) {
          return Result.Err("Jable.TV 作品缺少有效链接或标题", "UPSTREAM_INVALID_RESPONSE");
        }
        const image = utils.absolute_url(utils.attribute(card, "img", "data-src") ||
          utils.attribute(card, "img", "src"), link);
        if (image.error) return image;
        const duration = utils.select(card, ".label").map(node => utils.text_of(node))
          .find(value => /^\d{1,2}:\d{2}(?::\d{2})?$/.test(value));
        const item = {
          id: "jabletv:video:" + video_id,
          title, link: rss_origin + "/videos/" + video_id + "/",
          author: actor, image: image.data || undefined,
          description: title,
        };
        // 列表未提供绝对发布时间，不将相对时间或采集时间当作发布时间。
        item.content = rss_render_item(item, duration);
        items.push(item);
      }
      return Result.Ok({
        id: "jabletv:model:" + id,
        title: actor + " - Jable.TV 作品",
        link, description: actor + " 的 Jable.TV 作品列表",
        language: "zh-TW", author: { name: actor, uri: link }, items,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static requires_verification(root) {
    return /just a moment|attention required|age verification|verify (?:your|you are)|年龄验证|年齡驗證/i.test(utils.field(root, "title")) ||
      Boolean(utils.first(root, "#challenge-form") || utils.first(root, "#challenge-error-text"));
  }
}

export class JabletvSite {
  constructor(ctx) { this.ctx = ctx; }
  model() { return new rss_JabletvModelRSS().fetch(this.ctx); }
}

export { rss_origin };
