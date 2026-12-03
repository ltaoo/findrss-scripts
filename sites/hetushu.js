import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "hetushu",
  "name": "和图书",
  "origin": "https://www.hetushu.com",
  "book": "/book/{book_id}/index.html",
  "example": "5763",
  "items": "dl#dir > dd > a",
  "title": ".book_info > h2",
  "author_parent": ".book_info",
  "author": "a",
  "image": ".book_info > img"
};

export class HetushuSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
