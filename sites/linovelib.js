import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "linovelib",
  "name": "哔哩轻小说",
  "origin": "https://www.linovelib.com",
  "book": "/novel/{book_id}.html",
  "catalog": "/novel/{book_id}/catalog",
  "example": "1",
  "items": "ul.chapter-list > li > a"
};

export class LinovelibSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
