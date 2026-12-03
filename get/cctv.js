import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "央视视频内容提取", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#98a0ae\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-n=\"website-platform-icon\"><circle cx=\"12\" cy=\"12\" r=\"8.5\" data-n=\"website-icon-circle-1\" /><ellipse cx=\"12\" cy=\"12\" rx=\"3.6\" ry=\"8.5\" data-n=\"website-icon-ellipse-2\" /><path d=\"M3.7 9.4h16.6M3.7 14.6h16.6\" data-n=\"website-icon-path-3\" /></svg>"};

class Extractor extends GetScript {
  async fetch(ctx) {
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

const script = new Extractor();
export const route = {
  path: "/cctv/get", name: "央视视频内容提取", url: "cctv.com", maintainers: ["findrss"],
  example: "/cctv/get?url=https%3A%2F%2Ftv.cctv.com%2F2026%2F12%2F02%2FVIDEvYwy6aoeJuIL2ubmmSfU261202.shtml",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/cctv，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
