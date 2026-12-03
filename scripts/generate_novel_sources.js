import { mkdir, readFile, writeFile } from "node:fs/promises";

const sources = JSON.parse(await readFile(new URL("./novel_sources.json", import.meta.url), "utf8"));
const template = await readFile(new URL("./templates/novel_chapters.js.txt", import.meta.url), "utf8");
await mkdir(new URL("../sites/", import.meta.url), { recursive: true });
for (const source of sources) {
  const key = /^\d/.test(source.key) ? "site_" + source.key : source.key;
  const site_class = key.split("_").map(part => part[0].toUpperCase() + part.slice(1)).join("") + "Site";
  const site = 'import { NovelSite } from "@findrss/sites/_novel";\n\nexport const rss_source = ' + JSON.stringify(source, null, 2) + ';\n\nexport class ' + site_class + ' extends NovelSite {\n  constructor(ctx) { super(ctx, rss_source); }\n}\n';
  await writeFile(new URL("../sites/" + key + ".js", import.meta.url), site);
  await writeFile(new URL("../rss/" + source.key + ".js", import.meta.url), template.replaceAll("__SITE_CLASS__", site_class).replaceAll("__SITE_KEY__", key));
}
console.log("已生成 " + sources.length + " 个小说 Site 及章节订阅入口");
