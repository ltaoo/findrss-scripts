import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";
import { get } from "@findrss/get";

// rss/instagram.js

class rss_InstagramUserRSS extends RSSScript {
  async fetch(ctx) {
    const acquired = await ctx.cookies.get("account_0");
    const cookies = acquired.error ? undefined : acquired.data;
    const fetched = await this.fetch_feed(ctx, cookies);
    if (cookies && fetched.error && [
      "SCRIPT_COOKIE_PERMISSION_REQUIRED", "UPSTREAM_AUTH_REQUIRED",
      "UPSTREAM_ACCESS_DENIED", "UPSTREAM_RATE_LIMITED", "UPSTREAM_INVALID_RESPONSE",
    ].includes(fetched.code)) {
      // 登录态可能已失效；匿名重试必须重新获取主页，不能复用登录态的 LSD/DTSG。
      return this.fetch_feed(ctx);
    }
    return fetched;
  }
  async fetch_feed(ctx, cookies) {
    try {
      const username = String(ctx.params?.username || "")
        .replace(/^@/, "")
        .toLowerCase();
      if (
        !/^[a-z0-9_](?:[a-z0-9_.]{0,28}[a-z0-9_])?$/.test(username) ||
        ["accounts", "explore", "reels", "direct", "p", "stories"].includes(
          username,
        )
      ) {
        return Result.Err(
          "username 必须为有效的 Instagram 用户名",
          "INVALID_PARAMETER",
        );
      }
      const link = "https://www.instagram.com/" + username + "/";
      const result_1 = await rss_InstagramUserRSS.request_text(ctx, link, {
        timeout_ms: 30000,
        headers: {
          Accept: "text/html,application/xhtml+xml",
          Referer: link,
          "Accept-Language": "zh-CN,zh;q=0.9",
          "User-Agent":
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
        },
      }, cookies);
      if (result_1.error) return result_1;
      const html = result_1.data;
      const dtsg = utils.embedded_json(
        html,
        /\[\s*"DTSGInitialData"\s*,\s*\[\s*\]\s*,/,
      );
      const lsd = utils.embedded_json(html, /\[\s*"LSD"\s*,\s*\[\s*\]\s*,/);
      if (lsd.error || !lsd.data.token) {
        return Result.Err(
          "Instagram 页面缺少 LSD 查询参数，请检查页面是否被限制访问",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const variables = {
        data: {
          count: 12,
          include_reel_media_seen_timestamp: true,
          include_relationship_info: true,
          latest_besties_reel_media: true,
          latest_reel_media: true,
        },
        username,
        __relay_internal__pv__PolarisMultiCaptionCarouselEnabledrelayprovider: true,
        __relay_internal__pv__PolarisShortDramaEnabledrelayprovider: true,
        __relay_internal__pv__PolarisSEOIsCrawlerrelayprovider: false,
        __relay_internal__pv__PolarisProductTagIndicatorEnabledrelayprovider: false,
        __relay_internal__pv__PolarisThreadsStyleCommentsEnabledrelayprovider: false,
        __relay_internal__pv__PolarisReelsRecoDebugOverlayEnabledrelayprovider: false,
      };
      const form = {
        __a: "1",
        __d: "www",
        __user: "0",
        __comet_req: "7",
        lsd: lsd.data.token,
        ...(dtsg.data?.token ? {
          fb_dtsg: dtsg.data.token,
          jazoest: "2" + Array.from(dtsg.data.token).reduce(
            (sum, char) => sum + char.charCodeAt(0), 0,
          ),
        } : {}),
        fb_api_caller_class: "RelayModern",
        fb_api_req_friendly_name: "PolarisProfilePostsQuery",
        server_timestamps: "true",
        variables: JSON.stringify(variables),
        // shortcut: 使用已验证的查询文档 ID，Instagram 更新查询时需同步替换。
        doc_id: "30543471925243353",
      };
      const fetched = await rss_InstagramUserRSS.request_text(
        ctx,
        // InstaBox 实测此入口可用，/api/graphql 对同一登录态可能返回 429。
        "https://www.instagram.com/graphql/query",
        {
          method: "POST",
          timeout_ms: 60000,
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Origin: "https://www.instagram.com",
            Referer: link,
            "User-Agent":
              "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
            "X-IG-App-ID": "936619743392459",
            "X-FB-Friendly-Name": "PolarisProfilePostsQuery",
            "X-FB-LSD": lsd.data.token,
            "Sec-Fetch-Site": "same-origin",
            "Sec-Fetch-Mode": "cors",
            "Sec-Fetch-Dest": "empty",
          },
          body: Object.entries(form)
            .map(
              ([key, value]) =>
                encodeURIComponent(key) + "=" + encodeURIComponent(value),
            )
            .join("&"),
        },
        cookies,
      );
      if (fetched.error) return fetched;
      const parsed = parseJSON(fetched.data.replace(/^for\s*\(;;\);/, ""));
      if (parsed.error)
        return Result.Err(
          "Instagram 作品查询未返回 JSON，请检查上游是否限制访问",
          "UPSTREAM_INVALID_RESPONSE",
        );
      const response = parsed.data;
      if (response?.error) {
        return Result.Err(
          "Instagram 作品查询失败（上游错误码 " + response.error + "）",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      if (response?.errors?.some((error) => error.code === 1675004)) {
        return Result.Err(
          "Instagram 作品查询触发限流，请降低请求频率后重试",
          "UPSTREAM_RATE_LIMITED",
        );
      }
      const connection = "xdt_api__v1__feed__user_timeline_graphql_connection";
      const timeline = response?.data?.[connection];
      if (
        // 地点头像未用于订阅，字段失败不影响已返回的作品。
        response?.errors?.some((error) =>
          error.severity !== "ERROR" ||
          error.path?.[0] !== connection ||
          error.path?.[1] !== "edges" ||
          error.path?.slice(3).join(".") !== "node.location.profile_pic_url"
        ) ||
        !Array.isArray(timeline?.edges)
      ) {
        return Result.Err(
          "Instagram 作品查询失败，请检查账号访问权限及查询文档 ID",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const account = timeline.edges[0]?.node?.user || {};
      const result_3 =
        account.pk === undefined
          ? Result.Ok(username)
          : rss_InstagramUserRSS.identifier(account.pk);
      if (result_3.error) return result_3;
      const account_id = result_3.data;
      const name = String(account.full_name || username);
      const seen = new Set();
      const items = [];
      for (const { node } of timeline.edges) {
        const result_4 = rss_InstagramUserRSS.identifier(node?.pk);
        if (result_4.error) return result_4;
        const id = result_4.data;
        const code = String(node?.code || "");
        if (
          !/^[A-Za-z0-9_-]+$/.test(code) ||
          ![1, 2, 8].includes(node.media_type)
        ) {
          return Result.Err(
            "Instagram 作品记录无效",
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
        if (seen.has(id)) {
          continue;
        }
        seen.add(id);
        const description = String(node.caption?.text || "");
        const published = Number(node.taken_at);
        // 列表查询已携带 carousel_media 和 video_versions，无需逐条请求详情。
        const media = (
          node.media_type === 8 ? node.carousel_media || [] : [node]
        ).map((value) => ({
          image:
            rss_InstagramUserRSS.best_media(value.image_versions2?.candidates) ||
            rss_InstagramUserRSS.media_url(value.display_uri),
          video: rss_InstagramUserRSS.best_media(value.video_versions),
          caption: String(value.caption?.text || ""),
          alt: String(value.accessibility_caption || ""),
        }));
        const images = [
          ...new Set(
            media
              .filter((value) => !value.video)
              .map((value) => value.image)
              .filter(Boolean),
          ),
        ];
        const video = media.find((value) => value.video)?.video;
        const content =
          (description
            ? "<p>" +
              utils.escape_html(description).replace(/\n/g, "<br>") +
              "</p>"
            : "") +
          media
            .map((value) => {
              const caption =
                value.caption && value.caption !== description
                  ? "<p>" +
                    utils.escape_html(value.caption).replace(/\n/g, "<br>") +
                    "</p>"
                  : "";
              if (value.video)
                return (
                  caption +
                  '<video controls preload="none"' +
                  (value.image
                    ? ' poster="' + utils.escape_html(value.image) + '"'
                    : "") +
                  ' src="' +
                  utils.escape_html(value.video) +
                  '"></video>'
                );
              return (
                caption +
                (value.image
                  ? '<img src="' +
                    utils.escape_html(value.image) +
                    '" alt="' +
                    utils.escape_html(value.alt) +
                    '">'
                  : "")
              );
            })
            .join("");
        items.push({
          id: "instagram:post:" + id,
          type:
            node.media_type === 8
              ? "gallery"
              : node.media_type === 2
                ? "video"
                : "article",
          title: description.split("\n")[0] || "Instagram 作品 " + code,
          link: "https://www.instagram.com/p/" + code + "/",
          description,
          content,
          author: {
            name,
            uri: link,
          },
          image:
            rss_InstagramUserRSS.best_media(node.image_versions2?.candidates) ||
            rss_InstagramUserRSS.media_url(node.display_uri) ||
            media[0]?.image ||
            undefined,
          images,
          ...(video ? { enclosure: { url: video, type: "video/mp4" } } : {}),
          ...(Number.isFinite(published) && published > 0
            ? {
                published,
              }
            : {}),
        });
      }
      items.sort(function (a, b) {
        return (b.published || 0) - (a.published || 0);
      });
      return Result.Ok({
        id: "instagram:user:" + account_id,
        title: name + " 的 Instagram 作品",
        link,
        description: String(account.biography || ""),
        language: "",
        author: {
          name,
          uri: link,
        },
        image:
          rss_InstagramUserRSS.media_url(
            account.profile_pic_url || account.profile_image_uri,
          ) || (ctx.public_origin || "") + "/findrss-logo.png",
        updated: items[0]?.published || null,
        items,
        extra: {
          view: "timeline",
          show_thumbnails: true,
          proxy_images: true,
          headers: {
            referer: "https://www.instagram.com/",
          },
          tags: ["Instagram"],
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static request_text(ctx, url, options, cookies) {
    return utils.request_text(ctx, url, {
      ...options,
      ...(cookies ? {
        cookies,
        ...(options.method === "POST"
          ? { cookie_headers: { "x-csrftoken": "csrftoken" } }
          : {}),
      } : {}),
    });
  }
  static best_media(candidates) {
    return (
      (Array.isArray(candidates) ? candidates : [])
        .filter((value) => rss_InstagramUserRSS.media_url(value?.url))
        .sort(
          (a, b) =>
            (Number(b.width) || 0) * (Number(b.height) || 0) -
            (Number(a.width) || 0) * (Number(a.height) || 0),
        )[0]?.url || ""
    );
  }
  static media_url(value) {
    const url = String(value || "");
    return /^https:\/\/(?:[a-z0-9-]+\.)*(?:cdninstagram\.com|fbcdn\.net)(?::443)?\//i.test(
      url,
    )
      ? url
      : "";
  }
  static identifier(value) {
    try {
      if (typeof value === "number" && !Number.isSafeInteger(value)) {
        return Result.Err(
          "Instagram ID 必须以字符串返回",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const id = String(value || "");
      if (!/^\d+$/.test(id)) {
        return Result.Err(
          "Instagram 记录缺少有效 ID",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      return Result.Ok(id);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

// get/instagram.js

export class InstagramSite {
  constructor(ctx) { this.ctx = ctx; }
  user() { return new rss_InstagramUserRSS().fetch(this.ctx); }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url, ["instagram.com", "www.instagram.com"]), match = /^\/(?:p|reel|tv)\/([A-Za-z0-9_-]{1,32})\/?$/.exec(input.pathname);
      if (!match) get.fail("需要 Instagram 帖子或 Reel 链接", "INVALID_PARAMETER");
      const code = match[1], alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
      const media_id = [...code].reduce((value, char) => value * 64n + BigInt(alphabet.indexOf(char)), 0n).toString();
      if (media_id === "0") get.fail("Instagram shortcode 无效", "INVALID_PARAMETER");
      const link = "https://www.instagram.com/p/" + code + "/", candidates = [];
      let html = "";
      try { html = await get.request(ctx, link + input.search); } catch (error) { ctx.log("Instagram 页面读取失败，尝试官方详情接口", error.message); }
      for (const block of html.matchAll(/<script\b[^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
        try { candidates.push(...get.walk(get.parse_json(block[1]), row => row.code === code || row.shortcode === code)); } catch {}
      }
      let post = candidates.find(row => row.video_versions || row.image_versions2 || row.display_url || row.edge_sidecar_to_children);
      if (!post) {
        const response = await get.json(ctx, "https://www.instagram.com/api/v1/media/" + media_id + "/info/", { cookie_headers: { "x-csrftoken": "csrftoken" }, headers: { ...get.headers(link), "X-IG-App-ID": "936619743392459", "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Mode": "cors", "Sec-Fetch-Dest": "empty", "Accept": "application/json" } });
        if (response.status !== "ok") get.fail("Instagram 详情接口失败：" + (response.message || "需要登录"));
        post = response.items?.find(row => row.code === code && String(row.pk) === media_id);
      }
      if (!post || (post.pk != null || post.id != null) && String(post.pk || post.id).split("_")[0] !== media_id) get.fail("Instagram 帖子身份不匹配");
      const media = post.carousel_media || post.edge_sidecar_to_children?.edges?.map(edge => edge.node) || [post];
      const items = [], videos = [];
      for (const [index, entry] of media.entries()) {
        const image = [...(entry.image_versions2?.candidates || [])].sort((a, b) => b.width * b.height - a.width * a.height)[0] || { url: entry.display_url || entry.thumbnail_src, width: entry.dimensions?.width, height: entry.dimensions?.height };
        const photo = get.image(image, "image-" + index, link);
        if (photo) { if (media.length === 1 && (entry.is_video || entry.media_type === 2)) photo.role = "cover"; items.push(photo); }
        const streams = entry.video_versions || (entry.video_url ? [{ url: entry.video_url, ...entry.dimensions }] : []), keys = [];
        for (const [variant, stream] of streams.entries()) {
          const item = get.video(stream, "video-" + index + "-" + variant, link);
          if (item) { items.push(item); keys.push(item.id); }
        }
        if ((entry.is_video || entry.media_type === 2) && !keys.length) get.fail("Instagram 视频没有播放地址");
        if (keys.length) videos.push({ id: "video-" + index, asset_keys: keys, duration: Number(entry.video_duration) || null });
      }
      const caption = post.caption?.text || post.edge_media_to_caption?.edges?.[0]?.node?.text || "";
      const owner = post.user || post.owner;
      return Result.Ok(get.media_result("instagram", media_id, caption.slice(0, 100) || (owner?.username || "Instagram") + "的帖子", link, items, {
        description: caption, account: get.account(owner, { id: owner?.pk ? "pk" : "id", name: "username", avatar: "profile_pic_url", base: link, profile: owner?.username ? "https://www.instagram.com/" + owner.username + "/" : "" }),
        image: items.find(item => item.type.startsWith("image/"))?.url || "", publish_time: Number(post.taken_at || post.taken_at_timestamp || 0) * 1000 || null,
        duration: Number(post.video_duration) || null, videos, metadata: { shortcode: code, media_count: media.length },
      }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}
