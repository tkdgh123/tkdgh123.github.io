// 게임별 설명 그림 대본 모음 (a: Claude, b와 c: Claude가 맡긴 에이전트, 11-27)
import a from "./a.js";
import b from "./b.js";
import c from "./c.js";
// 12-08 새 게임은 게임마다 대본 파일 하나
import line from "./line.js";
import far from "./far.js";
import guild from "./guild.js";
import feast from "./feast.js";
import camp from "./camp.js";
import dam from "./dam.js";
import woods from "./woods.js";
import trail from "./trail.js";
import sail from "./sail.js";
import cheese from "./cheese.js";
import kraken from "./kraken.js";
const d = { line, far, guild, feast, camp, dam, woods, trail, sail, cheese, kraken };
for (const k of Object.keys(d)) if (!d[k]) delete d[k]; // 아직 대본이 없는 게임
export const DEMOS = { ...a, ...b, ...c, ...d };
