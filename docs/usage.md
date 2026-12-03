# 详细使用说明

独立脚本位于本仓库的 `hot/`、`rss/`、`clip/`、`detect/` 和 `get/`。每个文件内嵌平台请求与解析逻辑，只依赖 FindRSS 宿主 SDK，可单独复制导入。下文的测试与构建命令在本仓库根目录运行。完整清单见[仓库首页](../README.md)。

# 脚本示例

## 区域剪藏

剪藏是 `kind = "clip"` 的平台脚本，与 RSS、Hot 共用导入、Debug 和发布流程。[完整契约](../clip/README.md)、[GitHub README 平台脚本](../clip/github.js)、[通用网页兼容脚本](../clip/website.js)。节点提取与样式冻结由 `ctx.clip.capture` 共享提供。后台剪藏记录选择已发布且启用的脚本和具体路由，配置刷新策略；旧记录自动关联通用网页脚本，保留固定链接和快照。使用浏览器采集时需要 `BROWSER` 绑定，浏览器不会自动注入 Cookie。

## 内容提取

`get/youtube.js` 先访问观看页，再获取视频、音频直链与播放清单。调用 `/api/get/youtube/get?url=<编码后的 YouTube 链接>`，支持 GET 和 POST JSON；结果字段、音视频分离和地址有效期见 [Get 脚本说明](../get/README.md)。

`get/bilibili.js` 支持 BV/av 视频、分 P 和 b23 短链。调用 `/api/get/bilibili/get?url=<编码后的 B 站链接>`，视频链接带 `?p=2` 时提取第 2 P，默认第 1 P。结果中的 DASH 音视频可能分离，可选已授权 Cookie。

`get/wxmp.js` 直接读取公众号页面，无需外部接口配置。调用 `/api/get/wxmp/get?url=<编码后的公众号链接>`，支持图文、多图、实况图、正文视频和独立视频页；完整链接保留 `__biz`、`mid`、`idx`、`sn`、`chksm` 等参数。文章详情保留有序列表和代码块，资源统一包含下载地址与请求头。

当前提供参考 `wx_channels_download/pkg/scraper` 的全部 26 个平台 Get 脚本，统一使用 `/api/get/<脚本名>/get?url=...`。书籍、剧集和网盘分享返回 `collection`；章节返回文章正文；具体作品返回图文或媒体。平台清单、账号条件、附件和加密资源说明见 [Get 脚本说明](../get/README.md)。

Get 脚本使用统一结构：`content` 保存内容与 `source_url`，`account` 保存作者，`content_details[].data.variants` 保存视频变体，`resources` 保存视频、音频、图片和封面。下载读取 `resources[].endpoints[]` 的 `url/headers`。

## RSS 与热榜

RSS 脚本从 `@findrss/core` 导入 `RSSScript` 和 `Result`，从 `@findrss/util` 导入 `utils`；平台请求、解析和错误传播均在当前脚本中完成。

两类脚本都通过 `export const route = { path, handler, ... }` 或 `routes` 注册路径，模块级 `export const kind = "rss"` / `"hot"` 区分脚本类型；未声明时兼容文件头 `/** RSS */` / `/** HOT */` 和基类推断。脚本声明的 `route.path` 始终可以直接访问，访问前缀由 `kind` 决定：RSS 可使用 `/rss`、`/atom`（XML）和 `/api/rss`（JSON），Hot 可使用 `/api/hot` 或 `/hot`（JSON）；Clip、Detect 和 Get 分别使用 `/api/clip`/`/clip`、`/api/detect`/`/detect`、`/api/get`/`/get`。`/debug/<path>` 返回诊断 HTML。例如 Hot 脚本注册 `/douyin/aweme/v1/web/hot/search/list`，可访问 `/douyin/aweme/v1/web/hot/search/list`、`/api/hot/douyin/aweme/v1/web/hot/search/list` 或 `/hot/douyin/aweme/v1/web/hot/search/list`。路径参数和查询参数保留，仍需满足路由公开性、访问凭证及 Cookie 授权要求。

每个脚本通过 `export const platform = { name, icon }` 声明来源，`icon` 已直接内嵌对应的 SVG 源码；多路由共用此对象，也可用 `route.platform` 覆盖。正式版本发布成功后才收集来源到数据库，供订阅广场与后台来源筛选 Select 使用，保存草稿和 Debug 不注册来源。

可用 `export const tags = ['科技', '文章']` 声明共用标签，或用 `route.tags` 逐条覆盖（`[]` 表示无标签）。每条路由最多 13 个不同标签，每个为去除首尾空白后的 1–32 字符且不含控制字符。正式发布后聚合为 discover 和后台的可选标签，新建自有源时按匹配路由预填，可手动修改；草稿和 Debug 不注册标签。标签属于脚本元数据，不是 handler 返回的 feed 字段。

复制单个 `.js` 到管理后台 `/admin/scripts` 的 RSS Tab，可保存草稿、运行 Debug，确认后发布。同一主路由可用 `/rss/<path>`、`/atom/<path>` 获取订阅，或 `/api/rss/<path>` 获取 JSON。章节正文等附加路由没有命名空间，直接按声明路径返回 HTML。

## 选择脚本

以下路径为脚本声明的主路由，订阅时在前面加 `/rss`、`/atom`（XML）或 `/api/rss`（JSON），也可直接访问声明路径，并将 `:参数` 替换为实际值。标注 Cookie 的脚本需先同步对应站点的 Cookie，并在后台确认脚本权限；微信公众号和视频号需连接支持对应能力的设备。

