# Get 提取脚本

从页面链接提取内容并返回统一 JSON。脚本导出 `kind = "get"`、`version`、`platform` 和 `route` / `routes`，从 `@findrss/core` 导入 `GetScript`。`fetch(ctx)` 实例化对应的 `@findrss/sites/<平台>` 并调用 `get()`，Site 负责平台采集，宿主共享规范化与校验逻辑。

## 支持的平台

对应 `wx_channels_download/pkg/scraper` 的 26 个平台包（`internal` 为共享工具，不是来源）。入口统一为 `/api/get/<脚本名>/get?url=...`。书籍、剧集或网盘链接返回 `collection` 目录；章节、分集或具体内容链接返回正文或媒体。账号动态、搜索和下载器任务仍由原有 RSS 或调用方处理。

| 脚本 | 平台 | 提取内容 | 必要条件 / 限制 |
| --- | --- | --- | --- |
| [69shuba.js](69shuba.js) | 69书吧 | 书籍完整目录、分页章节正文 | 访问验证可能需要浏览器或 Cookie |
| [bilibili.js](bilibili.js) | 哔哩哔哩 | BV/av、分 P、b23 短链 | 可选授权 Cookie |
| [cctv.js](cctv.js) | 央视 | 节目视频、分段和音频 | 公开播放权限 |
| [civitai.js](civitai.js) | Civitai | 模型版本预览、帖子、单图 | 原图及生成参数 |
| [douyin.js](douyin.js) | 抖音 | 作品、多图、实况图、短链 | 签名接口可能需要 UIFID Cookie |
| [fanqienovel.js](fanqienovel.js) | 番茄小说 | 完整目录、章节正文和字体解码 | 仅官网可见正文 |
| [feishu.js](feishu.js) | 飞书 / Lark | docx、Wiki 文档、分块分页与附件 | 受限文档需租户 Cookie；附件仍可能要求登录 |
| [hongguo.js](hongguo.js) | 红果短剧 | 完整分集目录、指定分集视频 | 临时匿名设备；保留内容密钥元数据，公开页面分集不完整时明确失败 |
| [instagram.js](instagram.js) | Instagram | 帖子、Reel、轮播多媒体 | 可能需要登录 |
| [iqiyi.js](iqiyi.js) | 爱奇艺 | 专辑目录、视频 HLS | 拒绝试看和不可用地区片源 |
| [kuaishou.js](kuaishou.js) | 快手 | 视频、短链和 SSR 清单 | 可能需要登录或访问验证 |
| [mgtv.js](mgtv.js) | 芒果 TV | 单集视频和 HLS 调度 | 完整播放权限 |
| [quark.js](quark.js) | 夸克网盘 | 分享目录树、文件地址与路径 | 有效分享、提取码及账号权限 |
| [singlefile.js](singlefile.js) | 网页归档 | 渲染后 DOM 与可阅读正文 | 需要浏览器；远程资源不内嵌 |
| [ttk.js](ttk.js) | 天天看书 | 完整目录和章节正文 | 访问验证可能需要浏览器或 Cookie |
| [ucdrive.js](ucdrive.js) | UC 网盘 | 分享目录树、文件地址与路径 | 有效分享、提取码及账号权限 |
| [vqq.js](vqq.js) | 腾讯视频 | 剧集目录、单集 HLS | 完整播放权限 |
| [webpage.js](webpage.js) | 通用网页 | 文章、图片、音频、视频及元信息 | 公开 HTML 页面 |
| [weibo.js](weibo.js) | 微博 | 单条长文、图片及视频 | 受限内容需登录 |
| [wxchannels.js](wxchannels.js) | 微信视频号 | 视频、图片、直播、解密参数 | 在线设备、元宝登录或自配详情服务 |
| [wxmp.js](wxmp.js) | 微信公众号 | 文章、图集、实况图、内嵌视频 | 页面公开内容 |
| [x.js](x.js) | X | 帖子、图片和视频 | 公开或当前账号可见内容 |
| [xiaohongshu.js](xiaohongshu.js) | 小红书 | 笔记、图集、实况图和视频 | 可能需要有效 xsec_token 或登录 |
| [youku.js](youku.js) | 优酷 | 剧集目录、视频 HLS | 官方 SDK 隔离签名；完整播放权限 |
| [youtube.js](youtube.js) | YouTube | 观看页、Shorts、直播和短链 | 公开可播放格式 |
| [zhihu.js](zhihu.js) | 知乎 | 回答、问题、专栏、视频 | 访问验证可能需要浏览器或登录 |

脚本使用沙箱模块 `@findrss/get` 共用 URL、页面数据、正文、目录、HLS 和网盘解析；爱奇艺、腾讯视频、优酷的完整剧集目录在同一 Site 内复用目录采集模型。新增 Get 脚本需要本仓库补丁运行时及这些内置模块，不能直接复制到未升级的原始运行时。

