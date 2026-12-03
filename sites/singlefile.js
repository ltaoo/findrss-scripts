import { Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

// get/singlefile.js

export class SinglefileSite {
  constructor(ctx) { this.ctx = ctx; }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url);
      if (ctx.env?.BROWSER_ENABLED !== true) get.fail("网页归档需要启用本地浏览器绑定 BROWSER", "SOURCE_UNAVAILABLE");
      const response = get.unwrap(await ctx.puppeteer.navigate(input.href, { wait_ms: 2000 }));
      const html = response.html;
      if (typeof html !== "string" || !html.trim()) get.fail("网页归档未返回渲染后的 DOM");
      const root = get.document(html), title = utils.field(root, "title") || input.hostname;
      const result = get.article("singlefile", get.md5(input.href), title, input.href, utils.first(root, "body") || root, { subtype: "snapshot", metadata: { requested_url: input.href } });
      result.article.snapshot_html = html;
      return Result.Ok(result);
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}
