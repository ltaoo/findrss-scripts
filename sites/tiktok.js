import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/tiktok.js
/** HOT */

const hot_category = "社交";

// Source: https://business-api.tiktok.com/portal/docs?id=1825119032526849

export class TiktokSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const country = String(ctx.params.country || "US").toUpperCase(), days = ctx.params.days || "7";
      if (!/^[A-Z]{2}$/.test(country) || !["1", "7", "30", "120"].includes(days)) return Result.Err("country 使用 US、JP 等地区代码；days 支持 1、7（默认）、30、120", "INVALID_PARAMETER");
      const { advertiser_id, access_token } = ctx.config;
      if (!advertiser_id || !access_token.trim()) return Result.Err("请在脚本配置中填写 advertiser_id 和具有 Discovery API 权限的 access_token", "INVALID_PARAMETER");
      const fetched = await utils.request_json(ctx, "https://business-api.tiktok.com/open_api/v1.3/discovery/trending_list/?discovery_type=HASHTAG&advertiser_id=" + advertiser_id + "&country_code=" + country + "&category_name=ALL&date_range=" + days + "DAY",
        { headers: { "Access-Token": access_token.trim() } });
      if (fetched.error) return fetched;
      if (fetched.data?.code !== 0) return Result.Err("TikTok Discovery API 拒绝请求，请检查令牌、广告账户及接口权限", "UPSTREAM_INVALID_RESPONSE");
      const list = utils.array_at(fetched.data, "data.list");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("TikTok 未返回热门话题", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = utils.identity(row?.hashtag_id);
        if (id.error) return id;
        if (!/^\d+$/.test(id.data) || typeof row.hashtag_name !== "string" || !row.hashtag_name.trim()) return Result.Err("TikTok 话题 ID 或名称无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const name = row.hashtag_name.replace(/^#/, "").trim();
        if (!name) return Result.Err("TikTok 话题名称为空", "UPSTREAM_INVALID_RESPONSE");
        entries.push({ id: "tiktok:hashtag:" + id.data, title: "#" + name, link: "https://www.tiktok.com/tag/" + encodeURIComponent(name),
          rank: row.rank_position == null || row.rank_position === "" ? null : Number(row.rank_position), pinned: false,
          heat: { value: row.posts ?? null, unit: "周期内投稿", text: String(row.posts ?? "") } });
      }
      return Result.Ok({ category: hot_category, title: "TikTok · " + country + " · " + days + " 天热门话题", link: "https://ads.tiktok.com/creative/creativeCenter/trends?region=" + country, entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
