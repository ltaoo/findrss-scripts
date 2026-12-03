import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";

export const version = "1.0.1";
export const platform = {
  name: "Pixiv",
};

// Pixiv 的插画列表来自公开 AJAX 接口：profile/all 给出作品 ID，
// profile/illusts 批量返回标题、封面、标签和发布时间，无需逐条请求详情。
const BATCH_SIZE = 50;
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;
const API_HEADERS = {
  Accept: "application/json",
  Referer: "https://www.pixiv.net/",
  "X-Requested-With": "XMLHttpRequest",
  "Accept-Language": "zh-CN,zh;q=0.9,ja;q=0.8,en;q=0.7",
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
};

export class PixivUserIllustRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const uid = String(ctx.params?.uid ?? "").trim();
      if (!/^\d{1,20}$/.test(uid)) {
        return Result.Err(
          "uid 必须是 Pixiv 用户主页中的数字 ID，例如 https://www.pixiv.net/users/882569 中的 882569",
          "INVALID_PARAMETER",
        );
      }
      const limit = PixivUserIllustRSS.limit_value(ctx.query?.limit);
      if (limit.error) return limit;
      const full = /^(1|true)$/i.test(String(ctx.query?.full ?? "true"));
      const user_link = "https://www.pixiv.net/users/" + uid;

      const profile = await PixivUserIllustRSS.request_json(ctx, user_link.replace("/users/", "/ajax/user/") + "?full=1&lang=zh");
      if (profile.error) return profile;
      if (profile.data?.error) {
        return Result.Err(
          String(profile.data.message || "Pixiv 用户不存在或资料不可用"),
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const user = profile.data?.body || {};
      const name = String(user.name || uid);

      const all = await PixivUserIllustRSS.request_json(ctx, "https://www.pixiv.net/ajax/user/" + uid + "/profile/all?lang=zh");
      if (all.error) return all;
      if (all.data?.error) {
        return Result.Err(
          String(all.data.message || "Pixiv 用户不存在或作品列表不可用"),
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      // Pixiv 用纯数字字符串作对象键，Object.keys 会按数值升序返回（旧作品在前），
      // 因此先按 ID 数值倒序，再取最新的 limit 条。
      const ids = Object.keys(all.data?.body?.illusts || {})
        .filter(id => /^\d+$/.test(id))
        // 纯数字键会按数值升序排列；按长度＋字面量比较实现数值降序，避免大 ID 丢失精度。
        .sort((left, right) => right.length - left.length || (left < right ? 1 : left > right ? -1 : 0))
        .slice(0, limit.data);
      if (!ids.length) {
        return Result.Ok({
          id: "pixiv:user:" + uid,
          title: name + " 的 Pixiv 插画",
          link: user_link + "/illustrations",
          description: String(user.comment || ""),
          language: "ja",
          author: { name, uri: user_link },
          image: PixivUserIllustRSS.public_url(user.imageBig || user.image) || undefined,
          items: [],
          extra: { view: "timeline", proxy_images: true, headers: { referer: "https://www.pixiv.net/" }, tags: ["Pixiv"] },
        });
      }

      const works = [];
      for (let index = 0; index < ids.length; index += BATCH_SIZE) {
        const chunk = ids.slice(index, index + BATCH_SIZE);
        const fetched = await PixivUserIllustRSS.request_json(
          ctx,
          "https://www.pixiv.net/ajax/user/" + uid + "/profile/illusts?work_category=illustManga&is_first_page=0&lang=zh&" +
            chunk.map(id => "ids%5B%5D=" + encodeURIComponent(id)).join("&"),
        );
        if (fetched.error) return fetched;
        if (fetched.data?.error) {
          return Result.Err(
            String(fetched.data.message || "Pixiv 作品列表不可用"),
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
        const batch = fetched.data?.body?.works || {};
        for (const id of chunk) {
          const work = batch[id];
          if (work) works.push(work);
        }
      }

      const items = [];
      for (const work of works) {
        const id = String(work.id || "").trim();
        if (!/^\d+$/.test(id) || work.isMasked === true) continue;
        const title = String(work.title || "").trim() || "Pixiv 插画 " + id;
        const link = "https://www.pixiv.net/artworks/" + id;
        const cover = PixivUserIllustRSS.master_url(work.url);
        const tags = (Array.isArray(work.tags) ? work.tags : []).map(value => String(value).trim()).filter(Boolean);
        const description = utils.plain_text(work.description || "");

        let images = cover ? [cover] : [];
        if (full && Number(work.pageCount) > 1) {
          const pages = await PixivUserIllustRSS.request_json(ctx, "https://www.pixiv.net/ajax/illust/" + id + "/pages?lang=zh");
          if (pages.error) return pages;
          if (pages.data?.error) {
            return Result.Err(String(pages.data.message || "Pixiv 图集不可用"), "UPSTREAM_INVALID_RESPONSE");
          }
          const urls = (Array.isArray(pages.data?.body) ? pages.data.body : [])
            .map(page => PixivUserIllustRSS.public_url(page?.urls?.regular || page?.urls?.original))
            .filter(Boolean);
          if (urls.length !== Number(work.pageCount) || new Set(urls).size !== urls.length) {
            return Result.Err("Pixiv 图集图片不完整：" + id, "UPSTREAM_INVALID_RESPONSE");
          }
          images = urls;
        }

        const content = [
          description ? "<p>" + utils.escape_html(description).replace(/\n/g, "<br>") + "</p>" : "",
          images.map(url => '<img src="' + utils.escape_html(url) + '" alt="">').join(""),
          tags.length
            ? "<p>" + tags.map(tag => '<a href="https://www.pixiv.net/tags/' + encodeURIComponent(tag) + '/">#' + utils.escape_html(tag) + "</a>").join(" ") + "</p>"
            : "",
        ].join("");

        items.push({
          id: "pixiv:illust:" + id,
          type: images.length > 1 ? "gallery" : "article",
          title,
          link,
          published: work.createDate,
          description,
          content,
          image: images[0] || undefined,
          images: images.length > 1 ? images : [],
          categories: tags,
          author: {
            name: String(work.userName || name),
            uri: "https://www.pixiv.net/users/" + String(work.userId || uid),
          },
        });
      }

      return Result.Ok({
        id: "pixiv:user:" + uid,
        title: name + " 的 Pixiv 插画",
        link: user_link + "/illustrations",
        description: String(user.comment || ""),
        language: "ja",
        author: { name, uri: user_link },
        image: PixivUserIllustRSS.public_url(user.imageBig || user.image) || undefined,
        updated: items[0]?.published || undefined,
        items,
        extra: { view: "timeline", proxy_images: true, headers: { referer: "https://www.pixiv.net/" }, tags: ["Pixiv"] },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }

  static limit_value(value) {
    const text = String(value ?? "").trim();
    if (!text) return Result.Ok(DEFAULT_LIMIT);
    if (!/^\d+$/.test(text) || Number(text) < 1 || Number(text) > MAX_LIMIT) {
      return Result.Err("limit 必须是 1–" + MAX_LIMIT + " 之间的整数", "INVALID_PARAMETER");
    }
    return Result.Ok(Number(text));
  }

  // 批量接口只给出 250×250 的方形缩略图；换算出的 master1200 地址可用作完整封面。
  static master_url(value) {
    const url = PixivUserIllustRSS.public_url(value);
    const match = url.match(/^https:\/\/i\.pximg\.net\/c\/[^/]+\/(img-master\/.+?)_square1200\.(jpg|png|gif)$/i);
    return match ? "https://i.pximg.net/" + match[1] + "_master1200." + match[2].toLowerCase() : url;
  }

  static public_url(value) {
    const url = String(value || "")
      .replace(/^\/\//, "https://")
      .replace(/^http:\/\//, "https://");
    return /^https:\/\/[^\s<>"']+$/i.test(url) ? url : "";
  }

  static async request_json(ctx, url) {
    try {
      const fetched = await utils.request_text(ctx, url, { headers: API_HEADERS });
      return fetched.error ? fetched : utils.parseJSON(fetched.data);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
}

const script = new PixivUserIllustRSS();
export const route = {
  name: "Pixiv 用户插画",
  path: "/pixiv/users/:uid",
  url: "www.pixiv.net",
  maintainers: ["findrss"],
  example: "/pixiv/users/882569",
  example_name: "赤倉＠画集発売中",
  parameters: {
    uid: "用户主页 https://www.pixiv.net/users/ 后的数字 ID（/illustrations 列表页同属该用户）",
    limit: "查询参数：返回的最新作品数量，1–100，默认 30",
    full: "查询参数：默认读取多图作品的完整图集，false 或 0 时仅返回封面",
  },
  description:
    "读取 Pixiv 用户插画列表（/users/:uid 与 /users/:uid/illustrations），通过公开 AJAX 接口批量获取标题、封面、标签和发布时间；默认获取多图作品完整图集，添加 ?full=false 可仅返回封面。",
  handler: ctx => script.run(ctx),
};
