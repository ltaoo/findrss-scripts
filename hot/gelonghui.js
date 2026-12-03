/** HOT */
import { GelonghuiSite, hot_category as category } from "@findrss/sites/gelonghui";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 210;

// Favicon: https://cdn.gelonghui.com/static/web/www.ico.la.ico
export const platform = {
  name: "格隆汇",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"gelonghui-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAESElEQVRIx7VWTYscVRQ9975XXd0108EJQ1xIIuqYhSYgDNEgihs/VvETs3IpbkRFXAlB0IUDWenWjSKi4EJB1B9gNASC34oZGDB+5INJwIzTMz1dVe8eF6+qq7szY6JkXr9FQVfdc9+559x35fYFKwIguPaLSBx8v2ARINsAQKI0eK8oym1IHwDhFZ5m5PbEJ2jwJC4HEEAEgQABAbbKQKoXnICcfCtG9qSRYyFEUBgGBbIWREBuqYD4Fw2rOdIEXsdyJSKAgdaoSIA8YLrFZ+9x985J4q5MRRFwbIlvnwi9XBJtUq0pMhsFICDGhYeTw/P+6um+71bs3YXnPyxs5LQRQGkcbiVX+3ZgNw/POxLBYLzyDgYSh+fdgd1c7ZuSozF9fBACgDrJS5vJAEggvF5d/oLS4EVmMstLEGrGSIZRfMSJejAhjSEAgJGAfHN649WP/ppuq10mJBX0NuyVx2bmb2oHo1cJJWmwmvNhDcjma2EgrGIQwPkVfPKddqd9uAzBq/zdK597CABSLwBUyACYsD7BZJGNrI9TLeckzZKpLAmBRqhKrRKqCpx77/jayaXeeo5OS345i9T7MlTOJUGjJ8nGJELjmJbJUIZQOpIq2BhQR9qWAu+fKIuyhAiIbpa2W7BgIz6QCNCEIwmOGIuVIctgLz6Q3j3XurRu3jWiVs1ExMipVF7/tH98KXQ7EiEIkIytgiOYk54nKcIy8OOTq08dnLn5+nQrNb1zbG1QWhdaUQSQopH2ahlgVZEbSEMITJz8fE7uXzj/w299AEVgMAx3XgJAURIkDXU0klSyYqHiZ6JrMf4YjN1OcqbXfvyN5R9/7ydOnCJuVThtCK15rp49xmsAm2h8VFAFTmDGbsefWU2ffPPCg/sSI3r98NKh2f172sHoosAMkeOYKZoasPIkhkVnPDVszVachVBJ26lbXG4tfl4gFawXTxwM+/eg1mWdeFNk8ZVKJL7R9PWoxtmu3nlbsiPzYZQ58alvn75op/4cpLHfyphIquwIEOM+kAoEgKoAuGsu/eLIbAQbxg+BWaovvHvp1GLZzwMAM9TWiieonVwDNE6GYGU9AFRIGagiLT9538Qr3GhI3csfXLxll+7b0xm30hCOWgnHYptjlsqXi4PPvu6pwjtRhcjkTrwAcAI4LF3wjxw99/3pqF2rdBT7OEnCV1WtTgAV5OaffuvCkUcHB/dmfrMbLRh2TuvySgkg6/hfL9mho2e/eu2GHR1FKECtFQQQsvOZc+v5aHOAiJRlyNf63Sl2Wptf+CKyEZKcLQG8k9VefseNJtr69g9MtdTqQmct8VWFR9sP6ZxOXzddBBvkW440qhKLX5ScypKfzpZAyBLfTEFENFrTi8YqGSgC57Ye+UY+DIbEu0omTaJA7KZjGhyN8F8GMm4egT6a99+mq/+3qoFKfB6Gur2mAACJPNC3EzihbMN4TTLx8g/BoXPbrPjGawAAAABJRU5ErkJggg==\" data-n=\"gelonghui-favicon\"/></svg>",
};

export class GelonghuiHotRank extends HotRankScript {
  fetch(ctx) { return new GelonghuiSite(ctx).rank(); }
}

const script = new GelonghuiHotRank();

export const route = {
  "name": "格隆汇 · 事件",
  "path": "/gelonghui/news",
  "url": "www.gelonghui.com",
  "maintainers": ["findrss"],
  "example": "/gelonghui/news",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
