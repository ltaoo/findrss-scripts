import assert from "node:assert/strict";
import test from "node:test";
import { read_script } from "./support/script_sources.js";
import { compile_script_module, execute_script } from "findrss-worker/server/infra/script_sandbox.js";
import { FeedModel } from "findrss-worker/server/domain/feed_format.js";
import { discovery_feed_defaults } from "findrss-worker/server/infra/feed_fetch.js";
import { image_proxy_descriptor } from "findrss-worker/server/lib/image_proxy.js";

// 以下 HTML/JSON 均为结构夹具，不是真实响应正文。
const ph_html = cards => '<html><head><title>Abella Danger - Porn Videos | Pornhub</title></head><body>' +
  '<h1>Abella Danger</h1><div id="mostRecentVideosSection"><ul>' + cards + '</ul></div></body></html>';
const ph_card = ({ id = "ph001", title = "Test &amp; Video", image = "/images/ph.jpg", duration = "12:34" } = {}) =>
  '<li class="pcVideoListItem" data-video-vkey="' + id + '"><div class="phimage">' +
  '<a href="/view_video.php?viewkey=' + id + '">' +
  (image ? '<img data-image="' + image + '" src="data:image/gif;base64,R0lGOD">' : '') +
  '</a><span class="duration">' + duration + '</span></div>' +
  '<div class="title"><a href="/view_video.php?viewkey=' + id + '" title="' + title + '">' + title + '</a></div></li>';

const xv_profile = '<html><head><title>Abella Danger - XVideos</title></head><body>' +
  '<div class="with-aka"><h1><span class="text-danger">Abella Danger</span><span>aka Abella</span></h1></div></body></html>';
const xv_json = videos => JSON.stringify({ result: true, nb_videos: 40, current_page: 0, nb_per_page: 36, videos });
const xv_video = ({ id = "abc12345", title = "Test & Video", slug = "test_video",
  image = "https://img.example/xv.jpg", duration = "11 min",
  u = "/video." + id + "/" + slug } = {}) =>
  ({ eid: id, u, t: title, d: duration, i: image });

const yp_html = cards => '<html><head><title>Abella Danger Porn Videos | YouPorn</title></head><body>' +
  '<h1>Abella Danger</h1><div class="full-row-thumbs">' + cards + '</div></body></html>';
const yp_card = ({ id = "12345", title = "Test &amp; Video", image = "/yp.jpg" } = {}) =>
  '<article class="video-box" data-video-id="' + id + '">' +
  '<a href="/watch/' + id + '/">' + (image ? '<img data-poster="' + image + '">' : '') + '</a>' +
  '<a class="video-title-text" href="/watch/' + id + '/">' + title + '</a>' +
  '<span class="video-duration">10:00</span></article>';

const rt_html = cards => '<html><head><title>Abella Danger | RedTube</title></head><body>' +
  '<h1>Abella Danger</h1><div id="profile_videos"><ul>' + cards + '</ul></div></body></html>';
const rt_card = ({ id = "98765", title = "Test &amp; Video", image = "/rt.jpg" } = {}) =>
  '<li class="videoblock_list" data-video-id="' + id + '">' +
  '<a href="/' + id + '">' + (image ? '<img data-src="' + image + '">' : '') + '</a>' +
  '<a href="/' + id + '"><span class="video-title-text">' + title + '</span></a>' +
  '<span class="video-properties">10:00</span></li>';

const t8_html = cards => '<html><head><title>Abella Danger Porn Videos | Tube8</title></head><body>' +
  '<h1>Abella Danger</h1><div class="full-row-thumbs">' + cards + '</div></body></html>';
const t8_card = ({ id = "7654321", title = "Test &amp; Video", image = "/t8.jpg" } = {}) =>
  '<article class="video-box" data-video-id="' + id + '">' +
  '<a href="/porn-video/' + id + '/">' + (image ? '<img data-poster="' + image + '">' : '') + '</a>' +
  '<a class="video-title-text" href="/porn-video/' + id + '/">' + title + '</a>' +
  '<span class="video-duration">09:00</span></article>';

const ep_html = cards => '<html><head><title>Abella Danger Porn Videos | Eporner</title>' +
  '<link rel="canonical" href="https://www.eporner.com/pornstar/abella-danger-Ew4IX/"></head><body>' +
  '<h1>Abella Danger</h1><div id="vidresults">' + cards + '</div></body></html>';
