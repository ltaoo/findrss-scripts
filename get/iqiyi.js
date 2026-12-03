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
function md5(value) {
  const bytes = Array.from(unescape(encodeURIComponent(value)), char => char.charCodeAt(0));
  const length = bytes.length;
  bytes.push(128);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 0; i < 8; i++) bytes.push(Math.floor(length * 8 / 2 ** (8 * i)) & 255);
  const state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
  const shifts = [[7, 12, 17, 22], [5, 9, 14, 20], [4, 11, 16, 23], [6, 10, 15, 21]];
  for (let offset = 0; offset < bytes.length; offset += 64) {
    const words = Array.from({ length: 16 }, (_, i) => bytes[offset + i * 4] | bytes[offset + i * 4 + 1] << 8 | bytes[offset + i * 4 + 2] << 16 | bytes[offset + i * 4 + 3] << 24);
    let [a, b, c, d] = state;
    for (let i = 0; i < 64; i++) {
      const group = i >> 4;
      const f = group === 0 ? (b & c) | (~b & d) : group === 1 ? (d & b) | (~d & c) : group === 2 ? b ^ c ^ d : c ^ (b | ~d);
      const index = group === 0 ? i : group === 1 ? (5 * i + 1) % 16 : group === 2 ? (3 * i + 5) % 16 : 7 * i % 16;
      const sum = (a + f + Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) + words[index]) | 0;
      const shift = shifts[group][i % 4];
      [a, b, c, d] = [d, (b + ((sum << shift) | (sum >>> (32 - shift)))) | 0, b, c];
    }
    for (const [i, word] of [a, b, c, d].entries()) state[i] = (state[i] + word) | 0;
  }
  return state.flatMap(word => [0, 8, 16, 24].map(shift => ((word >>> shift) & 255).toString(16).padStart(2, "0"))).join("");
}

function page_url(id, type = "v") {
  return "https://www.iqiyi.com/" + type + "_" + (BigInt(id) ^ 0x75706971676cn).toString(36) + ".html";
}

class SeriesCatalog {
  async request(ctx, path, values) {
    const signature = Object.keys(values).sort().map(key => key + "=" + values[key]).join("&") + "&secret_key=howcuteitis";
    values.sign = md5(signature).toUpperCase();
    return utils.request_json(ctx, "https://mesh.if.iqiyi.com/" + path + "?" + Object.entries(values).map(([key, value]) => key + "=" + encodeURIComponent(value)).join("&"), {
      headers: { Referer: "https://www.iqiyi.com/" },
    });
  }

  rows(value, album_id, depth = 0) {
    if (depth > 8 || !value || typeof value !== "object") throw new Error("爱奇艺分集列表结构无效");
    if (Array.isArray(value)) return value.flatMap(row => row?.qipu_id != null ? [row] : this.rows(row, album_id, depth + 1));
    if (value.videos !== undefined) {
      if (value.entity_id && String(value.entity_id) !== album_id || typeof value.videos === "string") return [];
      return this.rows(value.videos, album_id, depth + 1);
    }
    if (value.feature_paged) return Object.values(value.feature_paged).flatMap(page => this.rows(page, album_id, depth + 1));
    return value.data ? this.rows(value.data, album_id, depth + 1) : [];
  }

