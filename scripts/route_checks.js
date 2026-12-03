import assert from "node:assert/strict";
import { normalize_get_result } from "../.runtime/findrss-worker/server/lib/script_output.js";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { classify_platform_error } from "./platform_errors.js";
import { check_get_media, check_media_body } from "./media_checks.js";

const parser = new XMLParser({ ignoreAttributes: false, parseTagValue: false });
const paced_scripts = new Set(["rss/x.js", "rss/instagram.js"]);
const array = (value) =>
  value === undefined ? [] : Array.isArray(value) ? value : [value];
const text = (value) => (typeof value === "string" ? value : value?.["#text"]);
const nonempty = (value) =>
  typeof value === "string" && value.trim().length > 0;
function http_url(value) {
  const url = new URL(value);
  assert.ok(
    ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password,
    "链接必须是无凭据的 HTTP(S) 地址",
  );
  return url;
}
async function response_bytes(response) {
  const reader = response.body?.getReader();
  assert.ok(reader, response.ok ? "响应没有正文流" : "HTTP " + response.status);
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      assert.ok(size <= 24 * 1024 * 1024, "响应超过 24MB");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return Buffer.concat(chunks);
}
function response_file(url, extension) {
  const suffix = url.search ? "." + createHash("sha256").update(url.search).digest("hex").slice(0, 16) : "";
  return url.pathname.replace(/\/$/, "/index").slice(1) + suffix + "." + extension;
}

