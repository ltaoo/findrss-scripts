import assert from "node:assert/strict";
import test from "node:test";
import { read_script } from "./support/script_sources.js";
import { compile_script_module, execute_script } from "findrss-worker/server/infra/script_sandbox.js";
import { ScriptCookieAccess } from "findrss-worker/server/infra/script_cookie_access.js";
import { FeedModel } from "findrss-worker/server/domain/feed_format.js";

const source = read_script("rss/jabletv.js");
const compiled = await compile_script_module(source);
assert.equal(compiled.error, "");
const model_id = "e82b22cd3275fd0e569147d82fa1999d";
const model_url = "https://jable.tv/models/" + model_id + "/";
// HAR 仅提供请求与资源 URL，以下 HTML 为结构夹具，不是真实响应正文。
const page = cards => '<html><title>彩月七緒 出演的AV在線觀看 - Jable.TV | 免費高清AV在線觀看</title>' +
  '<div id="list_videos_common_videos_list"><div class="row">' + cards + '</div></div></html>';
const card = ({ title = "作品 &amp; 测试", href = "/videos/test-001/", image = true } = {}) =>
  '<div class="video-img-box mb-e-20"><div class="img-box"><a href="' + href + '">' +
  (image ? '<img src="/assets/images/placeholder-md.jpg" data-src="//assets-cdn.jable.tv/contents/videos_screenshots/63000/63671/320x180/1.jpg">' : '') +
  '</a><span class="label">HD</span><span class="label">01:23:45</span></div>' +
  '<div class="detail"><h6 class="title"><a href="' + href + '">' + title + '</a></h6>' +
  '<p class="sub-title">1天前</p></div></div>';
const run = async ({ id = model_id, use_cookies = false, access = null, user_agent, browser_enabled = false, navigate = null } = {}) => {
  const result = await execute_script(source, { ...compiled.metadata, config: { use_cookies, ...(user_agent ? { user_agent } : {}) } }, null, {
    method: "GET", pathname: "/jabletv/models/" + id, params: { id }, query: {},
    env: { BROWSER_ENABLED: browser_enabled },
  }, [], "", access, undefined, navigate);
  return JSON.parse(result.output);
};
const mock = (t, fetch) => {
  const previous = globalThis.fetch;
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = fetch;
};
const invalid_response = error => error.problem?.code === "UPSTREAM_INVALID_RESPONSE";

test("jabletv：沙箱编译、演员列表、稳定 ID、去重及 RSS/Atom 输出", async t => {
  assert.equal(compiled.metadata.kind, "rss");
  assert.equal(compiled.metadata.platform.name, "Jable.TV");
  assert.equal(compiled.metadata.routes[0].path, "/jabletv/models/:id");
  let calls = 0;
  mock(t, async (url, options) => {
    calls++;
    assert.equal(url, model_url);
    assert.equal(new Headers(options.headers).get("referer"), "https://jable.tv/");
    assert.equal(new Headers(options.headers).has("cookie"), false);
    return new Response(page(card() + card({ href: "https://jable.tv/videos/test-001/?from=model" })) + card({ href: "/videos/recommended/" }));
  });
  const feed = await run();
  assert.equal(calls, 1);
  assert.equal(feed.id, "jabletv:model:" + model_id);
  assert.equal(feed.title, "彩月七緒 - Jable.TV 作品");
  assert.equal(feed.link, model_url);
  assert.equal(feed.author.name, "彩月七緒");
  assert.equal(feed.items.length, 1);
  const item = feed.items[0];
  assert.equal(item.id, "jabletv:video:test-001");
  assert.equal(item.title, "作品 & 测试");
  assert.equal(item.link, "https://jable.tv/videos/test-001/");
  assert.equal(item.image, "https://assets-cdn.jable.tv/contents/videos_screenshots/63000/63671/320x180/1.jpg");
  assert.match(item.content, /作品 &amp; 测试/);
  assert.match(item.content, /时长：01:23:45/);
  assert.equal(item.published, undefined);
  for (const format of ["rss", "atom"]) {
    const xml = FeedModel.fromValue(feed).render(format);
    assert.match(xml, /jabletv:video:test-001/);
    assert.doesNotMatch(xml, /undefined|NaN/);
  }
});

test("jabletv：缺封面仍保留作品，允许空列表及明确的无结果提示", async t => {
  mock(t, async () => new Response(page(card({ image: false }))));
  const feed = await run();
  assert.equal(feed.items.length, 1);
  assert.equal(feed.items[0].image, undefined);
  assert.doesNotMatch(feed.items[0].content, /<img/);
  for (const cards of ["", '<p class="text-center">沒有影片</p>']) {
    mock(t, async () => new Response(page(cards)));
    assert.deepEqual((await run()).items, []);
  }
});

test("jabletv：非法演员 ID 在请求前拒绝", async t => {
  mock(t, async () => assert.fail("非法参数不应请求站点"));
  for (const id of ["", "../other", "x?y", "a/b", "x#y", "x".repeat(129)]) {
    await assert.rejects(run({ id }), error => error.problem?.code === "INVALID_PARAMETER");
  }
});