const ep_card = ({ id = "abc123", title = "Test &amp; Video", image = "/ep.jpg" } = {}) =>
  '<div class="mb" data-id="' + id + '"><div class="mbimg"><a href="/video-' + id + '/test/">' +
  (image ? '<img src="' + image + '">' : '') +
  '</a></div><div class="mbtit"><a href="/video-' + id + '/test/">' + title + '</a></div>' +
  '<div class="mbtim">08:00</div></div>';

const specs = [
  {
    file: "rss/pornhub.js", platform: "Pornhub", route: "/pornhub/pornstar/:name",
    origin: "https://www.pornhub.com", slug: "abella-danger", actor: "Abella Danger",
    url: (slug, page) => "https://www.pornhub.com/pornstar/" + slug + "/videos" + (page === "1" ? "" : "?page=" + page),
    html: ph_html, card: ph_card,
    feed_id: "pornhub:pornstar:abella-danger",
    feed_link: "https://www.pornhub.com/pornstar/abella-danger/videos",
    expected: { item_id: "pornhub:video:ph001", item_link: "https://www.pornhub.com/view_video.php?viewkey=ph001",
      image: "https://www.pornhub.com/images/ph.jpg" },
  },
  {
    file: "rss/xvideos.js", platform: "XVideos", route: "/xvideos/pornstar/:name",
    origin: "https://www.xvideos.com", slug: "abella-danger", actor: "Abella Danger",
    url: slug => "https://www.xvideos.com/pornstars/" + slug,
    list_url: (slug, page) => "https://www.xvideos.com/pornstars/" + slug + "/videos/new/" + (Number(page) - 1),
    feed_id: "xvideos:pornstar:abella-danger",
    feed_link: "https://www.xvideos.com/pornstars/abella-danger",
    expected: { item_id: "xvideos:video:abc12345", item_link: "https://www.xvideos.com/video.abc12345/test_video",
      image: "https://img.example/xv.jpg" },
  },
  {
    file: "rss/youporn.js", platform: "YouPorn", route: "/youporn/pornstar/:name",
    origin: "https://www.youporn.com", slug: "abella-danger", actor: "Abella Danger",
    url: (slug, page) => "https://www.youporn.com/pornstar/" + slug + "/?page=" + page,
    html: yp_html, card: yp_card,
    feed_id: "youporn:pornstar:abella-danger",
    feed_link: "https://www.youporn.com/pornstar/abella-danger/?page=1",
    expected: { item_id: "youporn:video:12345", item_link: "https://www.youporn.com/watch/12345/",
      image: "https://www.youporn.com/yp.jpg" },
  },
  {
    file: "rss/redtube.js", platform: "RedTube", route: "/redtube/pornstar/:name",
    origin: "https://www.redtube.com", slug: "abella-danger", actor: "Abella Danger",
    url: (slug, page) => "https://www.redtube.com/pornstar/" + slug + "?page=" + page,
    html: rt_html, card: rt_card,
    feed_id: "redtube:pornstar:abella-danger",
    feed_link: "https://www.redtube.com/pornstar/abella-danger?page=1",
    expected: { item_id: "redtube:video:98765", item_link: "https://www.redtube.com/98765",
      image: "https://www.redtube.com/rt.jpg" },
  },
  {
    file: "rss/tube8.js", platform: "Tube8", route: "/tube8/pornstar/:name",
    origin: "https://www.tube8.com", slug: "abella-danger", actor: "Abella Danger",
    url: (slug, page) => "https://www.tube8.com/pornstar/" + slug + "/?page=" + page,
    html: t8_html, card: t8_card,
    feed_id: "tube8:pornstar:abella-danger",
    feed_link: "https://www.tube8.com/pornstar/abella-danger/?page=1",
    expected: { item_id: "tube8:video:7654321", item_link: "https://www.tube8.com/porn-video/7654321/",
      image: "https://www.tube8.com/t8.jpg" },
  },
  {
    file: "rss/eporner.js", platform: "Eporner", route: "/eporner/pornstar/:name",
    origin: "https://www.eporner.com", slug: "abella-danger", actor: "Abella Danger",
    url: (slug, page) => "https://www.eporner.com/pornstar/" + slug + "/" + (page === "1" ? "" : page + "/"),
    html: ep_html, card: ep_card,
    feed_id: "eporner:pornstar:abella-danger",
    feed_link: "https://www.eporner.com/pornstar/abella-danger-Ew4IX/",
    expected: { item_id: "eporner:video:abc123", item_link: "https://www.eporner.com/video-abc123/test/",
      image: "https://www.eporner.com/ep.jpg" },
  },
];

