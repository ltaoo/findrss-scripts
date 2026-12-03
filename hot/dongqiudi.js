/** HOT */
import { DongqiudiSite, hot_category as category } from "@findrss/sites/dongqiudi";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 140;

// Favicon: https://m.dongqiudi.com/favicon.ico
export const platform = {
  name: "懂球帝",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"dongqiudi-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAFjUlEQVRYw72XaWxUVRTHf/e+9zr7dLrSoYUCosEiVRGXVNxAosRYt8TEiIlGXCAxhEQjxoQQF2KMn5QouMQtaFRUYhAFhRArKLjRurBKW2kr3WY6nem0M2+5fui0tKUOU0XP+/Devffk/P9nvXmC+kqQVKNYjWIREOS/lTiCXQiewOZ7QUNlNfAainn/MfBYaUBwn6ChchOK2/5n8EERbBPUV8YYFXYFCHShnVEsRzk42IAcuZ3Sx4KXG2U8UvIA0/IqUEqdMVfTKs1r0ffYHv8KEEMHLn2UnrKpDS5iceAa1nW/QcLuQ2UiolAIBGTeg2sJGY1BGDFmndkVgtvzb2BZ4RJ2JPZgK3sYUh/LtUDLZ3ffd7zQ+SpeLcBkvZSkM0BIC9LnJHFLN11WhCItRIvVjle4CWp+HBy6rCgukUdQC6ALjYjVQ1qZxK0IaZXmjlAtGhKbLAQUCifj9TxPNXeFbuZQ6hhX+C6h244ikbwf28J1gavYm9xPjfciyowSfur/hfr+gywM1BC1YgghMs78wAexLSgF42VUkkV0oRHS8plihPFLD/M8c7CVhals0sok6fTze7qZ+v4DHE41kq8FCEg/prJIOyZe4aFIL8haHVkJAPSrAZJqAAWYysYl3bhEHobQaTVP0GsnAEVjugUbmz/NDsqMEqbnVXDcbMMgezfp2Q5F5unK5FATkpgdI2rH6LKinOOawQzXVDQ0LvBUEbcTHEgdBaBQC3HC6qTCCIOycicgkUghAUFTuoUvE7uJ23H2JuvxySM0my3oQiNqx7CUxdFUEwdSR8mXATrsCCfMDnzSi1/6sLBoTrcCAikEmpDjOFlfOaI0HBb4L6dQK2BTbCtkGkoMZ2qoJZ3hbzKtN9bsSf3Bs7meOZzvqeKt6Eej2nAMAUYYE5xZGSIzOgrjFOGQV1kMKRtdaLiFC4nEI93D+38vYly4rEV4qjgUaAXUBq+lNriIur59bOzZzPOT19BhdfN+bAvf9P2Umfm5RXACBBRzPXN4JryKBb4aNKFx3GxDR6fGN4+pxmSWFNzCS91v82znBnrteE4kTjsHhjyvMMKsL1/LIv8VaEKjx+5lb3I/3XaUb/t+BAZb7/HSh1hZfO+Iws0uGstCa06nJBBY2MSdBJP0Yn7o/5mVbU/SZB5ntvscPox9zuHUMYr1InYmdvNm9EPara4R11I226d0wdjI29T4LubG4LW8EnmXTitCSAtyR6iWZUVLCBuT+LpvH891vsy+ZAMDKsXVvsuo8V3EMx0vkXASWVORUw0sDMxnVelyFvrnc2vz/SwvuotVpctPnvvnU+2u4oamu5nlOov15WvpVwO82/MJvw4czErg9IkSkilGGIBZ7hlUGGFmuqadolakh6gwwpzrmolXevBJL5P04vGvwAkRgBGTS2TJq0CpoasclFKjJt4/J6AcjqSbsHH4Il7HkVQje5P7MZU5Su1YqplDqWPsTOyhMf0HEbuHVrMdRPZWPH0R4jDLdTYXembzWXwXJXohAsGF7ipWlNzLjLypbOn9kvXdG0mpNO1WFwVaPhd7q9nU8xkDKvVvCQySCGkhHitdzp2hm+mxe1nX/SZfxOvQhY5Hunmw8E5uzV9Ms9nC2vZ1fNy7jVwGUY6TUGAInSrX2ZQbZZQbZbxY/hQPtz3NhshGtk5/gyt9lwLgl17CxqScwCHnSSjotLq4r2UVz3e9TrcdRSCozCsnXwswLW8KAD8PHGRpy6NsiLyTm9lMCnqBQG7qDpowmOs5j+v9V3I43cj2eB0riu/hj3Qr2xJ1tJptufsFKUFD5WYUN+VMGU5eu8N/TwqUk6n4nMFBsEMCTwD7J0RAaCPABy0NricADr8BqyWKH5EsRfApkJwQkX8m/Qi2I1mKYs9fmC03CfpYceEAAAAASUVORK5CYII=\" data-n=\"dongqiudi-favicon\"/></svg>",
};

export class DongqiudiHotRank extends HotRankScript {
  fetch(ctx) { return new DongqiudiSite(ctx).rank(); }
}

const script = new DongqiudiHotRank();

export const route = {
  "name": "懂球帝 · 头条",
  "path": "/dongqiudi/app/tabs/web/1.json",
  "url": "www.dongqiudi.com",
  "maintainers": ["findrss"],
  "example": "/dongqiudi/app/tabs/web/1.json",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
