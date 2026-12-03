import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "dxmwx",
  "name": "大熊猫文学",
  "origin": "https://www.dxmwx.org",
  "book": "/book/{book_id}.html",
  "catalog": "/chapter/{book_id}.html",
  "example": "56441",
  "items": "div > span > a",
  "alternating_divs": true
};

export class DxmwxSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
