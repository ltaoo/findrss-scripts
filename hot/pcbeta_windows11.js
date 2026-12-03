/** HOT */
import { PcbetaWindows11Site, hot_category as category } from "@findrss/sites/pcbeta_windows11";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 350;

// Favicon: https://raw.githubusercontent.com/newsnext/newsnow/main/public/icons/pcbeta.png
export const platform = {
  name: "远景论坛",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"pcbeta-windows11-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAM1BMVEUZhdsnjd1vs+mp0fLG4fZTpOSayu+32fR+uus2lODx9/3///9hq+ZEnOLi8PvU6PiMwu1GJEy7AAAAm0lEQVQ4y+1RQRLDIAgUxGhQ0vz/tVViLNPGTO/tnnBZZAHn/rAA9EQeQR9hIYpptfnEWcHFOaEjzguMvM8DKDziOOpbrUdUXctTCsuWWc7+lXtox16NyiYxH3B3JC2/v08Qqx8T88eI1XU5470auBKErwWtBdwIrk2+BJMxVYAek1lUsYuqfFj5ZtVAOcSD2ibHEujndrNz/zyeppAJDuWXl3cAAAAASUVORK5CYII=\" data-n=\"pcbeta-windows11-favicon\"/></svg>",
};

export class PcbetaWindows11HotRank extends HotRankScript {
  fetch(ctx) { return new PcbetaWindows11Site(ctx).rank(); }
}

const script = new PcbetaWindows11HotRank();

export const route = {
  "name": "远景论坛 · Win11",
  "path": "/pcbeta/forum.php",
  "url": "bbs.pcbeta.com",
  "maintainers": ["findrss"],
  "example": "/pcbeta/forum.php",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
