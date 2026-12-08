// 먼 바다 항해 (혼자) - 선장이 되어 바닷길 12칸을 건너 먼 항구에 닿는다. 매일 바다 카드가 나오고, 선원 수만큼 주사위를 굴려 자리에 나눠 놓는다.
// 방에 들어온 다른 사람은 구경만 한다(me = -1이면 단추 없이 같은 판).
import { esc, shuffle, logPush, dieHTML, spinDice } from "../lib.js";

// ───────── 손으로 쓴 표 ─────────
const CREW = 6, FOOD0 = 13, SHIP0 = 5, SHIP_MAX = 6, MORALE0 = 5, MORALE_MAX = 6, FOOD_MAX = 20;
const GOAL = 12, ISLE = 6, ROUGH_FROM = 9, ROUGH_TO = 11, HELM_CAP = 2, MEAL = 3, ROUGH_WEAR = 1, SPREAD_AT = 2, DAY_PAR = 20, DAY_LIMIT = 40;
const ISLE_GAIN = { food: 4, ship: 2, morale: 2 };
export const SLOTS = [["helm", "키"], ["fish", "낚시"], ["fix", "수리"], ["care", "돌봄"], ["ans", "대응"]];
export const GOAL_CELL = GOAL, ISLE_CELL = ISLE, ROUGH_CELLS = [ROUGH_FROM, ROUGH_TO];

// 바다 카드 24장. cnt는 장수, req는 대응 요구, 나머지는 못 막았을 때 피해나 그날 바뀌는 것
export const SEA = [
  { n: "순풍", cnt: 2, wind: 3, line: "키에서 3 이상이면 전진해요" },
  { n: "역풍", cnt: 2, wind: 5, line: "키에서 5 이상만 전진해요" },
  { n: "무풍", cnt: 2, calm: true, line: "오늘은 한 칸까지만 전진해요" },
  { n: "안개", cnt: 1, fog: true, line: "키에는 주사위를 하나만 놓아요" },
  { n: "폭풍", cnt: 4, req: 11, ship: 3, line: "못 막으면 배 -3" },
  { n: "암초", cnt: 3, req: 9, ship: 2, noMove: true, line: "못 막으면 배 -2, 오늘 전진 없음" },
  { n: "쥐 떼", cnt: 1, req: 7, food: 2, line: "못 막으면 식량 -2" },
  { n: "괴혈병", cnt: 4, req: 8, sick: 2, line: "못 막으면 선원 두 명이 아파요" },
  { n: "불만", cnt: 1, req: 9, morale: 2, line: "못 막으면 사기 -2" },
  { n: "큰 파도", cnt: 2, req: 10, ship: 2, morale: 1, line: "못 막으면 배 -2, 사기 -1" },
  { n: "물고기 떼", cnt: 1, fishThr: 4, line: "낚시에서 4 이상이면 식량 +1, 6은 +2" },
  { n: "갈매기", cnt: 1, gull: true, line: "하루 끝에 식량 +1" }
];
const DECK = SEA.flatMap((c, i) => Array(c.cnt).fill(i));
const REASON = { ship: "배가 가라앉았어요", mutiny: "선원들이 반란을 일으켰어요", sick: "선원이 모두 앓아누웠어요", drift: "바다를 떠돌다 힘이 다했어요" };

export const isRough = pos => pos >= ROUGH_FROM && pos <= ROUGH_TO;
// 놓인 주사위로 이 날 어떻게 되는지 (화면과 하루 끝에서 같이 씀)
export function calc(card, rough, dice, sick) {
  const C = SEA[card], at = k => dice.filter(d => d.at === k).map(d => d.v);
  const thr = C.wind ?? 4, fishThr = C.fishThr ?? 5;
  const helm = at("helm").filter(v => v >= thr).length;
  const fish = at("fish").reduce((a, v) => a + (v >= fishThr ? (v === 6 ? 2 : 1) : 0), 0);
  const fix = at("fix").filter(v => v >= 4).length;
  const care = at("care").filter(v => v >= 4).length, heal = Math.min(sick, care);
  const sum = at("ans").reduce((a, v) => a + v, 0), req = C.req ? C.req + (rough ? 1 : 0) : 0;
  return { thr, fishThr, cap: C.calm ? 1 : HELM_CAP, helm, fish, fix, care, heal, cheer: care - heal, sum, req, blocked: !req || sum >= req };
}
const roll = (s, rng) => 1 + Math.floor(rng() * 6);

