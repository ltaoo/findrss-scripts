/** HOT */
import { RedditSite, hot_category as category } from "@findrss/sites/reddit";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.0";

export { category };

export const order = 840;

// Favicon: https://www.google.com/s2/favicons?domain=www.reddit.com&sz=32
export const platform = { name: "Reddit", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"reddit-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAE9UlEQVR4nLVXbWhbVRh+7s1Hky3JsqXfXdvVWqpGgmIHgij+WDBoNnBQ/MBJ/eFK55/tl8X6DYoTcTKwZRYEqbjKhsqaQaCxPxR1ulZpR1rm0G5zW+fa2iwma5ImufKec+/Nvc1Hm7k98LYn533P+5zznve851zhsf1+rBfBcOBJAF4AHQDaADhlVQTALIBTAEZ9bv/X6/UprDWB4EzAjiw+AfA0ysMwgF6f23+hlJFYkjwc6EcW0ZsghzzmPPNRbgSCfNUXNSFeP5YBJOS2HYCRtSIQ0eS72//vmhEIhgPN8qrLJ18CMju7kT0yxkSqrwLSTOMkn8x3qQgE+cqJvHykgcXOd+DqeUXXndpphzkeUyJBS3ZoIyHqrHnYbwqDiQa89uMZnJ9f0vVnXjgMrBTnEJWGnCxlhT1VYcPFeSvMv23FcHwDfC2trD8pSarc+Htu9TCnNjFFmZz2pgdlwpyM4c5LLnzcJuFb1zk8Ef2Z9c8tRJjM/HEJrmN9gDVvaA/bbuQi8F5ZzJRYaWAw1oCH66140XKZdRsmQmg+0I548ATsxwdw396m4j54bYGSGvnnnGdvzoJ+y6mTqrXB0Pog8MsM2j0PIONqhmE6xPTC2Xm4z3YBFvCVy5NV/eRAnM8IkhdUXr9afY4zD+3gq/ohxP5L7VVY7hqA8IgfVnNFwUUtp5KQvgvAcvRtiFNTrE/nR5lUDrshedEveSEx6YCUPtgtaXEjmZAyE2NSuaAxNFYL5rtD5uLSTxH4FcD9FKaMZwcMH43idiKz3wvDVEjZktOUhC2sSfv3vL6I3A4wjlxBbhO1Zz+6qYad3UIID33GZC2UsiPfxKGBU1cJzbMzyK6kWDJpJ3Li9Vdh/7AHd018jsWBd4uSk859uAvNMyfZGC0x+STfxKGFIHnpCoGTciDb4sGZt0Kod9pgM4sQTWZUCAJO1wrY7gGyjR6kr/0J80jepZar+8kYs5s4OYXtV3k1JETjCVyJxODpdUO4Mq/ekiKAc6xpBMTfp3DvB88ivszvU5oxOaips0KqroKQnIOx+o6iESCdYkdjFB8k5JN8CxdUcsIsTWBc/Wnl57Xm+28QS2VVB47j44g3PYqsZzdi7/O6UAikIxuypTHabayeHOO1QF8HThUsRHSn/7PvkNqlbIcSystXF5CILuo8WRwuNNRWwrHRok5cWQRhS/8BGEaO5BUigd4DwXBAn/rLwOTRa9hUwWO10cqdknOLaEIpJLIrbJIKlO3c9vgWYLPe1uf2C6LmAalDa/9LuJ5MMyEnJOT4p4ncjpkq65goIB3ZKPYkNL7yUDcvw3owTpE1RezVqayAbfQYto4Msp+R6zEmFPraxmZG1PNcJ1YW5phQm/pIR5mu2BM5+SBfBa7kXvqjPsnkR4L+TbAExLydmN5zEGaTEakV5YoEKuw2dYuISEokVL1ie8/Qy5x8VegBDPjc/n26CciT4DVBC7odTfy995d3DwSLhZEVgqJrHB2C64s+NZqrEPG5/eqUjDqViKa8R6nsgBy6Pu1D1uPBUsdT2FBTB8nh4MTRKHt6bR7/kl/D+deunqPUd0Gw0FZoQVFWHpkUCG1ymQo+PLTYtvpLyagjnw68sebb0KgZVWyV+Sj6YWLUkUt4E7ceasIVgpGRhwO7gFtOPkzHu9Cq8yYAYPJ/ktHnOV1qVKXK+jz/D36OnOZXJhNmAAAAAElFTkSuQmCC\" data-n=\"reddit-favicon\"/></svg>" };

export const tags = ["社媒", "社区", "英语"];

export class RedditHotRank extends HotRankScript {
  fetch(ctx) { return new RedditSite(ctx).rank(); }
}

const script = new RedditHotRank();

export const route = { name: "Reddit · 社区热门", path: "/reddit/r/:subreddit?/:sort?", url: "www.reddit.com",
  maintainers: ["findrss"], example: "/reddit/r/popular/hot", parameters: { subreddit: "popular（默认）、news、worldnews 等版块", sort: "hot（默认）、top、rising", period: "查询参数，仅 top 使用：day（默认）、week、month、year、all" },
  description: "公开 Listing JSON，服务端 IP 可能被 Reddit 拒绝，未提供 OAuth 流程；只在允许访问的环境使用，403 会报错而不输出空榜单。", handler: ctx => script.run(ctx) };
