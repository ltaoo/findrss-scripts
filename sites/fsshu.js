import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "fsshu",
  "name": "笔趣屋",
  "origin": "https://www.fsshu.com",
  "book": "/biquge/{category}/{book_id}/",
  "catalog": "/biquge/{category}/{book_id}/index_1.html",
  "category": true,
  "example": "17/17937",
  "items": ".book_list2 > ul > li > a",
  "pagination": "next",
  "page_pattern": "/biquge/{category}/{book_id}/index_[0-9]+\\.html"
};

export class FsshuSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
