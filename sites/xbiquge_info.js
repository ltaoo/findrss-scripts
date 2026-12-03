import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "xbiquge_info",
  "name": "新笔趣阁小说网",
  "origin": "https://www.xbiquge.info",
  "book": "/{category}/{book_id}/",
  "catalog": "/{category}/{book_id}/index_1.html",
  "category": true,
  "example": "17/17937",
  "items": ".book_list2 > ul > li > a",
  "pagination": "next",
  "page_pattern": "/{category}/{book_id}/index_[0-9]+\\.html"
};

export class XbiqugeInfoSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