for (const spec of specs) {
  spec.source = read_script(spec.file);
  const compiled = await compile_script_module(spec.source);
  assert.equal(compiled.error, "");
  spec.metadata = compiled.metadata;
}

const run = async (spec, { name = spec.slug, page = "1", public_origin = "https://feeds.example" } = {}) => {
  const result = await execute_script(spec.source, { ...spec.metadata, config: {} }, null, {
    method: "GET", pathname: spec.route.replace(":name", name), params: { name }, query: { page },
    env: {}, public_origin,
  }, [], "");
  return JSON.parse(result.output);
};
const mock = (t, fetch) => {
  const previous = globalThis.fetch;
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = fetch;
};
const invalid_response = error => error.problem?.code === "UPSTREAM_INVALID_RESPONSE";
const is_xvideos = spec => spec.platform === "XVideos";
const serve = (t, spec, { html = "", videos = [xv_video()], profile = xv_profile, page = "1" } = {}) => {
  if (is_xvideos(spec)) {
    let calls = 0;
    mock(t, async url => {
      calls++;
      if (calls === 1) return new Response(profile);
      assert.equal(String(url), spec.list_url(spec.slug, page));
      return new Response(typeof videos === "string" ? videos : xv_json(videos));
    });
    return;
  }
  mock(t, async url => {
    assert.equal(String(url), spec.url(spec.slug, page));
    return new Response(html);
  });
};

for (const spec of specs) {
  test(`${spec.platform}：演员作品列表、分页、稳定 ID、去重及 RSS/Atom 输出`, async t => {
    assert.equal(spec.metadata.kind, "rss");
    assert.equal(spec.metadata.platform.name, spec.platform);
    assert.equal(spec.metadata.routes[0].path, spec.route);
    assert.equal(spec.metadata.routes[0].example_name, "Abella Danger");

    const calls = [];
    mock(t, async (url, options) => {
      calls.push({ url: String(url), options });
      if (is_xvideos(spec)) {
        if (calls.length === 1) {
          assert.equal(String(url), spec.url(spec.slug));
          assert.equal((options?.method || "GET").toUpperCase(), "GET");
          return new Response(xv_profile);
        }
        assert.equal(String(url), spec.list_url(spec.slug, "1"));
        assert.equal((options?.method || "GET").toUpperCase(), "POST");
        const headers = new Headers(options.headers);
        assert.equal(headers.get("accept"), "application/json");
        assert.equal(headers.get("x-requested-with"), "XMLHttpRequest");
        assert.equal(headers.get("referer"), spec.url(spec.slug));
        return new Response(xv_json([xv_video(), xv_video({ title: "Duplicate" })]));
      }
      assert.equal(String(url), spec.url(spec.slug, "1"));
      const headers = new Headers(options.headers);
      assert.equal(headers.get("referer"), spec.origin + "/");
      return new Response(spec.html(spec.card() + spec.card({ title: "Duplicate title" })));
    });
    const feed = await run(spec);
    assert.equal(calls.length, is_xvideos(spec) ? 2 : 1);
    assert.equal(feed.id, spec.feed_id);
    assert.equal(feed.title, spec.actor + " - " + spec.platform + " 作品");
    assert.equal(feed.link, spec.feed_link);
    assert.equal(feed.author.name, spec.actor);
    assert.equal(feed.author.uri, spec.feed_link);
    assert.equal(feed.language, "en");
    assert.equal(feed.items.length, 1);
    const item = feed.items[0];
    assert.equal(item.id, spec.expected.item_id);
    assert.equal(item.title, "Test & Video");
    assert.equal(item.link, spec.expected.item_link);
    assert.equal(item.image, spec.metadata.routes[1]?.allowed_hosts
      ? "https://feeds.example/img/" + spec.file.split("/")[1].replace(".js", "") + "?url=" + encodeURIComponent(spec.expected.image)
      : spec.expected.image);
    assert.equal(item.author, spec.actor);
    assert.match(item.content, /Test &amp; Video/);
    assert.match(item.content, /时长：\S+/);
    assert.equal(item.published, undefined);
    for (const format of ["rss", "atom"]) {
      const xml = FeedModel.fromValue(feed).render(format);
      assert.ok(xml.includes(spec.expected.item_id));
      assert.doesNotMatch(xml, /undefined|NaN/);
    }

    calls.length = 0;
    mock(t, async (url, options) => {
      calls.push({ url: String(url), options });
      if (is_xvideos(spec)) {
        if (calls.length === 1) return new Response(xv_profile);
        assert.equal(String(url), spec.list_url(spec.slug, "2"));
        return new Response(xv_json([]));
      }
      assert.equal(String(url), spec.url(spec.slug, "2"));
      return new Response(spec.html(""));
    });
    const second = await run(spec, { page: "2" });
    assert.deepEqual(second.items, []);
    assert.equal(calls.length, is_xvideos(spec) ? 2 : 1);
  });
}

