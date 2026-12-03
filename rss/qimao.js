import { QimaoSite } from "@findrss/sites/qimao";
import { RSSScript } from "@findrss/core";

export const version = "1.0.2";

// Favicon: https://www.google.com/s2/favicons?domain=www.qimao.com&sz=64
export const platform = {
  name: "七猫小说",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"qimao-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAABYlBMVEUAAAD/yAD9yQD9yQD9yAD8yABbSAA9Oxjg11fNxU8wLhMAAABFQxv37V9QTR8aGQoSEgdhXSbb0lX/9GJBPxoxLxMREQfa0VQLCwUQEAf27F9rZyoPDwb161+KhTaCfTIBAQHWzVOfmT6gmj5NPQBZRwBwWQCZeQBUUSGinD+TjTne1VYjIg6jnD+WdwBuVwBYRgBMPAC1kACnhACPcQBjTwAlJA9pZSl7djBTUCAHBwNnUgCSdACohgC2kQD2wwCwjABsVgCyjQBzWwATDwAPDABVRACMbwC0jwDKoADOowDJoABXRQAEAwB3XgBfTAAcFgAVEQB2XgBENgCuigD4xADYqwAtJAAWEgC/mAD7xwC8lQAQDQA3KwDiswDCmgAJBwAlHQDvvQDbrgAHBgDNowD5xQA4LACQcgBHOADxvwDEnACVdgA2KwDntwDWqgANCgCDaABvWABKOgBeSwB4XwCyMyJaAAAABXRSTlMAHKbm7dPOBesAAAFtSURBVDjLhdPnU8IwGAbwUIgFXnbYGycCslSWAxyIW3GhKO69F/+/lNEUKfB86OXy/O6aS+5FSMJIcZdIGQlCEhnuEZkEMbhnGCTtDaSI+w50CdfVAStXKOFflAo5ywOVWqNldcJax2o1ahUFejAQI5jMjdZsAiOxgJ4CK9iI3QoOQ12YDQ6w2okNrDwAcBIXgJt4OOAhbgAXcQIIAFiI1usjgxwYIj6vtvaLJhgeGR2rrf3q8QAJhjgQCpLAhNpfW4Uj0RiKT05Nc9uJZCqdaRwyk04lE9xiZnZuHuFsbgG6JLKYxWhpOb9SWF1bb2Zjk6+3tnd2i3to/+BQcPVHJb4/PsG4HI+htqc5PeP7ynljqw1cXPL91TXuBDd5vr+9w53g/oGeP4xFwCPtn7AIeC5S8CIGXmn/hsWA4AQFMfAuuOIPMZCj/WdZDHxRUMFi4JuCnzbQGpxfCqJtg9MavWqJT1UAmP7D22/8/wAd6D+mOaLKjAAAAABJRU5ErkJggg==\" data-n=\"qimao-favicon\"/></svg>",
};

export const permissions = {
  cookies: [{
    id: "qimao",
    origin: "https://www.qimao.com",
    path_prefix: "/",
    names: ["acw_tc", "acw_sc__v2", "acw_sc__v3"],
    purpose: "携带七猫访问验证 Cookie 读取书籍信息和章节目录",
  }],
};

export class QimaoChaptersRSS extends RSSScript {
  fetch(ctx) { return new QimaoSite(ctx).chapters(); }
}

const script = new QimaoChaptersRSS();

export const route = {
  name: "七猫小说章节",
  path: "/qimao/book/:book_id",
  url: "www.qimao.com",
  maintainers: ["findrss"],
  example: "/qimao/book/13030701",
  example_name: "夫人反差太大，司总沦陷了！",
  parameters: { book_id: "小说详情页 /shuku/ 后的数字 ID" },
  description: "读取完整章节目录，按更新时间倒序输出章节标题、字数和官网阅读链接，不抓取正文。可选授权七猫访问验证 Cookie：同步数据中没有授权名称时自动匿名重试；遇到验证页请手动完成官网验证后同步 Cookie。",
  handler: ctx => script.run(ctx),
};
