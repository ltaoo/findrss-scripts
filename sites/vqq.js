import { utils } from "@findrss/util";
import { Result, RSSScript } from "@findrss/core";
import { get } from "@findrss/get";

// hot/qqvideo_hot.js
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
  "id": "qqvideo-tv-hotsearch",
  "name": "腾讯视频 · 热搜榜",
  "home": "https://v.qq.com/channel/tv"
};

const hot_channel_source = {
  "id": "qqvideo-channel-hotsearch",
  "name": "腾讯视频 · 频道热搜榜",
  "home": "https://v.qq.com/biu/ranks/"
};

const hot_channel_api = "https://pbaccess.video.qq.com/trpc.tencentvideohotlistdata.hotlistdata.DoSearchHotListHttp/getSearchHotListHttp";

const hot_channel_labels = {
  "0": "热搜",
  "1": "电影",
  "2": "电视剧",
  "3": "动漫",
  "6": "游戏",
  "9": "纪录片",
  "10": "综艺",
  "24": "科技",
  "106": "少儿"
};

// rss/vqq.js

// Protocol reference: wx_channels_download/pkg/scraper/vqq (metadata only).
class rss_VqqSeriesRSS extends RSSScript {
  context_params(value) {
    if (typeof value !== "string" || !value || value.length > 65536) throw new Error("腾讯分集分页参数无效");
    return Object.fromEntries(value.split("&").map(pair => {
      const index = pair.indexOf("=");
      if (index < 1) throw new Error("腾讯分集分页参数无效");
      return [pair.slice(0, index), decodeURIComponent(pair.slice(index + 1).replace(/\+/g, " "))];
    }));
  }

