import { utils } from "@findrss/util";
import { Result } from "@findrss/core";
import { get } from "@findrss/get";

// hot/mango_hot.js
/** HOT */
const hot_category = "娱乐";

const hot_source = {
  id: "mango-hot-search",
  name: "芒果TV · 热搜榜",
  home: "https://so.mgtv.com/",
  api: "https://mobileso.bz.mgtv.com/pc/suggest/v1?allowedRC=1&src=mgtv&_support=10000000",
};

const hot_labels = ["热门内容", "综艺", "电视剧", "电影", "动漫"];

// rss/mgtv.js

// get/mgtv.js

export class MgtvSite {
  constructor(ctx) { this.ctx = ctx; }
  async mango() {
    const ctx = this.ctx;
    try {
      const label = String(ctx.query?.label ?? "热门内容").trim() || "热门内容";
      if (!hot_labels.includes(label)) {
        return Result.Err("label 必须为：热门内容、综艺、电视剧、电影、动漫", "INVALID_PARAMETER");
      }
      const fetched = await utils.request_json(ctx, hot_source.api, {
        headers: { Referer: hot_source.home },
      });
      if (fetched.error) return fetched;
      const data = fetched.data;
      if (!data || typeof data !== "object") return Result.Err("上游未返回数据对象", "UPSTREAM_INVALID_RESPONSE");
      if (typeof data.code === "number" && data.code !== 200) {
        return Result.Err(String(data.msg || "上游返回异常"), "UPSTREAM_INVALID_RESPONSE");
      }
      const groups = utils.array_at(data, "data.topList");
      if (groups.error) return groups;
      const group = groups.data.find(item => item?.label === label);
      if (!group) return Result.Err(`上游未返回「${label}」榜单`, "UPSTREAM_INVALID_RESPONSE");
      const list = utils.array_at(group, "data");
      if (list.error) return list;
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const title = utils.plain_text(row.name);
        if (!title) continue;
        const id = utils.identity(title);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url("https://so.mgtv.com/so?k=" + encodeURIComponent(title), hot_source.home);
        if (link.error) return link;
        const raw_rank = Number(row.index);
        entries.push({
          id: hot_source.id + ":" + label + ":" + id.data,
          title,
          link: link.data,
          rank: Number.isInteger(raw_rank) && raw_rank > 0 ? raw_rank : null,
          pinned: false,
          heat: { value: null, unit: "热度", text: "" },
        });
      }
      ctx.log("榜单解析完成", {
        source: hot_source.id,
        label,
        count: entries.length,
        missing_rank: entries.filter(entry => entry.rank === null).length,
      });
      return Result.Ok({
        title: label === "热门内容" ? hot_source.name : `芒果TV · ${label}热搜榜`,
        category: hot_category,
        link: hot_source.home,
        entries,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? 'UPSTREAM_INVALID_RESPONSE');
    }
  }
  async series() {
    const ctx = this.ctx;
    try {
      const { collection_id, video_id } = ctx.params;
      if (![collection_id, video_id].every(id => typeof id === "string" && /^[1-9]\d{0,19}$/.test(id))) return Result.Err("collection_id 和 video_id 必须为官网播放页中的数字 ID", "INVALID_PARAMETER");
      const link = "https://www.mgtv.com/b/" + collection_id + "/" + video_id + ".html";
      const items = [], seen = new Set(), listed = new Set();
      let info, total_pages, count;
      for (let page = 1; page <= 100; page++) {
        const fetched = await utils.request_json(ctx, "https://pcweb.api.mgtv.com/episode/list?video_id=" + video_id + "&page=" + page + "&size=50", { headers: { Referer: link } });
        if (fetched.error) return fetched;
        const data = fetched.data?.data;
        if (String(fetched.data?.code) !== "200" || !Array.isArray(data?.list) || !utils.plain_text(data.info?.title)) throw new Error("芒果TV未返回有效分集目录");
        const pages = Number(data.total_page), current_count = Number(data.count);
        if (!Number.isInteger(pages) || pages < 1 || pages > 100 || Number(data.current_page) !== page || !Number.isInteger(current_count) || current_count < 0 || current_count > 5000) throw new Error("芒果TV分集分页信息无效");
        if (page === 1) { info = data.info; total_pages = pages; count = current_count; }
        if (pages !== total_pages || current_count !== count || data.info.title !== info.title) throw new Error("芒果TV分页期间剧集资料发生变化");
        let added = 0;
        for (const row of data.list) {
          if (row?.video_id != null) listed.add(String(row.video_id));
          if (String(row?.isIntact) !== "1" || String(row.isnew) === "2") continue;
          const identity = utils.identity(row.video_id);
          if (identity.error) return identity;
          const id = identity.data;
          if (!/^[1-9]\d{0,19}$/.test(id) || String(row.clip_id) !== collection_id || row.url !== "/b/" + collection_id + "/" + id + ".html") throw new Error("芒果TV分集所属专辑或链接不匹配");
          if (seen.has(id)) continue;
          seen.add(id); added++;
          const image = utils.absolute_url(row.img);
          if (image.error) return image;
          // ts is the catalogue upload time; it may precede the displayed release date.
          const published = utils.timestamp(row.t4);
          if (published.error) return published;
          items.push({ id: "mgtv:episode:" + collection_id + ":" + id, title: utils.plain_text(row.t3 || row.t2 || row.t4) || info.title + " 第" + row.t1 + "集", link: "https://www.mgtv.com" + row.url, description: utils.plain_text(row.t2), image: image.data, ...(published.data ? { published: published.data } : {}) });
        }
        if (page < total_pages && added === 0) throw new Error("芒果TV分集分页未推进");
        if (page === total_pages) break;
      }
      if (!items.length || listed.size < count) throw new Error("芒果TV正片目录为空或未加载完整");
      ctx.log("芒果TV分集解析完成", { collection_id, count: items.length });
      return Result.Ok({ id: "mgtv:series:" + collection_id, title: utils.plain_text(info.title) + " · 剧集更新", link, description: utils.plain_text(info.desc), language: "zh-cn", items: items.reverse() });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url, ["www.mgtv.com", "mgtv.com"]), match = /^\/b\/(\d{1,20})\/(\d{1,20})\.html$/.exec(input.pathname);
      if (!match) get.fail("需要芒果 TV /b/<专辑>/<视频>.html 链接", "INVALID_PARAMETER");
      const [, collection_id, id] = match, link = "https://www.mgtv.com" + input.pathname;
      await get.request(ctx, link);
      const did = get.uuid(), token = [...get.base64("did=" + did + "|pno=1030|ver=0.3.0301|clit=" + Math.floor(Date.now() / 1000)).replace(/\+/g, "_").replace(/\//g, "~").replace(/=/g, "-")].reverse().join("");
      const headers = { ...get.headers(link), ...(ctx.config.cookie ? { Cookie: ctx.config.cookie } : {}) };
      const response = await get.json(ctx, "https://pcweb.api.mgtv.com/player/video?" + get.query({ did, suuid: get.uuid(), cxid: "", tk2: token, type: "pch5", video_id: id, _support: "10000000", auth_mode: "", src: "", abroad: "" }), { headers });
      const data = response.data, info = data?.info;
      if (String(response.code) !== "200" || String(info?.video_id) !== id || info.collection_id && String(info.collection_id) !== collection_id || !Number(info.duration)) get.fail("芒果 TV 播放权限、视频身份或完整时长无效");
      if (data.drm?.drmType && !["0", "none"].includes(String(data.drm.drmType))) get.fail("芒果 TV 返回不支持的 DRM 片源");
      if (!data.atc?.pm2 || data.atc.pm2.length > 8192) get.fail("芒果 TV 缺少播放凭证");
      const source = await get.json(ctx, "https://pcweb.api.mgtv.com/player/getSource?" + get.query({ _support: "10000000", tk2: token, pm2: data.atc.pm2, video_id: id, type: "pch5", auth_mode: "", src: "", abroad: "" }), { headers });
      if (String(source.code) !== "200") get.fail("芒果 TV 片源未授权");
      const streams = [...(source.data?.stream || [])].filter(row => row.url && ["HLS", "HLS-TS"].includes(row.fileformat) && ["H264", "H265"].includes(row.videoFormat)).sort((a, b) => Number(b.filebitrate) - Number(a.filebitrate));
      let selected, selected_stream, last_error;
      for (const stream of streams) {
        for (const domain of source.data?.stream_domain || []) {
          if (!/(?:^|\.)(?:mgtv|hitv|hunantv)\.com$/.test(get.url(domain).hostname)) get.fail("芒果 TV 调度域名无效");
          try {
            const dispatch = await get.json(ctx, get.absolute(stream.url, domain), { headers: get.headers(link) });
            if (dispatch.status !== "ok" || !dispatch.info) get.fail("芒果 TV 调度未返回清单");
            selected = await get.hls(ctx, dispatch.info, "hls", Number(info.duration), link); selected_stream = stream; break;
          } catch (error) { last_error = error; }
        }
        if (selected) break;
      }
      if (!selected) throw last_error || new Error("芒果 TV 没有兼容且完整的片源");
      const result = get.media_result("mgtv", id, info.partName || info.title, link, selected.items, { description: info.desc || "", image: get.absolute(info.thumb, link), duration: Number(info.duration), manifests: selected.manifests,
        subtype: "episode", metadata: { collection_id, codec: selected_stream.videoFormat === "H265" ? "hevc" : "h264", bitrate: Number(selected_stream.filebitrate) || null } });
      return Result.Ok(result);
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
