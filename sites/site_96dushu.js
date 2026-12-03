import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "96dushu",
  "name": "96读书",
  "origin": "https://www.96dushu.com",
  "book": "/book/{book_id}/",
  "example": "448209",
  "items": "#chapterList > li > a"
};

export class Site96dushuSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
