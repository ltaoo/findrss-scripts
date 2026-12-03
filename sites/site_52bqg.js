import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "52bqg",
  "name": "笔趣阁52",
  "origin": "https://www.52bqg.com",
  "book": "/book_{book_id}/",
  "catalog": "/book_{book_id}/index_1.html",
  "example": "266271",
  "items": "ul.section-list",
  "onclick": true,
  "chapter": "/book_{book_id}/{chapter_id}.html",
  "pagination": "options",
  "page_pattern": "/book_{book_id}/(?:index(?:_[0-9]+)?\\.html)?"
};

export class Site52bqgSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
