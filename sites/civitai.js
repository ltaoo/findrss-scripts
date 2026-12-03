import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";
import { get } from "@findrss/get";

// rss/civitai.js

// Civitai 公开模型接口按用户名过滤，sort=Newest 会按每个模型的最新版本时间倒序，
// 一次请求即可拿到该用户最近的模型及其所有版本，无需逐条请求详情。
const rss_DEFAULT_LIMIT = 30;

const rss_MAX_LIMIT = 100;

const rss_MAX_DESCRIPTION = 1200;

const rss_IMAGE_WIDTH = 450;

const rss_API_HEADERS = {
  Accept: "application/json",
  Referer: "https://civitai.com/",
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
};

class rss_CivitaiUserModelsRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const username = String(ctx.params?.username ?? "").trim();
      if (!/^[A-Za-z0-9_.-]{1,64}$/.test(username)) {
        return Result.Err(
          "username 必须是 Civitai 用户主页 https://civitai.com/user/ 后的名称，例如 https://civitai.com/user/Lykon 中的 Lykon",
          "INVALID_PARAMETER",
        );
      }
      const limit = rss_CivitaiUserModelsRSS.limit_value(ctx.query?.limit);
      if (limit.error) return limit;
      const nsfw = rss_CivitaiUserModelsRSS.nsfw_value(ctx.query?.nsfw);
      if (nsfw.error) return nsfw;

      const api =
        "https://civitai.com/api/v1/models?username=" +
        encodeURIComponent(username) +
        "&sort=Newest&limit=" +
        limit.data +
        (nsfw.data === null ? "" : "&nsfw=" + nsfw.data);
      const fetched = await utils.request_json(ctx, api, { headers: rss_API_HEADERS });
      if (fetched.error) return fetched;

      const items = [];
      let creator = null;
      for (const model of Array.isArray(fetched.data?.items) ? fetched.data.items : []) {
        if (!creator && model?.creator?.username) creator = model.creator;
        const latest = rss_CivitaiUserModelsRSS.latest_version(model);
        if (!latest) continue;
        const item = rss_CivitaiUserModelsRSS.build_item(model, latest, username);
        if (item) items.push(item);
      }
      // 每个模型取最新版本作为一条条目，按发布时间倒序。
      items.sort((left, right) => rss_CivitaiUserModelsRSS.time(right.published) - rss_CivitaiUserModelsRSS.time(left.published));

      const name = String(creator?.username || username);
      const user_link = "https://civitai.com/user/" + encodeURIComponent(name);
      return Result.Ok({
        id: "civitai:user:" + name.toLowerCase(),
        title: name + " 的 Civitai 模型",
        link: user_link,
        description: "Civitai 用户 " + name + " 的模型与最新版本",
        author: { name, uri: user_link },
        image: rss_CivitaiUserModelsRSS.public_url(creator?.image) || undefined,
        updated: items[0]?.published || undefined,
        items,
        extra: { view: "timeline", proxy_images: true, tags: ["Civitai"] },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }

  static latest_version(model) {
    const versions = (Array.isArray(model?.modelVersions) ? model.modelVersions : []).filter(
      version => version && version.id !== undefined && version.id !== null,
    );
    if (!versions.length) return null;
    return versions.reduce((best, version) =>
      rss_CivitaiUserModelsRSS.time(version.publishedAt) > rss_CivitaiUserModelsRSS.time(best.publishedAt) ? version : best,
    );
  }

  static build_item(model, version, fallback_username) {
    const model_id = String(model.id ?? "").trim();
    const version_id = String(version.id ?? "").trim();
    if (!/^\d+$/.test(model_id) || !/^\d+$/.test(version_id)) return null;

    const model_name = String(model.name || "Civitai 模型 " + model_id).trim();
    const version_name = String(version.name || "").trim();
    const title =
      version_name && !model_name.toLowerCase().includes(version_name.toLowerCase())
        ? model_name + " - " + version_name
        : model_name;

    const images = [...new Set((Array.isArray(version.images) ? version.images : [])
      .filter(image => image && (!image.type || image.type === "image"))
      .map(image => rss_CivitaiUserModelsRSS.image_url(image.url))
      .filter(Boolean))];

    const description = rss_CivitaiUserModelsRSS.clip(utils.plain_text(String(version.description || model.description || "")));
    const tags = (Array.isArray(model.tags) ? model.tags : []).map(tag => String(tag).trim()).filter(Boolean);
    const creator_name = String(model.creator?.username || fallback_username);
    const meta = [];
    if (model.type) meta.push("类型：" + model.type);
    if (version.baseModel) meta.push("基础模型：" + version.baseModel);
    const download = rss_CivitaiUserModelsRSS.public_url(version.downloadUrl);

    const content = [
      description ? "<p>" + utils.escape_html(description).replace(/\n/g, "<br>") + "</p>" : "",
      images.map(url => '<img src="' + utils.escape_html(url) + '" alt="">').join(""),
      tags.length
        ? "<p>" +
          tags.map(tag => '<a href="https://civitai.com/search/models?query=' + encodeURIComponent(tag) + '">#' + utils.escape_html(tag) + "</a>").join(" ") +
          "</p>"
        : "",
      meta.length ? "<p>" + utils.escape_html(meta.join(" · ")) + "</p>" : "",
      download ? '<p><a href="' + utils.escape_html(download) + '">下载模型</a></p>' : "",
    ].join("");

    return {
      id: "civitai:version:" + version_id,
      type: images.length > 1 ? "gallery" : "article",
      title,
      link: "https://civitai.com/models/" + model_id + "?modelVersionId=" + version_id,
      published: version.publishedAt || undefined,
      description,
      content,
      image: images[0] || undefined,
      images: images.length > 1 ? images : [],
      categories: tags,
      author: { name: creator_name, uri: "https://civitai.com/user/" + encodeURIComponent(creator_name) },
    };
  }

  static clip(value) {
    return value.length > rss_MAX_DESCRIPTION ? value.slice(0, rss_MAX_DESCRIPTION) + "…" : value;
  }

  static time(value) {
    const millis = Date.parse(String(value || ""));
    return Number.isFinite(millis) ? millis : 0;
  }

  static limit_value(value) {
    const text = String(value ?? "").trim();
    if (!text) return Result.Ok(rss_DEFAULT_LIMIT);
    if (!/^\d+$/.test(text) || Number(text) < 1 || Number(text) > rss_MAX_LIMIT) {
      return Result.Err("limit 必须是 1–" + rss_MAX_LIMIT + " 之间的整数", "INVALID_PARAMETER");
    }
    return Result.Ok(Number(text));
  }

  static nsfw_value(value) {
    const text = String(value ?? "").trim().toLowerCase();
    if (!text) return Result.Ok(null);
    if (text === "1" || text === "true") return Result.Ok("true");
    if (text === "0" || text === "false") return Result.Ok("false");
    return Result.Err("nsfw 只能是 true/false 或 1/0", "INVALID_PARAMETER");
  }

  // 原始图常有数 MB，替换为 CDN 缩放版本，避免订阅端加载过重。
  static image_url(value) {
    const url = rss_CivitaiUserModelsRSS.public_url(value);
    return url ? url.replace(/\/original=true\//, "/width=" + rss_IMAGE_WIDTH + "/") : "";
  }

  static public_url(value) {
    const url = String(value || "")
      .replace(/^\/\//, "https://")
      .replace(/^http:\/\//, "https://");
    return /^https:\/\/[^\s<>"']+$/i.test(url) ? url : "";
  }
}

class rss_CivitaiUserImagesRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const username = String(ctx.params?.username ?? "").trim();
      if (!/^[A-Za-z0-9_.-]{1,64}$/.test(username)) {
        return Result.Err(
          "username 必须是 Civitai 用户主页 https://civitai.com/user/ 后的名称，例如 https://civitai.com/user/ruanyi/images 中的 ruanyi",
          "INVALID_PARAMETER",
        );
      }
      const limit = rss_CivitaiUserModelsRSS.limit_value(ctx.query?.limit);
      if (limit.error) return limit;
      const nsfw = rss_CivitaiUserModelsRSS.nsfw_value(ctx.query?.nsfw);
      if (nsfw.error) return nsfw;

      const api =
        "https://civitai.com/api/v1/images?username=" +
        encodeURIComponent(username) +
        "&sort=Newest&limit=" +
        limit.data +
        (nsfw.data === null ? "" : "&nsfw=" + nsfw.data);
      const fetched = await utils.request_json(ctx, api, { headers: rss_API_HEADERS });
      if (fetched.error) return fetched;

      const posts = new Map();
      let name = username;
      for (const image of Array.isArray(fetched.data?.items) ? fetched.data.items : []) {
        if (!rss_CivitaiUserImagesRSS.build_item(image, username)) continue;
        if (image.username) name = String(image.username);
        const key = /^[1-9]\d*$/.test(String(image.postId || "")) ? "post:" + image.postId : "image:" + image.id;
        if (!posts.has(key)) posts.set(key, []);
        posts.get(key).push(image);
      }
      const items = [];
      for (const [key, images] of posts) {
        let gallery = images;
        if (key.startsWith("post:")) {
          const complete = await rss_CivitaiUserImagesRSS.post_images(ctx, key.slice(5), nsfw.data);
          if (complete.error) return complete;
          gallery = [...images, ...complete.data];
        }
        items.push(rss_CivitaiUserImagesRSS.build_item(images[0], username, gallery));
      }
      items.sort((left, right) => rss_CivitaiUserModelsRSS.time(right.published) - rss_CivitaiUserModelsRSS.time(left.published));

      const user_link = "https://civitai.com/user/" + encodeURIComponent(name);
      return Result.Ok({
        id: "civitai:user:" + name.toLowerCase() + ":images",
        title: name + " 的 Civitai 图片",
        link: user_link + "/images",
        description: "Civitai 用户 " + name + " 的图片",
        author: { name, uri: user_link },
        image: items[0]?.image || undefined,
        updated: items[0]?.published || undefined,
        items,
        extra: { view: "timeline", proxy_images: true, tags: ["Civitai"] },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }

  static async post_images(ctx, post_id, nsfw) {
    const images = [];
    const cursors = new Set();
    let cursor = "";
    do {
      const api = "https://civitai.com/api/v1/images?postId=" + post_id +
        "&sort=Newest&limit=200" + (nsfw === null ? "" : "&nsfw=" + nsfw) +
        (cursor ? "&cursor=" + encodeURIComponent(cursor) : "");
      const fetched = await utils.request_json(ctx, api, { headers: rss_API_HEADERS });
      if (fetched.error) return fetched;
      if (!Array.isArray(fetched.data?.items)) {
        return Result.Err("Civitai 图集响应缺少 items", "UPSTREAM_INVALID_RESPONSE");
      }
      images.push(...fetched.data.items);
      cursor = String(fetched.data.metadata?.nextCursor || "");
      if (cursor && cursors.has(cursor)) {
        return Result.Err("Civitai 图集分页游标重复", "UPSTREAM_INVALID_RESPONSE");
      }
      cursors.add(cursor);
    } while (cursor);
    return Result.Ok(images);
  }

  static build_item(image, fallback_username, gallery = [image]) {
    const id = String(image?.id ?? "").trim();
    if (!/^\d+$/.test(id)) return null;
    // 图片接口也会返回视频等其它类型，这里只保留静态图片。
    if (image.type && image.type !== "image") return null;
    const images = [...new Set(gallery
      .filter(value => value && (!value.type || value.type === "image"))
      .map(value => rss_CivitaiUserModelsRSS.image_url(value.url)).filter(Boolean))];
    if (!images.length) return null;
    const post_id = /^[1-9]\d*$/.test(String(image.postId || "")) ? String(image.postId) : "";

    const meta = image.meta && typeof image.meta === "object" ? image.meta : {};
    const prompt = utils.plain_text(String(meta.prompt || "")).trim();
    const model = String(meta.Model || image.baseModel || "").trim();
    const name = String(image.username || fallback_username);
    const title = rss_CivitaiUserImagesRSS.title_text(prompt, model, id);
    const description = rss_CivitaiUserModelsRSS.clip(prompt);
    const details = [];
    if (model) details.push("模型：" + utils.escape_html(model));
    if (image.width && image.height) details.push(image.width + "×" + image.height);

    const content = [
      prompt ? "<p>" + utils.escape_html(prompt).replace(/\n/g, "<br>") + "</p>" : "",
      images.map(url => '<img src="' + utils.escape_html(url) + '" alt="">').join(""),
      details.length ? "<p>" + details.join(" · ") + "</p>" : "",
    ].join("");

    return {
      id: post_id ? "civitai:post:" + post_id : "civitai:image:" + id,
      type: images.length > 1 ? "gallery" : "article",
      title,
      link: post_id ? "https://civitai.com/posts/" + post_id : "https://civitai.com/images/" + id,
      published: image.createdAt || undefined,
      description,
      content,
      image: images[0],
      images: images.length > 1 ? images : [],
      categories: model ? [model] : [],
      author: { name, uri: "https://civitai.com/user/" + encodeURIComponent(name) },
    };
  }

  static title_text(prompt, model, id) {
    const line = String(prompt || "").split("\n").map(value => value.trim()).find(Boolean) || "";
    if (line) return line.length > 80 ? line.slice(0, 80) + "…" : line;
    return model ? model + " 图片 " + id : "Civitai 图片 " + id;
  }
}

// get/civitai.js

export class CivitaiSite {
  constructor(ctx) { this.ctx = ctx; }
  user_models() { return new rss_CivitaiUserModelsRSS().fetch(this.ctx); }
  user_images() { return new rss_CivitaiUserImagesRSS().fetch(this.ctx); }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url, ["civitai.com", "www.civitai.com"]);
      const match = /^\/(models|posts|images)\/([1-9]\d*)(?:\/[^/]+)?\/?$/.exec(input.pathname);
      if (!match || input.params.modelVersionId && !/^[1-9]\d*$/.test(input.params.modelVersionId)) get.fail("需要 Civitai 模型、帖子或图片链接", "INVALID_PARAMETER");
      const [, kind, id] = match, requested_version = input.params.modelVersionId;
      const nsfw = input.params.nsfw === "false" || input.params.nsfw === "0" ? "false" : "true";
      let records, title, account, publish_time, metadata, external_id;
      if (kind === "models") {
        const model = await get.json(ctx, "https://civitai.com/api/v1/models/" + id + "?nsfw=" + nsfw);
        if (String(model.id) !== id) get.fail("Civitai 模型身份不匹配");
        const version = requested_version ? model.modelVersions?.find(row => String(row.id) === requested_version) : model.modelVersions?.[0];
        if (!version) get.fail("Civitai 模型版本不存在");
        records = version.images; title = model.name + " · " + version.name; external_id = "version:" + version.id;
        account = get.account({ id: model.creator?.username, name: model.creator?.username, avatar: model.creator?.image }, { base: input.href, profile: "https://civitai.com/user/" + encodeURIComponent(model.creator?.username || "") });
        publish_time = get.unwrap(utils.timestamp(version.createdAt)) || null;
        metadata = { model_id: id, version_id: String(version.id), description: utils.plain_text(model.description || ""), trained_words: version.trainedWords || [] };
      } else {
        records = []; let cursor = "", seen = new Set();
        for (let page = 0; ; page++) {
          if (page >= 100) get.fail("Civitai 帖子图片分页超过限制");
          const data = await get.json(ctx, "https://civitai.com/api/v1/images?" + get.query({ [kind === "posts" ? "postId" : "imageId"]: id, limit: 100, nsfw: nsfw === "false" ? "false" : "X", ...(cursor ? { cursor } : {}) }));
          if (!Array.isArray(data.items)) get.fail("Civitai 图片列表无效");
          records.push(...data.items);
          const next = data.metadata?.nextCursor;
          if (!next) break;
          if (seen.has(String(next)) || !data.items.length) get.fail("Civitai 分页没有进展");
          seen.add(String(next)); cursor = String(next);
        }
        if (kind === "images") {
          const record = records.find(row => String(row.id) === id);
          if (!record) get.fail("Civitai 图片身份不匹配");
          records = [record];
        } else if (records.some(row => row.postId && String(row.postId) !== id)) get.fail("Civitai 帖子身份不匹配");
        const first = records[0];
        if (!first) get.fail("Civitai 内容不可用");
        title = first.meta?.prompt || "Civitai " + kind + " " + id;
        external_id = (kind === "posts" ? "post:" : "image:") + id;
        account = get.account({ id: first.username, name: first.username }, { profile: "https://civitai.com/user/" + encodeURIComponent(first.username || "") });
        publish_time = get.unwrap(utils.timestamp(first.createdAt)) || null; metadata = { images: records.map(row => ({ id: String(row.id), meta: row.meta || {} })) };
      }
      const items = (records || []).filter(row => !row.type || row.type === "image").map((row, index) => {
        const target = get.absolute(row.url, input.href);
        if (get.url(target).hostname !== "image.civitai.com") get.fail("Civitai 图片不属于官方 CDN");
        return get.image({ ...row, url: target }, "image-" + (row.id || index), input.href);
      });
      return Result.Ok(get.media_result("civitai", external_id, title, input.href, items, { account, publish_time, metadata, image: items[0]?.url || "" }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}
