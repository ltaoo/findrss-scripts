import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "xhytd",
  "name": "黄易天地",
  "origin": "http://www.xhytd.com",
  "book": "/{category}/{book_id}/",
  "category": true,
  "example": "170/170581",
  "items": "#list > dl",
  "after_second_dt": true
};

export class XhytdSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
