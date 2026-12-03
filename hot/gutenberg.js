/** HOT */
import { GutenbergSite, hot_category as category } from "@findrss/sites/gutenberg";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.0";

export { category };

export const order = 660;

// Favicon: https://www.google.com/s2/favicons?domain=www.gutenberg.org&sz=32
export const platform = { name: "Project Gutenberg", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"gutenberg-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAACKUlEQVR4nKVTXUhTYRh+dnbO2bHmT06dpmEhRbKtYoVeuBaFQkRIoEFhlBD0exEU4UUX0V0QQX+gBIWCkFdFQSuy6IcIFK0MWYWsKSc15Ghs052ztp3iew+Nja150Xvzfnzf+zzvz/N+pm9K+Df+w/joZAAjbc2oO38RkfGPmHvy0HgoLIL7ng9SVXVeAm7+9SAdAlcuEZgROa7dQSISxqdjBxEPh/ITrDlyAq7ufgglpShr3oPqA52wbd+F2pNnoc3IUAYf5ycAgELHZphEMeNhVUMTOIsF2sz35Qly2a8FBZxogbS6JnWX1DTo8ThUeQpvtq4jz6eDdE3Fh8P7sOn2AM2DzaGkoQlzTx/hy4UzWUn8XacyCRbeviQfvHEZynMfzWEp8JXArJ0tfQ8Q+zGLye6r4HgBzlt9MLE9SCwtYqS9BQU1tQi9HyISpoZtRwuG93pQ6tkJ5/W70Gans2Tl/x4SoZ+QGj1w3uyFyWwGJwhQXj2jzFXth+DvOk1ViRWVsG6oR2R8DK6efnCLE5/xzuuCHovButEBsyQRmFl8XiHPSBg4vVXRXgnr+nrwnGDIR5naOjLKE2xl5DV5Cu4BH0KjQxQz3OqFpdxutLBibR28o8GcUha7G2EuWAm5twfb7r+gjExGXY2mYv65B1RBUTENk23k2NH9YP8mqUZJXjaDrD3IZRW7W8FJEvznjtOnS7ekFjVkXI7ECNagykHoqgqx3J6S8w+trtQqbxDVXwAAAABJRU5ErkJggg==\" data-n=\"gutenberg-favicon\"/></svg>" };

export const tags = ["小说", "图书", "英语"];

export class GutenbergHotRank extends HotRankScript {
  fetch(ctx) { return new GutenbergSite(ctx).rank(); }
}

const script = new GutenbergHotRank();

export const route = {
  name: "Project Gutenberg · 热门图书", path: "/gutenberg/browse/scores/top/:period?", url: "www.gutenberg.org",
  maintainers: ["findrss"], example: "/gutenberg/browse/scores/top/day", parameters: { period: "day 昨日（默认）、week 近 7 天、month 近 30 天" },
  description: "官方 Top 100 EBooks，涵盖英语经典小说及其他公版图书；仅选指定周期图书列表，排除作者榜。保留下载数和顺序，无显式数字排名字段，rank 为 null。",
  handler: ctx => script.run(ctx),
};
