/** HOT */
import { NprSite, hot_category as category } from "@findrss/sites/npr";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.0";

export { category };

export const order = 790;

// Favicon: https://www.google.com/s2/favicons?domain=www.npr.org&sz=32
export const platform = { name: "NPR", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"npr-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAqUlEQVR4nGP8//8/w0ACpgG1nWHUAQyjDmAYdQDTqAMYBhiwgIgbispElccGD78y/CRCpXLVMqIsv9PqxDg4QgAGNO7fZcAGbigqo/D//3+BVR0jowQK/06rE1Z1KtX74GwmhsEUAug+xhUi6D7GFSLYfIwOmBgGYwgQCwj5nBjAxDCYQuAGWmpH5xNK9aTE/aAJAcbRRinDqAMGGDCNOoBh1AEDDAbcAQBuECY1xv4o0wAAAABJRU5ErkJggg==\" data-n=\"npr-favicon\"/></svg>" };

export const tags = ["新闻","英语"];

export class NprHotRank extends HotRankScript {
  fetch(ctx) { return new NprSite(ctx).rank(); }
}

const script = new NprHotRank();

export const route = {
  name: "NPR · Top Stories", path: "/npr/1001/rss.xml", url: "www.npr.org",
  maintainers: ["findrss"], example: "/npr/1001/rss.xml", parameters: {},
  description: "官方 RSS/Atom 内容列表，保留上游选择和顺序。新闻及精选列表不冒充热度排名，未知排名与热度均为 null。",
  handler: ctx => script.run(ctx),
};
