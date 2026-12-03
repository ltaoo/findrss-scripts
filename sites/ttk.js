import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";
import { get } from "@findrss/get";

// rss/ttk.js

class rss_TtkChaptersRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const result_1 = rss_TtkChaptersRSS.book_id(ctx, /^[A-Za-z0-9_-]{1,128}$/);
      if (result_1.error) return result_1;
      const link = "https://ttks.tw/novel/chapters/" + result_1.data + "/index.html";
      const result_2 = await rss_TtkChaptersRSS.fetch_document(
        ctx,
        link,
        "https://ttks.tw/",
      );
      if (result_2.error) return result_2;
      const root = result_2.data;
      const frames = rss_TtkChaptersRSS.nodes(root, function (node) {
        return rss_TtkChaptersRSS.has_class(node, "chapters_frame");
      });
      const directory =
        frames.find(function (frame) {
          const siblings = frame.parent.children;
          const index = siblings.indexOf(frame);
          const heading = siblings
            .slice(0, index)
            .reverse()
            .find(function (node) {
              return rss_TtkChaptersRSS.has_class(node, "chapters_title");
            });
          return /全部章[节節]/.test(rss_TtkChaptersRSS.text(heading));
        }) ||
        frames[1] ||
        frames[0] ||
        rss_TtkChaptersRSS.nodes(root, function (node) {
          return (
            ["chapters_frame", "chapter_list"].includes(node.attrs.id) ||
            ["chapter-list", "chapters", "catalog", "book-chapters"].some(
              function (name) {
                return rss_TtkChaptersRSS.has_class(node, name);
              },
            )
          );
        })[0];
      if (!directory) {
        return Result.Err(
          "天天看书页面缺少完整章节目录",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const title =
        rss_TtkChaptersRSS.text(
          rss_TtkChaptersRSS.nodes(root, function (node) {
            return node.tag === "h1";
          })[0],
        ) ||
        rss_TtkChaptersRSS.text(rss_TtkChaptersRSS.first_class(root, "novel-title")) ||
        rss_TtkChaptersRSS.text(rss_TtkChaptersRSS.first_class(root, "book-title")) ||
        rss_TtkChaptersRSS.meta(root, "og:title");
      const name = (
        rss_TtkChaptersRSS.meta(root, "og:novel:author") ||
        rss_TtkChaptersRSS.text(rss_TtkChaptersRSS.first_class(root, "author")) ||
        rss_TtkChaptersRSS.text(rss_TtkChaptersRSS.first_class(root, "novel-author"))
      ).replace(/^作者\s*[:：]\s*/, "");
      const result_3 = rss_TtkChaptersRSS.chapter_items(
        rss_TtkChaptersRSS.nodes(directory, function (node) {
          return node.tag === "a";
        }),
        "ttk",
        link,
        {
          name: name || title,
          uri: link,
        },
      );
      if (result_3.error) return result_3;
      const result_4 = rss_TtkChaptersRSS.feed(
        ctx,
        "ttk",
        link,
        title,
        name,
        rss_TtkChaptersRSS.meta(root, "og:image"),
        result_3.data,
      );
      if (result_4.error) return result_4;
      return Result.Ok(result_4.data);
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
      result.push(...rss_TtkChaptersRSS.nodes(child, matches));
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
      ? node.text + node.children.map(rss_TtkChaptersRSS.raw_text).join("")
      : "";
  }
  static text(node) {
    return rss_TtkChaptersRSS.raw_text(node).replace(/\s+/g, " ").trim();
  }
  static first_class(root, name) {
    return rss_TtkChaptersRSS.nodes(root, function (node) {
      return rss_TtkChaptersRSS.has_class(node, name);
    })[0];
  }
  static meta(root, name) {
    return (
      rss_TtkChaptersRSS.nodes(root, function (node) {
        return (
          node.tag === "meta" &&
          (node.attrs.property === name || node.attrs.name === name)
        );
      })[0]?.attrs.content || ""
    );
  }
  static async fetch_document(ctx, url, referer) {
    try {
      let result_5 = await rss_TtkChaptersRSS.request_text(ctx, url, {
        headers: {
          Referer: referer,
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "zh-CN,zh;q=0.9",
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36",
        },
      });
      const challenge = /<title>\s*(?:Just a moment|Attention Required)|_cf_chl_opt|id=["']challenge-form["']/i;
      if (ctx.env?.BROWSER_ENABLED && (["UPSTREAM_ACCESS_DENIED", "UPSTREAM_AUTH_REQUIRED"].includes(result_5.code) ||
          (!result_5.error && challenge.test(result_5.data)))) {
        ctx.log("天天看书访问验证，改用浏览器读取", { url });
        result_5 = await rss_TtkChaptersRSS.navigate(ctx, url, {
          selector: ".chapters_frame, #chapters_frame, #chapter_list, .chapter-list, .chapters, .catalog, .book-chapters",
          wait_ms: 0,
        });
      }
      if (result_5.error) return result_5;
      if (challenge.test(result_5.data)) return Result.Err("天天看书仍需完成访问验证，请启用 BROWSER_ENABLED", "UPSTREAM_AUTH_REQUIRED");
      const result_6 = utils.document_nodes(result_5.data);
      if (result_6.error) return result_6;
      return Result.Ok(result_6.data);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static chapter_items(links, platform, base, author) {
    try {
      const seen = new Set();
      const items = [];
      for (const node of links) {
        const result_7 = utils.absolute_url(node.attrs.href, base);
        if (result_7.error) return result_7;
        const link = result_7.data;
        const title = rss_TtkChaptersRSS.text(node);
        if (!link || !title || seen.has(link)) {
          continue;
        }
        seen.add(link);
        items.push({
          id: platform + ":chapter:" + link,
          title,
          link,
          description: "",
          author,
          index: /^\d+$/.test(node.attrs["data-num"] || "")
            ? Number(node.attrs["data-num"])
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
      const result_8 = utils.absolute_url(image, link);
      if (result_8.error) return result_8;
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
        image: result_8.data || (ctx.public_origin || "") + "/findrss-logo.png",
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
    return utils.request_text(ctx, url, options);
  }
}

// get/ttk.js

export class TtkSite {
  constructor(ctx) { this.ctx = ctx; }
  chapters() { return new rss_TtkChaptersRSS().fetch(this.ctx); }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url, ["ttks.tw", "www.ttks.tw"]);
      if (!/^\/(?:novel|txt|read)\//.test(input.pathname)) get.fail("需要天天看书小说或章节链接", "INVALID_PARAMETER");
      const html = await get.page(ctx, input.href), root = get.document(html);
      const title = utils.field(root, "h1") || get.meta(root, "og:title") || utils.field(root, "title");
      const chapter = /^\/(?:novel\/page|novel\/read|read|txt)\/(.+?)(?:\.html)?\/?$/.exec(input.pathname);
      if (chapter) {
        const body = [".chapter-content", ".novel-content", "#content", ".text-content", ".article-content", "article", ".content"].map(selector => utils.first(root, selector)).find(Boolean);
        if (!body) get.fail("天天看书缺少章节正文");
        for (const node of utils.descendants(body)) if (/(?:^|\s)(?:ads?|banner|footer|next|prev)(?:\s|$)/.test(node.attrs.class || "")) node.children = [];
        return Result.Ok(get.article("ttk", "chapter:" + get.md5(input.href), title, input.href, body, { subtype: "chapter" }));
      }
      const frames = utils.select(root, ".chapters_frame");
      const frame = frames.find(frame => {
        const siblings = frame.parent.children, index = siblings.indexOf(frame);
        return siblings.slice(0, index).reverse().find(node => /全部章[节節]/.test(utils.text_of(node)) && /chapters_title/.test(node.attrs.class || ""));
      }) || frames[1] || frames[0] || utils.first(root, "#chapter_list") || utils.first(root, "#chapters_frame");
      if (!frame) get.fail("天天看书缺少完整章节目录");
      const seen = new Set(), entries = [];
      for (const node of utils.select(frame, "a")) {
        const target = get.absolute(node.attrs.href, input.href), text = utils.text_of(node);
        if (!target || !text || seen.has(target)) continue;
        get.url(target, [input.hostname]); seen.add(target);
        entries.push({ id: "chapter:" + get.md5(target), title: text, url: target, order: entries.length + 1 });
      }
      const book_id = /\/chapters\/([^/]+)/.exec(input.pathname)?.[1] || get.md5(input.href);
      return Result.Ok(get.collection("ttk", "book:" + book_id, title, input.href, entries, { subtype: "book", image: get.absolute(get.meta(root, "og:image"), input.href), metadata: { author: get.meta(root, "og:novel:author") } }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}
