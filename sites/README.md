# 平台 Site

`sites/` 按平台集中维护请求、鉴权、签名、分页和内容解析；`rss/`、`hot/`、`clip/`、`detect/`、`get/` 是路由与输出适配层。175 个脚本使用 137 个平台 Site，原有路由、配置、Cookie 权限及输出结构保持一致。

脚本从 `@findrss/sites/<名称>` 导入对应类，在 `fetch(ctx)` 中实例化并调用采集方法，返回值仍为 `Result`。格式化和最终校验由 `RSSScript`、`HotRankScript`、`ClipScript`、`DetectScript`、`GetScript` 的 `run()` 完成。例如：

```js
import { RSSScript } from "@findrss/core";
import { BilibiliSite } from "@findrss/sites/bilibili";

class BilibiliUserVideoRSS extends RSSScript {
  fetch(ctx) {
    return new BilibiliSite(ctx).user_video();
  }
}
```

Site 保存当前请求的 `ctx`，不跨请求保存账号状态。Cookie 句柄和浏览器能力由宿主提供，仍受当前脚本的权限声明限制；导入同平台的其他采集方法不会增加权限。脚本中的版本、参数、示例和格式保留在入口文件，需要同时被采集逻辑使用的权限或来源配置可从 Site 导出。

| Site | 主要方法 |
| --- | --- |
| `BilibiliSite` | `hot_search()`、`hot_video()`、`ranking()`、`user_dynamic()`、`user_video()`、`get()`；请求共用 `request_text()` / `request_json()` |
| `WeiboSite` | `status_text()`、`request_text()` 在 RSS 引用详情与 Get 单条内容之间复用，保留各自的 Cookie 要求 |
| `FanqienovelSite` | `chapters()`、`get()` 共享页面、目录请求和字体映射，分别输出订阅和完整目录 |
| `GithubSite` | `trending()`、`releases()`、`clip()`、`detect()`；RSS 和 Detect 共用 `release_feed()` |
| `WebsiteSite` | `clip()`、`detect()`、`get()`；静态页面共用 `document()` |
| `IqiyiSite` / `VqqSite` / `YoukuSite` | 热榜、`series()`、`get()`；目录解析在 Site 内复用，不再导入 RSS 脚本实现 |
| 小说 Site | `chapters()`；30 个配置型书源继承 `_novel.js` 的公共模型，分页、去重和错误处理只维护一份 |

新增平台时，在本目录增加导出 Site 类的 `.js` 文件，并在对应类型目录添加入口。`npm run build` 会自动注册 `@findrss/sites/<文件名>`；沙箱仅加载注册过的模块，不支持任意路径或网络模块导入。修改本目录会触发本地 Worker 重建。

修改配置型小说书源时，编辑 `scripts/novel_sources.json`，运行 `node scripts/generate_novel_sources.js`，同时生成平台 Site 和 RSS 入口；公共采集算法位于 `sites/_novel.js`，入口模板位于 `scripts/templates/novel_chapters.js.txt`。

验证在本仓库运行 `npm test`。仅在支持 Site 模块的运行时导入这些入口；本仓库构建自动应用 `scripts/patches/sites.patch` 并生成模块注册表。
