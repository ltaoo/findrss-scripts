import { utils } from "@findrss/util";
import { Result, RSSScript, GetScript } from "@findrss/core";

// hot/youtube_hot.js
/** HOT */

const hot_category = "视频";

// Source: https://developers.google.com/youtube/data/docs/videos/list

// rss/youtube.js

class rss_YoutubeRSS extends RSSScript {
  constructor(kind = "videos") {
    super();
    this.kind = kind;
  }
  async fetch(ctx) {
    try {
      const shorts = this.kind === "shorts";
      const detail = String(ctx.query?.detail ?? "") === "1";
      const handle = String(ctx.params?.handle || "").replace(/^@/, "");
      if (!/^[\p{L}\p{N}_.·-]{1,100}$/u.test(handle) || /^\.+$/.test(handle)) {
        return Result.Err(
          "handle 必须为有效的 YouTube 频道标识",
          "INVALID_PARAMETER",
        );
      }
      const channel_link =
        "https://www.youtube.com/@" + encodeURIComponent(handle);
      const link = channel_link + "/" + this.kind;
      const result_1 = await rss_YoutubeRSS.request_text(ctx, link, {
        headers: rss_YoutubeRSS.request_headers(link),
        ...(shorts ? { timeout_ms: 30000 } : {}),
      });
      if (result_1.error) return result_1;
      const result_2 = rss_YoutubeRSS.initial_data(result_1.data);
      if (result_2.error) return result_2;
      const data = result_2.data;
      const channel = data.metadata?.channelMetadataRenderer;
      const browse =
        data.contents?.twoColumnBrowseResultsRenderer ||
        data.contents?.singleColumnBrowseResultsRenderer;
      const tab = browse?.tabs?.find(function (tab) {
        return tab.tabRenderer?.selected;
      })?.tabRenderer;
      if (!channel?.title || !tab?.content) {
        return Result.Err(
          "YouTube 页面缺少频道信息或视频列表，请检查频道地址与上游页面结构",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const author = {
        name: String(channel.title),
        uri: channel_link,
      };
      const items = [];
      const seen = new Set();
      const now = Date.now();
      const walk = function (value) {
        if (!value || typeof value !== "object") {
          return undefined;
        }
        const short = value.shortsLockupViewModel;
        const modern = value.lockupViewModel;
        const legacy =
          value.videoRenderer ||
          value.gridVideoRenderer ||
          value.compactVideoRenderer ||
          value.reelItemRenderer;
        if (short || modern || legacy) {
          if (modern && modern.contentType !== "LOCKUP_CONTENT_TYPE_VIDEO") {
            return undefined;
          }
          const video = short || modern || legacy;
          const id = String(
            short
              ? short.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId || ""
              : modern
                ? video.contentId || ""
                : video.videoId || "",
          );
          if (!/^[A-Za-z0-9_-]{11}$/.test(id) || seen.has(id)) {
            return undefined;
          }
          seen.add(id);
          const metadata = modern?.metadata?.lockupMetadataViewModel;
          const thumbnail = short
            ? short.thumbnailViewModel?.thumbnailViewModel ||
              short.thumbnailViewModel
            : modern?.contentImage?.thumbnailViewModel;
          const metadata_parts = (
            metadata?.metadata?.contentMetadataViewModel?.metadataRows || []
          ).flatMap(function (row) {
            return row.metadataParts || [];
          });
          const details = short
            ? [rss_YoutubeRSS.text_of(short.overlayMetadata?.secondaryText)]
            : modern
              ? metadata_parts.map(function (part) {
                  return (
                    part.accessibilityLabel || rss_YoutubeRSS.text_of(part.text)
                  );
                })
              : [
                  rss_YoutubeRSS.text_of(video.descriptionSnippet),
                  rss_YoutubeRSS.text_of(video.viewCountText),
                  rss_YoutubeRSS.text_of(video.publishedTimeText),
                ];
          const duration = modern
            ? thumbnail?.overlays
                ?.flatMap(function (overlay) {
                  return overlay.thumbnailBottomOverlayViewModel?.badges || [];
                })
                .map(function (badge) {
                  return badge.thumbnailBadgeViewModel?.text || "";
                })
                .filter(Boolean)
                .join(" · ")
            : rss_YoutubeRSS.text_of(video.lengthText);
          const time_labels = modern
            ? metadata_parts.flatMap(function (part) {
                return [rss_YoutubeRSS.text_of(part.text), part.accessibilityLabel];
              })
            : [rss_YoutubeRSS.text_of(video.publishedTimeText)];
          const published = time_labels
            .map(function (label) {
              return rss_YoutubeRSS.relative_timestamp(label, now);
            })
            .find(function (timestamp) {
              return timestamp !== undefined;
            });
          const title =
            rss_YoutubeRSS.text_of(
              short?.overlayMetadata?.primaryText ||
                metadata?.title ||
                video.title ||
                video.headline,
            ) || id;
          const image =
            rss_YoutubeRSS.thumbnail_url(
              thumbnail?.image?.sources || video.thumbnail?.thumbnails,
            ) || "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
          const media_url = "https://www.youtube.com/embed/" + id;
          const play_url =
            "/video.html?url=" +
            encodeURIComponent(media_url) +
            "&poster=" +
            encodeURIComponent(image);
          items.push({
            id: "youtube:video:" + id,
            type: "video",
            title,
            link: shorts
              ? "https://www.youtube.com/shorts/" + id
              : "https://www.youtube.com/watch?v=" + id,
            author,
            published,
            description: [...details, duration].filter(Boolean).join(" · "),
            content: rss_YoutubeRSS.play_frame_html(play_url, title),
            image,
            media_group: true,
            enclosure: {
              url: media_url,
              type: "video/x-youtube",
            },
          });
          return undefined;
        }
        for (const child of Object.values(value)) {
          walk(child);
        }
      };
      walk(tab.content);
      if (detail) {
        const client_version = /"INNERTUBE_CLIENT_VERSION"\s*:\s*"([0-9.]+)"/.exec(result_1.data)?.[1];
        const metadata_deadline = Date.now() + 60000;
        // 日期补查不能拖垮整个订阅；优先读取轻量元数据，缺少页面客户端信息时兼容旧详情页。
        for (let index = 0; index < items.length; index += 4) {
          if (Date.now() >= metadata_deadline) {
            ctx.log("YouTube 日期补查达到时间预算，保留未补齐日期的条目");
            break;
          }
          await Promise.all(
            items.slice(index, index + 4).map(async function (item) {
              if (item.published !== undefined) return;
              const id = item.id.slice("youtube:video:".length);
              const page = await rss_YoutubeRSS.request_text(ctx, client_version
                ? "https://www.youtube.com/youtubei/v1/player?prettyPrint=false" : item.link, {
                timeout_ms: 10000,
                headers: { ...rss_YoutubeRSS.request_headers(link), ...(client_version ? { "Content-Type": "application/json", Accept: "application/json" } : {}) },
                ...(client_version ? { method: "POST", body: JSON.stringify({
                  context: { client: { clientName: "WEB", clientVersion: client_version, hl: "zh-CN" } },
                  videoId: id, contentCheckOk: true, racyCheckOk: true,
                }) } : {}),
              });
              if (page.error) {
                ctx.log("YouTube 发布时间获取失败", {
                  link: item.link,
                  error: page.error,
                });
                return;
              }
              if (client_version) {
                const parsed = parseJSON(page.data);
                const metadata = parsed.data?.microformat?.playerMicroformatRenderer;
                if (parsed.error || parsed.data?.videoDetails?.videoId !== id || (metadata?.externalVideoId && metadata.externalVideoId !== id)) {
                  ctx.log("YouTube 元数据无效", { link: item.link });
                  return;
                }
                for (const value of [metadata?.publishDate, metadata?.uploadDate]) {
                  const published = Date.parse(value);
                  if (Number.isFinite(published) && published > 0) {
                    item.published = published;
                    break;
                  }
                }
                return;
              }
              // 只解析 meta；跳过大段脚本和样式，避免为整个详情页创建节点树。
              const metadata = [];
              const tags =
                /<!--|<(script|style)\b[^>]*>|<meta\b(?:"[^"]*"|'[^']*'|[^'">])*>|<\/head\s*>/gi;
              let tag;
              while ((tag = tags.exec(page.data))) {
                if (/^<\/head/i.test(tag[0])) break;
                if (tag[0] === "<!--") {
                  const end = page.data.indexOf("-->", tags.lastIndex);
                  tags.lastIndex = end < 0 ? page.data.length : end + 3;
                } else if (tag[1]) {
                  const closing = new RegExp("</" + tag[1] + "\\s*>", "gi");
                  closing.lastIndex = tags.lastIndex;
                  tags.lastIndex = closing.exec(page.data)
                    ? closing.lastIndex
                    : page.data.length;
                } else {
                  metadata.push(tag[0]);
                }
              }
              const parsed = utils.document_nodes(metadata.join(""));
              if (parsed.error) {
                ctx.log("YouTube 发布时间解析失败", {
                  link: item.link,
                  error: parsed.error,
                });
                return;
              }
              for (const property of ["datePublished", "uploadDate"]) {
                const published = Date.parse(
                  utils.attribute(
                    parsed.data,
                    'meta[itemprop="' + property + '"]',
                    "content",
                  ),
                );
                if (Number.isFinite(published) && published > 0) {
                  item.published = published;
                  break;
                }
              }
            }),
          );
        }
      }
      items.sort(function (left, right) {
        return (right.published ?? -Infinity) - (left.published ?? -Infinity);
      });
      return Result.Ok({
        id:
          "youtube:channel:" +
          (channel.externalId || handle) +
          (shorts ? ":shorts" : ""),
        title:
          author.name + (shorts ? " 的 YouTube Shorts" : " 的 YouTube 视频"),
        link,
        description: String(channel.description || ""),
        language: "",
        author,
        image:
          rss_YoutubeRSS.thumbnail_url(channel.avatar?.thumbnails) ||
          (ctx.public_origin || "") + "/findrss-logo.png",
        updated: items[0]?.published || null,
        items,
        extra: {
          view: "video",
          show_thumbnails: true,
          proxy_images: true,
          tags: ["YouTube"],
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static text_of(value) {
    return String(
      value?.simpleText ??
        value?.content ??
        value?.runs
          ?.map(function (run) {
            return run.text || "";
          })
          .join("") ??
        "",
    );
  }
  static relative_timestamp(value, now) {
    const text = String(value || "")
      .trim()
      .toLowerCase();
    const english =
      /(?:^|\s)(\d+)\s+(seconds?|minutes?|hours?|days?|weeks?|months?|years?)\s+ago\b/.exec(
        text,
      );
    const chinese =
      /(?:^|[^\d.\-])(\d+)\s*(秒(?:钟|鐘)?|分(?:钟|鐘)|小[时時]|天|[周週]|[个個]?月|年)\s*前/.exec(
        text,
      );
    const match = english || chinese;
    // YouTube 只给相对时间时按抓取时刻估算；月、年分别按 30、365 天计算。
    const units = {
      second: 1,
      minute: 60,
      hour: 3600,
      day: 86400,
      week: 604800,
      month: 2592000,
      year: 31536000,
      秒: 1,
      秒钟: 1,
      秒鐘: 1,
      分钟: 60,
      分鐘: 60,
      小时: 3600,
      小時: 3600,
      天: 86400,
      周: 604800,
      週: 604800,
      月: 2592000,
      个月: 2592000,
      個月: 2592000,
      年: 31536000,
    };
    let seconds;
    if (match) {
      seconds = Number(match[1]) * units[match[2].replace(/s$/, "")];
    } else if (/^(?:just now|刚刚|剛剛)$/.test(text)) {
      seconds = 0;
    } else {
      return undefined;
    }
    const timestamp = now - seconds * 1000;
    return Number.isFinite(timestamp) && timestamp > 0 ? timestamp : undefined;
  }
  static thumbnail_url(sources) {
    const image = (sources || []).reduce(function (best, image) {
      return Number(image.width || 0) >= Number(best.width || 0) ? image : best;
    }, {});
    const url = String(image.url || "").replace(/^\/\//, "https://");
    return /^https?:\/\//.test(url) ? url : "";
  }
  static initial_data(html) {
    try {
      for (const script of String(html).matchAll(
        /<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi,
      )) {
        const source = script[1];
        const match =
          /(?:\bytInitialData|window\s*\[\s*["']ytInitialData["']\s*\])\s*=\s*(\{|["'])/.exec(
            source,
          );
        if (!match) {
          continue;
        }
        const start = match.index + match[0].length - 1;
        if (source[start] !== "{") {
          const literal =
            /^(?:"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*')/.exec(
              source.slice(start),
            )?.[0];
          if (!literal)
            return Result.Err(
              "YouTube ytInitialData 不完整",
              "UPSTREAM_INVALID_RESPONSE",
            );
          try {
            // 移动站将 JSON 放在 JS 字符串中；只解码字面量，不能执行页面脚本。
            const json = literal
              .slice(1, -1)
              .replace(
                /\\(?:x([\da-f]{2})|u([\da-f]{4})|([\s\S]))/gi,
                function (_, hex, unicode, char) {
                  if (hex || unicode)
                    return String.fromCharCode(parseInt(hex || unicode, 16));
                  if (char === "x" || char === "u")
                    throw new Error("无效的字符串转义");
                  return (
                    {
                      b: "\b",
                      f: "\f",
                      n: "\n",
                      r: "\r",
                      t: "\t",
                      v: "\v",
                      0: "\0",
                    }[char] ?? char
                  );
                },
              );
            const parsed = parseJSON(json);
            if (parsed.error) throw parsed.error;
            if (
              !parsed.data ||
              typeof parsed.data !== "object" ||
              Array.isArray(parsed.data)
            )
              throw new Error("无效的初始数据");
            return parsed;
          } catch {
            return Result.Err(
              "YouTube ytInitialData 不是有效 JSON",
              "UPSTREAM_INVALID_RESPONSE",
            );
          }
        }
        let depth = 0;
        let quoted = false;
        let escaped = false;
        for (let index = start; index < source.length; index++) {
          const char = source[index];
          if (quoted) {
            if (escaped) {
              escaped = false;
            } else {
              if (char === "\\") {
                escaped = true;
              } else {
                if (char === '"') {
                  quoted = false;
                }
              }
            }
          } else {
            if (char === '"') {
              quoted = true;
            } else {
              if (char === "{") {
                depth++;
              } else {
                if (char === "}" && --depth === 0) {
                  try {
                    const result_3 = parseJSON(source.slice(start, index + 1));
                    if (result_3.error) throw result_3.error;
                    return Result.Ok(result_3.data);
                  } catch {
                    return Result.Err(
                      "YouTube ytInitialData 不是有效 JSON",
                      "UPSTREAM_INVALID_RESPONSE",
                    );
                  }
                }
              }
            }
          }
        }
        return Result.Err(
          "YouTube ytInitialData 不完整",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      return Result.Err(
        "YouTube HTML 缺少 ytInitialData，请检查频道地址、登录或验证页面",
        "UPSTREAM_INVALID_RESPONSE",
      );
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static request_headers(link) {
    return {
      Referer: link,
      "Upgrade-Insecure-Requests": "1",
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      "sec-ch-ua":
        '"Google Chrome";v="153", "Not_A Brand";v="8", "Chromium";v="153"',
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": '"macOS"',
      "sec-fetch-dest": "document",
      "sec-fetch-mode": "navigate",
      "sec-fetch-site": "same-origin",
      "sec-fetch-user": "?1",
    };
  }
  static html_attribute_escape(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }
  static play_frame_html(play_url, title) {
    return (
      `<iframe data-n="youtube-player" src="${rss_YoutubeRSS.html_attribute_escape(play_url)}" title="${rss_YoutubeRSS.html_attribute_escape(title)}" ` +
      `allow="autoplay; fullscreen; encrypted-media; picture-in-picture" frameborder="0" allowfullscreen></iframe>`
    );
  }
  static async request_text(ctx, url, options = {}) {
    const acquired = await ctx.cookies.get("account_0");
    if (acquired.error) return acquired;
    return utils.request_text(ctx, url, { ...options, cookies: acquired.data });
  }
}

// get/youtube.js

const get_page_user_agent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.5 Safari/605.1.15";

const get_user_agent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";

class get_YoutubeGet extends GetScript {
  async fetch(ctx) {
    try {
      const match = /^https:\/\/(?:(?:www\.|m\.|music\.)?youtube\.com\/(?:watch\?([^#]*)|(?:shorts|embed|live)\/([\w-]{11})(?:[/?#]|$))|youtu\.be\/([\w-]{11})(?:[/?#]|$))/i.exec(ctx.query.url || "");
      const id = match?.[2] || match?.[3] || /(?:^|&)v=([^&]*)/.exec(match?.[1] || "")?.[1] || "";
      if (!/^[\w-]{11}$/.test(id)) return Result.Err("需要有效的 YouTube 视频链接 url", "INVALID_PARAMETER");
      const link = "https://www.youtube.com/watch?v=" + id;
      const headers = { "User-Agent": get_user_agent, Referer: link, "Accept-Language": "en-US,en;q=0.9" };
      const page = await utils.request_text(ctx, link, { headers: { ...headers, "User-Agent": get_page_user_agent, Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" } });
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
              userAgent: get_user_agent, osName: "visionOS", osVersion: "26.5.23O471", hl: "en", timeZone: "UTC", utcOffsetMinutes: 0,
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
      let items = get_YoutubeGet.media_items(player.streamingData);
      if (!items.length && player !== initial) items = get_YoutubeGet.media_items(initial.streamingData);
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
        duration: Number(details.lengthSeconds || 0), items: items.map(item => ({ ...item, headers: { Referer: link, "User-Agent": get_user_agent } })) });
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

export class YoutubeSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const region = String(ctx.params.region || "US").toUpperCase(), category_id = ctx.params.category || "0";
      if (!/^[A-Z]{2}$/.test(region) || !/^\d{1,3}$/.test(category_id)) return Result.Err("region 使用 US、JP 等两位地区代码；category 使用 YouTube 数字分类 ID，0 为全部", "INVALID_PARAMETER");
      const api_key = ctx.config.api_key.trim();
      const fetched = await utils.request_json(ctx, "https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular&maxResults=50&regionCode=" + region + "&videoCategoryId=" + category_id,
        { headers: { "X-Goog-Api-Key": api_key } });
      if (fetched.error) return fetched;
      if (fetched.data?.error) return Result.Err("YouTube API 拒绝请求，请检查密钥、配额及地区/分类支持", "UPSTREAM_INVALID_RESPONSE");
      const list = utils.array_at(fetched.data, "items");
      if (list.error) return list;
      if (!list.data.length) return Result.Err("YouTube 未返回热门视频", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = row?.id;
        if (typeof id !== "string" || !/^[A-Za-z0-9_-]{11}$/.test(id)) return Result.Err("YouTube 视频 ID 无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id)) continue;
        seen.add(id);
        const thumbnail = utils.absolute_url(row.snippet?.thumbnails?.medium?.url || row.snippet?.thumbnails?.default?.url);
        if (thumbnail.error) return thumbnail;
        const text = String(row.statistics?.viewCount ?? "");
        entries.push({ id: "youtube:video:" + id, title: utils.plain_text(row.snippet?.title), link: "https://www.youtube.com/watch?v=" + id,
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}), rank: null, pinned: false,
          heat: { value: text === "" ? null : Number(text), unit: "播放", text } });
      }
      return Result.Ok({ category: hot_category, title: "YouTube · " + region + " · 热门视频", link: "https://www.youtube.com/feed/charts?gl=" + region, entries });
    } catch (error) { return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE"); }
  }
  feed(...args) { return new rss_YoutubeRSS(...args).fetch(this.ctx); }
  get() { return new get_YoutubeGet().fetch(this.ctx); }
}

export { hot_category };
