# Cloudflare 部署与脚本巡检

使用 Node.js 22.19.0 或更新版本，首次构建需要 Git、npm 和 GitHub/npm 网络访问。所有命令在本仓库根目录运行。

`wrangler.jsonc` 的 Worker 名称为 `findrss-scripts`，自定义域名为 `script.findrss.cloud` 和 `scripts.findrss.cloud`。部署时 Wrangler 自动创建域名绑定、DNS 记录和 HTTPS 证书，需要登录的 Cloudflare 账户有权管理 `findrss.cloud`。也可使用 Cloudflare Workers 的 GitHub 集成：安装命令 `npm ci`，部署命令 `npm run deploy`，Wrangler 会自动执行构建。CI 只测试和打包，不自动发布。

构建从 `scripts/prepare_runtime.js` 指定的提交下载 FindRSS 运行时，应用 `scripts/patches/` 中的抖音签名、Debug 版本与上游 URL 展示、脚本内置 Cookie 和 `@findrss/core` 基类模块补丁，再在 `.runtime/findrss-worker/` 安装依赖。脚本在构建期通过生产 QuickJS 编译校验，生成 `dist/scripts.js` 和仅含 `/api` 前缀的巡检清单 `dist/routes.json`；新增 `.js` 文件或路由后会自动纳入部署和巡检。每个脚本内嵌平台实现，沙箱只提供宿主 SDK，不加载其他平台脚本。构建不请求脚本的上游站点。更新运行时提交后需要重新运行全部测试和打包检查。

## 首次部署

先安装依赖、登录并确认当前 Cloudflare 账号：

```sh
npm ci
npx wrangler login
npx wrangler whoami
```

将 `wrangler.jsonc` 的 Worker 名称、自定义域名和 `COOKIE_KV` 命名空间 ID 改为自己账号的资源。订阅在请求内同步执行，不需要 R2、Queue、Cron、D1 或 Durable Objects。`COOKIE_KV` 用于保存 Cookie 与浏览器验证状态，不使用 Cookie 同步时可移除该绑定。

首次设置访问令牌，再执行检查与部署；已有部署的 Secret 会保留，无需重新输入：

```sh
npx wrangler secret put ACCESS_TOKEN
npm test
npm run dry-run
npm run deploy
```

