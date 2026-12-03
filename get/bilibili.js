import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";

export const kind = "get";
export const version = "1.0.0";
export const platform = {
  name: "哔哩哔哩",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" data-n="bilibili-platform-icon"><path fill="none" stroke="#00a1d6" stroke-linecap="round" stroke-width="3" d="m8 7-3-5m16 5 3-5" data-n="bilibili-icon-path-1" /><path fill="#00a1d6" d="M7 6h18a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V13a7 7 0 0 1 7-7Z" data-n="bilibili-icon-path-2" /><path fill="#fff" d="M6 10h20a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2Z" data-n="bilibili-icon-path-3" /><rect x="8" y="14" width="4" height="6" rx="2" fill="#00a1d6" data-n="bilibili-icon-rect-4" /><rect x="20" y="14" width="4" height="6" rx="2" fill="#00a1d6" data-n="bilibili-icon-rect-5" /></svg>',
};
export const permissions = {
  cookies: ["www.bilibili.com", "api.bilibili.com"].map((host, index) => ({
    id: "account_" + index, origin: "https://" + host, path_prefix: "/",
    names: ["SESSDATA", "bili_jct", "DedeUserID", "DedeUserID__ckMd5", "buvid3", "buvid4", "buvid_fp", "b_nut", "_uuid", "sid"],
    purpose: "读取用户授权的 B 站视频页面和播放地址，未提供 Cookie 时匿名提取公开视频",
  })),
};

const user_agent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36";

