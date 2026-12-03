/** HOT */
import { KaopuSite, hot_category as category } from "@findrss/sites/kaopu";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 300;

// Favicon: https://raw.githubusercontent.com/newsnext/newsnow/main/public/icons/kaopu.png
export const platform = {
  name: "靠谱新闻",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"kaopu-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAAAAABWESUoAAAB+0lEQVQ4y4WTTYiOURiGr3Pev4lGfhoLG7KzmORbKIRSRJMy2YgNTTKasJAdGVmwQs00jJSfwoaaUppoNlhZyEZNZIqsKDVjzPjec95zW3y+v+nFszr3Odfz9Dz3OceIf4f9zzkxEEJDmqhVWgtGyLQkyLRKGWKCfTG0JvKLU6puuvu4jydurfZ0ZmH62/6eYJHT/WbKQf3SvYa6KickaWbq9gqT0jX60UtBn7aQsePJ51lJNUDSITo4U1vm6oPBP/uyAMrJgA5ygU/e3uHi+eCD6mNiIgQIawgxx4r+s4WNy40SHH7dcx1bH3YBoGAH765/TGiY0Q6oiK5c6Hqa+ea2bSuvePh0Or7KxeWXlZFePsGDikvaqkqS1xEy+p5vg+3K1RpNILJAypJJuVagpZtQOZDk6czeuThQ1kNE78NXy/PsQy9W5U3Os3GMavrsJKEcsMxtHSZEQyOR+8ubTIuBoz5iYCJx5QCWm5vyjH1TiS8HTMFYVzWb3fOrPkq71RD5lWNU0/e9mNAA5B0REOMCsdt8A5+MnzLGFTWrg6TqOhJ2SgqSVz9xxKW61UFfH13rxmLZPfJOQYW+L8MaNpx7KQk5jTbb2CUnKaytqUWzCkYyXyY7XUcm9zOZX1qRAb0xiYx+pJWo5OsteKRGoAAYBJja2EEGBBH8BgVBKIVLc+U4AAAAAElFTkSuQmCC\" data-n=\"kaopu-favicon\"/></svg>",
};

export class KaopuHotRank extends HotRankScript {
  fetch(ctx) { return new KaopuSite(ctx).rank(); }
}

const script = new KaopuHotRank();

export const route = {
  "name": "靠谱新闻",
  "path": "/kaopu",
  "url": "kaopu.news",
  "maintainers": ["findrss"],
  "example": "/kaopu",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
