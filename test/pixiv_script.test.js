import "./support/worker_runtime.js";
import { read_script } from "./support/script_sources.js";
import assert from "node:assert/strict";
import test from "node:test";

const { compile_script_module, execute_script } = await import("findrss-worker/server/infra/script_sandbox.js");
const source = read_script("rss/pixiv.js");
const compiled = await compile_script_module(source);
assert.equal(compiled.error, "");

const run = async (params = {}, query = {}) => {
  const result = await execute_script(source, compiled.metadata, null, {
    method: "GET",
    pathname: "/pixiv/users/882569",
    params: { uid: "882569", ...params },
    query,
  });
  return JSON.parse(result.output);
};

const square = (id, page = 0) =>
  "https://i.pximg.net/c/250x250_80_a2/img-master/img/2026/11/06/00/00/36/" + id + "_p" + page + "_square1200.jpg";
const master = id =>
  "https://i.pximg.net/img-master/img/2026/11/06/00/00/36/" + id + "_p0_master1200.jpg";

const user = {
  userId: "882569",
  name: "赤倉",
  image: "https://i.pximg.net/user-profile/img/avatar_50.png",
  imageBig: "https://i.pximg.net/user-profile/img/avatar_170.png",
  comment: "主页简介",
};
// Object.keys 会按数值升序返回，脚本必须自行倒序取最新。
const profile_all = {
  error: false,
  message: "",
  body: { illusts: { "100": null, "300": null, "200": null }, manga: {}, novels: {} },
};
const works = {
  "300": {
    id: "300", title: "新作", illustType: 0, pageCount: 2,
    url: square("300"), description: "第一行\n第二行", tags: ["原创", "风景"],
    userId: "882569", userName: "赤倉", createDate: "2026-03-03T00:00:00+09:00", isMasked: false,
  },
  "200": {
    id: "200", title: "", illustType: 0, pageCount: 1,
    url: square("200"), description: "", tags: [],
    userId: "882569", userName: "赤倉", createDate: "2026-02-02T00:00:00+09:00", isMasked: false,
  },
  "100": {
    id: "100", title: "旧作", illustType: 0, pageCount: 1,
    url: square("100"), description: "", tags: [],
    userId: "882569", userName: "赤倉", createDate: "2026-01-01T00:00:00+09:00", isMasked: false,
  },
};

function mock_fetch(t, { pages = true } = {}) {
  const original = globalThis.fetch;
  const calls = [];
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async (url, options) => {
    const href = String(url);
    calls.push(href);
    const headers = new Headers(options?.headers);
    assert.equal(headers.get("referer"), "https://www.pixiv.net/");
    assert.equal(headers.has("cookie"), false);
    if (href.includes("/ajax/user/882569?full=1")) {
      return Response.json({ error: false, message: "", body: user });
    }
    if (href.includes("/profile/all")) {
      return Response.json(profile_all);
    }
    if (href.includes("/profile/illusts")) {
      const ids = [...href.matchAll(/ids%5B%5D=(\d+)/g)].map(match => match[1]);
      return Response.json({
        error: false,
        message: "",
        body: { works: Object.fromEntries(ids.filter(id => works[id]).map(id => [id, works[id]])) },
      });
    }
    const pages_match = href.match(/\/ajax\/illust\/(\d+)\/pages/);
    if (pages_match && pages) {
      return Response.json({
        error: false,
        message: "",
        body: [
          { urls: { regular: "https://i.pximg.net/img-master/" + pages_match[1] + "_p0_master1200.jpg" } },
          { urls: { regular: "https://i.pximg.net/img-master/" + pages_match[1] + "_p1_master1200.jpg" } },
        ],
      });
    }
    throw new Error("unexpected fetch " + href);
  };
  return calls;
}