| 脚本 | 主路由 | 采集内容与使用要求 |
| --- | --- | --- |
| [哔哩哔哩](../rss/bilibili.js) | `/bilibili/:userid/dynamic`、`/bilibili/:userid/upload/video` | UP 主动态与投稿视频；`userid` 为数字 UID，需授权 Cookie |
| [YouTube](../rss/youtube.js) | `/youtube/:handle`、`/youtube/:handle/shorts` | 频道视频与 Shorts 首屏列表；`handle` 的 `@` 可省略，需授权 Cookie |
| [知乎](../rss/zhihu.js) | `/zhihu/people/:user` 等 8 条路由，见下方 | 动态、回答、视频、提问、文章、专栏、想法与收藏夹；需授权 Cookie |
| [微博](../rss/weibo.js) | `/weibo/u/:uid` | 用户微博及图片、视频；`uid` 为数字用户 ID，需授权 Cookie |
| [X](../rss/x.js) | `/x/:username` | 用户推文，读取上游返回的一页；用户名的 `@` 可省略，需授权 Cookie |
| [Instagram](../rss/instagram.js) | `/instagram/:username` | 用户首屏图片、视频与多图作品，保留发布时间；需授权登录 Cookie |
| [Pixiv](../rss/pixiv.js) | `/pixiv/users/:uid` | 用户插画列表（主页 `/users/:uid` 与 `/illustrations`）；`uid` 为数字 ID，公开 AJAX 接口批量读取标题、封面、标签与发布时间，默认补全多图作品的完整图集；加 `?full=false`（或 `0`）仅返回封面，`?limit=` 控制返回数量（1–100，默认 30） |
| [Civitai](../rss/civitai.js) | `/civitai/user/:username`、`/civitai/user/:username/images` | 用户模型列表（主页 `/user/:username` 与 `/models?username=`）与图片列表（`/user/:username/images`）；`username` 为用户主页后的名称，模型路由每个模型取最新版本，保留完整预览图集，输出标题、封面、标签、基础模型与下载链接，图片路由按帖子合并图集并补齐分页，按发布时间倒序输出图片、提示词、模型与尺寸并链接到帖子详情页；`?limit=` 控制模型数量或首次扫描的图片数量（1–100，默认 30），同帖图片合并后条目数可能更少，图集不受此数量截断；`?nsfw=false`（或 `0`）仅订阅 SFW 内容，默认包含 NSFW |
| [抖音](../rss/douyin.js) | `/douyin/user/:sec_uid` | 作者视频与图集；使用主页 `/user/` 后的 `sec_uid`，需授权 Cookie |
| [快手](../rss/kuaishou.js) | `/kuaishou/profile/:user_id` | 作者最新一页作品；使用主页 `/profile/` 后的 ID，需授权完整登录与验证 Cookie |
| [小红书](../rss/xiaohongshu.js) | `/xiaohongshu/user/profile/:uid` | 默认读取首屏笔记和封面，无可用 Cookie 时匿名访问 rednote.com；加 `?full_content=true`（或 `1`）逐条请求详情获取完整正文、图集和视频；`uid` 为 24 位十六进制 ID |
| [Telegram](../rss/telegram.js) | `/telegram/channel/:username` | 公开频道文本、照片与视频；用户名的 `@` 可省略，无需 Bot Token |
| [微信公众号](../rss/wxmp.js) | `/wxmp/:account?` | 文章与图集；使用公众号微信号或原始 ID，配置完整 `api_url=https://dhub.funzm.com/api/wxmp/biz/msg/list` 及 `auth_token`，直接 POST 到该地址 |
| [微信视频号](../rss/wxchannels.js) | `/wxchannels/:account` | 视频、图集、Live Photo 与直播；使用视频号 `username`，配置完整 `api_url=https://dhub.funzm.com/api/wxchannels/contact/feed/list` 及 `auth_token`，直接 POST 到该地址 |
| [番茄小说](../rss/fanqienovel.js) | `/fanqienovel/book/:book_id` | 完整章节目录与正文代理；ID 来自详情页 `/page/` 后的数字 |
| [起点中文网](../rss/qidian.js) | `/qidian/book/:book_id` | 完整跨卷目录与正文代理；需授权 Cookie，付费章节需有效阅读权限 |
| [七猫小说](../rss/qimao.js) | `/qimao/book/:book_id` | 完整章节目录，按更新时间倒序输出，不抓取正文；ID 来自 `/shuku/<ID>/`；可选授权验证 Cookie |
| [69 书吧](../rss/69shuba.js) | `/69shuba/book/:book_id` | 完整章节目录，不抓取正文；ID 来自 `/book/<ID>.htm`；访问验证时通过 BROWSER 绑定读取页面 |
| [天天看书](../rss/ttk.js) | `/ttk/book/:book_id` | 完整章节目录，不抓取正文；标识来自目录页 `/novel/chapters/<ID>/index.html` 中的 `<ID>` |
| [Apple App Store](../rss/apple.js) | `/apple/apps/update/:country/:id/:platform?` | 应用版本更新；使用 App Store 链接中的地区与应用 ID |
| [GitHub](../rss/github.js) | `/github/:org/:pro/release` | 公开仓库最近的发布列表、版本标题与更新说明；无需 Cookie 或 API Token |
| [红果短剧](../rss/hongguo.js) | `/hongguo/series/:series_id`、`/hongguo/search/:keyword` | 按集数倒序的分集订阅与剧集搜索；`series_id` 来自官网详情页 `/detail?series_id=` 或播放页。条目附件指向 `/hongguo/video/:series_id/:vid` 媒体代理，转发官网公开的 360p MP4 并附带 Referer；付费/加密集官网只提供预览或不提供直链，播放会返回明确错误 |
| [爱奇艺剧集](../rss/iqiyi.js) | `/iqiyi/series/:album_id` | 数字专辑 ID，来自接口的 `albumId` / `qipu_id`；自动展开惰性选集目录 |
| [腾讯视频剧集](../rss/vqq.js) | `/vqq/series/:cover_id` | 官网 `/x/cover/<ID>.html` 中的剧集 ID；自动加载选集标签和后续分页 |
| [优酷剧集](../rss/youku.js) | `/youku/series/:show_id` | 官网 `/v_nextstage/id_<ID>.html` 中的剧集 ID，或播放页 `s` 参数；通过 HTTP 直接读取 MTOP 正片目录和选集范围分页，无需浏览器或登录 Cookie |
| [芒果TV剧集](../rss/mgtv.js) | `/mgtv/series/:collection_id/:video_id` | 官网 `/b/<专辑 ID>/<视频 ID>.html` 中的两个 ID；自动加载已发布完整视频的分页目录 |

