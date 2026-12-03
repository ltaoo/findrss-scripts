import assert from "node:assert/strict";
import test from "node:test";
import {createDecipheriv} from "node:crypto";
import {run_get} from "./support/get_runtime.js";

test("抖音无 SSR 详情时按页面 webId 和 token 调用 reflow iteminfo，分享文本也可输入",async()=>{
 const id="7665709251414971258",web_id="1234567890123456789",token="page-reflow-token";
 const result=await run_get("douyin","复制打开抖音 https://www.douyin.com/video/"+id+" 看看作品",async target=>{
  const url=new URL(target);
  if(url.pathname.includes("iteminfo")){
   assert.equal(url.searchParams.get("item_ids"),id);assert.equal(url.searchParams.get("web_id"),web_id);
   const key=Buffer.from(web_id.slice(0,16)),decipher=createDecipheriv("aes-128-cbc",key,key);
   assert.equal(Buffer.concat([decipher.update(Buffer.from(url.searchParams.get("reflow_id"),"base64")),decipher.final()]).toString(),token);
   return Response.json({status_code:0,item_list:[{aweme_id:id,desc:"作品",video:{play_addr:{url_list:["https://cdn.example/video.mp4"]}}}]});
  }
  return new Response(url.hostname==="www.douyin.com"?"page":'<i id="douyin_reflow_webId" webId="'+web_id+'"></i><i id="douyin_reflow_token" xsstoken="'+token+'"></i><script>window._ROUTER_DATA={"loaderData":{"video_(id)/page":{"itemId":"'+id+'"}}}</script>');
 });assert.equal(result.content.external_id,id);
});

test("快手和小红书短链使用最终页面身份，保留小红书 xsec_token",async()=>{
 const k=await run_get("kuaishou","分享 http://v.kuaishou.com/short 看视频",async target=>String(target).includes("v.kuaishou.com")?new Response(null,{status:302,headers:{Location:"https://www.kuaishou.com/short-video/abc"}}):new Response('<script>window.__APOLLO_STATE__={"defaultClient":{"VisionVideoDetailPhoto:abc":{"photoUrl":"https://cdn.example/v.mp4","caption":"快手"}}}</script>'));
 assert.equal(k.content.external_id,"abc");
 const id="6a5ec2da000000000f0126b7";
 const x=await run_get("xiaohongshu","https://xhslink.cn/o/short",async target=>String(target).includes("xhslink.cn")?new Response(null,{status:302,headers:{Location:"https://www.xiaohongshu.com/explore/"+id+"?xsec_token=abc%2Bdef"}}):new Response('<script>window.__INITIAL_STATE__='+JSON.stringify({note:{noteDetailMap:{[id]:{note:{noteId:id,title:"笔记",type:"normal",imageList:[{urlDefault:"https://cdn.example/i.jpg"}]}}}}})+'</script>'));
 assert.equal(x.content.external_id,id);assert.match(x.content.source_url,/xsec_token=abc%2Bdef/);
});

test("视频号页面中 URL-safe base64 编号解码为完整 64 位数",async()=>{
 const id=18446744073709551614n,bytes=Buffer.alloc(8);bytes.writeBigUInt64BE(id);const encoded=bytes.toString("base64url");
 const result=await run_get("wxchannels","https://channels.weixin.qq.com/web/pages/feed?oid="+encoded+"&nid=nonce",async target=>{
  assert.equal(new URL(target).searchParams.get("oid"),id.toString());
  return Response.json({object:{id:id.toString(),objectDesc:{description:"图集",mediaType:2,media:[{url:"https://cdn.example/i.jpg"}]}}});
 },{detail_url:"https://service.example/detail"});assert.equal(result.content.external_id,id.toString());
});

