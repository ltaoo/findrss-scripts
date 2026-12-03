/** HOT */
import { ProducthuntSite, hot_category as category } from "@findrss/sites/producthunt";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 360;

// Favicon: https://ph-static.imgix.net/ph-favicon-brand-500.ico
export const platform = {
  name: "Product Hunt",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"producthunt-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAACc1BMVEX//////v79/Pv+///88e76xMD5mZH5fHT6bGD+Ylj78e3//f375+T5oZv5bmL9W079Wk3/XFD/X1L+YVT/X1P+/Pz9/fz4qqL7YlX/Vkj/XlH/Ylb/Y1f/YVb/YVX//P366+j5fnT8VUj/ZFj9VUj66uj54uH5bF//WUv/ZFn/WEv5a1/9W1H+WlH+YVX9YlT/YFP/XlL+YlX/Y1j/YlX9/Pz+YFT7aFz8bWD8bF/8bGD8bGL7a1/7X1L8V0n/YFX65uP9V0r5ubT9/v798vD99PP98u/74N34qqH6Y1b/XVD/Ylf4oJr+VUj9Vkr7wr753934bWH/XVH/VUj78e75bmP7wLv/+/v9///++fn52NP7XlH+Ylb5bmT78e/6xL/8W07/Y1b7wLz4zMf6enH8hXv7hHn7g3r5hXv5x8L9+vj5k4n+WEr+ZFb6w7/5mZL9Wkz5vbb+T0H/XE//Wk3+W0v5WEv51dH5w738WEj6mpD6fHP7wbv+WUz/Zlr/Z1z+V0r5p6H80tD8Wk3/XFH5fHL6bF/7v7n+VEb/X1H8UkT4ycL7yML8WEr+YFH5a2H9Y1n6Y1X8bmP7bGH7bWD4q6L/+/r4oJX9WEr/YVT8+vj88vH98/L98/P98/H89/X9+/r66eb6ZVj/YFT//Pz+/v/69vP4fnT+Wk7+X1H8//779vL5ysT5dGn+Wkv6zcn7e3H8hXz8g3r7gXf6b2P9WUz6vbb/Wk76wLr+WEv/ZVn/VUn7wr37wbz+Vkn65uT+/Pv4ubL7Z1z+YVP/YFL4qqP9Wk7+X1L+YFL5bmH4oZv5bGD9Y1j+Y1j6bV/5fXP6mZF3FAj2AAACdUlEQVQ4y2VT91saQRAd2AiIihQF5O5WETCUmARJr5oewfRCKpDeY4T0ouk9mphGejEhvZjee69/UnbvDrgz75f9vtm3Mzsz7wHwUCgBdcpRqTW5uRq1KkeLQKkACfIA5RfoCvUGo8lUZNAX6gryEQlmUAxmi7XExrAMhzFHDluJ1WImYRGlqMxejh0MzoBxYKfdhUrF96iis9vDYRk4j9dXgYqF+i5fFw+NMSIEiqfS56L/UIDZ7ib3Xbt1t/kpbEVVgR48w203k+ueyOKk73Gv3n369iPoP2DgoMF8Fo/TgpQA1VZM67M1Q4YOG04xYuSo0bVBWhNbqwFQqM5B6eyYsZm20bjxE2gOx8QQgkmTbXw+tmYKTEVhRDENTZ/BzSTd2mbNhkg0hgXCHIC58+YvWLhocXhJeOmy5SQYjK6AlfXBDAGtaognVrvXrEVo3foADdZvgI1xJpth0+YtgUBj01YE27bTxMyOnbDLyGUJu/dgv3Hvvv0ABw6ytI9DzdBiwllC5PCR1qOaY+g4OnGSlsDJFhkh79TpM2fPnQ9fgIuXLjMiQVqiTRjDFXQ1dY3lV3a9WfbJNiBDCN+4eev2HaF3+klpm3D33v329gcPH9WyYl3SpmxQjxsMicQTP5vWDh2UVpcdNTx99pxlM9fCqFHohbislwCvXgeksnLUkWXBm8y63yrfNbFS2fHrVkoE0/r+gzQBEUxYyUvOm5bcxyrpvTdFJceLtlIUrey9KFpe9j7v/7J3p2VPjeNKOTsap9xeljYOb71PxHqxtPViHayXNu9nveFLMvk1ro9++y43r2B/bUSl/vHz1+8/fyMS+/8DHo+0i0EEYqMAAAAASUVORK5CYII=\" data-n=\"producthunt-favicon\"/></svg>",
};

export class ProducthuntHotRank extends HotRankScript {
  fetch(ctx) { return new ProducthuntSite(ctx).rank(); }
}

const script = new ProducthuntHotRank();

export const route = {
  "name": "Product Hunt",
  "path": "/producthunt/feed",
  "url": "www.producthunt.com",
  "maintainers": ["findrss"],
  "example": "/producthunt/feed",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
