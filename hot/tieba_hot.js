/** HOT */
import { TiebaSite, hot_category as category } from "@findrss/sites/tieba";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 460;

// Favicon: https://tieba.baidu.com/favicon.ico
export const platform = {
  name: "百度贴吧",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"tieba-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAG2UlEQVRYw8WXyW8byRXGf1XV3Vy1kBK1ekStcbxMbM8kA2eC5BIg1wD5QwPk7ngmh2ASJ97GsmxobC22JEvUQmohm91dSw6thZIoOaekALIJsKrfV+/73iZufbXqrAOjHdbxP1lSgPIEUoBnHfQWJWOjit4eiQPcBSBCnD1Pfjt3fp84/er+/+l54ODQsvHJcHBk8Yx2jI0q/vTHIndvB1gH1lw8CQKBkCn6EwPWgXMOAQghLoFzFxBIld56fiHmz385ov7GHHugR3L3dsBX9zNXui1OHIcHlt26xTko9Ut6eyTZbGr16MgSth3GQBAI+vskUl5Nw6PHEuvAA3BwLf9R5Pi0pXm9EPPDkwhjHF/fz/DlnYDJqk+SON4uJqyta5otS2VQ8eB+hsqA6vo+61KbcAKgm9s71uGRZWk54fnLiB/+2SbRDqMdSkEmI2hH8OxFxNvFmFbLUZ3wKJcUuawklxOoC56wxp3qw/ucYgGaTcfSsmZpJb1hEjt+ep9QLEp6+xRh6Hj2MmL+dYwxjlZoqU549PZIxscUhcLVXFwJwLkzxWvjaBxYGvsGrR1aQ2PfUts21GqaZtOxtq5Z39AA9PdJ6nVLs2kxRnHdklcZj5PUEICS4HvgKZEqXqauVx60245my2KOKXSAkALPE3i+uFaIpx7ojGGtHds7lrV1TZw4+vskR01Lf5+iOuHTajkS7Ziq+lS/8CmXFDgo9SuGhyxBIPhi3KMyqMhlBVHs8CJHJjgL08sUHMe5tVCvW+ZfRzz6PqRWM4yOKiYnfKpVj2Ixg+dBHDvu3skwN+MzVFFsbmpWPmgKeUG5rJib8ZmsemQygr26pdl0DFXUach21YAQabht1gyL7xNe/hjxYU0zVFEkCfxszmd01gcH1sLcbMD4mKJYkGQzggf3LFNVn/KApKcoOTxKNbJbNxTykptzPhM3vFSQHRnVOzGOgLBtWd/QbHzSRLEjSRw7u4atmqbVssxM+XzzS4XnC3qLglwuTTbDw4qH32TR2pHJCFY/av76XYv5hZjDI8vIkEejkSFJMszOBMgOLs48ABgDrdAShg5r05u2QkcYOpyFfF5QLEjixLGza2m2UpUW8pLBQUkhnyp+bUPzfknz9HlEHDsaDUu5JBke8rgxZi974ES9SkE+J8nnUvU60tzv+4JcXuJ5gsMjy8qq5snTNmvrGgFMVn2+fZhldtonyAiS2NFuW+I4TThaO+oNS71uiJNzNessE+Igm5GMDCumJn02twzZrCATCOZmfPqOo2FpKeHFq5gn/z4GIGBzy+D7YIxj4gsfhCCTFWSzgjgGKQVBkH4uhuWZB1zq4plpHynTw419S1+vZHzUo9wvWV83PP5byLMXEds7hmYrrYTaJESx4+DQ8YffSzKBYLjiMVxR1HYs2axgfMxjfMwjlxXnyvSpB05KZ09RMjnp4fkQtR3FYspFbdvw8lXMy1cx75YSrD0DrvcMYWjxPMHIsKIyqJie8pAqR23bMFBS3P65z/ioR/YYwLW1oJCTTNzwMCbduLyS8Pd/tHn6POLTpj41fhJB1kIYOlZWEx5/H/LlnYB7v8jw7cMsUQS+D+WSotQv8X2Bw12moHMpBcVCGstra5r5NzEvfoxYfBcThu7UcCd9xkC9YVl4G6MUVCc8pqoe01OKwL+QgD7nAY5Dcn1D8+i7kH89a7O8ok/D82JKFeKYisSxv29ZfJegvJD6vuW3v85SrfqIK+x0BRDHadi8X9a8eBWx8DamfdztiCveJETaaESxo7ZtSJIIKWBkSJHPS/r7JEFw+XDXWtVsOZZXEn56F1PbNrTC6413ghACksSxV7d8+Kh5u5iwvKpptbo3PF0BJEnqgb09S6tl0Yk7FzpnTef5T6co223L/oFle9uwt2eIk+4ArtSAlBwnje7X7tZydzYx6R53CeB/BSAIBOWSYqiiKJUkO7uSKE4F6HmQCdJE5flpg6K1I4o4LWAA2WzaGVcqknKpO/9XAsjnBZNVj8OjgJUPCfv7lq2aJkkglxMMDihGR9KeTwhotiy1mmF719JoGISAgbJisupz62bA9JRPIX8NACHSoeHUA76gMqiYnfb51ddZigXJ5pYhSdLMmAJIJykh06Z1a9uws2NoNCxCQmVQcutmwNxs2rSco1eJC/0AZxNP5xodUfzuNzke3MvQbqd8egqCTEqB76WHjHG0I0ccpb2kEClNPT2SgfJlnUtxpixPinRWm1+IAc6NZkKk1atzJkw0hG1Ho3FZhJ3POHYcHFo+rp3Vmc7R7ODQpkBuPlh13YbTk0a10/jnoqDbnpNS77hiOJUCDo4s9Tfm/zKe/wc6jpwlyU5ywwAAAABJRU5ErkJggg==\" data-n=\"tieba-hot-favicon\"/></svg>",
};

export class TiebaHotRank extends HotRankScript {
  fetch(ctx) { return new TiebaSite(ctx).rank(); }
}

const script = new TiebaHotRank();

export const route = {
  "name": "百度贴吧 · 热议",
  "path": "/tieba/hottopic/browse/topicList",
  "url": "tieba.baidu.com",
  "maintainers": ["findrss"],
  "example": "/tieba/hottopic/browse/topicList",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
