import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "d8zw",
  "name": "第八中文网",
  "origin": "https://www.d8zw.com",
  "book": "/{category}/{book_id}/",
  "catalog": "/{category}/{book_id}/index_1.html",
  "category": true,
  "example": "134/134526",
  "items": ".book_list2 > ul > li > a",
  "pagination": "next",
  "page_pattern": "/{category}/{book_id}/index_[0-9]+\\.html"
};

export class D8zwSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
