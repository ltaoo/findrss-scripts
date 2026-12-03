import { utils } from "@findrss/util";
import { Result, RSSScript } from "@findrss/core";
import { get } from "@findrss/get";

// hot/iqiyi_hot.js
/** HOT */
const hot_category = "娱乐";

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
  "id": "iqiyi-hot-ranklist",
  "name": "爱奇艺 · 热播榜",
  "home": "https://www.iqiyi.com"
};

const hot_rank_source = {
  id: "iqiyi-rank-list",
  name: "爱奇艺 · 风云榜",
  home: "https://www.iqiyi.com/trending/"
};

const hot_rank_api = "https://cards.iqiyi.com/views_category/3.0/rank_list";

const hot_rank_categories = {
  "-1": "总榜",
  "1": "电影",
  "2": "电视剧",
  "3": "纪录片",
  "4": "动漫",
  "6": "综艺",
  "15": "少儿",
  "17": "体育",
  "912": "知识"
};

const hot_rank_query_pairs = [
  ["from_type", "3"],
  ["rec_tags", ""],
  ["page_st", "1"],
  ["rankNewStyle", "1"],
  ["tag", "0"],
  ["from_category_id", "8192"],
  ["card_v", "3.0"],
  ["from_subtype", "6"],
  ["psp_status", "1"],
  ["dev_os", "10"],
  ["app_k", "h5_8e48946f144759d86a50075555fd5862"],
  ["net_sts", "1"],
  ["req_from", "h5"],
  ["qyid", "h5_webview"],
  ["platform_id", "12"],
  ["secure_p", "1"],
  ["secure_v", "1"],
  ["dev_ua", "h5"],
  ["app_v", "12.6.5"],
  ["layout_v", "87.9999.1622018362"]
];

// rss/iqiyi.js

