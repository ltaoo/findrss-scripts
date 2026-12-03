import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "101kks",
  "name": "101看书",
  "origin": "https://101kks.com",
  "book": "/book/{book_id}.html",
  "catalog": "/ajax_novels/chapterlist/{book_id}.html",
  "example": "48273",
  "items": "ul > li > a",
  "language": "zh-TW"
};

export class Site101kksSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
