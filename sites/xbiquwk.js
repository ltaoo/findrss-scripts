import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "xbiquwk",
  "name": "笔尖中文",
  "origin": "http://www.xbiquwk.com",
  "book": "/{book_id}/",
  "id_pattern": "[0-9]+_[0-9]+",
  "example": "10_10233",
  "items": "#list > dl > dd > a"
};

export class XbiquwkSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
