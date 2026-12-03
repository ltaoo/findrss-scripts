import { cp, mkdir, rm } from "node:fs/promises";

export async function sync_report_assets(
  source = new URL("../reports/", import.meta.url),
  destination = new URL("../dist/report-assets/", import.meta.url),
) {
  // 保留 Wrangler 监听的根目录，只更新公开报告资源。
  await mkdir(destination, { recursive: true });
  for (const name of ["icons", "responses", "details", "index.html"]) {
    const target = new URL(name, destination);
    await rm(target, { recursive: true, force: true });
    try {
      await cp(new URL(name, source), target, { recursive: true });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}