默认 `COOKIE_KV` 绑定要求配置 `ACCESS_TOKEN`，Cookie 同步还需[下方凭据配置](#凭据与设备)。`npm run deploy` 会按 `wrangler.jsonc` 更新 Worker 及其绑定。

## 后续更新

依赖变化时先执行 `npm ci`，然后运行：

```sh
npm test
npm run dry-run
npm run deploy
```

无需重复设置已有 Secret。若本机默认 Node 版本低于要求，可使用 `mise exec node@22.19.0 -- npm run deploy`，其余 npm/npx 命令也可使用相同前缀。GitHub 集成首次部署前同样需完成 Secret 初始化，之后只需构建和部署。

## 上线检查

使用已有令牌访问 `/health` 应返回 `ok: true`，再访问 `/rss/youtube/@Brookemonk/shorts` 或 `/api/rss/youtube/@Brookemonk/shorts`：订阅在请求内同步执行并直接返回 200，没有缓存或快照等待。用同一路径的 Atom 地址可以获取同一采集结果。

若返回采集错误，使用 `npx wrangler tail --format json` 检查脚本阶段日志及业务码。平台直接终止 Worker 时可能没有脚本日志，需检查 `outcome`、`cpuTime`；`exceededCpu` 表示当前套餐 CPU 额度不足，Free 套餐约 10ms。`/health` 成功不能证明某一脚本采集成功。

## 默认入口

| 地址 | 返回内容 |
| --- | --- |
| `/health` | 已加载脚本数和已注册路由数（含别名） |
| `/api/routes` | 全部已注册路由（含别名）、示例、类型及来源 |
| `/` 或 `/index.html` | 巡检报告首页；构建时存在 `reports/index.html` 才可访问，否则返回 404 |
| `/api/hot/<脚本路径>` | 热榜 JSON |
| `/rss/<脚本路径>` | RSS 2.0 |
| `/atom/<脚本路径>` | Atom 1.0 |
| `/api/rss/<脚本路径>` | 订阅 JSON |
| `/api/clip/<脚本路径>` | 剪藏 JSON，包含静态 HTML |
| `/api/detect/<脚本路径>` | 检测 JSON，本次采样的初始快照 |
| `/img/<平台>?url=...` | 经脚本白名单校验的图片 |
| `/fanqienovel/chapter/...`、`/qidian/chapter/...` | 章节 HTML |
| `/debug/<脚本声明路径>` | 脚本诊断 HTML，支持全部脚本及附加路由 |
| `POST /api/cookies/update` | dm Cookie 同步 |
| `GET /api/cookies/yuanbao` | 可选的 NAS 元宝登录态同步，需独立的请求头凭证 |

脚本声明的路径本身也可直接访问；上述 `/rss`、`/api/hot` 等是根据脚本 `kind` 增加的命名空间。章节正文、图片代理等附加路由没有命名空间，直接按声明路径访问。

脚本路由同时支持 GET 和 POST。POST 使用 `Content-Type: application/json`，JSON 对象中的字符串、数字或布尔值作为查询参数传入脚本（覆盖同名 query；null 忽略），路径参数仍写在 URL 中。请求体最多 2MB，不接受嵌套对象或数组；请求体中的 `token` 不用于授权，也不会传入脚本。建议 POST 使用 `Authorization: Bearer <token>`；管理入口与 Debug 仍仅支持 GET。

所有脚本默认注册，不需要后台导入、发布或数据库。当前 149 个脚本生成 186 个检查项，巡检仅覆盖 `/api/rss`、`/api/hot`、`/api/clip` 和 `/api/detect` 四个规范前缀。RSS/Atom/订阅 JSON 与其它入口一样在请求内同步执行；Detect 为无状态采样，不保存历史基线。没有管理后台或订阅管理。

`npm run dev` 启动本地 Workers 运行时。GitHub README 和通用网页剪藏需要 Cloudflare Browser Rendering，Avmoo、JAVLibrary、天天看书和 69书吧在 `BROWSER_ENABLED=true` 时允许验证失败后调用浏览器；配置已声明 `BROWSER` 绑定。该开关默认关闭，InstaBox 巡检固定开启；本地可运行 `npm run dev -- --var BROWSER_ENABLED:true`。开关只作为布尔值传入 `ctx.env.BROWSER_ENABLED`，不向脚本公开其他环境变量。69书吧和 JAVLibrary 继续优先复用已保存的验证状态。Wrangler 本地开发通过 Miniflare 启动本机 Chrome，首次调用可能需要下载浏览器；使用 `X_BROWSER_HEADFUL=true npm run dev` 可显示浏览器窗口。若要让本地服务调用云端浏览器，可在 `browser` 配置中添加 `"remote": true`，这会使用 Cloudflare 账号的浏览器额度。只有声明 Cookie 权限的站点会恢复已授权 Cookie 和匹配的 User-Agent，其他页面仍为匿名会话；本地浏览器的网络环境和风控结果可能与云端不同。百度天气剪藏通过 `fetchText` 生成天气卡片，使用脚本内置 Cookie，无需浏览器绑定；示例 `/api/clip/baidu/s/weather/上海`，省略城市时使用百度定位。图片与正文代理使用当前访问域名生成地址；自定义公开域名可设置 `FINDRSS_HOSTNAME=https://feeds.example.com`。

## 订阅同步执行

RSS、Atom、`/api/rss` 及脚本声明路径的订阅入口与其它入口一样，在 HTTP 请求内直接运行 QuickJS：完成鉴权、路由匹配、POST 请求体和配置检查后执行脚本，并把结果渲染为 XML 或 JSON。没有队列、定时任务、R2 快照或缓存，首次访问即返回结果，响应中也不包含 `X-FindRSS-Cache`、`X-FindRSS-Updated-At`。

执行受当前套餐 CPU 限制，不会因改为同步而提高额度。Free 套餐约 10ms；复杂脚本可能被平台终止并返回 1102。抖音使用加密签名缓存，可通过 [InstaBox 按需签名](instabox.md#抖音按需签名) 将官方 SDK 的计算移到现有巡检机器，订阅内容仍实时获取。其他复杂脚本仍需足够 CPU 预算。`npm run dev` 与线上运行同一套同步路径，但本地资源限制与线上不同。

## 凭据与设备

69书吧和 JAVLibrary 的浏览器验证状态按站点保存到 `COOKIE_KV` 的独立 `browser-session:<origin>` 记录，使用 `COOKIE_STORAGE_KEY` 进行 AES-GCM 加密，同时保存 Cookie 的域名、路径、Secure、HttpOnly、过期时间和对应 User-Agent。只保存脚本 Cookie 权限允许的名称，凭据不返回脚本、Debug 或巡检报告。只有整条脚本成功返回有效内容后才提交记录，失败或取消不覆盖旧状态；普通 Cookie 同步不会覆盖浏览器记录。

后续请求（包括本地服务重启后）自动读取验证状态，优先用普通 HTTP 请求；Cookie 过期、缺失、被拒绝或返回验证页时，仅在 `BROWSER_ENABLED=true` 时再使用浏览器。部分站点不向浏览器下发可供 HTTP 复用的清关 Cookie，此时连接同站点已验证的浏览器会话，不重新启动。会话保活 10 分钟，关闭、过期或不可连接时重建；云端保活期间仍计入浏览器使用时长。本地开发服务重启会关闭本机浏览器，UA 和 Cookie 的加密记录仍保留。Debug 日志中的 `cached_state`、`browser_launches`、`browser_reuses` 可区分状态复用、启动和重连，不显示凭据或会话 ID。[Cloudflare 会话复用说明](https://developers.cloudflare.com/browser-run/features/reuse-sessions/)。

本地首次验证或刷新可使用 `X_BROWSER_HEADFUL=true npm run dev`。若站点仍要求人工验证，可在普通浏览器完成后同步 Cookie，并在 `SCRIPT_CONFIG["rss/javlibrary.js"]` 设置 `use_cookies: true` 和对应 `user_agent`。浏览器渲染不保证通过上游风控，不能将验证页当作成功内容。

公开脚本部署后可直接访问。需要登录的脚本仍需有效 Cookie，YouTube/TikTok Hot 仍需 API 凭据，微信脚本需配置接口服务地址及 Bearer 令牌。注册路由不代表上游允许匿名访问。

YouTube 热门视频的 `/youtube/hot/US/0` 是有效路径；`hot/youtube_hot.js` 缺少或填写空白 `api_key` 时，会在配置校验阶段返回 `CONFIG_INVALID`，不会发出上游请求。本地需在 `.dev.vars` 的 `SCRIPT_CONFIG` 中填写下方示例所示配置；`token` 仅用于访问本站，不能代替 YouTube API Key。

`SCRIPT_CONFIG` 可在 Cloudflare 后台「变量和密钥」中选择 **JSON** 类型配置，也可通过 `wrangler.jsonc` 的 `vars.SCRIPT_CONFIG` 配置对象；运行时同时兼容 JSON 字符串。本地使用被 Git 忽略的 `.dev.vars` 时，填写 JSON 字符串。访问令牌、Cookie 和加密密钥继续使用 Secret。

| 配置 | 内容 |
| --- | --- |
| `ACCESS_TOKEN` | 访问令牌；设置后所有入口需 `Authorization: Bearer <令牌>` 或 `?token=<令牌>`，同时提供时请求头优先 |
| `SCRIPT_CONFIG` | 按脚本相对文件名索引的 JSON 变量；兼容文本或 Secret 中的 JSON 字符串 |
| `SCRIPT_COOKIES` | 浏览器 Cookie 对象数组 JSON，含 `name/value/domain/path/secure/expirationDate` 等字段 |
| `BROWSER_ENABLED` | Avmoo、JAVLibrary、天天看书和 69书吧是否可用 Chrome 兜底；布尔值 `true` 或字符串 `"true"` 启用，默认 `false`，InstaBox 巡检设为 `true` |
| `COOKIE_KV` | Wrangler KV 绑定，按脚本声明的站点保存加密 Cookie 快照 |
| `COOKIE_STORAGE_KEY` | 64 位十六进制 AES-256-GCM 存储密钥，使用 Secret 配置 |
| `COOKIE_PUSH_UUID` | 与 dm 配置相同的 UUID，使用 Secret 配置 |
| `COOKIE_PUSH_KEY` | `MD5(UUID + "-" + 密码)` 十六进制结果前 16 位，使用 Secret 配置 |
| `DEVICE_BRIDGE_URL` | 可选设备调用桥接 HTTPS 地址，接收 POST `{method,args,target_device_id}`，返回设备调用的原始 JSON |
| `DEVICE_BRIDGE_TOKEN` | 可选设备桥接 Bearer 令牌 |

例如 `SCRIPT_CONFIG` 的 JSON 值（在 `wrangler.jsonc` 中将此对象放到 `vars.SCRIPT_CONFIG`，不要提交真实凭据）：

```json
{
  "hot/youtube_hot.js": { "api_key": "你的 YouTube Data API Key" },
  "hot/tiktok.js": { "advertiser_id": "你的广告账户", "access_token": "你的令牌" },
  "rss/wxmp.js": { "api_url": "https://dhub.funzm.com/api/wxmp/biz/msg/list", "auth_token": "你的接口令牌" },
  "rss/wxchannels.js": { "api_url": "https://dhub.funzm.com/api/wxchannels/contact/feed/list", "auth_token": "你的接口令牌", "detail_url": "https://dhub.funzm.com/api/wxchannels/feed/profile", "PlayerHostname": "https://你的播放器域名/video.html" }
}
```

```sh
npx wrangler secret put ACCESS_TOKEN
npx wrangler secret put SCRIPT_COOKIES
```

若已有 `SCRIPT_CONFIG` 显示为「值已加密」，说明它目前是 Secret，Worker 仍可读取，后台无法查看原值。先从本地 `.dev.vars` 或备份恢复完整 JSON，再以同名 JSON 变量替换；不要在没有备份时先删除。部署同名变量会替换并删除原 Secret，见 [Cloudflare 变量与密钥迁移说明](https://developers.cloudflare.com/workers/configuration/secrets/#move-a-value-between-a-variable-and-a-secret)。JSON 变量在后台可见，包括其中的 `auth_token` 等字段；需要隐藏时可继续保留 Secret 格式。

微信脚本将 `api_url` 作为完整接口地址直接 POST，不拼接或修改路径。视频号填写 `https://dhub.funzm.com/api/wxchannels/contact/feed/list`，公众号填写 `https://dhub.funzm.com/api/wxmp/biz/msg/list`。请求体为 `{username,offset}`，`auth_token` 仅通过 `Authorization: Bearer` 请求头发送。FindRSS 后台导入脚本时可通过脚本「配置」填写相同字段。

视频号还必须配置 `detail_url`：填写完整 HTTPS 上游解析接口，不带查询参数、片段或 URL 用户密码。视频号可填写 `https://dhub.funzm.com/api/wxchannels/feed/profile`，按配置的完整地址 GET 请求，只追加作品查询参数；响应采用 wx_channels_download 详情 JSON 格式，复用 `auth_token` 请求头，读取 `code → data.errCode → data.data.BaseResponse.Ret` 及 `data.data.object.objectDesc.media[0]`。列表需提供作品的 `object_nonce_id`（兼容 `objectNonceId`）或加密 `eid`；数字作品 ID 必须与 nonce 一起使用。YouTube 沿用官方 embed 地址，不配置详情接口，也不提供刷新接口。

### 播放前刷新媒体 URL

视频号脚本提供刷新接口，xiaoxunrss 和 Worker 播放器都可在播放前调用。接口按单条作品请求上游，不重新抓取订阅列表、不代理媒体流，也不从共享快照返回旧地址：

| 接口 | 参数 |
| --- | --- |
| `GET /wxchannels/media/refresh` | `oid` + `nid`、`eid`、`url` 三选一；`url` 为视频号页面或分享链接 |

接口遵循站点的访问令牌鉴权，使用订阅源已有的凭据请求；采集接口的 `auth_token` 由刷新服务保管。成功响应是 `application/json`，带 `Cache-Control: no-store`：

```json
{
  "url": "https://finder.video.qq.com/video?token=fresh",
  "key": "18446744073709551615",
  "poster": "https://example.com/cover.jpg",
  "type": "video/mp4"
}
```

```sh
curl --get 'https://你的脚本站点/wxchannels/media/refresh' \
  --header "Authorization: Bearer ${ACCESS_TOKEN}" \
  --data-urlencode 'oid=14819096805414996657' \
  --data-urlencode 'nid=8609277293449234222_0_146_0_0'
```

`key` 始终是字符串，未加密视频为空字符串。播放前同时采用返回的 `url` 和 `key`；刷新失败时显示错误或允许重试，不继续使用已失效的直链。视频号需要微信页面已连接，接口返回 HTTP 200 并不等于业务成功。

订阅 JSON 的 `enclosure.resolve_url`、RSS/Atom 媒体节点的 `resolve_url` 属性及正文 iframe 的同名查询参数指向本脚本站点的刷新接口；原有 `url/key` 保留采集时快照，GUID 保持不变。部署后先重新抓取一次订阅，补齐刷新地址和作品定位信息；历史视频若只保存了数字 ID 且缺少 nonce，不能凭数字 ID 自动恢复。直播、图集及 Live Photo 仍沿用现有资源输出。

独立 Worker 构建自动应用 [media-resolver.patch](../scripts/patches/media-resolver.patch)，保留刷新地址，支持返回 JSON 的附加路由，并让 `cache: false` 跳过宿主缓存。仅将脚本导入其他 FindRSS 后台时，宿主也需具备这些运行时支持；该补丁不修改两套播放器的界面或播放内核。

绑定 Cookie KV 或配置 Cookie、脚本配置、设备桥接时必须同时设置 `ACCESS_TOKEN`，否则入口返回 503，避免公开登录态采集结果。Cookie 仅发送给脚本声明的来源、路径和名称，明文不会进入沙箱。路由目录不会返回配置值。所有入口均支持请求头或查询参数传递访问令牌；例如 `http://127.0.0.1:8801/debug/wxmp/wow36kr?token=<ACCESS_TOKEN>`，已有查询参数时用 `&token=`。令牌包含特殊字符时需 URL 编码。请求头存在时优先验证请求头，即使无效也不回退查询令牌。鉴权后移除 `token`，不会将其传入脚本、诊断上下文或 RSS/Atom 的 self URL。URL 仍可能保存在浏览器历史和访问日志中。

## dm Cookie 同步

只使用 Workers KV，不创建或依赖 D1 / Durable Objects。兼容原版 dm 的 UUID 和密码加密上传，无需修改扩展或填写额外上传令牌：

1. 打开「Cookie 同步」，接口填写 `https://scripts.findrss.cloud/api/cookies/update`。
2. 选择 AES-128-CBC（固定 IV）或 AES-256-CBC（兼容模式），填写与服务端一致的 UUID 和密码。
3. 勾选需要同步的域名，如 `*.instagram.com`；建议间隔设为 5 分钟，再点击「保存并同步当前」。

本机部署凭据位于被 Git 忽略的 `.dev.vars`，供 Wrangler 本地运行及 `npm run deploy -- --secrets-file .dev.vars` 使用。dm 需要填写的 UUID、密码及 RSS 访问令牌保存在本机私有文件 `reports/cookie-sync-setup.json`；不要提交或公开此文件。

上传字段与主项目 `/api/cookies/update` 一致：`uuid`、`data`、`crypto_type`、`update_time`。服务端校验 UUID，使用配置的派生密钥复用生产运行时解密，再校验 Cookie 数据；密码不上传。不要求 `signature`，也不限制上传时间窗口。`domains` 是可选的站点覆盖范围，缺省时从 Cookie 域名推导。请使用 HTTPS 同步地址。

成功响应与主项目一致，包含 `code: 0`、`count`、`skipped`、`msg: "成功"`。无名 Cookie 会跳过；整批都不可用时拒绝覆盖旧数据。未改造的客户端也可使用 `Authorization: Bearer <ACCESS_TOKEN>` 或 `?token=<ACCESS_TOKEN>` 提交原有明文或 AES 数据；明文匿名上传会被拒绝。

同步返回 401 时，`COOKIE_SYNC_ENCRYPTION_REQUIRED` 表示需选择 AES，`COOKIE_SYNC_UUID_MISMATCH` 表示 UUID 与上述本机配置不一致。密码或密文无效时返回 400 和 `COOKIE_SYNC_DECRYPT_FAILED`。不再因缺少签名返回 401。无需发送 Cookie 或密码来排查。

Cookie 按脚本声明的来源分别保存，每条快照均使用随机 IV 和独立存储密钥做 AES-256-GCM 加密，来源也参与完整性校验。更新选中站点时保留其他站点；显式空数组会清除所选站点快照。老客户端不提供 `domains` 时从 Cookie 域名推导范围，空数组必须补充域名范围。

NAS 上的 wx_channels_download 可每 5 分钟从 `https://script.findrss.cloud/api/cookies/yuanbao` 读取元宝登录态。用 `npx wrangler secret put YUANBAO_PULL_TOKEN` 设置独立随机令牌，并在下载器的 `cloudflare.sphFindRSSToken` 中配置同一值。此令牌能读取登录凭证，请勿复用、记录或放入 URL。接口只接受请求头 `Authorization: Bearer <YUANBAO_PULL_TOKEN>`，仅返回适用于元宝解析地址的 `hy_token`、`hy_user` 和两者中较早的过期时间戳 `expires`（秒）。未配置、令牌与 `ACCESS_TOKEN` 相同，或没有唯一有效的 Cookie 时返回 404。删除该 Secret 可关闭此接口。

爱奇艺登录态可供本机 `hgdownload` 使用。部署包含爱奇艺 Cookie 声明的版本后，在 dm 勾选 `*.iqiyi.com` 并重新同步；旧版本未保存的站点数据无法恢复。本地管理命令复用 KV 解密和 Cookie 过滤逻辑，只导出爱奇艺，不增加 HTTP 读取接口：

```sh
mise exec node@24 -- node scripts/export_iqiyi_cookie.js --remote /private/tmp/iqiyi-cookie.txt
../hgdownload/hgdownload download -cookie-file /private/tmp/iqiyi-cookie.txt -from 1 -to 1 -o ../hgdownload/downloads/iqiyi-hd 'https://www.iqiyi.com/v_1l3oeczxohg.html'
```

读取本机 Wrangler KV 时将 `--remote` 换成 `--local`。命令需要 Wrangler 管理权限以及与目标环境一致的 `COOKIE_STORAGE_KEY`（优先读取环境变量，否则读取本项目 `.dev.vars`），仅创建新的 0600 文件，不覆盖旧文件、不打印凭据。导出的文件含登录凭据，用完后删除。使用新的输出目录可避免 `hgdownload` 跳过此前已下载的 720p 文件；实际清晰度仍取决于账号权限和平台返回的可下载流。

采集时优先使用 KV 的站点快照，尚未同步的站点使用 `SCRIPT_COOKIES` 回退；已清空的 KV 快照不会恢复静态旧值。KV 读取、解密失败会明确报错，不会偷偷退回旧 Cookie。更换存储密钥后需要重新同步所需站点。为降低 KV 读取量与上游限流风险，同一 Worker isolate 内对相同（存储密钥, KV 键）最多每 60 秒读取一次，写入成功后立即失效缓存；这是对 KV 最终一致性的叠加优化，不改变「更新在其他节点可能延迟 60 秒以上」的可见性语义，也不缓存解密后的明文凭据。

RSS 读取支持 `Authorization: Bearer <ACCESS_TOKEN>` 或 `?token=<ACCESS_TOKEN>`，两个域名均适用。KV 是最终一致存储，更新在其他节点可能延迟 60 秒以上，见 [Cloudflare KV 一致性说明](https://developers.cloudflare.com/kv/concepts/how-kv-works/)。同一站点应只使用一个同步配置，多个客户端并发上传时以最后完成的写入为准。

## GitHub Actions

`.github/workflows/scripts.yml` 在推送、PR 时运行夹具测试和 Wrangler 打包检查。定时和手动巡检每小时第 23 分钟启动 InstaBox，在本地 Worker 上检查除 Instagram 外的脚本，取回报告后关机；随后在 GitHub runner 上匿名执行 Instagram 脚本并合并结果，再发布完整报告。部署步骤见 [InstaBox 每小时巡检](instabox.md)。GitHub 的定时任务需要工作流位于默认分支，执行时间可能延后，见 [GitHub 定时事件说明](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)。

在仓库 Settings → Secrets and variables → Actions 设置：

| 类型 | 名称 | 值 |
| --- | --- | --- |
| Variable | `INSTABOX_MACHINE` | 专用巡检机器名称或 ID，例如 `findrss-checks` |
| Secret | `INSTABOX_API_KEY` | 有权读取、启动、执行、传输文件和关闭该机器的 API Key |
| Secret | `INSTABOX_DEV_VARS` | `.dev.vars` 完整内容；包括访问令牌、Cookie 等本地配置 |
| Secret | `ROUTE_CHECK_CASES` | 可选的路由样本及预期覆盖 JSON，见下文 |
| Secret | `NOTIFY_TOKEN` | 通知接口的 Bearer 令牌，仅填写令牌值，不包含 `Bearer ` 前缀 |

检查从当前代码构建的本地清单出发，最多同时处理 10 条路由，不依赖线上目录来决定检查范围。每个样本先检查普通接口，再采集一次对应的 Debug JSON；两次请求各自最多 120 秒，均拒绝重定向。检查项全部执行后统一失败退出，不会因首个错误漏测后续路由。报告写入 `reports/routes.json`、`reports/routes.md`、`reports/index.html`、`reports/README.md`，Markdown 展示于 Actions Summary，四份报告与路由正文、Debug 详情、`reports/icons/` 中的脚本图标一起上传为 `route-check-report` artifact。

每次启动完整巡检时，先删除上述四份旧报告并清空 `reports/responses/`、`reports/details/`、`reports/icons/`，再读取配置并发起检查。Instagram 的 runner 检查只替换自己的结果、响应和诊断文件，保留 InstaBox 报告中其他脚本的数据；只有合并完成后才发布，runner 安装、构建或执行中断时保留上次已发布报告。`reports/cookie-sync-setup.json` 等其他本机文件不受影响。

HTTP 2xx 且正文读取完整、未超过 24MB 的响应，逐条原样保存到 `reports/responses/`，即使后续格式或输出校验失败也保留。目录使用实际请求 URL 的路径（包含样本覆盖后的参数值），不包含查询串明文；有查询参数时，在扩展名前添加查询串的 SHA-256 前 16 位，避免多个样本相互覆盖。例如 `/rss/github/ltaoo/wx_channels_download/release` 保存为 `reports/responses/rss/github/ltaoo/wx_channels_download/release.xml`，`/api/hot/baidu/board` 保存为 `reports/responses/api/hot/baidu/hot.json`。RSS/Atom 使用 `.xml`，JSON 使用 `.json`，正文使用 `.html`，图片按响应类型使用扩展名；以 `/` 结尾的路径使用 `index` 文件名。JSON 报告的 `output_file` 记录相对于 `responses/` 的产物路径；同一路由有多个样本时，详细结果和产物路径保存在该路由的 `samples` 中。每轮先清空正文目录，失败请求不会沿用上轮文件。

普通接口检查后会请求 `/debug` 加实际路径，并发送 `Accept: application/json`，保存到 `reports/details/` 下相同路径的 `.json` 文件；查询参数同样通过文件名哈希区分。`routes.json` 中每个样本的 `detail_file` 记录相对路径。详情的 `inspection` 保存检查结果，`debug` 保存与 Debug 页面对应的脚本、上下文、阶段耗时、上游请求、日志、输出和错误，`debug_request` 保存详情采集的状态及耗时。默认 Debug 是单独一次执行，可能与普通检查结果不同，不会改变原检查的成功／失败或耗时。X 和 Instagram 在采集详情时改为只执行一次 Debug，直接校验其原始输出、脚本及 handler，保存 JSON 产物和诊断；结果标记 `execution: "debug"`，本轮不再单独请求普通 API。Debug 超时、资源超限、非 JSON 响应或旧版 Worker 不支持 JSON 时，仍保存详情文件，`debug` 为 `null`，具体原因在 `debug_request`。访问令牌通过请求头发送，沿用 Debug 页的上下文及凭据请求头脱敏；日志和原始输出保留实际内容，并随 Pages 报告公开。

X 和 Instagram 样本共用单独的串行队列，两次执行之间至少间隔 5 秒；其他脚本继续并发，总并发不超过 10。这两类样本的超时和限流最多重试一次，`attempts` 保留每次结果。Debug 仅记录 `Retry-After`、`x-rate-limit-limit`、`x-rate-limit-remaining`、`x-rate-limit-reset` 的有效数字值，不保存其他响应头。剩余额度为 0 或上游返回 429 时，巡检按有效的重置时间或重试间隔冷却；缺少这些信息的 429 默认冷却 60 秒。超过未来 30 分钟的异常重置时间不采纳；上游仍有限流或其他错误时照实报告失败。

定时及手动巡检通过 GitHub Pages 发布上述报告、`reports/responses/` 中的正文、`reports/details/` 中的 Debug JSON 及 `reports/icons/` 中的脚本图标，并保留 Actions artifact。`reports/` 已加入 `.gitignore`，不再创建报告分支或提交生成文件，避免 Git 历史持续累积。Pages 根目录提供 `index.html`、`routes.json`、`routes.md` 和 `responses/`、`details/`、`icons/`；响应正文的公开文件名追加 `.txt`，以纯文本展示，避免上游 HTML/XML 在脚本市场同源执行；Actions artifact 保留原文件名及原始正文；`reports/` 中其他本机文件不会发布。正文和详情会公开，包括使用登录态采集的内容。

巡检有失败项时，已生成的报告仍会发布。巡检脚本保留非零退出码，workflow 的巡检步骤以生成 `reports/index.html` 为成功条件，路由失败不会使该步骤失败；通知推送失败也不会影响 workflow 成功状态，发布自身出错仍会使任务失败。未生成完整报告或运行被取消时跳过 Pages 发布。不同源码分支发起的巡检共用发布并发组。巡检和测试任务的仓库内容权限均为只读，只有 Pages 部署任务拥有 `pages: write` 和 `id-token: write`。

只要有任一路由校验失败，任务会向工作流中配置的通知接口 POST `{"text":"..."}`，使用仓库 Secret `NOTIFY_TOKEN` 作为 Bearer 令牌。每轮只发送一条汇总，包含失败数、最多 10 条失败路由及原因、本次 Actions 报告链接；全部通过时不推送。令牌不会写入源码、报告、Pages 产物或消息正文。报告打包或上传失败时仍会尝试通知；接口超时或非 2xx 会记录通知步骤失败，但允许 workflow 继续成功，不重试以避免重复消息。

### 脚本市场与 GitHub Pages

页头齿轮按钮打开设置弹窗，保存 Worker 的 `baseURL` 和 `token`。巡检结果的产物 / 失败原因列提供 Plus 图标（添加示例），按脚本的路径参数、查询参数说明及公开示例动态显示表单，生成 GET URL 和 POST curl，支持复制。「复制 Debug 链接」使用 `/debug` 加脚本声明的原始路由，不包含访问别名添加的 `/rss`、`/atom`、`/api/rss` 等前缀，保留 baseURL 的路径前缀、全部参数及 token。GET 和 Debug 的 token 位于 query，POST 的 token 位于 Authorization 请求头，查询参数通过 JSON 请求体发送。点击「保存示例」会按脚本文件和完整路由分别保存多个参数示例，每个示例单独一行，与产物或失败原因并排对照。点击示例打开并修改，点击 × 删除；刷新后仍保留。旧版单组参数自动兼容为一个示例；设置及参数仅存当前站点的 localStorage，其中 token 为明文，不会上传到报告。浏览器禁用存储时会显示保存失败。

首次发布前，在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。无需新增 Secret；报告通过 Pages artifact 部署，不使用 Git 分支发布。

定时或手动运行后，`routes` 任务把三份公开报告及图标、响应正文、Debug 详情复制到独立目录并上传 Pages artifact；`pages` 任务用官方 Actions 部署，默认地址为 **https://ltaoo.github.io/findrss-scripts/**。首页是「脚本市场（Script Market）」，按脚本展示名称、路径、版本及脚本自身的内嵌图标，提供 RSS、Hot、Clip、Detect 分类，支持按名称、文件路径或路由搜索。文件路径直接打开 `master` 分支 Raw 源码，旁边图标复制 Raw 地址。版本号位于标题下方，巡检通过数量位于卡片右侧，点击巡检状态打开结果弹窗，可点击遮罩或关闭按钮关闭。每个 ScriptExample 独占一行：RSS 图标在新窗口打开 Pages 中对应响应文件的 URL，点击结果列的成功或失败状态打开 Pages 的 `details/` 下对应的 Debug JSON；失败原因显示在失败状态下方。复制结果的 Toast 显示在当前最上层弹窗内或页面上，在 2.5 秒后自动关闭，连续复制会重新计时。README 和 JSON 保留原有巡检用途。搜索、复制和巡检弹窗需要 JavaScript；Clipboard API 不可用或拒绝时会尝试选中文本复制，两种方式均失败则提示手动选择文本复制。

`pages` 任务只授予 `pages: write` 和 `id-token: write`，使用 `github-pages` 环境。只要 Pages artifact 成功上传，即使 `routes` 因发布或通知失败而变红，也会继续部署这份页面；取消运行或没有生成完整报告时跳过。HTML 只包含脚本目录元数据和巡检摘要，Pages artifact 包含 HTML、JSON/Markdown 报告、图标、响应正文和 Debug 详情，本机凭据文件不会进入其中。页面是最近一次成功部署的快照，通知同时附有页面入口和本次 Actions 链接；本轮 Pages 发布完成后页面才更新，发布失败时仍保留上次快照。

页面使用 Timeless 0.34.2：`scripts/script_market_view.js` 是 Node SSR 与浏览器 hydration 共用的 View，`scripts/script_market.js` 维护业务 Model，`scripts/script_market.css` 保留原有样式。`scripts/render_route_report.js` 先生成完整页面，再内嵌同版本运行时、交互代码及公开目录数据；浏览器复用 SSR 节点后才读取 localStorage 中的设置与示例。Timeless 资源来自构建时固定的 FindRSS 运行时，原有单文件 HTML 和发布流程保持一致。

对已有结果也可以在本地单独生成 HTML，无需重新访问上游：

```sh
node scripts/render_route_report.js
```

该命令读取 `reports/routes.json` 和已构建的 `dist/scripts.js`，写入 `reports/index.html`，并沿用报告中的 `mode`：本地巡检（`--local` 或回环地址）记录为 `dev`，产物和详情使用相对当前报告目录的 `./responses/`、`./details/` prefix，可直接打开本地文件；其他巡检记录为 `release`，使用 GitHub Pages 的公开地址 prefix。未记录 `mode` 的旧报告按 `release` 处理；没有 `detail_file` 的旧结果只显示已有产物。本地查看时需保留报告旁的 `responses/`、`details/` 目录。

Worker 构建、巡检完成及单独重新渲染报告时，都会将 `reports/index.html`、`reports/icons/`、`reports/responses/` 和 `reports/details/` 同步为静态资源。同步保留资源根目录，`npm run dev` 使用轮询监听，确保本地文件事件不可靠时也能收录新生成的 JSON；完成巡检后无需手动复制文件。首页和资源无需令牌，API 和 Debug 仍保留鉴权。没有报告文件的构建仍可正常启动，首页返回 404。

| 阶段 | 校验 |
| --- | --- |
| 请求 | 请求完成且 HTTP 为 2xx，连接错误、超时、重定向、4xx/5xx 失败 |
| 响应 | 正文读取完成、非空、不超过 24MB |
| 格式 | Content-Type、JSON 结构（`/api/rss` 还检查标题、来源链接与条目）、图片文件签名、HTML 节点 |
| 输出 | 命中预期脚本和 handler；标题及来源链接、条目数、稳定且唯一的 ID、条目链接与日期；热榜排名和热度；剪藏非空正文；检测结果成功且快照完整 |

上游内容随时间变化，在线检查使用内容约束；脚本特定的解析、排序、媒体及错误行为由 `npm test` 的固定回包夹具验证。真实巡检失败不会被空数组、假数据或预期错误码当作成功。

### 检查样本与预期

默认访问每条路由的 `example`，默认要求至少 1 个条目。示例名称由各路由的 `example_name` 声明；账号、章节或图片随上游变化失效时，需要用有效且在白名单内的地址更新。合法的空发布仓库可显式设 `min_items: 0`；仍会检查结构、标题、来源和 handler。

GitHub 巡检配置保存在 [`.github/route-checks.json`](../.github/route-checks.json)，由 `scripts/check_routes.js` 在执行巡检时读取，工作流通过 `ROUTE_CHECK_CONFIG` 指定文件路径，本地未指定时也读取该文件。配置不参与构建，不写入 `dist/`，Worker 不读取或导入它，修改后无需重新部署 CF。

配置的键是 `格式 空格 完整路由模式`，可在 `dist/routes.json` 找到；其中格式为 `rss_json`、`hot`、`clip` 或 `detect`，路径均以 `/api` 开头。每个键支持样本数组，也兼容原来的单个对象；脚本 `example` 默认始终参与巡检，配置样本作为额外内容追加；同一请求地址只检查一次，配置中的名称和校验规则合并到该样本。数组不能为空；未知路由、字段错误或跨站样本会在发请求前报错。GitHub Secret `ROUTE_CHECK_CASES` 使用相同格式，按配置键覆盖文件中的整组样本，不逐项合并。只允许覆盖 `example`、`name`、`min_items`、`min_text_length`、`source_host`、`title_includes`，不能跳过检查项。`example` 必须指向当前 Worker，不允许跨站发送访问令牌。可选的 `name` 必须为非空字符串，在终端日志、HTML、Markdown 和 JSON 中标识样本；公众号样本使用搜索响应的 `nickName` 作为名称、`userName` 作为路径中的账号。

```json
{
  "rss_json /api/rss/wxmp/:account?": [
    { "name": "知乎日报", "example": "/api/rss/wxmp/gh_e59ba9dfaa66" }
  ],
  "rss_json /api/rss/github/:org/:pro/release": [
    {
      "example": "/api/rss/github/cloudflare/workers-sdk/release",
      "title_includes": "cloudflare/workers-sdk",
      "min_items": 1
    }
  ]
}
```

巡检只读取 `dist/routes.json` 中的 `/api/rss`、`/api/hot`、`/api/clip` 和 `/api/detect` 路由；`/rss`、`/atom`、`/hot`、`/clip`、`/detect` 及脚本声明路径是访问别名，不单独巡检。仓库配置包含公众号、视频号，以及 YouTube、Instagram、微博、小红书、X（推特）、Bilibili 和知乎的 `/api/rss` JSON 样本；后七个平台中 Instagram 和 Bilibili 各为 21 个账号、知乎为 19 个，其余平台各 20 个，YouTube 视频与 Shorts、Bilibili 动态与视频投稿分别检查同一组账号。每条已注册路由的所有样本通过才算成功，任一样本失败即为失败；Markdown、通知和 JSON 汇总计数仍以路由为单位，JSON 的 `samples` 保留逐样本详情。HTML 市场卡片按下述 ScriptExample 计数，表格逐实例显示状态。

### ScriptExample（脚本实例）

`ScriptExample` 表示某个脚本、某条路由的一组参数及其巡检结果。页面 Model 统一合并脚本自带实例、公开巡检配置和本地手动实例，View 只渲染实例并调用 Model 方法。结构定义位于 [`scripts/script_examples.js`](../scripts/script_examples.js)。

| 字段 | 含义 |
| --- | --- |
| `id` | 路由内稳定标识；公开实例按请求路径和排序后的 query 散列匹配，忽略鉴权 `token` |
| `name` | 实例名称；脚本可用路由的 `example_name` 声明默认名称，未命名时用参数值显示，没有参数时为「默认实例」 |
| `source` | `script`（脚本默认）、`config`（巡检样本）、`manual`（本地保存） |
| `values` | 路径和查询参数的字符串键值，不包含鉴权 `token` |
| `ok` | `true` 成功、`false` 失败、`null` 未巡检 |
| `artifact` / `detail` | 可选的 `{ url, label }` 产物和详情入口 |
| `reason` | 可选的失败原因 |

每个实例在巡检表格中占一行；同路由的标题和路由单元格使用 `rowspan` 合并。「实例 / 产物」列表头的 Plus 添加实例；多路由脚本在表单内选择目标路由。实例内容不带卡片边框，首行名称可点击回填表单，名称右侧的 RSS 图标打开产物；结果列的成功或失败状态链接打开详情，失败原因显示在失败下方。配置实例按实际请求匹配结果，不按数组位置匹配。同请求的默认和配置实例合并，保留配置名称；不同 query 的实例分别匹配。

脚本默认实例始终可见并默认参与巡检，巡检配置仅追加额外样本；旧报告中未实际检查的默认实例仍显示「未巡检」，重新巡检后更新为实际结果。手动保存只写入 localStorage，不会执行巡检或自动加入 GitHub 配置；它们独立显示「未巡检」，计入卡片总数，不计入成功数。旧报告中未匹配公开配置的样本保留其名称、路径和结果，但不把私有 query 回填到表单。

本地也可以运行同一巡检：

```sh
npm run build
npm run check:local                            # 连接 npm run dev，默认 http://127.0.0.1:8801
CHECK_BASE_URL=http://127.0.0.1:8081 npm run check:local   # 其他本地端口
CHECK_BASE_URL=https://你的Worker地址 npm run check:routes
```

`--local` 未指定 `CHECK_BASE_URL` 时使用 Wrangler 的开发地址 `http://127.0.0.1:8801`；连接回环地址时若未设置 `CHECK_ACCESS_TOKEN`，会自动读取被 Git 忽略的 `.dev.vars` 中的 `ACCESS_TOKEN`，不会把本地令牌发送到远端站点。需要鉴权时也可通过 `CHECK_ACCESS_TOKEN` 提供。缺少地址会失败并提示配置；缺少上游 Cookie/API Key/设备、验证页或空内容会记录为失败，不会自动忽略。巡检报告保留 Worker 返回的业务码和描述，详细上游问题可结合 Workers Logs 与对应脚本夹具定位。

本地巡检同样生成 `reports/details/`，成功和失败样本都保存 Debug JSON；本地报告中的「查看详情」使用 `./details/` 相对链接，直接打开本轮生成的文件。启动 `npm run dev` 后运行 `npm run check:local` 即可，无需 GitHub 环境或发布 Pages。

### 复跑失败路由

`npm run replay:routes` 读取巡检报告中的失败项，直接请求已部署站点并重新分类，结果写入 `reports/replay.json`（默认读取 `reports/routes.json`）：

```sh
npm run replay:routes                                      # 复跑全部失败项
npm run replay:routes -- --concurrency 1                   # 单路复跑，降低并发干扰
npm run replay:routes -- --file hot/qidian                 # 只复跑某脚本
npm run replay:routes -- --report reports/replay.json --class exceeded_resources
npm run replay:routes -- --base http://127.0.0.1:8801 --dev-vars
```

分类包括 `passed`、`exceeded_resources`、`exceeded_cpu`、`cookie_required`、`config`、`upstream`、`script`、`error`、`timeout`、`platform_error`、`server_error`、`http_error` 和 `network_error`。`--all` 复跑所有路由而不仅是失败项。`--class exceeded_resources` 复跑通用资源超限页，`exceeded_cpu` 仅用于回包明确说明 CPU 超限的情况；复跑 1102 仍须结合 Workers Logs 确认具体资源。

## 错误响应

脚本上游 HTTP 请求默认时限为 30 秒，包含获取响应及正文读取，Fetch 和 TCP 传输均适用；显式设置的 `timeout_ms` 优先，允许 1–60000 毫秒。X 用户主页的请求时限为 30 秒，主客户端脚本为 60 秒；GraphQL 请求使用默认 30 秒，引用原帖补取仍为 3 秒。`fetchText` 在收到 HTTP 200 后读取正文超时，也会返回 `UPSTREAM_TIMEOUT`（HTTP 504），Debug 保留上游状态及正文读取耗时。

### Worker exceeded resource limits（1102）

这是 Cloudflare 在平台层终止执行产生的错误，脚本无法捕获，也无法渲染 Debug 页。CPU 和内存超限都会返回相同的 1102 / `Worker exceeded resource limits` 页面，因此巡检将其标记为 `EXCEEDED_RESOURCES`，不能仅凭页面断定 CPU 超限。先在 Workers Logs 或 `npx wrangler tail --format json` 查看 `outcome`：`exceededCpu` 表示 CPU 超限，`exceededMemory` 表示内存超限。网络请求等待时间不计入 CPU，沙箱初始化、JSON 解析和结果转换等执行时间会计入。见 [Cloudflare Error 1102](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1102/)。

本项目使用 QuickJS/Wasm 执行脚本，大页面解析和多条详情补查会消耗 CPU。YouTube Shorts 从频道页获取客户端版本后，优先通过轻量视频元数据补齐真实发布日期，避免为每条视频下载完整详情页；旧页面缺少客户端版本时保留 HTML meta 解析。日期补查最多并发 4 个请求，单次最多 10 秒，总预算 60 秒（已开始的一批最多再等待 10 秒）；失败或到达预算时保留全部条目，不伪造日期。Shorts 列表页单次最多等待 30 秒，兼容并发抓取大页面时的正文读取耗时；普通视频路由使用默认的 30 秒超时。

Workers Free 每个 HTTP 请求只有 10 ms CPU。订阅入口与其它入口一样在请求内同步执行，同样受这一额度限制；不能假定去掉队列就获得更多 CPU。Workers Paid 的默认 HTTP CPU 上限为 30 秒，CPU 配置是否可用由平台校验。`limits.cpu_ms` 不会升级账号套餐；`AbortSignal.timeout` 控制等待时长，同样不能提高 CPU 额度。额度和诊断字段见 [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/)。

当前账号为 Free；2026-11-17 部署时，Cloudflare 以错误 `100328` 拒绝了 `limits.cpu_ms: 30000`，因此仓库不设置不受套餐支持的 CPU 配置。抖音签名使用加密 KV 缓存，配置 InstaBox 后首次生成和失效刷新在远端执行；未配置时仍在本地计算，可能超过免费额度。签名缓存命中时不启动远端机器，也不初始化签名 SDK；Cookie、UA、作者、条数或游标变化会使用独立缓存。切换至 Paid 后才可显式配置 `limits.cpu_ms`。

2026-11-02 用生产同版本 QuickJS 实测：即使不计上游请求，每次执行先要实例化沙箱（约 4 ms）并编译运行内置工具与脚本（约 5 ms），已经接近 Free 的 10 ms 预算。`npm run replay:routes --all --concurrency 10` 复跑 140 条路由得到 40 条资源超限页，与巡检报告的 40 条无业务码 503 完全一致；旧分类器将它们全部记为 `exceeded_cpu`，该标签本身不能证明 CPU 超限。`wrangler tail` 捕获的终止事件中，kuaishou、mastodon、mktnews、tencent、thepaper 等路由均为 `cpuTime: 10`、`wallTime` 仅 12–23 ms，支持这些已捕获事件的 CPU 预算在脚本开始请求上游前就被沙箱初始化耗尽，不能据此外推所有 1102。同一批路由以 `--concurrency 5` 复跑时没有超限，通过的路由实测 33–161 ms CPU；这些是当次观测结果，不是平台保证。

大页面解析会进一步放大差距：`hot/fastbull.js` 的头条页约 475 KB，`document_nodes` 建树约 307 ms，选择行约 111 ms，逐行取标题约 126 ms；线上 tail 记录到该路由 `cpuTime: 2019`、`outcome: exceededCpu`。这里的 CPU 结论来自 tail 日志，巡检仅凭通用 `text/html` 平台错误页仍标记为 `EXCEEDED_RESOURCES`。

结论：这不是单个脚本可以修掉的 bug，也无法靠优化解析把 475 KB 页面的完整 DOM 建树降到 10 ms 以内。要稳定运行 Hot、Debug 等同步执行 QuickJS 的入口，需要改用 Workers Paid（默认 30 秒）或把脚本执行移出 Worker。升级后仍可对 `hot/fastbull.js` 这类大页面改为定向提取（只截取列表区域或内嵌 JSON），以降低延迟和费用，但不应把它当作 Free 额度的替代方案。

### 脚本业务错误

普通路由的错误统一返回 `error`、`code`、`message`，匹配到脚本时还包含 `file`。`error` 保留原有错误码字段，`code` 与它相同，客户端应按 `code` 判断错误类型；描述可随排查建议更新。HTTP 状态按错误类型返回，不再全部使用 502。

例如未配置可用于 Instagram 请求的 Cookie，返回 HTTP 503。诊断信息只列出来源站点、权限标识、声明的 Cookie 名称和筛选原因，不包含 Cookie 值：

```json
{
  "error": "COOKIE_REQUIRED",
  "code": "COOKIE_REQUIRED",
  "message": "站点 https://www.instagram.com 的 Cookie 同步数据中没有权限 account_0 允许的名称（csrftoken、datr、ds_user_id、ig_did、mid、rur 等 7 个），请求 https://www.instagram.com/katarinabluu/ 无法携带 Cookie。请在 Cookie 同步中勾选该站点后重新上传",
  "file": "rss/instagram.js"
}
```

已同步但被域名、路径、Secure 或过期时间过滤时，`message` 会改为列出对应 Cookie 名称和不可用原因。

错误码、公开描述和 HTTP 状态统一维护于 [`worker/errors.js`](../worker/errors.js)，复用固定生产运行时已有的业务码。包含 Cookie 缺失、上游登录失效、拒绝访问、限流、连接失败、超时、响应不匹配，以及参数、配置、访问鉴权、路由、采集能力、脚本输出和内部错误。

Cookie 在脚本实际携带 Cookie 请求上游时检查：没有匹配当前站点、路径且未过期的 Cookie 时返回 `COOKIE_REQUIRED`，`message` 指出缺失的名称或过滤原因；声明权限但未使用 Cookie 的路由仍可匿名运行。已发送 Cookie 后被上游要求登录则返回 `UPSTREAM_AUTH_REQUIRED`，不能仅凭它判断 Cookie 一定过期。脚本已识别的响应错误使用 `UPSTREAM_INVALID_RESPONSE`；未知脚本异常保留 `SCRIPT_FAILED`。普通错误回包不透传原始异常、Cookie、令牌、上游正文或堆栈。

### Debug 诊断页

参考 FindRSS Worker 的 `/debug`，对脚本声明的路径加 `/debug` 即可调试；也可直接在现有完整路由前加 `/debug`，查询参数保持不变：

| 普通路由 | Debug 路由 |
| --- | --- |
| `/rss/github/ltaoo/wx_channels_download/release` | `/debug/github/ltaoo/wx_channels_download/release` |
| `/api/hot/hackernews` | `/debug/hackernews` |
| `/api/clip/github/ltaoo/findrss-worker` | `/debug/github/ltaoo/findrss-worker` |
| `/api/detect/github/ltaoo/findrss-worker/releases.atom` | `/debug/github/ltaoo/findrss-worker/releases.atom` |
| `/fanqienovel/chapter/123` | `/debug/fanqienovel/chapter/123` |
| `/img/apple?url=...` | `/debug/img/apple?url=...` |

例如 `/debug/rss/github/ltaoo/wx_channels_download/release`、`/debug/api/hot/hackernews` 和 `/debug/hot/hackernews` 也可访问。`dist/openapi.json` 只包含四个 `/api` 前缀接口，不包含 Debug；`/api/routes` 仍列出全部普通路由及别名。

Debug 成功、失败均返回 HTML，失败保留对应业务码的 HTTP 状态，无需设置 `Accept`。页面展示脚本文件、版本、路由与 handler 索引，请求路径、路径参数、查询参数、部分请求头和鉴权状态，执行阶段、总耗时、失败详情与沙箱堆栈、执行日志，以及上游请求的完整 `url`（包含查询参数及签名参数，每次重定向分别记录）、方法、主机、路径、状态、传输方式和凭据发送情况。成功时显示脚本原始返回值，不转换 RSS/Atom XML，也不额外抓取图片描述指向的二进制。每次重新执行并返回 `Cache-Control: no-store`。

发送 `Accept: application/json` 时返回与 HTML 页面相同的诊断数据，额外带有 `status` 和 `code`，沿用鉴权、HTTP 状态和脱敏规则；该形式用于巡检详情归档。默认浏览器访问仍返回 HTML，普通 API 接口不受此设置影响。

「阶段耗时」表展示每个主阶段从请求开始的偏移和耗时：鉴权与路由、参数与配置、Cookie 与浏览器状态读取、沙箱排队、QuickJS/Wasm 初始化、上下文与工具初始化、脚本执行、输出读取与校验、日志收集、沙箱释放、浏览器状态保存和调试信息整理。主阶段互不重叠，合计等于页头总耗时；失败时同样保留已执行阶段。「外部调用明细」分别记录 HTTP、浏览器和设备调用，耗时已包含在主阶段内，并行调用不能相加。每次 HTTP 请求、重定向和重试的上游记录包含开始偏移、总耗时、获取响应、正文读取、文本解码与传入沙箱的耗时；TCP 进一步拆分连接（含 DNS/TCP/TLS）、发送、等待并读取响应头、读取正文和解压，这些子阶段包含在「获取响应」内。计时使用平台时钟，表示经过时间而非 CPU 时间；[Workers 时钟仅在 I/O 后更新](https://developers.cloudflare.com/workers/runtime-apis/performance/)，纯计算阶段可能显示 0 ms，不代表没有开销。总耗时不包含调试 HTML 生成、页面传输和浏览器渲染。旧请求未采集阶段计时，需更新部署后重新请求。

Debug 沿用 `ACCESS_TOKEN` 鉴权及凭据配置保护，支持请求头或 `?token=`。鉴权、配置或路由匹配失败同样返回诊断 HTML，脚本尚未执行时不会有上游记录。查询参数 `token` 在执行脚本前移除；请求上下文对 Cookie、Authorization、secret、password 和 API Key 等敏感字段脱敏，不显示环境变量配置值；上游记录不显示凭据请求头的值，但完整 `url` 保留实际查询参数，可能包含令牌或签名。日志、错误文本与脚本原始输出保留实际内容，可能包含上游正文或脚本自行记录的信息，分享诊断页前请检查内容。页面将内容转义为文本，并禁止脚本执行及外部资源加载。

Cloudflare 配置字段见 [Wrangler 官方配置文档](https://developers.cloudflare.com/workers/wrangler/configuration/)。实际发布前需有自己的 Cloudflare 账户授权；本地打包成功不代表所有第三方站点允许来自 Cloudflare IP 的请求。