test("有防盗链的来源：头像、封面和正文经代理输出，保留 CDN 签名并校验域名", async t => {
  for (const spec of specs.filter(spec => spec.metadata.routes[1]?.allowed_hosts)) {
    const route = spec.metadata.routes[1];
    const avatar = "https://ei.phncdn.com/avatar.jpg";
    const cover = "https://" + route.allowed_hosts.at(-1) + "/cover.jpg?hash=a%2Bb%3D&validto=1796203168";
    const proxy_url = url => "https://feeds.example" + route.path + "?url=" + encodeURIComponent(url);
    const avatar_markup = spec.platform === "Pornhub"
      ? '<img id="getAvatar" src="' + avatar + '">'
      : '<div class="avatar-wrapper"><img src="data:image/gif;base64,placeholder" data-src="' + avatar + '"></div>';
    const html = spec.html(spec.card({ image: cover })).replace('<h1>', avatar_markup + '<h1>');
    serve(t, spec, { html });
    const feed = await run(spec);
    assert.equal(feed.image, proxy_url(avatar));
    assert.equal(feed.items[0].image, proxy_url(cover));
    assert.ok(feed.items[0].content.includes('src="' + proxy_url(cover) + '"'));
    for (const format of ["rss", "atom"]) {
      const xml = FeedModel.fromValue(feed).render(format);
      assert.equal(discovery_feed_defaults(xml, "https://feeds.example/" + format + "/test").avatar_url, proxy_url(avatar));
      assert.ok(xml.includes(proxy_url(cover)));
    }
    assert.equal(route.public, true);
    for (const url of [avatar, cover]) {
      const result = await execute_script(spec.source, { ...spec.metadata, ...route }, null, {
        method: "GET", pathname: route.path, params: {}, query: { url },
      });
      assert.deepEqual(image_proxy_descriptor(route, JSON.parse(result.output)), {
        url, headers: { referer: spec.origin + "/" },
      });
    }
    for (const url of ["https://evil.example/a.jpg", "https://ei.phncdn.com.evil.example/a.jpg", "http://ei.phncdn.com/a.jpg"]) {
      assert.throws(() => image_proxy_descriptor(route, { url }), /allowed_hosts/);
    }
    await assert.rejects(run(spec, { public_origin: "" }), /FINDRSS_HOSTNAME/);
    serve(t, spec, { html: html.replace(avatar, "javascript:alert(1)") });
    await assert.rejects(run(spec), invalid_response);
    serve(t, spec, { html: spec.html(spec.card({ image: "https://img.example/a.jpg" })) });
    assert.equal((await run(spec)).items[0].image, "https://img.example/a.jpg");
    serve(t, spec, { html: spec.html(spec.card({ image: cover.replace("https:", "http:") }))
      .replace('<h1>', avatar_markup.replace(avatar, "data:image/gif;base64,placeholder") + '<h1>') });
    const placeholder = await run(spec);
    assert.equal(placeholder.image, undefined);
    assert.equal(placeholder.items[0].image, proxy_url(cover));
  }
});

test("XVideos：解码标题实体，兼容统计跳转链接和长作品路径", async t => {
  const spec = specs.find(entry => entry.platform === "XVideos");
  const slug = "a".repeat(216);
  serve(t, spec, { videos: [xv_video({
    title: "A &amp; B &lt;test&gt;",
    u: "/prof-video-click/pornstar/abella-danger/abc12345/" + slug,
  })] });
  const feed = await run(spec);
  assert.equal(feed.items.length, 1);
  assert.equal(feed.items[0].title, "A & B <test>");
  assert.equal(feed.items[0].link, "https://www.xvideos.com/video.abc12345/" + slug);
  assert.match(feed.items[0].content, /A &amp; B &lt;test&gt;/);
});

