import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// rss/apple.js
// 改编自 https://github.com/DIYgod/RSSHub/blob/master/lib/routes/apple/apps.ts

const rss_platform_names = { osx: "macOS", ios: "iOS", appletvos: "tvOS" };

const rss_platform_aliases = { macos: "osx", ios: "ios", tvos: "appletvos" };

export class AppleSite {
  constructor(ctx) { this.ctx = ctx; }
  async apps() {
    const ctx = this.ctx;
    try {
      const country = String(ctx.params?.country || "").toLowerCase();
      const matched_id = /^(?:id)?([1-9]\d{0,19})$/.exec(
        String(ctx.params?.id || ""),
      );
      const requested_platform = String(
        ctx.params?.platform || "all",
      ).toLowerCase();
      const requested_limit = String(ctx.query?.limit ?? "100");
      if (!/^[a-z]{2}$/.test(country))
        return Result.Err(
          "country 必须是两位 App Store 地区代码，如 us、cn",
          "INVALID_PARAMETER",
        );
      if (!matched_id)
        return Result.Err(
          "id 必须是 App Store 数字 ID，可带 id 前缀",
          "INVALID_PARAMETER",
        );
      if (!/^[a-z][a-z0-9_-]{0,31}$/.test(requested_platform))
        return Result.Err("platform 必须是有效的平台标识", "INVALID_PARAMETER");
      if (
        !/^[1-9]\d{0,3}$/.test(requested_limit) ||
        Number(requested_limit) > 1000
      ) {
        return Result.Err(
          "limit 必须是 1–1000 的整数，默认 100",
          "INVALID_PARAMETER",
        );
      }
      const limit = Number(requested_limit);
      const app_id = matched_id[1];
      const id = "id" + app_id;
      const link = "https://apps.apple.com/" + country + "/app/" + id;
      const query = {
        platform: "iphone",
        additionalPlatforms: "appletv,ipad,iphone,mac,realityDevice,watch",
        extend: "description,iconArtwork,versionHistory",
        l: "en-US",
      };
      const endpoint =
        "https://apps.apple.com/api/apps/v1/catalog/" +
        country +
        "/apps/" +
        app_id +
        "?" +
        Object.entries(query)
          .map(
            ([key, value]) =>
              encodeURIComponent(key) + "=" + encodeURIComponent(value),
          )
          .join("&");
      const fetched = await utils.request_json(ctx, endpoint, {
        headers: {
          Accept: "application/json",
          Authorization: "Bearer",
          Origin: "https://apps.apple.com",
        },
      });
      if (fetched.error) return fetched;
      const attributes = fetched.data?.data?.[0]?.attributes;
      const platforms = attributes?.platformAttributes;
      if (
        typeof attributes?.name !== "string" ||
        !attributes.name.trim() ||
        !platforms ||
        typeof platforms !== "object" ||
        Array.isArray(platforms) ||
        !Object.keys(platforms).length
      ) {
        return Result.Err(
          "Apple 接口缺少应用名称或平台信息，请检查地区和应用 ID",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const platform_id = Object.hasOwn(rss_platform_aliases, requested_platform)
        ? rss_platform_aliases[requested_platform]
        : requested_platform;
      // 与 RSSHub 一致：未指定平台、all 或应用不支持该平台时，合并全部平台。
      const selected_platform =
        requested_platform !== "all" && Object.hasOwn(platforms, platform_id);
      const selected = selected_platform
        ? [[platform_id, platforms[platform_id]]]
        : Object.entries(platforms);
      const items = [];
      let description = "",
        image = "";
      for (const [pid, platform] of selected) {
        const history = utils.array_at(platform, "versionHistory");
        if (history.error) return history;
        if (typeof platform.description?.standard === "string")
          description = platform.description.standard.replace(/\r?\n/g, " ");
        const icon = platform.iconArtwork?.url;
        if (typeof icon === "string" && icon) {
          const resolved = utils.absolute_url(
            icon
              .replace(/\{w\}/g, "400")
              .replace(/\{h\}/g, "400")
              .replace(/\{c\}/g, "bb")
              .replace(/\{f\}/g, "webp"),
          );
          if (resolved.error) return resolved;
          image = resolved.data;
        }
        const platform_name = Object.hasOwn(rss_platform_names, pid)
          ? rss_platform_names[pid]
          : pid;
        for (const entry of history.data) {
          if (
            typeof entry?.versionDisplay !== "string" ||
            !entry.versionDisplay.trim()
          ) {
            return Result.Err(
              "Apple 版本记录缺少版本号",
              "UPSTREAM_INVALID_RESPONSE",
            );
          }
          const published = utils.timestamp(entry.releaseTimestamp);
          if (published.error) return published;
          const content = utils
            .escape_html(entry.releaseNotes)
            .replace(/\r?\n/g, "<br>");
          items.push({
            id:
              "apple/apps/" +
              country +
              "/" +
              id +
              "/" +
              pid +
              "#" +
              entry.versionDisplay,
            title:
              attributes.name +
              " " +
              entry.versionDisplay +
              " for " +
              platform_name,
            link,
            description: content,
            content,
            categories: [platform_name],
            published: published.data,
          });
        }
      }
      if (!image) {
        const page = await utils.request_text(ctx, link, {
          headers: { Accept: "text/html" },
        });
        if (page.error) {
          ctx.log("Apple 应用图标获取失败", { error: page.error });
        } else {
          const parsed = utils.document_nodes(page.data);
          if (parsed.error) return parsed;
          // img 是占位图，真实应用图标在 picture 的 source 中。
          const srcset = utils.attribute(
            parsed.data,
            ".app-icon picture source[srcset]",
            "srcset",
          );
          const resolved = utils.absolute_url(
            srcset.split(",")[0].trim().split(/\s+/)[0],
            link,
          );
          if (resolved.error) return resolved;
          image = resolved.data;
        }
      }
      if (image) {
        if (!ctx.public_origin) {
          return Result.Err(
            "Apple 图片代理需要配置 FINDRSS_HOSTNAME",
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
        image =
          ctx.public_origin + "/img/apple?url=" + encodeURIComponent(image);
      }
      items.sort(
        (left, right) => (right.published || 0) - (left.published || 0),
      );
      const seen = new Set();
      const unique = items.filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
      ctx.log("Apple 应用版本记录", {
        country,
        app_id,
        platforms: selected.map(([pid]) => pid),
        count: unique.length,
      });
      return Result.Ok({
        title:
          attributes.name +
          (selected_platform
            ? " for " +
              (Object.hasOwn(rss_platform_names, platform_id)
                ? rss_platform_names[platform_id]
                : platform_id)
            : "") +
          " - Apple App Store",
        link,
        description,
        language: "en-US",
        author:
          typeof attributes.artistName === "string"
            ? attributes.artistName
            : undefined,
        image: image || undefined,
        items: unique.slice(0, limit),
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  image_proxy() { return ((ctx) => ({
      url: ctx.query.url,
      headers: {
        Referer: "https://apps.apple.com/",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36",
        // 只协商宿主已支持的图片格式，避免 AVIF/JXL/SVG 导致代理拒绝响应。
        Accept:
          "image/webp,image/png,image/jpeg,image/gif,image/x-icon;q=0.9,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
        Priority: "i",
        "sec-ch-ua":
          '"Google Chrome";v="155", "Chromium";v="155", "Not(A:Brand";v="24"',
        "sec-ch-ua-mobile": "?0",
        "sec-ch-ua-platform": '"macOS"',
        "sec-fetch-dest": "image",
        "sec-fetch-mode": "no-cors",
        "sec-fetch-site": "cross-site",
        "sec-fetch-storage-access": "active",
      },
    }))(this.ctx); }
}
