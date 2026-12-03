/** HOT */
import { MktnewsFlashSite, hot_category as category } from "@findrss/sites/mktnews_flash";
import { HotRankScript } from "@findrss/core";
export const version = "1.0.1";

export { category };

export const order = 330;

// Favicon: https://mktnews.net/favicon.ico
export const platform = {
  name: "MKTNews",
  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" data-n=\"mktnews-flash-platform-icon\"><image width=\"32\" height=\"32\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB4AAAAgCAMAAAAynjhNAAACu1BMVEVMONsAAAB6a+V2ZuSBc+d9b+aIeeiDdOeIe+eGeeeNgemJfeiShuqPguqXiuuUiOuZjeqYjeuckuyckeuek+yglu2gluykmu24r/Gvpu9JNdvDu/PX0vdNOtz///+ekupMONxVQd1TQN1MOdzHOP9QON/FOP+MOP9tOPtgOO5bOOlYOOZWOOVVOORVOONUOONMONxMONtwYOJwYONMONxMONt3aOV3aOR0ZeRMONx9b+eAcuZ9b+WAcOaIe+iGeed8b+WNgOmPgulMONyBdOeVieqYjOuEd+ickeyhluyIe+mjme2poO6KfOiroe6zqvBMONyMgOmxqfC7tPKOgem4sfHEvvNMONyTh+q/uPLNyPWqoO/OyPXW0vc+Kdi7svLW0ffg3fnAufOckexPPNzU0Pbq5/u9tvJeTOBOOtybkOvIw/S6s/FKNtxMONxMONzRzPbEv/RMONxMONxNONxNONzY1PfEvfNMONxNONxOON1NONzTzvbOx/RMONxOON1fTeBTPt5LN9xMONxNOt1MONxMONxMONtNONxMONxMONpMONxMONxMONxMONxMONxOON1OON1NONxMONx4aeSBc+Z8beWKfeiEdud/ceaTh+qNgemHeueCdOadkuyXi+qRhOmLfuiGeOemnO2gleyaj+uUiOqOgumvpu+poO6jme2ekuyYjOuOgelsW+K5sfGyqvCto++nne6hl+yZjutxYeNOOtzCu/O8tPK2rvGwp++qoe6jmO1QPd1MN9zLxfXFv/O/uPK5svG0q/CtpO+DdedRPt1LN9zV0PbPyfXJw/TDvPO9tfK3r/FUQd7e2vjY0/fSzfbMxvXGwPRZR97n5frh3vnb1/jV0ffQyvXq6Pvr6fvk4fre2/jZ1Peajuvm4/rp5/vi3/nc2PhPPN2Sh+rg3Pnn5PpNOdxHXeffAAAAk3RSTlMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACADA2C8wkKgvP2CoP3CoP3CoP3gQqD9wqE9wqE9wqE9/cKhPcKhfiCCoX4CH33CAd89f76hoH1ubj7+8IllP3tzC+W+H+51zv5ViO83UZYJsQb/qMS/I8Lu4QHlHyf8uclKslWFywUAAABrElEQVQoz2MwMGRgYMQKmJiNjBlMDEyxy7OwmplbMEy2xC7Pxm5lbTOFYTJ2eQ5OWzv7qdOA0tjkubgdHJ2mz5gJkp5s6Ywmz8Pr4uo2a/acuWBpdHk+fncPz3nzFyxcBJFGlRcQ9PL2Wbxk6bLlc6DSyPJCwr5+/itWrlq9Zu06mPTkAJi8iGhgUPD6DRs3bd6ydRtcGiYvJh4SGrZ9x85du/dM27sPIT05IBwoLyEZERm1/8DBQ4ePHD12fDKSNEheSjo6JvbEyVOnz5xdcO74ZBRpoHxcfELi+QsXL11OSr4ClEWVnhyQkpp29dr1GzdPpWeAZNGkJ2dm3bp95+69i9k5uZORpPPyIfTxY/cfPHz0uKCQtQhZurikFCr/5Omz52XlMrIo0hWVVdUQ1r4Xc2pq5eQVUKXrFOqh8pO3NTQqKmFIM8Dlm5pblDGkVRDyrW3tGNKqagz1HVD54s6ubjRpRlV1hHxATy+6NKOqBkK+rx9DmlFVEyE/GVOaUVULTR5VmlFVG1UeTZpRVQdFHl2aUVUXWR5DmlFVj2FCKW5pRlV9homToNIAyx55OUe3IGYAAAAASUVORK5CYII=\" data-n=\"mktnews-flash-favicon\"/></svg>",
};

export class MktnewsFlashHotRank extends HotRankScript {
  fetch(ctx) { return new MktnewsFlashSite(ctx).rank(); }
}

const script = new MktnewsFlashHotRank();

export const route = {
  "name": "MKTNews · 快讯",
  "path": "/mktnews/api/flash",
  "url": "mktnews.net",
  "maintainers": ["findrss"],
  "example": "/mktnews/api/flash",
  "parameters": {},
  "description": "列表快照 JSON，保留上游顺序、已提供的排名与热度；未知排名和热度为 null。",
  handler: ctx => script.run(ctx),
};
