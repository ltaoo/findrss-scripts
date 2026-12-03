import { utils } from "@findrss/util";
import { RSSScript, Result } from "@findrss/core";

export const version = "1.0.1";
export const platform = {
  name: "Civitai",
};

// Civitai 公开模型接口按用户名过滤，sort=Newest 会按每个模型的最新版本时间倒序，
// 一次请求即可拿到该用户最近的模型及其所有版本，无需逐条请求详情。
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;
const MAX_DESCRIPTION = 1200;
const IMAGE_WIDTH = 450;
const API_HEADERS = {
  Accept: "application/json",
  Referer: "https://civitai.com/",
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
};

export class CivitaiUserModelsRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const username = String(ctx.params?.username ?? "").trim();
      if (!/^[A-Za-z0-9_.-]{1,64}$/.test(username)) {
        return Result.Err(
          "username 必须是 Civitai 用户主页 https://civitai.com/user/ 后的名称，例如 https://civitai.com/user/Lykon 中的 Lykon",
          "INVALID_PARAMETER",
        );
      }
      const limit = CivitaiUserModelsRSS.limit_value(ctx.query?.limit);
      if (limit.error) return limit;
      const nsfw = CivitaiUserModelsRSS.nsfw_value(ctx.query?.nsfw);
      if (nsfw.error) return nsfw;

      const api =
        "https://civitai.com/api/v1/models?username=" +
        encodeURIComponent(username) +
        "&sort=Newest&limit=" +
        limit.data +
        (nsfw.data === null ? "" : "&nsfw=" + nsfw.data);
      const fetched = await utils.request_json(ctx, api, { headers: API_HEADERS });
      if (fetched.error) return fetched;

      const items = [];
      let creator = null;
      for (const model of Array.isArray(fetched.data?.items) ? fetched.data.items : []) {
        if (!creator && model?.creator?.username) creator = model.creator;
        const latest = CivitaiUserModelsRSS.latest_version(model);
        if (!latest) continue;
        const item = CivitaiUserModelsRSS.build_item(model, latest, username);
        if (item) items.push(item);
      }
      // 每个模型取最新版本作为一条条目，按发布时间倒序。
      items.sort((left, right) => CivitaiUserModelsRSS.time(right.published) - CivitaiUserModelsRSS.time(left.published));

      const name = String(creator?.username || username);
      const user_link = "https://civitai.com/user/" + encodeURIComponent(name);
      return Result.Ok({
        id: "civitai:user:" + name.toLowerCase(),
        title: name + " 的 Civitai 模型",
        link: user_link,
        description: "Civitai 用户 " + name + " 的模型与最新版本",
        author: { name, uri: user_link },
        image: CivitaiUserModelsRSS.public_url(creator?.image) || undefined,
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
      CivitaiUserModelsRSS.time(version.publishedAt) > CivitaiUserModelsRSS.time(best.publishedAt) ? version : best,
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
      .map(image => CivitaiUserModelsRSS.image_url(image.url))
      .filter(Boolean))];

    const description = CivitaiUserModelsRSS.clip(utils.plain_text(String(version.description || model.description || "")));
    const tags = (Array.isArray(model.tags) ? model.tags : []).map(tag => String(tag).trim()).filter(Boolean);
    const creator_name = String(model.creator?.username || fallback_username);
    const meta = [];
    if (model.type) meta.push("类型：" + model.type);
    if (version.baseModel) meta.push("基础模型：" + version.baseModel);
    const download = CivitaiUserModelsRSS.public_url(version.downloadUrl);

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
    return value.length > MAX_DESCRIPTION ? value.slice(0, MAX_DESCRIPTION) + "…" : value;
  }

  static time(value) {
    const millis = Date.parse(String(value || ""));
    return Number.isFinite(millis) ? millis : 0;
  }

  static limit_value(value) {
    const text = String(value ?? "").trim();
    if (!text) return Result.Ok(DEFAULT_LIMIT);
    if (!/^\d+$/.test(text) || Number(text) < 1 || Number(text) > MAX_LIMIT) {
      return Result.Err("limit 必须是 1–" + MAX_LIMIT + " 之间的整数", "INVALID_PARAMETER");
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
    const url = CivitaiUserModelsRSS.public_url(value);
    return url ? url.replace(/\/original=true\//, "/width=" + IMAGE_WIDTH + "/") : "";
  }

  static public_url(value) {
    const url = String(value || "")
      .replace(/^\/\//, "https://")
      .replace(/^http:\/\//, "https://");
    return /^https:\/\/[^\s<>"']+$/i.test(url) ? url : "";
  }
}

export class CivitaiUserImagesRSS extends RSSScript {
  async fetch(ctx) {
    try {
      const username = String(ctx.params?.username ?? "").trim();
      if (!/^[A-Za-z0-9_.-]{1,64}$/.test(username)) {
        return Result.Err(
          "username 必须是 Civitai 用户主页 https://civitai.com/user/ 后的名称，例如 https://civitai.com/user/ruanyi/images 中的 ruanyi",
          "INVALID_PARAMETER",
        );
      }
      const limit = CivitaiUserModelsRSS.limit_value(ctx.query?.limit);
      if (limit.error) return limit;
      const nsfw = CivitaiUserModelsRSS.nsfw_value(ctx.query?.nsfw);
      if (nsfw.error) return nsfw;

      const api =
        "https://civitai.com/api/v1/images?username=" +
        encodeURIComponent(username) +
        "&sort=Newest&limit=" +
        limit.data +
        (nsfw.data === null ? "" : "&nsfw=" + nsfw.data);
      const fetched = await utils.request_json(ctx, api, { headers: API_HEADERS });
      if (fetched.error) return fetched;

      const posts = new Map();
      let name = username;
      for (const image of Array.isArray(fetched.data?.items) ? fetched.data.items : []) {
        if (!CivitaiUserImagesRSS.build_item(image, username)) continue;
        if (image.username) name = String(image.username);
        const key = /^[1-9]\d*$/.test(String(image.postId || "")) ? "post:" + image.postId : "image:" + image.id;
        if (!posts.has(key)) posts.set(key, []);
        posts.get(key).push(image);
      }
      const items = [];
      for (const [key, images] of posts) {
        let gallery = images;
        if (key.startsWith("post:")) {
          const complete = await CivitaiUserImagesRSS.post_images(ctx, key.slice(5), nsfw.data);
          if (complete.error) return complete;
          gallery = [...images, ...complete.data];
        }
        items.push(CivitaiUserImagesRSS.build_item(images[0], username, gallery));
      }
      items.sort((left, right) => CivitaiUserModelsRSS.time(right.published) - CivitaiUserModelsRSS.time(left.published));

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
      const fetched = await utils.request_json(ctx, api, { headers: API_HEADERS });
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
      .map(value => CivitaiUserModelsRSS.image_url(value.url)).filter(Boolean))];
    if (!images.length) return null;
    const post_id = /^[1-9]\d*$/.test(String(image.postId || "")) ? String(image.postId) : "";

    const meta = image.meta && typeof image.meta === "object" ? image.meta : {};
    const prompt = utils.plain_text(String(meta.prompt || "")).trim();
    const model = String(meta.Model || image.baseModel || "").trim();
    const name = String(image.username || fallback_username);
    const title = CivitaiUserImagesRSS.title_text(prompt, model, id);
    const description = CivitaiUserModelsRSS.clip(prompt);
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

const models = new CivitaiUserModelsRSS();
const images = new CivitaiUserImagesRSS();
export const routes = [
  {
    name: "Civitai 用户模型",
    path: "/civitai/user/:username",
    url: "civitai.com",
    maintainers: ["findrss"],
    example: "/civitai/user/Lykon",
    example_name: "Lykon",
    parameters: {
      username: "用户主页 https://civitai.com/user/ 后的名称（模型页 https://civitai.com/models?username= 同属该用户）",
      limit: "查询参数：返回的模型数量，1–100，默认 30",
      nsfw: "查询参数：true/false 或 1/0；为 false 时只请求 SFW 内容，默认包含 NSFW",
    },
    description:
      "读取 Civitai 用户的模型列表（/user/:username 与 /models?username=），每个模型取最新版本，输出标题、完整预览图集、标签、基础模型、发布时间与下载链接；默认包含 NSFW，可加 ?nsfw=false 仅订阅 SFW 内容。",
    handler: ctx => models.run(ctx),
  },
  {
    name: "Civitai 用户图片",
    path: "/civitai/user/:username/images",
    url: "civitai.com",
    maintainers: ["findrss"],
    example: "/civitai/user/ruanyi/images",
    example_name: "ruanyi",
    parameters: {
      username: "用户主页 https://civitai.com/user/ 后的名称（图片页 /user/:username/images）",
      limit: "查询参数：返回的图片数量，1–100，默认 30",
      nsfw: "查询参数：true/false 或 1/0；为 false 时只请求 SFW 内容，默认包含 NSFW",
    },
    description:
      "读取 Civitai 用户的图片列表（/user/:username/images），按帖子合并图集并补齐分页，按发布时间倒序输出完整图片、提示词、模型与尺寸，链接指向帖子详情页；默认包含 NSFW，可加 ?nsfw=false 仅订阅 SFW 内容。",
    handler: ctx => images.run(ctx),
  },
];
