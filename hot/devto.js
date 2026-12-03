/** HOT */
import { DevtoSite, hot_category as category } from "@findrss/sites/devto";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.0";

export { category };

export const order = 630;

// Favicon: https://www.google.com/s2/favicons?domain=dev.to&sz=32
export const platform = { name: "DEV Community", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"devto-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAEPElEQVR4nMVX2yv8WxT/zJ4xJuZJSj8d4jgPimKIXOJh8KJolAcPU554UOI/4NWDP8GDvEiSNx0pd1FDwzlScikPGoPJNYwx+7QW+2vP19dxbnOs2u3Za629P2uv23cPAPwAsApAAoi/zckcCiMI4GcA+FUIIYUQL/8DOA/CIkwA2zYAD0IIF1kSj5NxySchxBtcXJABUQAp+B6S4itwm41s/OfyL/RtZADFImlEgH9mpCCd/xpQJyklj8/IYWbY7faEtTkx3xIoAVAB0OxwOHgPDcVXXqBhPs9G+5TVVpbqNzLLFbh5NsvJ6M8qzKEUSSErKwvt7e14eXlBLBZj/v7+PpaWloyD3W432trakJ6ezjq0j37PzMzg8vISfr+f+VNTUzg7OzPAS0pK0NDQgIuLC4yPjyMajb5fzG63c4OoqamRRPF4XOo0PT0tnU4n64yMjCTIlH5vb690u93Guru7m/VdLhfPExMTzN/Z2UlsStDcRZbTTR8eHrC5uYlgMMjr1tZWDA4Osp7H42HewcEBVldXsba2hr29PYRCIdzd3WFubo7Pqqur4/np6QkpKSkoLS3l/ZOTkzwT74MHKisr+QZXV1cyMzOTWqYcGhpiXjAYZJ35+Xle9/T0UO6wjppJPjAwwPKjoyPj9h6Px/CW1+uVOqawzAxKDoeDb7qysvLRYinx/PzMs0ouVT0LCwvMz8/P57gT1dfX80xeIs/qCS0+M4AOJCWXy5VQDWQI/a6oqEBTUxMP0qPwEW1tbeH09JR/19bW8uz1enkOBAK4vr7mM5ThwgpcP1Dn6dTV1YXZ2VmMjY0ZcjqY8oCAaF1dXc2y8vJywztEekkKKwOodPTeoGpceYLWdMuTkxNsb29/MJSASK+oqAiNjY3Izs5m2fLyckLPsDRAAVIOqLUOTrEnGh4eRl5eHnw+H4eLjKb+QbS4uMj7cnJy0NfXx/uOj48NY/X2LMwGKLCbm5tX5fh7O9W9cXt7a5QsAZNb1d7d3V32DjWt5uZm1ttY3+CSJEP1cDqsPEA3ojqORCLo6+9jfjgcTkjOwsJCFBcXIyMjgw04PDzkLHc6ndzl1tfXkZubi8fHR6SlpWFxafHDh8oIs6rhqqqqhC6o/25paWGdQCAgrYg6IfUDVfsdHR0J+wsKCtRzjGfSVU8Bg1lWVibv7+9lJBKR5+fnPKgB+Xw+o3X6/X5DHg6HZSgUkrHnmOzs7ExoMDRGR0dlNBqV/f39hkwDfjUEb19Dciu5j9xlZKgQHAYVFtV4KLapqanvtSwElx/FWK1VnOlDRTKz641PNbQXkflzqojqW/UFPRmtElh/A+g5pSrEYo+NQvQhMfSktEqcz+R/lxxmxlcH/ltAM4lkP0r/igG27zYg9o34kg2gsjG/dpNJb3hx9cfk9cUBWNdJcojACft3KqufAGx8w9/z3wD88gcuMl4IN9ggRQAAAABJRU5ErkJggg==\" data-n=\"devto-favicon\"/></svg>" };

export const tags = ["社区", "编程", "英语"];

export class DevtoHotRank extends HotRankScript {
  fetch(ctx) { return new DevtoSite(ctx).rank(); }
}

const script = new DevtoHotRank();

export const route = {
  name: "DEV Community · 热门文章", path: "/devto/api/articles/:period?", url: "dev.to",
  maintainers: ["findrss"], example: "/devto/api/articles/week", parameters: { period: "day、week（默认）、month、year" },
  description: "官方 Forem API，读取按受欢迎程度排序的前 30 篇文章；热度为 public_reactions_count，排名为 null。",
  handler: ctx => script.run(ctx),
};
