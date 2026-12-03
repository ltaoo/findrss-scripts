import { VqqSite } from "@findrss/sites/vqq";
import { GetScript } from "@findrss/core";

export const kind = "get";

export const version = "1.0.0";

export const platform = {"name": "腾讯视频", "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"qqvideo-hot-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAC+lBMVEX////7/f/m9f/l9f/2/P/i9P9kwv8lqf9Gtv+Gz//N6//4/P/5/v9hwP8AmP8Amf8Uov9Suv+t3v/w+f//+vX/37v/0p3S1KwertICnfQAmv8Hnf9BtP+n3P/z+v//+vT/umr/jAn/hgCvrwQ94RYy1EEhv4MOqsoCnPcGnf9Kt/+85P/8/v//2Kz/iwb/hwD/iACNwgBA6QBE6AA+4RIv0E0YtaUFoOsQoP9vxv/f8v///v7/tmL4jABzzwBA6ABD5wBC5gU11zYcupUGoekvrf+u3///9+7/oDPvkABj1wBB6ABB5wBD5gIZtqIDnvMNn/92yf/s9///7tr/lBrnlABZ3ABC6ABD5wFq7DVr7DZJ6AlA5wBC5wBC5QYv0EwQrcEAmv7W7///5cf/jg3emQBS3wBM6A3R+cH0/vHH+LOC71ZO6A8+4RQiwX8FoOzD5///3bb/iwfYnABO4gBV6Rnj+9n7/vnP+b6A71NK6Akw0UcMqNLF6P//2Kv/iQPTngBL4wBZ6h7o/OD5/vbA96pp7DM22DALp9Q9sv/r9///1aX/iAHQoABK4wBb6iHq/OPr/OR/71EnxmwGnP+14v//iQHq/OLn/N567kslxXG44//z/u+19ptj6ys11zcKptlEtf/u+P//3rf1/vFz7UBG5wRC5gIuz1EKptgqqv/L6///5cj/jg7fmABT3wBM6Azu/ei49p9z7UFI6Ac83xofvYoEnvE4sP/L6v//7tv/lRtl6y9F5wNB5AkszVcOqssBm/9Uu//d8v//+PD/oTbwkAAy1EAWs60CnfcSof+Czf//t2X4iwB0zgBB5QgYtqIEn+85sf/+////27H/jAiOwQA83xkszFkVsrEEnvAWo/96yv//+/f/vnT/jw7/iAKxrwc73h0dvJABm/sKnv9Vu////Pj/5Mb/16nU2LgerNsAm/gLnv9NuP+z4f/3/P/6/v9ow/8apP9ev//1+//o9v9xxv8urP9Ruv+U1P/7/v/9/v/6/f/ikpJ0AAAB9klEQVQ4y2NgoCNgZGJmwSfPysbOzsHJxY1LnoeXj5+fj19AUEgYi6yIqJi4hCQ/v5QUP5+0jKwcury8gqKSsoqqmroGUIkUv6aWtg6qAl09fQNDI2NjE1Mzc7ASC0srZHlrGyUDWzt7BwcHY0cnZxeQRfyubkiGuHvo63t6eTv4+ACV+Dr5+YOUBAQGwRUEh+jrh4aFR0RGRcfEOhjHxSckAu2R0kqCKUhOMdBPTfNJz8jMys4BKcnNywcZ4loAVVBYZKBfXOJTWsbAUF5RWQW0yKG6BqSCvRaioK7eQL+h0aepGcRpaW0Duba9A6iCr7MLrKC7x0C/t8+nfwJE/cRJIMdOBjljylSIgmkQBdMhCmbMBCmYBVIgPRsSTshWzJk7LxYoP38ByIqFi8AKFiMcuaR16TIfB+PlK1aCHLlqNcTMNWsN9Net99lQsXHT5i0g47du2w6S37ET6s1duyEBtWfe3hig9L79B0DxcfDQYVhAHTmqZHAMFtSOx0+cBGk/dRopXZxRMjh7DhxZ549fuAiSlro0+zJSdF65qm9wzcjY4fqNm7fA0X37DhNKerh77/6Dh4/iH3c8AUs/fVZ7mQEVPH/x8tXrN5Ak9/bd+w/YEu3HT6BEK/X5y+yvOJL1t+8/fvz8lfQbd8b4ExT0l2FAAAD+665yJFN1AAAAAABJRU5ErkJggg==\" data-n=\"qqvideo-hot-favicon\"/></svg>"};

export const permissions = {"cookies": [{"id": "account_0", "origin": "https://h5vv6.video.qq.com", "path_prefix": "/", "names": ["vqq_openid", "vqq_appid", "vqq_access_token", "vqq_vuserid", "vqq_vusession", "vqq_session"], "purpose": "读取用户授权的内容详情与播放信息，不将 Cookie 返回到提取结果"}]};

export const config_schema = {"type": "object", "additionalProperties": false, "properties": {"cookie": {"type": "string", "writeOnly": true, "title": "平台 Cookie", "description": "可选；仅用于官方页面和元数据接口，不返回或发送到媒体 CDN"}}};

class Extractor extends GetScript {
  fetch(ctx) { return new VqqSite(ctx).get(); }
}

const script = new Extractor();

export const route = {
  path: "/vqq/get", name: "腾讯视频内容提取", url: "v.qq.com", maintainers: ["findrss"],
  example: "/vqq/get?url=https%3A%2F%2Fv.qq.com%2Fx%2Fcover%2Fmzc002001w361jz.html",
  parameters: { url: "必填：来源页面的完整 HTTP(S) 链接" }, cache: false,
  description: "参考 wx_channels_download/pkg/scraper/vqq，访问来源页面或官方接口，返回统一内容、详情与资源；登录、验证、版权和权限限制会明确报错，媒体地址会过期。",
  handler: ctx => script.run(ctx),
};
