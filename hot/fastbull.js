/** HOT */
import { FastbullSite, hot_category as category } from "@findrss/sites/fastbull";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.2";

export { category };

export const order = 180;

// Favicon: https://img.fastbull.cn/static/cn/images/favicon.ico
export const platform = {
  name: "法布财经",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"fastbull-express-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAClFBMVEUAAAAA6qoA37AC4K0C4a8C4K8A4rEB4K8B4K8B4K8A4a8B4K8A0bkB4K8A5rMA36wB4K8A4a0A4K0AzJkA3a0B4K8B4rEB47IB4bAC26sJn34MhWsGt5AB47EC3a0LlXYPdF0HsYsB5bIB4a8C2aoD0qUFvZUOfGMMi28Ey58D0aQD06UB3q0B3a0QalYbExURZVIDzqEHq4cJnn0VPzYaExURZFIIqIUD1acNhmsVQTcWODAaGBkZIR8VQjgTUUQEyZ4Km3sYLCcUST0MiGwYJyQZHx4aHBsaGhoZHR0XMCsGvJQC2KkSXUwZJyQaGxsYKycYLCgYLSgWPjUFxpsB4rAB3KwIpoMOemIJnn4QaVYQZlMXMSsVRToQa1cEyp4B364Dz6IMim8ZHh0VPjUHs40PdF4TV0gJo4EEzaAB3awC2qsaIB4Od2AFwJYGtpAaFxgPc10FwpgFv5YD0qQC16gSV0gGs40VQzkZHBwMhmsFwJcFvpUEyZ0Mim4ZHhwURToQbFcYKiYaGBgZIiALkXMA5bMZIyEZJCEYKSURYlEOeWAPdV4RY1AWPTQZIB4VRDkUSj4TTD8TSz8NfmUaGRkXNS4YJiMWOzITVkcC16kWODEWOzMHtI4MjHATT0IGuJEOfWQKlHYQZlQaFhcNgGcEzKAUST4Kl3gJpIIXNC0Fv5cTVEYMjXEA57QGvZUEyp8B368QbFgbFhcMh2wTTUAJoH8IroobFRYZJiMZJSILknQIpIIB3q4Jn38IrokZIyASVUYC1acTTEAbERMQZ1QQaFUaFRYaGxoOeWEbExQTSj4ZGhoSWkoC1qgMiG0PcVsPclwPcVwPcFsKmXkJoH4PcFoHr4oC26wLj3IPdl8HsIu1JYWxAAAAFXRSTlMADEeDj4M0re7+M9ALrApH7URLCkS4EVaUAAAB3klEQVQ4y2NgYGBgZGJmwQJYmRgZwICNnYNTFAvg5GBnA8lzcYviBNxcDAw8vKJ4AC8fA78APgUCggysongBKwMLfgUsVFIgJi4BJCUkwEISCABTICklLSMmKyevoKgkqyyqoqqmrqGpBQTaOlAFunr6BoZGxiamZuZGFqKWVtY2tiZ2dnZW9g4SEAWyjk7OLq5u7h6ebl7ePr5+Hv4BTgGBQU7BIaEQBWHhEZHGUdExNrFxCvEJiUnJKalp6RmZmplZECuUsw1ychPz8p0LCouKS0JLywqiyysqq6prahOgbhCrq29obHJya24JCGhtk2r36OhM9uho6uzyUYYokCjq7untc++fMHHSZGOdKYFTpzlP958RPHXmLKgjxRRnz5k7z3++5oKFi0pFtRcvWbpsefKKlS0zS2G+aPVYtXqNx9p16wNmbAjduGnzFpWtydu2IxSIFu6YL7Vz1+7UPda2e2T3Nm7e4rM1ed/+AwehCiQOHT5y9NhxmwMd7SeOn5TYq3dK2uf0GSmpE2dVII6UOHc+N1zjwsVLly5dvHxFd+PVa9dv3LyldvvCNpg3RUPFJNAiERRRyspUTA94FTATSrRC+JO9EKGMw0M46xHOvAwMwiKsWLO/oDBQEgA2ybatSpWMAwAAAABJRU5ErkJggg==\" data-n=\"fastbull-express-favicon\"/></svg>",
};

export class FastbullExpressHotRank extends HotRankScript {
  fetch(ctx) { return new FastbullSite(ctx).express(); }
}

export class FastbullNewsHotRank extends HotRankScript {
  fetch(ctx) { return new FastbullSite(ctx).news(); }
}

const express_script = new FastbullExpressHotRank();

const news_script = new FastbullNewsHotRank();

export const routes = [
  {
    "name": "法布财经 · 快讯",
    "path": "/fastbull/cn/express-news",
    "url": "www.fastbull.cn",
    "maintainers": ["findrss"],
    "example": "/fastbull/cn/express-news",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => express_script.run(ctx),
  },
  {
    "name": "法布财经 · 头条",
    "path": "/fastbull/cn/news",
    "url": "www.fastbull.cn",
    "maintainers": ["findrss"],
    "example": "/fastbull/cn/news",
    "parameters": {},
    "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
    handler: ctx => news_script.run(ctx),
  }
];
