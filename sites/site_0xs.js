import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "0xs",
  "name": "零点小说",
  "origin": "https://www.0xs.net",
  "book": "/txt_1/{book_id}.html",
  "catalog": "/la_1/{book_id}.html",
  "example": "68398",
  "items": ".catalog > div > ul > li > a"
};

export class Site0xsSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