默认匿名访问，可选 Cookie 缺失时回退匿名请求。Cookie 句柄只能访问声明的站点；媒体结果不包含账号 Cookie 或服务令牌。视频号 `detail_url` / `auth_token` 支持已有详情服务；未配置时，`oid/nid` 使用在线设备能力，`sph` 依赖用户授权的元宝 Cookie。飞书配置 `cookie` 时必须同时指定与链接完全相同的 `tenant_origin`。飞书、抖音和网盘请求可通过 `session: true` 在本次执行内衔接上游设置的匿名会话；按域名、路径、Secure 和有效期限制 Cookie，不持久保存，也不返回账号 Cookie。

网盘提取码可放在分享链接 `pwd` / `passcode` 参数或接口 `password` 查询参数中。脚本递归读取目录并获取当前可访问的下载地址，不保存转存文件。飞书加密图片保留 AES-GCM 参数，视频号保留 ISAAC64 种子，红果保留 CENC 内容密钥；这些只适用于提取出的媒体，不是账号凭据。

## 统一结果

结构参考 `wx_channels_download/internal/adapter` 的 `ToContent`、`ToAccount`、`ToContentDetails` 和 `ResourceInfo`：

| 字段 | 含义 |
| --- | --- |
| `kind` / `schema_version` | 固定为 `get` / `1` |
| `content` | 内容主体：`id`、`platform_id`、`external_id`、`type`、`subtype`、标题、简介、来源页、默认媒体地址、封面、发布时间、观看量及平台元数据 |
| `account` | 作者账号：平台身份、昵称、头像与主页；无法确定作者时为 `null` |
| `content_details` | `{type,key,data}` 数组；视频或直播详情包含时长、默认媒体信息及 `variants`；文章包含 HTML、文本及图片；图集包含图片及实况图信息；目录包含 `entry_count` / `entries`，文件和音频包含默认地址及格式 |
| `resources` | `{resource,endpoints,content_assets}` 数组，保留全部视频、音频、图片、封面、清单及镜像端点 |

`content.id` 和 `account.id` 为 `<platform_id>:<external_id>`，根详情的 `key` / `data.id`、资源的 `content_id` 关联同一内容。内嵌视频详情以独立的 `key` / `data.id` 关联其 `variants[].video_id`，并通过 `relation={source_content_id,target_content_id,type:"contains"}` 关联根内容。B 站分 P 的内容外部 ID 为 `<BV号>-<CID>`。

`content.type` 为 `video`、`live`、`article`、`album`、`collection`、`file` 或 `audio`。目录条目保留稳定 ID、标题、来源链接、顺序；网盘条目还保留相对路径、父目录、大小和文件资源的 `asset_key`。

`content.source_url` 是规范化页面链接；`content.url` / 视频详情 `data.url` 是默认媒体变体地址；文章和图集的 `content.url` 是来源页地址。视频 `variants` 使用 `variant_key`、`quality`、`width`、`height`、`fps`、`bitrate`、`size`、`codec`、`format`、`stream_type`、`has_video`、`has_audio`、`is_default`、`url`、`url_expires_at`，其中 `stream_type` 为 `progressive`、`video_only` 或 `manifest`。默认选取分辨率、码率较高的直链，没有直链时使用清单。

`resource.kind` 是 MIME 类型，`resource.type` 为 `file` 或 `stream`。下载读取 `endpoints[]` 的 `protocol`、`url`、`headers`、`enabled`；端点可以表示同一资源的镜像，不能把镜像拼接成多个视频段。普通附件使用 `kind=file` / `role=file`；内联 HLS 保留 `manifests` 原文及完整分段映射，资源通过 `metadata.manifest_id`、`segment`、`segments` 标记分段顺序，密钥和初始化段分别用 `role=key`、`initialization`。音频通过资产 `kind=audio` / `role=audio_variant` 识别，封面通过 `kind=image` / `role=cover` 识别，不混入视频变体。

```json
{
  "kind": "get",
  "schema_version": 1,
  "content": {
    "id": "youtube:video-id",
    "platform_id": "youtube",
    "external_id": "video-id",
    "type": "video",
    "subtype": "long_video",
    "title": "视频标题",
    "source_url": "https://www.youtube.com/watch?v=video-id",
    "url": "https://cdn.example/video.mp4",
    "cover_url": "https://cdn.example/cover.jpg"
  },
  "account": null,
  "content_details": [{"type":"video","key":"youtube:video-id","data":{"id":"youtube:video-id","duration":120,"url":"https://cdn.example/video.mp4","variants":[{"video_id":"youtube:video-id","variant_key":"137","stream_type":"progressive","has_video":1,"has_audio":1,"is_default":1,"url":"https://cdn.example/video.mp4"}]}}],
  "resources": [{
    "resource": {"content_id":"youtube:video-id","unique_id":"youtube:video-id:137","name":"137","kind":"video/mp4","type":"file","size":"123456","merge_order":0,"metadata":{"has_video":1,"has_audio":1}},
    "endpoints": [{"protocol":"https","url":"https://cdn.example/video.mp4","headers":{"referer":"https://www.youtube.com/"},"enabled":1}],
    "content_assets": [{"kind":"video","role":"video_variant","asset_key":"137","relation":"source"}]
  }]
}
```

