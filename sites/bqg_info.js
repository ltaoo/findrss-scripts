import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "bqg_info",
  "name": "笔趣阁info",
  "origin": "https://www.bqg.info",
  "book": "/book/{book_id}/",
  "example": "172",
  "items": "dl#newlist > dd > a"
};

export class BqgInfoSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
