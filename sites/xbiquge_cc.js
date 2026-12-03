import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "xbiquge_cc",
  "name": "笔趣阁中文网",
  "origin": "https://www.xbiquge.cc",
  "book": "/book/{book_id}/",
  "catalog": "/book/{book_id}/ml1.html",
  "example": "3558",
  "items": "ul.yanqing_list",
  "onclick": true,
  "chapter": "/book/{book_id}/{chapter_id}.html",
  "pagination": "options",
  "page_pattern": "/book/{book_id}/ml[0-9]+\\.html"
};

export class XbiqugeCcSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
