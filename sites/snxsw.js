import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "snxsw",
  "name": "少年小说网",
  "origin": "https://www.snxsw.com",
  "book": "/book/{book_id}/",
  "catalog": "/index/{book_id}/1/",
  "example": "76366",
  "items": "ul.section-list",
  "onclick": true,
  "chapter": "/book_{book_id}/{chapter_id}.html",
  "desc": true,
  "pagination": "options",
  "page_pattern": "/index/{book_id}/[0-9]+/"
};

export class SnxswSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
