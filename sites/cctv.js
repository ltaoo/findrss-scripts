import { Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

// get/cctv.js

export class CctvSite {
  constructor(ctx) { this.ctx = ctx; }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url, ["tv.cctv.com", "v.cctv.com", "news.cctv.com", "sports.cctv.com"]);
      const html = await get.request(ctx, input.href), root = get.document(html);
      const pid = /\b(?:itemguid|guid)\s*=\s*["']([a-f0-9]{32})["']/i.exec(html)?.[1] || /([a-f0-9]{32})-300\.jpg/i.exec(html)?.[1];
      if (!pid) get.fail("央视页面缺少视频 GUID");
      const tsp = String(Math.floor(Date.now() / 1000)), uid = "00000000000000000000000000000000", vn = "2049";
      const payload = await get.json(ctx, "https://vdn.apps.cntv.cn/api/getHttpVideoInfo.do?" + get.query({ pid, client: "flash", im: "0", tsp, vn, uid, wlan: "", vc: get.md5(tsp + vn + "47899B86370B879139C08EA3B5E88267" + uid).toUpperCase() }), { headers: get.headers("https://v.cctv.com/") });
      if (String(payload.ack).toLowerCase() !== "yes" || payload.is_preview === "1" || payload.is_invalid_copyright === "1" || payload.is_protected === "1") get.fail("央视视频不可播放、受版权限制或只有试看");
      const items = [];
      for (const [group, chapters] of Object.entries(payload.video || {})) {
        if (!/^chapters\d*$/.test(group) || !Array.isArray(chapters)) continue;
        for (const [index, chapter] of chapters.entries()) if (chapter.url) items.push(get.video(chapter.url, group + "-" + index, input.href, { segment: index + 1, segments: chapters.length, quality: group }));
      }
      if (payload.hls_url) items.push(get.video(payload.hls_url, "hls", input.href, { type: "application/vnd.apple.mpegurl" }));
      if (payload.manifest?.audio_mp3) items.push({ id: "audio", url: get.absolute(payload.manifest.audio_mp3, input.href), type: get.mime(payload.manifest.audio_mp3, "audio/mpeg"), media_kind: "audio", has_audio: true, headers: get.headers(input.href) });
      if (!items.some(item => item?.has_video)) get.fail("央视没有返回可用视频流");
      return Result.Ok(get.media_result("cctv", pid, payload.title || get.meta(root, "og:title") || utils.field(root, "title"), input.href, items, {
        image: get.absolute(payload.image, input.href), description: get.meta(root, "description"), duration: Number(payload.video?.totalLength) || null,
        publish_time: get.unwrap(utils.timestamp(payload.f_pgmtime)) || null,
      }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}
