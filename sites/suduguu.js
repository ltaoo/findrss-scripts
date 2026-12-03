import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "suduguu",
  "name": "速读谷",
  "origin": "https://www.suduguu.com",
  "book": "/{book_id}/",
  "example": "3415",
  "items": "#list > ul > li > a",
  "title": ".item > div > h1 > a",
  "author": ".item > div > p > a",
  "image": ".item > a > img",
  "pagination": "link",
  "next": "#pages > .gr",
  "page_pattern": "/{book_id}/(?:index(?:_[0-9]+)?\\.html)?"
};

export class SuduguuSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
