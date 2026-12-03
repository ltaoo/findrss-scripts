import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";
import { get } from "@findrss/get";

// rss/69shuba.js

const rss_config_schema = {
  type: "object",
  properties: {
    use_cookies: {
      type: "boolean", title: "使用已授权的站点 Cookie", default: false,
      description: "可手动启用已同步 Cookie；浏览器验证成功后，宿主自动保存并复用验证状态。",
    },
    user_agent: {
      type: "string", title: "Cookie 对应浏览器的 User-Agent", minLength: 1, maxLength: 4096,
      default: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36",
    },
  },
};

class rss_Source69shubaChaptersRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const result_1 = rss_Source69shubaChaptersRSS.book_id(ctx);
      if (result_1.error) return result_1;
      const id = result_1.data;
      const link = "https://www.69shuba.com/book/" + id + ".htm";
      const result_2 = await rss_Source69shubaChaptersRSS.fetch_document(
        ctx,
        link,
        "https://www.69shuba.com/",
      );
      if (result_2.error) return result_2;
      const root = result_2.data;
      const more = rss_Source69shubaChaptersRSS.nodes(root, function (node) {
        return (
          node.tag === "a" &&
          rss_Source69shubaChaptersRSS.has_class(node, "more-btn") &&
          rss_Source69shubaChaptersRSS.text(node).replace(/\s/g, "") === "完整目录"
        );
      })[0];
      const result_3 = utils.absolute_url(more?.attrs.href, link);
      if (result_3.error) return result_3;
      const directory_url = result_3.data;
      if (
        !/^https:\/\/(?:www\.)?69shuba\.com\/book\/\d+\/$/.test(
          directory_url,
        ) ||
        !directory_url.endsWith("/" + id + "/")
      ) {
        return Result.Err(
          "69书吧页面缺少有效的完整目录链接",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const result_4 = await rss_Source69shubaChaptersRSS.fetch_document(
        ctx,
        directory_url,
        link,
      );
      if (result_4.error) return result_4;
      const directory_root = result_4.data;
      const directory =
        utils.first(directory_root, "#catalog") ||
        rss_Source69shubaChaptersRSS.first_class(directory_root, "mu_contain") ||
        rss_Source69shubaChaptersRSS.nodes(directory_root, function (node) {
          return node.attrs.id === "chapterlist";
        })[0] ||
        rss_Source69shubaChaptersRSS.first_class(directory_root, "mulu_list") ||
        rss_Source69shubaChaptersRSS.first_class(directory_root, "catalog");
      if (!directory) {
        return Result.Err(
          "69书吧页面缺少章节目录",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const title =
        rss_Source69shubaChaptersRSS.meta(root, "og:novel:book_name") ||
        rss_Source69shubaChaptersRSS.text(
          rss_Source69shubaChaptersRSS.nodes(root, function (node) {
            return node.tag === "h1";
          })[0],
        );
      const name = rss_Source69shubaChaptersRSS.meta(root, "og:novel:author");
      const rows = utils.select(directory, "li");
      const result_5 = rss_Source69shubaChaptersRSS.chapter_items(
        rows.length ? rows : utils.select(directory, "a[href]"),
        "69shuba",
        directory_url,
        {
          name: name || title,
          uri: link,
        },
      );
      if (result_5.error) return result_5;
      const items = result_5.data;
      if (!items.length) {
        return Result.Err(
          "69书吧完整目录没有章节",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const result_6 = rss_Source69shubaChaptersRSS.feed(
        ctx,
        "69shuba",
        link,
        title,
        name,
        rss_Source69shubaChaptersRSS.meta(root, "og:image") ||
          rss_Source69shubaChaptersRSS.nodes(
            rss_Source69shubaChaptersRSS.first_class(root, "bookbox") || root,
            function (node) {
              return node.tag === "img";
            },
          )[0]?.attrs.src,
        items,
      );
      if (result_6.error) return result_6;
      return Result.Ok(result_6.data);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static nodes(root, matches) {
    const result = [];
    for (const child of root.children) {
      if (matches(child)) {
        result.push(child);
      }
      result.push(...rss_Source69shubaChaptersRSS.nodes(child, matches));
    }
    return result;
  }
  static has_class(node, name) {
    return String(node.attrs.class || "")
      .split(/\s+/)
      .includes(name);
  }
  static raw_text(node) {
    return node
      ? node.text +
          node.children.map(rss_Source69shubaChaptersRSS.raw_text).join("")
      : "";
  }
  static text(node) {
    return rss_Source69shubaChaptersRSS.raw_text(node).replace(/\s+/g, " ").trim();
  }
  static first_class(root, name) {
    return rss_Source69shubaChaptersRSS.nodes(root, function (node) {
      return rss_Source69shubaChaptersRSS.has_class(node, name);
    })[0];
  }
  static meta(root, name) {
    return (
      rss_Source69shubaChaptersRSS.nodes(root, function (node) {
        return (
          node.tag === "meta" &&
          (node.attrs.property === name || node.attrs.name === name)
        );
      })[0]?.attrs.content || ""
    );
  }
  static async fetch_document(ctx, url, referer) {
    try {
      let result_7 = await rss_Source69shubaChaptersRSS.request_text(ctx, url, {
        headers: {
          Referer: referer,
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "zh-CN,zh;q=0.9",
          "User-Agent":
            ctx.config?.user_agent || rss_config_schema.properties.user_agent.default,
        },
      });
      const challenge = /<title>\s*(?:Just a moment|Attention Required)|_cf_chl_opt|id=["']challenge-form["']/i;
      if (
        ctx.env?.BROWSER_ENABLED && (["UPSTREAM_ACCESS_DENIED", "UPSTREAM_AUTH_REQUIRED", "SCRIPT_COOKIE_PERMISSION_REQUIRED", "COOKIE_REQUIRED"].includes(result_7.code) ||
        (!result_7.error && challenge.test(result_7.data)))
      ) {
        ctx.log("69书吧访问验证，改用浏览器读取", { url });
        const rendered = await rss_Source69shubaChaptersRSS.navigate(ctx, url, {
          selector: url.endsWith(".htm") ? ".bookbox" : "#catalog, .mu_contain, #chapterlist, .mulu_list",
          wait_ms: 0,
        });
        if (rendered.error) return rendered;
        result_7 = rendered;
      }
      if (result_7.error) return result_7;
      if (challenge.test(result_7.data)) {
        return Result.Err("69书吧仍需完成访问验证，请启用 BROWSER_ENABLED 或同步有效 Cookie", "UPSTREAM_AUTH_REQUIRED");
      }
      const result_8 = utils.document_nodes(result_7.data);
      if (result_8.error) return result_8;
      return Result.Ok(result_8.data);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static chapter_items(rows, platform, base, author) {
    try {
      const seen = new Set();
      const items = [];
      for (const row of rows) {
        const node = row.tag === "a" ? row : utils.first(row, "a[href]");
        if (!node) continue;
        const result_9 = utils.absolute_url(node.attrs.href, base);
        if (result_9.error) return result_9;
        const link = result_9.data;
        const title = rss_Source69shubaChaptersRSS.text(node);
        if (!link || !title || seen.has(link)) {
          continue;
        }
        seen.add(link);
        const number = row.attrs["data-num"] || node.attrs["data-num"] || "";
        items.push({
          id: platform + ":chapter:" + link,
          title,
          link,
          description: "",
          author,
          index: /^\d+$/.test(number)
            ? Number(number)
            : items.length + 1,
        });
      }
      items.sort(function (a, b) {
        return b.index - a.index;
      });
      for (const item of items) {
        delete item.index;
      }
      return Result.Ok(items);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static feed(
    ctx,
    platform,
    link,
    title,
    author_name,
    image,
    items,
    description = "",
  ) {
    try {
      if (!title) {
        return Result.Err(
          platform + " 页面缺少小说标题，可能为验证页面",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const result_10 = utils.absolute_url(image, link);
      if (result_10.error) return result_10;
      return Result.Ok({
        id: platform + ":book:" + ctx.params.book_id,
        title: title + " · 章节更新",
        link,
        description,
        language: platform === "ttk" ? "zh-tw" : "zh-cn",
        author: {
          name: author_name || title,
          uri: link,
        },
        image:
          result_10.data || (ctx.public_origin || "") + "/findrss-logo.png",
        updated: null,
        items,
        extra: {
          view: "article",
          show_thumbnails: true,
          proxy_images: true,
          tags: ["小说", platform],
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static book_id(ctx, pattern = /^\d{1,24}$/) {
    try {
      const id = String(ctx.params?.book_id || "");
      if (!pattern.test(id)) {
        return Result.Err("book_id 无效", "INVALID_PARAMETER");
      }
      return Result.Ok(id);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static async request_text(ctx, url, options = {}) {
    if (ctx.config?.use_cookies) {
      const acquired = await ctx.cookies.get("site");
      if (acquired.error) return acquired;
      return utils.request_text(ctx, url, { ...options, cookies: acquired.data });
    }
    return utils.request_text(ctx, url, options);
  }
}

// get/69shuba.js

export class Site69shubaSite {
  constructor(ctx) { this.ctx = ctx; }
  source69shuba_chapters() { return new rss_Source69shubaChaptersRSS().fetch(this.ctx); }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url, ["69shuba.com", "www.69shuba.com", "69shuba.tw", "www.69shuba.tw"]);
      const book = /^\/book\/(\d+)(?:\/|\.htm(?:l)?)?$/.exec(input.pathname);
      const chapter = /^\/(?:txt|t)\/[^/]+\/(\d+)(?:_\d+)?\.html?$/.exec(input.pathname) || /^\/book\/\d+\/(\d+)(?:_\d+)?\.html?$/.exec(input.pathname);
      if (!book && !chapter) get.fail("需要 69 书吧书籍或章节链接", "INVALID_PARAMETER");
      let html = await get.page(ctx, input.href), root = get.document(html);
      if (chapter) {
        const parts = [], visited = new Set(), title = utils.field(root, "h1") || get.meta(root, "og:title");
        let current = input.href;
        for (let page = 0; ; page++) {
          if (page >= 50 || visited.has(current)) get.fail("章节分页重复或超过 50 页");
          visited.add(current);
          const body = utils.first(root, ".txtnav") || utils.first(root, "#content") || utils.first(root, ".chapter-content");
          if (!body) get.fail("69 书吧章节缺少正文，可能需要验证");
          for (const node of utils.descendants(body)) if (["h1", "nav"].includes(node.tag) || /(?:txtinfo|bottom-ad|contentadv)/.test(node.attrs.class || "")) node.children = [];
          parts.push(get.clean_html(body, current).html);
          const next = utils.select(root, "a").find(node => /^下[一壹]?[页頁]$/.test(utils.text_of(node).replace(/\s/g, "")));
          if (!next) break;
          current = get.absolute(next.attrs.href, current);
          const target = get.url(current, [input.hostname]);
          if (!target.pathname.includes(chapter[1])) get.fail("章节分页跳到其他章节");
          root = get.document(await get.page(ctx, current));
        }
        return Result.Ok(get.article("69shuba", "chapter:" + chapter[1], title, input.href, parts.join(""), { subtype: "chapter" }));
      }
      const title = get.meta(root, "og:novel:book_name") || utils.field(root, "h1"), author = get.meta(root, "og:novel:author");
      const cover = get.absolute(utils.attribute(root, ".bookbox img", "src") || get.meta(root, "og:image"), input.href);
      const directory = utils.select(root, "a.more-btn").find(node => utils.text_of(node).replace(/\s/g, "") === "完整目录");
      if (!directory && !["#catalog", ".mu_contain", "#chapterlist", ".mulu_list"].some(selector => utils.first(root, selector))) get.fail("69 书吧缺少完整目录链接，拒绝返回最近章节代替完整目录");
      if (directory) {
        const directory_url = get.absolute(directory.attrs.href, input.href); get.url(directory_url, [input.hostname]);
        root = get.document(await get.page(ctx, directory_url));
      }
      let rows = [];
      for (const selector of [".mu_contain ul li a", "#chapterlist a", ".mulu_list li a", ".catalog li a", "#catalog ul li a"]) { rows = utils.select(root, selector); if (rows.length) break; }
      const entries = [], seen = new Set();
      for (const node of rows) {
        const target = get.absolute(node.attrs.href, input.href), text = utils.text_of(node);
        if (!target || !text || seen.has(target)) continue;
        get.url(target, [input.hostname]); seen.add(target);
        entries.push({ id: "chapter:" + get.md5(target), title: text, url: target, order: entries.length + 1 });
      }
      return Result.Ok(get.collection("69shuba", "book:" + book[1], title, input.href, entries, { subtype: "book", image: cover, metadata: { author } }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { rss_config_schema };
