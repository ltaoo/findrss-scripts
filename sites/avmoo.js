import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";

// rss/avmoo.js

// 更换镜像时修改此处；Cookie 权限随之更新，需要重新确认授权。
const rss_origin = "https://avmoo.shop";

// View 只渲染 Model 已解析的数据。
function rss_render_item(item) {
  const escape = utils.escape_html;
  return '<p data-n="movie-title">' + escape(item.title) + '</p>' +
    (item.release_date ? '<p data-n="movie-release-date">发行日期：' + escape(item.release_date) + '</p>' : "") +
    (item.image ? '<img data-n="movie-cover" src="' + escape(item.image) + '" alt="' + escape(item.title) + '">' : "");
}

class rss_AvmooActorRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const id = String(ctx.params?.id || "");
      const page = String(ctx.query?.page ?? "1");
      if (!/^[A-Za-z0-9]{1,32}$/.test(id) || !/^[1-5]$/.test(page)) {
        return Result.Err("演员 ID 必须是字母或数字，page 必须是 1–5 的整数", "INVALID_PARAMETER");
      }
      if (page !== "1" && !ctx.env?.BROWSER_ENABLED) return Result.Err("Avmoo 翻页需要 BROWSER_ENABLED=true", "SOURCE_UNAVAILABLE");
      // shortcut: 新站按滚动批次翻页，最多五批；需要全量同步时增加独立的历史采集流程。
      const link = rss_origin + "/cn/actresses/" + id + (page === "1" ? "" : "?page=" + page);
      const options = { headers: { Accept: "text/html", Referer: rss_origin + "/" } };
      if (ctx.config?.use_cookies) {
        const acquired = await ctx.cookies.get("site");
        if (acquired.error) return acquired;
        options.cookies = acquired.data;
      }
      const fetched = await utils.request_text(ctx, link, options);
      let parsed = fetched.error ? fetched : utils.document_nodes(fetched.data);
      if (ctx.env?.BROWSER_ENABLED && (["UPSTREAM_ACCESS_DENIED", "UPSTREAM_AUTH_REQUIRED", "SCRIPT_COOKIE_PERMISSION_REQUIRED", "COOKIE_REQUIRED"].includes(parsed.code) ||
          (!parsed.error && (rss_AvmooActorRSS.requires_verification(parsed.data) || !utils.first(parsed.data, "#waterfall"))))) {
        ctx.log("Avmoo 使用浏览器读取渲染后的演员作品", { url: link });
        const rendered = await rss_AvmooActorRSS.navigate(ctx, link, {
          selector: ".movie-wall, #waterfall", wait_ms: 0, args: [Number(page)],
        }, async function (target_page) {
          const cards = function () { return Array.from(document.querySelectorAll('.movie-wall a.movie-card[href]')); };
          let selected = cards();
          for (let batch = 1; batch < target_page; batch++) {
            const previous = new Set(cards().map(function (node) { return node.href; }));
            window.scrollTo(0, document.documentElement.scrollHeight);
            const started = Date.now();
            do {
              await new Promise(function (resolve) { setTimeout(resolve, 200); });
              selected = cards().filter(function (node) { return !previous.has(node.href); });
            } while (!selected.length && Date.now() - started < 15000);
            if (!selected.length) throw new Error("Avmoo 没有返回下一批作品，请检查页码或访问状态");
          }
          if (target_page > 1) {
            const keep = new Set(selected.map(function (node) { return node.href; }));
            for (const node of cards()) if (!keep.has(node.href)) node.remove();
          }
          return { html: document.documentElement.outerHTML };
        });
        if (rendered.error) return rendered;
        parsed = utils.document_nodes(rendered.data);
      }
      if (parsed.error) return parsed;
      const root = parsed.data;
      if (rss_AvmooActorRSS.requires_verification(root)) {
        return Result.Err("Avmoo 返回验证页，请启用 BROWSER_ENABLED 或同步有效 Cookie 并启用 use_cookies", "UPSTREAM_AUTH_REQUIRED");
      }
      const list = utils.first(root, ".movie-wall") || utils.first(root, "#waterfall");
      const actor = utils.field(root, ".profile-heading h1") || utils.field(root, ".avatar-box .pb-10");
      if (!list || !actor) {
        return Result.Err("Avmoo 缺少演员信息或作品列表，请检查演员 ID、站点域名及验证状态", "UPSTREAM_INVALID_RESPONSE");
      }
      const cards = utils.select(list, "a.movie-card").concat(utils.select(list, "a.movie-box"));
      if (!cards.length && (utils.first(list, "a[href]") || utils.first(list, ".item") ||
          (utils.text_of(list) && !/空的列表|没有影片|沒有影片|沒有相關影片|no videos|no results/i.test(utils.text_of(list))))) {
        return Result.Err("Avmoo 作品列表结构已变化", "UPSTREAM_INVALID_RESPONSE");
      }
      const items = [];
      for (const card of cards) {
        const resolved = utils.absolute_url(card.attrs.href, link);
        if (resolved.error) return resolved;
        const path = resolved.data.startsWith(rss_origin + "/") ? resolved.data.slice(rss_origin.length) : "";
        const movie_id = path.match(/^\/cn\/(?:movie|movies)\/([A-Za-z0-9]+)\/?(?:[?#].*)?$/)?.[1];
        const metadata = utils.select(card, ".movie-meta span").map(node => utils.text_of(node));
        const code = metadata[0] || utils.field(card, "date");
        const title = utils.attribute(card, "img", "title") || utils.attribute(card, "img", "alt") ||
          utils.field(card, ".movie-name span") || utils.field(card, ".photo-info span").split(code)[0].trim();
        if (!movie_id || !code || !title) {
          return Result.Err("Avmoo 作品缺少有效链接、番号或标题", "UPSTREAM_INVALID_RESPONSE");
        }
        const image = utils.absolute_url(utils.attribute(card, "img", "data-src") || utils.attribute(card, "img", "src"), link);
        if (image.error) return image;
        const release_date = metadata.concat(utils.select(card, "date").slice(1).map(node => utils.text_of(node)))
          .find(value => /^\d{4}-\d{2}-\d{2}$/.test(value));
        if (release_date && (!Number.isFinite(Date.parse(release_date)) ||
            new Date(release_date).toISOString().slice(0, 10) !== release_date)) {
          return Result.Err("Avmoo 作品发行日期无效", "UPSTREAM_INVALID_RESPONSE");
        }
        const item = {
          id: "avmoo:movie:" + movie_id,
          title: title.startsWith(code) ? title : code + " " + title,
          link: rss_origin + (path.startsWith("/cn/movies/") ? "/cn/movies/" : "/cn/movie/") + movie_id,
          author: actor, image: image.data || undefined,
          release_date,
          published: release_date,
        };
        item.description = item.title;
        item.content = rss_render_item(item);
        items.push(item);
      }
      return Result.Ok({
        id: "avmoo:star:" + id, title: actor + " - Avmoo 作品",
        link, description: actor + " 的Avmoo作品列表", language: "zh-CN",
        author: { name: actor, uri: rss_origin + "/cn/actresses/" + id }, items,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static requires_verification(root) {
    return /just a moment|attention required|age verification|verify (?:your|you are)|年龄验证|年齡驗證|驗證您的|验证您的/i.test(utils.field(root, "title")) ||
      !!utils.first(root, "#challenge-form");
  }
}

export class AvmooSite {
  constructor(ctx) { this.ctx = ctx; }
  actor() { return new rss_AvmooActorRSS().fetch(this.ctx); }
}

export { rss_origin };
