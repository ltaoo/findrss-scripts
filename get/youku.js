import { YoukuSeriesRSS } from "@findrss/catalog/youku";
import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "优酷", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"youku-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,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\" data-n=\"youku-favicon\"/></svg>"};
export const config_schema = {"type": "object", "additionalProperties": false, "properties": {"cookie": {"type": "string", "writeOnly": true, "title": "平台 Cookie", "description": "可选；仅向优酷官方元数据接口发送，不返回或发送到媒体 CDN"}}};

function cookie_header(cookies) { return [...cookies].map(([key, value]) => key + "=" + value).join("; "); }
function sdk_address(value, base) {
  const address = get.absolute(value, base), parsed = get.url(address, ["g.alicdn.com"]);
  if (parsed.origin !== "https://g.alicdn.com" || parsed.search || !/^\/(?:AWSC\/AWSC\/awsc\.js|AWSC\/uab\/\d+(?:\.\d+){1,3}\/collina\.js|kplayer\/kuplayer\/[A-Za-z0-9.-]+\/index\.js)$/.test(parsed.pathname)) get.fail("优酷 SDK 地址不在官方允许范围内");
  return address;
}
class Extractor extends GetScript {
  async mtop(ctx, id, link, html, cookies, utid) {
    const discover = body => [...body.matchAll(/<script\b[^>]*src=["']([^"']+)["']/gi)].map(match => get.absolute(match[1], link)).filter(address => address.startsWith("https://g.alicdn.com/"));
    let addresses = discover(html);
    if (!addresses.some(address => address.includes("/kplayer/")) || !addresses.some(address => address.endsWith("/AWSC/AWSC/awsc.js"))) {
      try { addresses = discover(await get.request(ctx, "https://www.youku.com/")); } catch {}
    }
    const player_url = sdk_address(addresses.find(address => address.includes("/kplayer/kuplayer/")) || "https://g.alicdn.com/kplayer/kuplayer/4.23.3-xmedia/index.js", link);
    const awsc_url = sdk_address(addresses.find(address => address.endsWith("/AWSC/AWSC/awsc.js")) || "https://g.alicdn.com/AWSC/AWSC/awsc.js", link);
    const player = await get.request(ctx, player_url, { redirect: "error", headers: get.headers(link) });
    const version = /this\.version="(\d+(?:\.\d+){2,3})",this\.(?:interactiveMode|system)/.exec(player)?.[1];
    const ccode = /\b[A-Za-z_$][\w$]*=\{ccode:"(\d{4})",autoplay:/.exec(player)?.[1];
    if (!version || !ccode) get.fail("优酷播放器缺少版本或客户端信息");
    const bootstrap = await get.request(ctx, awsc_url, { redirect: "error", headers: get.headers(link) });
    const module = /\buabModule\s*:\s*\{[^{}]*\bstable\s*:\s*\[\s*"([^"]+)"/.exec(bootstrap)?.[1];
    if (!module) get.fail("优酷 AWSC 未提供 UAB 模块地址");
    const sdk_url = sdk_address("https://g.alicdn.com/" + module, link), script = await get.request(ctx, sdk_url, { redirect: "error", headers: get.headers(link) });
    if (!cookies.has("cna")) cookies.set("cna", utid);
    const ckey = await get.crypto("youku-ckey", { script, sdk_url, page: link, cookie: cookie_header(cookies), user_agent: get.user_agent });
    const data = JSON.stringify({ steal_params: JSON.stringify({ ccode, utid: cookies.get("cna"), version, ckey, client_ip: "192.168.1.1", client_ts: Math.floor(Date.now() / 1000) }),
      biz_params: JSON.stringify({ vid: id, h265: 0, media_type: "standard", app_ver: version, extag: "EXT-X-PRIVINF", master_m3u8: 0, drm_type: 0, play_ability: 0, close_ability: 0, wdm: 1, pn: "com.youku.pcweb", playMode: "normal", enc_ver: 0 }), ad_params: "{}" });
    const api = "mtop.youku.play.ups.appinfo.get", app_key = "24679788";
    for (let attempt = 0; attempt < 3; attempt++) {
      const t = String(Date.now()), token = (cookies.get("_m_h5_tk") || "").split("_")[0];
      const response = await get.request(ctx, "https://acs.youku.com/h5/" + api + "/1.1/?" + get.query({ jsv: "2.7.5", appKey: app_key, t, sign: get.md5(token + "&" + t + "&" + app_key + "&" + data), api, v: "1.1", type: "originaljson", dataType: "json", data }), {
        include_headers: true, headers: { ...get.headers(link), Cookie: cookie_header(cookies) },
      });
      for (const [name, value] of response.headers || []) {
        const match = name.toLowerCase() === "set-cookie" && /^(_m_h5_tk(?:_enc)?)=([^;]*)/.exec(value);
        if (match) cookies.set(match[1], match[2]);
      }
      const result = get.parse_json(response.text);
      if (result.ret?.some(value => /^FAIL_SYS_TOKEN_(?:EMPTY|EXPIRED|EXOIRED)::/.test(value))) continue;
      if (!result.ret?.length || result.ret.some(value => !value.startsWith("SUCCESS::"))) get.fail("优酷 MTOP 播放未授权，请检查官网访问及账号权限");
      return { data: typeof result.data === "string" ? get.parse_json(result.data) : result.data };
    }
    get.fail("优酷 MTOP 令牌刷新失败");
  }
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url, ["v.youku.com", "www.youku.com", "youku.com", "m.youku.com"]);
      const show = /^\/v_nextstage\/id_([A-Za-z0-9]+)\.html$/.exec(input.pathname);
      const video = /^\/v_show\/id_(X[A-Za-z0-9=_-]{4,100})\.html$/.exec(input.pathname)?.[1] || (input.hostname === "m.youku.com" ? input.params.vid : "");
      if (!show && !/^X[A-Za-z0-9=_-]{4,100}$/.test(video || "")) get.fail("需要优酷视频或 v_nextstage 剧集链接", "INVALID_PARAMETER");
      const link = show ? "https://www.youku.com/v_nextstage/id_" + show[1] + ".html" : "https://v.youku.com/v_show/id_" + video + ".html";
      const cookie = String(ctx.config.cookie || ""), page_headers = { ...get.headers("https://www.youku.com/"), ...(cookie ? { Cookie: cookie } : {}) };
      const html = await get.request(ctx, link, { headers: page_headers }), root = get.document(html);
      if (show) {
        const metadata = get.unwrap(await new YoukuSeriesRSS().fetch({ ...ctx, params: { show_id: show[1] } }));
        return Result.Ok(get.collection("youku", "series:" + show[1], metadata.title.replace(/ · 剧集更新$/, ""), link, [...metadata.items].reverse().map((row, index) => ({ id: row.id, title: row.title, url: row.link, order: index + 1 })), { subtype: "series", description: metadata.description || "", image: metadata.image || "" }));
      }
      const session = await get.request(ctx, "https://log.mmstat.com/eg.js", { include_headers: true });
      const cookies = new Map(cookie.split(";").map(part => part.trim()).filter(Boolean).map(part => { const index = part.indexOf("="); return [part.slice(0, index), part.slice(index + 1)]; }));
      const utid = cookies.get("cna") || session.headers?.find(([name]) => name.toLowerCase() === "etag")?.[1]?.replace(/^"|"$/g, "");
      if (!utid || utid.length > 1024) get.fail("优酷没有返回有效 utid");
      if (!cookies.has("__ysuid")) cookies.set("__ysuid", String(Math.floor(Date.now() / 1000)) + get.uuid().slice(0, 3));
      let payload = await get.json(ctx, "https://ups.youku.com/ups/get.json?" + get.query({ vid: video, ccode: "0564", client_ip: "192.168.1.1", utid, client_ts: Math.floor(Date.now() / 1000) }), { headers: { ...get.headers(link), Cookie: cookie_header(cookies) } });
      let error_code = payload.data?.error?.code ?? payload.error?.code;
      if (String(error_code) === "-6004") { payload = await this.mtop(ctx, video, link, html, cookies, utid); error_code = payload.data?.error?.code; }
      if (error_code != null && String(error_code) !== "0") get.fail("优酷播放接口未授权（code=" + error_code + "）");
      const data = payload.data, info = data?.video;
      let matches = info?.encodeid === video;
      if (!info?.encodeid && info?.id) { try { const raw = BigInt(get.base64_text(video.slice(1))); matches = raw % 4n === 0n && (raw / 4n).toString() === String(info.id); } catch {} }
      if (!matches || !Number(info.seconds)) get.fail("优酷播放视频身份或完整时长无效");
      const streams = [...(data.stream || [])].filter(row => row.m3u8_url && !["tail", "head", "trial"].includes(row.channel_type) && (!row.drm_type || ["default", "none", "0"].includes(String(row.drm_type)))
        && (!row.milliseconds_video || Math.abs(Number(row.milliseconds_video) / 1000 - Number(info.seconds)) <= 2)).sort((a, b) => Number(b.height) - Number(a.height) || Number(b.width) - Number(a.width));
      let selected, row, last_error;
      for (const stream of streams) {
        try { selected = await get.hls(ctx, stream.m3u8_url.replace(/^http:/, "https:"), "hls", Number(info.seconds), link); row = stream; break; } catch (error) { last_error = error; }
      }
      if (!selected) throw last_error || new Error("优酷未提供兼容且完整的 HLS，可能只有试看或使用 DRM");
      for (const item of selected.items) if (item.has_video) { item.width = Number(row.width) || null; item.height = Number(row.height) || null; item.codecs = [true, 1, "1"].includes(row.h265) ? "hevc" : "h264"; }
      return Result.Ok(get.media_result("youku", video, info.title || get.meta(root, "og:title"), link, selected.items, { duration: Number(info.seconds), manifests: selected.manifests, image: get.absolute(get.meta(root, "og:image"), link), metadata: { show: data.show || null } }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/youku/get", name: "优酷内容提取", url: "youku.com", maintainers: ["findrss"],
  example: "/youku/get?url=https%3A%2F%2Fv.youku.com%2Fv_nextstage%2Fid_bcaa87c7834c46f99e7b.html",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/youku，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