  async fetch(ctx) {
    try {
      const album_id = ctx.params.album_id;
      if (typeof album_id !== "string" || !/^[1-9]\d{0,19}$/.test(album_id)) return Result.Err("album_id 必须为爱奇艺数字专辑 ID", "INVALID_PARAMETER");
      const device_id = "findrss" + md5(album_id).slice(0, 25);
      let entity_id = album_id, base, rows;
      for (let attempt = 0; attempt < 2; attempt++) {
        const fetched = await this.request(ctx, "tvg/v2/lw/base_info", {
          entity_id, device_id, auth_cookie: "", pcv: "13.062.22175", app_version: "13.062.22175",
          ext: "", app_mode: "standard", scale: "125", timestamp: String(Date.now()), src: "pca_tvg", os: "", conduit_id: "",
        });
        if (fetched.error) return fetched;
        const payload = fetched.data;
        base = payload?.data?.base_data;
        if (payload?.status_code != null && String(payload.status_code) !== "0" || String(base?.qipu_id) !== album_id || !utils.plain_text(base?.title)) throw new Error("爱奇艺未返回匹配的剧集资料，可能已下架或需要登录");
        const blocks = payload.data.template?.tabs?.[0]?.blocks;
        const selector = blocks?.find((block, index) => block.bk_id === "selector_bk" || block.bk_type === "album_episodes" || index === 2 && !block.bk_id && !block.bk_type);
        rows = selector?.data ? this.rows(selector.data, album_id) : [];
        if (rows.length || attempt === 1) break;
        const resolved = await this.request(ctx, "tvg/entity_play_url", { entityId: album_id, appVersion: "13.062.22175", deviceId: device_id, timestamp: String(Math.floor(Date.now() / 1000)) });
        if (resolved.error) return resolved;
        const target = resolved.data?.data;
        if (!["episode", "album_episode"].includes(target?.resolve_type) || !/^[1-9]\d{0,19}$/.test(String(target?.episode_id))) throw new Error("爱奇艺专辑没有提供正片入口");
        entity_id = String(target.episode_id);
      }
      const items = [], seen = new Map(), orders = new Map();
      for (const row of rows) {
        if (row.content_type != null && String(row.content_type) !== "1") continue;
        const identity = utils.identity(row.qipu_id);
        if (identity.error) return identity;
        const id = identity.data, order = Number(row.album_order);
        if (!/^[1-9]\d{0,19}$/.test(id) || !Number.isInteger(order) || order < 1 || order > 5000) throw new Error("爱奇艺正片编号或集序无效");
        if (seen.has(id) && seen.get(id) !== order || orders.has(order) && orders.get(order) !== id) throw new Error("爱奇艺正片集序冲突");
        if (seen.has(id)) continue;
        seen.set(id, order); orders.set(order, id);
        if (row.page_url && row.page_url.replace(/^https?:\/\/(?:www|m)\.iqiyi\.com/, "https://www.iqiyi.com").split(/[?#]/)[0] !== page_url(id)) throw new Error("爱奇艺分集链接与编号不匹配");
        items.push({ id: "iqiyi:episode:" + album_id + ":" + id, title: utils.plain_text(row.title) || base.title + " 第" + order + "集", link: page_url(id), description: utils.plain_text(row.subtitle), order });
      }
      items.sort((a, b) => a.order - b.order);
      if (!items.length || items.some((item, index) => item.order !== index + 1) || base.update_info?.album_finish === true && Number(base.total_episode) > items.length) throw new Error("爱奇艺正片目录缺集或未加载完整");
      const image = utils.absolute_url(base.image_url);
      if (image.error) return image;
      ctx.log("爱奇艺分集解析完成", { album_id, count: items.length });
      return Result.Ok({ id: "iqiyi:series:" + album_id, title: utils.plain_text(base.title) + " · 剧集更新", link: page_url(album_id, "a"), description: utils.plain_text(base.desc), language: "zh-cn", image: image.data, items: items.reverse().map(({ order, ...item }) => item) });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

class Extractor extends GetScript {
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url, ["www.iqiyi.com", "iqiyi.com", "m.iqiyi.com"]), match = /^\/(v|a)_([a-z0-9]+)\.html$/.exec(input.pathname);
      if (!match) get.fail("需要爱奇艺 v_ 视频或 a_ 专辑链接", "INVALID_PARAMETER");
      const id = page_id(match[2]), link = "https://www.iqiyi.com" + input.pathname;
      const html = await get.request(ctx, link), root = get.document(html);
      if (match[1] === "a") {
        const metadata = get.unwrap(await new SeriesCatalog().fetch({ ...ctx, params: { album_id: id } }));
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
