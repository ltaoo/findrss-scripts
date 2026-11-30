import "./support/worker_runtime.js";
import { read_script } from "./support/script_sources.js";
import assert from "node:assert/strict";
import test from "node:test";

const { compile_script_module, execute_script } = await import("findrss-worker/server/infra/script_sandbox.js");
const source = read_script("rss/civitai.js");
const compiled = await compile_script_module(source);
assert.equal(compiled.error, "");

const run_route = async (index, params, query = {}) => {
  const result = await execute_script(
    source,
    { ...compiled.metadata, ...compiled.metadata.routes[index] },
    null,
    { method: "GET", pathname: compiled.metadata.routes[index].example, params, query },
  );
  return JSON.parse(result.output);
};
const run_models = (params = {}, query = {}) => run_route(0, { username: "Lykon", ...params }, query);
const run_images = (params = {}, query = {}) => run_route(1, { username: "ruanyi", ...params }, query);

const original = id => "https://image.civitai.com/token/uuid-" + id + "/original=true/" + id + ".jpeg";
const creator = { username: "Lykon", image: "https://image.civitai.com/token/uuid-avatar/width=96/Lykon.jpeg" };
const img = id => ({ type: "image", url: original(id), nsfwLevel: 1 });
const video = id => ({ type: "video", url: original(id) });
const ver = (id, name, publishedAt, images, baseModel, description) => ({
  id, name, publishedAt, images, baseModel,
  description,
  downloadUrl: "https://civitai.com/api/download/models/" + id,
});
const model = (id, name, type, tags, modelVersions) => ({ id, name, type, tags, creator, userId: 53515, modelVersions });

// 版本故意乱序，验证脚本按 publishedAt 取最新版本。
const model_items = [
  model("100", "Model A", "Checkpoint", ["tag1", "tag2"], [
    ver("1001", "v1", "2024-01-01T00:00:00.000Z", [img("a1"), img("a2")], "SD 1.5", "旧版本说明"),
    ver("1002", "v2", "2024-03-01T00:00:00.000Z", [img("b1")], "SDXL", "新版本说明"),
  ]),
  model("200", "Model B", "LORA", ["x"], [
    ver("2001", "final", "2024-02-01T00:00:00.000Z", [img("c1"), img("c2"), img("c3"), video("mov")], "Flux.1 D"),
  ]),
  // 无版本的模型应被跳过。
  model("300", "Model C", "LORA", [], []),
];

const image = (id, createdAt, { type = "image", meta = {}, width, height } = {}) => ({
  id, type, createdAt, meta, width, height, username: "ruanyi",
  url: original(id), stats: { likeCount: 3, heartCount: 1 },
});
const image_items = [
  image("5001", "2024-04-01T00:00:00.000Z", { meta: { prompt: "一只猫\n第二行", Model: "SDXL" }, width: 832, height: 1216 }),
  image("5003", "2024-06-01T00:00:00.000Z", { width: 1024, height: 1024 }),
  // 视频类型应被过滤。
  image("5002", "2024-05-01T00:00:00.000Z", { type: "video" }),
];

function mock_fetch(t) {
  const backup = globalThis.fetch;
  const calls = [];
  t.after(() => { globalThis.fetch = backup; });
  globalThis.fetch = async (url, options) => {
    const href = String(url);
    calls.push(href);
    const headers = new Headers(options?.headers);
    assert.equal(headers.has("cookie"), false);
    assert.equal(headers.get("referer"), "https://civitai.com/");
    assert.match(headers.get("accept") || "", /application\/json/);
    const limit = Number(new URL(href).searchParams.get("limit")) || 100;
    if (href.includes("/api/v1/images?")) {
      return Response.json({ items: image_items.slice(0, limit), metadata: { nextCursor: null } });
    }
    assert.ok(href.includes("/api/v1/models?"));
    return Response.json({ items: model_items.slice(0, limit), metadata: { nextCursor: null } });
  };
  return calls;
}

test("Civitai 脚本注册模型与图片两条路由，平台与权限正确", async () => {
  assert.equal(compiled.metadata.kind, "rss");
  assert.deepEqual(compiled.metadata.routes.map(route => route.path), ["/civitai/user/:username", "/civitai/user/:username/images"]);
  assert.equal(compiled.metadata.platform.name, "Civitai");
  assert.deepEqual(compiled.metadata.permissions.cookies, []);
});

