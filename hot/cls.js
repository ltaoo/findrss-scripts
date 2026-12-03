/** HOT */
import { ClsSite, hot_category as category } from "@findrss/sites/cls";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.2";

export { category };

export const order = 110;

// Favicon: https://cdnjs.cls.cn/www/20200601/image/favicon.ico
export const platform = {
  name: "财联社",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"cls-depth-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAACzVBMVEXfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBiPfBSLfBCLfBCHfAyHfAiDeAh/fAyDfBSPfCCXgES3iHznkKkPkMEjlM0rkMUnkLUXjJ0DiHjnhFDDfByTkLUbqWWzueYjwi5jxlKDwjZrvgZDsb4DpVmrlNk7hEi7eAR7gCyfiGjTkL0joS2HtcIHym6f2u8P5zdP61tv50NX3w8r1sbrymKXtdYXnSF3jJj/gESzhGTToSV7ufYz1srv51Nn74eX86u398fL+9PX+9Pb98vT97vD86Ov74OT4y9H0p7HtcYHfCSbgDyvlOE/vgI73vsb97/H//////v7++vv+9vf++Pn++vr74+b1r7jrYHPgECzrZ3j//f398/X85ur62t7++fr++fn629/0prDsZ3njIz3eAiDqWGz74ub++/v98fP2usPzoq3xlqLzoKv3v8b63OD73eHynanmPlTxkJ3509j5z9XlNEzlMUnmPVPpV2r61tr//f73xMvqXG/iHTfgDCjnRlv2tr/+9fbzoKzqXXDiHTjeABzeAB3hGTP3vcX3wsn4xs34yM7pUWXiHjjgDSngCyjiHDb50NbsaXrgDCniGjXmQFbnQljnQ1nnRFrgDirgECvjKUHsa3z50db//Pz2vMTnRlzeAB7eAR/kLkf50tj86ez0p7LmOlHtc4T73+PynajlNU3hEy7hEy/iHzrkK0TlMkrkKULgCibiIDrqX3LsbX7tdoblNEvhFzLoSl/ymaX4x8762N30rbbpWGviITv61dr4xsz85unnQVfgCif73uL1sLntcYLrY3Xufo32tb7619zpVWjueYnznqr2usLiGzXlN07ueIjhFC/UhwlYAAAAIXRSTlMHLHW36SsGT5LK75RVNPv60aWP9t798vXd1KaeWO3EgjDuUVoUAAACT0lEQVQ4y2NgYGRiZlHECliYmVjZGBjZOTi5IAJKyiqqQKCioqwE5nNxcvPwMjAB5fmgClTV1IFATUNVGczn5xIQFGJghujXVFbS0tbR1dPXNzA0MjbRUgUbIiwiwMAC0a+kaqptZm5haWVlbWNrZ+/gqAISFRUWY4Da7uTs4urm7uHp5eXt4+vnHxAYBHUpRIGKWnBIaFh4RGRUdExsXHxCYlKyWQqyAq3UtPSMzKysrOyc3DwglV9QWKRbrKIEVaCkpG1Y4hFXCpQvK69IqASqqKquqa2rV4EqUNHQaXBvzMpqaq5uaW1r7+iMzsqq7OrucYJZoeFo0NsHFIzqdzefMHHSZMspQDOmTps+Y6aSJsSKlFmz50zNymqcO2/+goVai0KsFi9Zuqx9+YqVYAWaSqtWT18G1JO1Zm3gOnU1Jaf1+hs2btqctmKLFtgKJaWt27bvAMrv3LXbFORuJRX1PUCwF+wJsALtfW77gV47cPCQmio0ToBAQ0kRpsBh4uG+rKzcI0ePOWpAow0EFHEr0FRCqMBihZJiyrri48eLZ2qZYnWkplLKiZOnTp8+Ewz1BYY3z57bfP6C/8Xzly47aSpiDagrV6+t8bp+4+atlUB3YA3q29lA8+4gghpbZO28W3PvviKe6H7w8JGRugqeBPPwsZk2PMFAktyTp88akZKcIUqSAyXa089fvHyFSLTFsEQLS/Ya91+/mf4WPdmLi8EyjpKy4qp359AzjriEAFLWU1JGy3p8YpJSQvgyr5iktAwvA57sLysnr8AGAMRjKYKpuDR9AAAAAElFTkSuQmCC\" data-n=\"cls-depth-favicon\"/></svg>",
};

export class ClsDepthHotRank extends HotRankScript {
  fetch(ctx) { return new ClsSite(ctx).depth(); }
}

export class ClsHotRank extends HotRankScript {
  fetch(ctx) { return new ClsSite(ctx).rank(); }
}

export class ClsTelegraphHotRank extends HotRankScript {
  fetch(ctx) { return new ClsSite(ctx).telegraph(); }
}

const depth_script = new ClsDepthHotRank();

const hot_script = new ClsHotRank();

const telegraph_script = new ClsTelegraphHotRank();

export const routes = [
  {
    "name": "财联社 · 深度",
    "path": "/cls/v3/depth/home/assembled/1000",
    "url": "www.cls.cn",
    "maintainers": ["findrss"],
    "example": "/cls/v3/depth/home/assembled/1000",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => depth_script.run(ctx),
  },
  {
    "name": "财联社 · 热门",
    "path": "/cls/v2/article/hot/list",
    "url": "www.cls.cn",
    "maintainers": ["findrss"],
    "example": "/cls/v2/article/hot/list",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => hot_script.run(ctx),
  },
  {
    "name": "财联社 · 电报",
    "path": "/cls/v1/roll/get_roll_list",
    "url": "www.cls.cn",
    "maintainers": ["findrss"],
    "example": "/cls/v1/roll/get_roll_list",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => telegraph_script.run(ctx),
  }
];
