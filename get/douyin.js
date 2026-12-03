import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "抖音", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 512 512\" data-n=\"douyin-platform-icon\"><rect width=\"512\" height=\"512\" rx=\"15%\" data-n=\"douyin-icon-rect-1\" /><defs data-n=\"douyin-icon-defs-2\"><path id=\"douyin-note\" d=\"M219 200a117 117 0 1 0 101 115v-128a150 150 0 0 0 88 28v-63a88 88 0 0 1-88-88h-64v252a54 54 0 1 1-37-51z\" data-n=\"douyin-icon-path-3\" /></defs><use href=\"#douyin-note\" fill=\"#ff0050\" x=\"18\" y=\"15\" data-n=\"douyin-icon-use-4\" /><use href=\"#douyin-note\" fill=\"#00faf0\" x=\"-10\" data-n=\"douyin-icon-use-5\" /><use href=\"#douyin-note\" fill=\"#fff\" x=\"4\" y=\"7\" data-n=\"douyin-icon-use-6\" /></svg>"};
export const permissions = {"cookies": [{"id": "account_0", "origin": "https://www.douyin.com", "path_prefix": "/", "names": ["UIFID", "UIFID_TEMP", "sessionid", "sessionid_ss", "sid_guard", "sid_tt", "uid_tt", "ttwid", "msToken", "__ac_nonce", "__ac_signature"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};

class Extractor extends GetScript {
  async reflow(ctx, id, html, state) {
    const root = get.document(html), page = Object.entries(state?.loaderData || {}).find(([key, value]) => /(?:video|slides).*\/page$/.test(key) && value)?.[1] || {};
    const attr = (element_id, name) => utils.attribute(root, "#" + element_id, name.toLowerCase());
    const candidates = [...new Set([attr("douyin_reflow_webId", "webId"), page.webId, page.commonContext?.webId].map(String).filter(value => /^\d{16,24}$/.test(value)))];
    let config = {};
    try { config = get.parse_json(attr("douyin_reflow_tcc", "tccconfig") || "{}").token_encry_cooperation || {}; } catch {}
    for (const web_id of candidates) {
      let token_id = config.fe_key || "douyin_reflow_token";
      if (Number(web_id.slice(-3)) < Number(config.new_fe_key_ratio || 0)) token_id = config.new_fe_key || token_id;
      const token = attr(token_id, "xsstoken") || attr("douyin_reflow_token", "xsstoken");
      if (!token) continue;
      const key = [...web_id.slice(0, 16)].map(char => char.charCodeAt(0).toString(16)).join("");
      const encrypted = await get.crypto("aes-cbc-encrypt", { text: token, key, iv: key, encoding: "base64" });
      const query = page.query || {}, referer = "https://www.iesdouyin.com/share/video/" + id + "/";
      const values = { reflow_source: "reflow_page", web_id, device_id: web_id, aid: query.from_aid || "1128", use_new_select_scope: page.abParams?.select_pool_data?.use_new_select_scope || 0, item_ids: id, reflow_id: encrypted };
      for (const name of ["aweme_type", "share_scene", "share_token", "scene_from"]) if (query[name] != null) values[name] = query[name];
      if (query.did) values.from_did = query.did;
      const ip = attr("douyin_reflow_webId", "usercip"); if (ip) values.user_cip = ip;
      const response = await get.json(ctx, "https://www.iesdouyin.com/web/api/v2/aweme/iteminfo/?" + get.query(values), { session: true, headers: { ...get.headers(referer), "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1" } });
      const aweme = response.item_list?.find(row => String(row.aweme_id) === id);
      if (response.status_code === 0 && aweme) return aweme;
    }
    get.fail("抖音分享页未返回匹配作品的播放信息");
  }
  async fetch(ctx) {
    try {
      const input = get.url(get.share_url(ctx.query.url), ["www.douyin.com", "douyin.com", "www-hj.douyin.com", "v.douyin.com", "www.iesdouyin.com", "iesdouyin.com"]);
      const match = /^\/(?:video|note|share\/(?:video|slides))\/(\d+)\/?$/.exec(input.pathname);
      if (!match && input.hostname !== "v.douyin.com") get.fail("需要抖音作品或分享短链接", "INVALID_PARAMETER");
      const requested_id = match?.[1];
      const received = await get.request(ctx, input.href, requested_id ? { session: true } : { include_headers: true, session: true });
      let html = typeof received === "string" ? received : received.text;
      const final = received.url ? get.url(received.url, ["www.douyin.com", "douyin.com", "www-hj.douyin.com", "v.douyin.com", "www.iesdouyin.com", "iesdouyin.com"]) : input;
      let data = get.embedded(html, /(?:window\.)?_ROUTER_DATA\s*=/, true);
      let aweme = get.walk(data, row => row.aweme_id != null && (row.video || row.images || row.image_post_info))[0];
      const id = requested_id || /\/(?:video|note|slides)\/(\d+)/.exec(final.pathname)?.[1] || final.params.modal_id || String(aweme?.aweme_id || (get.walk(data, row => row.itemId || row.item_id)[0]?.itemId || get.walk(data, row => row.item_id)[0]?.item_id) || /(?:video|note|slides)\/(\d+)/.exec(html)?.[1] || "");
      if (!/^\d+$/.test(id)) get.fail("抖音分享页缺少作品 ID");
      if (!aweme) {
        try {
          html = await get.request(ctx, "https://www.iesdouyin.com/share/video/" + id + "/", { session: true, headers: { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148" } });
          data = get.embedded(html, /(?:window\.)?_ROUTER_DATA\s*=/, true);
          aweme = get.walk(data, row => String(row.aweme_id) === id && (row.video || row.images))[0];
        } catch (error) { ctx.log("抖音移动页读取失败", error.message); }
      }
      if (!aweme) {
        try { aweme = await this.reflow(ctx, id, html, data); }
        catch (error) { ctx.log("抖音分享接口失败", error.message); }
      }
      if (!aweme) {
        const response = await get.json(ctx, "https://www.douyin.com/aweme/v1/web/aweme/detail/?" + get.query({ device_platform: "webapp", aid: 6383, channel: "channel_pc_web", aweme_id: id, pc_client_type: 1, version_code: "290100", version_name: "29.1.0", cookie_enabled: "true", browser_language: "zh-CN", browser_platform: "Win32", browser_name: "Chrome", browser_version: "142.0.0.0", os_name: "Windows", os_version: "10" }), { douyin_sign: true });
        if (response.status_code !== 0) get.fail("抖音作品接口拒绝访问：" + (response.status_msg || response.status_code));
        aweme = response.aweme_detail;
      }
      if (String(aweme?.aweme_id) !== id) get.fail("抖音页面作品身份不匹配");
      const link = "https://www.douyin.com/" + (aweme.images?.length ? "note/" : "video/") + id;
      const items = [], groups = [], photos = aweme.images || aweme.image_post_info?.images || [];
      for (const [index, photo] of photos.entries()) {
        items.push(get.image(photo.display_image || photo, "image-" + index, link));
        const motion = get.video(photo.video?.play_addr || photo.live_photo?.play_addr, "motion-" + index, link);
        if (motion) { items.push(motion); groups.push({ id: "motion-" + index, asset_keys: [motion.id] }); }
      }
      if (!photos.length) {
        const video = aweme.video || {}, variants = video.bit_rate || [];
        if (video.play_addr || video.play_addr_h264) variants.unshift({ play_addr: video.play_addr || video.play_addr_h264, gear_name: "default" });
        const seen = new Set();
        for (const [index, variant] of variants.entries()) {
          const item = get.video(variant.play_addr, "video-" + index, link, { quality: variant.gear_name || "", bitrate: Number(variant.bit_rate) || null });
          if (item && !seen.has(item.url)) { seen.add(item.url); items.push(item); }
        }
        if (!items.some(item => item?.has_video)) get.fail("抖音未返回可播放视频地址");
      }
      const result = get.media_result("douyin", id, aweme.preview_title || aweme.desc || aweme.author?.nickname + "的作品", link, items, {
        content_type: photos.length ? "album" : "video", description: aweme.desc || "", image: get.absolute(get.first_url(aweme.video?.cover || aweme.images?.[0]), link),
        duration: Number(aweme.video?.duration || 0) / 1000, publish_time: Number(aweme.create_time || 0) * 1000 || null,
        account: get.account(aweme.author, { id: "uid", name: "nickname", avatar: "avatar_larger", base: link, profile: aweme.author?.sec_uid ? "https://www.douyin.com/user/" + aweme.author.sec_uid : "" }), videos: groups,
      });
      for (const [index, image] of (result.album?.images || []).entries()) {
        const motion = items.find(item => item?.id === "motion-" + index);
        if (motion) image.image_type = "live_photo", image.live_photo = { url: motion.url, formats: [{ asset_key: motion.id, url: motion.url, size: null, duration_ms: null }] };
      }
      return Result.Ok(result);
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/douyin/get", name: "抖音内容提取", url: "www.douyin.com", maintainers: ["findrss"],
  example: "/douyin/get?url=https%3A%2F%2Fwww.douyin.com%2Fvideo%2F7665709251414971258",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/douyin，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
