/** HOT */
import { V2exShareSite, hot_category as category } from "@findrss/sites/v2ex_share";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 480;

// Favicon: https://v2ex.com/static/icon-192.png
export const platform = {
  name: "V2EX",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"v2ex-share-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAAAAABWESUoAAABaElEQVQ4y72TwS4kURSGv3PvLaTbLISEhY14Ag8gkV6QkIlkMnZsJGzxEBLPwILEhhdhZ2EzTyCTMUTT6UQK/VvculWFjh21qXNPfXXuX3/91yQMECYryqrCZD0+v4K+HHAIFCnRp7Q8glZ7Sf22aHfLlo0O6gPwtHfmDEUbWtvDegfY89VfX/ZOwtZQSQSECUJWATptbmYqpAWBkJyvAHTcWPOF3kKDzNJ3mMHLYeO3vRFpY5NpQn4H5AeNxYLvxAntPA3oHJwb9EZ25uL6oZybiH97Fw56E7vTPSD0Mc97B+YEoCTyvtyie3SZgUY2pl5qIvP9P14YMvJ2ADXXZ1V3Uvc3pQ8eNLTaog4gn7maimxlIWUxIEPI+xrgfy45EYMbhEDgKsDNL8fBqjk5flsBM78Gqqzb/3jvPsalMPuR1Wyx6+oXRTmmN7alPAgDWUpBbFZ5SIrEu1LfcbKCAIsnvpCX9MUnr45bnxtqHEl1AAAAAElFTkSuQmCC\" data-n=\"v2ex-share-favicon\"/></svg>",
};

export class V2exShareHotRank extends HotRankScript {
  fetch(ctx) { return new V2exShareSite(ctx).rank(); }
}

const script = new V2exShareHotRank();

export const route = {
  "name": "V2EX · 最新分享",
  "path": "/v2ex/feed",
  "url": "v2ex.com",
  "maintainers": ["findrss"],
  "example": "/v2ex/feed",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
