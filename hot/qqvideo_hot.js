/** HOT */
import { VqqSite, hot_category as category } from "@findrss/sites/vqq";
import { HotRankScript } from "@findrss/core";
export const version = "1.1.0";

export { category };

export const order = 390;

// Favicon: https://vfiles.gtimg.cn/wuji_dashboard/xy/starter/4ea79867.png
export const platform = {
  name: "腾讯视频",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"qqvideo-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAC+lBMVEX////7/f/m9f/l9f/2/P/i9P9kwv8lqf9Gtv+Gz//N6//4/P/5/v9hwP8AmP8Amf8Uov9Suv+t3v/w+f//+vX/37v/0p3S1KwertICnfQAmv8Hnf9BtP+n3P/z+v//+vT/umr/jAn/hgCvrwQ94RYy1EEhv4MOqsoCnPcGnf9Kt/+85P/8/v//2Kz/iwb/hwD/iACNwgBA6QBE6AA+4RIv0E0YtaUFoOsQoP9vxv/f8v///v7/tmL4jABzzwBA6ABD5wBC5gU11zYcupUGoekvrf+u3///9+7/oDPvkABj1wBB6ABB5wBD5gIZtqIDnvMNn/92yf/s9///7tr/lBrnlABZ3ABC6ABD5wFq7DVr7DZJ6AlA5wBC5wBC5QYv0EwQrcEAmv7W7///5cf/jg3emQBS3wBM6A3R+cH0/vHH+LOC71ZO6A8+4RQiwX8FoOzD5///3bb/iwfYnABO4gBV6Rnj+9n7/vnP+b6A71NK6Akw0UcMqNLF6P//2Kv/iQPTngBL4wBZ6h7o/OD5/vbA96pp7DM22DALp9Q9sv/r9///1aX/iAHQoABK4wBb6iHq/OPr/OR/71EnxmwGnP+14v//iQHq/OLn/N567kslxXG44//z/u+19ptj6ys11zcKptlEtf/u+P//3rf1/vFz7UBG5wRC5gIuz1EKptgqqv/L6///5cj/jg7fmABT3wBM6Azu/ei49p9z7UFI6Ac83xofvYoEnvE4sP/L6v//7tv/lRtl6y9F5wNB5AkszVcOqssBm/9Uu//d8v//+PD/oTbwkAAy1EAWs60CnfcSof+Czf//t2X4iwB0zgBB5QgYtqIEn+85sf/+////27H/jAiOwQA83xkszFkVsrEEnvAWo/96yv//+/f/vnT/jw7/iAKxrwc73h0dvJABm/sKnv9Vu////Pj/5Mb/16nU2LgerNsAm/gLnv9NuP+z4f/3/P/6/v9ow/8apP9ev//1+//o9v9xxv8urP9Ruv+U1P/7/v/9/v/6/f/ikpJ0AAAB9klEQVQ4y2NgoCNgZGJmwSfPysbOzsHJxY1LnoeXj5+fj19AUEgYi6yIqJi4hCQ/v5QUP5+0jKwcury8gqKSsoqqmroGUIkUv6aWtg6qAl09fQNDI2NjE1Mzc7ASC0srZHlrGyUDWzt7BwcHY0cnZxeQRfyubkiGuHvo63t6eTv4+ACV+Dr5+YOUBAQGwRUEh+jrh4aFR0RGRcfEOhjHxSckAu2R0kqCKUhOMdBPTfNJz8jMys4BKcnNywcZ4loAVVBYZKBfXOJTWsbAUF5RWQW0yKG6BqSCvRaioK7eQL+h0aepGcRpaW0Duba9A6iCr7MLrKC7x0C/t8+nfwJE/cRJIMdOBjljylSIgmkQBdMhCmbMBCmYBVIgPRsSTshWzJk7LxYoP38ByIqFi8AKFiMcuaR16TIfB+PlK1aCHLlqNcTMNWsN9Net99lQsXHT5i0g47du2w6S37ET6s1duyEBtWfe3hig9L79B0DxcfDQYVhAHTmqZHAMFtSOx0+cBGk/dRopXZxRMjh7DhxZ549fuAiSlro0+zJSdF65qm9wzcjY4fqNm7fA0X37DhNKerh77/6Dh4/iH3c8AUs/fVZ7mQEVPH/x8tXrN5Ak9/bd+w/YEu3HT6BEK/X5y+yvOJL1t+8/fvz8lfQbd8b4ExT0l2FAAAD+665yJFN1AAAAAABJRU5ErkJggg==\" data-n=\"qqvideo-hot-favicon\"/></svg>",
};

export class QqvideoHotRank extends HotRankScript {
  fetch(ctx) { return new VqqSite(ctx).qqvideo(); }
}

export class QqvideoChannelHotRank extends HotRankScript {
  fetch(ctx) { return new VqqSite(ctx).qqvideo_channel(); }
}

const script = new QqvideoHotRank();

const channel_script = new QqvideoChannelHotRank();

export const routes = [
  {
    "name": "腾讯视频 · 热搜榜",
    "path": "/qqvideo/trpc.vector_layout.page_view.PageService/getCard",
    "url": "v.qq.com",
    "maintainers": ["findrss"],
    "example": "/qqvideo/trpc.vector_layout.page_view.PageService/getCard",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => script.run(ctx),
  },
  {
    "name": "腾讯视频 · 频道热搜榜",
    "path": "/qqvideo/trpc.tencentvideohotlistdata.hotlistdata.DoSearchHotListHttp/getSearchHotListHttp",
    "url": "v.qq.com",
    "maintainers": ["findrss"],
    "example": "/qqvideo/trpc.tencentvideohotlistdata.hotlistdata.DoSearchHotListHttp/getSearchHotListHttp",
    "parameters": {
      channel_id: "查询参数：频道 ID，默认 2（电视剧）；0 热搜、1 电影、3 动漫、6 游戏、9 纪录片、10 综艺、24 科技、106 少儿",
      page_size: "查询参数：条数，1-50，默认 20"
    },
    "description": "读取腾讯视频全网影视排行榜各频道热搜榜，保留封面、排名与热度；?channel_id=10 切换到综艺榜。",
    handler: ctx => channel_script.run(ctx),
  }
];
