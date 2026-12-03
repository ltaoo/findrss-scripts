import { GetScript, Result } from "@findrss/core";
import { utils } from "@findrss/util";
import { get } from "@findrss/get";

export const kind = "get";
export const version = "1.0.0";
export const platform = {"name": "番茄小说", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" role=\"img\" aria-labelledby=\"fanqienovel-title\" data-n=\"fanqienovel-platform-icon\">\n  <title id=\"fanqienovel-title\" data-n=\"fanqienovel-title\">番茄小说</title>\n  <defs data-n=\"fanqienovel-palette\">\n    <radialGradient id=\"fanqienovel-tomato\" cx=\"52%\" cy=\"77%\" r=\"73%\" data-n=\"fanqienovel-tomato-gradient\">\n      <stop stop-color=\"#e92102\" data-n=\"fanqienovel-tomato-center\"/>\n      <stop offset=\".55\" stop-color=\"#ff4b0a\" data-n=\"fanqienovel-tomato-middle\"/>\n      <stop offset=\"1\" stop-color=\"#ff8027\" data-n=\"fanqienovel-tomato-edge\"/>\n    </radialGradient>\n  </defs>\n  <rect x=\"1\" y=\"1\" width=\"30\" height=\"30\" rx=\"6.5\" fill=\"#fff\" data-n=\"fanqienovel-background\"/>\n  <path fill=\"#f05223\" d=\"M19.4 1h5.5v6.6l-2.7-1.7-2.8 1.7Z\" data-n=\"fanqienovel-bookmark\"/>\n  <path fill=\"url(#fanqienovel-tomato)\" d=\"M1 18.7C5.2 15 10.8 11.6 16 11.6S26.9 15 31 18.7v5.8a6.5 6.5 0 0 1-6.5 6.5h-17A6.5 6.5 0 0 1 1 24.5Z\" data-n=\"fanqienovel-tomato\"/>\n  <path fill=\"#fff7ee\" d=\"M15.1 18.6c0-1.1.4-2.1.9-2.1s1 1 1 2.1-.5 2-1 2-.9-.9-.9-2Zm-4.8 1c-.8-.8-1.2-.8-1.5-.5-.5.4-.1 1.3.5 2s2 1.4 2.2 1.2-.5-1.9-1.2-2.7Zm11.5-.6c-.4-.3-1.2.1-1.9.9s-1.2 2-1 2.3 1.5-.3 2.3-1.1 1-1.8.6-2.1ZM8.8 24.1c-1-.1-1.8.3-1.8.8s.8 1 1.9 1 2.2-.5 2.2-.8-1.3-.9-2.3-1Zm14.2 0c-1 .1-2.1.7-2.1 1s1.2.8 2.3.8 1.8-.5 1.8-1-.9-.9-2-.8Z\" data-n=\"fanqienovel-seeds\"/>\n</svg>"};

const encoded = "", decoded = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ的一是了我不人在他有这个上们来到时大地为子中你说生国年着就那和要她出也得里后自以会家可下而过天去能对小多然于心学么之都好看起发当没成只如事把还用第样道想作种开美总从无情己面最女但现前些所同日手又行意动方期它头经长儿回位分爱老因很给名法间斯知世什两次使身者被高已亲其进此话常与活正感见明问力理尔点文几定本公特做外孩相西果走将月十实向声车全信重三机工物气每并别真打太新比才便夫再书部水像眼等体却加电主界门利海受听表德少克代员许稜先口由死安写性马光白或住难望救命花结乐色更拉东神记处让母父应直字场平报友关放至张认接告入笑内英军候民岁往何度山觉路带万男边风解叫任金快原吃妈变通师立象数四失满战远格士音轻目条呢";
function decode_text(value) {
  const result = [...value].map(char => { const index = encoded.indexOf(char); return index < 0 ? char : decoded[index]; }).join("");
  if (/[\uE000-\uF8FF\u{F0000}-\u{FFFFD}\uFFFD]/u.test(result)) get.fail("番茄文本含未知字体编码，拒绝输出乱码");
  return result;
}
class Extractor extends GetScript {
  async fetch(ctx) {
    try {
      const input = get.url(ctx.query.url, ["fanqienovel.com", "www.fanqienovel.com"]), match = /^\/(page|reader)\/(\d{1,24})\/?$/.exec(input.pathname);
      if (!match) get.fail("需要番茄小说书籍页或章节链接", "INVALID_PARAMETER");
      const [, kind, id] = match, link = "https://fanqienovel.com/" + kind + "/" + id;
      const html = await get.request(ctx, link + (kind === "reader" ? "?enter_from=page" : "")), root = get.document(html);
      if (kind === "reader") {
        const body = utils.first(root, ".muye-reader-content"), title = decode_text(utils.field(root, ".muye-reader-title"));
        if (!body || !title) get.fail("番茄未返回章节正文或标题");
        for (const node of utils.descendants(body)) if (node.tag === "text") node.text = decode_text(node.text);
        return Result.Ok(get.article("fanqienovel", "chapter:" + id, title, link, body, { subtype: "chapter" }));
      }
      const directory = await get.json(ctx, "https://fanqienovel.com/api/reader/directory/detail?bookId=" + id, { headers: get.headers(link) });
      if (directory.code !== 0 || !Array.isArray(directory.data?.allItemIds) || !Array.isArray(directory.data?.chapterListWithVolume)) get.fail("番茄完整章节目录不可用");
      const rows = directory.data.chapterListWithVolume.flatMap(volume => Array.isArray(volume) ? volume : volume.chapterList || []);
      const by_id = new Map(rows.map(row => [String(row.itemId || row.item_id), row]));
      const entries = directory.data.allItemIds.map((value, index) => {
        const chapter_id = get.identifier(value), row = by_id.get(chapter_id);
        if (!row || !row.title) get.fail("番茄目录缺少章节标题或编号");
        return { id: "chapter:" + chapter_id, title: decode_text(row.title), url: "https://fanqienovel.com/reader/" + chapter_id, order: index + 1 };
      });
      return Result.Ok(get.collection("fanqienovel", "book:" + id, decode_text(utils.field(root, ".info-name")), link, entries, {
        subtype: "book", description: decode_text(utils.field(root, ".page-abstract-content")), image: get.absolute(utils.attribute(root, "img.book-cover", "src") || get.meta(root, "og:image"), link),
        metadata: { author: utils.field(root, ".author-name-text") },
      }));
    } catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}

const script = new Extractor();
export const route = {
  path: "/fanqienovel/get", name: "番茄小说内容提取", url: "fanqienovel.com", maintainers: ["findrss"],
  example: "/fanqienovel/get?url=https%3A%2F%2Ffanqienovel.com%2Fpage%2F7143038691944959011",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/fanqienovel，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
