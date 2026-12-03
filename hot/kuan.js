/** HOT */
import { KuanSite, hot_category as category } from "@findrss/sites/kuan";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 320;

// Favicon: https://static.coolapk.com/images/apple-touch-icon-120x120.png
export const platform = {
  name: "酷安",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"kuan-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAABs1BMVEUPnVgOnVcNnFYMnFYNnFcbomEzrHE7r3ceo2MQnlkvqm8gpGQcomFvxJvD5tXn9e/w+fTn9e7L6tuHzqsyq3BMtoPf8uml2sAXoF4OnVgkpWao3MP9/v7////2+/jr9/Hz+vfb8OZtw5oWoF2/5dL3/PldvY4Un1yb1rmU07VLtoI4rnVGs355yKHN69z5/fuZ1rgjpWZzxp38/v3F59chpGQOnFfy+vb2+/ltw5kQnVgLnFUnp2iQ0rLX7+OV1LXZ8OV0xp6P0bGz4MoVoFwTnlpowZaBy6et3sa6488YoV55yKLY7+Quqm0Snlqw38h8yaQLm1UKm1VavI30+vfs9/JXu4pTuYdAsXrK6dqM0K97yaMyq3HU7eGW1Lad17v6/fzH6Nij2r/7/fzm9e49sHgkpme14cspp2pYu4vW7uKj2b8Tn1tMtoL1+/hsw5kxq3Cy4Mnh8+pFs37x+fVPt4Sb1rqT07RItIA/sXnk9OxXuoobomB+y6W24cwZoV+q3MT0+/fo9u/M6ttRuIbP6934/PpwxZzE59bp9vCDzKkpqGotqW1hvpE0rHI1rHIfo2NVkszsAAABRElEQVQ4y2NgGAUogJGJmYkRymZhxCLNysbOxsHIAuJwcnGjq2Dh4eXjFxAUEhYBamYWFROXkESVl5KWkZWTV5CVVVRSZuZQkVVVY0ZRoK4hK6Cppa2jqyerb2BoZCwja2JqhiTPrGVuYWllzczMbGNrYaxpZ2zvIOvIhGyDk6yzC9hZLK5u7h6ynl7esj6+LAgFfv6yAYEQpmRQcEhoWHhEpGwUA4qCaKgC5phY2bj4hMSk5JRUZmQr/NXBVjCnpcuaZGRmyYYky2bnIByZa56Xz8DMxMxcUChbVMzMzOZhLCtbUoowQr1MVqC8QqRSN0u2qhroOKaa2lBZ2bp6eHiypDXIyDY2CcjKNueCBRkZWlpl2zKRXMHT3tFU0tnc1Q0TY+7JFuxFCk5GJp6+1P4JZgjPs0iIKOOMbkiQMDGMAgQAAK+gNuSLMiqmAAAAAElFTkSuQmCC\" data-n=\"kuan-favicon\"/></svg>",
};

export class KuanHotRank extends HotRankScript {
  fetch(ctx) { return new KuanSite(ctx).rank(); }
}

const script = new KuanHotRank();

export const route = {
  "name": "酷安 · 今日最热",
  "path": "/kuan/v6/page/dataList",
  "url": "coolapk.com",
  "maintainers": ["findrss"],
  "example": "/kuan/v6/page/dataList",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