async function fetch_debug_details(base, entry, { fetch_impl, token, timeout_ms }) {
  const url = new URL(entry.example, base);
  const detail = { checked_at: new Date().toISOString(), debug_request: {}, debug: null };
  const started = Date.now();
  try {
    assert.equal(url.origin, new URL(base).origin, "Debug 地址必须位于部署站点，禁止跨站发送令牌");
    assert.ok(!url.username && !url.password, "Debug 地址不得包含用户名或密码");
    const debug_url = new URL(url);
    debug_url.pathname = "/debug" + url.pathname;
    const response = await fetch_impl(debug_url, { redirect: "manual", signal: AbortSignal.timeout(timeout_ms),
      headers: { Accept: "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) } });
    detail.debug_request.status = response.status;
    const body = (await response_bytes(response)).toString("utf8");
    const platform_error = classify_platform_error(response.headers.get("Content-Type"), body);
    if (platform_error) {
      detail.debug_request.code = platform_error.code;
      throw new Error(platform_error.message);
    }
    assert.match(response.headers.get("Content-Type") || "", /^application\/json\b/i,
      "Debug 未返回诊断 JSON，请确认 Worker 已更新");
    let debug;
    try { debug = JSON.parse(body); } catch { throw new Error("Debug 返回了无效 JSON"); }
    assert.ok(debug && typeof debug.phase === "string" && Number.isFinite(debug.elapsed_ms)
      && debug.request && Array.isArray(debug.lines) && Array.isArray(debug.upstream_requests)
      && debug.status === response.status, "Debug 返回了无效的诊断结构");
    assert.ok(!debug.script?.file || debug.script.file === entry.file, "Debug 命中了错误的脚本");
    detail.debug = debug;
  } catch (error) {
    detail.debug_request.error = ["TimeoutError", "AbortError"].includes(error.name) ? "Debug 请求超时或已取消" : error.message;
  }
  detail.debug_request.duration_ms = Date.now() - started;
  return detail;
}
async function save_debug_details(base, entry, result, options, detail) {
  detail ||= await fetch_debug_details(base, entry, options);
  const url = new URL(entry.example, base);
  if (entry.format === "get" && !result.output_valid && detail.debug?.error_text) {
    let reason = detail.debug.error_text.split("\n")[0].replace(/^脚本执行失败：/, "").trim().slice(0, 500);
    if (options.token) reason = reason.replaceAll(options.token, "[redacted]");
    if (reason && !result.error?.includes(reason)) result.error += "；原因：" + reason;
  }
  detail.inspection = { ...result, example: url.pathname };
  const file = response_file(url, "json");
  const destination = join(options.details_dir, file);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, JSON.stringify(detail, null, 2) + "\n");
  return file;
}
function items_check(items, minimum) {
  assert.ok(
    Array.isArray(items) && items.length >= minimum,
    `条目数须 >= ${minimum}`,
  );
  const ids = new Set();
  for (const item of items) {
    assert.ok(nonempty(item.id) && !ids.has(item.id), "条目 ID 缺失或重复");
    ids.add(item.id);
    assert.ok(nonempty(item.title), "条目标题为空");
    http_url(item.link);
    for (const field of ["published", "updated"]) {
      if (item[field] !== undefined)
        assert.ok(Number.isFinite(Date.parse(item[field])), "条目日期无效");
    }
  }
}

export function parse_response(entry, content_type, bytes) {
  const body = Buffer.from(bytes).toString("utf8");
  if (["rss", "atom"].includes(entry.format)) {
    assert.match(
      content_type,
      entry.format === "rss"
        ? /^(application\/(rss\+xml|xml)|text\/xml)\b/i
        : /^(application\/(atom\+xml|xml)|text\/xml)\b/i,
      "订阅 Content-Type 错误",
    );
    assert.equal(XMLValidator.validate(body), true, "响应 XML 无效");
    const xml = parser.parse(body);
    if (entry.format === "rss") {
      assert.equal(xml.rss?.["@_version"], "2.0", "须为 RSS 2.0");
      const channel = xml.rss.channel;
      assert.ok(channel && typeof channel === "object", "缺少 RSS channel");
      return {
        title: text(channel.title),
        link: text(channel.link),
        items: array(channel.item).map((item) => ({
          id: text(item.guid),
          title: text(item.title),
          link: text(item.link),
          published: text(item.pubDate),
        })),
      };
    }
    const feed = xml.feed;
    assert.equal(
      feed?.["@_xmlns"],
      "http://www.w3.org/2005/Atom",
      "须为 Atom 1.0",
    );
    const link = (node) =>
      array(node.link).find(
        (link) => !link["@_rel"] || link["@_rel"] === "alternate",
      )?.["@_href"];
    return {
      title: text(feed.title),
      link: link(feed),
      items: array(feed.entry).map((item) => ({
        id: text(item.id),
        title: text(item.title),
        link: link(item),
        published: text(item.published),
        updated: text(item.updated),
      })),
    };
  }
  if (entry.format === "rss_json") {
    assert.match(
      content_type,
      /^application\/json\b/i,
      "JSON Content-Type 错误",
    );
    const value = JSON.parse(body);
    assert.ok(
      value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        !value.error,
      "须为成功的 JSON 对象",
    );
    return {
      title: value.title,
      link: value.link,
      items: array(value.items).map((item) => ({
        id: item.id,
        title: item.title,
        link: item.link,
        published: item.published,
        updated: item.updated,
      })),
    };
  }
  if (entry.format === "image") {
    assert.match(
      content_type,
      /^image\/(png|jpeg|webp|gif|x-icon|vnd.microsoft.icon)\b/i,
      "图片 Content-Type 错误",
    );
    const buffer = Buffer.from(bytes);
    check_media_body(content_type.split(";")[0].toLowerCase(), buffer);
    return buffer;
  }
  if (entry.format === "html") {
    assert.match(content_type, /^text\/html\b/i);
    assert.match(body, /<[a-z][^>]*>/i, "响应没有 HTML 节点");
    return body;
  }
  assert.match(content_type, /^application\/json\b/i, "JSON Content-Type 错误");
  const value = JSON.parse(body);
  assert.ok(
    value && typeof value === "object" && !Array.isArray(value) && !value.error,
    "须为成功的 JSON 对象",
  );
  if (entry.format === "hot")
    assert.ok(
      value.kind === "hot_rank" && Array.isArray(value.entries),
      "热榜缺少 kind=hot_rank 或 entries",
    );
  if (entry.format === "clip")
    assert.ok(
      value.kind === "clip" && typeof value.html === "string",
      "剪藏结构错误",
    );
  if (entry.format === "get")
    assert.ok(value.kind === "get" && value.schema_version === 1 && value.content && Array.isArray(value.content_details) && Array.isArray(value.resources), "提取结构错误");
  if (entry.format === "detect")
    assert.ok(
      value.kind === "detect" &&
        value.snapshot &&
        Array.isArray(value.changes) &&
        Array.isArray(value.issues),
      "检测结构错误",
    );
  return value;
}

export function check_output(entry, value) {
  if (entry.format === "image") return;
  if (entry.format === "json") {
    http_url(value.url);
    assert.equal(typeof value.key, "string", "视频密钥必须为字符串");
    assert.match(value.type, /^video\//, "刷新接口须返回视频资源");
    return;
  }
  if (entry.format === "html") {
    assert.doesNotMatch(
      value,
      /captcha|access denied|请先登录|访问验证|滑动验证/i,
      "正文为验证或登录页面",
    );
    assert.ok(
      value.replace(/<[^>]*>/g, "").trim().length >=
        (entry.min_text_length ?? 20),
      "正文文本过短",
    );
    return;
  }
  const content = entry.format === "get" ? value.content : value;
  assert.ok(nonempty(content.title), "标题为空");
  const link = http_url(entry.format === "get" ? content.source_url : content.link);
  if (entry.source_host) {
    const host = entry.source_host
      .replace(/^https?:\/\//, "")
      .split("/")[0]
      .replace(/^www\./, "");
    const actual = link.hostname.replace(/^www\./, "");
    assert.ok(
      actual === host || actual.endsWith("." + host),
      `来源应为 ${host}，实际为 ${link.hostname}`,
    );
  }
  if (entry.title_includes)
    assert.ok(
      content.title.includes(entry.title_includes),
      "标题不含预期来源文字",
    );
  if (["rss", "atom", "rss_json"].includes(entry.format))
    items_check(value.items, entry.min_items ?? 1);
  if (entry.format === "hot") {
    items_check(value.entries, entry.min_items ?? 1);
    for (const item of value.entries) {
      assert.ok(
        item.rank === null || (Number.isInteger(item.rank) && item.rank > 0),
        "排名须为正整数或 null",
      );
      assert.equal(typeof item.pinned, "boolean", "pinned 须为布尔值");
      assert.ok(
        item.heat &&
          (item.heat.value === null ||
            (Number.isFinite(item.heat.value) && item.heat.value >= 0)),
        "热度须为非负数或 null",
      );
      assert.ok(
        typeof item.heat.unit === "string" &&
          typeof item.heat.text === "string",
        "热度文本字段缺失",
      );
    }
  }
  if (entry.format === "clip")
    assert.ok(value.html.replace(/<[^>]*>/g, "").trim(), "剪藏正文为空");
  if (entry.format === "get") {
    normalize_get_result(value);
  }
  if (entry.format === "detect") {
    assert.ok(
      ["initialized", "unchanged", "changed"].includes(value.status),
      "检测状态未成功或数据不完整",
    );
    const targets = Object.values(value.snapshot);
    assert.ok(
      targets.length > 0 && targets.every((target) => !target.incomplete),
      "检测快照为空或不完整",
    );
    for (const target of targets) {
      assert.equal(target.present, true, "检测目标不存在");
      if (target.type === "list")
        assert.ok(
          target.items.length >= (entry.min_items ?? 1),
          "检测列表为空",
        );
      else
        assert.ok(
          target.value &&
            (typeof target.value !== "string" || target.value.trim()),
          "检测正文为空",
        );
    }
  }
}

export async function check_route(
  base,
  entry,
  { fetch_impl = fetch, token = "", timeout_ms = entry.format === "get" ? 300000 : 120000, output_dir, details_dir } = {},
) {
  const result = {
    file: entry.file,
    path: entry.path,
    example: entry.example,
    ...(entry.name ? { name: entry.name } : {}),
    format: entry.format,
    request: false,
    response: false,
    format_valid: false,
    output_valid: false,
  };
  const started = Date.now();
  let detail;
  try {
    const url = new URL(entry.example, base);
    assert.equal(
      url.origin,
      new URL(base).origin,
      "检查地址必须位于部署站点，禁止跨站发送令牌",
    );
    const signal = AbortSignal.timeout(timeout_ms);
    for (;;) {
      signal.throwIfAborted();
      let response;
      if ((paced_scripts.has(entry.file) || entry.format === "get") && details_dir) {
        result.execution = "debug";
        detail = await fetch_debug_details(base, entry, { fetch_impl, token, timeout_ms });
        const debug = detail.debug;
        result.status = detail.debug_request.status;
        if (!debug) {
          result.code = detail.debug_request.code;
          throw new Error(detail.debug_request.error);
        }
        for (const trace of debug.upstream_requests) {
          if (trace.status !== 429 && trace.rate_limit?.["x-rate-limit-remaining"] !== 0) continue;
          const reset = trace.rate_limit?.["x-rate-limit-reset"] * 1000;
          const retry = Date.now() + trace.rate_limit?.["retry-after"] * 1000;
          for (const at of [reset, retry]) if (Number.isSafeInteger(at) && at > Date.now() && at <= Date.now() + 1800000) {
            result.retry_at = Math.max(result.retry_at || 0, at + 1000);
          }
        }
        if (debug.status < 400) assert.equal(typeof debug.output, "string", "Debug 缺少脚本输出");
        response = new Response(debug.status < 400 ? debug.output : JSON.stringify({ code: debug.code,
          message: debug.upstream_error || "Debug 执行失败" }), { status: debug.status, headers: {
          "Content-Type": "application/json", "X-FindRSS-Script": debug.script?.file || "",
          "X-FindRSS-Route": String(debug.script?.route_index),
        } });
      } else response = await fetch_impl(url, {
        redirect: "manual", signal,
        headers: token ? { Authorization: "Bearer " + token } : {},
      });
      result.status = response.status;
      result.request = response.ok;
      const bytes = await response_bytes(response);
      const content_type = (response.headers.get("Content-Type") || "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      if (!response.ok) {
        let problem;
        try {
          problem = JSON.parse(bytes.toString("utf8"));
        } catch {}
        const platform_error = classify_platform_error(content_type, bytes.toString("utf8"));
        if (platform_error) {
          result.code = platform_error.code;
          throw new Error(`HTTP ${response.status}: ${platform_error.code}: ${platform_error.message}`);
        }
        if (
          typeof problem?.code === "string" &&
          typeof problem?.message === "string"
        ) {
          result.code = problem.code;
          throw new Error(
            `HTTP ${response.status}: ${problem.code}: ${problem.message}`,
          );
        }
        throw new Error("HTTP " + response.status);
      }
      if (output_dir) {
        const extension = ["rss", "atom"].includes(entry.format)
          ? "xml"
          : entry.format === "html"
            ? "html"
            : entry.format === "image"
              ? {
                  "image/png": "png",
                  "image/jpeg": "jpg",
                  "image/webp": "webp",
                  "image/gif": "gif",
                  "image/x-icon": "ico",
                  "image/vnd.microsoft.icon": "ico",
                }[content_type] || "bin"
              : "json";
        const output_file = response_file(url, extension);
        const destination = join(output_dir, output_file);
        await mkdir(dirname(destination), { recursive: true });
        await writeFile(destination, bytes);
        result.output_file = output_file;
      }
      assert.ok(bytes.byteLength > 0, "响应正文为空");
      result.response = true;
      const value = parse_response(
        entry,
        response.headers.get("Content-Type") || "",
        bytes,
      );
      result.format_valid = true;
      assert.equal(
        response.headers.get("X-FindRSS-Script"),
        entry.file,
        "命中了错误的脚本",
      );
      assert.equal(
        response.headers.get("X-FindRSS-Route"),
        String(entry.route_index),
        "命中了错误的 handler",
      );
      check_output(entry, value);
      if (entry.format === "get") {
        result.media_checks = await check_get_media(value, { fetch_impl, signal: AbortSignal.timeout(Math.max(timeout_ms, Math.min(600000, value.resources.length * 1500))) });
        const failed = result.media_checks.filter(item => !item.ok);
        assert.ok(failed.length === 0, "提取内容验证失败：" + failed.slice(0, 5).map(item => (item.id || item.type || "资源") + "：" + item.error).join("；") + (failed.length > 5 ? "；另有 " + (failed.length - 5) + " 项失败，详见 media_checks" : ""));
      }
      result.output_valid = true;
      break;
    }
  } catch (error) {
    result.error = error.message;
  }
  result.duration_ms = Date.now() - started;
  if (details_dir) result.detail_file = await save_debug_details(base, entry, result, { fetch_impl, token, timeout_ms, details_dir }, detail);
  return result;
}

export const ROUTE_CHECK_CONCURRENCY = 10;

export async function check_routes(
  base,
  cases,
  overrides = {},
  { on_result = () => {}, on_start = () => {}, on_wait = () => {},
    sleep_impl = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)), ...options } = {},
) {
  assert.ok(
    overrides && typeof overrides === "object" && !Array.isArray(overrides),
    "巡检配置必须是对象",
  );
  const known = new Set(cases.map((entry) => entry.format + " " + entry.path));
  for (const [key, samples] of Object.entries(overrides)) {
    assert.ok(known.has(key), "巡检覆盖配置引用了未知路由：" + key);
    assert.ok(
      !Array.isArray(samples) || samples.length > 0,
      "巡检样本数组不能为空：" + key,
    );
    for (const fields of array(samples)) {
      assert.ok(
        fields && typeof fields === "object" && !Array.isArray(fields),
        "巡检样本必须是对象",
      );
      for (const [field, value] of Object.entries(fields)) {
        assert.ok(
          [
            "example",
            "name",
            "min_items",
            "min_text_length",
            "source_host",
            "title_includes",
          ].includes(field),
          "未知巡检配置字段：" + field,
        );
        assert.ok(
          ["min_items", "min_text_length"].includes(field)
            ? Number.isSafeInteger(value) && value >= 0
            : nonempty(value),
          "无效巡检配置：" + field,
        );
      }
    }
  }
  const queue = cases.flatMap((entry) => {
    const samples = new Map();
    for (const fields of [{ name: entry.example_name || entry.name }, ...array(overrides[entry.format + " " + entry.path])]) {
      const key = new URL(fields.example ?? entry.example, base).href;
      samples.set(key, { ...entry, ...samples.get(key), ...fields });
    }
    return [...samples.values()];
  });
  for (const entry of queue) {
    const url = new URL(entry.example, base);
    assert.equal(
      url.origin,
      new URL(base).origin,
      "检查地址必须位于部署站点，禁止跨站发送令牌",
    );
    assert.ok(!url.username && !url.password, "检查地址不得包含用户名或密码");
  }
  const results = [];
  const paced_queue = queue.filter(entry => paced_scripts.has(entry.file));
  const ordinary_queue = queue.filter(entry => !paced_scripts.has(entry.file));
  const run_queue = async (pending, worker, paced = false) => {
    const pacing = new Map();
    for (let entry; (entry = pending.shift()); ) {
      on_start(entry, worker);
      const state = pacing.get(entry.file) || { next_at: 0 };
      let result;
      const attempts = [];
      if (state.blocked_by) {
        result = {
          file: entry.file, path: entry.path, example: entry.example, format: entry.format,
          ...(entry.name ? { name: entry.name } : {}),
          request: false, response: false, format_valid: false, output_valid: false,
          skipped: true, blocked_by: state.blocked_by, duration_ms: 0,
          code: "INSPECTION_RATE_LIMITED",
          error: `同脚本样本 ${state.blocked_by} 冷却重试后仍被上游限流，本轮未请求此样本`,
        };
      } else {
        do {
          const wait_ms = state.next_at - Date.now();
          if (wait_ms > 0) { on_wait(entry, wait_ms); await sleep_impl(wait_ms); }
          result = await check_route(base, entry, options);
          if (!paced) break;
          attempts.push({ status: result.status, code: result.code, error: result.error, duration_ms: result.duration_ms });
          state.next_at = Math.max(Date.now() + 5000, result.retry_at ||
            (result.code === "UPSTREAM_RATE_LIMITED" ? Date.now() + 60000 : 0));
        } while (attempts.length < 2 && ["UPSTREAM_RATE_LIMITED", "UPSTREAM_TIMEOUT"].includes(result.code));
        if (paced) {
          if (attempts.length === 2 && attempts.every(attempt => attempt.code === "UPSTREAM_RATE_LIMITED")) {
            state.blocked_by = entry.example;
          }
          pacing.set(entry.file, state);
        }
      }
      if (attempts.length > 1) result.attempts = attempts;
      results.push(result);
      on_result(result, worker);
    }
  };
  const concurrency = cases.every(entry => entry.format === "get") ? 2 : ROUTE_CHECK_CONCURRENCY;
  await Promise.all([...Array.from({ length: concurrency - Number(paced_queue.length > 0) }, (_, worker) => run_queue(ordinary_queue, worker)),
    run_queue(paced_queue, concurrency - 1, true)]);
  results.sort((a, b) =>
    (a.file + a.path + a.example).localeCompare(b.file + b.path + b.example),
  );
  const routes = new Map();
  for (const result of results) {
    const key = JSON.stringify([result.file, result.format, result.path]);
    if (!routes.has(key)) {
      routes.set(key, []);
    }
    routes.get(key).push(result);
  }
  const aggregated = [...routes.values()].map((samples) => {
    if (samples.length === 1) {
      return samples[0];
    }
    const { file, format, path } = samples[0];
    const result = {
      file,
      format,
      path,
      samples,
      duration_ms: samples.reduce((sum, sample) => sum + sample.duration_ms, 0),
    };
    for (const phase of [
      "request",
      "response",
      "format_valid",
      "output_valid",
    ]) {
      result[phase] = samples.every((sample) => sample[phase]);
    }
    if (!result.output_valid) {
      result.error = samples
        .filter((sample) => !sample.output_valid)
        .map(
          (sample) =>
            `${sample.name ? sample.name + " " : ""}${sample.example}: ${sample.error || sample.code || "校验未通过"}`,
        )
        .join("；");
    }
    return result;
  });
  const failed = aggregated.filter((result) => !result.output_valid).length;
  return {
    checked_at: new Date().toISOString(),
    total: aggregated.length,
    passed: aggregated.length - failed,
    failed,
    results: aggregated,
  };
}
