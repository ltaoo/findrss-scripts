/** HOT */
import { NarouSite, hot_category as category } from "@findrss/sites/narou";
import { HotRankScript } from "@findrss/core";

export const version = "1.0.0";

export { category };

export const order = 680;

// Favicon: https://www.google.com/s2/favicons?domain=syosetu.com&sz=32
export const platform = { name: "小説家になろう", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"narou-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAADUklEQVR4nLVXz0tUURg9942SlRNoJVqLJs2GhKikhS2CFkkGBbVr7aJVULRw1R+QrVpEYFC0bFEaFBhZqyBdqEmGZRZOQU4NjEZjNiIzN86b995c39z3q7EDb968uXfu+d53z/fjCgACIVGQ8sJaUZ7cZIjDABKu4dRqUU7VGuJFTIgHiADhdxWk3Cul7JdSZmV4ZPOF4l3+N2h9+A1axNWiP7IBhdJbT8iNw4SPN6Ajj+LusMh6GIENIx+Y/yHbnr+RPa8/mHc+BxlhqGo0gIcAGvGPuDG3gM8LixhJL5l3DRotDpWzBCnldQCdqBKx+Bbnfnx7XDel0+IqG1CQkjHdVw3x+9wfpHJ55zkRr8OB+Gav6X0WJ0wD1oryGqrE7O+8Q0y013uSQ+U0+LHJEL1R3pSXG5n82rrnZH3JEN1cldNgekUEvMrm0DE4itOjs3j8falinNtQyK2gw3L/QCpjztWB3DVWbg9twFC6RPrs4zecb2lwfm+qq8Wl9hbn2RbgzYN7UDM4hn0jU/jUzRJSBrkNq7CEAt3JEDMNOXUEFxNNztjAfAa35tJ4anlFFeDtzlYzLN2eILehqWqeuPruq+nenv27ca65/PbuLbCNsEFD23Y1ml67Mv1FHUqsS0RBb88FuNDwsWTF+NxyWWxnNMYxKpgb6CVVmEZYA86Oldz3pCsZmANsAeqiQg3Z0AbQbdxD7rtXculuaXBygC4D0ihuH691kAFllwUF91/KofRiYCG6/DblOW/m14pZoDhHwQTYufBPnKBbNPZoNJCc4OI0VLeOF8htsIdLbq0z9+VOKuMIhN9Z3aa7D3kq3q0BuxCFBbnt1qtoL8TMxTCianVq14FJhsqfXc6byUnND34QQhg1/LJalPeGMz97mc8plhM7t5m5nV6goHyqWjkCmkuhOJMrq90P5HQMYZei0wF/o2ioBb+95RxqhToIqwGlM0JgB2wr3MsQW+FhySk+m1eoBxMp5bhfV8TqZ5ddFh+K1wZFHCRWC4tCiB2O+6EYwC7FAMbD9IVqOvXTiBtFoDUmREprQFQjosJNTlSkYk4oAkcBTG4g96SO3MZ/PZqpgot8NoQVolwk6oEl7OG0QgNesNrorjDHcwBjXu524y+onBuw0bb7JAAAAABJRU5ErkJggg==\" data-n=\"narou-favicon\"/></svg>" };

export const tags = ["小说", "排行榜", "日语"];

export class NarouHotRank extends HotRankScript {
  fetch(ctx) { return new NarouSite(ctx).rank(); }
}

const script = new NarouHotRank();

export const route = {
  name: "小説家になろう · 小说积分榜", path: "/narou/novelapi/api/:period?", url: "syosetu.com",
  maintainers: ["findrss"], example: "/narou/novelapi/api/daily", parameters: { period: "daily（默认）、weekly、monthly、quarter、yearly、total" },
  description: "官方小说 API 按对应周期积分降序返回前 30 部作品，非历史排名 API；保留积分与顺序，接口没有排名字段，rank 为 null。",
  handler: ctx => script.run(ctx),
};
