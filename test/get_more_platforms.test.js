import assert from "node:assert/strict";
import test from "node:test";
import { readdir } from "node:fs/promises";
import { run_get } from "./support/get_runtime.js";
import { compile_script_module, execute_script } from "findrss-worker/server/infra/script_sandbox.js";
import { normalize_get_result } from "findrss-worker/server/lib/script_output.js";
const hls = "#EXTM3U\n#EXT-X-TARGETDURATION:60\n#EXTINF:60,\nhttps://cdn.example/1.ts\n#EXT-X-ENDLIST";
const page = data => new Response('<title>测试正文</title><script>window._ROUTER_DATA=' + JSON.stringify(data) + '</script>');

test("参考项目 26 个平台全部提供 Get；无效来源不出网", async () => {
  const expected = "69shuba bilibili cctv civitai douyin fanqienovel feishu hongguo instagram iqiyi kuaishou mgtv quark singlefile ttk ucdrive vqq webpage weibo wxchannels wxmp x xiaohongshu youku youtube zhihu".split(" ").sort();
  assert.deepEqual((await readdir(new URL("../get/", import.meta.url))).filter(name => name.endsWith(".js")).map(name => name.slice(0,-3)).sort(), expected);
  for (const stem of expected) await assert.rejects(run_get(stem, "file:///private/secret", () => assert.fail("无效 URL 不得出网")), /HTTP|链接|URL|参数|官方|地址|格式/i, stem);
});

test("番茄小说完整目录按 allItemIds 排序，章节字体解码且拒绝未知字形", async () => {
  const book = await run_get("fanqienovel", "https://fanqienovel.com/page/123", async target => String(target).includes("/api/")
    ? Response.json({ code:0, data:{allItemIds:["2","1"], chapterListWithVolume:[[{itemId:"1",title:"一"},{itemId:"2",title:"二"}]]} })
    : new Response('<h1 class="info-name">书名</h1>'));
  assert.deepEqual(book.content_details[0].data.entries.map(row=>row.id), ["chapter:2","chapter:1"]);
  const chapter = await run_get("fanqienovel", "https://fanqienovel.com/reader/2", async () => new Response('<h1 class="muye-reader-title">第一章</h1><div class="muye-reader-content"><p>的一</p></div>'));
  assert.match(chapter.content_details[0].data.text,/0的一/);
  await assert.rejects(run_get("fanqienovel", "https://fanqienovel.com/reader/2", async () => new Response('<h1 class="muye-reader-title">第一章</h1><div class="muye-reader-content">\ue000</div>')), /未知字体/);
});

test("69书吧读取完整目录与同章分页；天天看书选择完整章节列表", async () => {
  const book = await run_get("69shuba", "https://www.69shuba.com/book/123/", async target => String(target).endsWith("catalog.html")
    ? new Response('<div class="mu_contain"><ul><li><a href="/book/123/456.html">第一章</a></li></ul></div>')
    : new Response('<h1>书名</h1><a class="more-btn" href="catalog.html">完整目录</a>'));
  assert.equal(book.content_details[0].data.entry_count,1);
  const chapter = await run_get("69shuba", "https://www.69shuba.com/book/123/456.html", async target => new Response('<h1>第一章</h1><div class="txtnav"><p>' + (String(target).includes("_2")?"第二页":"第一页") + '</p></div>' + (String(target).includes("_2")?'':'<a href="456_2.html">下一页</a>')));
  assert.match(chapter.content_details[0].data.text,/第一页[\s\S]*第二页/);
  const ttk = await run_get("ttk", "https://ttks.tw/novel/chapters/book/index.html", async () => new Response('<h1>书名</h1><div class="chapters_title">最新章节</div><div class="chapters_frame"><a href="/read/3">三</a></div><div class="chapters_title">全部章节</div><div class="chapters_frame"><a href="/read/1">一</a><a href="/read/2">二</a></div>'));
  assert.equal(ttk.content_details[0].data.entry_count,2);
  const body = await run_get("ttk", "https://ttks.tw/read/1",async()=>new Response('<h1>第一章</h1><div id="content">章节正文</div>'));
  assert.match(body.content_details[0].data.text,/章节正文/);
});

