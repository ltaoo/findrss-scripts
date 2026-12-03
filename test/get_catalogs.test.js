import assert from "node:assert/strict";
import test from "node:test";
import { run_get } from "./support/get_runtime.js";

const title = ["第一集", "第二集"];
const image = "https://images.example/poster.jpg";
const iqiyi_id = "3993682943621001";
const vqq_id = "mzc002001w361jz";
const youku_id = "bcaa87c7834c46f99e7b";
const cases = [
  {
    stem: "iqiyi", host: "mesh.if.iqiyi.com",
    url: "https://www.iqiyi.com/a_" + (BigInt(iqiyi_id) ^ 0x75706971676cn).toString(36) + ".html",
    payload: { status_code: "0", data: {
      base_data: { qipu_id: iqiyi_id, title: "测试剧", image_url: image, total_episode: 2, update_info: { album_finish: true } },
      template: { tabs: [{ blocks: [{ bk_id: "selector_bk", data: { videos: title.map((value, index) => ({
        qipu_id: String(1000000 + index), title: value, album_order: index + 1, content_type: "1",
      })) } }] }] },
    } },
  },
  {
    stem: "vqq", host: "pbaccess.video.qq.com", url: "https://v.qq.com/x/cover/" + vqq_id + ".html",
    payload: { ret: 0, data: { CardList: [
      { type: "pc_introduction", params: { title: "测试剧", new_pic_vt: image } },
      { type: "pc_web_episode_list", children_list: { episodes: { cards: title.map((value, index) => ({ params: {
        cid: vqq_id, vid: "video000" + index, title: String(index + 1), play_title: value,
        is_trailer: "0", duration: "60", image_url: image,
      } })) } } },
    ] } },
  },
  {
    stem: "youku", host: "acs.youku.com", url: "https://www.youku.com/v_nextstage/id_" + youku_id + ".html",
    payload: { ret: ["SUCCESS::调用成功"], data: { "2019030100": { success: true, data: {
      type: 10001, data: { extra: { showId: youku_id, showName: "测试剧", episodeTotal: 2, episodeLast: 2, completed: true, showImgV: image } },
      nodes: [{ type: 10013, more: false, nodes: title.map((value, index) => ({ data: {
        title: value, stage: index + 1, img: image, videoType: "正片", episodeInfo: { isZp: true },
        action: { type: "JUMP_TO_VIDEO", value: "Xvideo000" + index },
      } })) }],
    } } } },
  },
];

for (const fixture of cases) test(fixture.stem + " Get 独立解析完整剧集目录，无需安装 RSS 或目录模块", async () => {
  let requests = 0;
  const result = await run_get(fixture.stem, fixture.url, async target => {
    requests++;
    if (target === fixture.url) return new Response("<html><head><title>测试剧</title></head></html>");
    assert.equal(new URL(target).hostname, fixture.host);
    return Response.json(fixture.payload);
  });
  assert.equal(requests, 2);
  assert.equal(result.content.type, "collection");
  assert.equal(result.content.title, "测试剧");
  const detail = result.content_details.find(item => item.type === "collection");
  assert.equal(detail.data.entry_count, 2);
  assert.deepEqual(detail.data.entries.map(item => item.title), title);
  assert.deepEqual(detail.data.entries.map(item => item.order), [1, 2]);
});
