import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "ibiqugu",
  "name": "香书小说",
  "origin": "http://www.ibiqugu.net",
  "book": "/{category}/{book_id}/",
  "category": true,
  "example": "130/130509",
  "items": "#list > dl > dd > a"
};

export class IbiquguSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