参考 so-novel 增加的 30 个小说书源及已支持的 69书吧，见 [小说章节订阅](novel-sources.md)。新脚本读取全部目录分页，只输出章节标题与原站链接。

抖音支持 `?count=18&max_cursor=0`（每页最多 30 条），Telegram 支持 `?before=<消息 ID>`，微信公众号和视频号支持 `?offset=<游标>`。微信公众号也可使用 `/rss/wxmp?username=wow36kr`，与 `/rss/wxmp/wow36kr` 等价；图片代理需配置 `FINDRSS_HOSTNAME`。

优酷首屏及分页需要本仓库的运行时响应头补丁（`npm run build` 自动安装）；已有部署需同时更新运行时，仅替换脚本无法获取匿名 MTOP 令牌。选集范围来自官网标签，自动签名，令牌请求最多尝试三次，并校验缺集及分页是否推进。例如 `/api/rss/youku/series/befb7ad5604548a79b70` 可读取《中国十大王朝》100 期正片。目录可能包含 VIP、SVIP 和收官礼条目，官网列出不代表当前账号具备播放权限。

抖音作者作品需要本仓库运行时补丁提供的动态 SDK 加载能力。宿主访问抖音首页，在隔离 QuickJS 模拟环境执行前置校验与 SDK 初始化，读取页面当前引用的 BDMS 和安全 SDK 后生成签名；无需启动 Chromium 或配置 `BROWSER`。相同请求参数、Cookie 和 User-Agent 复用完整的签名 URL、签名时间与请求头，缓存命中时跳过签名器初始化和 SDK 执行；作者、分页、数量或登录态变化时分别签名。签名与 SDK 持续缓存，收到明确的 Argus 签名拒绝或 HTTP 200 空回包时，清除对应签名、重新读取官网 SDK 并重签重试一次；登录错误、普通 403 和限流不会触发重签重试。签名生成失败后下次调用可重新加载 SDK。

首页加载支持云端返回的官方 WAF SHA-256 校验脚本与 `__ac_nonce` 校验页，最多导航四次。BDMS 下载按官网 `srcList` 顺序尝试最多三个官方 CDN，主地址超时或下载失败时使用备用地址。

若云端出口仍被首页以 HTTP 403 拒绝，使用本次已核实的官方 SDK 备用地址实时下载 JS，签名失效后仍会先重试官网发现。备用地址不固定文件内容或哈希；官网停用该 BDMS 版本或迁移地址时，需要更新备用地址。

当前实例最多保留 256 组热点签名。配置 `COOKIE_KV` 和 `COOKIE_STORAGE_KEY` 后，完整签名也保存至 `douyin-signature:<SHA-256>`，使用现有密钥进行 AES-GCM 加密，可供其它实例和重启后的实例复用，直到上游拒绝后删除并重签。KV 的删除可能延迟传播，当前实例会排除刚被拒绝的旧签名；KV 不可用时退回实例内签名缓存，不影响已通过的 Cookie 授权与本次有效请求。此处只缓存签名，每次订阅请求仍实时获取作品。

登录 Cookie 只用于已授权作品接口，不发送给 SDK CDN，缓存键使用请求、Cookie 与 UA 的 SHA-256。指纹 Cookie 支持 `UIFID` 与新版 `UIFID_TEMP`，保持 Cookie 原名发送，并优先使用 `UIFID` 生成签名请求头。若 SDK 执行接口或网页初始化结构发生变化，会明确报错，需要更新兼容代码。已有部署需重新构建并部署运行时，仅替换 RSS 脚本无法更新宿主签名能力。

YouTube 普通视频根据页面中英文相对时间估算发布时间，月、年分别按 30、365 天计算；Shorts 页面未提供时间时不估算。小红书的用户 ID 不是小红书号。游客响应隐藏 noteId 时，小红书订阅以用户、发布时间和标题标识条目，链接指向 Rednote 用户主页；标题变化会产生新条目，此时完整正文需同步有效的 xiaohongshu.com 登录 Cookie。快手通过作品接口读取数据，需同步完整的登录与验证 Cookie，包括 `kuaishou.server.webday7_st`、`kuaishou.server.webday7_ph` 和 `kwfv1`；主页能打开不代表作品接口可用。

番茄小说正文路径为 `/fanqienovel/chapter/:chapter_id`，起点正文路径为 `/qidian/chapter/:book_id/:chapter_id`，直接返回 HTML，无需加 `/rss` 或 `/atom` 前缀。

## 路由与参数说明

四个长视频平台的剧集订阅均返回官网分集链接，保留 VIP 正片；播放仍需在官网登录并具备相应权限。没有视频直链或媒体代理。目录按集序倒序排列，有真实发行日期时按日期排序；不使用采集时间补造发布日期。发现错剧、集序冲突、目录缺页或分页不推进时返回错误。

例如订阅 `/rss/iqiyi/series/3993682943621001`、`/rss/vqq/series/mzc002001w361jz`、`/rss/youku/series/bcaa87c7834c46f99e7b`、`/rss/mgtv/series/914227/24771585`；同一路径将 `/rss` 换成 `/atom` 或 `/api/rss` 即可切换格式。爱奇艺参数是数字专辑 ID，不能直接填写 `a_` 后的短码；优酷参数是剧集 ID，不能填写 `X` 开头的视频 ID。脚本只读取公开目录，无需同步登录 Cookie；优酷首屏及分页通过 HTTP 自动获取匿名 MTOP 令牌并签名请求，不依赖可能拦截云服务器 IP 的详情页。

`rss/github.js` 读取 GitHub 的 Releases Atom 订阅。例如 `/rss/github/ltaoo/wx_channels_download/release`，Atom 地址为 `/atom/github/ltaoo/wx_channels_download/release`；`org` 为用户或组织名，`pro` 为仓库名。返回上游订阅包含的最近发布，保留预发布条目、更新说明 HTML、代码缩进及原文链接；上游仅提供更新时间时保留 `updated`，不补造发布时间。只读取公开仓库，不需要导入 GitHub Cookie。

