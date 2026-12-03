import assert from "node:assert/strict";
import test from "node:test";
import {compile_script_module,execute_script} from "findrss-worker/server/infra/script_sandbox.js";

test("会话选项贯通重定向与后续请求，匿名 Cookie 不进入日志，不影响默认无状态请求",async t=>{
 let seen=0;
 t.mock.method(globalThis,"fetch",async(url,options)=>{
  const headers=new Headers(options.headers);
  if(new URL(url).hostname==="accounts.feishu.cn")return new Response(null,{status:302,headers:{Location:"https://demo.feishu.cn/docx/id","Set-Cookie":"session=private-anonymous; Domain=.feishu.cn; Path=/; Secure"}});
  assert.equal(headers.get("cookie"),seen++===0?"session=private-anonymous":null);
  return new Response("page");
 });
 const source=`export const version="1.0.0";export const route={path:"/session",name:"Session",async handler(ctx){
 const first=await ctx.fetchText("https://accounts.feishu.cn/login",{session:true});if(first.error)return first;
 const second=await ctx.fetchText("https://demo.feishu.cn/docx/id");if(second.error)return second;
 return Result.Ok({title:"Fixture",link:"https://demo.feishu.cn/docx/id",items:[]});}};`;
 const compiled=await compile_script_module(source);assert.equal(compiled.error,"");
 const result=await execute_script(source,{...compiled.metadata,debug:true,debug_request:true});
 assert.equal(seen,2);assert.equal(result.upstream_requests[1].credentials.source,"upstream_session");
 assert.doesNotMatch(JSON.stringify(result),/private-anonymous/);
});
