/** HOT */
import { HatenaSite, hot_category as category } from "@findrss/sites/hatena";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.0";

export { category };

export const order = 640;

// Favicon: https://www.google.com/s2/favicons?domain=b.hatena.ne.jp&sz=32
export const platform = { name: "はてなブックマーク", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"hatena-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAB6ElEQVR4nOWXzU7CQBSFTxtEFFSqicREA+iGDUjiA1gT3bNnwxuoT0B9AusbaKJ795rIzpUJyIaN/MQFIUapiD9BZMxAp9KgVZC2Jn5JQ3Pb6TnMvTPt5QghYHBHhS0A9PDDHEoAZBIPypomIYQKewGkACzDGjIARBIPKrwasFIcqhbVBIfDPJ3yXdjDNjVQNDHn31HibRSn+FkN2AZvtwGH0cXEogcBz0hPPFV5bv+mqw0ojZbhOHpvqvIyoIGlCazOunriyTDdNjrs5WrYurg1HGdkgMcv2QxNQl6ZsbcGNkOT1hjgjgpYOy1jJ6v0XPM6B/svfL8DaD6ly6oulvmiGH+Co5+bRZ8LAbcDom9Mi92/tiBl9YZMM3C2PtcTk3M1wyo3vQiTYS+KsQVramAnq+AgX2/nvJupER5SWDA/BVJX8UkRQbchRaed2vn+1YOWFrZrWvouSKniSuOtvV0PbwYigrYaooLzU9H2+cYc/O7Oo6PCKBLnN8MxkOya8m7oUqTTzmDilIDHYW4KMtUGxJMyio9NXYyRvjNOAYfD/Md3eZ+v42K9qRNm0CUZmx+H8trC8fXT4Ab+xRcR/xcMlGzUL1EDWp9mAzLrDdMWt2aUDIkHo6wGRLVhtExc1ex0xww72vN3PHW1YslmRxkAAAAASUVORK5CYII=\" data-n=\"hatena-favicon\"/></svg>" };

export const tags = ["新闻", "社区", "日语"];

export class HatenaHotRank extends HotRankScript {
  fetch(ctx) { return new HatenaSite(ctx).rank(); }
}

const script = new HatenaHotRank();

export const route = {
  name: "Hatena · 热门书签", path: "/hatena/hotentry/:topic?", url: "b.hatena.ne.jp",
  maintainers: ["findrss"], example: "/hatena/hotentry/all",
  parameters: { topic: "all（默认）、general、social、economics、life、knowledge、it、fun、entertainment、game" },
  description: "官方热门条目 RSS 1.0，热度为原始书签数；保留列表顺序，rank 为 null。",
  handler: ctx => script.run(ctx),
};
