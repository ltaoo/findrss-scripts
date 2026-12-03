import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/niconico.js
/** HOT */

const hot_category = "视频";

export class NiconicoSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const link = "https://www.nicovideo.jp/ranking";
      const fetched = await utils.request_text(ctx, link);
      if (fetched.error) return fetched;
      const parsed = utils.document_nodes(fetched.data);
      if (parsed.error) return parsed;
      const data = parseJSON(utils.attribute(parsed.data, 'meta[name="server-response"]', "content"));
      if (data.error) return data;
      if (data.data?.meta?.status !== 200) return Result.Err("Niconico 榜单请求未成功", "UPSTREAM_INVALID_RESPONSE");
      const list = utils.array_at(data.data, "data.response.$getTeibanRanking.data.items");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Niconico 综合榜为空", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = row?.id;
        if (typeof id !== "string" || !/^(?:(?:sm|so|nm)\d+|\d+)$/.test(id)) return Result.Err("Niconico 视频 ID 无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id)) continue;
        seen.add(id);
        const thumbnail = utils.absolute_url(row.thumbnail?.middleUrl || row.thumbnail?.url);
        if (thumbnail.error) return thumbnail;
        entries.push({ id: "niconico:" + id, title: utils.plain_text(row.title), link: "https://www.nicovideo.jp/watch/" + id,
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}), rank: null, pinned: false,
          heat: { value: row.count?.view ?? null, unit: "播放", text: String(row.count?.view ?? "") } });
      }
      return Result.Ok({ category: hot_category, title: "ニコニコ動画 · 综合排行榜", link, entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
