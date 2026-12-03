import assert from "node:assert/strict";
import test from "node:test";
import { createCipheriv } from "node:crypto";
import { get_crypto } from "../scripts/runtime/get_crypto.js";
import { run_get } from "./support/get_runtime.js";
import { compile_script_module, execute_script } from "findrss-worker/server/infra/script_sandbox.js";

test("腾讯 AES cKey 使用空格填充，摘要与标准库向量一致",async()=>{
 const key="4f6bdaa39e2f8cb07f5e722d9edef314",iv="01504af356e619cf2e42bba68c3f70f9",text="|中文|123|";
 const bytes=Buffer.from(text),padded=Buffer.alloc(Math.ceil(bytes.length/16)*16,32);bytes.copy(padded);
 const cipher=createCipheriv("aes-128-cbc",Buffer.from(key,"hex"),Buffer.from(iv,"hex"));cipher.setAutoPadding(false);
 assert.equal(await get_crypto("aes-cbc-encrypt",{key,iv,text,space_padding:true}),Buffer.concat([cipher.update(padded),cipher.final()]).toString("hex"));
 assert.equal(await get_crypto("SHA-256",{text:"abc"}),"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
 await assert.rejects(get_crypto("hongguo-sign",{host:"evil.example",body:"{}",identity:{}}),/参数无效/);
 await assert.rejects(get_crypto("youku-ckey",{sdk_url:"https://evil.example/a.js",script:"evil"}),/地址无效/);
});

test("优酷 SDK 在独立 QuickJS 中运行，无法接触 Node 进程或网络",async()=>{
 const spec={script:'var __youku_uab={getUA:()=>[typeof process,typeof require,typeof fetch].join("-")}',sdk_url:"https://g.alicdn.com/AWSC/uab/1.2.3/collina.js",page:"https://v.youku.com/v_show/id_XMTIzNDU=.html",cookie:""};
 const source=`import {get} from "@findrss/get";export const kind="get",version="1.0.0",platform={name:"Test",icon:""};export const route={path:"/test",name:"Test",async handler(){return Result.Ok({kind:"get",...get.article("test","1","Title","https://example.com/","<p>body</p>"),metadata:{ckey:await get.crypto("youku-ckey",${JSON.stringify(spec)})}})}};`;
 const compiled=await compile_script_module(source);assert.equal(compiled.error,"");
 const value=JSON.parse((await execute_script(source,compiled.metadata,null,{query:{},params:{}})).output);
 assert.equal(value.content.metadata.ckey,"undefined-undefined-undefined");
});

test("网页归档保留原始 DOM，正文移除脚本；浏览器访问验证回退也可用于章节",async()=>{
 const html='<html><title>归档</title><body><p>正文</p><script>untrusted()</script></body></html>';
 const value=await run_get("singlefile","https://example.com/",()=>assert.fail("只通过浏览器读取"),{}, {env:{BROWSER_ENABLED:true},navigate:async(url)=>{assert.equal(url,"https://example.com/");return {html};}});
 assert.equal(value.content_details[0].data.snapshot_html,html);assert.doesNotMatch(value.content_details[0].data.html,/script|untrusted/);
 const chapter=await run_get("69shuba","https://www.69shuba.com/book/123/456.html",async()=>new Response("denied",{status:403}),{}, {env:{BROWSER_ENABLED:true},navigate:async()=>({html:'<h1>第一章</h1><div class="txtnav">完整章节</div>'})});
 assert.match(chapter.content_details[0].data.text,/完整章节/);
});