function startDay(s, rng) {
  s.day++;
  if (!s.deck.length) s.deck = shuffle(s.disc.splice(0), rng);
  s.card = s.deck.pop(); s.disc.push(s.card);
  s.rough = isRough(s.pos); s.rallied = false; s.roll++;
  s.dice = Array.from({ length: CREW - s.sick }, () => ({ v: roll(s, rng), at: null, r: s.roll }));
  s.phase = "place";
}
const lost = s => s.ship <= 0 ? "ship" : s.morale <= 0 ? "mutiny" : CREW - s.sick <= 0 ? "sick" : null;

// 하루 끝: 놓은 주사위 풀이, 못 막은 사건의 피해, 식사
function closeDay(s, rng) {
  const C = SEA[s.card], k = calc(s.card, s.rough, s.dice, s.sick), parts = [], before = { pos: s.pos, food: s.food, ship: s.ship, morale: s.morale, sick: s.sick };
  let steps = Math.min(k.helm, k.cap);
  if (C.noMove && !k.blocked) steps = 0;
  s.pos = Math.min(GOAL, s.pos + steps); if (steps) parts.push(`전진 +${steps}`);
  if (k.fish) { s.food = Math.min(FOOD_MAX, s.food + k.fish); parts.push(`낚시 식량 +${k.fish}`); }
  if (k.fix && s.ship < SHIP_MAX) { const g = Math.min(k.fix, SHIP_MAX - s.ship); s.ship += g; parts.push(`수리 배 +${g}`); }
  if (k.heal) { s.sick -= k.heal; parts.push(`치료 ${k.heal}명`); }
  if (k.cheer && s.morale < MORALE_MAX) { const g = Math.min(k.cheer, MORALE_MAX - s.morale); s.morale += g; parts.push(`돌봄 사기 +${g}`); }
  if (C.gull) { s.food = Math.min(FOOD_MAX, s.food + 1); parts.push("갈매기 식량 +1"); }
  if (C.req) {
    if (k.blocked) parts.push(`${C.n} 막음`);
    else {
      if (C.ship) s.ship = Math.max(0, s.ship - C.ship);
      if (C.food) s.food = Math.max(0, s.food - C.food);
      if (C.morale) s.morale = Math.max(0, s.morale - C.morale);
      if (C.sick) s.sick = Math.min(CREW, s.sick + C.sick);
      parts.push(`${C.n} 못 막음, ${C.line.replace("못 막으면 ", "")}`);
    }
  }
  if (s.rough) { s.ship = Math.max(0, s.ship - ROUGH_WEAR); parts.push(`거친 바다 배 -${ROUGH_WEAR}`); }
  if (s.sick >= SPREAD_AT && s.sick < CREW) { s.sick++; parts.push("병이 번져 선원 한 명이 더 앓아요"); }
  let why = lost(s);
  if (!why && s.pos >= GOAL) { s.done = "win"; s.score = score(s); }
  else if (!why) {
    s.food -= MEAL; parts.push(`식사 식량 -${MEAL}`);
    if (s.food < 0) { s.morale = Math.max(0, s.morale + s.food); parts.push(`굶어서 사기 ${s.food}`); s.food = 0; if (CREW - s.sick > 0) { s.sick++; parts.push("선원 한 명이 앓아요"); } }
    why = lost(s) || (s.day >= DAY_LIMIT ? "drift" : null);
  }
  s.rep = { day: s.day, d: { pos: s.pos - before.pos, food: s.food - before.food, ship: s.ship - before.ship, morale: s.morale - before.morale, sick: s.sick - before.sick } };
  logPush(s, { k: "detail", day: s.day, p: parts }, 24);
  logPush(s, { k: "day", day: s.day, d: s.rep.d }, 24);
  if (why) { s.done = why; return; }
  if (s.done) return;
  if (!s.isleDone && s.pos >= ISLE) { s.phase = "isle"; return; }
  startDay(s, rng);
}
const score = s => (CREW - s.sick) * 3 + s.food + s.ship + s.morale + Math.max(0, DAY_PAR - s.day) * 2;