test("jabletv：HTTP 错误、验证页和结构变化不会伪装成空订阅", async t => {
  for (const [status, code] of [[403, "UPSTREAM_ACCESS_DENIED"], [429, "UPSTREAM_RATE_LIMITED"], [404, "UPSTREAM_FETCH_FAILED"]]) {
    mock(t, async () => new Response("Unavailable", { status }));
    await assert.rejects(run(), error => error.problem?.code === code);
  }
  for (const html of ['<title>Just a moment...</title>', '<title>Age Verification</title>', '<form id="challenge-form"></form>', '<span id="challenge-error-text">验证</span>']) {
    mock(t, async () => new Response(html));
    await assert.rejects(run(), error => error.problem?.code === "UPSTREAM_AUTH_REQUIRED");
  }
  for (const html of ['<title>Sign in</title>', page(card()).replace('id="list_videos_common_videos_list"', 'id="changed-list"'),
    page('<div class="changed-card">作品</div>'), page(card({ title: "" })), page(card({ href: "" }))]) {
    mock(t, async () => new Response(html));
    await assert.rejects(run(), invalid_response);
  }
});

test("jabletv：Cookie 仅通过宿主授权发送，撤销后停止请求", async t => {
  let granted = true;
  const access = new ScriptCookieAccess({
    permissions: compiled.metadata.permissions,
    assert_grant() { if (!granted) throw new Error("授权已撤销"); },
    cookies: () => [{ name: "cf_clearance", value: "fixture-clearance", domain: "jable.tv", path: "/", secure: true }],
  });
  mock(t, async (url, options) => {
    assert.equal(new Headers(options.headers).get("cookie"), "cf_clearance=fixture-clearance");
    return new Response(page(card()));
  });
  assert.equal((await run({ use_cookies: true, access })).items.length, 1);
  granted = false;
  mock(t, async () => assert.fail("撤销授权后不应请求站点"));
  await assert.rejects(run({ use_cookies: true, access }), /授权已撤销/);
});

test("jabletv：拒绝外部详情和危险封面，标题正确转义", async t => {
  for (const html of [page(card({ href: "https://evil.example/videos/test-001/" })),
    page(card()).replace('//assets-cdn.jable.tv/contents/videos_screenshots/63000/63671/320x180/1.jpg', 'javascript:alert(1)')]) {
    mock(t, async () => new Response(html));
    await assert.rejects(run(), invalid_response);
  }
  mock(t, async () => new Response(page(card({ title: "&lt;script&gt;alert(1)&lt;/script&gt;" }))));
  assert.doesNotMatch((await run()).items[0].content, /<script>/);
});

test("jabletv：HTTP 拒绝或验证页通过宿主导航恢复，正常页面不触发导航", async t => {
  for (const [status, html] of [[401, "Unavailable"], [403, "Unavailable"],
    [200, '<title>Just a moment...</title>'], [200, '<form id="challenge-form"></form>'],
    [200, '<span id="challenge-error-text">验证</span>']]) {
    let requests = 0, navigations = 0;
    mock(t, async () => { requests++; return new Response(html, { status }); });
    const feed = await run({ browser_enabled: true, navigate: async (url, options, evaluate) => {
      navigations++;
      assert.equal(url, model_url);
      assert.deepEqual(options, { selector: "#list_videos_common_videos_list", wait_ms: 0 });
      assert.equal(evaluate, undefined);
      return { html: page(card()) };
    } });
    assert.equal(requests, 1);
    assert.equal(navigations, 1);
    assert.equal(feed.title, "彩月七緒 - Jable.TV 作品");
    assert.equal(feed.items[0].id, "jabletv:video:test-001");
  }
  mock(t, async () => new Response(page(card())));
  assert.equal((await run({ browser_enabled: true, navigate: () => assert.fail("正常页面无需导航") })).items.length, 1);
});

test("jabletv：关闭开关或无关 HTTP 错误不导航，导航失败和无效内容不返回空订阅", async t => {
  for (const [status, code] of [[403, "UPSTREAM_ACCESS_DENIED"], [200, "UPSTREAM_AUTH_REQUIRED"]]) {
    mock(t, async () => new Response('<title>Just a moment...</title>', { status }));
    await assert.rejects(run({ navigate: () => assert.fail("导航已关闭") }), error => error.problem?.code === code);
  }
  for (const [status, code] of [[429, "UPSTREAM_RATE_LIMITED"], [404, "UPSTREAM_FETCH_FAILED"]]) {
    mock(t, async () => new Response("Unavailable", { status }));
    await assert.rejects(run({ browser_enabled: true, navigate: () => assert.fail("无关错误不应导航") }), error => error.problem?.code === code);
  }
  mock(t, async () => new Response("Unavailable", { status: 403 }));
  await assert.rejects(run({ browser_enabled: true, navigate: async () => {
    throw Object.assign(new Error("导航超时"), { code: "UPSTREAM_TIMEOUT" });
  } }), error => error.problem?.code === "UPSTREAM_TIMEOUT");
  for (const html of [undefined, "", " ", 123, '<html>结构已变化</html>']) {
    await assert.rejects(run({ browser_enabled: true, navigate: async () => ({ html }) }), invalid_response);
  }
  await assert.rejects(run({ browser_enabled: true, navigate: async () => ({ html: '<title>Just a moment...</title>' }) }),
    error => error.problem?.code === "UPSTREAM_AUTH_REQUIRED");
});

test("jabletv：手动验证 Cookie 携带对应 User-Agent", async t => {
  const access = new ScriptCookieAccess({
    permissions: compiled.metadata.permissions, assert_grant() {},
    cookies: () => [{ name: "cf_clearance", value: "fixture-clearance", domain: "jable.tv", path: "/", secure: true }],
  });
  mock(t, async (url, options) => {
    const headers = new Headers(options.headers);
    assert.equal(headers.get("user-agent"), "VerifiedBrowser/1.0");
    assert.equal(headers.get("cookie"), "cf_clearance=fixture-clearance");
    return new Response(page(card()));
  });
  assert.equal((await run({ use_cookies: true, user_agent: "VerifiedBrowser/1.0", access })).items.length, 1);
});