class BilibiliGet extends GetScript {
  async fetch(ctx) {
    try {
      const input = String(ctx.query.url || "");
      const match = /^https:\/\/(?:(?:www|m)\.)?bilibili\.com\/video\/(BV[0-9A-Za-z]{10}|av[1-9]\d{0,19})\/?(?:\?([^#]*))?(?:#.*)?$/.exec(input);
      const short = /^https:\/\/b23\.tv\/[A-Za-z0-9]+(?:\?([^#]*))?(?:#.*)?$/.exec(input);
      if (!match && !short) return Result.Err("需要有效的 B 站 BV/av 视频或 b23.tv 链接 url", "INVALID_PARAMETER");
      const requested_page = /(?:^|&)p=([^&]*)/.exec(match?.[2] || short?.[1] || "")?.[1];
      if (requested_page !== undefined && (!/^[1-9]\d{0,3}$/.test(requested_page)))
        return Result.Err("分 P 参数 p 必须为 1–9999 的整数", "INVALID_PARAMETER");
      const page_url = match ? "https://www.bilibili.com/video/" + match[1] + "/" + (requested_page ? "?p=" + requested_page : "") : input;
      const headers = { "User-Agent": user_agent, Referer: "https://www.bilibili.com/" };
      const fetched = await BilibiliGet.request_text(ctx, page_url, { headers }, match ? "account_0" : "");
      if (fetched.error) return fetched;
      let state = {};
      if (/\b__INITIAL_STATE__\s*=/.test(fetched.data)) {
        const parsed = utils.embedded_json(fetched.data, /\b__INITIAL_STATE__\s*=/);
        if (parsed.error) return parsed;
        state = parsed.data;
      }
      let video = state.videoData;
      if (!video?.bvid || !Array.isArray(video.pages)) {
        if (!match) return Result.Err("B 站短链未返回视频信息，请使用完整 BV/av 链接", "UPSTREAM_INVALID_RESPONSE");
        const parameter = match[1].startsWith("BV") ? "bvid=" + match[1] : "aid=" + match[1].slice(2);
        const result = await BilibiliGet.request_json(ctx, "https://api.bilibili.com/x/web-interface/view?" + parameter, { headers });
        if (result.error) return result;
        video = result.data;
      }
      if (!/^BV[0-9A-Za-z]{10}$/.test(video?.bvid || "") || !video.title || !Array.isArray(video.pages))
        return Result.Err("B 站缺少视频标题、BV 号或分 P 列表", "UPSTREAM_INVALID_RESPONSE");
      if (match && (match[1].startsWith("BV") ? video.bvid !== match[1] : String(video.aid) !== match[1].slice(2)))
        return Result.Err("B 站页面视频 ID 不匹配", "UPSTREAM_INVALID_RESPONSE");
      const page_number = Number(requested_page || (short ? state.p : 1) || 1);
      const part = video.pages.find(page => page.page === page_number);
      if (!part) return Result.Err("B 站视频不存在第 " + page_number + " P", "INVALID_PARAMETER");
      if (!/^[1-9]\d*$/.test(String(part.cid)) || typeof part.cid === "number" && !Number.isSafeInteger(part.cid))
        return Result.Err("B 站分 P 缺少有效 CID", "UPSTREAM_INVALID_RESPONSE");
      const link = "https://www.bilibili.com/video/" + video.bvid + "/" + (page_number > 1 ? "?p=" + page_number : "");
      const media_headers = { "User-Agent": user_agent, Referer: link };
      const played = await BilibiliGet.request_json(ctx,
        "https://api.bilibili.com/x/player/playurl?otype=json&fnver=0&fnval=4048&qn=80&bvid=" + video.bvid + "&cid=" + part.cid,
        { headers: media_headers });
      if (played.error) return played;
      const items = BilibiliGet.media_items(played.data, media_headers);
      if (!items.some(item => item.has_video)) return Result.Err("B 站未返回可用视频地址，请检查登录、地区或付费限制", "UPSTREAM_INVALID_RESPONSE");
      const owner = video.owner || state.upData;
      return Result.Ok({ platform_id: "bilibili", id: video.bvid + "-" + part.cid, title: video.title + (video.pages.length > 1 ? " · " + part.part : ""),
        link, description: video.desc || "", image: String(part.first_frame || video.pic || "").replace(/^\/\//, "https://"),
        publish_time: video.pubdate ? Number(video.pubdate) * 1000 : null, view_count: video.stat?.view === undefined ? null : Number(video.stat.view),
        account: owner?.mid ? { external_id: String(owner.mid), nickname: owner.name || "", avatar_url: String(owner.face || "").replace(/^\/\//, "https://"),
          profile_url: "https://space.bilibili.com/" + encodeURIComponent(owner.mid) } : null,
        duration: Number(part.duration || 0), metadata: { page: page_number, cid: String(part.cid), bvid: video.bvid }, items });
    } catch (error) {
      return Result.Err(error, "UPSTREAM_INVALID_RESPONSE");
    }
  }

  static async request_text(ctx, url, options, permission = "account_1") {
    const acquired = permission ? await ctx.cookies.get(permission) : null;
    const cookies = acquired && !acquired.error ? acquired.data : undefined;
    const result = await utils.request_text(ctx, url, { ...options, ...(cookies ? { cookies } : {}) });
    if (cookies && result.error?.code === "SCRIPT_COOKIE_PERMISSION_REQUIRED") return utils.request_text(ctx, url, options);
    return result;
  }

  static async request_json(ctx, url, options) {
    const result = await BilibiliGet.request_text(ctx, url, options);
    if (result.error) return result;
    const parsed = parseJSON(result.data);
    if (parsed.error) return parsed;
    if (parsed.data?.code !== 0) return Result.Err("B 站接口拒绝请求（" + parsed.data?.code + "）：" + (parsed.data?.message || "未知错误"), "UPSTREAM_INVALID_RESPONSE");
    return Result.Ok(parsed.data.data);
  }

  static media_items(data, headers) {
    const items = [];
    for (const kind of ["video", "audio"]) {
      for (const stream of data?.dash?.[kind] || []) {
        const candidates = [stream.baseUrl || stream.base_url, ...(stream.backupUrl || stream.backup_url || [])].filter(Boolean);
        // MCDN 是面向播放器的 P2P 节点；下载使用接口同时提供的普通 CDN 镜像。
        const urls = candidates.filter(url => !/^https?:\/\/[^/]*\.mcdn\.bilivideo\.cn(?::\d+)?\//i.test(url));
        const url = urls[0];
        if (!url || stream.drm_type) continue;
        items.push({ id: kind + "-" + stream.id + "-" + (stream.codecid || stream.codecs || ""), url,
          type: stream.mimeType || stream.mime_type || kind + "/mp4", codecs: stream.codecs || "",
          quality: data.support_formats?.find(format => format.quality === stream.id)?.new_description || String(stream.id),
          width: stream.width || 0, height: stream.height || 0, bitrate: stream.bandwidth || 0,
          fps: String(stream.frameRate || stream.frame_rate || "0").split("/").reduce((value, part, index) => index ? value / Number(part) : Number(part), 0),
          backup_urls: urls.slice(1),
          has_video: kind === "video", has_audio: kind === "audio", headers });
      }
    }
    if (!items.some(item => item.has_video)) {
      for (const [index, segment] of (data?.durl || []).entries()) {
        if (!segment.url) continue;
        items.push({ id: "segment-" + (index + 1), url: segment.url,
          type: /flv/i.test(data.format || "") ? "video/x-flv" : "video/mp4",
          quality: String(data.quality || ""), length: String(segment.size || ""), segment: index + 1,
          segments: data.durl.length, has_video: true, has_audio: true, headers });
      }
    }
    return items;
  }
}

const script = new BilibiliGet();
export const route = {
  path: "/bilibili/get", name: "哔哩哔哩视频提取", url: "www.bilibili.com", maintainers: ["findrss"],
  example: "/bilibili/get?url=https%3A%2F%2Fwww.bilibili.com%2Fvideo%2FBV17x411w7KC%2F",
  example_name: "保加利亚妖王 AZIS 视频合辑 · P1",
  parameters: { url: "必填：B 站 BV/av 视频链接或 b23.tv 短链；视频链接可带 ?p=2 选择分 P，默认第 1 P" },
  cache: false,
  description: "先访问视频页，再获取所选分 P 的 DASH 视频、音频直链；兼容 durl 分段格式。返回的 items 包含下载所需请求头及音视频分离信息。可选已授权 Cookie，未提供时匿名提取；清晰度和可用性受账号、地区及风控限制。地址会过期，不合并或代理下载媒体，暂不支持番剧和课程。",
  handler: ctx => script.run(ctx),
};