export default {
  id: "sail", name: "먼 바다 항해", min: 1, max: 1, time: "15분", solo: 1,
  sub: "혼자 하는 항해예요. 선원 주사위를 나눠 맡겨 먼 항구까지 버텨요",
  rules: [
    "선원 6명을 이끄는 선장이 되어 바닷길 12칸을 건너 먼 항구에 닿으면 이겨요. 식량 13, 배 5, 사기 5로 시작해요.",
    "매일 바다 카드가 한 장 나오고, 건강한 선원 수만큼 주사위를 굴려요. 주사위를 눌러 자리를 누르면 놓이고, 놓인 주사위를 누르면 돌아와요.",
    "키는 4 이상 하나마다 한 칸 가요(하루 두 칸까지). 낚시는 5 이상이면 식량 +1, 6은 +2. 수리는 4 이상마다 배 +1. 돌봄은 4 이상마다 아픈 선원을 낫게 하고, 아픈 선원이 없으면 사기 +1이에요.",
    "대응 자리에 놓은 주사위 합이 카드 요구 이상이면 그날 사건을 막아요. 못 막으면 하루 끝에 피해를 입어요. 독려는 하루 한 번, 사기 1을 내고 아직 안 놓은 주사위를 다시 굴려요.",
    "하루 끝에 식사로 식량 3을 먹어요. 모자라면 모자란 만큼 사기가 줄고 선원 한 명이 앓아요. 아픈 선원이 둘 이상이면 병이 번져 한 명씩 더 앓아요. 9~11번째 칸은 거친 바다라 대응 요구가 1 높고 하루 끝에 배 -1이에요.",
    "6번째 칸에 닿으면 섬에서 식량 +4, 배 +2, 사기 +2 중 하나를 골라요. 배, 사기, 건강한 선원이 0이 되면 져요. 이기면 남은 선원 × 3 + 식량 + 배 + 사기 + (20 - 걸린 날) × 2점이에요."
  ],
  css: true,
  setup(n, rng) {
    const s = { n, day: 0, pos: 0, sick: 0, food: FOOD0, ship: SHIP0, morale: MORALE0, deck: shuffle([...DECK], rng), disc: [], card: 0, dice: [], rallied: false, rough: false, roll: 0, phase: "place", isleDone: false, rep: null, log: [], done: null, score: 0 };
    startDay(s, rng);
    return s;
  },
  view(s) {
    return { n: s.n, day: s.day, pos: s.pos, sick: s.sick, food: s.food, ship: s.ship, morale: s.morale, card: s.card, dice: s.dice, rallied: s.rallied, rough: s.rough, roll: s.roll, phase: s.phase, rep: s.rep, log: s.log, done: s.done, score: s.score, turn: this.turn(s) };
  },
  turn(s) { return s.done ? [] : [0]; },
  apply(s, seat, a, { rng }) {
    if (s.done) throw new Error("항해가 끝났어요");
    if (s.phase === "isle") {
      if (a.t !== "isle" || !ISLE_GAIN[a.pick]) throw new Error("섬에서 무엇을 채울지 골라요");
      if (a.pick === "food") s.food = Math.min(FOOD_MAX, s.food + ISLE_GAIN.food);
      else if (a.pick === "ship") s.ship = Math.min(SHIP_MAX, s.ship + ISLE_GAIN.ship);
      else s.morale = Math.min(MORALE_MAX, s.morale + ISLE_GAIN.morale);
      logPush(s, { k: "isle", pick: a.pick });
      s.isleDone = true; s.rep = null;
      return startDay(s, rng);
    }
    const C = SEA[s.card];
    if (a.t === "put") {
      const d = s.dice[a.i];
      if (!d || d.at) throw new Error("놓을 수 있는 주사위가 아니에요");
      if (!SLOTS.some(x => x[0] === a.to)) throw new Error("그런 자리는 없어요");
      if (a.to === "ans" && !C.req) throw new Error("오늘은 막을 사건이 없어요");
      if (a.to === "helm" && C.fog && s.dice.some(x => x.at === "helm")) throw new Error("안개라 키에는 주사위 하나만 놓아요");
      d.at = a.to; s.rep = null;
    } else if (a.t === "take") {
      const d = s.dice[a.i];
      if (!d || !d.at) throw new Error("놓인 주사위가 아니에요");
      d.at = null;
    } else if (a.t === "rally") {
      if (s.rallied) throw new Error("독려는 하루에 한 번이에요");
      if (s.morale < 2) throw new Error("사기가 1뿐이라 쓸 수 없어요");
      if (!s.dice.some(d => !d.at)) throw new Error("다시 굴릴 주사위가 없어요");
      s.morale--; s.rallied = true; s.roll++;
      s.dice.forEach(d => { if (!d.at) { d.v = roll(s, rng); d.r = s.roll; } });
      s.rep = null;
    } else if (a.t === "end") closeDay(s, rng);
    else throw new Error("모르는 행동이에요");
  },
  over(s) {
    if (!s.done) return null;
    if (s.done === "win") return { text: `먼 항구에 닿았어요, ${s.score}점`, rank: [[0, `${s.score}점, ${s.day}일 걸렸어요`]] };
    return { text: REASON[s.done], rank: [[0, `${s.day}일째에 ${REASON[s.done]}`]] };
  },
  bot(s, seat, rng) {
    const d = { delay: 700 + rng() * 600 };
    if (s.phase === "isle") return { ...d, a: { t: "isle", pick: s.food <= 5 ? "food" : s.ship <= 3 ? "ship" : s.morale <= 3 ? "morale" : "food" } };
    const C = SEA[s.card], rough = s.rough;
    if (!s.rallied && s.morale >= 4 && C.req && s.dice.every(x => !x.at) && s.dice.reduce((a, x) => a + x.v, 0) < C.req + (rough ? 1 : 0)) return { ...d, a: { t: "rally" } };
    const plan = planDice(s);
    const wrong = s.dice.findIndex((x, i) => x.at && x.at !== plan[i]);
    if (wrong >= 0) return { ...d, a: { t: "take", i: wrong } };
    const free = s.dice.findIndex((x, i) => !x.at && plan[i]);
    if (free >= 0) return { ...d, a: { t: "put", i: free, to: plan[free] } };
    return { ...d, a: { t: "end" } };
  },
  badge(v) { return `${v.day}일째`; },
  render(el, v, me, send, ui) {
    const C = SEA[v.card], my = me >= 0 && !v.done, k = calc(v.card, v.rough, v.dice, v.sick), placing = my && v.phase === "place";
    if (!placing || (UI.sel != null && (!v.dice[UI.sel] || v.dice[UI.sel].at))) UI.sel = null;
    const newRoll = UI.roll !== v.roll; UI.roll = v.roll;
    const pips = (n, max, cls = "") => Array.from({ length: max }, (_, i) => `<u class="${i < n ? "on" : ""} ${cls}"></u>`).join("");
    // 하루 끝에 무엇이 늘고 줄었는지(잠깐 보였다 사라져요)
    if (v.rep && UI.repDay !== v.rep.day) { UI.repDay = v.rep.day; UI.repAt = Date.now(); }
    const age = v.rep && UI.repDay === v.rep.day ? Date.now() - UI.repAt : 1e9;
    const chip = d => !d || age > 2600 ? "" : `<em class="sdel ${d > 0 ? "up" : "dn"}" style="animation-delay:-${age}ms">${d > 0 ? "+" : ""}${d}</em>`;
    const R = v.rep?.d || {};
    const tile = (name, big, body, d) => `<div class="stile"><small>${name}</small><b>${big}</b><span class="spips">${body}</span>${chip(d)}</div>`;
    const cells = Array.from({ length: GOAL + 1 }, (_, i) => `<span class="scell${i === 0 ? " start" : ""}${i === ISLE ? " isle" : ""}${i === GOAL ? " port" : ""}${i >= ROUGH_FROM && i <= ROUGH_TO ? " rough" : ""}${i < v.pos ? " past" : ""}">
      <i class="sboat">${i === v.pos ? `<span class="ship" data-k="ship">배</span>` : ""}</i><b>${i === 0 ? "출발" : i}</b></span>`).join("");
    const slotInfo = {
      helm: [`${k.thr} 이상마다 한 칸, 하루 ${k.cap}칸까지`, `지금 +${Math.min(k.helm, k.cap)}칸`, k.thr],
      fish: [`${k.fishThr} 이상마다 식량 +1, 6은 +2`, `지금 식량 +${k.fish}`, k.fishThr],
      fix: ["4 이상마다 배 +1", `지금 배 +${Math.min(k.fix, SHIP_MAX - v.ship)}`, 4],
      care: ["4 이상마다 환자 치료, 없으면 사기 +1", v.sick ? `지금 치료 ${k.heal}명` : `지금 사기 +${k.cheer}`, 4],
      ans: [C.req ? `합 ${k.req} 이상이면 막아요` : "오늘은 막을 사건이 없어요", C.req ? `합 ${k.sum} / ${k.req}` : "", 0]
    };
    const slots = SLOTS.map(([id, name]) => {
      const [rule, now, thr] = slotInfo[id], off = id === "ans" && !C.req, on = id === "ans" ? C.req && k.blocked : false;
      const placed = v.dice.map((d, i) => ({ d, i })).filter(x => x.d.at === id);
      return `<div class="sslot${off ? " off" : ""}${on ? " done" : ""}${UI.sel != null && !off ? " pick" : ""}" data-s="${id}">
        <b>${name}</b><span class="srule">${rule}</span>
        <span class="sput-row">${placed.map(({ d, i }) => `<span class="sput${thr && d.v < thr ? " dud" : ""}" data-i="${i}" data-k="d${i}">${dieHTML(d.v)}</span>`).join("")}</span>
        <em class="snow">${now}</em></div>`;
    }).join("");
    const free = v.dice.map((d, i) => ({ d, i })).filter(x => !x.d.at);
    const tray = free.map(({ d, i }) => `<button class="dbtn${UI.sel === i ? " sel" : ""}" data-i="${i}" data-k="d${i}" ${placing && v.phase === "place" ? "" : "disabled"}>${dieHTML(d.v, d.r === v.roll && newRoll ? "rolling" : "")}</button>`).join("") || `<span class="sempty">${placing ? "주사위를 다 놓았어요" : ""}</span>`;
    const say = v.done ? (v.done === "win" ? "먼 항구에 닿았어요" : "항해가 끝났어요") : me < 0 ? `${v.day}일째, 선장이 항해하는 중이에요` : v.phase === "isle" ? "중간 섬에 닿았어요. 채울 것을 하나 골라요" : UI.sel != null ? "주사위를 놓을 자리를 눌러요" : "주사위를 눌러 자리에 놓고, 다 놓으면 하루를 끝내요";
    const sub = v.done || v.phase === "isle" ? "" : `${v.day}일째${v.rough ? ", 거친 바다라 대응 요구 +1" : ""}`;
    const isle = v.phase === "isle" && my ? `<div class="sisle"><span>섬에서 하나만 채워요</span>${[["food", `식량 +${ISLE_GAIN.food}`], ["ship", `배 +${ISLE_GAIN.ship}`], ["morale", `사기 +${ISLE_GAIN.morale}`]].map(([id, t]) => `<button data-p="${id}">${t}</button>`).join("")}</div>` : "";
    el.innerHTML = `<div class="sl">
      <p class="say">${say}<small>${sub}</small></p>
      <div class="sroute"><div class="scells">${cells}</div><div class="slabels"><span style="grid-column:${ISLE + 1}">섬</span><span style="grid-column:${ROUGH_FROM + 1} / ${ROUGH_TO + 2}">거친 바다</span><span style="grid-column:${GOAL + 1}">항구</span></div></div>
      <div class="sres">${tile("선원", `${CREW - v.sick}<small>/${CREW}</small>`, `${pips(CREW - v.sick, CREW)}${pips(v.sick, v.sick, "sick")}`, R.sick ? -R.sick : 0)}${tile("식량", v.food, pips(v.food, 12), R.food)}${tile("배", `${v.ship}<small>/${SHIP_MAX}</small>`, pips(v.ship, SHIP_MAX), R.ship)}${tile("사기", `${v.morale}<small>/${MORALE_MAX}</small>`, pips(v.morale, MORALE_MAX), R.morale)}</div>
      <div class="smid mid">
        <div class="scard${C.req ? " bad" : ""}" data-k="sea${v.day}" data-anim="flip"><b>${C.n}</b>${C.req ? `<span class="sreq">대응 ${k.req}</span>` : ""}<p>${C.line}</p></div>
        <div class="sslots">${slots}</div>
      </div>
      ${isle || `<div class="sdice">${tray}</div>`}
      ${me >= 0 && !isle ? `<div class="acts"><button class="ghost srally" ${placing && !v.rallied && v.morale >= 2 && free.length ? "" : "disabled"}>독려<small>사기 1을 내고 다시 굴려요</small></button><button class="send" ${placing ? "" : "disabled"}>하루 끝내기<small>식사 식량 -${MEAL}</small></button></div>` : ""}
      <ol class="log">${v.log.map(x => `<li>${line(x)}</li>`).join("")}</ol>
    </div>`;
    if (newRoll) spinDice(el);
    const re = () => this.render(el, v, me, send, ui);
    if (!my) return;
    el.querySelectorAll(".dbtn:not([disabled])").forEach(b => b.onclick = () => { const i = +b.dataset.i; UI.sel = UI.sel === i ? null : i; re(); });
    el.querySelectorAll(".sslot:not(.off)").forEach(b => b.onclick = () => { if (UI.sel == null) return; const i = UI.sel; UI.sel = null; send({ t: "put", i, to: b.dataset.s }); });
    el.querySelectorAll(".sput").forEach(b => b.onclick = e => { e.stopPropagation(); if (placing) send({ t: "take", i: +b.dataset.i }); });
    el.querySelector(".srally")?.addEventListener("click", () => send({ t: "rally" }));
    el.querySelector(".send")?.addEventListener("click", () => { UI.sel = null; send({ t: "end" }); });
    el.querySelectorAll(".sisle button").forEach(b => b.onclick = () => send({ t: "isle", pick: b.dataset.p }));
  }
};
const UI = { sel: null, roll: -1, repDay: -1, repAt: 0 };

