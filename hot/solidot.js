/** HOT */
import { SolidotSite, hot_category as category } from "@findrss/sites/solidot";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 400;

// Favicon: https://solidot.org/favicon.ico
export const platform = {
  name: "Solidot",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"solidot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAABy1BMVEUAAAAAUlIAUVEAU1MAVFQAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUlIAUVEAUlIAUlIAUVEAUlIAUVEAUlIAUlIAUlIAUVEAUlIAUlIAUVEAUlIAUVEAUFAAT08KWVkscHBOhoZekZFhk5NilZU3d3czdHSoxMTl7e309/f5+/v6+/v+/v6NsbEBUlIsb2/L29v///+Rs7MHV1ecu7uRtLTj7Ozw9fXr8fHq8PDq8fHu8/OEq6tWjIz3+fmoxMNDf38ydHQwcnIxc3MbZGRnmJj8/f1Bfn0ATk5gk5Pz9vZLhYRAfX3v9PS70dFHgYEnbGwhaGggaGgeZmYVYGAGVlYWYGDH2dnx9fXn7+/k7e3k7Ozg6enM3Nygvr5UiooMWlppmZkYYmIOW1uUtrb5+vqOsrJqmZnE19fo7+/x9vby9vYSXl4/fHxGgYFJg4OevLz4+vpllpYXYmLJ2tp7pqYLWlq5z894o6NfkpLp7+9ckJAtcHDO3d3h6uoqbm40dHTt8vKStLQFVVXN3d0obW260NA7enptm5t3oqJ2oqJ1oaFvnZ09e3tA3NfxAAAAJnRSTlMAAAAAAAUsbafS7vsEOpXc+B2J5ji//kTWBOeWLG5uqNP8BTnVHXUM3skAAAIhSURBVDjLfZN5W9NAEMY3kRYILW1D08ZWaCu4u7GiIi31QFFQBEUR8cBKsVppvfBGvO8L71s/rjPZbWjyPPr+s5udX2ZnZmcIQSkgn7+5pVVra9NaW5r9PjwhjuAjEGwPhalUONQeDDQQsI3oHdSlDj3iELCJGjHqUcyIqoIAe9yEE8a51SBGzbjtA/+37euzG3o3Otq0mVIzqqxSAIgYaO/b0p/LDzgqbN1GqRFRVaIEdLifbd8x6NZOAGL6avAQxPh3DXnsg7sBoImgQnxJ2PDsHjwsDI/s3Sc0uh8BmvSRNSEExsbRfuDgxCGpw5N2siE/6cT6WUemABg+Os0dMVHTLpLC1To2AMDxE9Oc2VqpV4qkceEnZzCGU8XTs6VSae5MmdeZNNFwYWfP2aFXzs9Xq9XahYuXLktCIxl7ZVfyriRzQwuCyNSBq9euu+twoywBjUri5q3bM5XFyuKdcRvon+DiirSMhtGl7N17xWLx/tiDhwBMPbJEkCknIyYrYD1+gi6eWiLNLtFobEX82XMEXiAQ7hSlpuXJOUezL1+BPf/aEqUWj/Xm7XJNank+hw5q7zDP5Fp47gQA7z94n/vjJ/ncdsPwvhGP/fMXjg0TkC3n9lDIj379hhcY0PoE+rLbZAvff/ys69fv3j9LaDe7RVurTfEeZrlkP2ZPvEm1B0NV/zE4CvR0fbTW6Qm3PdEwegTj+O/wNo5/JuMZ/7+QsK8VVTVbQgAAAABJRU5ErkJggg==\" data-n=\"solidot-favicon\"/></svg>",
};

export class SolidotHotRank extends HotRankScript {
  fetch(ctx) { return new SolidotSite(ctx).rank(); }
}

const script = new SolidotHotRank();

export const route = {
  "name": "Solidot",
  "path": "/solidot/index.rss",
  "url": "solidot.org",
  "maintainers": ["findrss"],
  "example": "/solidot/index.rss",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
