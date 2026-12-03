/** HOT */
import { QimaoSite, hot_category as category } from "@findrss/sites/qimao";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.4";

export { category };

export const order = 380;

// Favicon: https://www.google.com/s2/favicons?domain=www.qimao.com&sz=64
export const platform = {
  name: "七猫小说",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"qimao-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAABYlBMVEUAAAD/yAD9yQD9yQD9yAD8yABbSAA9Oxjg11fNxU8wLhMAAABFQxv37V9QTR8aGQoSEgdhXSbb0lX/9GJBPxoxLxMREQfa0VQLCwUQEAf27F9rZyoPDwb161+KhTaCfTIBAQHWzVOfmT6gmj5NPQBZRwBwWQCZeQBUUSGinD+TjTne1VYjIg6jnD+WdwBuVwBYRgBMPAC1kACnhACPcQBjTwAlJA9pZSl7djBTUCAHBwNnUgCSdACohgC2kQD2wwCwjABsVgCyjQBzWwATDwAPDABVRACMbwC0jwDKoADOowDJoABXRQAEAwB3XgBfTAAcFgAVEQB2XgBENgCuigD4xADYqwAtJAAWEgC/mAD7xwC8lQAQDQA3KwDiswDCmgAJBwAlHQDvvQDbrgAHBgDNowD5xQA4LACQcgBHOADxvwDEnACVdgA2KwDntwDWqgANCgCDaABvWABKOgBeSwB4XwCyMyJaAAAABXRSTlMAHKbm7dPOBesAAAFtSURBVDjLhdPnU8IwGAbwUIgFXnbYGycCslSWAxyIW3GhKO69F/+/lNEUKfB86OXy/O6aS+5FSMJIcZdIGQlCEhnuEZkEMbhnGCTtDaSI+w50CdfVAStXKOFflAo5ywOVWqNldcJax2o1ahUFejAQI5jMjdZsAiOxgJ4CK9iI3QoOQ12YDQ6w2okNrDwAcBIXgJt4OOAhbgAXcQIIAFiI1usjgxwYIj6vtvaLJhgeGR2rrf3q8QAJhjgQCpLAhNpfW4Uj0RiKT05Nc9uJZCqdaRwyk04lE9xiZnZuHuFsbgG6JLKYxWhpOb9SWF1bb2Zjk6+3tnd2i3to/+BQcPVHJb4/PsG4HI+htqc5PeP7ynljqw1cXPL91TXuBDd5vr+9w53g/oGeP4xFwCPtn7AIeC5S8CIGXmn/hsWA4AQFMfAuuOIPMZCj/WdZDHxRUMFi4JuCnzbQGpxfCqJtg9MavWqJT1UAmP7D22/8/wAd6D+mOaLKjAAAAABJRU5ErkJggg==\" data-n=\"qimao-favicon\"/></svg>",
};

export const tags = ["小说", "排行榜"];

export const permissions = {
  cookies: [{
    id: "qimao",
    origin: "https://www.qimao.com",
    path_prefix: "/paihang/",
    names: ["acw_tc", "acw_sc__v2", "acw_sc__v3"],
    purpose: "携带七猫访问验证 Cookie 读取小说排行榜",
  }],
};

export class QimaoHotRank extends HotRankScript {
  fetch(ctx) { return new QimaoSite(ctx).rank(); }
}

const script = new QimaoHotRank();

export const route = {
  name: "七猫小说排行榜",
  path: "/qimao/paihang/:gender?/:type?/:period?",
  url: "www.qimao.com",
  maintainers: ["findrss"],
  example: "/qimao/paihang/boy/hot",
  parameters: { gender: "boy（男频，默认）、girl（女频）", type: "hot 大热榜（默认）、new 新书榜、over 完结榜、collect 收藏榜、update 更新榜", period: "date（默认）、month；大热/新书/完结支持日榜和月榜，收藏按总收藏数、更新按近 30 天更新字数排行，仅支持 date" },
  description: "覆盖官网男女频全部 5 类榜单及可用周期，读取第一页并返回封面；保留上游排名与热度，未提供的数据为 null。可选授权七猫访问验证 Cookie：同步数据中没有授权名称时自动匿名重试；遇到验证页请手动完成官网验证后同步 Cookie。",
  handler: ctx => script.run(ctx),
};