// Protocol reference: wx_channels_download/pkg/scraper/iqiyi (metadata only).
function rss_md5(value) {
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

function rss_page_url(id, type = "v") {
  return "https://www.iqiyi.com/" + type + "_" + (BigInt(id) ^ 0x75706971676cn).toString(36) + ".html";
}

class rss_IqiyiSeriesRSS extends RSSScript {
  async request(ctx, path, values) {
    const signature = Object.keys(values).sort().map(key => key + "=" + values[key]).join("&") + "&secret_key=howcuteitis";
    values.sign = rss_md5(signature).toUpperCase();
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
      const device_id = "findrss" + rss_md5(album_id).slice(0, 25);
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
        if (row.page_url && row.page_url.replace(/^https?:\/\/(?:www|m)\.iqiyi\.com/, "https://www.iqiyi.com").split(/[?#]/)[0] !== rss_page_url(id)) throw new Error("爱奇艺分集链接与编号不匹配");
        items.push({ id: "iqiyi:episode:" + album_id + ":" + id, title: utils.plain_text(row.title) || base.title + " 第" + order + "集", link: rss_page_url(id), description: utils.plain_text(row.subtitle), order });
      }
      items.sort((a, b) => a.order - b.order);
      if (!items.length || items.some((item, index) => item.order !== index + 1) || base.update_info?.album_finish === true && Number(base.total_episode) > items.length) throw new Error("爱奇艺正片目录缺集或未加载完整");
      const image = utils.absolute_url(base.image_url);
      if (image.error) return image;
      ctx.log("爱奇艺分集解析完成", { album_id, count: items.length });
      return Result.Ok({ id: "iqiyi:series:" + album_id, title: utils.plain_text(base.title) + " · 剧集更新", link: rss_page_url(album_id, "a"), description: utils.plain_text(base.desc), language: "zh-cn", image: image.data, items: items.reverse().map(({ order, ...item }) => item) });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

// get/iqiyi.js

function get_page_id(value) {
  let id = 0n;
  for (const char of value) id = id * 36n + BigInt(parseInt(char, 36));
  id ^= 0x75706971676cn;
  if (id < 900000n) id = 100n * (id + 900000n);
  return id.toString();
}

function get_cookie_value(value, name) { return value.split(";").map(part => part.trim()).find(part => part.startsWith(name + "="))?.slice(name.length + 1) || ""; }

export class IqiyiSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const request_options = {};
      request_options.headers = {
        Referer: hot_source.home,
        ...request_options.headers
      };
      const fetched = await utils.request_json(ctx, "https://mesh.if.iqiyi.com/portal/lw/v7/channel/card/videoTab?channelName=recommend&data_source=v7_rec_sec_hot_rank_list&tempId=85&count=30&block_id=hot_ranklist&device=14a4b5ba98e790dce6dc07482447cf48&from=webapp", request_options);
      if (fetched.error) return fetched;
      const data = fetched.data;
      if (!data || typeof data !== 'object') return Result.Err('上游未返回数据对象', 'UPSTREAM_INVALID_RESPONSE');
      if (data.need_force_login) return Result.Err('上游要求登录，请更新并授权 Cookie', 'UPSTREAM_AUTH_REQUIRED');
      if (data.error || data.errors?.length || (typeof data.code === 'number' && data.code < 0) || (data.error_code !== undefined && data.error_code !== 0)) return Result.Err('上游拒绝请求，请检查账户权限或验证页面', 'UPSTREAM_INVALID_RESPONSE');
      const list = utils.array_at(data, "items.0.video.0.data");
      if (list.error) return list;
      const rows = list.data;
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(row.entity_id);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url(row.page_url, hot_source.home);
        if (link.error) return link;
        const pinned = false;
        const raw_rank = row.rank;
        const rank = pinned ? null : raw_rank === undefined || raw_rank === null || raw_rank === '' ? null : Number(raw_rank);
        const heat_text = String(row.hotScore ?? '').trim();
        const heat_number = heat_text === '' ? NaN : Number(heat_text.replace(/,/g, ''));
        entries.push({
          id: hot_source.id + ':' + id.data,
          title: utils.plain_text(row.title),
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
  async rank_list() {
    const ctx = this.ctx;
    try {
      const category_id = String(ctx.query?.category_id ?? "-1").trim() || "-1";
      if (!/^(?:-1|[1-9]\d{0,5})$/.test(category_id)) {
        return Result.Err("category_id 必须为风云榜分类数字 ID，默认 -1（总榜）", "INVALID_PARAMETER");
      }
      const query = hot_rank_query_pairs.map(pair => pair[0] + "=" + encodeURIComponent(pair[1]));
      query.unshift("category_id=" + encodeURIComponent(category_id));
      query.push("req_sn=" + encodeURIComponent(String(Date.now())));
      const request_options = { headers: { Referer: "https://m.iqiyi.com/ranklist.html" } };
      const fetched = await utils.request_json(ctx, hot_rank_api + "?" + query.join("&"), request_options);
      if (fetched.error) return fetched;
      const data = fetched.data;
      if (!data || typeof data !== 'object') return Result.Err('上游未返回数据对象', 'UPSTREAM_INVALID_RESPONSE');
      if (data.need_force_login) return Result.Err('上游要求登录，请更新并授权 Cookie', 'UPSTREAM_AUTH_REQUIRED');
      if (data.error || data.errors?.length || (typeof data.error_code === 'number' && data.error_code !== 0) || (data.code !== undefined && Number(data.code) !== 0)) {
        return Result.Err(data.message ? '上游拒绝请求：' + data.message : '上游拒绝请求，请检查账户权限或验证页面', 'UPSTREAM_INVALID_RESPONSE');
      }
      const cards = Array.isArray(data.cards) ? data.cards : [];
      const entries = [],
        seen = new Set();
      for (const card of cards) {
        const blocks = Array.isArray(card?.blocks) ? card.blocks : [];
        for (const row of blocks) {
          const album_id = row?.actions?.click_event?.data?.album_id;
          if (!album_id) continue;
          const id = utils.identity(album_id);
          if (id.error) return id;
          if (seen.has(id.data)) continue;
          seen.add(id.data);
          const raw_link = String(row.other?.h5_url || '').replace(/^https?:\/\/m\.iqiyi\.com/i, 'https://www.iqiyi.com');
          const link = utils.absolute_url(raw_link || hot_rank_source.home, hot_rank_source.home);
          if (link.error) return link;
          const raw_rank = row.images?.[0]?.marks?.lu_mark?.t;
          const rank_number = Number(raw_rank);
          const rank = Number.isInteger(rank_number) && rank_number > 0 ? rank_number : null;
          const heat_meta = (row.metas || []).find(meta => meta && meta.meta_class === 'b823_1_meta5') ||
            (row.metas || []).find(meta => meta && Array.isArray(meta.spans));
          let heat_text = '';
          if (heat_meta) {
            const parts = [];
            for (const span of heat_meta.spans || []) {
              if (String(span.content_type) === '0' && span.content) parts.push(String(span.content));
            }
            heat_text = parts.join('').trim();
          }
          const heat_number = heat_text === '' ? NaN : Number(heat_text.replace(/,/g, ''));
          const thumbnail_value = row.images?.[0]?.url;
          const thumbnail = thumbnail_value ? utils.absolute_url(thumbnail_value, hot_rank_source.home) : null;
          entries.push({
            id: hot_rank_source.id + ':' + id.data,
            title: utils.plain_text(row.metas?.[0]?.text),
            link: link.data,
            ...(thumbnail && !thumbnail.error ? { thumbnail: thumbnail.data } : {}),
            rank,
            pinned: false,
            heat: {
              value: Number.isFinite(heat_number) && heat_number >= 0 ? heat_number : null,
              unit: "热度",
              text: heat_text
            }
          });
        }
      }
      const category_label = hot_rank_categories[category_id] || category_id;
      ctx.log('榜单解析完成', {
        source: hot_rank_source.id,
        category_id,
        count: entries.length,
        missing_rank: entries.filter(entry => entry.rank === null).length
      });
      return Result.Ok({
        title: hot_rank_source.name + (category_label === '总榜' ? '热播榜' : category_label + '热播榜'),
        category: hot_category,
        link: hot_rank_source.home,
        entries
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? 'UPSTREAM_INVALID_RESPONSE');
    }
  }
  series() { return new rss_IqiyiSeriesRSS().fetch(this.ctx); }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url, ["www.iqiyi.com", "iqiyi.com", "m.iqiyi.com"]), match = /^\/(v|a)_([a-z0-9]+)\.html$/.exec(input.pathname);
      if (!match) get.fail("需要爱奇艺 v_ 视频或 a_ 专辑链接", "INVALID_PARAMETER");
      const id = get_page_id(match[2]), link = "https://www.iqiyi.com" + input.pathname;
      const html = await get.request(ctx, link), root = get.document(html);
      if (match[1] === "a") {
        const metadata = get.unwrap(await new rss_IqiyiSeriesRSS().fetch({ ...ctx, params: { album_id: id } }));
        return Result.Ok(get.collection("iqiyi", "album:" + id, metadata.title.replace(/ · 剧集更新$/, ""), link, [...metadata.items].reverse().map((row, index) => ({ id: row.id, title: row.title, url: row.link, order: index + 1 })), { subtype: "series", image: metadata.image || "", description: metadata.description || "" }));
      }
      const init = get.embedded(html, /QiyiPlayerProphetData\s*=/, true), info = init?.videoInfo || {};
      if (info.tvId != null && String(info.tvId) !== id) get.fail("爱奇艺页面视频编号不匹配");
      const cookie = String(ctx.config.cookie || ""), timestamp = String(Date.now()), device_id = get.uuid().replace(/-/g, "");
      const values = { tvid: id, bid: "800", vid: "", src: "01010031010000000000", vt: "0", rs: "1", uid: get_cookie_value(cookie, "P00003"), ori: "pcw", ps: "1", k_uid: device_id, pt: "0", d: "0", s: "", lid: "0", cf: "0", ct: "0",
        authKey: get.md5(get.md5("") + timestamp + id), k_tag: "1", dfp: "", locale: "zh_cn", pck: get_cookie_value(cookie, "P00001"), k_err_retries: "0", up: "", qd_v: "a1", tm: timestamp,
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

export { hot_category };
