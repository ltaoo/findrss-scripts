import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "飞书文档", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#98a0ae\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" data-n=\"website-platform-icon\"><circle cx=\"12\" cy=\"12\" r=\"8.5\" data-n=\"website-icon-circle-1\" /><ellipse cx=\"12\" cy=\"12\" rx=\"3.6\" ry=\"8.5\" data-n=\"website-icon-ellipse-2\" /><path d=\"M3.7 9.4h16.6M3.7 14.6h16.6\" data-n=\"website-icon-path-3\" /></svg>"};
export const config_schema = {"type": "object", "additionalProperties": false, "properties": {"tenant_origin": {"type": "string", "title": "租户地址", "description": "需要登录时填写，例如 https://example.feishu.cn"}, "cookie": {"type": "string", "title": "租户 Cookie", "writeOnly": true, "description": "可选，仅向 tenant_origin 指定的租户发送，不返回到结果"}}};

class Extractor extends GetScript {
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url);
      if (!/^[A-Za-z0-9-]+\.(?:feishu\.cn|larksuite\.com|larkenterprise\.com)$/.test(input.hostname) || input.origin !== "https://" + input.hostname) get.fail("需要飞书或 Lark 租户的 HTTPS 文档链接", "INVALID_PARAMETER");
      const match = /^\/(docx|wiki)\/([A-Za-z0-9]+)\/?$/.exec(input.pathname);
      if (!match) get.fail("仅支持飞书 docx 文档和 wiki 文档节点", "INVALID_PARAMETER");
      if (ctx.config.cookie && ctx.config.tenant_origin !== input.origin) get.fail("Cookie 的 tenant_origin 必须与当前文档租户完全一致", "INVALID_PARAMETER");
      const headers = { ...get.headers(input.href), Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", ...(ctx.config.cookie ? { Cookie: ctx.config.cookie } : {}) };
      const request = (path, body) => get.json(ctx, input.origin + path, { session: true, headers: { ...headers, ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { method: "POST", body: JSON.stringify(body) } : {}) });
      let token = match[2], page_url = input.href, html = await get.request(ctx, page_url, { headers, session: true });
      const read_bootstrap = html => {
        const clientVars = get.embedded(html, /\bclientVars\s*:\s*Object\s*\(/, true);
        return clientVars ? { clientVars } : get.embedded(html, /window\.DATA\s*=/, true);
      };
      let bootstrap = read_bootstrap(html), vars = bootstrap?.clientVars;
      const meta_cache = get.embedded(html, /window\.metaCache\s*=\s*Object\s*\(/, true);
      if (meta_cache) headers["ccm-meta"] = JSON.stringify(Object.fromEntries(Object.entries(meta_cache).filter(([, value]) => value.encrypted && value.ttl > 0).map(([key, value]) => [key, value.encrypted])));
      if (match[1] === "wiki" && !vars?.data?.id) {
        const tree = await request("/space/api/wiki/v2/tree/get_info?token=" + token);
        const node = tree.data?.tree?.nodes?.[token];
        if (tree.code !== 0 || !node?.obj_token || !["docx", "22"].includes(String(node.obj_type))) get.fail("飞书 Wiki 未返回可访问的 docx 文档");
        token = node.obj_token; page_url = input.origin + "/docx/" + token;
        html = await get.request(ctx, page_url, { headers, session: true }); bootstrap = read_bootstrap(html); vars = bootstrap?.clientVars;
      }
      if (!vars?.data?.id) vars = await request("/space/api/docx/pages/client_vars?" + get.query({ id: token, mode: 7, limit: 100 }));
      if (vars.code !== 0 || !vars.data?.id || !vars.data.block_map) get.fail("飞书未返回文档内容，可能需要登录或文档权限");
      if (match[1] === "wiki") token = vars.data.id;
      const blocks = {}, order = [], queue = [], cursors = new Set();
      const append = data => {
        if (!data.block_map || typeof data.block_map !== "object") get.fail("飞书分页缺少 block_map");
        for (const [id, value] of Object.entries(data.block_map)) {
          const block = value.snapshot || value.data || value; blocks[id] = typeof block === "string" ? get.parse_json(block) : block;
        }
        for (const id of data.block_sequence || []) if (!order.includes(id)) order.push(id);
        queue.push(...(data.next_cursors || []));
      };
      append(vars.data);
      while (queue.length) {
        const cursor = String(queue.shift());
        if (!cursor || cursors.has(cursor) || cursors.size >= 1000) get.fail("飞书分页重复或超出限制");
        cursors.add(cursor);
        const page = await request("/space/api/docx/pages/client_vars?" + get.query({ id: token, mode: 7, limit: Math.max(100, vars.data.block_sequence?.length || 0), cursor }));
        if (page.code !== 0 || page.data?.id && page.data.id !== vars.data.id) get.fail("飞书分页身份或权限无效");
        append(page.data);
      }
      const text = block => {
        const values = block.text?.initialAttributedTexts?.text || {};
        return Object.keys(values).sort((a, b) => Number(a) - Number(b)).map(key => values[key]).join("");
      };
      const assets = new Map();
      for (const [id, block] of Object.entries(blocks)) {
        if (!["image", "file"].includes(block.type)) continue;
        const asset = block[block.type];
        if (!/^[A-Za-z0-9_-]+$/.test(asset?.token || "")) get.fail("飞书附件缺少合法 token");
        assets.set(asset.token, { ...asset, kind: block.type });
      }
      const image_assets = [...assets.values()].filter(asset => asset.kind === "image");
      for (let start = 0; start < image_assets.length; start += 100) {
        const batch = image_assets.slice(start, start + 100);
        const response = await request("/space/api/box/file/cdn_url/", batch.map(asset => ({ file_token: asset.token, policy: "near", width: Math.round(asset.width || 1920), height: Math.round(asset.height || 1080) })));
        if (response.code !== 0 || !Array.isArray(response.data)) get.fail("飞书图片地址解析失败");
        for (const asset of batch) {
          const image = response.data.find(row => row.file_token === asset.token && row.permitted);
          if (!image?.url || !get.absolute(image.url, page_url)) get.fail("飞书图片未授权或缺少下载地址");
          asset.url = get.absolute(image.url, page_url);
          if (String(image.cipher_type) === "1") {
            if (!image.secret || !image.nonce) get.fail("飞书加密图片缺少密钥或 nonce");
            asset.encryption = { type: "aes-gcm", key: image.secret, nonce: image.nonce };
          }
        }
      }
      const suffix = input.hostname.split(".").slice(-2).join("."), download_origin = "https://internal-api-drive-stream." + suffix;
      const file_queue = [...assets.values()].filter(asset => asset.kind === "file");
      await Promise.all(Array.from({ length: Math.min(6, file_queue.length) }, async () => {
        for (let asset; (asset = file_queue.shift()); ) {
        asset.url = download_origin + "/space/api/box/stream/download/all/" + asset.token + "/?" + get.query({ mount_point: "docx_file", mount_node_token: asset.token });
        if (asset.mimeType === "application/pdf" || /^(?:video|audio)\//.test(asset.mimeType || "")) {
          const info = await request("/space/api/box/file/info/", { file_token: asset.token, mount_point: "docx_file", mount_node_token: asset.token, option_params: ["preview_meta", "check_cipher"] });
          const preview = info.data?.preview_meta?.data || {};
          if (info.code === 0 && asset.mimeType === "application/pdf" && preview["9"]?.status === 0 && info.data.data_version) asset.url = download_origin + "/space/api/box/stream/download/preview/" + asset.token + "?" + get.query({ preview_type: 9, version: info.data.data_version, mount_point: "docx_file", mount_node_token: asset.token });
          const streams = preview["3"]?.content?.transcode_urls;
          if (streams && Object.values(streams).length) asset.url = streams["720p"] || streams["360p"] || Object.values(streams)[0];
        }
        asset.url = get.absolute(asset.url, page_url);
        }
      }));
      const active = new Set(), rendered = new Set();
      const render = (id, depth = 0) => {
        const block = blocks[id];
        if (!block || active.has(id) || depth > 64) get.fail("飞书块引用缺失、循环或嵌套过深");
        if (block.hidden) return "";
        active.add(id); rendered.add(id);
        let children = (block.children || []).map(child => render(child, depth + 1)).join("");
        const value = utils.escape_html(text(block)), type = block.type;
        let result = "";
        if (type === "page") result = '<article data-n="feishu-page">' + children + "</article>";
        else if (/^heading[1-6]$/.test(type)) { const tag = "h" + type.slice(-1); result = "<" + tag + ' data-n="feishu-heading">' + value + "</" + tag + ">" + children; }
        else if (type === "code") result = '<pre data-n="feishu-code"><code data-n="feishu-code-text">' + value + "</code></pre>" + children;
        else if (["ordered", "bullet", "todo"].includes(type)) { const tag = type === "ordered" ? "ol" : "ul"; result = "<" + tag + ' data-n="feishu-list"><li data-n="feishu-list-item">' + value + children + "</li></" + tag + ">"; }
        else if (type === "quote" || type === "callout") result = '<blockquote data-n="feishu-quote">' + value + children + "</blockquote>";
        else if (type === "image") { const asset = assets.get(block.image.token); result = '<img data-n="feishu-image" src="' + utils.escape_html(asset.url) + '" alt="' + utils.escape_html(asset.name || "") + '">'; }
        else if (type === "file") { const asset = assets.get(block.file.token); result = '<a data-n="feishu-file" href="' + utils.escape_html(asset.url) + '">' + utils.escape_html(asset.name || asset.token) + "</a>"; }
        else if (type === "table") {
          result = '<table data-n="feishu-table">' + (block.rows_id || []).map(row => '<tr data-n="feishu-table-row">' + (block.columns_id || []).map(column => {
            const cell = block.cell_set?.[row + column] || block.cell_set?.[row + "_" + column];
            return '<td data-n="feishu-table-cell">' + (cell?.block_id ? render(cell.block_id, depth + 1) : "") + "</td>";
          }).join("") + "</tr>").join("") + "</table>";
        } else if (type === "bookmark") result = '<a data-n="feishu-bookmark" href="' + utils.escape_html(get.absolute(block.bookmark?.url, page_url)) + '">' + utils.escape_html(block.bookmark?.title || block.bookmark?.url || "") + "</a>";
        else result = (value ? '<p data-n="feishu-text">' + value + "</p>" : "") + children;
        active.delete(id); return result;
      };
      let body = render(vars.data.id);
      if (!body) for (const id of order) if (!rendered.has(id)) body += render(id);
      const title = text(blocks[vars.data.id] || {}) || bootstrap?.meta?.title || "飞书文档";
      const result = get.article("feishu", token, title, input.href, body, { metadata: { document_url: page_url, block_count: Object.keys(blocks).length } });
      for (const item of result.items) {
        const asset = [...assets.values()].find(asset => asset.url === item.url);
        if (asset) { if (/^image\//.test(asset.mimeType || "")) item.type = asset.mimeType; item.width = Math.round(asset.width) || null; item.height = Math.round(asset.height) || null; item.metadata = { token: asset.token, ...(asset.encryption ? { encryption: asset.encryption } : {}) }; }
      }
      for (const asset of assets.values()) if (asset.kind === "file") result.items.push({ id: "file-" + asset.token, url: asset.url, type: asset.mimeType || "application/octet-stream", length: asset.size == null ? null : String(asset.size),
        headers: get.headers(page_url), metadata: { filename: asset.name || asset.token, requires_auth: true } });
      return Result.Ok(result);
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/feishu/get", name: "飞书文档", url: "feishu.cn", maintainers: ["findrss"],
  example: "/feishu/get?url=https%3A%2F%2Fgofurther.feishu.cn%2Fdocx%2FEnofdl25BotoVrxth8ec4rNBn5c",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 pkg/scraper/feishu，解析 docx / wiki、完整分块分页、图文、列表、代码及附件。加密图片保留 AES-GCM 下载参数；需要登录时配置限定租户的 Cookie，附件下载可能仍需同一账号权限。",
  handler: ctx => script.run(ctx),
};
