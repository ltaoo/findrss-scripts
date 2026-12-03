import { utils } from "@findrss/util";
import { HotRankScript, Result, RSSScript } from "@findrss/core";
import { get } from "@findrss/get";

// hot/fanqienovel.js
/** HOT */

const hot_category = "小说";

class hot_FanqienovelHotRank extends HotRankScript {
  async fetch(ctx) {
    try {
      const rank_id = ctx.params.rank_id || "1_2_1141";
      const peak = rank_id === "peak";
      if (!peak && !/^[01]_[12]_\d{1,6}$/.test(rank_id)) {
        return Result.Err("rank_id 应为 peak（巅峰榜）或官网分类榜单标识，如 1_2_1141", "INVALID_PARAMETER");
      }
      const link = peak ? "https://fanqienovel.com/" : "https://fanqienovel.com/rank/" + rank_id;
      const options = {
        headers: {
          Referer: "https://fanqienovel.com/",
          Accept: "text/html,application/xhtml+xml",
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36",
        },
      };
      let list, rank_category = "";
      if (peak) {
        const fetched = await utils.request_json(ctx, "https://fanqienovel.com/api/author/misc/top_book_list/v1/?limit=200&offset=0", options);
        if (fetched.error) return fetched;
        if (fetched.data?.code !== 0) return Result.Err("番茄巅峰榜接口拒绝请求", "UPSTREAM_INVALID_RESPONSE");
        list = utils.array_at(fetched.data, "book_list");
      } else {
        const fetched = await utils.request_text(ctx, link, options);
        if (fetched.error) return fetched;
        const parsed = utils.document_nodes(fetched.data);
        if (parsed.error) return parsed;
        // HTML 的封面是统一占位图；内嵌榜单保留真实封面和完整在读人数。
        const data = utils.embedded_json(fetched.data, /"rank"\s*:\s*\{[^{}]*?"book_list"\s*:/);
        if (data.error) return data;
        list = utils.array_at(data.data);
        rank_category = utils.field(parsed.data, '.muye-rank-menu a[href="/rank/' + rank_id + '"]');
        if (!rank_category) return Result.Err("番茄榜单缺少分类，可能为验证页面或分类已变更", "UPSTREAM_INVALID_RESPONSE");
      }
      if (list.error) return list;
      if (!list.data.length) return Result.Err("番茄榜单为空，可能为验证页面", "UPSTREAM_INVALID_RESPONSE");
      const entries = [], seen = new Set();
      for (const row of list.data) {
        const id = utils.identity(peak ? row.book_id : row.bookId);
        if (id.error) return id;
        if (!/^\d{1,24}$/.test(id.data)) return Result.Err("番茄书籍 ID 无效", "UPSTREAM_INVALID_RESPONSE");
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const thumbnail = utils.absolute_url(peak ? row.thumb_url : row.thumbUri, link);
        if (thumbnail.error) return thumbnail;
        const title = Array.from(utils.plain_text(peak ? row.book_name : row.bookName), character =>
          hot_FanqienovelHotRank.character_map.get(character) || character).join("");
        if (/[\uE000-\uF8FF\u{F0000}-\u{FFFFD}\u{100000}-\u{10FFFD}\uFFFD]/u.test(title)) {
          return Result.Err("番茄标题含未识别的字体编码，需要更新字体映射；拒绝输出乱码", "UPSTREAM_INVALID_RESPONSE");
        }
        const text = String((peak ? row.rank_score : row.read_count) ?? "").trim();
        const heat = /^([\d,]+(?:\.\d+)?)(万|亿)?$/.exec(text);
        entries.push({
          id: "fanqienovel:book:" + id.data,
          title,
          link: "https://fanqienovel.com/page/" + id.data,
          ...(thumbnail.data ? { thumbnail: thumbnail.data } : {}),
          rank: peak || row.currentPos == null || row.currentPos === "" ? null : Number(row.currentPos),
          pinned: false,
          heat: {
            value: heat ? Number(heat[1].replace(/,/g, "")) * (heat[2] === "亿" ? 1e8 : heat[2] === "万" ? 1e4 : 1) : null,
            unit: peak ? "综合得分" : "在读",
            text,
          },
        });
      }
      const title = peak ? "番茄小说 · 巅峰榜" : "番茄小说 · " + (rank_id[0] === "1" ? "男频" : "女频") + (rank_id[2] === "2" ? "阅读榜" : "新书榜") + " · " + rank_category;
      ctx.log("番茄榜单解析完成", { rank_id, count: entries.length });
      return Result.Ok({ category: hot_category, title, link, entries });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  // 与 RSS 示例保持相同映射；每个脚本须能单独导入后台。
  static encoded_characters =
    "";
  static decoded_characters =
    "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ的一是了我不人在他有这个上们来到时大地为子中你说生国年着就那和要她出也得里后自以会家可下而过天去能对小多然于心学么之都好看起发当没成只如事把还用第样道想作种开美总从无情己面最女但现前些所同日手又行意动方期它头经长儿回位分爱老因很给名法间斯知世什两次使身者被高已亲其进此话常与活正感见明问力理尔点文几定本公特做外孩相西果走将月十实向声车全信重三机工物气每并别真打太新比才便夫再书部水像眼等体却加电主界门利海受听表德少克代员许稜先口由死安写性马光白或住难望救命花结乐色更拉东神记处让母父应直字场平报友关放至张认接告入笑内英军候民岁往何度山觉路带万男边风解叫任金快原吃妈变通师立象数四失满战远格士音轻目条呢";
  static character_map = new Map(
    Array.from(
      hot_FanqienovelHotRank.encoded_characters,
      function (character, index) {
        return [character, hot_FanqienovelHotRank.decoded_characters[index]];
      },
    ),
  );
}

// rss/fanqienovel.js

class rss_FanqienovelChaptersRSS extends RSSScript {
  static encoded_characters =
    "";
  static decoded_characters =
    "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ的一是了我不人在他有这个上们来到时大地为子中你说生国年着就那和要她出也得里后自以会家可下而过天去能对小多然于心学么之都好看起发当没成只如事把还用第样道想作种开美总从无情己面最女但现前些所同日手又行意动方期它头经长儿回位分爱老因很给名法间斯知世什两次使身者被高已亲其进此话常与活正感见明问力理尔点文几定本公特做外孩相西果走将月十实向声车全信重三机工物气每并别真打太新比才便夫再书部水像眼等体却加电主界门利海受听表德少克代员许稜先口由死安写性马光白或住难望救命花结乐色更拉东神记处让母父应直字场平报友关放至张认接告入笑内英军候民岁往何度山觉路带万男边风解叫任金快原吃妈变通师立象数四失满战远格士音轻目条呢";
  static character_map = new Map(
    Array.from(
      rss_FanqienovelChaptersRSS.encoded_characters,
      function (character, index) {
        return [character, rss_FanqienovelChaptersRSS.decoded_characters[index]];
      },
    ),
  );
  async fetch(ctx) {
    try {
      const result_1 = rss_FanqienovelChaptersRSS.book_id(ctx);
      if (result_1.error) return result_1;
      const book_id = result_1.data;
      const link = "https://fanqienovel.com/page/" + book_id;
      const result_2 = await rss_FanqienovelChaptersRSS.fetch_document(
        ctx,
        link,
        "https://fanqienovel.com/",
      );
      if (result_2.error) return result_2;
      const root = result_2.data;
      let directory;
      try {
        const result_3 = await new FanqienovelSite(ctx).directory_text(book_id, link);
        if (result_3.error) throw result_3.error;
        const result_4 = parseJSON(result_3.data);
        if (result_4.error) throw result_4.error;
        directory = result_4.data;
      } catch (failure) {
        if (failure.name === "FeedError") {
          return Result.Err(failure, "UPSTREAM_INVALID_RESPONSE");
        }
        return Result.Err(
          "番茄小说完整目录接口返回无效数据，可能为验证页面",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      if (
        directory?.code !== 0 ||
        !Array.isArray(directory.data?.allItemIds) ||
        !Array.isArray(directory.data?.chapterListWithVolume)
      ) {
        return Result.Err(
          "番茄小说完整目录接口返回无效目录",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const result_5 = rss_FanqienovelChaptersRSS.text(
        rss_FanqienovelChaptersRSS.first_class(root, "info-name"),
      );
      if (result_5.error) return result_5;
      const title = result_5.data;
      const result_6 = rss_FanqienovelChaptersRSS.text(
        rss_FanqienovelChaptersRSS.first_class(root, "author-name-text"),
      );
      if (result_6.error) return result_6;
      const name = result_6.data;
      const author = {
        name: name || title,
        uri: link,
      };
      const image =
        rss_FanqienovelChaptersRSS.json_ld_image(root.json_ld) ||
        rss_FanqienovelChaptersRSS.nodes(root, function (node) {
          return (
            node.tag === "img" &&
            rss_FanqienovelChaptersRSS.has_class(node, "book-cover")
          );
        })[0]?.attrs.src ||
        rss_FanqienovelChaptersRSS.meta(root, "og:image");
      const result_7 = rss_FanqienovelChaptersRSS.chapter_items(
        directory.data,
        author,
      );
      if (result_7.error) return result_7;
      const result_8 = rss_FanqienovelChaptersRSS.text(
        rss_FanqienovelChaptersRSS.first_class(root, "page-abstract-content"),
      );
      if (result_8.error) return result_8;
      const result_9 = rss_FanqienovelChaptersRSS.feed(
        ctx,
        "fanqienovel",
        link,
        title,
        name,
        image,
        result_7.data.map(function (item) {
          const match =
            /^https:\/\/(?:www\.)?fanqienovel\.com\/reader\/(\d{1,24})(?:\?.*)?$/.exec(
              item.link,
            );
          return match && ctx.public_origin
            ? {
                ...item,
                link: ctx.public_origin + "/fanqienovel/chapter/" + match[1],
              }
            : item;
        }),
        result_8.data,
      );
      if (result_9.error) return result_9;
      return Result.Ok(result_9.data);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static async fetch_chapter(ctx) {
    try {
      const chapter_id = String(ctx.params.chapter_id);
      if (!/^\d{1,24}$/.test(chapter_id)) {
        return Result.Err("chapter_id 无效", "INVALID_PARAMETER");
      }
      const link = "https://fanqienovel.com/reader/" + chapter_id;
      const result_10 = await rss_FanqienovelChaptersRSS.fetch_document(
        ctx,
        link + "?enter_from=page",
        "https://fanqienovel.com/",
      );
      if (result_10.error) return result_10;
      const root = result_10.data;
      const result_11 = rss_FanqienovelChaptersRSS.text(
        rss_FanqienovelChaptersRSS.first_class(root, "muye-reader-title"),
      );
      if (result_11.error) return result_11;
      const title = result_11.data;
      const body = rss_FanqienovelChaptersRSS.first_class(
        root,
        "muye-reader-content",
      );
      const wrapped_paragraphs = (body?.children || [])
        .filter(function (node) {
          return node.tag === "div";
        })
        .flatMap(function (node) {
          return node.children.filter(function (child) {
            return child.tag === "p";
          });
        });
      const values_13 = wrapped_paragraphs.length
        ? wrapped_paragraphs
        : (body?.children || []).filter(function (node) {
            return node.tag === "p";
          });
      const result_14 = utils.map_results(values_13, function (node) {
        try {
          const result_12 = rss_FanqienovelChaptersRSS.decode_fanqie_text(
            rss_FanqienovelChaptersRSS.raw_text(node),
          );
          if (result_12.error) return result_12;
          return Result.Ok(result_12.data.trim());
        } catch (error) {
          return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
        }
      });
      if (result_14.error) return result_14;
      const paragraphs = result_14.data.filter(Boolean);
      ctx.log("番茄正文解析", {
        chapter_id,
        title,
        paragraphs: paragraphs.length,
      });
      if (!title || !paragraphs.length) {
        return Result.Err(
          "番茄小说页面缺少章节标题或正文，可能为验证页面",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const details = rss_FanqienovelChaptersRSS.nodes(root, function (node) {
        return rss_FanqienovelChaptersRSS.has_class(node, "desc-item");
      });
      const result_15 = rss_FanqienovelChaptersRSS.text(details[1]);
      if (result_15.error) return result_15;
      let publish_at = result_15.data.replace(
        /^(?:发布时间|更新时间)：\s*/,
        "",
      );
      const timestamp_pattern =
        /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})?$/;
      if (!timestamp_pattern.test(publish_at)) {
        const metadata = root.json_ld.find(function (value) {
          return value?.dateModified || value?.upDate;
        });
        publish_at = String(metadata?.dateModified || metadata?.upDate || "");
      }
      const published = timestamp_pattern.test(publish_at)
        ? Date.parse(
            publish_at.replace(" ", "T") +
              (/Z$|[+-]\d{2}:\d{2}$/.test(publish_at) ? "" : "+08:00"),
          )
        : NaN;
      const content = paragraphs
        .map(function (paragraph) {
          return (
            '<p data-n="chapter-paragraph">' +
            utils.escape_html(paragraph) +
            "</p>"
          );
        })
        .join("\n");
      return Result.Ok({
        title,
        content,
        published: Number.isFinite(published) ? published : null,
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static async proxy_content(ctx) {
    try {
      const result_16 = await rss_FanqienovelChaptersRSS.fetch_chapter(ctx);
      if (result_16.error) return result_16;
      const chapter = result_16.data;
      const title = utils.escape_html(chapter.title);
      return Result.Ok({
        content_type: "text/html; charset=utf-8",
        body:
          '<!doctype html><html lang="zh-CN" data-n="chapter-page"><head data-n="chapter-head">' +
          '<meta charset="utf-8" data-n="chapter-charset"><meta name="viewport" content="width=device-width, initial-scale=1" data-n="chapter-viewport">' +
          '<title data-n="chapter-page-title">' +
          title +
          '</title></head><body data-n="chapter-body">' +
          '<article data-n="chapter-article"><h1 data-n="chapter-title">' +
          title +
          "</h1>" +
          (chapter.published === null
            ? ""
            : '<time data-n="chapter-published" datetime="' +
              new Date(chapter.published).toISOString() +
              '">' +
              new Date(chapter.published + 8 * 3600000)
                .toISOString()
                .slice(0, 19)
                .replace("T", " ") +
              "</time>") +
          chapter.content +
          "</article></body></html>",
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static decode_fanqie_text(value) {
    try {
      const decoded = Array.from(value, function (character) {
        return rss_FanqienovelChaptersRSS.character_map.get(character) || character;
      }).join("");
      if (
        /[\uE000-\uF8FF\u{F0000}-\u{FFFFD}\u{100000}-\u{10FFFD}\uFFFD]/u.test(
          decoded,
        )
      ) {
        return Result.Err(
          "番茄小说文本含未识别的字体编码或解码损坏，需要更新字体映射；拒绝输出乱码",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      return Result.Ok(decoded);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static nodes(root, matches) {
    const result = [];
    for (const child of root.children) {
      if (matches(child)) {
        result.push(child);
      }
      result.push(...rss_FanqienovelChaptersRSS.nodes(child, matches));
    }
    return result;
  }
  static has_class(node, name) {
    return String(node.attrs.class || "")
      .split(/\s+/)
      .includes(name);
  }
  static raw_text(node) {
    return node
      ? node.text + node.children.map(rss_FanqienovelChaptersRSS.raw_text).join("")
      : "";
  }
  static text(node) {
    try {
      const result_17 = rss_FanqienovelChaptersRSS.decode_fanqie_text(
        rss_FanqienovelChaptersRSS.raw_text(node),
      );
      if (result_17.error) return result_17;
      return Result.Ok(result_17.data.replace(/\s+/g, " ").trim());
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static first_class(root, name) {
    return rss_FanqienovelChaptersRSS.nodes(root, function (node) {
      return rss_FanqienovelChaptersRSS.has_class(node, name);
    })[0];
  }
  static meta(root, name) {
    return (
      rss_FanqienovelChaptersRSS.nodes(root, function (node) {
        return (
          node.tag === "meta" &&
          (node.attrs.property === name || node.attrs.name === name)
        );
      })[0]?.attrs.content || ""
    );
  }
  static image_value(value) {
    if (typeof value === "string") {
      return value;
    }
    if (Array.isArray(value)) {
      return value.map(rss_FanqienovelChaptersRSS.image_value).find(Boolean) || "";
    }
    return value && typeof value === "object"
      ? rss_FanqienovelChaptersRSS.image_value(
          value.url || value.contentUrl || value["@id"],
        )
      : "";
  }
  static json_ld_image(value) {
    if (Array.isArray(value)) {
      return (
        value.map(rss_FanqienovelChaptersRSS.json_ld_image).find(Boolean) || ""
      );
    }
    return value && typeof value === "object"
      ? rss_FanqienovelChaptersRSS.image_value(value.images || value.image) ||
          rss_FanqienovelChaptersRSS.json_ld_image(value["@graph"])
      : "";
  }
  static async fetch_document(ctx, url, referer) {
    try {
      const result_18 = await rss_FanqienovelChaptersRSS.fetch_text(
        ctx,
        url,
        referer,
      );
      if (result_18.error) return result_18;
      const result_19 = utils.document_nodes(result_18.data);
      if (result_19.error) return result_19;
      result_19.data.json_ld = [];
      for (const match of result_18.data.matchAll(
        /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
      )) {
        const parsed = parseJSON(match[1]);
        if (!parsed.error) result_19.data.json_ld.push(parsed.data);
      }
      return Result.Ok(result_19.data);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static fetch_text(ctx, url, referer) { return new FanqienovelSite(ctx).page(url, referer); }
  static chapter_items(directory, author) {
    try {
      if (!directory.chapterListWithVolume.every(Array.isArray)) {
        return Result.Err(
          "番茄小说完整目录格式无效",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const chapters = new Map();
      for (const chapter of directory.chapterListWithVolume.flat()) {
        if (
          !chapter ||
          typeof chapter.itemId !== "string" ||
          !/^\d{1,24}$/.test(chapter.itemId)
        ) {
          return Result.Err(
            "番茄小说目录包含无效章节 ID",
            "UPSTREAM_INVALID_RESPONSE",
          );
        }
        if (!chapters.has(chapter.itemId)) {
          chapters.set(chapter.itemId, chapter);
        }
      }
      const parsed_items = utils.map_results(
        [...new Set(directory.allItemIds)],
        function (chapter_id, index) {
          try {
            const chapter = chapters.get(chapter_id);
            if (
              typeof chapter_id !== "string" ||
              !/^\d{1,24}$/.test(chapter_id) ||
              !chapter ||
              typeof chapter.title !== "string" ||
              !chapter.title.trim()
            ) {
              return Result.Err(
                "番茄小说完整目录缺少章节或标题，拒绝输出截断目录",
                "UPSTREAM_INVALID_RESPONSE",
              );
            }
            const link = "https://fanqienovel.com/reader/" + chapter_id;
            const result_21 = rss_FanqienovelChaptersRSS.decode_fanqie_text(
              chapter.title,
            );
            if (result_21.error) return result_21;
            const title = result_21.data.trim();
            const published = /^\d{1,12}$/.test(
              String(chapter.firstPassTime || ""),
            )
              ? Number(chapter.firstPassTime) * 1000
              : null;
            return Result.Ok({
              id: "fanqienovel:chapter:" + link,
              title,
              link,
              description: "",
              author,
              ...(published === null
                ? {}
                : {
                    published,
                    updated: published,
                  }),
              index: /^\d{1,9}$/.test(String(chapter.realChapterOrder || ""))
                ? Number(chapter.realChapterOrder)
                : index + 1,
            });
          } catch (error) {
            return Result.Err(
              error,
              error?.code ?? "UPSTREAM_INVALID_RESPONSE",
            );
          }
        },
      );
      if (parsed_items.error) return parsed_items;
      const items = parsed_items.data;
      items.sort(function (a, b) {
        return b.index - a.index;
      });
      for (const item of items) {
        delete item.index;
      }
      return Result.Ok(items);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static feed(
    ctx,
    platform,
    link,
    title,
    author_name,
    image,
    items,
    description = "",
  ) {
    try {
      if (!title) {
        return Result.Err(
          platform + " 页面缺少小说标题，可能为验证页面",
          "UPSTREAM_INVALID_RESPONSE",
        );
      }
      const result_22 = utils.absolute_url(image, link);
      if (result_22.error) return result_22;
      return Result.Ok({
        id: platform + ":book:" + ctx.params.book_id,
        title: title + " · 章节更新",
        link,
        description,
        language: platform === "ttk" ? "zh-tw" : "zh-cn",
        author: {
          name: author_name || title,
          uri: link,
        },
        image:
          result_22.data || (ctx.public_origin || "") + "/findrss-logo.png",
        updated:
          items.reduce(function (latest, item) {
            return Math.max(latest, item.updated || 0);
          }, 0) || null,
        items,
        extra: {
          view: "article",
          show_thumbnails: true,
          proxy_images: true,
          tags: ["小说", platform],
        },
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static book_id(ctx, pattern = /^\d{1,24}$/) {
    try {
      const id = String(ctx.params?.book_id || "");
      if (!pattern.test(id)) {
        return Result.Err("book_id 无效", "INVALID_PARAMETER");
      }
      return Result.Ok(id);
    } catch (error) {
      return Result.Err(error, error?.code ?? "UPSTREAM_INVALID_RESPONSE");
    }
  }
  static async request_text(ctx, url, options = {}) {
    return utils.request_text(ctx, url, options);
  }
}

// get/fanqienovel.js

function get_decode_text(value) {
  const result = rss_FanqienovelChaptersRSS.decode_fanqie_text(value);
  if (result.error) get.fail("番茄文本含未知字体编码，拒绝输出乱码");
  return result.data;
}

export class FanqienovelSite {
  constructor(ctx) { this.ctx = ctx; }
  async page(url, referer) {
    try {
      this.ctx.log("番茄页面请求", url);
      return await utils.request_text(this.ctx, url, { headers: {
        Referer: referer, Accept: "text/html,application/xhtml+xml", "Accept-Language": "zh-CN,zh;q=0.9",
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36",
      } });
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
  directory_text(book_id, referer) {
    if (!/^\d{1,24}$/.test(String(book_id))) return Result.Err("book_id 无效", "INVALID_PARAMETER");
    return this.page("https://fanqienovel.com/api/reader/directory/detail?bookId=" + book_id, referer);
  }
  rank() { return new hot_FanqienovelHotRank().fetch(this.ctx); }
  chapters() { return new rss_FanqienovelChaptersRSS().fetch(this.ctx); }
  proxy_content() { return ((ctx) => rss_FanqienovelChaptersRSS.proxy_content(ctx))(this.ctx); }
  async get() {
    const ctx = this.ctx;
    try {
      const input = get.url(ctx.query.url, ["fanqienovel.com", "www.fanqienovel.com"]), match = /^\/(page|reader)\/(\d{1,24})\/?$/.exec(input.pathname);
      if (!match) get.fail("需要番茄小说书籍页或章节链接", "INVALID_PARAMETER");
      const [, kind, id] = match, link = "https://fanqienovel.com/" + kind + "/" + id;
      const html = get.unwrap(await new FanqienovelSite(ctx).page(link + (kind === "reader" ? "?enter_from=page" : ""), "https://fanqienovel.com/")), root = get.document(html);
      if (kind === "reader") {
        const body = utils.first(root, ".muye-reader-content"), title = get_decode_text(utils.field(root, ".muye-reader-title"));
        if (!body || !title) get.fail("番茄未返回章节正文或标题");
        for (const node of utils.descendants(body)) if (node.tag === "text") node.text = get_decode_text(node.text);
        return Result.Ok(get.article("fanqienovel", "chapter:" + id, title, link, body, { subtype: "chapter" }));
      }
      const directory = get.parse_json(get.unwrap(await new FanqienovelSite(ctx).directory_text(id, link)));
      if (directory.code !== 0 || !Array.isArray(directory.data?.allItemIds) || !Array.isArray(directory.data?.chapterListWithVolume)) get.fail("番茄完整章节目录不可用");
      const rows = directory.data.chapterListWithVolume.flatMap(volume => Array.isArray(volume) ? volume : volume.chapterList || []);
      const by_id = new Map(rows.map(row => [String(row.itemId || row.item_id), row]));
      const entries = directory.data.allItemIds.map((value, index) => {
        const chapter_id = get.identifier(value), row = by_id.get(chapter_id);
        if (!row || !row.title) get.fail("番茄目录缺少章节标题或编号");
        return { id: "chapter:" + chapter_id, title: get_decode_text(row.title), url: "https://fanqienovel.com/reader/" + chapter_id, order: index + 1 };
      });
      return Result.Ok(get.collection("fanqienovel", "book:" + id, get_decode_text(utils.field(root, ".info-name")), link, entries, {
        subtype: "book", description: get_decode_text(utils.field(root, ".page-abstract-content")), image: get.absolute(utils.attribute(root, "img.book-cover", "src") || get.meta(root, "og:image"), link),
        metadata: { author: utils.field(root, ".author-name-text") },
      }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

export { hot_category };