test("飞书读取页面末尾 Object.assign 注入的 clientVars，匿名分页携带文档限定 meta",async()=>{
 const token="doc",blocks={doc:{type:"page",text:{initialAttributedTexts:{text:{0:"文档"}}},children:["p"]},p:{type:"text",text:{initialAttributedTexts:{text:{0:"完整内容"}}}}};
 let requests=0;
 const result=await run_get("feishu","https://demo.feishu.cn/docx/doc",async(target,options)=>{
  if(++requests===1)return new Response('<script>window.DATA={clientVars:undefined,meta:Object({})};window.metaCache=Object({"doc":{"encrypted":"document-grant","ttl":10}});window.DATA=Object.assign({},window.DATA,{clientVars:Object('+JSON.stringify({code:0,data:{id:token,block_map:blocks,block_sequence:["doc","p"],next_cursors:["next"]}})+')});</script>');
  assert.equal(options.headers["ccm-meta"],JSON.stringify({doc:"document-grant"}));
  return Response.json({code:0,data:{id:token,block_map:{}}});
 });assert.match(result.content_details[0].data.text,/完整内容/);assert.equal(requests,2);
});

test("飞书 block_map 的 data 包装正确渲染，不把完整页面误判为空正文",async()=>{
 const vars = {code: 0, data: {id: "doc", block_sequence: ["doc", "p"], block_map: {
   doc: {id: "doc", version: 1, data: {type: "page", children: ["p"], text: {initialAttributedTexts: {text: {0: "标题"}}}}},
   p: {id: "p", version: 1, data: {type: "text", text: {initialAttributedTexts: {text: {0: "页面正文"}}}}},
 }}};
 const result=await run_get("feishu","https://demo.feishu.cn/docx/doc",async()=>new Response('<script>window.DATA={clientVars:'+JSON.stringify(vars)+'}</script>'));
 assert.equal(result.content.title,"标题");assert.match(result.content_details[0].data.text,/页面正文/);
});

test("微博 playback_list 只将视频项纳入变体，不把字幕或雪碧图当成视频", async () => {
 const post={idstr:"123",bid:"abc",text_raw:"视频正文",page_info:{type:"video",media_info:{playback_list:[
  {play_info:{type:1,mime:"video/mp4",url:"https://cdn.example/video.mp4"}},
  {play_info:{type:3,mime:"image/jpeg",url:"https://cdn.example/sprite.jpg"}},
  {play_info:{type:4,mime:"application/x-subrip",url:"https://cdn.example/subtitle"}},
 ]}}};
 const result=await run_get("weibo","https://weibo.com/1/abc",async target=>String(target).includes("/ajax/")?Response.json(post):new Response("page"));
 assert.equal(result.resources.length,1);assert.equal(result.content_details[0].data.variants.length,1);
});

test("知乎按参考 Hybrid 入口读取回答和 Post 状态，拒绝登录截断的文章", async () => {
 for (const truncated of [false,true]) {
  const fetch_impl=async(target,options)=>{assert.match(options.headers["user-agent"],/^ZhihuHybrid/);return new Response('<script id="js-initialData">'+JSON.stringify({initialState:{post:{123:{id:"123",title:"文章",content:"<p>文章全文</p>",contentNeedTruncated:truncated}}}})+'</script>');};
  if(truncated)await assert.rejects(run_get("zhihu","https://zhuanlan.zhihu.com/p/123",fetch_impl),/截断/);
  else assert.match((await run_get("zhihu","https://zhuanlan.zhihu.com/p/123",fetch_impl)).content_details[0].data.text,/文章全文/);
 }
});

test("Get 的大页面执行预算为五分钟", async t => {
 const worker=(await import("../worker/index.js")).default;
 const timeouts=[],timeout=AbortSignal.timeout;
 t.mock.method(AbortSignal,"timeout",ms=>{timeouts.push(ms);return timeout(ms);});
 t.mock.method(globalThis,"fetch",async()=>new Response('<html><head><title>示例文章</title></head><body><article><p>这是一段公开文章正文，用于验证大页面的执行预算与正常结果。</p></article></body></html>',{headers:{"Content-Type":"text/html"}}));
 const result=await worker.fetch(new Request("https://scripts.example/api/get/webpage/get?url=https%3A%2F%2Fexample.com%2Farticle"),{});
 assert.equal(result.status,200);assert.ok(timeouts.includes(300000));assert.equal((await result.json()).kind,"get");
});
