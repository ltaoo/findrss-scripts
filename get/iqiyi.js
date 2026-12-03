import { IqiyiSeriesRSS } from "@findrss/catalog/iqiyi";
import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "爱奇艺", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"iqiyi-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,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\" data-n=\"iqiyi-hot-favicon\"/></svg>"};
export const permissions = {"cookies": [{"id": "account_0", "origin": "https://cache.video.iqiyi.com", "path_prefix": "/", "names": ["P00001", "P00002", "P00003", "P00004", "QC005", "QD005"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};
export const config_schema = {"type": "object", "additionalProperties": false, "properties": {"cookie": {"type": "string", "writeOnly": true, "title": "平台 Cookie", "description": "可选；仅用于官方页面和元数据接口，不返回或发送到媒体 CDN"}}};

function page_id(value) {
  let id = 0n;
  for (const char of value) id = id * 36n + BigInt(parseInt(char, 36));
  id ^= 0x75706971676cn;
  if (id < 900000n) id = 100n * (id + 900000n);
  return id.toString();
}
function cookie_value(value, name) { return value.split(";").map(part => part.trim()).find(part => part.startsWith(name + "="))?.slice(name.length + 1) || ""; }
class Extractor extends GetScript {
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url, ["www.iqiyi.com", "iqiyi.com", "m.iqiyi.com"]), match = /^\/(v|a)_([a-z0-9]+)\.html$/.exec(input.pathname);
      if (!match) get.fail("需要爱奇艺 v_ 视频或 a_ 专辑链接", "INVALID_PARAMETER");
      const id = page_id(match[2]), link = "https://www.iqiyi.com" + input.pathname;
      const html = await get.request(ctx, link), root = get.document(html);
      if (match[1] === "a") {
        const metadata = get.unwrap(await new IqiyiSeriesRSS().fetch({ ...ctx, params: { album_id: id } }));
        return Result.Ok(get.collection("iqiyi", "album:" + id, metadata.title.replace(/ · 剧集更新$/, ""), link, [...metadata.items].reverse().map((row, index) => ({ id: row.id, title: row.title, url: row.link, order: index + 1 })), { subtype: "series", image: metadata.image || "", description: metadata.description || "" }));
      }
      const init = get.embedded(html, /QiyiPlayerProphetData\s*=/, true), info = init?.videoInfo || {};
      if (info.tvId != null && String(info.tvId) !== id) get.fail("爱奇艺页面视频编号不匹配");
      const cookie = String(ctx.config.cookie || ""), timestamp = String(Date.now()), device_id = get.uuid().replace(/-/g, "");
      const values = { tvid: id, bid: "800", vid: "", src: "01010031010000000000", vt: "0", rs: "1", uid: cookie_value(cookie, "P00003"), ori: "pcw", ps: "1", k_uid: device_id, pt: "0", d: "0", s: "", lid: "0", cf: "0", ct: "0",
        authKey: get.md5(get.md5("") + timestamp + id), k_tag: "1", dfp: "", locale: "zh_cn", pck: cookie_value(cookie, "P00001"), k_err_retries: "0", up: "", qd_v: "a1", tm: timestamp,
        k_ft1: "706436220846084", k_ft4: "1162321298202628", k_ft5: "150994945", k_ft7: "4", fr_300: "120_120_120_120_120_120", fr_500: "120_120_120_120_120_120", fr_600: "120_120_120_120_120_120", fr_800: "120_120_120_120_120_120", fr_1020: "120_120_120_120_120_120",
        bop: encodeURIComponent('{"version":"10.0","dfp":"","b_ft1":28}'), sr: "1", ost: "0", ut: "0" };
      const query = get.query(values), target = "https://cache.video.iqiyi.com/dash?" + query + "&vf=" + get.md5("/dash?" + query + "ulc2h7tka0mdrf2lkb1n6m6mulc2htbn");
      const payload = await get.json(ctx, target, { headers: { ...get.headers(link), ...(cookie ? { Cookie: cookie } : {}) } });
      const data = payload.data;
      if (payload.code !== "A00000") get.fail("爱奇艺播放接口拒绝访问（" + payload.code + "）");
      const status = Number(data?.st || 0);
      if (status && (status < 100 || status >= 200)) get.fail("爱奇艺片源不可用（st=" + status + (status === 502 ? "，当前地区受版权限制" : "，请检查账号、版权或播放权限") + "）");
      if (String(data?.tvid) !== id) get.fail("爱奇艺播放响应的视频编号不匹配");
      const boss = data.boss_ts || data.boss;
      if (boss?.code && boss.code !== "A00000" || Number(boss?.data?.prv || 0) > 0 || Number(data.content?.bossStatus || 0) > 0 && !boss?.code) get.fail("爱奇艺没有完整播放授权或仅返回试看");
      const rows = [...(data.program?.video || [])].filter(row => row.m3u8 && row.ff !== "dash" && Number(row.duration) > 0).sort((a, b) => Number(b.bid) - Number(a.bid));
      let selected, row, last_error;
      for (const candidate of rows) {
        try { selected = await get.hls(ctx, candidate.m3u8, "hls", Number(candidate.duration), link); row = candidate; break; }
        catch (error) { last_error = error; }
      }
      if (!selected) throw last_error || new Error("爱奇艺未返回兼容且完整的 HLS");
      const [width, height] = String(row.scrsz || "").split("x").map(Number);
      for (const item of selected.items) if (item.has_video) { item.width = width || null; item.height = height || null; }
      return Result.Ok(get.media_result("iqiyi", id, info.name || info.title || get.meta(root, "og:title") || utils.field(root, "title"), link, selected.items, { image: get.absolute(info.imageUrl || get.meta(root, "og:image"), link),
        duration: Number(row.duration), manifests: selected.manifests, metadata: { bid: row.bid, album_id: info.albumId ? String(info.albumId) : null }, subtype: "episode" }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/iqiyi/get", name: "爱奇艺内容提取", url: "www.iqiyi.com", maintainers: ["findrss"],
  example: "/iqiyi/get?url=https%3A%2F%2Fwww.iqiyi.com%2Fv_19rrnq8bxw.html",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/iqiyi，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
