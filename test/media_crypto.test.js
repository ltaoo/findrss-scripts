import assert from "node:assert/strict";
import test from "node:test";
import { createCipheriv } from "node:crypto";
import { wechat_prefix } from "../scripts/media_crypto.js";
import { check_get_media } from "../scripts/media_checks.js";
import { normalize_get_result } from "findrss-worker/server/lib/script_output.js";
const mp4=Buffer.from("000000186674797069736f6d0000020069736f6d0000000000000000000000000000","hex");
const raw=(items,extra={})=>normalize_get_result({kind:"get",platform_id:"test",id:"1",title:"Test",link:"https://example.com/",items,...extra});
const respond=(body,type="application/octet-stream")=>new Response(body,{headers:{"Content-Type":type}});

test("ISAAC64 与 Go 参考实现跨轮次向量一致，种子不丢精度，最多解密 128KB",()=>{
 const data=wechat_prefix(Buffer.alloc(2100),"18446744073709551615");
 assert.equal(data.subarray(0,32).toString("hex"),"7c38fd3a2e7cd8ad64081892c82430f3a8eca8122a6f4607f6943b85ac39b6f0");
 assert.equal(data.subarray(2040).toString("hex"),"8a6d76ba7179bfdd5e47a600222f7310d8c88a61a443b22e09766a5a13641dc76c81857e2b2d2980ee76fea253cebe77dcffba93475b69cc9aee677a");
 assert.deepEqual(wechat_prefix(data,"18446744073709551615"),Buffer.alloc(2100));
 assert.ok(wechat_prefix(Buffer.alloc(140000),"1").subarray(131072).every(byte=>byte===0));
});

test("巡检解密视频号前缀与飞书 AES-GCM 图片，并验证认证标签",async()=>{
 const encryption={type:"wechat-isaac64",seed:"18446744073709551615",limit:131072};
 const [video]=await check_get_media(raw([{id:"v",url:"https://cdn.example/v",type:"video/mp4",metadata:{encryption}}]),{fetch_impl:async()=>respond(wechat_prefix(mp4,encryption.seed))});
 assert.equal(video.ok,true,JSON.stringify(video));assert.equal(video.validation,"decrypted_header");
 const key=Buffer.alloc(32,1),nonce=Buffer.alloc(12,2),cipher=createCipheriv("aes-256-gcm",key,nonce);
 const encrypted=Buffer.concat([cipher.update(Buffer.from("89504e470d0a1a0a","hex")),cipher.final(),cipher.getAuthTag()]);
 const value=raw([{id:"i",url:"https://cdn.example/i",type:"image/png",metadata:{encryption:{type:"aes-gcm",key:key.toString("base64"),nonce:nonce.toString("base64")}}}],{content_type:"album",album:{images:[{image_key:"i",sort_order:0,url:"https://cdn.example/i",image_type:"still"}]}});
 const [image]=await check_get_media(value,{fetch_impl:async(_,options)=>{assert.equal(options.headers.has("Range"),false);return respond(encrypted);}});
 assert.equal(image.ok,true,JSON.stringify(image));assert.equal(image.validation,"decrypted_header");
 encrypted[0]^=1;assert.equal((await check_get_media(value,{fetch_impl:async()=>respond(encrypted)}))[0].ok,false);
});

test("HLS AES-128 读取密钥并解密首段，不把密钥内容写入报告",async()=>{
 const key=Buffer.alloc(16,1),iv=Buffer.alloc(16);iv[15]=7;
 const cipher=createCipheriv("aes-128-cbc",key,iv),encrypted=Buffer.concat([cipher.update(mp4),cipher.final()]);
 const [result]=await check_get_media(raw([{id:"hls",url:"https://cdn.example/a.m3u8",type:"application/vnd.apple.mpegurl"}]),{fetch_impl:async url=>url.pathname.endsWith(".m3u8")
  ?respond('#EXTM3U\n#EXT-X-MEDIA-SEQUENCE:7\n#EXT-X-KEY:METHOD=AES-128,URI="key"\n#EXTINF:60,\nsegment.m4s\n#EXT-X-ENDLIST',"application/vnd.apple.mpegurl")
  :respond(url.pathname.endsWith("key")?key:encrypted)});
 assert.equal(result.ok,true,JSON.stringify(result));assert.equal(result.children[0].validation,"decrypted_header");
 assert.doesNotMatch(JSON.stringify(result),/01010101010101010101010101010101/);
});

test("附件验证 PDF/ZIP 文件头，内联清单记录分段抽样范围",async()=>{
 for(const [type,body] of [["application/pdf","%PDF-1.7\n"],["application/zip","PK\u0003\u0004archive"]]){
  const value=raw([{id:"file",url:"https://cdn.example/file",type}],{content_type:"file"});
  assert.equal((await check_get_media(value,{fetch_impl:async()=>respond(body,type)}))[0].ok,true);
  assert.equal((await check_get_media(value,{fetch_impl:async()=>respond("<html>login</html>",type)}))[0].ok,false);
 }
 const value=raw([1,2,3].map(index=>({id:"segment"+index,url:"https://cdn.example/"+index,type:"video/mp4",metadata:{manifest_id:"hls",segment:index,segments:3}})));
 const checked=await check_get_media(value,{fetch_impl:async()=>respond(mp4,"video/mp4")});
 assert.equal(checked.length,1);assert.deepEqual(checked[0].coverage,{manifest_id:"hls",sampled_segments:1,total_segments:3});
});

test("飞书加密转码图在通过 GCM 认证后按实际文件头校验，格式声明可以保留源图 MIME", async () => {
 const key=Buffer.alloc(32,1),nonce=Buffer.alloc(12,2);
 for(const plain of [Buffer.from("89504e470d0a1a0a","hex"),Buffer.from("invalid")]){
  const cipher=createCipheriv("aes-256-gcm",key,nonce),encrypted=Buffer.concat([cipher.update(plain),cipher.final(),cipher.getAuthTag()]);
  const value=raw([{id:"i",url:"https://cdn.example/i",type:"image/gif",metadata:{encryption:{type:"aes-gcm",key:key.toString("base64"),nonce:nonce.toString("base64")}}}],{content_type:"album",album:{images:[{image_key:"i",sort_order:0,url:"https://cdn.example/i",image_type:"still"}]}});
  const [result]=await check_get_media(value,{fetch_impl:async()=>respond(encrypted)});
  assert.equal(result.ok,plain[0]===137);
  if(result.ok)assert.equal(result.detected_content_type,"image/png");
 }
});
