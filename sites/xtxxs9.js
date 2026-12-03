import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "xtxxs9",
  "name": "新天禧小说",
  "origin": "https://www.xtxxs9.com",
  "book": "/book/{book_id}/",
  "catalog": "/xiaoshuo/{book_id}/",
  "example": "66120",
  "items": "#content_1 > a",
  "pagination": "options",
  "options": "#indexselect > option",
  "page_pattern": "/xiaoshuo/{book_id}/(?:[0-9]+(?:\\.html)?/?)?"
};

export class Xtxxs9Site extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
