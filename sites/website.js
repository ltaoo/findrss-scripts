import { Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

// clip/website.js
/*
MIT License

Copyright (c) 2026 ltaoo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

// detect/website_text.js

// get/webpage.js

export class WebsiteSite {
  constructor(ctx) { this.ctx = ctx; }
  async document(url) {
    try {
      const html = await get.request(this.ctx, url);
      return Result.Ok({ html, root: get.document(html) });
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
  async clip() {
    const ctx = this.ctx;
    const query = ctx.query;
    const link = query.url;
    const captured = await ctx.clip.capture(link, {
      selector: query.selector,
      viewport: { width: Number(query.viewport_width ?? 1440), height: Number(query.viewport_height ?? 900) },
      wait_ms: Number(query.wait_ms ?? 1000),
      id_prefix: query.id_prefix || "",
    });
    if (captured.error) return captured;
    return Result.Ok({ title: captured.data.title || "网页区域", link,
      html: captured.data.html, stats: captured.data.stats });
  }
  async detect() {
    const ctx = this.ctx;
    const link = ctx.query.url, selector = ctx.query.selector || "body";
    if (typeof link !== "string" || !/^https?:\/\//i.test(link) || typeof selector !== "string" || selector.length > 1000)
      return Result.Err("需要有效的 url 和 selector 参数", "INVALID_PARAMETER");
    const document = await new WebsiteSite(ctx).document(link);
    if (document.error) return document;
    const node = utils.first(document.data.root, selector);
    if (!node) return Result.Err("页面缺少检测区域：" + selector, "UPSTREAM_INVALID_RESPONSE");
    const text = utils.descendants(node).filter(child => {
      for (let parent = child; parent; parent = parent.parent) if (["script", "style", "noscript"].includes(parent.tag)) return false;
      return child.tag === "text";
    }).map(child => child.text).join("").replace(/\s+/g, " ").trim();
    return Result.Ok({ title: "网页正文检测", link, snapshot: { body: { type: "content", format: "text", value: text } } });
  }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url), { root } = get.unwrap(await new WebsiteSite(ctx).document(input.href));
      const candidates = ["article", "main", '[role="main"]', ".article-content", ".post-content", ".entry-content", "#content"]
        .flatMap(selector => utils.select(root, selector)).sort((a, b) => utils.text_of(b).length - utils.text_of(a).length);
      const body = candidates[0] || utils.first(root, "body");
      if (!body) get.fail("网页缺少正文");
      const canonical = get.absolute(utils.attribute(root, 'link[rel="canonical"]', "href"), input.href);
      const link = canonical && get.url(canonical).origin === input.origin ? canonical : input.href;
      const title = get.meta(root, "og:title") || get.meta(root, "twitter:title") || utils.field(root, "title") || utils.field(root, "h1") || input.hostname;
      const result = get.article("webpage", get.md5(link), title, link, body, { image: get.absolute(get.meta(root, "og:image"), link),
        description: get.meta(root, "description") || get.meta(root, "og:description"), publish_time: get.unwrap(utils.timestamp(get.meta(root, "article:published_time") || utils.attribute(root, "time", "datetime"))) || null,
        metadata: { requested_url: input.href, language: utils.attribute(root, "html", "lang"), site_name: get.meta(root, "og:site_name"), author: get.meta(root, "author") },
      });
      return Result.Ok(result);
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}
