import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/mastodon.js
/** HOT */

const hot_category = "社交";

const hot_types = { links: "热门链接", tags: "热门话题", statuses: "热门动态" };

export class MastodonSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const type = ctx.params.type || "links";
      if (!Object.hasOwn(hot_types, type)) return Result.Err("type 支持 links（默认）、tags、statuses", "INVALID_PARAMETER");
      const home = "https://mastodon.social";
      const fetched = await utils.request_json(ctx, home + "/api/v1/trends/" + type + "?limit=20");
      if (fetched.error) return fetched;
      const list = utils.array_at(fetched.data);
      if (list.error) return list;
      if (!list.data.length) return Result.Err("Mastodon 实例未返回趋势列表", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const link = utils.absolute_url(row?.url, home);
        if (link.error) return link;
        if (!link.data) return Result.Err("Mastodon 趋势条目缺少链接", "UPSTREAM_INVALID_RESPONSE");
        const id = utils.identity(type === "statuses" ? row.id : link.data);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const text = String((type === "statuses" ? row.favourites_count : row.history?.[0]?.uses) ?? "");
        const thumbnail = utils.absolute_url(type === "links" ? row.image : type === "statuses" ? row.media_attachments?.[0]?.preview_url : "", home);
        if (thumbnail.error) return thumbnail;
        const title = type === "links" ? utils.plain_text(row.title) : type === "tags" ? "#" + (row.name || "")
          : (utils.plain_text(row.spoiler_text || row.content) || utils.plain_text(row.account?.display_name) || utils.plain_text(row.account?.acct)).slice(0, 200);
        if (type === "tags" && !row.name) return Result.Err("Mastodon 话题缺少名称", "UPSTREAM_INVALID_RESPONSE");
        entries.push({ id: "mastodon.social:" + type + ":" + id.data, title, link: link.data,
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}), rank: null, pinned: false,
          heat: { value: text === "" ? null : Number(text), unit: type === "statuses" ? "点赞" : "当日分享次数", text } });
      }
      return Result.Ok({ category: hot_category, title: "Mastodon · " + hot_types[type],
        link: home + "/explore" + (type === "statuses" ? "" : "/" + type), entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
