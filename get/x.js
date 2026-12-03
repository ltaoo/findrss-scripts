import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "X", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"x-platform-icon\"><rect width=\"32\" height=\"32\" rx=\"8\" data-n=\"x-icon-rect-1\" /><path fill=\"#fff\" d=\"M7 7h5.2l4.2 5.6L22.3 7H25l-6.4 7.4L25.1 25h-5.2l-4.8-6.4L9.7 25H7l6.5-7.7z\" data-n=\"x-icon-path-2\" /></svg>"};
export const permissions = {"cookies": [{"id": "account_0", "origin": "https://x.com", "path_prefix": "/", "names": ["auth_token", "ct0", "twid", "guest_id", "kdt"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};

class Extractor extends GetScript {
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url, ["x.com", "www.x.com", "twitter.com", "www.twitter.com", "mobile.twitter.com"]);
      const id = /^\/(?:[A-Za-z0-9_]+|i\/web)\/status\/(\d+)(?:\/(?:photo|video)\/\d+)?\/?$/.exec(input.pathname)?.[1];
      if (!id) get.fail("需要 X/Twitter 帖子链接", "INVALID_PARAMETER");
      const link = "https://x.com" + input.pathname, html = await get.request(ctx, link), candidates = [];
      for (const match of html.matchAll(/kind:"Result\.Ok",value:("(?:\\.|[^"\\])*")/g)) {
        try { candidates.push(...get.walk(get.parse_json(JSON.parse(match[1])), row => String(row.rest_id || row.id_str) === id && (row.legacy || row.text || row.full_text))); } catch {}
      }
      for (const record of get.streamed_records(html)) {
        if (record.kind === "Result.Ok" && typeof record.value === "string") {
          try { candidates.push(...get.walk(get.parse_json(record.value), row => String(row.rest_id || row.id_str) === id && (row.legacy || row.details || row.text))); } catch {}
        }
        if (String(record.rest_id) === id && (record.legacy || record.details)) candidates.push(record);
      }
      let tweet = candidates[0];
      if (!tweet) {
        const token = (Number(id) / 1e15 * Math.PI).toString(6).replace(/(0+|\.)/g, "");
        tweet = await get.json(ctx, "https://cdn.syndication.twimg.com/tweet-result?" + get.query({ id, lang: "zh-cn", token }), { headers: get.headers(link) });
      }
      const legacy = tweet.legacy || { ...tweet, ...(tweet.details || {}), extended_entities: tweet.media_entities || tweet.extended_entities };
      if (String(tweet.rest_id || legacy.id_str) !== id) get.fail("X 页面未返回指定帖子，可能受登录或可见范围限制");
      const author = tweet.core?.user_results?.result?.legacy || legacy.user || tweet.user;
      const text = tweet.note_tweet?.note_tweet_results?.result?.text || legacy.full_text || legacy.text || "";
      const media = legacy.extended_entities?.media || legacy.mediaDetails || [], items = [], videos = [];
      for (const [index, entry] of media.entries()) {
        const cover = entry.media_url_https || entry.media_url;
        if (entry.type === "photo") {
          const target = cover && cover.replace(/\?.*$/, "") + "?name=orig";
          items.push(get.image({ url: target, width: entry.original_info?.width, height: entry.original_info?.height }, "image-" + index, link));
          continue;
        }
        const info = entry.video_info || {}, keys = [];
        for (const [variant, format] of (info.variants || []).entries()) {
          if (format.content_type !== "video/mp4" && format.content_type !== "application/x-mpegURL") continue;
          const item = get.video(format.url, "video-" + index + "-" + variant, link, { type: format.content_type === "application/x-mpegURL" ? "application/vnd.apple.mpegurl" : format.content_type, bitrate: Number(format.bitrate) || null });
          if (item) { items.push(item); keys.push(item.id); }
        }
        if (["video", "animated_gif"].includes(entry.type) && !keys.length) get.fail("X 视频缺少播放地址");
        if (keys.length) videos.push({ id: "video-" + index, asset_keys: keys, duration: Number(info.duration_millis || 0) / 1000 });
        const image = get.image(cover, "cover-" + index, link); if (image) items.push({ ...image, role: "cover" });
      }
      return Result.Ok(get.media_result("x", id, text.slice(0, 100) || author?.name + "的帖子", link, items, {
        description: text, image: items.find(item => item?.type.startsWith("image/"))?.url || "", videos,
        duration: videos[0]?.duration || null, publish_time: get.unwrap(utils.timestamp(legacy.created_at)) || null,
        account: get.account({ ...author, id: author?.id_str || tweet.core?.user_results?.result?.rest_id }, { avatar: "profile_image_url_https", base: link, profile: author?.screen_name ? "https://x.com/" + author.screen_name : "" }),
      }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/x/get", name: "X内容提取", url: "x.com", maintainers: ["findrss"],
  example: "/x/get?url=https%3A%2F%2Fx.com%2Fjack%2Fstatus%2F20",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/x，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