test("Civitai 每个模型取最新版本，按发布时间倒序并转换图片尺寸", async t => {
  const calls = mock_fetch(t);
  const feed = await run_models();
  assert.equal(feed.title, "Lykon 的 Civitai 模型");
  assert.equal(feed.link, "https://civitai.com/user/Lykon");
  assert.equal(feed.image, creator.image);
  assert.equal(feed.author.name, "Lykon");
  assert.deepEqual(feed.items.map(item => item.id), ["civitai:version:1002", "civitai:version:2001"]);

  const first = feed.items[0];
  assert.equal(first.title, "Model A - v2");
  assert.equal(first.link, "https://civitai.com/models/100?modelVersionId=1002");
  assert.equal(first.published, "2024-03-01T00:00:00.000Z");
  assert.equal(first.image, "https://image.civitai.com/token/uuid-b1/width=450/b1.jpeg");
  assert.equal(first.type, "article");
  assert.deepEqual(first.images, []);
  assert.deepEqual(first.categories, ["tag1", "tag2"]);
  assert.equal((first.content.match(/<img /g) || []).length, 1);
  assert.match(first.content, /新版本说明/);
  assert.match(first.content, /类型：Checkpoint/);
  assert.match(first.content, /基础模型：SDXL/);
  assert.match(first.content, /下载模型/);

  // 多图版本为 gallery，且过滤掉视频类型。
  const second = feed.items[1];
  assert.equal(second.type, "gallery");
  assert.equal(second.images.length, 3);
  assert.equal((second.content.match(/<img /g) || []).length, 3);

  // 默认请求：Newest 排序、默认 limit、不带 nsfw。
  assert.ok(calls[0].includes("sort=Newest"));
  assert.ok(calls[0].includes("limit=30"));
  assert.ok(!calls[0].includes("nsfw="));
});

test("Civitai 模型 ?limit 限制数量，?nsfw=false 传给上游", async t => {
  const calls = mock_fetch(t);
  const feed = await run_models({}, { limit: "1", nsfw: "false" });
  assert.equal(feed.items.length, 1);
  assert.ok(calls[0].includes("limit=1"));
  assert.ok(calls[0].includes("nsfw=false"));
});

test("Civitai 图片路由读取用户图片，按时间倒序、过滤视频并输出提示词", async t => {
  const calls = mock_fetch(t);
  const feed = await run_images();
  assert.equal(feed.title, "ruanyi 的 Civitai 图片");
  assert.equal(feed.link, "https://civitai.com/user/ruanyi/images");
  assert.equal(feed.id, "civitai:user:ruanyi:images");
  // 5002 是视频，被过滤；按 createdAt 倒序：5003(06) 在前，5001(04) 在后。
  assert.deepEqual(feed.items.map(item => item.id), ["civitai:image:5003", "civitai:image:5001"]);

  const latest = feed.items[0];
  assert.equal(latest.title, "Civitai 图片 5003");
  assert.equal(latest.link, "https://civitai.com/images/5003");
  assert.equal(latest.published, "2024-06-01T00:00:00.000Z");
  assert.equal(latest.image, "https://image.civitai.com/token/uuid-5003/width=450/5003.jpeg");
  assert.equal((latest.content.match(/<img /g) || []).length, 1);
  assert.match(latest.content, /1024×1024/);

  const prompted = feed.items[1];
  assert.equal(prompted.title, "一只猫");
  assert.equal(prompted.description, "一只猫\n第二行");
  assert.deepEqual(prompted.categories, ["SDXL"]);
  assert.match(prompted.content, /模型：SDXL/);
  assert.match(prompted.content, /832×1216/);

  assert.ok(calls[0].includes("/api/v1/images?"));
  assert.ok(calls[0].includes("sort=Newest"));
  assert.ok(calls[0].includes("limit=30"));
});

test("Civitai 图片 ?limit 与 ?nsfw 透传到上游", async t => {
  const calls = mock_fetch(t);
  const feed = await run_images({}, { limit: "1", nsfw: "false" });
  assert.equal(feed.items.length, 1);
  assert.ok(calls[0].includes("limit=1"));
  assert.ok(calls[0].includes("nsfw=false"));
});

test("Civitai 参数与上游空列表返回明确结果", async t => {
  await assert.rejects(run_models({ username: "bad name!" }), error => error.problem?.code === "INVALID_PARAMETER");
  await assert.rejects(run_models({}, { limit: "0" }), error => error.problem?.code === "INVALID_PARAMETER");
  await assert.rejects(run_models({}, { nsfw: "maybe" }), error => error.problem?.code === "INVALID_PARAMETER");
  await assert.rejects(run_images({ username: "bad name!" }), error => error.problem?.code === "INVALID_PARAMETER");

  const backup = globalThis.fetch;
  t.after(() => { globalThis.fetch = backup; });
  globalThis.fetch = async () => Response.json({ items: [], metadata: { nextCursor: null } });
  const models = await run_models();
  assert.deepEqual(models.items, []);
  assert.equal(models.title, "Lykon 的 Civitai 模型");
  const images = await run_images();
  assert.deepEqual(images.items, []);
  assert.equal(images.title, "ruanyi 的 Civitai 图片");
});


