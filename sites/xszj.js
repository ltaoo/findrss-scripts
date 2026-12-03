import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "xszj",
  "name": "小说之家",
  "origin": "https://xszj.org",
  "book": "/b/{book_id}",
  "catalog": "/b/{book_id}/cs/1",
  "example": "1",
  "items": "#content_1 > a",
  "pagination": "options",
  "options": "#indexselect > option",
  "page_pattern": "/b/{book_id}/cs/[0-9]+"
};

export class XszjSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
