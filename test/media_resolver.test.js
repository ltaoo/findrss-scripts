import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { XMLParser } from "fast-xml-parser";
import { read_script } from "./support/script_sources.js";
import { compile_script_module, execute_script } from "findrss-worker/server/infra/script_sandbox.js";
import { FeedModel } from "findrss-worker/server/domain/feed_format.js";
import { mock_tcp_http } from "findrss-worker/test/support/tcp_socket_fixture.js";
import { ServiceScript } from "findrss-worker/server/service/durable_object/scripts.js";
import { script_output } from "findrss-worker/server/lib/script_output.js";
import worker from "../worker/index.js";

const fixtures = JSON.parse(await readFile(new URL("./fixtures/script_migration.json", import.meta.url)));
const scripts = [];
for (const name of ["wxchannels"]) {
  const source = read_script("rss/" + name + ".js");
  const compiled = await compile_script_module(source);
  assert.equal(compiled.error, "");
  scripts.push({ source, metadata: compiled.metadata, fixture: fixtures.find(value => value.file === name) });
}

async function run(script, config = script.fixture.config, route_index = 0, query = {}) {
  const result = await execute_script(script.source, { ...script.metadata, ...script.metadata.routes[route_index], config }, null, {
    method: "GET", pathname: script.metadata.routes[route_index].example, params: script.fixture.params, query,
    public_origin: "https://feeds.example",
  });
  return JSON.parse(result.output);
}

test("视频号要求 HTTPS 解析接口，缺失或含凭据、查询、片段、反斜杠时在出网前拒绝", async t => {
  t.mock.method(globalThis, "fetch", () => assert.fail("无效解析配置不得出网"));
  for (const script of scripts) {
    for (const detail_url of [undefined, "", "http://resolver.example/parse", "https:///parse",
      "https://user:secret@resolver.example/parse", "https://resolver.example/parse?token=secret",
      "https://resolver.example/parse#fragment", "https://resolver.example\\@evil.example/parse", "https://resolver.example/\nparse"]) {
      const config = { ...script.fixture.config };
      if (detail_url === undefined) delete config.detail_url;
      else config.detail_url = detail_url;
      await assert.rejects(run(script, config), /脚本配置无效/);
    }
  }
});

test("采集只构造稳定解析地址，JSON、RSS 和 Atom 保留解析地址且不泄露采集令牌", async t => {
  mock_tcp_http(t);
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "", parseTagValue: false });
  for (const script of scripts) {
    let calls = 0;
    t.mock.method(globalThis, "fetch", async url => {
      calls++;
      assert.ok(!url.startsWith("https://resolver.example"), "订阅抓取不得提前解析视频");
      return new Response(script.fixture.responses[0].body);
    });
    const feed = await run(script);
    assert.equal(calls, 1);
    const item = feed.items.find(value => value.type === "video");
    const target = new URL(item.enclosure.resolve_url);
    assert.equal(target.pathname, "/wxchannels/media/refresh");
    assert.deepEqual(Object.fromEntries(target.searchParams), {
      oid: "1497", nid: "9007199254740993123_0_146_0_0",
    });
    assert.equal(new URL(item.link).searchParams.get("nid"), target.searchParams.get("nid"));
    assert.equal(target.origin, "https://feeds.example");
    const frame = parser.parse(item.content).iframe;
    assert.equal(new URL(frame.src, "https://reader.example").searchParams.get("resolve_url"), target.href);
    const snapshot = FeedModel.fromValue(JSON.parse(JSON.stringify(feed)));
    assert.equal(snapshot.toValue().items.find(value => value.id === item.id).enclosure.resolve_url, target.href);
    for (const format of ["rss", "atom"]) {
      const xml = snapshot.render(format);
      const entries = format === "rss" ? parser.parse(xml).rss.channel.item : parser.parse(xml).feed.entry;
      const entry = (Array.isArray(entries) ? entries : [entries]).find(value => (value.guid?.["#text"] ?? value.guid ?? value.id) === item.id);
      assert.ok(entry, xml);
      assert.equal((entry["media:group"] || entry)["media:content"].resolve_url, target.href);
      const enclosure = format === "rss" ? entry.enclosure
        : (Array.isArray(entry.link) ? entry.link : [entry.link]).find(link => link.rel === "enclosure");
      assert.equal(enclosure.resolve_url, target.href);
      assert.doesNotMatch(xml, /wechat-private-fixture/);
    }
  }
});

