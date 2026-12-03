import { VqqSeriesRSS } from "@findrss/catalog/vqq";
import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "腾讯视频", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"qqvideo-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAC+lBMVEX////7/f/m9f/l9f/2/P/i9P9kwv8lqf9Gtv+Gz//N6//4/P/5/v9hwP8AmP8Amf8Uov9Suv+t3v/w+f//+vX/37v/0p3S1KwertICnfQAmv8Hnf9BtP+n3P/z+v//+vT/umr/jAn/hgCvrwQ94RYy1EEhv4MOqsoCnPcGnf9Kt/+85P/8/v//2Kz/iwb/hwD/iACNwgBA6QBE6AA+4RIv0E0YtaUFoOsQoP9vxv/f8v///v7/tmL4jABzzwBA6ABD5wBC5gU11zYcupUGoekvrf+u3///9+7/oDPvkABj1wBB6ABB5wBD5gIZtqIDnvMNn/92yf/s9///7tr/lBrnlABZ3ABC6ABD5wFq7DVr7DZJ6AlA5wBC5wBC5QYv0EwQrcEAmv7W7///5cf/jg3emQBS3wBM6A3R+cH0/vHH+LOC71ZO6A8+4RQiwX8FoOzD5///3bb/iwfYnABO4gBV6Rnj+9n7/vnP+b6A71NK6Akw0UcMqNLF6P//2Kv/iQPTngBL4wBZ6h7o/OD5/vbA96pp7DM22DALp9Q9sv/r9///1aX/iAHQoABK4wBb6iHq/OPr/OR/71EnxmwGnP+14v//iQHq/OLn/N567kslxXG44//z/u+19ptj6ys11zcKptlEtf/u+P//3rf1/vFz7UBG5wRC5gIuz1EKptgqqv/L6///5cj/jg7fmABT3wBM6Azu/ei49p9z7UFI6Ac83xofvYoEnvE4sP/L6v//7tv/lRtl6y9F5wNB5AkszVcOqssBm/9Uu//d8v//+PD/oTbwkAAy1EAWs60CnfcSof+Czf//t2X4iwB0zgBB5QgYtqIEn+85sf/+////27H/jAiOwQA83xkszFkVsrEEnvAWo/96yv//+/f/vnT/jw7/iAKxrwc73h0dvJABm/sKnv9Vu////Pj/5Mb/16nU2LgerNsAm/gLnv9NuP+z4f/3/P/6/v9ow/8apP9ev//1+//o9v9xxv8urP9Ruv+U1P/7/v/9/v/6/f/ikpJ0AAAB9klEQVQ4y2NgoCNgZGJmwSfPysbOzsHJxY1LnoeXj5+fj19AUEgYi6yIqJi4hCQ/v5QUP5+0jKwcury8gqKSsoqqmroGUIkUv6aWtg6qAl09fQNDI2NjE1Mzc7ASC0srZHlrGyUDWzt7BwcHY0cnZxeQRfyubkiGuHvo63t6eTv4+ACV+Dr5+YOUBAQGwRUEh+jrh4aFR0RGRcfEOhjHxSckAu2R0kqCKUhOMdBPTfNJz8jMys4BKcnNywcZ4loAVVBYZKBfXOJTWsbAUF5RWQW0yKG6BqSCvRaioK7eQL+h0aepGcRpaW0Duba9A6iCr7MLrKC7x0C/t8+nfwJE/cRJIMdOBjljylSIgmkQBdMhCmbMBCmYBVIgPRsSTshWzJk7LxYoP38ByIqFi8AKFiMcuaR16TIfB+PlK1aCHLlqNcTMNWsN9Net99lQsXHT5i0g47du2w6S37ET6s1duyEBtWfe3hig9L79B0DxcfDQYVhAHTmqZHAMFtSOx0+cBGk/dRopXZxRMjh7DhxZ549fuAiSlro0+zJSdF65qm9wzcjY4fqNm7fA0X37DhNKerh77/6Dh4/iH3c8AUs/fVZ7mQEVPH/x8tXrN5Ak9/bd+w/YEu3HT6BEK/X5y+yvOJL1t+8/fvz8lfQbd8b4ExT0l2FAAAD+665yJFN1AAAAAABJRU5ErkJggg==\" data-n=\"qqvideo-hot-favicon\"/></svg>"};
export const permissions = {"cookies": [{"id": "account_0", "origin": "https://h5vv6.video.qq.com", "path_prefix": "/", "names": ["vqq_openid", "vqq_appid", "vqq_access_token", "vqq_vuserid", "vqq_vusession", "vqq_session"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};
export const config_schema = {"type": "object", "additionalProperties": false, "properties": {"cookie": {"type": "string", "writeOnly": true, "title": "平台 Cookie", "description": "可选；仅用于官方页面和元数据接口，不返回或发送到媒体 CDN"}}};

function preview(value, duration) {
  if (value == null || value === false || value === 0 || value === "0" || value === "") return false;
  const seconds = Number(value);
  return !Number.isFinite(seconds) || seconds <= 0 || !duration || seconds < duration - 1;
}
class Extractor extends GetScript {
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url, ["v.qq.com", "www.v.qq.com"]);
      const match = /^\/x\/cover\/([A-Za-z0-9]{5,32})(?:\/([A-Za-z0-9]{5,32}))?\.html$/.exec(input.pathname) || /^\/detail\/[A-Za-z0-9]\/([A-Za-z0-9]{5,32})\.html$/.exec(input.pathname);
      const page = /^\/x\/page\/([A-Za-z0-9]{5,32})\.html$/.exec(input.pathname);
      if (!match && !page) get.fail("需要腾讯视频剧集或单集链接", "INVALID_PARAMETER");
      const cid = match?.[1] || "", id = match?.[2] || page?.[1], link = "https://v.qq.com" + input.pathname;
      const html = await get.request(ctx, link), root = get.document(html);
      if (!id) {
        const metadata = get.unwrap(await new VqqSeriesRSS().fetch({ ...ctx, params: { cover_id: cid } }));
        return Result.Ok(get.collection("tencent", "series:" + cid, metadata.title.replace(/ · 剧集更新$/, ""), link, [...metadata.items].reverse().map((row, index) => ({ id: row.id, title: row.title, url: row.link, order: index + 1 })), { subtype: "series", image: metadata.image || "", description: metadata.description || "" }));
      }
      const guid = get.uuid().replace(/-/g, "").slice(0, 16), timestamp = Math.floor(Date.now() / 1000);
      const text = id + "|" + timestamp + "|mg3c3b04ba|3.5.57|" + guid + "|10901|" + link.slice(0, 48) + "|" + get.user_agent.toLowerCase().slice(0, 48) + "||Mozilla|Netscape|Windows x86_64|00|";
      const payload = "|" + [...text].reduce((sum, char) => sum + char.charCodeAt(0), 0) + "|" + text;
      const ckey = await get.crypto("aes-cbc-encrypt", { key: "4f6bdaa39e2f8cb07f5e722d9edef314", iv: "01504af356e619cf2e42bba68c3f70f9", text: payload, space_padding: true });
      const params = { vid: id, cid, cKey: ckey.toUpperCase(), encryptVer: "8.1", spcaptiontype: "0", sphls: "2", dtype: "3", defn: "hd", spsrt: "2", sphttps: "1", otype: "json", spwm: "1", hevclv: "0", drm: "40", spvideo: "4", spsfrhdr: "100",
        host: "v.qq.com", referer: "v.qq.com", ehost: link, appVer: "3.5.57", platform: "10901", guid, flowid: get.uuid().replace(/-/g, "") };
      const cookie = String(ctx.config.cookie || "");
      if (cookie) {
        const cookies = Object.fromEntries(cookie.split(";").map(part => part.trim().split(/=(.*)/s).slice(0, 2)));
        params.logintoken = JSON.stringify({ main_login: "qq", ...Object.fromEntries(["openid", "appid", "access_token", "vuserid", "vusession"].map(name => [name, cookies["vqq_" + name] || ""])) });
      }
      const raw = await get.request(ctx, "https://h5vv6.video.qq.com/getvinfo?" + get.query(params), { headers: { ...get.headers(link), ...(cookie ? { Cookie: cookie } : {}) } });
      const data = get.parse_json(raw.trim().replace(/^QZOutputJson\s*=\s*/, "").replace(/;\s*$/, ""));
      const row = data.vl?.vi?.[0];
      if (data.s && data.s !== "o" || data.vl?.vi?.length !== 1 || String(row?.vid) !== id || !Number(row.td)) get.fail("腾讯视频没有返回匹配的完整片源，请检查账号权限");
      const duration = Number(row.td);
      if (preview(data.preview, duration) || preview(row.preview, duration) || Number(row.drm || 0) !== 0) get.fail("腾讯视频仅返回试看或不支持的 DRM 片源");
      let selected, last_error;
      for (const entry of row.ul?.ui || []) {
        const target = entry.url + (entry.hls?.pt || entry.hls?.pname || "");
        if (!/\.m3u8(?:[?#]|$)/.test(target)) continue;
        try { selected = await get.hls(ctx, target, "hls", duration, link); break; } catch (error) { last_error = error; }
      }
      if (!selected) throw last_error || new Error("腾讯视频缺少完整 HLS 地址");
      for (const item of selected.items) {
        item.metadata = { ...item.metadata, http_range_bytes: 8183 };
        if (!item.has_video) continue; item.width = Number(row.vw) || null; item.height = Number(row.vh) || null; item.codecs = String(row.hevc) === "1" ? "hevc" : "h264"; }
      return Result.Ok(get.media_result("tencent", id, row.ti || get.meta(root, "og:title") || utils.field(root, "title"), link, selected.items, { duration, image: get.absolute(get.meta(root, "og:image"), link),
        manifests: selected.manifests, subtype: cid ? "episode" : "long_video", metadata: { cid, vid: id } }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/vqq/get", name: "腾讯视频内容提取", url: "v.qq.com", maintainers: ["findrss"],
  example: "/vqq/get?url=https%3A%2F%2Fv.qq.com%2Fx%2Fcover%2Fmzc002001w361jz.html",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/vqq，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
