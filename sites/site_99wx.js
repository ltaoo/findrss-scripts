import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "99wx",
  "name": "鸟书网",
  "origin": "http://www.99wx.info",
  "book": "/tag/{book_id}/",
  "id_pattern": "[0-9]+_[0-9]+",
  "example": "129_129843",
  "items": "dl",
  "after_second_dt": true
};

export class Site99wxSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
