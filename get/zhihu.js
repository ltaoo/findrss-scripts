import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "知乎", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 24 24\" data-n=\"zhihu-platform-icon\"><defs data-n=\"zhihu-icon-defs-1\"><linearGradient id=\"zhihu-bg\" x1=\"0\" y1=\"1\" x2=\"1\" y2=\"0\" data-n=\"zhihu-icon-linearGradient-2\"><stop stop-color=\"#06f\" data-n=\"zhihu-icon-stop-3\" /><stop offset=\".3\" stop-color=\"#06f\" data-n=\"zhihu-icon-stop-4\" /><stop offset=\"1\" stop-color=\"#00a5ff\" data-n=\"zhihu-icon-stop-5\" /></linearGradient></defs><rect width=\"24\" height=\"24\" rx=\"4.5\" fill=\"url(#zhihu-bg)\" data-n=\"zhihu-icon-rect-6\" /><path fill=\"#fff\" d=\"M7.685 4.078c-.271.73-.5 1.434-.68 2.11h4.587c.545-.006.445 1.168.445 1.171H9.384a58.104 58.104 0 0 1-.112 3.797h2.712c.388.023.393 1.251.393 1.266H9.183a9.223 9.223 0 0 1-.408 2.102l.757-.604c.452.456 1.512 1.712 1.906 2.177.473.681.063 2.081.063 2.081l-2.794-3.382c-.653 2.518-1.845 3.607-1.845 3.607-.523.468-1.58.82-2.64.516 2.218-1.73 3.44-3.917 3.667-6.497H4.491c0-.015.197-1.243.806-1.266h2.71c.024-.32.086-3.254.086-3.797H6.598c-.136.406-.158.447-.268.753-.594 1.095-1.603 1.122-1.907 1.155.906-1.821 1.416-3.6 1.591-4.064.425-1.124 1.671-1.125 1.671-1.125zM13.078 6h6.377v11.33h-2.573l-2.184 1.373-.401-1.373h-1.219zm1.313 1.219v8.86h.623l.263.937 1.455-.938h1.456v-8.86z\" data-n=\"zhihu-icon-path-7\" /></svg>"};
export const permissions = {"cookies": [{"id": "account_0", "origin": "https://www.zhihu.com", "path_prefix": "/", "names": ["z_c0", "d_c0", "__zse_ck", "_xsrf", "KLBRSID", "JOID", "osd"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}, {"id": "account_1", "origin": "https://zhuanlan.zhihu.com", "path_prefix": "/", "names": ["z_c0", "d_c0", "__zse_ck", "_xsrf", "KLBRSID", "JOID", "osd"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};

class Extractor extends GetScript {
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url, ["www.zhihu.com", "zhihu.com", "zhuanlan.zhihu.com"]);
      const answer = /^\/(?:question\/(\d+)\/)?answer\/(\d+)\/?$/.exec(input.pathname), article = /^\/p\/(\d+)\/?$/.exec(input.pathname), question = /^\/question\/(\d+)\/?$/.exec(input.pathname), zvideo = /^\/zvideo\/(\d+)\/?$/.exec(input.pathname);
      if (!answer && !article && !question && !zvideo) get.fail("需要知乎回答、问题、专栏文章或视频链接", "INVALID_PARAMETER");
      const response = await get.request(ctx, input.href, { ...(answer ? { include_headers: true } : {}), session: true, headers: {
        "User-Agent": "ZhihuHybrid com.zhihu.android/Futureve/10.57.0 Mozilla/5.0", Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9", "Cache-Control": "no-cache", "Sec-Fetch-Dest": "document", "Sec-Fetch-Mode": "navigate", "Sec-Fetch-Site": "none",
      } });
      const html = typeof response === "string" ? response : response.text;
      const initial = get.embedded(html, /<script\b[^>]*id=["']js-initialData["'][^>]*>/i, true) || get.embedded(html, /window\.__INITIAL_STATE__\s*=/, true);
      const entities = initial?.initialState?.entities || initial?.entities || {};
      const kind = answer ? "answer" : article ? "article" : question ? "question" : "zvideo", id = answer?.[2] || article?.[1] || question?.[1] || zvideo?.[1];
      const record = entities[{ answer: "answers", article: "articles", question: "questions", zvideo: "zvideos" }[kind]]?.[id] || (article ? entities.posts?.[id] || initial?.initialState?.post?.[id] : null);
      if (!record || String(record.id) !== id) get.fail("知乎页面未包含指定内容，可能需要登录或完成验证");
      if (record.is_truncated === true || record.isFullContent === false || record.is_full_content === false || article && (record.contentNeedTruncated === true || record.content_need_truncated === true)) get.fail("知乎正文被截断，拒绝当作完整内容");
      if (typeof record.author === "string") record.author = entities.users?.[record.author];
      const title = record.title || record.question?.title || entities.questions?.[answer?.[1]]?.title;
      let body = record.content || record.detail || "";
      if (kind === "question" && !body) body = '<p data-n="question-text">' + utils.escape_html(title || "") + "</p>";
      const video_ids = new Set();
      const parsed_body = get.document(body);
      for (const node of utils.descendants(parsed_body)) {
        const video_id = node.attrs["data-lens-id"] || node.attrs["data-video-id"] || /lens\.zhihu\.com\/(?:api\/v4\/videos\/)?(\d+)/.exec(node.attrs.href || "")?.[1];
        if (/^\d+$/.test(video_id || "")) video_ids.add(video_id);
      }
      if (kind === "zvideo") video_ids.add(String(record.video?.id || record.videoId || record.id));
      if (!body && kind === "zvideo") body = '<p data-n="zvideo-title">' + utils.escape_html(title || "知乎视频") + "</p>";
      const result = get.article("zhihu", kind + ":" + id, title || "知乎视频", input.href, body, { description: record.excerpt || "", image: get.absolute(record.titleImage || record.imageUrl || record.image?.url, input.href),
        publish_time: get.unwrap(utils.timestamp(record.createdTime || record.created || record.publishedTime)) || null,
        account: get.account(record.author, { id: "id", name: "name", avatar: "avatarUrl", base: input.href, profile: record.author?.urlToken ? "https://www.zhihu.com/people/" + record.author.urlToken : "" }),
        metadata: { content_type: kind, question_id: answer?.[1] || null },
      });
      for (const video_id of video_ids) {
        const payload = await get.json(ctx, "https://lens.zhihu.com/api/v4/videos/" + video_id, { headers: get.headers(input.href) });
        if (payload.id != null && String(payload.id) !== video_id) get.fail("知乎视频身份不匹配");
        const keys = [], formats = payload.playlist || payload.playlist_v2 || {};
        for (const [quality, format] of Object.entries(formats)) {
          const item = get.video(format.play_url || format.playUrl, "video-" + video_id + "-" + quality, input.href, { width: Number(format.width) || null, height: Number(format.height) || null, quality });
          if (item) { result.items.push(item); keys.push(item.id); }
        }
        if (!keys.length) get.fail("知乎视频缺少可播放地址");
        result.videos.push({ id: "video-" + video_id, asset_keys: keys, duration: Number(payload.duration) || null });
        result.article.html += '<video data-n="zhihu-video" controls src="' + utils.escape_html(result.items.find(item => item.id === keys[0]).url) + '"></video>';
      }
      return Result.Ok(result);
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/zhihu/get", name: "知乎内容提取", url: "www.zhihu.com", maintainers: ["findrss"],
  example: "/zhihu/get?url=https%3A%2F%2Fwww.zhihu.com%2Fquestion%2F35133714%2Fanswer%2F2071223382092388005",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/zhihu，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
