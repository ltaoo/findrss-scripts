import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "微博", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"weibo-platform-icon\"><path fill=\"red\" d=\"M1 18c-1-5 3-9 9-10 1-3 4-5 7-4 3 1 3 4 2 6 5 1 9 4 9 8 0 6-8 11-16 11C5 29 1 25 1 18Z\" data-n=\"weibo-icon-path-1\" /><path fill=\"#fff\" d=\"M5 21c0-4 4-6 9-6s9 2 9 6-4 6-9 6-9-2-9-6Z\" data-n=\"weibo-icon-path-2\" /><circle cx=\"13\" cy=\"21\" r=\"3.2\" data-n=\"weibo-icon-circle-3\" /><circle cx=\"12\" cy=\"20\" r=\".8\" fill=\"#fff\" data-n=\"weibo-icon-circle-4\" /><path fill=\"none\" stroke=\"#ff0\" stroke-linecap=\"round\" stroke-width=\"1.6\" d=\"M22 9c3 1 5 3 6 6M23 6c4 1 7 4 8 8\" data-n=\"weibo-icon-path-5\" /></svg>"};
export const permissions = {"cookies": [{"id": "account_0", "origin": "https://weibo.com", "path_prefix": "/", "names": ["SUB", "SUBP", "ALF", "WBPSESS", "XSRF-TOKEN", "SCF", "SSOLoginState"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}, {"id": "account_1", "origin": "https://www.weibo.com", "path_prefix": "/", "names": ["SUB", "SUBP", "ALF", "WBPSESS", "XSRF-TOKEN", "SCF", "SSOLoginState"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}, {"id": "account_2", "origin": "https://m.weibo.cn", "path_prefix": "/", "names": ["SUB", "SUBP", "ALF", "WBPSESS", "XSRF-TOKEN", "SCF", "SSOLoginState"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};

class Extractor extends GetScript {
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url, ["weibo.com", "www.weibo.com", "m.weibo.cn", "weibo.cn"]);
      const id = /^\/(?:\d+\/|detail\/|status\/)([A-Za-z0-9]+)\/?$/.exec(input.pathname)?.[1];
      if (!id) get.fail("需要微博单条内容的完整链接", "INVALID_PARAMETER");
      await get.request(ctx, input.href);
      const data = await get.json(ctx, "https://weibo.com/ajax/statuses/show?id=" + encodeURIComponent(id), { cookie_headers: { "x-xsrf-token": "XSRF-TOKEN" }, headers: { ...get.headers(input.href), "X-Requested-With": "XMLHttpRequest" } });
      const status = data.data || data;
      if (!status.idstr || String(status.idstr) !== id && status.mblogid !== id && status.bid !== id) get.fail("微博详情身份不匹配或需要登录");
      const link = status.user?.idstr ? "https://weibo.com/" + status.user.idstr + "/" + (status.mblogid || status.idstr) : input.href;
      if (status.isLongText && !status.longText?.longTextContent && !status.longText?.content) {
        const full = await get.json(ctx, "https://weibo.com/ajax/statuses/longtext?id=" + encodeURIComponent(status.idstr), { headers: get.headers(input.href) });
        if (!full.data?.longTextContent) get.fail("微博长正文未完整返回，可能需要登录");
        status.longText = full.data;
      }
      const text = status.longText?.longTextContent || status.longText?.content || status.text_raw || utils.plain_text(status.text || "");
      const items = [], videos = [];
      for (const [index, key] of (status.pic_ids || []).entries()) {
        const picture = status.pic_infos?.[key], best = picture?.original || picture?.largest || picture?.large || picture?.bmiddle;
        if (best) items.push(get.image({ ...best, url: best.url }, "image-" + key, link));
      }
      if (!items.length) for (const [index, picture] of (status.pics || []).entries()) items.push(get.image(picture.large || picture, "image-" + index, link));
      const media = status.page_info?.media_info || {}, streams = [...(media.playback_list || [])];
      const fallback = media.stream_url_hd || media.mp4_1080p_mp4 || media.mp4_720p_mp4 || media.stream_url;
      if (fallback) streams.push({ play_info: { url: fallback } });
      const seen = new Set(), keys = [];
      for (const [index, stream] of streams.entries()) {
        const info = stream.play_info || stream;
        if (info.mime && !info.mime.startsWith("video/") || info.type != null && info.type !== 1) continue;
        const item = get.video(info.url, "video-" + index, link, { width: Number(info.width) || null, height: Number(info.height) || null, bitrate: Number(info.bitrate) || null, quality: info.quality_desc || "" });
        if (item && !seen.has(item.url)) { seen.add(item.url); items.push(item); keys.push(item.id); }
      }
      if (keys.length) videos.push({ id: "video", asset_keys: keys, duration: Number(media.duration) || null });
      if (status.page_info?.type === "video" && !keys.length) get.fail("微博视频缺少可播放地址");
      return Result.Ok(get.media_result("weibo", String(status.idstr), text.slice(0, 100) || status.user?.screen_name + "的微博", link, items, {
        description: text, image: get.absolute(status.page_info?.page_pic?.url || items.find(item => item?.type.startsWith("image/"))?.url, link),
        account: get.account(status.user, { id: status.user?.idstr ? "idstr" : "id", name: "screen_name", avatar: "avatar_hd", base: link, profile: status.user?.idstr ? "https://weibo.com/u/" + status.user.idstr : "" }),
        publish_time: get.unwrap(utils.timestamp(status.created_at)) || null, duration: Number(media.duration) || null, videos,
      }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/weibo/get", name: "微博内容提取", url: "weibo.com", maintainers: ["findrss"],
  example: "/weibo/get?url=https%3A%2F%2Fweibo.com%2F6033575010%2FRfPH5emhW",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/weibo，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