`rss/apple.js` 参考 RSSHub 的 Apple Apps 路由，订阅 App Store 应用的版本更新。例如 `/rss/apple/apps/update/us/id408709785`；末尾可添加 `/ios`、`/macos`、`/tvos` 筛选平台，缺省或 `all` 合并全部平台，不支持的平台也按上游逻辑回退为全部平台。`?limit=100` 控制返回数量（1–1000，默认 100）。应用 ID 支持带 `id` 前缀或纯数字；地区和 ID 从 App Store 应用链接中获取。更新说明保留换行，条目按真实发布时间排序，平台和版本共同组成稳定 ID。

`rss/bilibili.js` 合并用户动态和投稿视频，导出 `/bilibili/:userid/dynamic` 与 `/bilibili/:userid/upload/video` 两条路由，`userid` 为 UP 主数字 UID。例如 `/rss/bilibili/650898515/dynamic` 和 `/rss/bilibili/650898515/upload/video`。动态支持 `offset` 游标，视频支持 `pn` 页码与 `ps` 每页数量。投稿视频条目附带 `video/x-bilibili` 播放器附件，与 YouTube 一样输出 RSS/Atom enclosure 和媒体分组；兼容 BV/av 编号，直接使用列表数据生成地址。已有后台脚本需替换并重新确认 Cookie 授权后发布，订阅地址需改用新路径。

`rss/zhihu.js` 导出 8 条独立路由，以下路径均带 `/zhihu` 前缀：

| 路径 | 内容 |
| --- | --- |
| `/people/:user` | 用户动态 |
| `/people/:user/answers` | 回答 |
| `/people/:user/zvideos` | 视频 |
| `/people/:user/asks` | 提问 |
| `/people/:user/posts` | 文章 |
| `/column/:column_id` | 专栏 |
| `/people/:user/pins` | 想法 |
| `/collection/:collection_id` | 收藏夹 |

例如 `/rss/zhihu/people/zhihu/answers`；用户参数统一为 `user`。无后缀的用户入口读取动态，回答订阅使用 `/answers`，视频、提问、文章、想法分别使用 `/zvideos`、`/asks`、`/posts`、`/pins`。默认读取最新 20 条，动态支持 `limit`（1–50）；专栏和收藏夹支持混合内容，想法保留文字和图片，重复条目按稳定 ID 去重。两个旧知乎脚本已合并为 `rss/zhihu.js`，旧动态路径 `/zhihu/people/activities/:id` 改用 `/zhihu/people/:user`。登录 Cookie 按 `www.zhihu.com`、`zhuanlan.zhihu.com`、`api.zhihu.com` 分别声明权限。已有后台脚本需替换并重新确认 Cookie 授权后发布。

## 编写与验证

`fetch(ctx)` 返回 `Result<feed>`，`route.handler` 调用实例 `run(ctx)`。基类校验稳定 ID、标题和原文链接，按发布时间倒序并去重；缺失时间不补采集时间。YouTube 普通视频会估算相对日期，小说目录按章节序号或目录顺序倒序输出。正文、多图、视频附件、解密 key 和动态照片保留，RSS 关注文章内容与发布时间。

依赖登录的脚本在 `permissions.cookies` 中明确声明来源、Cookie 名称和用途，显式调用 `ctx.cookies.get` 获取本次执行的句柄，再传入请求；源码变化后需重新确认授权。日志演示抓取、解析与媒体处理，不记录凭证或账户页面正文。

示例不会自动导入后台。Worker 的 `test/script_examples_migration.test.js` 用生产 QuickJS 和模拟回包验证路由、排序、正文代理、RSS/Atom 渲染及媒体；未验证所有站点当前在线接口及实际登录态。SDK 仅适用于 Worker QuickJS，Go/goja 暂不支持。

## 英语与日语平台

29 个国际平台 Hot 脚本覆盖英语、日语等资讯、新闻、视频、社媒、小说、动漫和音乐。YouTube、TikTok 需配置官方 API 凭据，其余脚本使用公开接口或内容源，不需要新增依赖。标题保留原文；只有上游明确提供名次时才返回数字排名，没有该字段时 `rank` 为 `null`，列表保持上游顺序，不按下标补造排名。新闻、最新资讯及精选列表按其实际含义命名。已有 Hacker News、GitHub Trending、Product Hunt 等示例继续保留。

