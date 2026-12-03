import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "xiaoshuohu",
  "name": "小说虎",
  "origin": "https://www.xiaoshuohu.com",
  "book": "/{category}/{book_id}/",
  "category": true,
  "example": "14/14654",
  "items": "#list > dl > dd > a"
};

export class XiaoshuohuSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
