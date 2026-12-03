import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "wxsy",
  "name": "顶点小说",
  "origin": "https://www.wxsy.net",
  "book": "/novel/{book_id}/",
  "catalog": "/novel/{book_id}/chapter_1.html",
  "example": "1803",
  "items": "ul.section-list.ycxsid",
  "onclick": true,
  "pagination": "options",
  "page_pattern": "/novel/{book_id}/chapter_[0-9]+\\.html",
  "image": ".imgbox > img"
};

export class WxsySite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
