/** HOT */
import { Jin10Site, hot_category as category } from "@findrss/sites/jin10";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 280;

// Favicon: https://cdn.jin10.com/assets/img/commons/favicon.ico
export const platform = {
  name: "金十数据",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"jin10-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAABHVBMVEUAAABYg+Rbg+RbguZaguZaguZaguZaguZaguZageZaguZaguZaguZaguZcgeNaguZaguVaguZaguZaguVaguZaguZhh+d9nOuMqO54mevD0vb19/39/v////9eheexxPP8/f6xw/PF0/b+/v/h6Pqvw/OWsO+ww/PE0/bx9f2XsO9dheb8/P54merC0faOqe5ojej09/1gh+f+//+8zPVsj+l8nOuNqO6Wr+/w9P2Kpu36+/6bs/B6mutfhufe5vqtwfLa4/nv8/17m+vz9v2gt/BkiuhdhOZ/nuxnhteLkK50isjeqU/5sTDyrziFj7XSpV34sTF1isfY4vmFj7TSpVy2nX3D0fbv8/xghufjq0ljhduMqO18m+tkhdqiHhTNAAAAFXRSTlMAAAAlisXj8voCa/TzagL9JfiJavlW7eyWAAABiElEQVQ4y4VT+0PBUBS+HkMiwjXMQW2MIY9Q3ioUmqLSQ/X//xndyTbD5vvlnnPudx/nnO8ghEwWK2WzO7AGDruNslpMiODIeYx14HKfkPNOD9aFx21CFhc2gMuLrNgQVkQZEyhk23SDdChEBzcjNmRXnXCEiQJEmUhYjdmRkn8snoA1EmcxOXqKlP1zAJZLplI8xwKkFYZCiANkhKxkZYUMAL9NCCcgQ8tBOgO5/BYhAqygfk1g4UJLCDLAkfvpQnHlZjkolTUEOgpJshQumUpV8nmI1jSEK4BrshQZgHqDGCmA0D4CrpAqNFvtjrBNWD+Bq/VVpbq9m9u7fZ/EuNEE6A+GJHKvk2YL+g+j8UTJeKdQbRiMHsXpk26pO93hWBTF5x1CLC01i08JPTyZiuJsLhPUdvO5VQYvGL++zcSF3O4NweTfS0QwH5/EnC++lmvBaCRXrn2Hfv7zW/6uJUdhQ1CHZO9D3kODYzYcPb9ZGl7dO1z+E2m8zV5p/APavQAZf5+XnP8DP0tlpi9Jo+oAAAAASUVORK5CYII=\" data-n=\"jin10-favicon\"/></svg>",
};

export class Jin10HotRank extends HotRankScript {
  fetch(ctx) { return new Jin10Site(ctx).rank(); }
}

const script = new Jin10HotRank();

export const route = {
  "name": "金十数据",
  "path": "/jin10/flash_newest.js",
  "url": "www.jin10.com",
  "maintainers": ["findrss"],
  "example": "/jin10/flash_newest.js",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
