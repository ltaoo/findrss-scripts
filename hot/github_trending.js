/** HOT */
import { GithubSite, hot_category as category } from "@findrss/sites/github";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 220;

// Favicon: https://github.githubassets.com/favicons/favicon.svg
export const platform = {
  name: "GitHub",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"github-trending-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAABlVBMVEX////z8/Sys7V6fYBSVVk2Oz8oLTJ7foGztbf09PTe3t94e34sMTUkKS4tMTZ5fH/f4OH29/eHiownLDGIi474+PhKTlJUWFzq6uvV1tc8QEXX2NlITFBvcnU0OT4zNzxucXRPU1eoqqz7+/uqrK45PUIvNDlMUFRaXmJbX2JMUFUyNjujpaf6+vq5uryQk5XS09Tb3N39/f3+/v7e3+Dw8PDi4uMtMjfq6+vU1dbk5OV+gYSwsrTAwsP19fU5PkLr7OxCRku0trh8f4InLDDv7+9TV1s1Oj46P0M3O0ApLjNBRkoqLzQwNTk/Q0c+QkclKi/t7e4/REhSVlqxs7RVWV2ChIdgZGeEh4q4ububnqCsrq+5u72OkZT8/P2bnZ+Ag4aGiYuztLY9QUaSlJfOz9D29vb39/jR0tOWmZuChYjg4eHExcby8vNYW19oa28rMDUxNjrp6eq7vb7o6OmTlZinqav5+flNUVXm5+e/wcI7QETn5+jX2Nhsb3OfoaPY2domKzCZm52KjZAzOD3k5ebl5uZsP6RVAAABsUlEQVQ4y21T+SMCQRR+dJAMJbkVIuQIkfsOocidO+S+cuXKffzdZt5s29rd98O+N9/37bezb94AiJGWrtHq9HqdNiPTAMrIMmYTMXJyTTLanGch/0Kfb5XypgKiiMKiFF+sIypRUiq+r8pTheBhZv5l5TYpZ6+oZF/h+8hjSBU4qmuIs7au3tVAbI1N0MxQN/4f7r+FVobWNgZ42jvo08vQzi5aGdGzW96XHoR7af9ysOqTC/oR7hyAdCwGh+SCtGEkRkCDuVHZ+xEkRkHLkm9MKbDit8dhgiW/yulBLWMmYYqlaTUBegcAjYJqghn8DZhlKTSn5M0BxszDAm52USngjViCZcxaj0KwgkQYVvnxrcn5dY5vgMGJRWizSUpvbfMRDA4ARAjZ2XURshfdP+Ds4dHxsDAXJ3R5GiD2s3Mcygs8brgU5ybmZWs3IVfX7WzsbrjDkSiI8qZTfw3c3oXj91xwn+QfBODRTyxP0i0Kd+Q5kQReqOL1LR7dEtY+zr+nXkm4EBIc4YMtXAmpqeMzRrHkbWNX7+vf1aPhPQk6HUL97Yycqhyv4SdZ/Z6n0D9hO0QAEw90tAAAAABJRU5ErkJggg==\" data-n=\"github-trending-favicon\"/></svg>",
};

export class GithubTrendingHotRank extends HotRankScript {
  fetch(ctx) { return new GithubSite(ctx).trending(); }
}

const script = new GithubTrendingHotRank();

export const route = {
  "name": "Github · Today",
  "path": "/github/trending",
  "url": "github.com",
  "maintainers": ["findrss"],
  "example": "/github/trending",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