test("知乎完整回答保留正文、图片、内嵌视频，截断正文报错", async () => {
  const state = { initialState:{entities:{answers:{"2":{id:2,question:{title:"问题"},content:'<p>正文</p><img src="https://cdn.example/a.png"><a data-lens-id="3">视频</a>',author:{id:"u",name:"作者"}}}}} };
  const fetch_impl = async target => String(target).includes("lens.zhihu.com") ? Response.json({id:3,duration:60,playlist:{hd:{play_url:"https://cdn.example/a.mp4"}}}) : new Response('<script id="js-initialData" type="text/json">'+JSON.stringify(state)+'</script>');
  const result = await run_get("zhihu","https://www.zhihu.com/question/1/answer/2",fetch_impl);
  assert.equal(result.content_details.length,2);
  assert.equal(result.content_details[0].data.image_count,1);
  state.initialState.entities.answers["2"].is_truncated=true;
  await assert.rejects(run_get("zhihu","https://www.zhihu.com/question/1/answer/2",fetch_impl),/截断/);
});

test("通用网页提取文章、音频及懒加载图片，网页归档缺少浏览器时明确报错",async()=>{
  const result=await run_get("webpage","https://example.com/a",async()=>new Response('<html><head><title>文章</title><link rel="canonical" href="https://evil.example/"></head><body><nav>导航</nav><article><h1>正文</h1><audio src="/a.mp3"></audio><img data-src="/a.png"><ol><li>列表</li></ol><script>evil()</script></article></body></html>'));
  assert.equal(result.content.source_url,"https://example.com/a");
  assert.deepEqual(result.resources.map(row=>row.resource.kind),["audio/mpeg","image/png"]);
  assert.doesNotMatch(result.content_details[0].data.html,/evil|导航/);
  await assert.rejects(run_get("singlefile","https://example.com/",()=>assert.fail("无浏览器不请求")),/浏览器/);
});

test("夸克和 UC 递归目录、保留路径与大整数大小，按各目录令牌下载",async()=>{
  for(const stem of ["quark","ucdrive"]){
    const requests=[];
    const result=await run_get(stem,"https://"+(stem==="quark"?"pan.quark.cn":"drive.uc.cn")+"/s/abcdef?pwd=pass",async(target,options)=>{
      const url=String(target);if(!url.includes("api")&&!url.includes("drive-pc"))return new Response("page");
      const body=JSON.parse(options.body);requests.push({url,body});
      if(url.includes("/detail?"))return Response.json({code:0,data:{token_info:{stoken:body.pdir_fid==="0"?"root-token":"child-token"},detail_info:{share:{title:"目录"},list:body.pdir_fid==="0"?[{fid:"dir",dir:true,file_name:"子目录"}]:[{fid:"file",file:true,file_name:"file.zip",size:"9007199254740993",format_type:"application/zip"}]}}});
      if(url.includes("acquire_dl_token"))return Response.json({code:0,data:{token:"social-token"}});
      assert.equal(body.stoken,"child-token");return Response.json({code:0,data:[{fid:"file",download_url:"https://cdn.example/file.zip"}]});
    });
    assert.equal(result.content_details[0].data.entries[1].path,"子目录/file.zip");
    assert.equal(result.resources[0].resource.size,"9007199254740993");
    assert.ok(requests.some(row=>row.body.passcode==="pass"));
    assert.doesNotMatch(JSON.stringify(result),/root-token|child-token|social-token/);
  }
});

test("飞书读取分页块、富文本和 AES-GCM 图片；Cookie 严格限定租户",async()=>{
  const tenant="https://demo.feishu.cn",secret=Buffer.alloc(32,1).toString("base64"),nonce=Buffer.alloc(12,2).toString("base64");
  let count=0;
  const result=await run_get("feishu",tenant+"/docx/abc",async(target,options)=>{
    assert.equal(new URL(target).origin,tenant);
    if(++count===1)return new Response("page");
    if(String(target).includes("cdn_url"))return Response.json({code:0,data:[{file_token:"img",permitted:true,url:"https://cdn.example/encrypted",cipher_type:1,secret,nonce}]});
    if(String(target).includes("cursor="))return Response.json({code:0,data:{id:"root",block_map:{image:{type:"image",image:{token:"img",width:100,height:200,mimeType:"image/png"}}}}});
    return Response.json({code:0,data:{id:"root",block_sequence:["root","code","image"],next_cursors:["cursor"],block_map:{root:{type:"page",text:{initialAttributedTexts:{text:{0:"文档"}}},children:["code","image"]},code:{type:"code",text:{initialAttributedTexts:{text:{0:"a\nb"}}}}}}});
  });
  assert.match(result.content_details[0].data.html,/a\nb/);
  assert.equal(result.resources[0].resource.kind,"image/png");
  assert.equal(result.resources[0].resource.metadata.encryption.type,"aes-gcm");
  await assert.rejects(run_get("feishu",tenant+"/docx/abc",()=>assert.fail("不能发送跨租户 Cookie"),{tenant_origin:"https://other.feishu.cn",cookie:"secret"}),/tenant_origin/);
});