| 平台与来源 | 路由 | 内容和热度 |
| --- | --- | --- |
| [Google News](https://news.google.com/) · [脚本](../hot/google_news.js) | `/google-news/rss/:edition?/:topic?` | 美国/英国英语、日本日语新闻聚合；没有热度数值 |
| [Techmeme](https://www.techmeme.com/feed.xml) · [脚本](../hot/techmeme.js) | `/techmeme/feed.xml` | 官方科技头条 RSS；没有热度数值 |
| [Lobsters](https://lobste.rs/hottest.json) · [脚本](../hot/lobsters.js) | `/lobsters/hottest.json` | 官方热门讨论第一页，链接到讨论页；热度为帖子得分 |
| [DEV Community](https://developers.forem.com/api/v1#tag/articles/operation/getArticles) · [脚本](../hot/devto.js) | `/devto/api/articles/:period?` | 官方热门文章 API 前 30 篇；热度为 `public_reactions_count` |
| [Hatena](https://b.hatena.ne.jp/hotentry/all) · [脚本](../hot/hatena.js) | `/hatena/hotentry/:topic?` | 官方热门书签 RSS 1.0；热度为 `hatena:bookmarkcount` |
| [Mastodon](https://docs.joinmastodon.org/methods/trends/) · [脚本](../hot/mastodon.js) | `/mastodon/api/v1/trends/:type?` | mastodon.social 前 20 个热门链接/话题/动态；前两者取 `history[0].uses`，动态取点赞数 |
| [Project Gutenberg](https://www.gutenberg.org/browse/scores/top) · [脚本](../hot/gutenberg.js) | `/gutenberg/browse/scores/top/:period?` | 指定周期的图书下载 Top 100，包括英语小说及其他公版图书；热度为下载量 |
| [カクヨム](https://kakuyomu.jp/rankings/all/daily?work_variation=long) · [脚本](../hot/kakuyomu.js) | `/kakuyomu/rankings/:genre?/:period?` | 官网第一页，保留明确排名；热度为作品总星标，非榜单计算得分 |
| [小説家になろう](https://dev.syosetu.com/man/api/) · [脚本](../hot/narou.js) | `/narou/novelapi/api/:period?` | 官方小说 API 按周期积分降序取前 30 部作品；非历史排名 API，接口没有排名字段 |
| [YouTube API](https://developers.google.com/youtube/data/docs/videos/list) · [脚本](../hot/youtube_hot.js) | `/youtube/hot/:region?/:category?` | 官方 `mostPopular` 前 50 条；热度为累计播放数，无数字名次 |
| [TikTok Discovery](https://github.com/tiktok/tiktok-business-api-sdk/blob/main/python_sdk/docs/CreativeManagementApi.md#discovery_trending_list) · [脚本](../hot/tiktok.js) | `/tiktok/open_api/v1.3/discovery/trending_list/:country?/:days?` | 官方热门话题；`rank_position` 为名次，`posts` 为指定地区及周期投稿数 |
| [Dailymotion](https://api.dailymotion.com/videos?sort=trending&limit=30) · [脚本](../hot/dailymotion.js) | `/dailymotion/videos/:country?` | 分地区 trending 前 30 条，热度为累计播放数 |
| [Niconico](https://www.nicovideo.jp/ranking) · [脚本](../hot/niconico.js) | `/niconico/ranking` | 页面 server-response 中的综合 Teiban 榜及播放数 |
| [Vimeo](https://vimeo.com/channels/staffpicks/videos/rss) · [脚本](../hot/vimeo.js) | `/vimeo/channels/staffpicks/videos/rss` | 官方 Staff Picks 精选，非热度排行榜 |
| [Reddit](https://www.reddit.com/r/popular/) · [脚本](../hot/reddit.js) | `/reddit/r/:subreddit?/:sort?` | Listing JSON hot/top/rising，保留置顶和得分 |
| [Bluesky](https://endpoints.bsky.app/) · [脚本](../hot/bluesky.js) | `/bluesky/xrpc/app.bsky.unspecced.getTrendingTopics` | 官方公开 `getTrendingTopics`，不混入 suggested，无热度数值 |
| [Zenn](https://zenn.dev/api/articles?order=trend) · [脚本](../hot/zenn.js) | `/zenn/api/articles` | 日语趋势文章第一页，热度为点赞数 |
| [Qiita](https://qiita.com/popular-items/feed) · [脚本](../hot/qiita.js) | `/qiita/popular-items/feed` | 官方热门文章 Atom，无热度数值 |
| [Slashdot](https://rss.slashdot.org/Slashdot/slashdotMain) · [脚本](../hot/slashdot.js) | `/slashdot/Slashdot/slashdotMain` | 英语科技社区资讯 RSS 1.0，无热度数值 |
| [Ars Technica](https://feeds.arstechnica.com/arstechnica/index) · [脚本](../hot/arstechnica.js) | `/arstechnica/arstechnica/index` | 英语最新科技资讯，无热度数值 |
| [The Verge](https://www.theverge.com/rss/index.xml) · [脚本](../hot/theverge.js) | `/theverge/rss/index.xml` | 英语最新科技资讯 Atom，无热度数值 |
| [NPR](https://feeds.npr.org/1001/rss.xml) · [脚本](../hot/npr.js) | `/npr/1001/rss.xml` | 英语 Top Stories，无热度数值 |
| [NHK](https://www.nhk.or.jp/rss/news/cat0.xml) · [脚本](../hot/nhk.js) | `/nhk/rss/news/cat0.xml` | 日语主要新闻，无热度数值 |
| [Yahoo! JAPAN](https://news.yahoo.co.jp/rss/topics/top-picks.xml) · [脚本](../hot/yahoo_japan.js) | `/yahoo-japan/rss/topics/top-picks.xml` | 日语主要新闻话题，无热度数值 |
| [ITmedia](https://rss.itmedia.co.jp/rss/2.0/news_bursts.xml) · [脚本](../hot/itmedia.js) | `/itmedia/rss/2.0/news_bursts.xml` | 日语最新科技资讯，无热度数值 |
| [Apple Charts](https://rss.marketingtools.apple.com/) · [脚本](../hot/apple_charts.js) | `/apple-charts/api/v2/:country?/:type?` | 官方 Top/Most Played 前 50 条，无显式名次或播放量 |
| [Deezer](https://api.deezer.com/chart/0/tracks?limit=30) · [脚本](../hot/deezer.js) | `/deezer/chart/0/tracks` | 歌曲榜；`position` 是名次，`rank` 是流行度评分 |
| [AniList](https://docs.anilist.co/) · [脚本](../hot/anilist.js) | `/anilist/trending/:type?` | 动画/漫画官方 GraphQL 趋势榜，热度为 trending 活跃度 |
| [MyAnimeList](https://myanimelist.net/topanime.php) · [脚本](../hot/myanimelist.js) | `/myanimelist/top/:type?` | 动画/漫画/轻小说评分榜第一页，保留明确名次和评分 |

参数与示例：

- Google News：`edition=us`（默认）、`gb`、`jp`；`topic=top`（默认）、`world`、`nation`、`business`、`technology`、`entertainment`、`sports`、`science`、`health`。例如 `/google-news/rss/jp/top`、`/google-news/rss/gb/technology`。
- DEV：`period=day`、`week`（默认）、`month`、`year`；对应 API `top=1/7/30/365`，例如 `/devto/api/articles/month`。
- Hatena：`topic=all`（默认）、`general`、`social`、`economics`、`life`、`knowledge`、`it`、`fun`、`entertainment`、`game`。例如 `/hatena/hotentry/it`。
- Mastodon：`type=links`（默认）、`tags`、`statuses`，例如 `/mastodon/api/v1/trends/statuses`。来源固定为 mastodon.social，覆盖该实例可见并审核的趋势，内容可能有多种语言，不代表整个联邦宇宙。
- Gutenberg：`period=day`（昨日，默认）、`week`（近 7 天）、`month`（近 30 天）。例如 `/gutenberg/browse/scores/top/week`；只读取指定周期的图书榜，不混入作者榜。
- カクヨム：`period=daily`（默认）、`weekly`、`monthly`、`yearly`、`entire`；`genre=all`（默认）、`fantasy`、`action`、`sf`、`love_story`、`romance`、`drama`、`horror`、`mystery`、`nonfiction`、`history`、`criticism`、`others`。查询参数 `length=long`（默认）、`short`、`all`。例如 `/kakuyomu/rankings/fantasy/weekly?length=short`。
- なろう：`period=daily`（默认）、`weekly`、`monthly`、`quarter`、`yearly`、`total`。例如 `/narou/novelapi/api/monthly`；积分来自官方 `daily_point` 等对应字段，N 代码统一为小写，未知积分为 `null`。
- YouTube：`region=US`（默认）、`JP`、`GB` 等官方支持地区；`category=0`（默认全部），也支持官方数字分类，如 `10` 音乐、`20` 游戏。例如 `/youtube/hot/JP/10`。当前 `mostPopular` 内容侧重音乐、电影和游戏，不是已下线的旧全站 Trending 页面。
- TikTok：`country=US`（默认）、`JP`、`GB` 等官方支持地区；`days=1`、`7`（默认）、`30`、`120`。例如 `/tiktok/open_api/v1.3/discovery/trending_list/JP/7`。展示官方 Discovery 热门话题，不是 For You 个性化推荐流。
- Dailymotion：`country=us`（默认）、`jp`、`gb` 等地区代码，例如 `/dailymotion/videos/jp`。
- Reddit：`subreddit=popular`（默认）、`news`、`worldnews` 等；`sort=hot`（默认）、`top`、`rising`。仅 `top` 支持查询参数 `period=day`（默认）、`week`、`month`、`year`、`all`，如 `/reddit/r/news/top?period=week`。没有集成 OAuth，需上游允许公开访问。
- Apple Charts：`country=us`（默认）、`jp`、`gb` 等地区；`type=podcasts`（默认）、`songs`、`albums`。例如 `/apple-charts/api/v2/jp/songs`，播客使用 `top`，音乐使用 `most-played`。
- AniList：`type=anime`（默认）、`manga`，例如 `/anilist/trending/manga`，优先日文标题；MyAnimeList：`type=anime`（默认）、`manga`、`novels`，例如 `/myanimelist/top/novels`。

YouTube 和 TikTok 需要先在后台导入脚本、填写配置并发布启用：

- YouTube：在 Google Cloud 项目启用 YouTube Data API v3，创建自己的 API Key，并在脚本「配置」中填写 `api_key`。请求消耗官方配额；未填时明确报配置错误，不会请求旧 Trending 页或拿首页推荐代替榜单。
- TikTok：在 TikTok Business 开通 Discovery API 权限，将授权广告账户 ID 填入 `advertiser_id`，令牌填入 `access_token`。仅有普通登录 Cookie 或令牌但没有 Discovery 权限仍可能被拒绝。Creative Center 网页现在可能只返回客户端壳或权限错误，本脚本使用官方 `/open_api/v1.3/discovery/trending_list/`。

凭据只放在 `X-Goog-Api-Key` / `Access-Token` 请求头，跨 origin 重定向时移除且返回原站后不恢复，调试日志仅记录头名称。不要把真实密钥写进脚本源码、默认值、URL 或日志。配置表单的 `writeOnly` 只遮挡输入，配置按脚本元数据保存，不是独立加密密钥库，应仅由受信管理员维护。

这些脚本已加入构建时的 `rank/scripts.js` 清单；在后台单独使用时仍需复制脚本、Debug 并发布。JSON 访问地址在上表路由前加 `/api/hot` 或 `/hot`，例如 `/api/hot/google-news/rss/jp/top` 或 `/hot/google-news/rss/jp/top`。更新采集源码后运行 `node scripts/sync_hot_scripts.js /path/to/findrss-scripts` 同步清单及内容版本，再构建部署；已部署实例需重新生成热榜快照。

非浏览器测试：`mise exec node@22.19.0 -- node --test test/expanded_hot_scripts.test.js test/international_hot_scripts.test.js test/script_util.test.js test/rss_fetch_headers.test.js rank/test/loader.test.js rank/test/runtime.test.js`。覆盖参数、解析、稳定 ID、去重、缺失热度、非法数据、请求失败、凭据边界和跨站重定向。当前通过 HTTP 获取的 Google News、Techmeme、Lobsters、DEV、Mastodon、Gutenberg、カクヨム，以及 Dailymotion、Niconico、Vimeo、Zenn、Qiita、Slashdot、Ars Technica、The Verge、NPR、NHK、Yahoo! JAPAN、ITmedia、Apple、Deezer、AniList、MyAnimeList 真实默认回包用于复核解析。

YouTube、TikTok 没有使用真实凭据执行官方 API，完成文档核对及模拟回包/凭据保护测试；Hatena、なろう、Bluesky 本机连接受限，Reddit 本机返回 403，完成模拟回包测试，需在部署环境手动 Debug。上游 API、网页结构或访问政策变化可能需要更新脚本。Royal Road、Scribble Hub 本机请求被拒绝，尚未接入。未运行或自动化浏览器。

## 小说排行榜

四个脚本覆盖当前官网公开榜单入口，复制到后台「脚本 → 热榜」中调试、发布。返回 `HotRankScript` 列表快照 JSON，稳定书籍 ID、上游排名、热度和可选封面 `thumbnail`；未知排名或热度为 `null`，没有封面时省略字段。

| 脚本 | 路由 | 覆盖范围 |
| --- | --- | --- |
| [起点](../hot/qidian.js) | 明确导出男频 9 条固定路由，见下表 | 官方移动端男频榜单；分类及适用的周期筛选 |
| [起点女生网](../hot/qdmm.js) | 明确导出女频 8 条固定路由，见下表 | 官网女生网榜单；`/qdmm/<榜单>` 路由，需同步访问验证 Cookie |
| [七猫小说](../hot/qimao.js) | `/qimao/paihang/:gender?/:type?/:period?` | 男女频全部 5 类榜单及可用的日/月周期，共 16 个入口 |
| [番茄小说](../hot/fanqienovel.js) | `/fanqienovel/rank/:rank_id?` | 巅峰榜、男频 19 类与女频 18 类各自的阅读/新书榜，共 75 个入口 |

### 起点与起点女生网

`hot/qidian.js` 通过 `export const routes` 列出男频 9 条固定路由；`hot/qdmm.js` 独立列出女频 8 条固定路由，并使用起点女生网图标。两者均不使用 `:type`、`:gender` 动态参数。男频读取 `m.qidian.com` 的内嵌 JSON；女频读取 `www.qdmm.com` 的服务端渲染 HTML，需要同步 `qdmm.com` 访问验证 Cookie（`w_tsfp`）才能通过风控。

| 榜单 | 男频路由 | 女频路由 | 可选 period |
| --- | --- | --- | --- |
| 月票榜 | `/qidian/yuepiao` | `/qdmm/yuepiao` | `YYYYMM`，如 `202609`；默认当月 |
| 畅销榜 | `/qidian/hotsales` | `/qdmm/hotsales` | — |
| 阅读榜 | `/qidian/readindex` | `/qdmm/readindex` | — |
| 书友榜 | `/qidian/newfans` | `/qdmm/newfans` | `week`、`month`；默认周榜 |
| 推荐榜 | `/qidian/rec` | `/qdmm/rec` | `week`、`month`、`all`；默认周榜 |
| 更新榜 | `/qidian/update` | `/qdmm/update` | — |
| 签约榜 | `/qidian/sign` | — | — |
| 新书榜 | `/qidian/newbook` | — | — |
| 新人榜 | `/qidian/newauthor` | — | — |
| 收藏榜 | — | `/qdmm/collect` | — |
| 免费榜 | — | `/qdmm/free` | — |

两个脚本的第一条路由分别为男频和女频月票榜。男频使用 `/qidian/<榜单>`，女频使用 `/qdmm/<榜单>`；原 `/qidian/rank` 及 `/qidian/rank/<榜单>/female` 地址请改用下表路由。更新后台的 `qidian.js` 后，女频需另外导入、发布 `qdmm.js`，并同步 `www.qdmm.com` 的访问验证 Cookie；书籍 ID 无需修改。

查询参数 `category` 在男频为[官网移动榜单](https://m.qidian.com/rank/)分类链接中 `catid` 后的数字，在女频为 [www.qdmm.com 榜单](https://www.qdmm.com/rank/)筛选链接中 `chanId` 后的数字，默认 `-1` 全站；`period` 仅适用于表中列出的榜单。示例：

- `/qidian/yuepiao`：男频当月月票榜。
- `/qdmm/free`：女频免费榜。
- `/qidian/rec?category=21&period=all`：玄幻总推荐榜。
- `/qdmm/newfans?period=month`：女频月书友榜。
- `/qidian/yuepiao?category=22&period=202609`：仙侠 2026 年 9 月月票榜。

只读取第一页，封面沿用 RSS 示例的阅文封面地址。没有提供热度的畅销、阅读等榜单不补造数值；女频部分榜单的热度使用字体混淆，无法还原时热度为 `null`。女频遇到访问验证页时会明确提示同步 Cookie，不输出假榜单。

### 七猫小说

`gender` 为 `boy`（男频，默认）或 `girl`（女频）。`period` 为 `date`（默认）或 `month`，以[官网榜单](https://www.qimao.com/paihang/)提供的周期为准。

| type | 榜单 | 周期与含义 |
| --- | --- | --- |
| `hot`（默认） | 大热榜 | `date` 日榜、`month` 月榜 |
| `new` | 新书榜 | `date` 日榜、`month` 月榜 |
| `over` | 完结榜 | `date` 日榜、`month` 月榜 |
| `collect` | 收藏榜 | 仅 `date` 路径，按总收藏数排序 |
| `update` | 更新榜 | 仅 `date` 路径，按近 30 天更新总字数排序 |

示例：`/qimao/paihang/girl/new/month`（女频新书月榜）、`/qimao/paihang/boy/collect`（男频收藏榜）、`/qimao/paihang/girl/update`（女频更新榜）。收藏和更新榜没有日/月切换，显式传入 `month` 会报参数错误。只读取第一页，封面来自官方 HTML；收藏/更新榜未展示计数时保留未知，不把它们标为热度。

七猫可能以 HTTP 200 返回阿里云滑动验证页。脚本可选携带 `acw_tc`、`acw_sc__v2`、`acw_sc__v3` 验证 Cookie（章节路由同样如此），仅用于 `https://www.qimao.com/`；同步数据中没有这些名称时会自动匿名重试，公开页面通常无需 Cookie。若仍遇到验证页，请手动完成官网验证，在后台同步有效的 `qimao.com` Cookie，并确认新版脚本的 Cookie 授权后发布。验证仍失败时脚本会明确报错；Cookie 可能失效或受上游 IP 限制，需在部署环境手动 Debug 验证。

### 番茄小说

`/fanqienovel/rank/peak` 读取官网巅峰榜完整接口列表（当前为 30 本），返回真实封面和已提供的综合得分。接口未返回显式排名或得分时使用 `null`，保留原始顺序，不根据下标伪造排名。

分类榜标识来自[官网榜单](https://fanqienovel.com/rank/1) `/rank/` 后的 `性别_榜单_分类`：`1` 男频、`0` 女频；`2` 阅读榜、`1` 新书榜。以下每个分类均支持阅读榜和新书榜，共 74 个入口。

| 男频分类 | 代码 | 女频分类 | 代码 |
| --- | --- | --- | --- |
| 西方奇幻 | `1141` | 古风世情 | `1139` |
| 东方仙侠 | `1140` | 科幻末世 | `8` |
| 科幻末世 | `8` | 游戏体育 | `746` |
| 都市日常 | `261` | 女频衍生 | `1015` |
| 都市修真 | `124` | 玄幻言情 | `248` |
| 都市高武 | `1014` | 种田 | `23` |
| 历史古代 | `273` | 年代 | `79` |
| 战神赘婿 | `27` | 现言脑洞 | `267` |
| 都市种田 | `263` | 宫斗宅斗 | `246` |
| 传统玄幻 | `258` | 悬疑脑洞 | `539` |
| 历史脑洞 | `272` | 古言脑洞 | `253` |
| 悬疑脑洞 | `539` | 快穿 | `24` |
| 都市脑洞 | `262` | 青春甜宠 | `749` |
| 玄幻脑洞 | `257` | 星光璀璨 | `745` |
| 悬疑灵异 | `751` | 女频悬疑 | `747` |
| 抗战谍战 | `504` | 职场婚恋 | `750` |
| 游戏体育 | `746` | 豪门总裁 | `748` |
| 动漫衍生 | `718` | 民国言情 | `1017` |
| 男频衍生 | `1016` | — | `—` |

例如 `/fanqienovel/rank/1_2_1141`（默认男频西方奇幻阅读榜）、`/fanqienovel/rank/0_1_1139`（女频古风世情新书榜）、`/fanqienovel/rank/0_2_24`（女频快穿阅读榜）。分类榜只读取第一页，从内嵌榜单 JSON 读取完整在读人数与真实封面，避免使用 HTML 占位图；标题沿用 RSS 示例的字体映射，未知编码会报错，避免输出乱码。

### 验证与使用限制

非浏览器验证（Node.js ≥ 22.19）：`node --test test/novel_hot_scripts.test.js test/script_agent_runtime_knowledge.test.js test/script_route.test.js`。测试依据官网入口清单逐项覆盖 108 个榜单入口，并验证参数、封面、排序、去重、缺失数值及请求失败透传。清单见 `test/fixtures/novel_rank_catalog.json`，包含来源地址。

当前范围为官网公开移动端/网页榜单；没有列入 App 内专属榜单或作者榜。脚本无需额外依赖，示例不会自动导入或发布。云端请求可能因访问地区或风控失败，番茄封面签名也可能过期；发布后请手动运行 Debug 验证，按刷新后的榜单使用封面 URL。验证页或缺失列表会报错，避免输出成功的空榜单。

## 回复、转发与原帖引用

`rss/x.js` 与 `rss/weibo.js` 用 `item.kind` 区分 `post`（原创）、`reply`（回复）、`repost`（转发）和 `quote`（引用）。现有 `item.type` 继续表示 `article`、`gallery`、`video`、`live`，可与互动类型同时使用。

原帖通过 `references` 返回，当前条目的正文、作者、图片和视频仅属于当前帖；原帖保留自己的完整 item 字段。单条内容可同时回复一篇、引用另一篇：

```js
{
  id: "x:tweet:200", kind: "reply", title: "我的回复",
  link: "https://x.com/replier/status/200", description: "我的回复",
  references: [{
    relation: "reply", id: "x:tweet:100", link: "https://x.com/original/status/100",
    item: {
      id: "x:tweet:100", kind: "post", title: "原帖",
      link: "https://x.com/original/status/100", content: "<p>原帖正文</p>",
      author: { name: "原作者", uri: "https://x.com/original" },
      images: ["https://example.com/original.jpg"]
    }
  }]
}
```

`relation` 支持 `reply`、`repost`、`quote`。`id`、`link` 至少提供一个，缺省时可从子项补齐。已知原帖删除或不可用时返回 `unavailable: true` 并省略 `item`；权限不足、请求失败或没有返回正文时仅保留引用，避免将请求失败误判为删除。

RSS 输出示例（Atom 中内嵌节点为 `entry`，其余扩展结构相同）：

```xml
<item>
  <title>我的回复</title>
  <findrss:kind xmlns:findrss="https://findrss.cloud/ns/reader">reply</findrss:kind>
  <findrss:reference xmlns:findrss="https://findrss.cloud/ns/reader"
      relation="reply" ref="x:tweet:100" href="https://x.com/original/status/100">
    <item>
      <title>原帖</title>
      <link>https://x.com/original/status/100</link>
      <guid isPermaLink="false">x:tweet:100</guid>
    </item>
  </findrss:reference>
</item>
```

内嵌原帖复用同一套 RSS/Atom 正文、署名、时间、媒体和引用渲染规则；不会成为顶层独立文章。FindRSS 共用解析器也保留 `article.kind` 与 `article.references`，子项使用解析后的 article 结构（稳定标识为 `guid`），原帖媒体不会混进父项。

脚本优先使用列表内嵌原帖，其次复用本页已有内容，再尝试详情接口补取；每次执行最多补取 8 个不同原帖，引用链最多内嵌 4 层，达到上限保留 ID/链接。X 补取依赖页面提供的客户端脚本和可用 GraphQL 操作。微博详情使用现有授权 Cookie，原微博图片和表情同样经过图片代理。仍只处理上游返回的这一页内容，不额外抓取完整回复或评论列表。已有后台脚本需替换示例、确认源码对应的 Cookie 授权后重新发布。

微博转发列表若通过 `analysis_extra.mblog_parent_id` 提供直接父帖 ID，会逐层补取中间转发；确认父帖后，将首个 `//@父帖作者:` 后的历史转发语交由父帖展示。父帖不可访问、已删除或达到补取上限时，保留未还原的转发文字和已知原帖，不根据用户名编造帖子 ID。
