import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "Civitai", "icon": ""};

class Extractor extends GetScript {
  async fetch(ctx) {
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

const script = new Extractor();
export const route = {
  path: "/civitai/get", name: "Civitai 模型预览与图片提取", url: "civitai.com", maintainers: ["findrss"],
  example: "/civitai/get?url=https%3A%2F%2Fcivitai.com%2Fmodels%2F4384%2Fdreamshaper",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/civitai，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
