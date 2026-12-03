import { NovelSite } from "@findrss/sites/_novel";

export const rss_source = {
  "key": "ttkan",
  "name": "天天看小说",
  "origin": "https://cn.ttkan.co",
  "book": "/novel/chapters/{book_id}",
  "id_pattern": "[a-zA-Z0-9_-]+",
  "example": "congzhanyaochumokaishichangshengbusi",
  "items": ".full_chapters > div",
  "first_div": true,
  "language": "zh-TW"
};

export class TtkanSite extends NovelSite {
  constructor(ctx) { super(ctx, rss_source); }
}
