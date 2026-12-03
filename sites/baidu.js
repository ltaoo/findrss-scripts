import { utils } from "@findrss/util";
import { Result } from "@findrss/core";

// hot/baidu_hot.js
/** HOT */
const hot_category = "综合";

/*
Adapted from https://github.com/newsnext/newsnow/tree/0f95b2c998dffbfd2ddbc51b47b5809887dc6b97/server/sources
MIT License

Copyright (c) 2024 ourongxing

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
const hot_source = {
  "id": "baidu",
  "name": "百度热搜",
  "home": "https://www.baidu.com"
};

// clip/baidu_weather.js
/*
MIT License

Copyright (c) 2026 ltaoo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

const clip_baidu_cookie = "BIDUPSID=BE84C35CDC0C4D412532306225EE7B4A; PSTM=1753240099; BAIDUID=BE84C35CDC0C4D4175FDC152EC85BFFE:FG=1; BDUSS=zIxZHNZU0N6cVM0M1VNQ3B1a3luZUI5RkFhZEVnLUJReVJ6MVJHbGs0UVh3Y3hvSVFBQUFBJCQAAAAAAAAAAAEAAABTLE6TbHRhb29fbwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABc0pWgXNKVoY; BDUSS_BFESS=zIxZHNZU0N6cVM0M1VNQ3B1a3luZUI5RkFhZEVnLUJReVJ6MVJHbGs0UVh3Y3hvSVFBQUFBJCQAAAAAAAAAAAEAAABTLE6TbHRhb29fbwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABc0pWgXNKVoY; H_WISE_SIDS_BFESS=63148_64008_65311_66220_66283_66393_66529_66587_66583_66590_66604_66653_66677_66671_66694_66744_66616_66787_66802_66806_66852_66856_66599_66606_66879_66888; MCITY=-179%3A; BD_UPN=123253; BDORZ=B490B5EBF6F3CD402E515D22BCDA1598; BAIDUID_BFESS=BE84C35CDC0C4D4175FDC152EC85BFFE:FG=1; BA_HECTOR=ak04ak208ha08085202l04200h21ag1l3n0o029; ZFY=P9lXtKwGr6aLwdwpWRUwWxB9B0Yp8tfRFGDjUnX4fXE:C; delPer=0; BD_CK_SAM=1; PSINO=5; SMARTINPUT=%5Bobject%20Object%5D; minjie_card=1; COOKIE_SESSION=2462760_0_8_8_14_33_1_1_6_6_1_6_2462791_0_20_0_1770824244_0_1770824224%7C8%230_0_1782285063%7C1%7C1; H_PS_PSSID=63148_67721_67862_69005_69294_69594_70117_70547_70972_70997_71033_71043_71048_71093_71102_71152_71144_71139_71189_71198_71194_71193_71209_71201_71207_71205_71196_71214_71217_71228_71245_71272_71278_71274_71304_71321_71338_71351_71365_71354; H_WISE_SIDS=63148_67721_67862_69005_69294_69594_70117_70547_70972_70997_71033_71043_71048_71093_71102_71139_71189_71198_71194_71193_71209_71201_71207_71205_71196_71214_71217_71228_71245_71272_71278_71274_71304_71321_71338_71351_71365_71354";

const clip_text = value => typeof value === "string" ? value.trim() : typeof value === "number" && Number.isFinite(value) ? String(value) : "";

const clip_join = (...values) => values.map(clip_text).filter(Boolean).join(" ");

const clip_temperature = value => clip_text(value) ? /[°℃]/.test(clip_text(value)) ? clip_text(value) : clip_text(value) + "°" : "—";

const clip_humidity = value => clip_text(value) ? /[%％]/.test(clip_text(value)) ? clip_text(value) : clip_text(value) + "%" : "—";

const clip_symbol = condition => /雷/.test(condition) ? "⛈" : /雪/.test(condition) ? "❄" : /雨/.test(condition) ? "🌧" : /雾|霾/.test(condition) ? "🌫" : /多云/.test(condition) ? "⛅" : /阴|云/.test(condition) ? "☁" : /晴/.test(condition) ? "☀" : "—";

function clip_parse_data(raw) {
  try { return JSON.parse(raw); }
  catch {
    // 百度 s-data 偶尔带有 \- 等非标准 JSON 转义，保留合法转义并移除这些多余反斜线。
    return JSON.parse(raw.replace(/\\(?:["\\/bfnrtu]|([^]))/g, (sequence, invalid) => invalid === undefined ? sequence : invalid));
  }
}

function clip_template_weather(value) {
  if (value?.commonParams?.tpl !== "weather_forecast_new_san") return null;
  const days = Array.isArray(value.dayForecastList) ? value.dayForecastList : [];
  const selected = Number(value.selectedDayIndex ?? 0);
  const index = Number.isInteger(selected) && selected >= 0 && selected < days.length ? selected : 0;
  const day = days[index] || {};
  const hours = value.hourInfoData?.dataList;
  const hour = Array.isArray(hours) ? hours[Number(value.hourInfoData.current)] || hours[0] || {} : {};
  const observe = value.observe || {};
  const weather = {
    city: clip_text(value.curLoc) || clip_text(observe.site) || clip_text(value.tplInfo?.word),
    temperature: clip_text(observe.temperature) || clip_text(hour.temperature)
      || [clip_text(day.temperature_night), clip_text(day.temperature_day)].filter(Boolean).join("~"),
    apparent: clip_text(observe.real_feel_temperature) || clip_text(observe.bodytemp_info),
    condition: clip_text(observe.weather) || clip_text(day.weather_today) || clip_text(day.weather_day) || clip_text(day.weather_night),
    wind: clip_join(observe.wind_direction, observe.wind_power) || clip_join(day.wind_direction, day.wind_power) || clip_join(hour.windDirectionText, hour.windPower),
    humidity: clip_text(observe.humidity) || clip_text(day.humidity?.text) || clip_text(day.humidity?.tip),
    forecast: days.slice(index).filter(day => day && typeof day === "object"
      && [day.weather_today, day.weather_day, day.weather_night, day.temperature_day, day.temperature_night].some(value => clip_text(value)))
      .slice(0, 3).map((day, index) => ({
        label: clip_text(day.word) || ["今天", "明天", "后天"][index], date: clip_text(day.date),
        condition: clip_text(day.weather_today) || clip_text(day.weather_day) || clip_text(day.weather_night),
        high: clip_text(day.temperature_day), low: clip_text(day.temperature_night),
      })),
  };
  return [weather.city, weather.temperature, weather.condition].filter(Boolean).length >= 2 ? weather : null;
}

function clip_field(value, names) {
  for (const name of names) if (clip_text(value[name])) return clip_text(value[name]);
  for (const [key, item] of Object.entries(value)) {
    if (names.some(name => key.toLowerCase() === name.toLowerCase() || /[\u4e00-\u9fff]/.test(name) && key.includes(name)) && clip_text(item)) return clip_text(item);
  }
  return "";
}

function clip_generic_weather(values) {
  const pending = [...values];
  let best = null, score = 0, city = "";
  while (pending.length) {
    let value = pending.pop();
    if (typeof value === "string" && /^[\[{]/.test(value.trim())) {
      try { value = JSON.parse(value); } catch { continue; }
    }
    if (!value || typeof value !== "object") continue;
    pending.push(...Object.values(value).filter(item => item && (typeof item === "object" || typeof item === "string" && /^[\[{]/.test(item.trim()))));
    if (Array.isArray(value)) continue;
    const found_city = clip_field(value, ["city", "cityName", "city_name", "location", "area", "district", "城市", "地区", "位置"]);
    city ||= found_city;
    const weather = {
      city: found_city,
      temperature: clip_field(value, ["temperature", "temp", "tempNow", "currentTemp", "nowTemp", "tmp", "realTemp", "temperatureValue", "温度", "气温"]),
      apparent: clip_field(value, ["apparentTemperature", "feelsLike", "realFeel", "bodyTemp", "体感"]),
      condition: clip_field(value, ["weather", "weatherText", "weatherDesc", "weather_desc", "condition", "text", "wea", "dayWeather", "nightWeather", "天气"]),
      wind: clip_field(value, ["wind", "windDirection", "windPower", "windClass", "windScale", "windSpeed", "风向", "风力", "风速"]),
      humidity: clip_field(value, ["humidity", "rh", "sd", "湿度"]), forecast: [],
    };
    if ([weather.city, weather.temperature, weather.condition].filter(Boolean).length < 2) continue;
    if (!weather.temperature && !/晴|云|阴|雨|雪|雾|霾|沙|风|霰|冰|雷/.test(weather.condition)) continue;
    const current_score = (weather.city ? 2 : 0) + (weather.temperature ? 3 : 0) + (weather.condition ? 3 : 0)
      + [weather.apparent, weather.wind, weather.humidity].filter(Boolean).length;
    if (current_score > score) { best = weather; score = current_score; }
  }
  if (best && !best.city) best.city = city;
  return best;
}

function clip_weather_model(html, city) {
  if (/wappass\.baidu\.com\/static\/captcha|tuxing_v2\.html|verify\.baidu\.com|百度安全验证/i.test(html)) {
    return Result.Err("百度返回了验证页面，请更新脚本中的 Cookie 后重试", "UPSTREAM_ACCESS_DENIED");
  }
  const values = [];
  for (const [, raw] of html.matchAll(/<!--s-data:([\s\S]*?)-->/g)) {
    try { values.push(clip_parse_data(raw.trim())); } catch {}
  }
  const weather = values.map(clip_template_weather).find(Boolean) || clip_generic_weather(values);
  if (!weather) return Result.Err("百度搜索结果中未找到天气数据，请检查城市或更新 Cookie", "UPSTREAM_INVALID_RESPONSE");
  weather.city = (weather.city || city).replace(/天气$/, "").trim() || "本地";
  weather.temperature = clip_temperature(weather.temperature);
  weather.apparent = clip_temperature(weather.apparent);
  weather.humidity = clip_humidity(weather.humidity);
  weather.wind ||= "—";
  weather.condition ||= "暂无天气描述";
  weather.symbol = clip_symbol(weather.condition);
  weather.updated_at = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 16).replace("T", " ");
  weather.forecast = weather.forecast.map(day => ({ ...day, high: clip_temperature(day.high), low: clip_temperature(day.low), symbol: clip_symbol(day.condition) }));
  return Result.Ok(weather);
}

const clip_escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

function clip_render_weather(weather) {
  return `<section data-n="baidu-weather" style="box-sizing:border-box;max-width:640px;padding:24px;border:1px solid #dce5f0;border-radius:18px;background:#f4f8fd;color:#21334c;font:15px/1.6 system-ui,sans-serif">
    <header data-n="weather-header" style="display:flex;justify-content:space-between;align-items:center;gap:16px"><h1 data-n="weather-city" style="margin:0;font-size:22px">${clip_escape(weather.city)}天气</h1><span data-n="weather-provider" style="color:#596b82;font-size:13px">百度天气</span></header>
    <div data-n="current-weather" style="display:flex;align-items:center;gap:20px;margin:24px 0"><span data-n="weather-symbol" aria-hidden="true" style="font-size:54px">${weather.symbol}</span><div data-n="current-conditions"><p data-n="current-temperature" style="margin:0;font-size:52px;line-height:1.15;font-weight:650">${clip_escape(weather.temperature)}</p><p data-n="current-condition" style="margin:6px 0 0">${clip_escape(weather.condition)}</p></div></div>
    <dl data-n="weather-details" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0 0 24px">${[["apparent", "体感", weather.apparent], ["humidity", "湿度", weather.humidity], ["wind", "风", weather.wind]].map(([name, label, value]) => `<div data-n="${name}-detail"><dt data-n="${name}-label" style="color:#596b82;font-size:13px">${label}</dt><dd data-n="${name}-value" style="margin:4px 0 0;overflow-wrap:anywhere">${clip_escape(value)}</dd></div>`).join("")}</dl>
    <section data-n="weather-forecast" aria-label="未来三天天气" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">${weather.forecast.map(day => `<article data-n="forecast-day" style="min-width:0;padding:14px 10px;border-radius:12px;background:#fff;text-align:center"><strong data-n="forecast-label">${clip_escape(day.label)}</strong><p data-n="forecast-date" style="margin:2px 0;color:#596b82;font-size:12px">${clip_escape(day.date)}</p><span data-n="forecast-symbol" aria-hidden="true" style="font-size:30px">${day.symbol}</span><p data-n="forecast-condition" style="margin:4px 0">${clip_escape(day.condition)}</p><p data-n="forecast-temperature" style="margin:0"><strong data-n="forecast-high">${clip_escape(day.high)}</strong><span data-n="forecast-low" style="margin-left:8px;color:#596b82">${clip_escape(day.low)}</span></p></article>`).join("") || '<p data-n="empty-forecast" style="grid-column:1/-1;margin:0;color:#596b82">暂无预报</p>'}</section>
    <footer data-n="weather-updated" style="margin-top:18px;color:#596b82;font-size:12px">更新 ${weather.updated_at}（北京时间）</footer>
  </section>`;
}

export class BaiduSite {
  constructor(ctx) { this.ctx = ctx; }
  async rank() {
    const ctx = this.ctx;
    try {
      const request_options = {};
      request_options.headers = {
        Referer: hot_source.home,
        ...request_options.headers
      };
      const fetched = await utils.request_text(ctx, "https://top.baidu.com/board?tab=realtime", request_options);
      if (fetched.error) return fetched;
      const parsed = utils.embedded_json(fetched.data, /<!--s-data:\s*/);
      if (parsed.error) return parsed;
      const data = parsed.data;
      if (!data || typeof data !== 'object') return Result.Err('上游未返回数据对象', 'UPSTREAM_INVALID_RESPONSE');
      if (data.need_force_login) return Result.Err('上游要求登录，请更新并授权 Cookie', 'UPSTREAM_AUTH_REQUIRED');
      if (data.error || data.errors?.length || (typeof data.code === 'number' && data.code < 0) || (data.error_code !== undefined && data.error_code !== 0)) return Result.Err('上游拒绝请求，请检查账户权限或验证页面', 'UPSTREAM_INVALID_RESPONSE');
      const list = utils.array_at(data, "data.cards.0.content");
      if (list.error) return list;
      const rows = list.data;
      const entries = [],
        seen = new Set();
      for (const row of rows) {
        const id = utils.identity(row.rawUrl);
        if (id.error) return id;
        if (seen.has(id.data)) continue;
        seen.add(id.data);
        const link = utils.absolute_url(row.rawUrl, hot_source.home);
        if (link.error) return link;
        const pinned = row.isTop === true;
        const raw_rank = row.index;
        const rank = pinned ? null : raw_rank === undefined || raw_rank === null || raw_rank === '' ? null : Number(raw_rank) + 1;
        const heat_text = String(row.hotScore ?? '').trim();
        const heat_number = heat_text === '' ? NaN : Number(heat_text.replace(/,/g, ''));
        entries.push({
          id: hot_source.id + ':' + id.data,
          title: utils.plain_text(row.word),
          link: link.data,
          rank,
          pinned,
          heat: {
            value: Number.isFinite(heat_number) && heat_number >= 0 ? heat_number : null,
            unit: "热度",
            text: heat_text
          }
        });
      }
      ctx.log('榜单解析完成', {
        source: hot_source.id,
        count: entries.length,
        missing_rank: entries.filter(entry => entry.rank === null && !entry.pinned).length
      });
      return Result.Ok({
        title: hot_source.name,
        category: hot_category,
        link: hot_source.home,
        entries
      });
    } catch (error) {
      return Result.Err(error, error?.code ?? 'UPSTREAM_INVALID_RESPONSE');
    }
  }
  async clip() {
    const ctx = this.ctx;
    const city = String(ctx.params.city ?? "").trim();
    if (city.length > 40 || /[\u0000-\u001f\\/<>?#&]/.test(city)) return Result.Err("城市名称无效", "INVALID_PARAMETER");
    const link = "https://www.baidu.com/s?ie=UTF-8&wd=" + encodeURIComponent(city + "天气");
    const response = await ctx.fetchText(link, { timeout_ms: 10000, headers: {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8", "Cache-Control": "max-age=0",
      Referer: "https://www.baidu.com/",
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36",
      Cookie: clip_baidu_cookie,
    } });
    if (response.error) return response;
    const parsed = clip_weather_model(response.data, city);
    if (parsed.error) return parsed;
    return Result.Ok({ title: parsed.data.city + "天气", link, html: clip_render_weather(parsed.data) });
  }
}

export { hot_category };
