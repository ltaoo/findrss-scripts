// 仅保存本次执行由上游设置的 Cookie；现有账号 Cookie 仍由权限句柄提供。
const roots = ["feishu.cn", "larksuite.com", "larkenterprise.com", "douyin.com", "iesdouyin.com", "kuaishou.com", "chenzhongtech.com", "quark.cn", "uc.cn", "instagram.com", "weibo.com", "weibo.cn", "zhihu.com", "xiaohongshu.com", "xhslink.cn", "xhslink.com"];
export class ScriptHttpSession {
  cookies = new Map();
  constructor(cookie_header) { this.cookie_header = cookie_header; }
  capture(target, headers) {
    const values = headers.getSetCookie?.() || headers.getAll?.("Set-Cookie") || [];
    const root = roots.find(root => target.hostname === root || target.hostname.endsWith("." + root));
    for (const text of values) {
      if (text.length > 8192 || /[\r\n\0]/.test(text)) continue;
      const [pair, ...parts] = text.split(";"), index = pair.indexOf("=");
      if (index <= 0) continue;
      const name = pair.slice(0, index).trim(), value = pair.slice(index + 1).trim();
      if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name)) continue;
      const attrs = Object.fromEntries(parts.map(part => { const at = part.indexOf("="); return [part.slice(0, at < 0 ? undefined : at).trim().toLowerCase(), at < 0 ? true : part.slice(at + 1).trim()]; }));
      const domain = typeof attrs.domain === "string" ? attrs.domain.replace(/^\./, "").toLowerCase() : target.hostname;
      if (domain.endsWith(".") || !(target.hostname === domain || target.hostname.endsWith("." + domain))
        || domain !== target.hostname && (!root || domain !== root && !domain.endsWith("." + root))) continue;
      const path = typeof attrs.path === "string" && attrs.path.startsWith("/") ? attrs.path : target.pathname.slice(0, target.pathname.lastIndexOf("/")) || "/";
      const expirationDate = /^-?\d+$/.test(attrs["max-age"] || "") ? Date.now() / 1000 + Number(attrs["max-age"])
        : attrs.expires ? Date.parse(attrs.expires) / 1000 : 0;
      if (!Number.isFinite(expirationDate)) continue;
      const key = JSON.stringify([domain, path, name]);
      if (expirationDate && expirationDate <= Date.now() / 1000) { this.cookies.delete(key); continue; }
      if (!this.cookies.has(key) && this.cookies.size >= 128) throw new Error("上游会话 Cookie 数量超过限制");
      this.cookies.set(key, { name, value, domain, path, expirationDate, secure: attrs.secure === true, hostOnly: !attrs.domain });
    }
  }
  header(target, granted = "") {
    const session = this.cookie_header([...this.cookies.values()], target);
    const values = new Map([...session.split(";"), ...granted.split(";")].filter(part => part.includes("=")).map(part => {
      const at = part.indexOf("="); return [part.slice(0, at).trim(), part.slice(at + 1).trim()];
    }));
    const header = [...values].map(([name, value]) => name + "=" + value).join("; ");
    if (header.length > 16384) throw new Error("上游会话 Cookie 请求头超过限制");
    return header;
  }
}