  async fetch(ctx) {
    try {
      const cover_id = ctx.params.cover_id;
      if (typeof cover_id !== "string" || !/^[a-zA-Z0-9]{5,32}$/.test(cover_id)) return Result.Err("cover_id 必须为腾讯视频剧集 ID", "INVALID_PARAMETER");
      const link = "https://v.qq.com/x/cover/" + cover_id + ".html";
      const pending = [""], queued = new Set([""]), items = new Map(), orders = new Map();
      let intro;
      for (let index = 0; index < pending.length; index++) {
        if (index >= 100) throw new Error("腾讯分集分页超过限制");
        const params = pending[index] ? this.context_params(pending[index]) : {};
        if (params.cid && params.cid !== cover_id) throw new Error("腾讯分页剧集编号不匹配");
        const fetched = await utils.request_json(ctx, "https://pbaccess.video.qq.com/trpc.vector_layout.page_view.PageService/getPage?video_appid=3000010&vversion_name=8.5.96&vversion_platform=2", {
          method: "POST", headers: { Referer: link, "Content-Type": "application/json" },
          body: JSON.stringify({ page_params: { req_from: "web_vsite", new_mark_label_enabled: "1", is_pc_new_detail_page: "0", is_from_web_flyflow: "1", ...params, cid: cover_id, ...(pending[index] ? { page_id: "web_episode_list", page_type: "detail_operation" } : { vid: "" }) }, page_bypass_params: { params: { caller_id: "3000010", platform_id: "2" }, scene: "desk_detail", app_version: "" }, page_context: {} }),
        });
        if (fetched.error) return fetched;
        const payload = fetched.data;
        if (payload?.need_force_login) return Result.Err("腾讯视频要求登录", "UPSTREAM_AUTH_REQUIRED");
        if (payload?.ret !== 0 || !Array.isArray(payload.data?.CardList)) throw new Error("腾讯未返回有效分集资料");
        const groups = payload.data.CardList;
        for (const group of groups.filter(group => group.type === "pc_introduction")) {
          const metadata = { ...group.params };
          for (const child of Object.values(group.children_list || {})) for (const row of child.cards || []) {
            if (row.params?.["report.cid"] && row.params["report.cid"] !== cover_id) throw new Error("腾讯剧集资料与请求不匹配");
            Object.assign(metadata, row.params);
          }
          intro ||= metadata;
        }
        const episode_groups = groups.filter(group => group.type === "pc_web_episode_list");
        if (!episode_groups.length) throw new Error("腾讯缺少正片选集组件");
        let added = 0;
        for (const group of episode_groups) {
          const tabs = group.params?.tabs ? JSON.parse(group.params.tabs) : [];
          if (!Array.isArray(tabs)) throw new Error("腾讯选集标签无效");
          for (const tab of tabs) if (tab.selected && tab.page_context) queued.add(tab.page_context);
          const contexts = tabs.filter(tab => !tab.selected).map(tab => tab.page_context);
          for (const direction of ["next", "front"]) if (String(group.params?.["has_" + direction]) === "true") contexts.push(group.params[direction + "_page_context"]);
          for (const context of contexts) {
            this.context_params(context);
            if (!queued.has(context)) { queued.add(context); pending.push(context); }
          }
          for (const child of Object.values(group.children_list || {})) {
            if (!Array.isArray(child.cards)) throw new Error("腾讯选集列表无效");
            for (const row of child.cards) {
              const params = row?.params;
              if (params?.is_trailer !== "0" || !/^\d+$/.test(params.title) || !(Number(params.duration) > 0)) continue;
              const id = params.vid, order = Number(params.title);
              if (!/^[a-zA-Z0-9]{5,32}$/.test(id || "") || !Number.isInteger(order) || order < 1 || order > 10000 || params.cid && params.cid !== cover_id) throw new Error("腾讯正片编号、集序或所属剧集无效");
              if (orders.has(order) && orders.get(order) !== id || items.has(id) && items.get(id).order !== order) throw new Error("腾讯正片集序冲突");
              if (items.has(id)) continue;
              const image = utils.absolute_url(params.image_url);
              if (image.error) return image;
              const published = utils.timestamp(params.publish_date);
              if (published.error) return published;
              orders.set(order, id); added++;
              items.set(id, { id: "vqq:episode:" + cover_id + ":" + id, order, title: utils.plain_text(params.play_title || params.full_title || params.c_title_output || params.title), link: "https://v.qq.com/x/cover/" + cover_id + "/" + id + ".html", description: utils.plain_text(params.video_subtitle), image: image.data, ...(published.data ? { published: published.data } : {}) });
            }
          }
        }
        if (index > 0 && added === 0) throw new Error("腾讯分集分页未推进，目录可能不完整");
      }
      const rows = [...items.values()].sort((a, b) => a.order - b.order);
      if (!utils.plain_text(intro?.title || intro?.mod_title) || !rows.length || rows.some((row, index) => row.order !== index + 1)) throw new Error("腾讯缺少剧集名称或正片目录不完整");
      const image = utils.absolute_url(intro.new_pic_vt || intro.cover_image_url);
      if (image.error) return image;
      ctx.log("腾讯视频分集解析完成", { cover_id, count: rows.length });
      return Result.Ok({ id: "vqq:series:" + cover_id, title: utils.plain_text(intro.title || intro.mod_title) + " · 剧集更新", link, description: utils.plain_text(intro.cover_description || intro.introduction || intro.description), image: image.data, language: "zh-cn", items: rows.reverse().map(({ order, ...item }) => item) });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
}

// get/vqq.js

function get_preview(value, duration) {
  if (value == null || value === false || value === 0 || value === "0" || value === "") return false;
  const seconds = Number(value);
  return !Number.isFinite(seconds) || seconds <= 0 || !duration || seconds < duration - 1;
}

export class VqqSite {
  constructor(ctx) { this.ctx = ctx; }
  async qqvideo() {
    const ctx = this.ctx;
    try {
      const request_options = {
        method: "POST",
        headers: {
          Referer: "https://v.qq.com/",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          page_params: {
            rank_channel_id: "100113",
            rank_name: "HotSearch",
            rank_page_size: "30",
            tab_mvl_sub_mod_id: "792ac_19e77Sub_1b2",
            tab_name: "热搜榜",
            tab_type: "hot_rank",
            tab_vl_data_src: "f5200deb4596bbf3",
            page_id: "scms_shake",
            page_type: "scms_shake",
            source_key: "",
            tag_id: "",
            tag_type: "",
            new_mark_label_enabled: "1",
          },
          page_context: {
            page_index: "1",
          },
          flip_info: {
            page_strategy_id: "",
            page_module_id: "792ac_19e77",
            module_strategy_id: {},
            sub_module_id: "20251106065177",
            flip_params: {
              folding_screen_show_num: "",
              is_mvl: "1",
              mvl_strategy_info: "{\"default_strategy_id\":\"06755800b45b49238582a6fa1ad0f5c5\",\"default_version\":\"3836\",\"hit_page_uuid\":\"b5080d97dc694a5fb50eb9e7c99326ac\",\"hit_tab_info\":null,\"gray_status_info\":null,\"bypass_to_un_exp_id\":\"\"}",
              mvl_sub_mod_id: "20251106065177",
              pad_post_show_num: "",
              pad_pro_post_show_num: "",
              pad_pro_small_hor_pic_display_num: "",
              pad_small_hor_pic_display_num: "",
              page_id: "scms_shake",
              page_num: "0",
              page_type: "scms_shake",
              post_show_num: "",
              shake_size: "",
              small_hor_pic_display_num: "",
              source_key: "100113",
              un_policy_id: "06755800b45b49238582a6fa1ad0f5c5",
              un_strategy_id: "06755800b45b49238582a6fa1ad0f5c5",
            },
            relace_children_key: [],
          },
        }),
      };
      request_options.headers = {
        Referer: hot_source.home,
        ...request_options.headers
      };
      const fetched = await utils.request_json(ctx, "https://pbaccess.video.qq.com/trpc.vector_layout.page_view.PageService/getCard?video_appid=3000010&vversion_platform=2", request_options);
      if (fetched.error) return fetched;
      const data = fetched.data;
      if (!data || typeof data !== 'object') return Result.Err('上游未返回数据对象', 'UPSTREAM_INVALID_RESPONSE');
      if (data.need_force_login) return Result.Err('上游要求登录，请更新并授权 Cookie', 'UPSTREAM_AUTH_REQUIRED');
      if (data.error || data.errors?.length || (typeof data.code === 'number' && data.code < 0) || (data.error_code !== undefined && data.error_code !== 0) || (data.ret !== undefined && data.ret !== 0)) return Result.Err('上游拒绝请求，请检查账户权限或验证页面', 'UPSTREAM_INVALID_RESPONSE');
      const list = utils.array_at(data, "data.card.children_list.list.cards");
      if (list.error) return list;
      const rows = list.data;
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(row.id);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url('https://v.qq.com/x/cover/' + encodeURIComponent(id.data) + '.html', hot_source.home);
        if (link.error) return link;
        const pinned = false;
        const raw_rank = row.params?.rank;
        const rank = pinned ? null : raw_rank === undefined || raw_rank === null || raw_rank === '' ? null : Number(raw_rank);
        const heat_text = String(row.params?.hot_value ?? '').trim();
        const heat_number = heat_text === '' ? NaN : Number(heat_text.replace(/,/g, ''));
        entries.push({
          id: hot_source.id + ':' + id.data,
          title: utils.plain_text(row.params?.title),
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
  async qqvideo_channel() {
    const ctx = this.ctx;
    try {
      const channel_id = String(ctx.query?.channel_id ?? "2").trim() || "2";
      if (!/^\d{1,6}$/.test(channel_id)) {
        return Result.Err("channel_id 必须为数字频道 ID，默认 2（电视剧）", "INVALID_PARAMETER");
      }
      const page_size = String(ctx.query?.page_size ?? "20").trim() || "20";
      if (!/^\d{1,2}$/.test(page_size) || Number(page_size) < 1 || Number(page_size) > 50) {
        return Result.Err("page_size 必须为 1-50 的整数，默认 20", "INVALID_PARAMETER");
      }
      const request_options = {
        headers: {
          Referer: hot_channel_source.home
        }
      };
      const url = hot_channel_api + "?ChannelID=" + encodeURIComponent(channel_id)
        + "&PageSize=" + encodeURIComponent(page_size) + "&PageNum=0&SceneID=2";
      const fetched = await utils.request_json(ctx, url, request_options);
      if (fetched.error) return fetched;
      const data = fetched.data;
      if (!data || typeof data !== 'object') return Result.Err('上游未返回数据对象', 'UPSTREAM_INVALID_RESPONSE');
      if (data.need_force_login) return Result.Err('上游要求登录，请更新并授权 Cookie', 'UPSTREAM_AUTH_REQUIRED');
      if (data.error || data.errors?.length || (typeof data.code === 'number' && data.code < 0) || (data.error_code !== undefined && data.error_code !== 0) || (data.ret !== undefined && data.ret !== 0)) return Result.Err('上游拒绝请求，请检查账户权限或验证页面', 'UPSTREAM_INVALID_RESPONSE');
      const results = utils.array_at(data, "data.Results");
      if (results.error) return results;
      const result = results.data[0];
      if (!result) return Result.Err('上游未返回榜单', 'UPSTREAM_INVALID_RESPONSE');
      const list = utils.array_at(result, "Result.ListInfo");
      if (list.error) return list;
      const rows = list.data;
      const entries = [],
        seen = new Set();
      let position = 0;
      for (const row of rows) {
        const raw_id = String(row.ID || row.Query || '').trim();
        if (!raw_id) continue;
        const id = utils.identity(raw_id);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        position += 1;
        const title = utils.plain_text(row.Query);
        if (!title) continue;
        const raw_link = row.ID
          ? 'https://v.qq.com/x/cover/' + encodeURIComponent(String(row.ID)) + '.html'
          : 'https://v.qq.com/x/search/?q=' + encodeURIComponent(title) + '&stag=12';
        const link = utils.absolute_url(raw_link, hot_channel_source.home);
        if (link.error) return link;
        const heat_number = Number(row.HotLevel);
        const thumbnail_value = String(row.HzImgURL || '').trim();
        const thumbnail = thumbnail_value ? utils.absolute_url(thumbnail_value, hot_channel_source.home) : null;
        entries.push({
          id: hot_channel_source.id + ':' + id.data,
          title,
          link: link.data,
          ...(thumbnail && !thumbnail.error ? { thumbnail: thumbnail.data } : {}),
          rank: position,
          pinned: false,
          heat: {
            value: Number.isFinite(heat_number) && heat_number >= 0 ? heat_number : null,
            unit: "热度",
            text: Number.isFinite(heat_number) ? String(heat_number) : ""
          }
        });
      }
      const label = hot_channel_labels[channel_id] || String(result.ChannelName || channel_id);
      ctx.log('榜单解析完成', {
        source: hot_channel_source.id,
        channel_id,
        count: entries.length,
        missing_rank: entries.filter(entry => entry.rank === null).length
      });
      return Result.Ok({
        title: hot_channel_source.name.replace('频道', label),
        category: hot_category,
        link: hot_channel_source.home,
        entries
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? 'UPSTREAM_INVALID_RESPONSE');
    }
  }
  series() { return new rss_VqqSeriesRSS().fetch(this.ctx); }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url, ["v.qq.com", "www.v.qq.com"]);
      const match = /^\/x\/cover\/([A-Za-z0-9]{5,32})(?:\/([A-Za-z0-9]{5,32}))?\.html$/.exec(input.pathname) || /^\/detail\/[A-Za-z0-9]\/([A-Za-z0-9]{5,32})\.html$/.exec(input.pathname);
      const page = /^\/x\/page\/([A-Za-z0-9]{5,32})\.html$/.exec(input.pathname);
      if (!match && !page) get.fail("需要腾讯视频剧集或单集链接", "INVALID_PARAMETER");
      const cid = match?.[1] || "", id = match?.[2] || page?.[1], link = "https://v.qq.com" + input.pathname;
      const html = await get.request(ctx, link), root = get.document(html);
      if (!id) {
        const metadata = get.unwrap(await new rss_VqqSeriesRSS().fetch({ ...ctx, params: { cover_id: cid } }));
        return Result.Ok(get.collection("tencent", "series:" + cid, metadata.title.replace(/ · 剧集更新$/, ""), link, [...metadata.items].reverse().map((row, index) => ({ id: row.id, title: row.title, url: row.link, order: index + 1 })), { subtype: "series", image: metadata.image || "", description: metadata.description || "" }));
      }
      const guid = get.uuid().replace(/-/g, "").slice(0, 16), timestamp = Math.floor(Date.now() / 1000);
      const text = id + "|" + timestamp + "|mg3c3b04ba|3.5.57|" + guid + "|10901|" + link.slice(0, 48) + "|" + get.user_agent.toLowerCase().slice(0, 48) + "||Mozilla|Netscape|Windows x86_64|00|";
      const payload = "|" + [...text].reduce((sum, char) => sum + char.charCodeAt(0), 0) + "|" + text;
      const ckey = await get.crypto("aes-cbc-encrypt", { key: "4f6bdaa39e2f8cb07f5e722d9edef314", iv: "01504af356e619cf2e42bba68c3f70f9", text: payload, space_padding: true });
      const params = { vid: id, cid, cKey: ckey.toUpperCase(), encryptVer: "8.1", spcaptiontype: "0", sphls: "2", dtype: "3", defn: "hd", spsrt: "2", sphttps: "1", otype: "json", spwm: "1", hevclv: "0", drm: "40", spvideo: "4", spsfrhdr: "100",
        host: "v.qq.com", referer: "v.qq.com", ehost: link, appVer: "3.5.57", platform: "10901", guid, flowid: get.uuid().replace(/-/g, "") };
      const cookie = String(ctx.config.cookie || "");
      if (cookie) {
        const cookies = Object.fromEntries(cookie.split(";").map(part => part.trim().split(/=(.*)/s).slice(0, 2)));
        params.logintoken = JSON.stringify({ main_login: "qq", ...Object.fromEntries(["openid", "appid", "access_token", "vuserid", "vusession"].map(name => [name, cookies["vqq_" + name] || ""])) });
      }
      const raw = await get.request(ctx, "https://h5vv6.video.qq.com/getvinfo?" + get.query(params), { headers: { ...get.headers(link), ...(cookie ? { Cookie: cookie } : {}) } });
      const data = get.parse_json(raw.trim().replace(/^QZOutputJson\s*=\s*/, "").replace(/;\s*$/, ""));
      const row = data.vl?.vi?.[0];
      if (data.s && data.s !== "o" || data.vl?.vi?.length !== 1 || String(row?.vid) !== id || !Number(row.td)) get.fail("腾讯视频没有返回匹配的完整片源，请检查账号权限");
      const duration = Number(row.td);
      if (get_preview(data.preview, duration) || get_preview(row.preview, duration) || Number(row.drm || 0) !== 0) get.fail("腾讯视频仅返回试看或不支持的 DRM 片源");
      let selected, last_error;
      for (const entry of row.ul?.ui || []) {
        const target = entry.url + (entry.hls?.pt || entry.hls?.pname || "");
        if (!/\.m3u8(?:[?#]|$)/.test(target)) continue;
        try { selected = await get.hls(ctx, target, "hls", duration, link); break; } catch (error) { last_error = error; }
      }
      if (!selected) throw last_error || new Error("腾讯视频缺少完整 HLS 地址");
      for (const item of selected.items) {
        item.metadata = { ...item.metadata, http_range_bytes: 8183 };
        if (!item.has_video) continue; item.width = Number(row.vw) || null; item.height = Number(row.vh) || null; item.codecs = String(row.hevc) === "1" ? "hevc" : "h264"; }
      return Result.Ok(get.media_result("tencent", id, row.ti || get.meta(root, "og:title") || utils.field(root, "title"), link, selected.items, { duration, image: get.absolute(get.meta(root, "og:image"), link),
        manifests: selected.manifests, subtype: cid ? "episode" : "long_video", metadata: { cid, vid: id } }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
