/** HOT */
import { HupuSite, hot_category as category } from "@findrss/sites/hupu";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 240;

// Favicon: https://w1.hoopchina.com.cn/images/pc/old/favicon.ico
export const platform = {
  name: "虎扑",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"hupu-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAACE1BMVEXGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDGAQDKERDXS0rcZGPMHRzUQUD////fb27ZVlXea2rRMC/KFBPGAwLXTEvebWzomprfcXDpnJz44eH99PTYUVD66enzysrutbXHBAPnlJTli4vvuLjxwMD88/PmkZHheXjomJj22Nj9+PjRMTDUPj3xv7/igH/yxMTvt7fwvLzbX17if3733Nz++vrNIiHebGvmkJDUQD/gdnXVQkHljIzHBwbOJiXLFxb88PDTPTz99/fvtrbfc3LUPz7XTUzJDQz77e3aXFvICwr0zs7qo6PusrLqn5/QLSzXTk3KExLSODf+/Pz76+vtrq755ub0zMzbXVzOIyLMHBvWSUjOJSTNISDJEA/rpaXgdXTzycnPKinPKSjZWFfrpqb88vLRMjHtsLDcY2L77+/omZnVREPGAgHdZ2bdaGfbYWDjgYHsqanIDAvkhobVRkX54uLdaWjnk5PLGRjsq6vTPDvOJCPSNzbutLTQLi3sqKj43t799vbTOTj10dHKFRTVQ0L10tLbYF/PKyrfcG/yx8f55eXYUE/hfHv219fvubnjg4PWSknol5fMHh3109PcZWTsrKzkh4fJDw7ifn3ICAf66urdamnHBQTpnp7SNjX0zc3aWln66OjliorRMzKqyVZmAAAAE3RSTlMABGfD8RXHyxbIZsT39moFF8zyYpOhAgAAAhVJREFUOMt9k+lbElEUxi9ii1Zqvmq+VlhhIE1hGZIakWYZSbZYVlaapRFiZZtktu8WEbTv+2r7n9idgZmmJ+L9cOfcOb9z7r3nOUcIYcmx5iKDcq05FiE1YSL+q0mTZXwesijPIvKRVfliim6WlJbN+Bewiqm6WU5WzJw123DZKtV1mjB+zKGquZo9z14131GimX8AJ1ntWuAEFGDhInfN4gzAktqlbk+dF8vqGxqX+xQDsK3wV/lWNjGtZqxqWb2mdW3AANbxL7XBFSwDgsH1OqC0p10bNm7aTHZgC7eikyw37rCNDFb4ye07unaSCJC7sNsMdPdwT+9eNce+kr5+7CdDB8JmYEA/3hGRu/CgtA4eMgOHVWcPaQ8P4YiWiUePmYEQedx7ghwmO1P+6NBJWZYRHThFjuK05ulv9J05S55TgxhV0sB58gJGyYuRSx1ye5kcueJU8UggBVyVkbjWd31s8MZNuY2xyRORCW8xfjsFJFineGvdDhkTApIJ+fXIhKX1d1JHVLbzLmpSD713P6rWdfiB3fQKWZMYHpKuGPlIwzw2NJiAx+QTPGUvuvWCPdMubgDPyReo5ku8Up2v35BvgRYT8C7O5HvyAz6Snz6Pj5FdwBcdUJs28BXN3+LfgR8/B4BfvoRflr/VmdSa1mh7ZRxoy9D2BdkHp0AUZh+9QiGKshDTi9TxluNfnMlbrI3/b3/2lP091nwvAAAAAElFTkSuQmCC\" data-n=\"hupu-hot-favicon\"/></svg>",
};

export class HupuHotRank extends HotRankScript {
  fetch(ctx) { return new HupuSite(ctx).rank(); }
}

const script = new HupuHotRank();

export const route = {
  "name": "虎扑 · 主干道热帖",
  "path": "/hupu/topic-daily-hot",
  "url": "hupu.com",
  "maintainers": ["findrss"],
  "example": "/hupu/topic-daily-hot",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
