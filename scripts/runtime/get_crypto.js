import { hongguo_signature, hongguo_registration, hongguo_decode } from "./hongguo_signing.js";
import youku_environment from "./youku_environment.js";
const hex_bytes = value => {
  if (typeof value !== "string" || !/^(?:[0-9a-f]{2})+$/i.test(value)) throw new Error("密钥或 IV 必须为十六进制字节");
  return Uint8Array.from(value.match(/../g), byte => parseInt(byte, 16));
};
const hex = value => Array.from(new Uint8Array(value), byte => byte.toString(16).padStart(2, "0")).join("");

export async function get_crypto(operation, value, load_quickjs) {
  if (operation === "youku-ckey") {
    if (typeof value.script !== "string" || !value.script.length || value.script.length > 1024 * 1024
      || !/^https:\/\/g\.alicdn\.com\/AWSC\/uab\/\d+(?:\.\d+){1,3}\/collina\.js$/.test(value.sdk_url || "")
      || !/^https:\/\/v\.youku\.com\/v_show\/id_X[A-Za-z0-9=_-]+\.html$/.test(value.page || "")
      || typeof value.cookie !== "string" || value.cookie.length > 16384 || /[\r\n]/.test(value.cookie)) throw new Error("优酷签名参数或官方 SDK 地址无效");
    const quickjs = await load_quickjs(), runtime = quickjs.newRuntime(), vm = runtime.newContext();
    const deadline = Date.now() + 10000;
    runtime.setMemoryLimit(64 * 1024 * 1024); runtime.setMaxStackSize(1024 * 1024);
    runtime.setInterruptHandler(() => Date.now() > deadline);
    const evaluate = code => {
      const result = vm.evalCode(code);
      if (result.error) { result.error.dispose(); throw new Error("优酷官方签名模块执行失败或超时"); }
      try { return vm.dump(result.value); } finally { result.value.dispose(); }
    };
    try {
      evaluate("var __youku_input=" + JSON.stringify({ page: value.page, cookie: value.cookie, user_agent: value.user_agent || "Mozilla/5.0" }) + ";\n" + youku_environment);
      evaluate(value.script);
      const ckey = evaluate("__youku_uab && __youku_uab.getUA()");
      if (typeof ckey !== "string" || ckey.length < 16 || ckey.length > 65536 || ckey.includes("defaultUA")) throw new Error("优酷签名模块没有返回有效 ckey");
      return ckey;
    } finally { vm.dispose(); runtime.dispose(); }
  }
  if (operation === "hongguo-registration") return hongguo_registration();
  if (operation === "hongguo-sign") {
    if (!["api5-normal-sinfonlineb.fqnovel.com", "api5-normal-hl.fqnovel.com"].includes(value.host)
      || typeof value.body !== "string" || value.body.length > 65536 || !/^\d{1,30}$/.test(value.identity?.device_id || "")
      || !/^\d{1,30}$/.test(value.identity?.iid || "") || !/^[a-f0-9-]{36}$/.test(value.identity?.cdid || "")) throw new Error("红果签名参数无效");
    return hongguo_signature(value.body, value.identity, value.host);
  }
  if (operation === "hongguo-decode") {
    if ([value.url, value.seed || "", value.spade || ""].some(text => typeof text !== "string" || text.length > 16384)) throw new Error("红果 Spade 参数无效");
    return hongguo_decode(value);
  }
  if (operation === "aes-cbc-encrypt") {
    if (typeof value.text !== "string" || value.text.length > 262144) throw new Error("AES 输入过大或无效");
    const iv = hex_bytes(value.iv), bytes = new TextEncoder().encode(value.text);
    const key = await crypto.subtle.importKey("raw", hex_bytes(value.key), "AES-CBC", false, ["encrypt"]);
    const input = value.space_padding ? new Uint8Array(Math.ceil(bytes.length / 16) * 16).fill(32) : bytes;
    if (value.space_padding) input.set(bytes);
    const encrypted = await crypto.subtle.encrypt({ name: "AES-CBC", iv }, key, input);
    const result = value.space_padding ? encrypted.slice(0, -16) : encrypted;
    return value.encoding === "base64" ? btoa(String.fromCharCode(...new Uint8Array(result))) : hex(result);
  }
  if (["SHA-256", "SHA-1"].includes(operation)) {
    if (typeof value.text !== "string" || value.text.length > 262144) throw new Error("摘要输入过大或无效");
    return hex(await crypto.subtle.digest(operation, new TextEncoder().encode(value.text)));
  }
  throw new Error("不支持的 Get 加密操作");
}
