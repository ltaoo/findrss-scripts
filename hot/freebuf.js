/** HOT */
import { FreebufSite, hot_category as category } from "@findrss/sites/freebuf";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 200;

// Favicon: https://www.freebuf.com/favicon.ico
export const platform = {
  name: "FreeBuf",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"freebuf-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAA0lBMVEU+oGYAAAA+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGY+oGZMOhr5AAAARXRSTlMAAME+AgcKDA0IGSQqLBQ/XWpwJXeuyNPSLpPX95LW9ZHV9CiAvOTj4h1bhpqjohE1TllfXgUQGBwaJistUYmQr8nU5/Nmybs/AAAAqElEQVQ4y+3Rxw6CQACE4bWLvaCIWBas2LtSBEF4/1fy4GXHbEiIHv3PX+YyJHyXTBGS4EUYwC8eSGeyuTyGQCgUS2UMQaVaqzcwBE2x1ZakDhsCuav0QuwD9AfDaEBV7buF0XiiTGdzNgT6YrlabyAE293+cDxBCM6X603Hfv2mYJiWLNtsCIy76FDqsiEwxYen+hACy/Gemhawxf2C+tHAdv3gD7jgBZYaqN5GCBZyAAAAAElFTkSuQmCC\" data-n=\"freebuf-favicon\"/></svg>",
};

export class FreebufHotRank extends HotRankScript {
  fetch(ctx) { return new FreebufSite(ctx).rank(); }
}

const script = new FreebufHotRank();

export const route = {
  "name": "Freebuf · 网络安全",
  "path": "/freebuf/feed",
  "url": "www.freebuf.com",
  "maintainers": ["findrss"],
  "example": "/freebuf/feed",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
