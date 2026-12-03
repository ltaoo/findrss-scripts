/** HOT */
import { JuejinSite, hot_category as category } from "@findrss/sites/juejin";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 290;

// Favicon: https://lf-web-assets.juejin.cn/obj/juejin-web/xitu_juejin_web/static/favicons/favicon-32x32.png
export const platform = {
  name: "稀土掘金",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"juejin-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAABxVBMVEUAAAAegP8fgP8egf8eev8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP8egP/VuHrJAAAAlnRSTlMAAAAAAAZdWwUQhvTzhA8lq/ypJHH5C3PsBAJO2dghl2AqYZg7yBGIe/itJq96CGrozkMBRdDnaQwDaAfPN7ZwCfaUlnK3OGPeGP4Z8rww4+JeMr3xWt/aUjzHU9tYw+55IKSiHw3vwjYdn/qhCh6eHHfEOsbtdVDg4ddPL7qDhbkuF/cjrJMWbOnR0mtGKLD9JxKK9Ym9ME1eAAAB00lEQVQ4y61TaVdSURR9W5OeQCEhTwFREEFxIBU1kFQwQ1LMLOchK3PK1ObRmcoxTbL7ez33AS4swLVang933bvvfufus985gnDJAYqM9zmKqyIyfJ6rVKmvXU+XBNDkaRnT3tClYQD5ekahz09LkAoKGSsskFIQAIMRAoymIrNJ3hjOk4DiEgvJB6xWuoFYaitOZgBldqZWOmIY4ChXMXtZEgPGCifJr9RwDKiqpmKcNcbkFK6btaS/rt4NuBsaadt0y4VEeo+XXo3DzT6fTL1NVAEGDxfU0trmRyJxoP1OIPEY/B13gxA6Q8xZco//JC6NdXWxmFyg2+ZkoU6hPExoz325OEsvd/JBn1zww0fE7VcK4sAggUPDXAhG7IyN8vrgHRsnODQhCshqeUzbySceZANPn0095+mnK2YInJ2L1T3/YoGxhZfz/EZa5OvSFCH65VdxryC9niT+m+CVuJNv39Hx/QfpzCl4P5oJ+iR3E0TFZzp8+XrOSayskubwWi511bqa6trY/Pt3brVHyKG8b7rv5Ffkx/Y/PQHXzi5l3tunpfbAlaKn4P65x+RobHCn7Dng8OgXPVN9nL6to79PVH+iGWaHBkeRk3m0Lhi9/4lTRkx3UlxqfyoAAAAASUVORK5CYII=\" data-n=\"juejin-hot-favicon\"/></svg>",
};

export class JuejinHotRank extends HotRankScript {
  fetch(ctx) { return new JuejinSite(ctx).rank(); }
}

const script = new JuejinHotRank();

export const route = {
  "name": "稀土掘金",
  "path": "/juejin/content_api/v1/content/article_rank",
  "url": "juejin.cn",
  "maintainers": ["findrss"],
  "example": "/juejin/content_api/v1/content/article_rank",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
