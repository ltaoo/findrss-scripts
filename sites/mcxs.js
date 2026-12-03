import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "mcxs",
  "name": "梦书中文",
  "origin": "http://www.mcxs.la",
  "book": "/{book_id}/",
  "id_pattern": "[0-9]+_[0-9]+",
  "example": "145_145199",
  "items": "dl",
  "after_second_dt": true
};

export class McxsSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
