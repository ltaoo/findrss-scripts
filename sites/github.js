import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/github_trending.js
/** HOT */
const hot_category = "科技";

/*
Adapted from https://github.com/newsnext/newsnow/tree/0f95b2c998dffbfd2ddbc51b47b5809887dc6b97/server/sources
MIT License

Copyright (c) 2024 ourongxing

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
const hot_source = {
  "id": "github-trending-today",
  "name": "Github · Today",
  "home": "https://github.com/"
};

// rss/github.js

// clip/github.js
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

// detect/github_releases.js

export class GithubSite {
  constructor(ctx) { this.ctx = ctx; }
  async release_feed(owner, repo) {
    if (!/^[A-Za-z0-9-]{1,39}$/.test(owner || "") || !/^[A-Za-z0-9_.-]{1,100}$/.test(repo || "") || repo === "." || repo === "..") return Result.Err("无效的 GitHub 仓库地址", "INVALID_PARAMETER");
    const link = "https://github.com/" + owner + "/" + repo + "/releases";
    const fetched = await utils.request_text(this.ctx, link + ".atom", { headers: {
      Accept: "application/atom+xml,application/xml;q=0.9,*/*;q=0.8",
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36", Referer: link,
    } });
    if (fetched.error) return fetched;
    const parsed = utils.document_nodes(fetched.data, true);
    if (parsed.error) return parsed;
    const feed = utils.first(parsed.data, "feed");
    if (!feed) return Result.Err("GitHub 未返回发布订阅，请确认公开仓库存在且可访问", "UPSTREAM_INVALID_RESPONSE");
    const items = utils.select(feed, "entry").map(entry => {
      const body = utils.first(entry, "content") || utils.first(entry, "summary");
      const content = utils.descendants(body).map(node => node.text || "").join("");
      return { id: utils.field(entry, "id"), title: utils.field(entry, "title"),
        link: utils.attribute(entry, 'link[rel="alternate"]', "href") || utils.attribute(entry, "link[href]", "href"),
        content, description: utils.plain_text(content), published: utils.field(entry, "published") || undefined,
        updated: utils.field(entry, "updated") || undefined, author: utils.field(entry, "author > name"),
      };
    });
    return Result.Ok({ link, language: feed.attrs["xml:lang"] || "", updated: utils.field(feed, "> updated") || undefined, items });
  }

  async trending() {
    const ctx = this.ctx;
    try {
      const request_options = {};
      request_options.headers = {
        Referer: hot_source.home,
        ...request_options.headers
      };
      const fetched = await utils.request_text(ctx, "https://github.com/trending?spoken_language_code=", request_options);
      if (fetched.error) return fetched;
      const parsed = utils.document_nodes(fetched.data);
      if (parsed.error) return parsed;
      const list = utils.rows(parsed.data, "main article.Box-row");
      if (list.error) return list;
      const rows = list.data;
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(utils.attribute(row, "h2 a", "href"));
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url(utils.attribute(row, "h2 a", "href"), hot_source.home);
        if (link.error) return link;
        const pinned = false;
        const raw_rank = null;
        const rank = pinned ? null : raw_rank === undefined || raw_rank === null || raw_rank === '' ? null : Number(raw_rank);
        const heat_text = String(utils.field(row, "a[href$=stargazers]") ?? '').trim();
        const heat_number = heat_text === '' ? NaN : Number(heat_text.replace(/,/g, ''));
        entries.push({
          id: hot_source.id + ':' + id.data,
          title: utils.plain_text(utils.field(row, "h2 a").replace(/\s/g, '')),
          link: link.data,
          rank,
          pinned,
          heat: {
            value: Number.isFinite(heat_number) && heat_number >= 0 ? heat_number : null,
            unit: "累计星标",
            text: heat_text
          }
        });
      }
      ctx.log('榜单解析完成', {
        source: hot_source.id,
        count: entries.length,
        missing_rank: entries.filter(entry => entry.rank === null && !entry.pinned).length
      });
      return Result.Ok({
        title: hot_source.name,
        category: hot_category,
        link: hot_source.home,
        entries
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? 'UPSTREAM_INVALID_RESPONSE');
    }
  }
  async releases() {
    const ctx = this.ctx;
    try {
      const org = String(ctx.params?.org || "");
      const pro = String(ctx.params?.pro || "");
      if (!/^[A-Za-z0-9-]{1,39}$/.test(org)) {
        return Result.Err(
          "org 必须为 1–39 位字母、数字或连字符",
          "INVALID_PARAMETER",
        );
      }
      if (!/^[A-Za-z0-9_.-]{1,100}$/.test(pro) || pro === "." || pro === "..") {
        return Result.Err(
          "pro 必须为 1–100 位字母、数字、下划线、点或连字符，且不能为 . 或 ..",
          "INVALID_PARAMETER",
        );
      }
      const repository = org + "/" + pro;
      const link = "https://github.com/" + repository + "/releases";
      const fetched = await new GithubSite(ctx).release_feed(org, pro);
      if (fetched.error) return fetched;
      const { language, updated, items: rows } = fetched.data;
      const items = rows.map(row => ({ ...row, id: row.id || row.link, author: row.author || org }));
      return Result.Ok({
        id: "github:releases:" + repository,
        title: repository + " Releases",
        link,
        description: repository + " 的 GitHub 发布记录",
        language,
        author: { name: org, uri: "https://github.com/" + org },
        updated,
        items,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  async clip() {
    const ctx = this.ctx;
    const { owner, repo } = ctx.params;
    if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/.test(owner || "") || !/^[a-zA-Z0-9_.-]{1,100}$/.test(repo || "")
      || repo === "." || repo === "..") return Result.Err("无效的 GitHub 仓库地址", "INVALID_PARAMETER");
    const link = "https://github.com/" + owner + "/" + repo;
    const captured = await ctx.clip.capture(link, {
      selector: "article.markdown-body", viewport: { width: 1280, height: 900 }, wait_ms: 1000,
    });
    if (captured.error) return captured;
    return Result.Ok({ title: owner + "/" + repo + " README", link,
      html: captured.data.html, stats: captured.data.stats });
  }
  async detect() {
    const ctx = this.ctx;
    const { owner, repo } = ctx.params;
    if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(owner || "") || !/^[A-Za-z0-9_.-]{1,100}$/.test(repo || "") || repo === "." || repo === "..")
      return Result.Err("无效的 GitHub 仓库地址", "INVALID_PARAMETER");
    const link = "https://github.com/" + owner + "/" + repo + "/releases";
    const fetched = await new GithubSite(ctx).release_feed(owner, repo);
    if (fetched.error) return fetched;
    const items = [];
    for (const row of fetched.data.items) {
      const address = utils.absolute_url(row.link, link);
      if (address.error) return address;
      const id = row.id || address.data, title = row.title;
      if (!id || !title) return Result.Err("发布条目缺少 ID 或标题", "UPSTREAM_INVALID_RESPONSE");
      items.push({ id, data: { title, link: address.data, content: row.content } });
    }
    return Result.Ok({ title: owner + "/" + repo + " Releases 检测", link,
      snapshot: { releases: { type: "list", coverage: "window", scope: "releases-atom", ordered: false, items } } });
  }
}

export { hot_category };