test("Eporner：兼容 /hd-porn/ 作品路径", async t => {
  const spec = specs.find(entry => entry.platform === "Eporner");
  mock(t, async url => {
    assert.equal(String(url), spec.url(spec.slug, "1"));
    return new Response(ep_html('<div class="mb hdy" data-id="2010314"><div class="mbimg">' +
      '<a href="/hd-porn/ABaDhAcu5iZ/Ass-Fucking/"><img src="/hd.jpg" alt="HD Title"></a></div>' +
      '<div class="mbtit"><a href="/hd-porn/ABaDhAcu5iZ/Ass-Fucking/">HD Title - Abella Danger</a></div>' +
      '<div class="mbtim">48:27</div></div>'));
  });
  const feed = await run(spec);
  assert.equal(feed.items.length, 1);
  assert.equal(feed.items[0].id, "eporner:video:ABaDhAcu5iZ");
  assert.equal(feed.items[0].link, "https://www.eporner.com/hd-porn/ABaDhAcu5iZ/Ass-Fucking/");
  assert.match(feed.items[0].content, /时长：48:27/);
});

test("western tube：非法演员标识和页码在请求前拒绝", async t => {
  mock(t, async () => assert.fail("非法参数不应请求站点"));
  for (const spec of specs) {
    for (const name of ["", "../other", "x?y", "a/b", "x#y", "x".repeat(129)]) {
      await assert.rejects(run(spec, { name }), error => error.problem?.code === "INVALID_PARAMETER");
    }
    for (const page of ["0", "01", "1.5", "abc", "10000"]) {
      await assert.rejects(run(spec, { page }), error => error.problem?.code === "INVALID_PARAMETER");
    }
  }
});

test("western tube：HTTP 错误、验证页和结构变化不会伪装成空订阅", async t => {
  for (const spec of specs) {
    for (const [status, code] of [[403, "UPSTREAM_ACCESS_DENIED"], [429, "UPSTREAM_RATE_LIMITED"], [404, "UPSTREAM_FETCH_FAILED"]]) {
      mock(t, async () => new Response("Unavailable", { status }));
      await assert.rejects(run(spec), error => error.problem?.code === code);
    }
    for (const html of ['<title>Just a moment...</title>', '<form id="challenge-form"></form>',
      '<title>Age Verification</title>']) {
      mock(t, async () => new Response(html));
      await assert.rejects(run(spec), error => error.problem?.code === "UPSTREAM_AUTH_REQUIRED");
    }
    if (is_xvideos(spec)) {
      for (const body of ['{invalid', JSON.stringify({ result: true, videos: null }),
        JSON.stringify({ result: false, videos: [] })]) {
        let calls = 0;
        mock(t, async () => new Response(++calls === 1 ? xv_profile : body));
        await assert.rejects(run(spec), invalid_response);
      }
      mock(t, async () => new Response('<html><head><title>XVideos</title></head><body></body></html>'));
      await assert.rejects(run(spec), invalid_response);
    } else {
      mock(t, async () => new Response(spec.html('<a href="/changed">结构已变化</a>')));
      await assert.rejects(run(spec), invalid_response);
    }
  }
});

test("western tube：缺封面仍保留作品，明确无结果时允许空列表", async t => {
  for (const spec of specs) {
    serve(t, spec, {
      html: is_xvideos(spec) ? "" : spec.html(spec.card({ image: "" })),
      videos: [xv_video({ image: "" })],
    });
    const feed = await run(spec);
    assert.equal(feed.items.length, 1);
    assert.equal(feed.items[0].image, undefined);
    assert.doesNotMatch(feed.items[0].content, /<img/);

    serve(t, spec, {
      html: is_xvideos(spec) ? "" : spec.html('<p>No videos found</p>'),
      videos: [],
    });
    assert.deepEqual((await run(spec)).items, []);
  }
});

test("western tube：拒绝危险封面，标题正确转义", async t => {
  for (const spec of specs) {
    serve(t, spec, {
      html: is_xvideos(spec) ? "" : spec.html(spec.card({ image: "javascript:alert(1)" })),
      videos: [xv_video({ image: "javascript:alert(1)" })],
    });
    await assert.rejects(run(spec), invalid_response);

    serve(t, spec, {
      html: is_xvideos(spec) ? "" : spec.html(spec.card({ title: "&lt;script&gt;alert(1)&lt;/script&gt;" })),
      videos: [xv_video({ title: "<script>alert(1)</script>" })],
    });
    const feed = await run(spec);
    assert.equal(feed.items.length, 1);
    assert.doesNotMatch(feed.items[0].content, /<script>/);
    assert.match(feed.items[0].content, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  }
});