function line(x) {
  if (x.k === "isle") return `섬에서 ${{ food: `식량 +${ISLE_GAIN.food}`, ship: `배 +${ISLE_GAIN.ship}`, morale: `사기 +${ISLE_GAIN.morale}` }[x.pick]}`;
  if (x.k === "detail") return `${x.day}일째 ${x.p.length ? x.p.map(esc).join(", ") : "제자리"}`;
  const d = x.d, parts = [["칸", d.pos], ["식량", d.food], ["배", d.ship], ["사기", d.morale], ["아픔", d.sick]].filter(([, n]) => n).map(([name, n]) => `${name} ${n > 0 ? "+" : ""}${n}`);
  return `${x.day}일째 ${parts.join(" ") || "변화 없음"}`;
}

// 봇: 사건을 가장 적은 주사위로 막고, 남은 눈은 키, 식량이 모자라면 낚시, 나머지는 수리와 돌봄에 놓는다
function planDice(s) {
  const C = SEA[s.card], k = calc(s.card, s.rough, [], s.sick), plan = s.dice.map(() => null);
  let rest = s.dice.map((d, i) => ({ i, v: d.v })).sort((a, b) => a.v - b.v);
  if (C.req) {
    let best = null;
    for (let m = 1; m < 1 << rest.length; m++) {
      const sub = rest.filter((_, j) => m >> j & 1), sum = sub.reduce((a, x) => a + x.v, 0);
      if (sum < k.req) continue;
      const key = sub.length * 100 + sum;
      if (!best || key < best.key) best = { key, sub };
    }
    if (best) { best.sub.forEach(x => { plan[x.i] = "ans"; }); rest = rest.filter(x => !best.sub.includes(x)); }
  }
  const room = { helm: C.fog ? 1 : k.cap, fish: 9, fix: Math.max(0, SHIP_MAX - s.ship), care: s.sick + (s.morale < MORALE_MAX ? 1 : 0) };
  if (C.noMove && C.req && plan.includes("ans") === false) room.helm = 0;
  const thr = { helm: k.thr, fish: k.fishThr, fix: 4, care: 4 };
  const foodShort = s.food <= MEAL * 2;
  const order = [...(foodShort ? ["fish"] : []), "helm", ...(s.ship <= 3 ? ["fix"] : []), ...(s.sick ? ["care"] : []), "fish", "fix", "care"];
  for (const slot of order) {
    while (room[slot] > 0) {
      const pool = rest.filter(x => x.v >= thr[slot]);
      if (!pool.length) break;
      const x = slot === "fish" ? pool[pool.length - 1] : pool[0];
      plan[x.i] = slot; room[slot]--; rest = rest.filter(y => y !== x);
    }
  }
  return plan;
}
