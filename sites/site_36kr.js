import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/36kr.js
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
const hot_quick_source = {
  "id": "36kr-quick",
  "name": "36氪 · 快讯",
  "home": "https://36kr.com"
};

const hot_renqi_source = {
  "id": "36kr-renqi",
  "name": "36氪 · 人气榜",
  "home": "https://36kr.com"
};

export class Site36krSite {
  constructor(ctx) { this.ctx = ctx; }
  async source36kr_quick() {
    const ctx = this.ctx;
    try {
      const request_options = {};
      request_options.headers = {
        Referer: hot_quick_source.home,
        ...request_options.headers
      };
      const fetched = await utils.request_text(ctx, "https://www.36kr.com/newsflashes", request_options);
      if (fetched.error) return fetched;
      const parsed = utils.document_nodes(fetched.data);
      if (parsed.error) return parsed;
      const list = utils.rows(parsed.data, ".newsflash-item");
      if (list.error) return list;
      const rows = list.data;
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(utils.attribute(row, "a.item-title", "href"));
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url(utils.attribute(row, "a.item-title", "href"), "https://www.36kr.com/");
        if (link.error) return link;
        const pinned = false;
        const raw_rank = null;
        const rank = pinned ? null : raw_rank === undefined || raw_rank === null || raw_rank === '' ? null : Number(raw_rank);
        const heat_text = String('' ?? '').trim();
        const heat_number = heat_text === '' ? NaN : Number(heat_text.replace(/,/g, ''));
        entries.push({
          id: hot_quick_source.id + ':' + id.data,
          title: utils.plain_text(utils.field(row, "a.item-title")),
          link: link.data,
          rank,
          pinned,
          heat: {
            value: Number.isFinite(heat_number) && heat_number >= 0 ? heat_number : null,
            unit: "热度",
            text: heat_text
          }
        });
      }
      ctx.log('榜单解析完成', {
        source: hot_quick_source.id,
        count: entries.length,
        missing_rank: entries.filter(entry => entry.rank === null && !entry.pinned).length
      });
      return Result.Ok({
        title: hot_quick_source.name,
        category: hot_category,
        link: hot_quick_source.home,
        entries
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? 'UPSTREAM_INVALID_RESPONSE');
    }
  }
  async source36kr_renqi() {
    const ctx = this.ctx;
    try {
      const day = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
      const acquired = await ctx.cookies.get("kr36");
      if (acquired.error) return acquired;
      const fetched = await utils.request_text(ctx, "https://36kr.com/hot-list/renqi/" + day + "/1", {
        cookies: acquired.data,
        headers: {
          Referer: hot_renqi_source.home,
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36",
        },
      });
      if (fetched.error) return fetched;
      if (/__waf_verification_challenge|_wafchallengeid|正在进行安全检测/.test(fetched.data) && !/window\.initialState\s*=/.test(fetched.data)) {
        return Result.Err("36氪返回访问验证页，请在浏览器完成验证后同步并授权 36kr.com 的验证 Cookie；若仍失败，可能是上游限制了服务端 IP", "UPSTREAM_AUTH_REQUIRED");
      }
      const parsed = utils.embedded_json(fetched.data, /window\.initialState\s*=/);
      if (parsed.error) return parsed;
      const list = utils.array_at(parsed.data, "hotListDetail.articleList.itemList");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("36氪人气榜为空", "UPSTREAM_INVALID_RESPONSE");
      const rows = list.data;
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(row.itemId);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url('/p/' + encodeURIComponent(id.data), hot_renqi_source.home);
        if (link.error) return link;
        const pinned = false;
        const raw_rank = row.rank;
        const rank = pinned ? null : raw_rank === undefined || raw_rank === null || raw_rank === '' ? null : Number(raw_rank);
        // 页面将 statHot 显示为 w（万）热度。
        const raw_heat = String(row.statHot ?? '').trim();
        const heat_text = raw_heat === '' ? '' : raw_heat + 'w 热度';
        const heat_number = raw_heat === '' ? NaN : Math.round(Number(raw_heat) * 10000);
        entries.push({
          id: hot_renqi_source.id + ':/p/' + id.data,
          title: utils.plain_text(row.widgetTitle),
          link: link.data,
          rank,
          pinned,
          heat: {
            value: Number.isFinite(heat_number) && heat_number >= 0 ? heat_number : null,
            unit: "热度",
            text: heat_text
          }
        });
      }
      ctx.log('榜单解析完成', {
        source: hot_renqi_source.id,
        count: entries.length,
        missing_rank: entries.filter(entry => entry.rank === null && !entry.pinned).length
      });
      return Result.Ok({
        title: hot_renqi_source.name,
        category: hot_category,
        link: hot_renqi_source.home,
        entries
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? 'UPSTREAM_INVALID_RESPONSE');
    }
  }
}

export { hot_category };
