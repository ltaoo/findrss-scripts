import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "biquge365",
  "name": "笔趣阁365",
  "origin": "https://www.biquge365.net",
  "book": "/book/{book_id}/",
  "catalog": "/newbook/{book_id}/",
  "example": "95601",
  "items": ".menu > .border > ul > li > a"
};

export class Biquge365Site extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