const detail = (url, key = "18446744073709551615") => ({
  code: 0, msg: "成功", data: { errCode: 0, errMsg: "ok", data: {
    BaseResponse: { Ret: 0 }, object: { id: "14819096805414996657", objectDesc: {
      mediaType: 4, media: [{ url, urlToken: "&token=fresh", decodeKey: key, coverUrl: "https://cdn.example/new-cover.jpg" }],
    } },
  } },
});

test("视频号刷新原样请求配置的完整 detail 地址，解析三层详情响应并返回最新 URL 与字符串密钥", async t => {
  mock_tcp_http(t);
  const script = scripts[0];
  const config = { ...script.fixture.config, detail_url: "https://tout.funzm.com/api/channels/feed/detail" };
  const query = { oid: "14819096805414996657", nid: "8609277293449234222_0_146_0_0" };
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(new Headers(options.headers).get("Authorization"), "Bearer wechat-private-fixture");
    assert.equal(new Headers(options.headers).get("Cache-Control"), "no-cache");
    const target = new URL(url);
    assert.equal(target.origin + target.pathname, config.detail_url);
    assert.deepEqual(Object.fromEntries(target.searchParams), query);
    return Response.json(detail("https://finder.video.qq.com/video?version=" + ++calls,
      calls === 1 ? "18446744073709551615" : "987654321"));
  });
  const first = await run(script, config, 1, query);
  const second = await run(script, config, 1, query);
  assert.equal(calls, 2);
  assert.notEqual(first.url, second.url);
  assert.equal(first.key, "18446744073709551615");
  assert.deepEqual(second, { url: "https://finder.video.qq.com/video?version=2&token=fresh",
    key: "987654321", poster: "https://cdn.example/new-cover.jpg", type: "video/mp4" });
  assert.doesNotMatch(JSON.stringify(second), /wechat-private-fixture/);
  assert.equal(script.metadata.routes[1].response_type, "json");
  assert.equal(script.metadata.routes[1].cache, false);
});

test("视频号刷新支持 eid 和分享链接，缺参数、裸数字 eid 和非法选择器不请求上游", async t => {
  mock_tcp_http(t);
  const script = scripts[0];
  for (const query of [{ eid: "export/encrypted_id" }, { url: "https://weixin.qq.com/sph/share-id" }]) {
    t.mock.method(globalThis, "fetch", async url => {
      assert.deepEqual(Object.fromEntries(new URL(url).searchParams), query);
      return Response.json(detail("https://finder.video.qq.com/video?x=1"));
    });
    assert.equal((await run(script, undefined, 1, query)).key, "18446744073709551615");
  }
  t.mock.method(globalThis, "fetch", () => assert.fail("无效刷新参数不得请求上游"));
  for (const query of [{}, { oid: "123" }, { eid: "123" }, { oid: "1&evil=1", nid: "2" }, { url: "https://evil.example/video" }]) {
    await assert.rejects(run(script, undefined, 1, query), /必须提供|oid 或 nid 无效|加密作品 ID/);
  }
});

test("视频号刷新拒绝业务失败、错配作品、无视频、非法地址与丢失精度的密钥，不回退到旧缓存", async t => {
  mock_tcp_http(t);
  const script = scripts[0];
  const cases = [
    { code: 400, msg: "页面未连接" },
    { code: 0, data: { errCode: 1, data: detail("https://finder.video.qq.com/video?x=1").data.data } },
    { code: 0, data: { errCode: 0, data: { BaseResponse: { Ret: 1 }, object: {} } } },
    { code: 0, data: { errCode: 0, data: { BaseResponse: { Ret: 0 }, object: {} } } },
    detail("javascript:alert(1)"), detail("https://user:secret@finder.video.qq.com/video?x=1"),
    detail("https://finder.video.qq.com/video?x=1", 9007199254740994),
    detail("https://finder.video.qq.com/video?x=1", "18446744073709551616"),
    detail("https://finder.video.qq.com/video?x=1", "invalid"),
  ];
  for (const payload of cases) {
    t.mock.method(globalThis, "fetch", async () => Response.json(payload));
    await assert.rejects(run(script, undefined, 1, { eid: "encrypted_id" }));
  }
  t.mock.method(globalThis, "fetch", async () => Response.json(detail("https://finder.video.qq.com/video?x=1")));
  await assert.rejects(run(script, undefined, 1, { oid: "123", nid: "456" }), /作品 ID 不匹配/);
  t.mock.method(globalThis, "fetch", async () => new Response("Unavailable", { status: 503 }));
  await assert.rejects(run(script, undefined, 1, { eid: "encrypted_id" }));
});