test("芒果签名调度完整 HLS，腾讯视频校验身份及试看",async()=>{
  const mango=await run_get("mgtv","https://www.mgtv.com/b/123/456.html",async target=>{
    const url=String(target);
    if(url.includes("player/video?")){assert.ok(new URL(url).searchParams.get("tk2"));return Response.json({code:200,data:{info:{video_id:"456",collection_id:"123",duration:60,title:"视频"},atc:{pm2:"token"}}});}
    if(url.includes("getSource"))return Response.json({code:200,data:{stream:[{url:"/dispatch",fileformat:"HLS",videoFormat:"H264"}],stream_domain:["https://dispatch.mgtv.com"]}});
    if(url.includes("dispatch"))return Response.json({status:"ok",info:"https://cdn.example/a.m3u8"});
    return new Response(url.includes(".m3u8")?hls:"page");
  });assert.equal(mango.content_details[0].data.duration,60);
  for(const preview of [0,6]){
    const run=()=>run_get("vqq","https://v.qq.com/x/page/abcdefghijk.html",async target=>{
      const url=String(target);if(url.includes("getvinfo")){assert.match(new URL(url).searchParams.get("cKey"),/^[A-F0-9]+$/);return Response.json({s:"o",vl:{vi:[{vid:"abcdefghijk",td:60,ti:"视频",preview,ul:{ui:[{url:"https://cdn.example/",hls:{pt:"a.m3u8"}}]}}]}});}
      return new Response(url.includes(".m3u8")?hls:"page");
    });if(preview)await assert.rejects(run(),/试看/);else assert.equal((await run()).content.platform_id,"tencent");
  }
});

test("爱奇艺内联 HLS 保留完整分段清单，拒绝试看或时长不符",async()=>{
  let id=0n;for(const char of "19rrnq8bxw")id=id*36n+BigInt(parseInt(char,36));id^=0x75706971676cn;if(id<900000n)id=100n*(id+900000n);
  const result=await run_get("iqiyi","https://www.iqiyi.com/v_19rrnq8bxw.html",async target=>String(target).includes("/dash?")?Response.json({code:"A00000",data:{tvid:id.toString(),program:{video:[{bid:800,duration:60,m3u8:hls,scrsz:"1920x1080"}]}}}):new Response("<title>视频</title>"));
  assert.equal(result.content_details[0].data.manifests[0].segments.length,1);
  assert.equal(result.resources[0].resource.metadata.segment,1);
  const invalid=structuredClone(result);invalid.content_details[0].data.manifests[0].segments[0].url="https://evil.example/";
  assert.throws(()=>normalize_get_result(invalid),/分段关联/);
});

test("优酷 utid 与完整清单，红果目录及 App 分集签名不依赖外部签名服务",async()=>{
  const youku=await run_get("youku","https://v.youku.com/v_show/id_XMTIzNDU=.html",async target=>{
    const url=String(target);if(url.includes("mmstat"))return new Response("session",{headers:{etag:'"anonymous-session"'}});
    if(url.includes("ups/get"))return Response.json({data:{video:{encodeid:"XMTIzNDU=",seconds:60,title:"视频"},stream:[{m3u8_url:"https://cdn.example/a.m3u8",h265:"0",width:1280,height:720}]}});
    return new Response(url.includes(".m3u8")?hls:"page");
  });assert.equal(youku.content_details[0].data.variants[0].codec,"h264");
  const fetch_impl=async(target,options)=>{
    const url=String(target);if(new URL(url).hostname==="hongguoduanju.com")return page({series:{series_id:"123",series_name:"剧名",vid_list:["456"]}});
    if(url.includes("device_register")){assert.ok(options.body instanceof Uint8Array);return Response.json({device_id_str:"123456",install_id_str:"654321"});}
    assert.ok(options.headers["x-gorgon"]||options.headers.get?.("x-gorgon"));
    return Response.json({code:0,data:{"456":{video_model:JSON.stringify({video_id:"video-456",video_duration:60,video_list:{hd:{codec_type:"h264",vwidth:720,vheight:1280,encrypt:0,main_url:"https://cdn.fqnovelvod.com/video.mp4"}}})}}});
  };
  assert.equal((await run_get("hongguo","https://hongguoduanju.com/player/123",fetch_impl)).content.type,"collection");
  const episode=await run_get("hongguo","https://hongguoduanju.com/player/123/456",fetch_impl);
  assert.equal(episode.content_details[0].data.duration,60);
});

