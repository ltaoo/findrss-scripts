import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "ujxsw",
  "name": "悠久小说网",
  "origin": "http://www.ujxsw.org",
  "book": "/book/{book_id}/",
  "catalog": "/read/{book_id}/",
  "example": "107612",
  "items": "#readerlist > ul > li > a",
  "title": ".tabstit > a",
  "author": ".d_title > h1 > em > a",
  "image": "#bookimg > a > img"
};

export class UjxswSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
