import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "quanben5",
  "name": "全本小说网",
  "origin": "https://quanben5.com",
  "book": "/n/{book_id}/",
  "id_pattern": "[a-zA-Z0-9_-]+",
  "catalog": "/n/{book_id}/xiaoshuo.html",
  "example": "henchunhenaimei",
  "items": "ul > li > a",
  "title": "h3 > span",
  "author_parent": ".pic_txt_list",
  "author": "span",
  "image": ".pic_txt_list > div > img"
};

export class Quanben5Site extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
