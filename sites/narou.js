import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/narou.js
/** HOT */

const hot_category = "小说";

// Source: https://dev.syosetu.com/man/api/
const hot_periods = {
  daily: { order: "dailypoint", field: "daily_point", output: "dp", name: "日间积分" },
  weekly: { order: "weeklypoint", field: "weekly_point", output: "wp", name: "周间积分" },
  monthly: { order: "monthlypoint", field: "monthly_point", output: "mp", name: "月间积分" },
  quarter: { order: "quarterpoint", field: "quarter_point", output: "qp", name: "季度积分" },
  yearly: { order: "yearlypoint", field: "yearly_point", output: "yp", name: "年度积分" },
  total: { order: "hyoka", field: "global_point", output: "gp", name: "总积分" },
};

export class NarouSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const period = ctx.params.period || "daily";
      if (!Object.hasOwn(hot_periods, period)) return Result.Err("period 支持 daily（默认）、weekly、monthly、quarter、yearly、total", "INVALID_PARAMETER");
      const selected = hot_periods[period];
      const fetched = await utils.request_json(ctx, "https://api.syosetu.com/novelapi/api/?out=json&lim=30&of=t-n-" + selected.output + "&order=" + selected.order);
      if (fetched.error) return fetched;
      const list = utils.array_at(fetched.data);
      if (list.error) return list;
      if (!Number.isInteger(list.data[0]?.allcount) || list.data[0].allcount < 1 || list.data.length < 2) {
        return Result.Err("なろう API 缺少作品列表或返回空榜单", "UPSTREAM_INVALID_RESPONSE");
      }
      const entries = [], seen = new Set();
      for (const row of list.data.slice(1)) {
        const id = row?.ncode;
        if (typeof id !== "string" || !/^N\d{4,}[A-Z]+$/i.test(id)) return Result.Err("なろう作品 N 代码无效", "UPSTREAM_INVALID_RESPONSE");
        const ncode = id.toLowerCase();
        if (seen.has(ncode)) continue;
        seen.add(ncode);
        const score = row[selected.field];
        entries.push({ id: "narou:novel:" + ncode, title: utils.plain_text(row.title), link: "https://ncode.syosetu.com/" + ncode + "/",
          rank: null, pinned: false, heat: { value: score ?? null, unit: selected.name, text: String(score ?? "") } });
      }
      return Result.Ok({ category: hot_category, title: "小説家になろう · " + selected.name + "榜", link: "https://yomou.syosetu.com/", entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