test("视频号详情保留完整 64 位 ID、解密种子，服务令牌不进入媒体端点",async()=>{
  const result=await run_get("wxchannels","https://channels.weixin.qq.com/feed?oid=18446744073709551615&nid=nonce",async(target,options)=>{
    assert.equal(options.headers.authorization,"Bearer service-secret");
    return Response.json({object:{id:"18446744073709551615",objectDesc:{description:"视频号",media:[{url:"https://cdn.example/a.mp4",urlToken:"?token=media",decodeKey:"18446744073709551615",videoPlayLen:60}]}}});
  },{detail_url:"http://127.0.0.1:9000/detail",auth_token:"service-secret"});
  assert.equal(result.content.external_id,"18446744073709551615");
  assert.equal(result.resources[0].resource.metadata.encryption.seed,"18446744073709551615");
  assert.doesNotMatch(JSON.stringify(result),/service-secret/);
});

test("可选 Cookie 缺少数据时匿名重试，单引号嵌入数据保留括号和大 ID",async()=>{
 const source=`import { get } from "@findrss/get";
 export const kind="get",version="1.0.0",platform={name:"Test",icon:""};
 export const route={path:"/test",name:"Test",async handler(){
 let calls=0;
 const context={route:{permissions:{cookies:[{id:"test",origin:"https://example.com"}]}},cookies:{get:async()=>Result.Ok("opaque")},fetchText:async(url,options)=>{calls++;return options.cookies?Result.Err("Missing","COOKIE_REQUIRED"):Result.Ok("body");}};
 const body=await get.request(context,"https://example.com/");
 return Result.Ok({kind:"get",...get.article("test","1","Title","https://example.com/","<p>body</p>"),metadata:{body,calls,data:get.embedded("state={'id':9007199254740993,'text':'{brace}'};",/state=/)}});
 }};`;
 const compiled=await compile_script_module(source);assert.equal(compiled.error,"");
 const result=JSON.parse((await execute_script(source,compiled.metadata,null,{query:{},params:{}})).output);
 assert.deepEqual(result.content.metadata,{body:"body",calls:2,data:{id:"9007199254740993",text:"{brace}"}});
});

test("快手解析 Apollo 实体引用和封装的 H265 清单，微博长文必须取完整正文",async()=>{
 const state={defaultClient:{"VisionVideoDetailPhoto:abc":{photoUrl:"https://cdn.example/a.mp4",caption:"视频",manifestH265:{json:{adaptationSet:[{representation:[{url:"https://cdn.example/hevc.mp4"}]}]}}},detail:{photo:{id:"VisionVideoDetailPhoto:abc"},author:{id:"Author:u"}},"Author:u":{id:"u",name:"作者"}}};
 const result=await run_get("kuaishou","https://www.kuaishou.com/short-video/abc",async()=>new Response('<script>window.__APOLLO_STATE__='+JSON.stringify(state)+'</script>'));
 assert.equal(result.account.external_id,"u");assert.equal(result.content_details[0].data.variants.length,2);
 const weibo=await run_get("weibo","https://weibo.com/123/abc",async target=>String(target).includes("longtext")?Response.json({data:{longTextContent:"完整正文"}}):String(target).includes("/ajax/")?Response.json({idstr:"12345",mblogid:"abc",isLongText:true,text_raw:"摘要"}):new Response("page"));
 assert.equal(weibo.content.description,"完整正文");
});

test("红果新页面仅公开部分受保护分集时不能冒充完整目录",async()=>{
 await assert.rejects(run_get("hongguo","https://hongguoduanju.com/player/123",async()=>page({series:{series_id:"123",series_name:"剧名",episode_cnt:76,vid_list:["v1_quDUJvnJ7_q39OqCHX35KElwS8g"]}})),/仅公开 1\/76 集/);
});
