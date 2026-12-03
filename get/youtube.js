import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";

export const kind = "get";
export const version = "1.0.0";
export const platform = {
  name: "YouTube",
  icon: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" data-n="youtube-platform-icon"><rect width="32" height="22" y="5" rx="5" fill="#ff0033" data-n="youtube-icon-rect-1" /><path fill="#fff" d="m13 12 8 4-8 5z" data-n="youtube-icon-path-2" /></svg>',
};

const page_user_agent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.5 Safari/605.1.15";
const user_agent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";

class YoutubeGet extends GetScript {
  async fetch(ctx) {
    try {
      const match = /^https:\/\/(?:(?:www\.|m\.|music\.)?youtube\.com\/(?:watch\?([^#]*)|(?:shorts|embed|live)\/([\w-]{11})(?:[/?#]|$))|youtu\.be\/([\w-]{11})(?:[/?#]|$))/i.exec(ctx.query.url || "");
      const id = match?.[2] || match?.[3] || /(?:^|&)v=([^&]*)/.exec(match?.[1] || "")?.[1] || "";
      if (!/^[\w-]{11}$/.test(id)) return Result.Err("需要有效的 YouTube 视频链接 url", "INVALID_PARAMETER");
      const link = "https://www.youtube.com/watch?v=" + id;
      const headers = { "User-Agent": user_agent, Referer: link, "Accept-Language": "en-US,en;q=0.9" };
      const page = await utils.request_text(ctx, link, { headers: { ...headers, "User-Agent": page_user_agent, Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" } });
      if (page.error) return page;
      const config = {};
      for (const match of page.data.matchAll(/\bytcfg\.set\s*\(\s*\{/g)) {
        const parsed = utils.embedded_json(page.data.slice(match.index), /^ytcfg\.set\s*\(/);
        if (!parsed.error) Object.assign(config, parsed.data);
      }
      let initial = {};
      if (/\bytInitialPlayerResponse\s*=/.test(page.data)) {
        const parsed = utils.embedded_json(page.data, /\bytInitialPlayerResponse\s*=/);
        if (parsed.error) return parsed;
        initial = parsed.data;
        if (initial.videoDetails?.videoId && initial.videoDetails.videoId !== id)
          return Result.Err("YouTube 页面视频 ID 不匹配", "UPSTREAM_INVALID_RESPONSE");
      }
      let player = initial;
      let api_error;
      if (config.INNERTUBE_API_KEY) {
        const visitor = config.VISITOR_DATA || config.INNERTUBE_CONTEXT?.client?.visitorData || initial.responseContext?.visitorData;
        // VISIONOS 返回无需 player JS 解签的格式。
        const response = await utils.request_json(ctx, "https://www.youtube.com/youtubei/v1/player?prettyPrint=false&key=" + encodeURIComponent(config.INNERTUBE_API_KEY), {
          method: "POST",
          headers: { ...headers, Origin: "https://www.youtube.com", "Content-Type": "application/json",
            "X-YouTube-Client-Name": "101", "X-YouTube-Client-Version": "1.02",
            ...(visitor ? { "X-Goog-Visitor-Id": visitor } : {}) },
          body: JSON.stringify({ videoId: id, contentCheckOk: true, racyCheckOk: true,
            context: { client: { clientName: "VISIONOS", clientVersion: "1.02", deviceMake: "Apple", deviceModel: "RealityDevice17,1",
              userAgent: user_agent, osName: "visionOS", osVersion: "26.5.23O471", hl: "en", timeZone: "UTC", utcOffsetMinutes: 0,
              ...(visitor ? { visitorData: visitor } : {}) } } }),
        });
        if (response.error) api_error = response;
        else {
          if (response.data?.videoDetails?.videoId && response.data.videoDetails.videoId !== id)
            return Result.Err("YouTube 播放器视频 ID 不匹配", "UPSTREAM_INVALID_RESPONSE");
          if (response.data?.streamingData) player = response.data;
          else if (response.data?.playabilityStatus) player = response.data;
        }
      }
      let items = YoutubeGet.media_items(player.streamingData);
      if (!items.length && player !== initial) items = YoutubeGet.media_items(initial.streamingData);
      if (!items.length) {
        if (api_error) return api_error;
        const reason = player.playabilityStatus?.reason || player.playabilityStatus?.status;
        return Result.Err("YouTube 未返回可用视频地址：" + (reason && reason !== "OK" ? reason : "页面缺少媒体数据，或格式需要签名、n challenge 或 PO Token"), "UPSTREAM_INVALID_RESPONSE");
      }
      const details = player.videoDetails || initial.videoDetails;
      if (!details?.title || details.videoId !== id) return Result.Err("YouTube 缺少视频标题或 ID", "UPSTREAM_INVALID_RESPONSE");
      const microformat = player.microformat?.playerMicroformatRenderer || initial.microformat?.playerMicroformatRenderer;
      const published = Date.parse(microformat?.publishDate || microformat?.uploadDate || "");
      const live = microformat?.liveBroadcastDetails?.isLiveNow === true;
      return Result.Ok({ platform_id: "youtube", id, title: details.title, link, description: details.shortDescription || "",
        image: details.thumbnail?.thumbnails?.slice(-1)[0]?.url || "",
        content_type: live ? "live" : "video", subtype: live ? "livestream" : /youtube\.com\/shorts\//.test(ctx.query.url) ? "short_video" : "long_video",
        publish_time: Number.isFinite(published) ? published : null, view_count: details.viewCount === undefined ? null : Number(details.viewCount),
        account: details.channelId ? { external_id: details.channelId, nickname: details.author || "",
          profile_url: "https://www.youtube.com/channel/" + encodeURIComponent(details.channelId) } : null,
        duration: Number(details.lengthSeconds || 0), items: items.map(item => ({ ...item, headers: { Referer: link, "User-Agent": user_agent } })) });
    } catch (error) {
      return Result.Err(error, "UPSTREAM_INVALID_RESPONSE");
    }
  }

  static media_items(streaming) {
    const items = [];
    for (const [key, type] of [["hlsManifestUrl", "application/vnd.apple.mpegurl"], ["dashManifestUrl", "application/dash+xml"]]) {
      if (streaming?.[key]) items.push({ id: key, url: streaming[key], type, has_video: true, has_audio: true });
    }
    for (const [formats, adaptive] of [[streaming?.formats || [], false], [streaming?.adaptiveFormats || [], true]]) {
      for (const format of formats) {
        // shortcut: 不解算签名或 n challenge；VISIONOS 不再提供直链时再接入播放器解签。
        if (!format.url || /[?&]n=/.test(format.url) || format.drmFamilies?.length || format.drmTrackType
          || format.type === "FORMAT_STREAM_TYPE_OTF") continue;
        const type = String(format.mimeType || "").split(";")[0].trim();
        if (!/^(video|audio)\//.test(type)) continue;
        items.push({ id: String(format.itag) + (format.audioTrack?.id ? ":" + format.audioTrack.id : "") + (format.isDrc ? "-drc" : ""), url: format.url, type,
          quality: format.qualityLabel || format.audioQuality || format.quality || "",
          width: format.width || 0, height: format.height || 0, fps: format.fps || 0,
          bitrate: format.bitrate || 0, length: String(format.contentLength || ""), codecs: /codecs="([^"]+)"/.exec(format.mimeType || "")?.[1] || "",
          has_video: type.startsWith("video/"), has_audio: type.startsWith("audio/") || !adaptive });
      }
    }
    return items;
  }
}

const script = new YoutubeGet();
export const route = {
  path: "/youtube/get", name: "YouTube 视频提取", url: "www.youtube.com", maintainers: ["findrss"],
  example: "/youtube/get?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Db2AhH-24nHI",
  example_name: "How to Learn English in Your Sleep",
  parameters: { url: "必填：YouTube 观看页、Shorts 或 youtu.be 视频链接" },
  cache: false,
  description: "先访问观看页，再通过 VISIONOS 播放器接口提取视频、音频直链和 HLS/DASH 清单。items 标明 MIME 类型及音视频是否分离；地址会过期。跳过 DRM、OTF 和需要签名或 n challenge 的格式；登录、地区或风控限制会报错。无需浏览器绑定。",
  handler: ctx => script.run(ctx),
};
