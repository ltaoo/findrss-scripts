import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "shuhaige",
  "name": "书海阁小说网",
  "origin": "https://www.shuhaige.net",
  "book": "/{book_id}/",
  "example": "70475",
  "items": "dl",
  "after_second_dt": true
};

export class ShuhaigeSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
