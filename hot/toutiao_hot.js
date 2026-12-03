/** HOT */
import { ToutiaoSite, hot_category as category } from "@findrss/sites/toutiao";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 470;

// Favicon: https://sf3-cdn-tos.douyinstatic.com/obj/eden-cn/uhbfnupkbps/toutiao_favicon.ico
export const platform = {
  name: "今日头条",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"toutiao-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAACzVBMVEX/////////////////////////////vr//u73//////f3/+/v/+Pj/9PX/8PH/6+z/5uf/4OH/2tv/09T/y8z/xMX/+vv/9/f/9PT/8PD/6+v/5eb/3+D/2dr/0dP/ysv/wsP/ubv/sLL/p6n/nqD/lZf/jI7/g4b/en3/cXX/am3/Ymb/W1//VVn/T1P/Sk7/RUn/QUb/PkL/O0D/Oj//eHv/cHT/aGz/YWX/Wl7/VFj/TlL/SU3/REn/QUX/PUL/OD3/Nzz/NTr/NDr/NDn/Mjf/Mzj/NTv/Njv/TFH/SEz/PkP/OT7/dHj/io3/Rkv/x8j/2Nn/oqT/naD/p6r/sbP/urz/zc7/Vlr/gIP/oKL/jZD/f4L/X2P/Qkf/1NX/mJv//Pz/+fn/7u7/9vb/XmL/uLr/wML/RUr/1tf/XGD/TVH/29z/8/T/q63/c3f/ZWn/mpz/7e3/tbf/Q0j/ZGj/i47/m53/rrD/kJP/R0v/8fH/WF3/am7/ysz/+vr/8vL/w8X/lZj/P0P/bHD/4OD/7O3/U1f/XWH/eXz/t7n/8fL/r7H/6en/5OT/S1D/dXn/xcf/3t//6ur/ycr/hYj/wMH/zM7/3d3/rK7/Y2f/9fX/pqj/1db/qav/dHf/aWz/iIv/UVX/bXD/mZv/PEH/REj/hIf/u7z/R0z/bXH/h4r/c3b/l5r/trj/nJ//dXj/kpX/pKb/ra//tLb/6er//v7/+fr/8/P/3d7/19j/z9H/zM3/fYD/pKf/k5b/vL7/dnr/e37/bnL/9vf/goX/gYT/cnX/P0T/j5L/WFz/0dL/b3P/6Oj/8vP/7+//a2//+/z/iYz/qKv/TFD/nJ7/0NL/TlP/zs//jpH/7e7/Ulf/urv/Ulb/V1v/SU7/QEX/ZGf/Oj7/Mzn/SE3/TVL/WV3/YGT/Z2v/d3r/Oz//nZ//5eX/6uv/wsTh4et7AAAACXRSTlMALJvl/ELU/PxMoOTPAAACnklEQVQ4y2NgYGBkYmbhxAJYmJkYGYCAlY0TJ2BjBerHIw9UwcjAxIkXMDEw41fAzIDFfVzcPLx8/AKCQsIiouwMXGLiEpJS0jKycvIKikrKKqpq6hqaWto6unr6BoZGxiYMpmbmFpZW1ja2dvYmDo5Ozi4urm4uLi5OQODu4ejoyOAC5nkAgYsLSMDRw9PLycXJw8HE29AHpAAs5gRUZOLrpw9U4eEfEBgUHBIaphAuEuEEUeAQGRUdExsXLx7rDOQkcHImcifxJidxpqTCFKQBnZ6ekSmR5eTokZ3DmZuXb1FQWMRZXOIBtaK0rLyiskqougaow6e2rr6hsUlBPLmp2QXmhtiWWF1/m9a2dqACD58OBXBoCDV1ZjlArejiFO/uae/t6/dw9JgwUYCbe1Jx3WQxTs4p3lATpk6bPmPmrNnxhk4eTnNmz503f8FCs0WL/ZSXLIUocHFxXLosbjnnCtuVnrarVq9ZbBbKGb82at669RAFJhs2lm/avEWGkz+wdWvh+hSexG1AJyQmpcxOh1jhHc7JtT2Fk3PHzl2790zdG7pv/f4DnAEHD/lmZUMcadJierigPOnI0YJjx0/4ONqfDD28mjPv1OlJZ9yg3nR2c8s/m5jgePzc+QsuLocuCuhe4qzwucw59wo0oDx8lvMlXl3qYdzDec3LU4izzPUSZ57T9RtbF0IVLL3Jf2ujsYej0+11d7Q7osrinO763nN0vL/IH2KFx4OCh/ceeYCN8gEmCWCsO7m5AKMflC5cwFYAmU5OIJ7bYxdwUrB/sOzJ0/Znz1+cecng88r+ga2NtZWlhblZ5zG//a/n9KSlT7kWOOnN2/O54vWJDBzv5OVkZaSlJCXExbiwZC/CyZ5gxiGY9QhmXkLZHwBu3vXfoKbCsgAAAABJRU5ErkJggg==\" data-n=\"toutiao-hot-favicon\"/></svg>",
};

export class ToutiaoHotRank extends HotRankScript {
  fetch(ctx) { return new ToutiaoSite(ctx).rank(); }
}

const script = new ToutiaoHotRank();

export const route = {
  "name": "今日头条",
  "path": "/toutiao/hot-event/hot-board",
  "url": "www.toutiao.com",
  "maintainers": ["findrss"],
  "example": "/toutiao/hot-event/hot-board",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
