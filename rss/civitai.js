import { CivitaiSite } from "@findrss/sites/civitai";
import { RSSScript } from "@findrss/core";

export const version = "1.0.1";

export const platform = {
  name: "Civitai",
};

export class CivitaiUserModelsRSS extends RSSScript {
  fetch(ctx) { return new CivitaiSite(ctx).user_models(); }
}

export class CivitaiUserImagesRSS extends RSSScript {
  fetch(ctx) { return new CivitaiSite(ctx).user_images(); }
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
