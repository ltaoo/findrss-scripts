import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "芒果TV", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"mango-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAERlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAIKADAAQAAAABAAAAIAAAAACshmLzAAAEhklEQVRYCbWXa4hVVRTHvZXjlGlZU1FGhaKVhRWZvaQakSLSghT6kkhiSX60wCgiqA99S6y+TfSCMih6KBhGpOMrylDJonJq0pmK1HLSdCofTb/fmb1O2zsP7F77w+/utffZZ+111n6ccytDMvXMKSoVfsfAVLgWTodu2ARroA1+hyGVV/ytTw5WKA3uYHPhARgLJ0GoB+NX2AqrYQN8AbvhSK3BFAGkwc/F0WKYBSdCqAtjC/jko2Ei2Pdv2A6fQGsqv6c8AMecnUoafBj3PAMLvDnTR9hPwkZwGhrgPLgCmuFGuASGg4FGdtZjm51dMGh2IoDpdHwDdBTajGE22qvTm62V07g+HqaAwUwCAzQ7O8DsrE5lv9kxAOf5JbgXQjqYDy+kBqfqUnCQI/A5tME+cG2ooeDUXAX9ZceMtMKH4Po57IM5uDddA7lM3bqswXlfCgbhgL/BN6BD+5nyLhx28EAd2MvA7IwDg47sPIZ9N0yDn6EIwJSdaSXTQWznPDQTw8FVBUbBdYmHKBfDIgbvSdMVQW6kzfXzPER2vOZuKmQGdHZyb3XA36YBr/Q+xAyuPws/VPdLAR2mvTNxVBcDqEWuA58k7jfV0+BlOEpkQJm168G19TXshSJbJ2DUop3c9HF2o+eGc9uYBswuFaYZXAIfwEp4GibYt9YA/sTB22AZck1MiIplFswdVK+EETAZFsFz0FRrAN7nVvoKQmdhmIV8YKsu8HkQ0+XiPgRXw+X1BPATDt6BXLdTOTtvwHZt+NSh5RhuwQZorDUAnbkIV0C5pbAvgykQWTgVczYMtQ0Z9GvgIi5UTwAuvK2wttdV8TuM35kQAzZjS8iAv4Ry3NKIHv+x9MB6C9znIQccDwZzP5wCyky9CH9ZCdUbgH7WwLfhkNIT71Zw398MofcxPgUzVypWZtlQg9HJPabW13LoHoybYGRq2Ef5KpRzn9r/nYtoqLF8j/scJDQJw1d8qBVjfVTy8nhMgf42wWeZY9Mc2e3GbgHLPjpeAezHsyejW7Na7pJVWWMjtmdAoWMNwJOrX6W3ndc85zuqOrk7lsL+rJ/fHp6a7obuSBN2H1WyFufwPvAsH0jtXHAt3AJ7wEOnDTz54mA6A3MOOEVd8KMB+IqsTt0o2i6CHaB0Mh/uhD9A56a9kE/Hi8cV/jjo0/k2a8UHaXopeSo+AVNBfQc7/Sb0+FwJoyGXh8aDcDAN4DUjLwLOUmp7H6VBDcaDaCIsgFngKamPhbDEDr4YOqE6APfyNmjBmSlVsY8baPNe/8jo0NT6DaiPkdAEHkjO9YUwDuwbcmG+bkUnHpHvgu/zXMOpPAV3gafYL3ABOD3ngwOeAx65ptcnNRizNJjaufgo7LZT/C/Q8Zsw2cb/SWZvAzySyuLfkxlQbp+HoQUuhnrlovZFdQhc7S44d4hp3wXlX7eKlbRgNP1scqU2gymulvtax36KefRqu4YOgA/h3t4OXrPuTvG66dYuB9ZWRQC9ZhmI83kD3AZOjdKhT+F60fFe8MPUJ3SBGphB9RnAtsH0DyLcJrCcrPk/AAAAAElFTkSuQmCC\" data-n=\"mango-hot-favicon\"/></svg>"};
export const permissions = {"cookies": [{"id": "account_0", "origin": "https://pcweb.api.mgtv.com", "path_prefix": "/", "names": ["HDCN", "MUID", "uuid", "vip_status", "login_token"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};
export const config_schema = {"type": "object", "additionalProperties": false, "properties": {"cookie": {"type": "string", "writeOnly": true, "title": "平台 Cookie", "description": "可选；仅用于官方页面和元数据接口，不返回或发送到媒体 CDN"}}};

class Extractor extends GetScript {
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url, ["www.mgtv.com", "mgtv.com"]), match = /^\/b\/(\d{1,20})\/(\d{1,20})\.html$/.exec(input.pathname);
      if (!match) get.fail("需要芒果 TV /b/<专辑>/<视频>.html 链接", "INVALID_PARAMETER");
      const [, collection_id, id] = match, link = "https://www.mgtv.com" + input.pathname;
      await get.request(ctx, link);
      const did = get.uuid(), token = [...get.base64("did=" + did + "|pno=1030|ver=0.3.0301|clit=" + Math.floor(Date.now() / 1000)).replace(/\+/g, "_").replace(/\//g, "~").replace(/=/g, "-")].reverse().join("");
      const headers = { ...get.headers(link), ...(ctx.config.cookie ? { Cookie: ctx.config.cookie } : {}) };
      const response = await get.json(ctx, "https://pcweb.api.mgtv.com/player/video?" + get.query({ did, suuid: get.uuid(), cxid: "", tk2: token, type: "pch5", video_id: id, _support: "10000000", auth_mode: "", src: "", abroad: "" }), { headers });
      const data = response.data, info = data?.info;
      if (String(response.code) !== "200" || String(info?.video_id) !== id || info.collection_id && String(info.collection_id) !== collection_id || !Number(info.duration)) get.fail("芒果 TV 播放权限、视频身份或完整时长无效");
      if (data.drm?.drmType && !["0", "none"].includes(String(data.drm.drmType))) get.fail("芒果 TV 返回不支持的 DRM 片源");
      if (!data.atc?.pm2 || data.atc.pm2.length > 8192) get.fail("芒果 TV 缺少播放凭证");
      const source = await get.json(ctx, "https://pcweb.api.mgtv.com/player/getSource?" + get.query({ _support: "10000000", tk2: token, pm2: data.atc.pm2, video_id: id, type: "pch5", auth_mode: "", src: "", abroad: "" }), { headers });
      if (String(source.code) !== "200") get.fail("芒果 TV 片源未授权");
      const streams = [...(source.data?.stream || [])].filter(row => row.url && ["HLS", "HLS-TS"].includes(row.fileformat) && ["H264", "H265"].includes(row.videoFormat)).sort((a, b) => Number(b.filebitrate) - Number(a.filebitrate));
      let selected, selected_stream, last_error;
      for (const stream of streams) {
        for (const domain of source.data?.stream_domain || []) {
          if (!/(?:^|\.)(?:mgtv|hitv|hunantv)\.com$/.test(get.url(domain).hostname)) get.fail("芒果 TV 调度域名无效");
          try {
            const dispatch = await get.json(ctx, get.absolute(stream.url, domain), { headers: get.headers(link) });
            if (dispatch.status !== "ok" || !dispatch.info) get.fail("芒果 TV 调度未返回清单");
            selected = await get.hls(ctx, dispatch.info, "hls", Number(info.duration), link); selected_stream = stream; break;
          } catch (error) { last_error = error; }
        }
        if (selected) break;
      }
      if (!selected) throw last_error || new Error("芒果 TV 没有兼容且完整的片源");
      const result = get.media_result("mgtv", id, info.partName || info.title, link, selected.items, { description: info.desc || "", image: get.absolute(info.thumb, link), duration: Number(info.duration), manifests: selected.manifests,
        subtype: "episode", metadata: { collection_id, codec: selected_stream.videoFormat === "H265" ? "hevc" : "h264", bitrate: Number(selected_stream.filebitrate) || null } });
      return Result.Ok(result);
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/mgtv/get", name: "芒果TV内容提取", url: "www.mgtv.com", maintainers: ["findrss"],
  example: "/mgtv/get?url=https%3A%2F%2Fwww.mgtv.com%2Fb%2F914227%2F24771585.html",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/mgtv，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
