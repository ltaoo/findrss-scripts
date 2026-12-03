import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";

// rss/javlibrary.js

// 更换镜像时修改此处；Cookie 权限随之更新，需要重新确认授权。
const rss_origin = "https://www.javlibrary.com";

// View 只渲染 Model 已解析的数据。
function rss_render_item(item) {
  const escape = utils.escape_html;
  return '<p data-n="movie-title">' + escape(item.title) + '</p>' +
    (item.image ? '<img data-n="movie-cover" src="' + escape(item.image) + '" alt="' + escape(item.title) + '">' : "");
}

class rss_JavlibraryActorRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const id = String(ctx.params?.id || "");
      const page = String(ctx.query?.page ?? "1");
      if (!/^[A-Za-z0-9]{1,32}$/.test(id) || !/^[1-9]\d{0,3}$/.test(page)) {
        return Result.Err("演员 ID 必须是字母或数字，page 必须是 1–9999 的整数", "INVALID_PARAMETER");
      }
      // shortcut: 只读指定页的列表，不为封面或日期逐部请求详情；需要完整资料时再补详情采集。
      const link = rss_origin + "/cn/vl_star.php?s=" + id + "&mode=2&page=" + page;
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
          (!parsed.error && rss_JavlibraryActorRSS.requires_verification(parsed.data)))) {
        ctx.log("JAVLibrary 访问验证，改用浏览器读取", { url: link });
        const rendered = await rss_JavlibraryActorRSS.navigate(ctx, link, {
          selector: ".videothumblist, .videotextlist",
          wait_ms: 0,
        });
        if (rendered.error) return rendered;
        parsed = utils.document_nodes(rendered.data);
      }
      if (parsed.error) return parsed;
      const root = parsed.data;
      if (rss_JavlibraryActorRSS.requires_verification(root)) {
        return Result.Err("JAVLibrary 仍需完成访问验证，请启用 BROWSER_ENABLED 或同步有效 Cookie 并启用 use_cookies", "UPSTREAM_AUTH_REQUIRED");
      }
      const list = utils.first(root, ".videothumblist") || utils.first(root, ".videotextlist");
      const heading = utils.field(root, "#rightcolumn .boxtitle") || utils.field(root, "h2");
      if (!list || !heading) {
        return Result.Err("JAVLibrary 缺少演员信息或作品列表，请检查演员 ID、站点域名及验证状态", "UPSTREAM_INVALID_RESPONSE");
      }
      const actor = heading.replace(/\s*(?:所演出的影片|的影片|的作品|のビデオ|Videos|影片|作品)\s*$/i, "").trim();
      if (!actor) return Result.Err("JAVLibrary 缺少演员名称", "UPSTREAM_INVALID_RESPONSE");
      const cards = utils.select(list, ".video");
      if (!cards.length && (utils.first(list, "a[href]") ||
          (utils.text_of(list) && !/空的列表|没有影片|沒有影片|no videos|no results/i.test(utils.text_of(list))))) {
        return Result.Err("JAVLibrary 作品列表结构已变化", "UPSTREAM_INVALID_RESPONSE");
      }
      const items = [];
      for (const card of cards) {
        const anchor = utils.first(card, "a[href]");
        const resolved = utils.absolute_url(anchor?.attrs.href, link);
        if (resolved.error) return resolved;
        const path = resolved.data.startsWith(rss_origin + "/cn/") ? resolved.data.slice((rss_origin + "/cn/").length) : "";
        const movie_id = path.match(/^\?v=([A-Za-z0-9_-]+)(?:&.*)?$/)?.[1] ||
          path.match(/^([A-Za-z0-9_-]+)\.html$/)?.[1];
        const code = utils.field(card, ".id");
        const title = utils.field(card, ".title") || anchor?.attrs.title || utils.text_of(anchor);
        if (!movie_id || !code || !title) {
          return Result.Err("JAVLibrary 作品缺少有效链接、番号或标题", "UPSTREAM_INVALID_RESPONSE");
        }
        const image = utils.absolute_url(utils.attribute(card, "img", "data-src") || utils.attribute(card, "img", "src"), link);
        if (image.error) return image;
        const item = {
          id: "javlibrary:movie:" + movie_id,
          title: title.startsWith(code) ? title : code + " " + title,
          link: resolved.data,
          author: actor, image: image.data || undefined,
          description: title,
        };
        item.content = rss_render_item(item);
        items.push(item);
      }
      return Result.Ok({
        id: "javlibrary:star:" + id, title: actor + " - JAVLibrary 作品",
        link, description: actor + " 的JAVLibrary作品列表", language: "zh-CN",
        author: { name: actor, uri: link }, items,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static requires_verification(root) {
    return /just a moment|attention required|age verification|verify (?:your|you are)|年龄验证|年齡驗證/i.test(utils.field(root, "title")) ||
      Boolean(utils.first(root, "#challenge-form"));
  }
}

export class JavlibrarySite {
  constructor(ctx) { this.ctx = ctx; }
  actor() { return new rss_JavlibraryActorRSS().fetch(this.ctx); }
}

export { rss_origin };
