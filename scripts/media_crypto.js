import assert from "node:assert/strict";
import { createDecipheriv } from "node:crypto";

// ISAAC64 与 pkg/scraper/wxchannels/decrypt.go 相同，64 位运算必须逐步截断。
export function wechat_prefix(bytes, seed, limit = 131072) {
  assert.ok(/^\d{1,20}$/.test(seed) && BigInt(seed) <= 0xffffffffffffffffn && limit === 131072, "视频号加密参数无效");
  const wrap = value => BigInt.asUintN(64, value);
  let a, b, c, d, e, f, g, h;
  a = b = c = d = e = f = g = h = 0x9e3779b97f4a7c13n;
  const mix = () => {
    a = wrap(a - e); f ^= h >> 9n; h = wrap(h + a);
    b = wrap(b - f); g = wrap(g ^ a << 9n); a = wrap(a + b);
    c = wrap(c - g); h ^= b >> 23n; b = wrap(b + c);
    d = wrap(d - h); a = wrap(a ^ c << 15n); c = wrap(c + d);
    e = wrap(e - a); b ^= d >> 14n; d = wrap(d + e);
    f = wrap(f - b); c = wrap(c ^ e << 20n); e = wrap(e + f);
    g = wrap(g - c); d ^= f >> 17n; f = wrap(f + g);
    h = wrap(h - d); e = wrap(e ^ g << 14n); g = wrap(g + h);
  };
  for (let i = 0; i < 4; i++) mix();
  const memory = new Array(256).fill(0n), results = new Array(256).fill(0n);
  results[0] = BigInt(seed);
  for (const input of [results, memory]) for (let i = 0; i < 256; i += 8) {
    a = wrap(a + input[i]); b = wrap(b + input[i + 1]); c = wrap(c + input[i + 2]); d = wrap(d + input[i + 3]);
    e = wrap(e + input[i + 4]); f = wrap(f + input[i + 5]); g = wrap(g + input[i + 6]); h = wrap(h + input[i + 7]);
    mix(); memory.splice(i, 8, a, b, c, d, e, f, g, h);
  }
  let aa = 0n, bb = 0n, cc = 0n, count = 0;
  const generate = () => {
    cc = wrap(cc + 1n); bb = wrap(bb + cc);
    for (let i = 0; i < 256; i++) {
      aa = wrap(i % 4 === 0 ? ~(aa ^ aa << 21n) : i % 4 === 1 ? aa ^ aa >> 5n : i % 4 === 2 ? aa ^ aa << 12n : aa ^ aa >> 33n);
      aa = wrap(aa + memory[(i + 128) % 256]);
      const x = memory[i], y = wrap(memory[Number(x >> 3n & 255n)] + aa + bb);
      memory[i] = y; bb = wrap(memory[Number(y >> 11n & 255n)] + x); results[i] = bb;
    }
    count = 256;
  };
  const output = Buffer.from(bytes);
  for (let offset = 0; offset < Math.min(output.length, limit); offset += 8) {
    if (!count) generate();
    const random = results[--count];
    for (let i = 0; i < 8 && offset + i < Math.min(output.length, limit); i++) output[offset + i] ^= Number(random >> BigInt((7 - i) * 8) & 255n);
  }
  return output;
}

export function decrypt_prefix(bytes, encryption, key) {
  if (!encryption) return Buffer.from(bytes);
  if (encryption.type === "wechat-isaac64") return wechat_prefix(bytes, encryption.seed, encryption.limit);
  if (encryption.type === "aes-gcm") {
    const secret = Buffer.from(encryption.key, "base64"), nonce = Buffer.from(encryption.nonce, "base64");
    assert.ok([16, 24, 32].includes(secret.length) && nonce.length > 0 && nonce.length <= 32 && bytes.length > 16, "AES-GCM 参数无效");
    const decipher = createDecipheriv("aes-" + secret.length * 8 + "-gcm", secret, nonce);
    decipher.setAuthTag(bytes.subarray(-16));
    return Buffer.concat([decipher.update(bytes.subarray(0, -16)), decipher.final()]);
  }
  if (encryption.type === "aes-128-cbc") {
    assert.ok(key?.length === 16 && /^[a-f0-9]{32}$/i.test(encryption.iv), "HLS 密钥或 IV 无效");
    const decipher = createDecipheriv("aes-128-cbc", key, Buffer.from(encryption.iv, "hex"));
    decipher.setAutoPadding(false);
    return Buffer.concat([decipher.update(bytes.subarray(0, bytes.length - bytes.length % 16)), decipher.final()]);
  }
  assert.equal(encryption.type, "mp4-cenc", "不支持的加密方式");
  return Buffer.from(bytes);
}