上例省略了部分可选媒体元数据。`duration` 使用秒，`publish_time` / `url_expires_at` 使用 Unix 毫秒；未知数值为 `null`。`size` 始终为十进制字符串或 `null`，避免 JavaScript 丢失大整数精度；`has_video`、`has_audio`、`is_default`、`enabled` 使用 `0/1`。请求头名称统一小写，只允许 Referer、User-Agent、Origin、Accept，不返回 Cookie 或 Authorization。与数据库模型相比，`metadata` 和 `headers` 保留为原生 JSON 对象，不填写数据库自增 ID、下载任务状态或持久化时间戳。


## YouTube

[youtube.js](youtube.js) 先读取观看页的播放器数据、API key 和 visitor 信息，再调用 VISIONOS 播放器接口获取媒体地址；接口失败时尝试页面中已有的可用格式。支持观看页、Shorts、直播、嵌入和 `youtu.be` 链接，无需 API key 配置或浏览器绑定。

```sh
curl -G 'http://localhost:8801/api/get/youtube/get' \
  --data-urlencode 'url=https://www.youtube.com/watch?v=b2AhH-24nHI'
```

同一路由支持 `/get/youtube/get`、`/youtube/get` 和 POST JSON `{ "url": "https://www.youtube.com/watch?v=b2AhH-24nHI" }`；诊断地址为 `/debug/api/get/youtube/get?url=...`。配置访问令牌时使用 `Authorization: Bearer <ACCESS_TOKEN>`。

当前跳过 DRM、OTF 分片及需要 player JS 签名或 n challenge 的格式，不生成 PO Token，不合并或代理下载媒体。登录、地区和风控限制会返回错误；没有可用资源时不会用观看页地址冒充视频直链。

## 哔哩哔哩

[bilibili.js](bilibili.js) 先访问视频页读取 `__INITIAL_STATE__`，缺少视频信息时查询 `x/web-interface/view`；再使用 `x/player/playurl?fnval=4048` 获取 DASH 视频和音频。支持普通 BV/av 视频及 `b23.tv` 短链，无需浏览器绑定。

```sh
curl -G 'http://localhost:8801/api/get/bilibili/get' \
  --data-urlencode 'url=https://www.bilibili.com/video/BV17x411w7KC/?p=2'
```

默认提取第 1 P，完整视频链接中的 `p` 选择分 P；短链保留跳转页面选择的分 P。`content.metadata` 保留 `page`、`cid`、`bvid`。也支持 `/get/bilibili/get`、`/bilibili/get` 和 POST JSON `{ "url": "..." }`。

下载须携带每个端点的 `headers`。未提供授权 Cookie 时匿名请求；同步并授权 `.bilibili.com` Cookie 后，脚本可使用账号当前可访问的播放格式。清晰度和可用性受登录、地区、会员和风控限制。

DASH 音视频分别存放在资源中，下载后需自行合并。旧 durl 分段按原顺序全部保留：`resource.merge_order` 是顺序，`resource.metadata.segment/segments` 是段序号与总段数，需要按顺序拼接。当前不支持番剧和课程。

媒体地址都会过期，使用时重新提取，路由关闭缓存。本仓库通过 `scripts/patches/get.patch` 为固定运行时增加类型、共享规范化和结果校验；导入其他 FindRSS 部署前，需要对应运行时支持此结构。

## 微信公众号

[wxmp.js](wxmp.js) 直接读取公众号页面的 `cgiDataNew`，无需 API 配置或浏览器绑定。支持 `/s/<短链>` 和带 `__biz`、`mid`、`idx`、`sn`、`chksm` 等参数的完整链接；完整参数原样用于页面请求，HTTP 升级为 HTTPS，去除页内锚点。

```sh
curl -G 'http://localhost:8801/api/get/wxmp/get' \
  --data-urlencode 'url=https://mp.weixin.qq.com/s/SXyNocq1-K4WkFcI-0aD6w'
```

也支持 `/get/wxmp/get`、`/wxmp/get` 和 POST JSON `{ "url": "..." }`。内容外部 ID 与参考项目一致，采用 `<bizuin>_<mid>_<idx>`；旧版页面缺少身份字段时从链接补全，并校验来源一致性。

