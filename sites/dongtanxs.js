import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "dongtanxs",
  "name": "东滩小说",
  "origin": "http://www.dongtanxs.com",
  "book": "/dong{book_id}/",
  "example": "49371",
  "items": "dl",
  "after_second_dt": true
};

export class DongtanxsSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