test("Civitai 模型保留超过十张预览图，兼容缺少 type 的图片并去重", async t => {
  const images = Array.from({ length: 18 }, (_, index) => img("preview-" + index));
  delete images[0].type;
  t.mock.method(globalThis, "fetch", async () => Response.json({ items: [
    model("400", "Complete gallery", "LORA", [], [
      ver("4001", "v1", "2024-07-01T00:00:00.000Z", [...images, images[0], video("skip")]),
    ]),
  ] }));
  const feed = await run_models();
  assert.equal(feed.items[0].type, "gallery");
  assert.equal(feed.items[0].images.length, 18);
  assert.equal((feed.items[0].content.match(/<img /g) || []).length, 18);
});

test("Civitai 同帖图片合并为图集，补齐分页、去重且不受列表 limit 截断", async t => {
  const first = { ...image("6001", "2024-07-01T00:00:00.000Z"), postId: 9001 };
  const second = { ...image("6002", "2024-07-01T00:00:00.000Z"), postId: 9001 };
  const third = { ...image("6003", "2024-07-01T00:00:00.000Z"), postId: 9001 };
  const calls = [];
  t.mock.method(globalThis, "fetch", async href => {
    const url = new URL(href);
    calls.push(url);
    assert.equal(url.searchParams.get("nsfw"), "false");
    if (!url.searchParams.has("postId")) {
      assert.equal(url.searchParams.get("limit"), "2");
      return Response.json({ items: [first, second] });
    }
    assert.equal(url.searchParams.get("postId"), "9001");
    assert.equal(url.searchParams.get("limit"), "200");
    const cursor = url.searchParams.get("cursor");
    if (!cursor) return Response.json({ items: [first, video("skip")], metadata: { nextCursor: "next|1" } });
    if (cursor === "next|1") return Response.json({ items: [], metadata: { nextCursor: "next|2" } });
    assert.equal(cursor, "next|2");
    return Response.json({ items: [second, third], metadata: {} });
  });
  const feed = await run_images({}, { limit: "2", nsfw: "false" });
  assert.equal(calls.length, 4);
  assert.equal(feed.items.length, 1);
  const item = feed.items[0];
  assert.equal(item.id, "civitai:post:9001");
  assert.equal(item.link, "https://civitai.com/posts/9001");
  assert.equal(item.type, "gallery");
  assert.equal(item.images.length, 3);
  assert.equal((item.content.match(/<img /g) || []).length, 3);
});

test("Civitai 不混合不同帖子的图集，保留没有 postId 的单图", async t => {
  const first = { ...image("7001", "2024-07-01T00:00:00.000Z"), postId: 9101 };
  const second = { ...image("7002", "2024-08-01T00:00:00.000Z"), postId: 9102 };
  const single = image("7003", "2024-09-01T00:00:00.000Z");
  t.mock.method(globalThis, "fetch", async href => {
    const post_id = new URL(href).searchParams.get("postId");
    return Response.json({ items: post_id === "9101" ? [first, { ...first, id: "7011", url: original("7011") }]
      : post_id === "9102" ? [second] : [first, second, single] });
  });
  const feed = await run_images();
  assert.deepEqual(feed.items.map(item => item.id), ["civitai:image:7003", "civitai:post:9102", "civitai:post:9101"]);
  assert.deepEqual(feed.items.map(item => item.images.length), [0, 0, 2]);
});

test("Civitai 图集分页失败或重复游标时返回错误，不输出不完整图集", async t => {
  const first = { ...image("8001", "2024-07-01T00:00:00.000Z"), postId: 9201 };
  let mode = "repeat";
  t.mock.method(globalThis, "fetch", async href => {
    if (!new URL(href).searchParams.has("postId")) return Response.json({ items: [first] });
    if (mode === "fail") return Response.json({ error: "unavailable" }, { status: 503 });
    if (mode === "invalid") return Response.json({});
    return Response.json({ items: [first], metadata: { nextCursor: "repeat" } });
  });
  await assert.rejects(run_images(), error => error.problem?.code === "UPSTREAM_INVALID_RESPONSE");
  mode = "invalid";
  await assert.rejects(run_images(), error => error.problem?.code === "UPSTREAM_INVALID_RESPONSE");
  mode = "fail";
  await assert.rejects(run_images());
});