test("Pixiv 插画路由读取公开用户资料与批量作品，按时间倒序输出", async t => {
  assert.equal(compiled.metadata.kind, "rss");
  assert.deepEqual(compiled.metadata.routes.map(route => route.path), ["/pixiv/users/:uid"]);
  assert.equal(compiled.metadata.platform.name, "Pixiv");
  assert.deepEqual(compiled.metadata.permissions.cookies, []);
  const calls = mock_fetch(t);
  const feed = await run();
  assert.equal(feed.title, "赤倉 的 Pixiv 插画");
  assert.equal(feed.link, "https://www.pixiv.net/users/882569/illustrations");
  assert.equal(feed.description, "主页简介");
  assert.equal(feed.language, "ja");
  assert.equal(feed.image, user.imageBig);
  assert.deepEqual(feed.items.map(item => item.id), ["pixiv:illust:300", "pixiv:illust:200", "pixiv:illust:100"]);
  const first = feed.items[0];
  assert.equal(first.title, "新作");
  assert.equal(first.link, "https://www.pixiv.net/artworks/300");
  assert.equal(first.published, "2026-03-02T15:00:00.000Z");
  assert.equal(first.image, "https://i.pximg.net/img-master/300_p0_master1200.jpg");
  assert.deepEqual(first.categories, ["原创", "风景"]);
  assert.equal(first.author.name, "赤倉");
  assert.equal(first.author.uri, "https://www.pixiv.net/users/882569");
  // 默认补全多页作品，单页作品仍使用转换后的完整封面。
  assert.equal((first.content.match(/<img /g) || []).length, 2);
  assert.match(first.content, /第一行<br>第二行/);
  assert.match(first.content, /#原创/);
  assert.equal(first.type, "gallery");
  assert.equal(first.images.length, 2);
  assert.equal(feed.items[1].image, master("200"));
  assert.deepEqual(feed.items[1].images, []);
  // 无标题作品使用 ID 兜底。
  assert.equal(feed.items[1].title, "Pixiv 插画 200");
  // 只请求公开接口，latest 在前，且一次批量即可。
  assert.ok(calls.some(url => url.includes("/profile/illusts?")));
  assert.equal(calls.filter(url => url.includes("/pages")).length, 1);
});

test("Pixiv ?full=true 为多图作品补全图集，?limit 限制数量", async t => {
  mock_fetch(t);
  const feed = await run({}, { full: "true", limit: "2" });
  assert.equal(feed.items.length, 2);
  const first = feed.items[0];
  assert.equal(first.type, "gallery");
  assert.equal(first.images.length, 2);
  assert.equal((first.content.match(/<img /g) || []).length, 2);
});

test("Pixiv 参数与上游错误返回明确 Result", async t => {
  await assert.rejects(run({ uid: "abc" }), error => error.problem?.code === "INVALID_PARAMETER");
  await assert.rejects(run({}, { limit: "0" }), error => error.problem?.code === "INVALID_PARAMETER");
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async () => Response.json({
    error: true,
    message: "该用户已经离开了 pixiv，或者这个 ID 不存在。",
    body: [],
  });
  await assert.rejects(run({ uid: "999999999999" }), error =>
    error.problem?.code === "UPSTREAM_INVALID_RESPONSE" && /不存在/.test(error.message));
});


test("Pixiv full=false 或 0 保留封面模式，不请求图集", async t => {
  const calls = mock_fetch(t, { pages: false });
  for (const full of ["false", "0"]) {
    const feed = await run({}, { full });
    assert.equal(feed.items[0].type, "article");
    assert.equal(feed.items[0].image, master("300"));
    assert.deepEqual(feed.items[0].images, []);
    assert.equal((feed.items[0].content.match(/<img /g) || []).length, 1);
  }
  assert.ok(!calls.some(url => url.includes("/pages")));
});

test("Pixiv 默认图集请求失败时返回错误，不静默退回封面", async t => {
  mock_fetch(t);
  const fetch = globalThis.fetch;
  t.mock.method(globalThis, "fetch", async (url, options) => String(url).includes("/pages")
    ? Response.json({ error: true, message: "图集暂时不可用", body: [] }) : fetch(url, options));
  await assert.rejects(run(), error => error.problem?.code === "UPSTREAM_INVALID_RESPONSE" && /图集/.test(error.message));
});

test("Pixiv 图集缺页、重复或包含无效地址时拒绝输出不完整结果", async t => {
  mock_fetch(t);
  const fetch = globalThis.fetch;
  let body = [];
  t.mock.method(globalThis, "fetch", async (url, options) => String(url).includes("/pages")
    ? Response.json({ error: false, body }) : fetch(url, options));
  const first = { urls: { regular: "https://i.pximg.net/300_p0.jpg" } };
  for (const pages of [[], [first], [first, first], [first, { urls: { regular: "javascript:invalid" } }]]) {
    body = pages;
    await assert.rejects(run(), error => error.problem?.code === "UPSTREAM_INVALID_RESPONSE");
  }
});
