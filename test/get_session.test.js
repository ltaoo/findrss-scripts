import assert from "node:assert/strict";
import test from "node:test";
import {cookie_header} from "../.runtime/findrss-worker/server/infra/rss_cookies.js";
import {ScriptHttpSession} from "../scripts/runtime/get_session.js";
const response=(...values)=>{const headers=new Headers();for(const value of values)headers.append("Set-Cookie",value);return headers;};
test("本次 HTTP 会话保留文档的匿名登录 Cookie，按域名、路径、Secure 隔离并优先账号授权值",()=>{
 const jar=new ScriptHttpSession(cookie_header);
 jar.capture(new URL("https://accounts.feishu.cn/accounts/login"),response("session=anonymous; Domain=.feishu.cn; Path=/; Secure", "own=login-only; Path=/accounts"));
 assert.equal(jar.header(new URL("https://demo.feishu.cn/docx/abc")),"session=anonymous");
 assert.equal(jar.header(new URL("https://demo.feishu.cn/docx/abc"),"session=account; other=granted"),"session=account; other=granted");
 assert.equal(jar.header(new URL("http://demo.feishu.cn/")),"");
 assert.equal(jar.header(new URL("https://evil.example/")),"");
 assert.equal(new ScriptHttpSession(cookie_header).header(new URL("https://demo.feishu.cn/")),"");
 jar.capture(new URL("https://accounts.feishu.cn/"),response("session=; Domain=.feishu.cn; Path=/; Max-Age=0"));
 assert.equal(jar.header(new URL("https://demo.feishu.cn/")),"");
});
test("会话拒绝公共后缀、其他站点及未知父域 Cookie",()=>{
 const jar=new ScriptHttpSession(cookie_header);jar.capture(new URL("https://demo.feishu.cn/"),response("bad=one; Domain=cn", "bad=two; Domain=evil.example", "bad=three; Domain=feishu.cn."));
 jar.capture(new URL("https://a.example.com/"),response("bad=four; Domain=example.com"));
 assert.equal(jar.cookies.size,0);
});
