import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "yeudusk",
  "name": "阅读库",
  "origin": "http://www.yeudusk.com",
  "book": "/book/{book_id}/",
  "catalog": "/html/0/{book_id}/",
  "example": "1322535",
  "items": "ul > li > a"
};

export class YeuduskSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
