/** HOT */
import { NowcoderSite, hot_category as category } from "@findrss/sites/nowcoder";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 340;

// Favicon: https://static.nowcoder.com/fe/file/images/nowpick/web/www-favicon.ico
export const platform = {
  name: "牛客",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"nowcoder-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAC31BMVEX////////////////////////////////////////////////////29vb+/v739/jNztCdoKP8/PyjpqnGyMrp6upYXWKBhYny8vPO0NHMzc/Nz9Dv8PCHi49TWF7k5OWrrbAtMzpna3D19fasrrE3PUQ1O0I1O0GanKD4+flwdHkrMTigo6aEiIwsMjmytLebnqIvNTx4fIGanaCYm596foItNDuDh4u5u706QEZ8gISFiY0qMThzd3zy8/Odn6PLzc/X2NlGS1GeoKT29/cwNj0qMDh+gYavsbRPVVugpKnt7/GcnqL7+/zY3N7x8vPw8vSmq69RVlymqKv19vfn5ub+3sP/yZz/+fGcn6Pp6eqeoaSUl5qUl5ubnqHh4uP/8eb/x5j/69r/+fP/yp7+3L7p5+bz9PX//v3/5tD/r2z/ew//fhb/59GcoKXP0NIxNz4zOT+ws7b/9On/n1H/cwL/yJz/6tj/ghz/eQz/q2b/48z//fz/7+L/uX//gBn/cwP/lDv/1LH///2cn6LMztD39/fIyszAwsS+wMK8vsHDxsnw49n/oVP/cQD/olb/9Oz/2Lj/l0H/dAT/fhX/tXn/7t//zqb/iir/dAP/jjL/9ezt7u6rrrDi4uP/olX/cQH/9u//zKL/kTf/iSf/y5///v7/cAD/dgf/t3z/9Ou3ubszOUCcoKT/9er/o1f/cgH/oFL/8uf/9u7/vIX/dwr/pl3//Pr/8+n/hSD/kTa9vsG4u77p3tT/8uj9/v7n6On/+vb/0az/uH7/6db/snL/dAb/n0//8uScn6T/qmX/oVX/8eXb3N1SV12jp6r/9ev/pVr/dQf/fBH/r23/5tL/38b/oVT/jjH/6tb/m0n/pl7Lzc4yOD+DiI3/kjn/nk7/3MD//fuFiIz/+fU0OkHFx8lUWV9kaW5kaG1WW2CEh4u6u75LUFdGS1JFS1FJTlT7+/vm5+jo6en6+vp+0zt0AAAADHRSTlMAA0Sy8wJo6UXosfIV/j6hAAAB+klEQVQ4y2NgYGRiZuHBCliYmRgZGFjZ2HlwAnY2VgYOTh48gJODgYsHL+Bi4MavgJsBQvPyocvw8UOEIAoEBIUwFAiLIBSIionz8EhISsGBtAwPj6ycPFyBgqKSMo+Kqpo6FKipafBoamnrwBXo6qnq8xgYGhmbgIGxqZk5j4WlnhUfTIG1jaGtnb2aA8x+RydnFytXN3e4CR6eXt48PmpSMAW+fv48AYFBwXAFIaFh4RGRagJR0TGxMXHxPAmJSckpqWnpMAUZmVnZObl5avkWaq4FroVFxSWlZeUVlVXVNRAFtXX1DY1NzS1qrW3tHZ1d3T29ff0TMiZOmjxl6jSQgukzZs4Kn80DdIPAHI+583iK5y/oTwBqXbho8cwlS5cx1FQtX7FyFQ9IQf7qNYZr163fsHET2Kmbt2xdvm07A8+OLTtLd01PBpkgsXvP3vV98/ftP+DCc/BQ48yKwwkgNyw7cnTKseMnToK8uf3UgtNneM6eO3/h4qXLV65mQL2Zce36jZtrQQo237oNNP/O3XvT7j94+AgRmzwHd/C0gBTU7DgI5Emtecyz6gkPUnTzgB0JD0mQAhhAUvD0ma8mGPiKYFUQp/j8xUswePFK7zUWBW/evnsPBe8+KGBR8DHqExx8/oJFAQ5AONkTzDgEsx7BzEso+wMAGHPNg+lrMq8AAAAASUVORK5CYII=\" data-n=\"nowcoder-hot-favicon\"/></svg>",
};

export class NowcoderHotRank extends HotRankScript {
  fetch(ctx) { return new NowcoderSite(ctx).rank(); }
}

const script = new NowcoderHotRank();

export const route = {
  "name": "牛客",
  "path": "/nowcoder/api/sparta/hot-search/top-hot-pc",
  "url": "www.nowcoder.com",
  "maintainers": ["findrss"],
  "example": "/nowcoder/api/sparta/hot-search/top-hot-pc",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