test("独立 Worker 刷新接口返回 JSON 与 no-store，保留鉴权且每次请求获取新地址", async t => {
  mock_tcp_http(t);
  let calls = 0;
  const env = { ACCESS_TOKEN: "reader-fixture", SCRIPT_CONFIG: JSON.stringify(Object.fromEntries(
    scripts.map(script => ["rss/" + script.fixture.file + ".js", script.fixture.config]))) };
  t.mock.method(globalThis, "fetch", async url => {
    calls++;
    return Response.json(detail("https://finder.video.qq.com/video?version=" + calls));
  });
  for (const path of ["/wxchannels/media/refresh?eid=encrypted_id"]) {
    const request = new Request("https://feeds.example" + path, { headers: { Authorization: "Bearer reader-fixture" } });
    assert.equal((await worker.fetch(new Request(request.url), env)).status, 401);
    let previous;
    for (let index = 0; index < 2; index++) {
      const response = await worker.fetch(request.clone(), env);
      assert.equal(response.status, 200, await response.clone().text());
      assert.equal(response.headers.get("Cache-Control"), "no-store");
      assert.match(response.headers.get("Content-Type"), /^application\/json/);
      const media = await response.json();
      assert.equal(typeof media.key, "string");
      assert.ok(media.url && media.url !== previous);
      previous = media.url;
    }
  }
  assert.equal(calls, 2);
});

test("宿主运行时的 JSON 刷新路由不进入共享缓存，不把 url 字段误当作图片代理", async t => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => Response.json({ url: "https://cdn.example/video?version=" + ++calls, key: "123", type: "video/mp4" }));
  const source = `export const route = { path: "/refresh-test", name: "refresh", public: true,
    response_type: "json", cache: false, async handler(ctx) {
      const response = await ctx.fetchText("https://resolver.example/video");
      if (response.error) return response;
      return Result.Ok(JSON.parse(response.data));
    } };`;
  const compiled = await compile_script_module(source);
  assert.equal(compiled.error, "");
  const rows = [{ route: "refresh-test", path: "/refresh-test", script: source,
    metadata_json: JSON.stringify(compiled.metadata), enabled: 1, updated_at: 1 }];
  const service = new ServiceScript({ repo: {
    scripts: { list_enabled: () => rows, list: () => rows }, rss_cookies: { get: () => [] },
  }, ports: { route_cache: { run: () => assert.fail("刷新路由不能读写共享缓存") } }, app: {} });
  service.rss_address_is_public = () => true;
  service.record_log = () => {};
  for (let index = 1; index <= 2; index++) {
    const result = await service.serve_rss_route("raw", "/refresh-test", new Request("https://feeds.example/_public/script/refresh-test"));
    assert.equal(result.headers["Cache-Control"], "no-store");
    assert.equal(result.raw.url, "https://cdn.example/video?version=" + index);
    const output = script_output(result.route, result.raw);
    assert.equal(output.content_type, "application/json; charset=utf-8");
    assert.equal(JSON.parse(output.body).key, "123");
  }
  for (const fields of ['response_type: "html"', 'cache: "false"']) {
    const invalid = await compile_script_module(`export const route = {path: "/invalid", name: "invalid", ${fields}, handler() {return {}}};`);
    assert.notEqual(invalid.error, "");
  }
});

test("视频号支持 camelCase nonce、加密 eid 和无直链视频，不把数字 ID 当作 eid", async t => {
  mock_tcp_http(t);
  const script = scripts[0];
  for (const selector of [
    { objectNonceId: "9007199254740993123_0_146_0_0" },
    { encrypted_objectid: "export/encrypted+id=&" },
    { id: "encrypted_id" },
  ]) {
    const data = JSON.parse(script.fixture.responses[0].body);
    const item = data.object[0];
    delete item.object_nonce_id;
    Object.assign(item, selector);
    item.object_desc.media[0].url = "";
    t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(data)));
    const video = (await run(script)).items.find(value => value.type === "video");
    const target = new URL(video.enclosure.resolve_url);
    assert.equal(target.searchParams.get(selector.objectNonceId ? "nid" : "eid"),
      selector.objectNonceId || selector.encrypted_objectid || selector.id);
    assert.ok(video.content.includes("resolve_url="));
  }
  for (const nonce of [undefined, 9007199254740994]) {
    const data = JSON.parse(script.fixture.responses[0].body);
    data.object[0].object_nonce_id = nonce;
    t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(data)));
    await assert.rejects(run(script), /缺少 object_nonce_id 或 eid|安全整数/);
  }
});