| 页面类型 | 规范化结果 |
| --- | --- |
| 图文文章 | `content.type=article`；根详情包含 `type=html`、`html`、`text`、`image_count`、`images`，保留列表、表格和代码换行，移除脚本、事件属性及危险链接，懒加载图片转为直接 `src` |
| 多图 | `content.type=album`；详情包含 `description`、`image_count`、`images`；每张图有 `album_id`、`image_key`、`sort_order`、`url` 和尺寸 |
| 实况图 | 图片 `image_type=live_photo`，`live_photo` 保留 `vid`、默认格式和全部 `formats`；格式含 `asset_key`、`url`、尺寸、字符串 `size`、`duration_ms`，动图视频同时进入资源及子视频详情 |
| 正文视频 | 页面公开的全部转码格式进入资源和子视频详情，正文播放器使用实际视频地址 |
| 独立视频页 | `content.type=video`，沿用统一视频详情及 `variants` |

文章图片通过 `article_id` 关联内容。纯文字文章允许 `resources=[]`。图片和视频端点携带微信 UA / Referer，封面单独标记；受限、已删除、验证页面及无播放地址的视频会报错。脚本只解析页面中的受限字面量格式，不执行页面 JavaScript。

## 巡检

本地仅巡检 Get：`npm run check:local -- --kind=get`。报告只包含 Get 脚本，不请求其他类型的路由。`.github/route-checks.json` 已配置 YouTube 示例视频、B 站 P1/P2、公众号 8 类页面、番茄目录与章节、腾讯剧集与单集链接；每次重新提取，不复用旧媒体直链。

本地回环地址还会合并被 Git 忽略的 `.github/route-checks.local.json`，其中已导入 `scraper_examples/*/index.md` 的 16 个平台、44 条示例。该配置只追加用例，保留原有分 P 等覆盖；带分享凭证的链接不进入公开巡检配置。报告保存本轮有效用例配置，单独重新渲染时不会丢失本地样本。Get 巡检并发为 2，复用一次 Debug 执行同时保存结果和证据。页面提取和媒体验证各有独立的超时预算；大量资源的验证预算按数量增加，最高 10 分钟。Get 的页面提取总执行预算为 5 分钟。

巡检先使用宿主相同的校验器验证内容、详情与资源的关联，再读取全部启用端点，包括音频、封面及镜像，携带各端点自带的下载请求头，检查 HTTP 状态、内容类型与文件头。任何资源失效、返回验证页或空内容，都会使该页面链接的 `output_valid` 失败。巡检站点的访问令牌不会发送给媒体 CDN。

HLS 检查一条代表性视频播放列表、独立音频、初始化段和首个媒体段；DASH 检查代表性音视频的初始化段和首个媒体段。直链使用 Range 读取前 64KB，服务器忽略 Range 时也只保留此前缀；HLS 清单同样只读取前 64KB，DASH 清单和 SVG 上限 1MB。内联 HLS 按每份清单抽检首段，报告 `coverage` 记录抽样数与总分段数。AES-128 HLS 验证密钥并检查解密后的分段；视频号验证 ISAAC64 解密前缀；飞书 AES-GCM 图片在 10MB 范围内完整读取、校验认证标签再验图片头。普通附件验证文件前缀，PDF/ZIP 另验魔数。CDN 转码图片按实际响应 MIME 校验文件头；AES-GCM 图片通过认证后按解密文件头识别格式，在证据中记录 `detected_content_type`。MP4/WebM 音频允许 CDN 使用同容器的视频 MIME，但仍校验实际文件头。腾讯 CDN 使用参考实现的 8183 字节 Range，避免首块后连接停滞。CENC 视频仅检查容器，记录 `encryption=mp4-cenc`，不声称已验证完整解密。此检查验证可访问性与容器格式，不下载整段视频或完整解码。

媒体遇到瞬时超时、连接失败或 5xx 时最多重试一次，并保存 `attempts`；403、格式错误和解密失败不重试。每个样本的 `media_checks` 保存资源端点的状态、内容类型、读取字节数、耗时和错误，清单带 `children`；详情的 `inspection.media_checks` 保留这些证据，脚本市场按最终结果显示成功或失败。

在本仓库运行 `npm run build`，再执行 `node --import ./test/support/worker_runtime.js --test test/get_scripts.test.js test/bilibili_get.test.js test/wxmp_get.test.js test/get_normalization.test.js test/media_checks.test.js` 验证。

## 实现来源

红果签名、SM3、匿名注册和 Spade 实现适配自固定版本 `jackotom/hongguo-drama`，相关文件采用 GPL-3.0-only，来源及完整许可见 [NOTICE](../scripts/runtime/NOTICE) 和 [LICENSE.hongguo](../scripts/runtime/LICENSE.hongguo)。优酷签名 SDK 在隔离的 QuickJS 中运行；SDK 仅从限定官方 HTTPS 地址获取，沙箱没有网络或文件系统能力。
