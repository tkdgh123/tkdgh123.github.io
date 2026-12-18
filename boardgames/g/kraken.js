// 안개 바다 항해 — 몰래 선원, 해적, 교단으로 나뉘어 배를 자기 목적지로 몰고 가는 정체 숨기기 게임 (5~10명)
// 선장이 부선장과 항해사를 정하면 모두가 총을 몰래 내어 반란을 일으킬 수 있고, 반란이 없으면 항로 카드로 배가 한 칸 가요.
// 선원은 동쪽 본토 항구, 해적은 서쪽 버뮤다 해역, 교단은 북쪽 크라켄 둥지(또는 교단장이 제물이 되는 것)가 목적지예요.
import { esc, shuffle, pick, SEAT, logPush, nameB, rim, jo } from "../lib.js";

const SAILOR = "sailor", PIRATE = "pirate", CULT = "cult";
const FN = { sailor: "선원", pirate: "해적", cult: "교단" };
const GOAL_TEXT = { sailor: "동쪽 본토 항구에 닿으면 이겨요", pirate: "서쪽 버뮤다 해역에 닿으면 이겨요", cult: "크라켄 둥지에 닿거나 교단장이 제물이 되면 이겨요" };
const GOAL_COLOR = { sailor: "B", pirate: "R", cult: "Y" };
const CN = { B: "파랑", R: "빨강", Y: "노랑" };
const CARD_ACT = { drunk: "만취", mermaid: "인어", armed: "무장", disarm: "무장 해제", uprising: "교단 봉기" };
const RITUAL_NAME = { convert: "개종", stash: "총 보급", search: "선실 엿보기" };
const KNOW_NAME = { sailor: "선원", pirate: "해적", cult: "교단", notsailor: "선원 아님" };

const CREW = { 6: [3, 2], 7: [4, 2], 8: [4, 3], 9: [5, 3], 10: [5, 4] }; // [선원, 해적] 수, 교단장은 늘 한 명
const THRESH = n => n <= 7 ? 3 : n <= 9 ? 4 : 5;                // 반란이 성공하는 총 수
const OFF_ROLES = n => n <= 6 ? ["nav"] : n <= 8 ? ["lt", "nav"] : ["cap", "lt", "nav"]; // 항해 뒤 쉬는 자리
const START_GUNS = 3, MIN_ALIVE = 4, REACH_X = 2, REACH_Y = 3, MAX_NAVS = 12, LOG_MAX = 14, EV_MAX = 10;
const STASH_GUNS = 2, GUARD_BONUS = 2, GUNNER_BONUS = 2;
const SEARCH_CELLS = ["1,0", "-1,0", "0,2"], SACRIFICE_CELLS = ["1,1", "-1,1"];
const WHY = { sailor: "배가 본토 항구에 닿았어요", pirate: "배가 버뮤다 해역에 닿았어요", cult: "배가 크라켄 둥지에 닿았어요" };

// 캐릭터 카드: 모두에게 공개, 한 판에 한 번. on: commit(반란 총을 낼 때 같이), appoint(지명할 때 같이), now(바로)
const CHARS = {
  gunner: { name: "포수", text: "반란에 총 2자루를 더 보태요(내 총은 그대로)", on: "commit" },
  orator: { name: "웅변가", text: "반란에서 내가 낸 총을 두 배로 쳐요", on: "commit" },
  guard: { name: "방패병", text: "이번 반란 성공에 총 2자루가 더 필요해요", on: "commit" },
  mediator: { name: "중재인", text: "반란이 성공하면 새 선장을 내가 골라요", on: "commit" },
  keyman: { name: "열쇠지기", text: "한 사람의 진영을 몰래 봐요(그 사람은 개종 못 해요)", on: "now", phases: ["appoint", "mutiny", "keep", "pick"], target: true },
  admiral: { name: "특임관", text: "선장일 때 쉬는 사람도 지명해요", on: "appoint" },
  dictator: { name: "독재관", text: "선장일 때 이번 반란을 건너뛰어요", on: "appoint" },
  lookout: { name: "망보기", text: "선장, 부선장일 때 카드 셋 중 하나만 남겨요", on: "now", phases: ["keep"] },
  redo: { name: "재항해사", text: "항해사일 때 카드 둘을 버리고 새로 받아요", on: "now", phases: ["pick"] },
  anchor: { name: "닻잡이", text: "항해사일 때 이번 항해에 배가 안 움직여요", on: "now", phases: ["pick"] }
};
// 진영 능력: 그 진영일 때만, 한 판에 한 번
const FPOW = {
  sailor: { name: "충성 확인", text: "한 사람이 선원인지 몰래 알아요", target: true },
  pirate: { name: "위장 서류", text: "누가 내 진영을 보면 한 번 선원으로 보여요" },
  cult: { name: "사슬 속삭임", text: "한 사람이 다음 반란에 총을 못 내요", target: true }
};
const SKILL_PHASES = ["appoint", "mutiny", "keep", "pick"];

const aliveList = s => [...Array(s.n).keys()].filter(p => s.alive[p]);
const aliveCount = s => s.alive.filter(Boolean).length;
const others = (s, p) => aliveList(s).filter(q => q !== p);
const charReady = (s, p, id) => s.chars[p] === id && !s.used[p].c;
const ev = (s, e) => { s.seq++; s.evs.push({ q: s.seq, ...e }); if (s.evs.length > EV_MAX) s.evs.shift(); };

function makeDeck(rng) {
  const d = [], add = (c, a, k) => { for (let i = 0; i < k; i++) d.push({ c, a }); };
  add("B", null, 5); add("B", "drunk", 1); add("B", "mermaid", 1); add("B", "disarm", 1);
  add("R", null, 7); add("R", "armed", 2); add("R", "mermaid", 1);
  add("Y", null, 2); add("Y", "uprising", 4);
  return shuffle(d, rng);
}
function draw(s, rng) {
  if (s.deck.length < 4) { s.deck = shuffle(s.deck.concat(s.disc), rng); s.disc = []; }
  if (!s.deck.length) s.deck = makeDeck(rng);
  return s.deck.pop();
}
// 반란에 낼 수 있는 총의 최대치(웅변가는 두 배, 포수는 +2). 이보다 문턱이 높으면 반란은 건너뛴다
const mutReach = (s, excluded) => others(s, s.captain).filter(p => !excluded.includes(p)).reduce((a, p) => a + 2 * s.guns[p] + (charReady(s, p, "gunner") ? GUNNER_BONUS : 0), 0);

// 선장이 부선장, 항해사로 지명할 수 있는 사람: 쉬는 사람은 빠진다(남는 사람이 모자라면 풀어 준다)
function eligibleCrew(s, special) {
  const base = others(s, s.captain).filter(p => !(s.emergency && p === s.lt));
  const open = base.filter(p => special || !s.off.includes(p));
  return open.length >= (s.emergency ? 1 : 2) ? open : base;
}
// 몰래 살펴본 결과: 위장 서류가 있으면 한 번 선원으로 보인다
function inspect(s, p) {
  if (s.disguise[p] && s.fac[p] === PIRATE) { s.disguise[p] = false; return SAILOR; }
  return s.fac[p];
}
const reached = s => s.x >= REACH_X ? SAILOR : s.x <= -REACH_X ? PIRATE : s.y >= REACH_Y ? CULT : null;
function finish(s, win, why) { s.win = win; s.why = why; s.phase = "end"; s.ask = null; ev(s, { k: "fin", win }); }
function askTarget(s, k, who, list) {
  if (!list.length) return false;
  s.ask = { k, who, list }; s.phase = "target"; return true;
}

function startKeep(s, rng) {
  s.hand = { [s.captain]: [draw(s, rng), draw(s, rng)], [s.lt]: [draw(s, rng), draw(s, rng)] };
  s.kept = {}; s.phase = "keep";
}
function startMutiny(s, rng) {
  s.phase = "mutiny"; s.commits = {}; s.mflag = {};
  s.bound = s.boundNext.filter(p => s.alive[p] && p !== s.captain); s.boundNext = [];
  s.bound.forEach(p => { s.commits[p] = 0; logPush(s, { k: "bound", p }, LOG_MAX); });
  if (mutReach(s, s.bound) < THRESH(s.n)) return startKeep(s, rng);
  if (others(s, s.captain).every(p => p in s.commits)) resolveMutiny(s, rng);
}
function newCaptain(s, p, why) {
  ev(s, { k: "boss", from: s.captain, to: p, why });
  logPush(s, { k: "boss", p, why }, LOG_MAX);
  s.captain = p; s.lt = -1; s.nav = -1; s.phase = "appoint"; s.emergency = false; s.ask = null;
}
function resolveMutiny(s, rng) {
  const crew = others(s, s.captain), eff = {}, flag = {};
  let total = 0, need = THRESH(s.n);
  for (const p of crew) {
    const c = s.commits[p] || 0, f = s.mflag[p];
    eff[p] = c * (f === "orator" ? 2 : 1) + (f === "gunner" ? GUNNER_BONUS : 0);
    total += eff[p]; if (f) flag[p] = f; if (f === "guard") need += GUARD_BONUS;
  }
  const ok = total >= need;
  s.lastMut = { eff, flag, total, need, ok, from: s.captain, at: s.navs };
  ev(s, { k: "mut", ...s.lastMut });
  logPush(s, { k: "mut", ok, total, need }, LOG_MAX);
  if (!ok) return startKeep(s, rng);
  for (const p of crew) s.guns[p] -= s.commits[p] || 0;
  const med = crew.find(p => s.mflag[p] === "mediator");
  if (med != null) return void askTarget(s, "tie", med, crew);
  const top = Math.max(...crew.map(p => eff[p])), tied = crew.filter(p => eff[p] === top);
  if (tied.length === 1) return newCaptain(s, tied[0], "mutiny");
  askTarget(s, "tie", s.captain, tied);
}

function resolveNav(s, card, rng) {
  const { captain: cap, lt, nav } = s;
  const from = [s.x, s.y];
  s.navs++; s.team = { cap, lt, nav };
  s.res[cap].push(card.c);
  const moved = !s.anchor;
  if (moved) { if (card.c === "B") s.x++; else if (card.c === "R") s.x--; else s.y++; s.trail.push([s.x, s.y]); }
  s.hist.push({ cap, lt, nav, c: card.c, moved });
  ev(s, { k: "nav", c: card.c, a: card.a, moved, from, to: [s.x, s.y], cap, lt, nav, n: s.navs });
  logPush(s, { k: "nav", n: s.navs, c: card.c, a: card.a, moved }, LOG_MAX);
  s.pool = []; s.anchor = false;
  const w = reached(s);
  if (w) return finish(s, w, WHY[w]);
  s.queue = [];
  const key = `${s.x},${s.y}`;
  if (moved && s.events[key]) { s.queue.push(s.events[key]); delete s.events[key]; }
  if (card.a) s.queue.push(card.a);
  proceed(s, rng);
}
function proceed(s, rng) {
  while (s.queue.length) {
    const e = s.queue.shift(), cap = s.captain, t = s.team;
    if (e === "search") { if (askTarget(s, "search", cap, others(s, cap))) return; }
    else if (e === "sacrifice") {
      if (aliveCount(s) > MIN_ALIVE) { if (askTarget(s, "sacrifice", cap, others(s, cap))) return; }
      else logPush(s, { k: "skip", t: "사람이 모자라 제물은 없었어요" }, LOG_MAX);
    } else if (e === "mermaid") { if (askTarget(s, "mermaid", cap, aliveList(s))) return; }
    else if (e === "drunk") {
      let best = -1;
      for (let d = 1; d < s.n; d++) { const q = (cap + d) % s.n; if (s.alive[q] && (best < 0 || s.res[q].length < s.res[best].length)) best = q; }
      if (best >= 0) newCaptain(s, best, "drunk");
    } else if (e === "armed" || e === "disarm") {
      const d = e === "armed" ? 1 : -1, before = s.guns[t.nav];
      s.guns[t.nav] = Math.max(0, before + d);
      if (s.guns[t.nav] !== before) { ev(s, { k: "gun", p: t.nav, d: s.guns[t.nav] - before }); logPush(s, { k: "gun", p: t.nav, d: s.guns[t.nav] - before }, LOG_MAX); }
    } else if (e === "uprising") {
      const r = s.rituals.shift();
      if (!r) continue;
      ev(s, { k: "rit", r }); logPush(s, { k: "ritual", r }, LOG_MAX);
      const L = s.leader;
      if (!s.alive[L]) { logPush(s, { k: "skip", t: "교단장이 없어 의식은 흐지부지됐어요" }, LOG_MAX); continue; }
      if (r === "search") { [t.cap, t.lt, t.nav].forEach(p => { if (p !== L) s.know[L][p] = inspect(s, p); }); }
      else if (r === "convert") { if (askTarget(s, "convert", L, convertible(s))) return; }
      else if (askTarget(s, "stash", L, others(s, L))) return;
    }
  }
  endRound(s);
}
const convertible = s => aliveList(s).filter(p => s.fac[p] !== CULT && !s.immune[p]);
function endRound(s) {
  s.off = OFF_ROLES(s.n).map(k => s.team[k]).filter(p => s.alive[p]);
  s.lt = -1; s.nav = -1; s.phase = "appoint"; s.emergency = false; s.ask = null;
  if (s.navs >= MAX_NAVS) {
    const d = { sailor: REACH_X - s.x, pirate: REACH_X + s.x, cult: REACH_Y - s.y }, w = [SAILOR, PIRATE, CULT].sort((a, b) => d[a] - d[b])[0];
    finish(s, w, "항해가 길어져 배가 가장 가까운 목적지로 흘러갔어요");
  }
}

function useSkill(s, seat, a, rng) {
  if (!SKILL_PHASES.includes(s.phase)) throw new Error("지금은 능력을 쓸 수 없어요");
  const u = s.used[seat], tgt = () => { if (!Number.isInteger(a.p) || a.p === seat || !s.alive[a.p]) throw new Error("대상을 골라요"); return a.p; };
  if (a.w === "c") {
    const id = s.chars[seat], C = CHARS[id];
    if (u.c || C.on !== "now" || !C.phases.includes(s.phase)) throw new Error("지금은 이 카드 능력을 쓸 수 없어요");
    if (id === "keyman") { const p = tgt(); s.know[seat][p] = inspect(s, p); s.immune[p] = true; }
    else if (id === "lookout") { if (!s.hand[seat] || s.hand[seat].length !== 2) throw new Error("카드를 이미 골랐어요"); s.hand[seat].push(draw(s, rng)); }
    else if (id === "redo") { s.disc.push(...s.pool); s.pool = [draw(s, rng), draw(s, rng)]; }
    else if (id === "anchor") s.anchor = true;
    u.c = true; ev(s, { k: "skill", s: seat, id }); logPush(s, { k: "char", s: seat, id }, LOG_MAX);
  } else if (a.w === "f") {
    const f = s.fac[seat];
    if (u.f) throw new Error("진영 능력은 한 번만 써요");
    if (f === SAILOR) { const p = tgt(); s.know[seat][p] = inspect(s, p) === SAILOR ? "sailor" : "notsailor"; }
    else if (f === PIRATE) s.disguise[seat] = true;
    else { const p = tgt(); if (!s.boundNext.includes(p)) s.boundNext.push(p); }
    u.f = true;
  } else throw new Error("쓸 능력을 골라요");
}

export default {
  id: "kraken", name: "안개 바다 항해", color: "#8b5cf0", min: 5, max: 10, time: "25분", solo: 7,
  sub: "몰래 선원, 해적, 교단으로 나뉘어 배를 자기 목적지로 몰아요. 반란과 능력 카드로 말을 섞는 게임",
  setup(n, rng) {
    const comp = n === 5 ? (rng() < .5 ? [3, 1] : [2, 2]) : CREW[n];
    const fac = shuffle([...Array(comp[0]).fill(SAILOR), ...Array(comp[1]).fill(PIRATE), CULT], rng);
    const know = fac.map(() => ({}));
    fac.forEach((f, p) => { if (f === PIRATE) fac.forEach((g, q) => { if (g === PIRATE && q !== p) know[p][q] = PIRATE; }); });
    const events = {};
    SEARCH_CELLS.forEach(k => { events[k] = "search"; }); SACRIFICE_CELLS.forEach(k => { events[k] = "sacrifice"; });
    const s = {
      n, gid: Math.floor(rng() * 1e9), fac, orig: [...fac], leader: fac.indexOf(CULT), know, chars: shuffle(Object.keys(CHARS), rng).slice(0, n),
      used: fac.map(() => ({ c: false, f: false })), alive: Array(n).fill(true), guns: Array(n).fill(START_GUNS),
      immune: Array(n).fill(false), disguise: Array(n).fill(false), bound: [], boundNext: [], peek: Array(n).fill(null),
      captain: Math.floor(rng() * n), lt: -1, nav: -1, off: [], emergency: false, skipMutiny: false, phase: "appoint",
      x: 0, y: 0, navs: 0, trail: [[0, 0]], events, res: Array.from({ length: n }, () => []), hist: [], deck: makeDeck(rng), disc: [],
      rituals: shuffle(["convert", "convert", "stash", "stash", "search"], rng), commits: {}, mflag: {}, lastMut: null, hand: {}, kept: {},
      pool: [], rerolled: false, anchor: false, queue: [], ask: null, team: null, win: null, why: "", log: [], seq: 0, evs: []
    };
    ev(s, { k: "deal" });
    return s;
  },
  view(s, seat) {
    const end = s.phase === "end", secret = s.ask && (s.ask.k === "convert" || s.ask.k === "stash") && seat !== s.ask.who;
    const me = seat >= 0 ? seat : null;
    return {
      n: s.n, gid: s.gid, seq: s.seq, evs: s.evs, phase: s.phase, captain: s.captain, lt: s.lt, nav: s.nav, emergency: s.emergency, alive: s.alive, guns: s.guns, off: s.off,
      chars: s.chars, used: s.used.map(u => u.c), x: s.x, y: s.y, trail: s.trail, events: s.events, navs: s.navs, res: s.res, thresh: THRESH(s.n),
      canMutiny: mutReach(s, s.phase === "mutiny" ? s.bound : s.boundNext) >= THRESH(s.n), committed: Object.keys(s.commits).map(Number), handN: Object.keys(s.hand).length, lastMut: s.lastMut,
      deckN: s.deck.length, log: s.log, win: s.win, why: s.why, fac: end ? s.fac : null, orig: end ? s.orig : null,
      myFac: me != null ? s.fac[me] : null, know: me != null ? s.know[me] : {}, fUsed: me != null && s.used[me].f, disguised: me != null && s.disguise[me],
      hand: me != null && s.hand[me] ? s.hand[me] : null, pool: me != null && me === s.nav && s.phase === "pick" ? s.pool : null,
      myFlag: me != null ? s.mflag[me] || null : null, peek: me != null ? s.peek[me] : null, bound: s.bound,
      elig: me === s.captain && s.phase === "appoint" ? eligibleCrew(s, false) : null, eligSpecial: me === s.captain && s.phase === "appoint" ? eligibleCrew(s, true) : null,
      ask: !s.ask ? null : secret ? { k: "ritual", who: -1, list: [] } : s.ask,
      turn: secret ? [] : this.turn(s)
    };
  },
  turn(s) {
    switch (s.phase) {
      case "appoint": return [s.captain];
      case "mutiny": return aliveList(s).filter(p => p !== s.captain && !(p in s.commits));
      case "keep": return Object.keys(s.hand).map(Number);
      case "pick": return [s.nav];
      case "target": return [s.ask.who];
    }
    return [];
  },
  apply(s, seat, a, ctx = {}) {
    const rng = ctx.rng || Math.random;
    if (s.phase === "end") throw new Error("판이 끝났어요");
    if (!s.alive[seat] || !this.turn(s).includes(seat)) throw new Error("지금은 내 차례가 아니에요");
    if (a.t === "use") return useSkill(s, seat, a, rng);
    const bad = () => { throw new Error("지금은 할 수 없는 동작이에요"); };
    switch (s.phase) {
      case "appoint": {
        if (a.t !== "appoint") bad();
        let special = false;
        if (a.c) {
          if (!charReady(s, seat, "admiral") && !charReady(s, seat, "dictator")) throw new Error("지금 쓸 수 있는 카드 능력이 없어요");
          special = true;
        }
        const useAdmiral = special && charReady(s, seat, "admiral"), pool = eligibleCrew(s, useAdmiral);
        if (s.emergency) {
          if (!pool.includes(a.nav)) throw new Error("그 사람은 항해사가 될 수 없어요");
          s.nav = a.nav; if (useAdmiral) s.used[seat].c = true;
          ev(s, { k: "app", cap: seat, lt: -1, nav: a.nav }); return startKeep(s, rng);
        }
        if (a.lt === a.nav || !pool.includes(a.lt) || !pool.includes(a.nav)) throw new Error("부선장과 항해사는 서로 다른 사람이어야 해요(쉬는 사람은 못 해요)");
        s.lt = a.lt; s.nav = a.nav;
        const skip = special && !useAdmiral;
        if (special) s.used[seat].c = true;
        if (special) ev(s, { k: "skill", s: seat, id: useAdmiral ? "admiral" : "dictator" });
        ev(s, { k: "app", cap: seat, lt: a.lt, nav: a.nav });
        logPush(s, { k: "app", cap: seat, lt: a.lt, nav: a.nav }, LOG_MAX);
        return skip ? startKeep(s, rng) : startMutiny(s, rng);
      }
      case "mutiny": {
        if (a.t !== "commit" || !Number.isInteger(a.n) || a.n < 0 || a.n > s.guns[seat]) throw new Error("가진 총 안에서 골라요");
        if (a.c) {
          const id = s.chars[seat];
          if (!charReady(s, seat, id) || CHARS[id].on !== "commit") throw new Error("반란에 쓸 수 있는 카드 능력이 없어요");
          s.used[seat].c = true; s.mflag[seat] = id; ev(s, { k: "skill", s: seat, id: "flag" });
        }
        s.commits[seat] = a.n;
        if (others(s, s.captain).every(p => p in s.commits)) resolveMutiny(s, rng);
        return;
      }
      case "keep": {
        const h = s.hand[seat];
        if (a.t !== "keep" || !h || !h[a.i]) bad();
        s.kept[seat] = h[a.i]; h.forEach((c, i) => { if (i !== a.i) s.disc.push(c); }); delete s.hand[seat];
        if (!Object.keys(s.hand).length) {
          s.pool = shuffle([s.kept[s.captain], s.kept[s.lt]], rng); s.kept = {}; s.phase = "pick"; s.anchor = false;
          ev(s, { k: "chest", n: s.pool.length, nav: s.nav });
        }
        return;
      }
      case "pick": {
        if (a.t === "pick") {
          const card = s.pool[a.i];
          if (!card) bad();
          s.pool.forEach((c, i) => { if (i !== a.i) s.disc.push(c); });
          return resolveNav(s, card, rng);
        }
        if (a.t === "jump") {
          if (aliveCount(s) <= MIN_ALIVE) throw new Error("사람이 너무 적어서 뛰어내릴 수 없어요");
          s.disc.push(...s.pool); s.pool = []; s.alive[seat] = false; s.nav = -1; s.emergency = true; s.phase = "appoint";
          ev(s, { k: "jump", p: seat }); logPush(s, { k: "jump", p: seat }, LOG_MAX); return;
        }
        return bad();
      }
      case "target": {
        const ask = s.ask;
        if (a.t !== "target" || !ask.list.includes(a.p)) throw new Error("고를 수 없는 사람이에요");
        s.ask = null;
        if (ask.k === "tie") return newCaptain(s, a.p, "mutiny");
        const cap = s.captain;
        if (ask.k === "search") { s.know[seat][a.p] = inspect(s, a.p); s.immune[a.p] = true; ev(s, { k: "tgt", w: "search", from: seat, p: a.p }); logPush(s, { k: "search", s: seat, p: a.p }, LOG_MAX); }
        else if (ask.k === "sacrifice") {
          s.alive[a.p] = false; ev(s, { k: "tgt", w: "sacrifice", from: seat, p: a.p }); logPush(s, { k: "sac", s: seat, p: a.p }, LOG_MAX);
          if (a.p === s.leader) return finish(s, CULT, "교단장이 크라켄에게 바쳐졌어요");
        } else if (ask.k === "mermaid") { s.peek[a.p] = s.disc.slice(-3).map(c => ({ ...c })); ev(s, { k: "tgt", w: "mermaid", from: seat, p: a.p }); logPush(s, { k: "mer", s: seat, p: a.p }, LOG_MAX); }
        else if (ask.k === "convert") {
          s.fac[a.p] = CULT; s.used[a.p].f = false; s.know[a.p][s.leader] = CULT; s.know[s.leader][a.p] = CULT;
          ev(s, { k: "tgt", w: "convert", from: -1, p: -1 }); logPush(s, { k: "conv" }, LOG_MAX);
        } else if (ask.k === "stash") {
          s.guns[a.p] += STASH_GUNS; ev(s, { k: "gun", p: a.p, d: STASH_GUNS }); logPush(s, { k: "gun", p: a.p, d: STASH_GUNS }, LOG_MAX);
        }
        void cap;
        return proceed(s, rng);
      }
    }
    bad();
  },
  over(s) {
    if (s.phase !== "end") return null;
    const won = p => s.fac[p] === s.win;
    const order = [...Array(s.n).keys()].sort((a, b) => won(b) - won(a) || a - b);
    return { text: `${FN[s.win]} 승리 (${s.why})`, rank: order.map(p => [p, `${FN[s.orig[p]]}${s.orig[p] !== s.fac[p] ? ", 교단원이 됨" : ""}, ${won(p) ? "이김" : "짐"}`]) };
  },
  badge(v, i) { return v.alive[i] ? `총 ${v.guns[i]}` : "탈락"; },
  bot(s, seat, rng) { return botMove(s, seat, rng); },
  css: true,
  render(el, v, me, send, ui) { renderGame(this, el, v, me, send, ui); }
};

// ───────── 봇 ─────────
const progress = (f, x, y) => f === SAILOR ? x / REACH_X : f === PIRATE ? -x / REACH_X : y / REACH_Y;
const threat = (s, my) => Math.max(0, ...[SAILOR, PIRATE, CULT].filter(f => f !== my).map(f => progress(f, s.x, s.y)));
// 이 사람이 내 편일 거라는 믿음(-1~1): 알아낸 진영이 먼저, 없으면 그 사람이 낀 항해의 카드 색으로 짐작
function trust(s, me, p) {
  if (p === me) return 1;
  const my = s.fac[me], k = s.know[me][p];
  if (k) return k === my ? 1 : k === "notsailor" && my !== SAILOR ? .1 : -.9;
  const good = GOAL_COLOR[my]; let e = 0;
  for (const h of s.hist) if (h.moved && (h.cap === p || h.lt === p || h.nav === p)) e += h.c === good ? .3 : -.55;
  return Math.tanh(e * .7) * .8;
}
function cardUtility(s, me, card) {
  let x = s.x, y = s.y; if (card.c === "B") x++; else if (card.c === "R") x--; else y++;
  const my = s.fac[me], w = x >= REACH_X ? SAILOR : x <= -REACH_X ? PIRATE : y >= REACH_Y ? CULT : null;
  if (w) return w === my ? 100 : -100;
  let u = 2 * Math.max(0, progress(my, x, y));
  for (const f of [SAILOR, PIRATE, CULT]) if (f !== my) u -= Math.max(0, progress(f, x, y));
  if (card.a === "uprising") u += my === CULT ? .4 : -.2;
  return u;
}
function botUse(s, me, rng) {
  const my = s.fac[me], id = s.chars[me], C = CHARS[id], T = p => trust(s, me, p), oth = others(s, me), unknown = oth.filter(p => !s.know[me][p]);
  if (!s.used[me].f && rng() < .5) {
    if (my === SAILOR && unknown.length) return { t: "use", w: "f", p: unknown.sort((a, b) => T(a) - T(b) + (rng() - .5) * .6)[0] };
    if (my === PIRATE) return { t: "use", w: "f" };
    if (my === CULT && s.navs >= 1) { const c = oth.filter(p => s.know[me][p] !== CULT); if (c.length) return { t: "use", w: "f", p: c.sort((a, b) => s.guns[b] - s.guns[a])[0] }; }
  }
  if (!s.used[me].c && C.on === "now" && C.phases.includes(s.phase) && rng() < .5) {
    if (id === "keyman" && unknown.length) return { t: "use", w: "c", p: unknown.sort((a, b) => T(a) - T(b) + (rng() - .5) * .6)[0] };
    if (id === "lookout" && s.hand[me]?.length === 2 && Math.max(...s.hand[me].map(c => cardUtility(s, me, c))) < .5) return { t: "use", w: "c" };
    if (s.phase === "pick" && me === s.nav) {
      const best = Math.max(...s.pool.map(c => cardUtility(s, me, c)));
      if (id === "anchor" && best < -1) return { t: "use", w: "c" };
      if (id === "redo" && best < -.4) return { t: "use", w: "c" };
    }
  }
  return null;
}
function botMove(s, me, rng) {
  const d = { delay: 900 + rng() * 1300 }, my = s.fac[me], T = p => trust(s, me, p), n = s.n;
  if (SKILL_PHASES.includes(s.phase)) { const u = botUse(s, me, rng); if (u) return { ...d, a: u }; }
  const rank = list => list.map(p => [p, T(p) + (rng() - .5) * (my === SAILOR ? .5 : .7)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  switch (s.phase) {
    case "appoint": {
      let special = false;
      const off = others(s, me).filter(p => s.off.includes(p));
      if (charReady(s, me, "admiral") && off.some(p => T(p) >= .9) && rng() < .5) special = true;
      const pool = eligibleCrew(s, special);
      let r = rank(pool);
      if (my === PIRATE && rng() < .45) { const allies = r.filter(p => T(p) >= .9); if (allies.length > 1) r = [allies[0], ...r.filter(p => !allies.includes(p)), ...allies.slice(1)]; }
      if (s.emergency) return { ...d, a: { t: "appoint", nav: r[0], c: special } };
      const dictator = charReady(s, me, "dictator") && s.navs >= 1 && (T(r[0]) + T(r[1])) / 2 > .5 && rng() < .5;
      return { ...d, a: { t: "appoint", lt: r[0], nav: r[1], c: special || dictator } };
    }
    case "mutiny": {
      const cap = s.captain, L = s.lt, N = s.nav, tt = (T(L) + T(N)) / 2, ct = T(cap), danger = threat(s, my) >= .66;
      let want = false, strong = false;
      if (my === PIRATE) {
        const q = (T(cap) >= .9 ? .5 : 0) + (T(L) >= .9 ? 1 : 0) + (T(N) >= .9 ? 1 : 0);
        want = q === 0 ? rng() < .75 : q < 1 ? rng() < .35 : false; strong = q === 0 && danger;
      } else if (my === CULT) { want = tt + .5 * ct < 0 && rng() < .6; strong = danger; }
      else { want = tt + .5 * ct < -.1 || (danger && Math.min(T(L), T(N)) < .3); strong = Math.min(T(L), T(N), ct) <= -.85; }
      let k = want ? 1 + (strong || danger ? 1 : 0) : 0;
      k = Math.min(k, s.guns[me]);
      if (k > 0 && s.guns[me] <= 1 && !danger && rng() < .5) k = 0;
      let c = false;
      const id = s.chars[me];
      if (charReady(s, me, id) && CHARS[id].on === "commit") {
        if (id === "guard") c = !want && tt > .1 && rng() < .35;
        else if (want && k > 0 && rng() < .55) c = true;
        else if (id === "gunner" && want && rng() < .4) c = true;
      }
      return { ...d, delay: 800 + rng() * 1500, a: { t: "commit", n: k, c } };
    }
    case "keep": {
      const h = s.hand[me], sc = h.map(c => cardUtility(s, me, c) + rng() * .05);
      return { ...d, a: { t: "keep", i: sc.indexOf(Math.max(...sc)) } };
    }
    case "pick": {
      const sc = s.pool.map(c => cardUtility(s, me, c) + rng() * .05), best = Math.max(...sc);
      if (best <= -50 && aliveCount(s) > MIN_ALIVE && rng() < .7) return { ...d, a: { t: "jump" } };
      return { ...d, a: { t: "pick", i: sc.indexOf(best) } };
    }
    case "target": {
      const ask = s.ask, list = ask.list, k = ask.k, unk = list.filter(p => !s.know[me][p]);
      if (k === "ritual" || k === "convert" || k === "stash") d.delay = 2500 + rng() * 3500;
      if (k === "search") return { ...d, a: { t: "target", p: my === SAILOR ? rank(unk.length ? unk : list).reverse()[0] : pick(unk.length ? unk : list, rng) } };
      if (k === "sacrifice") {
        const leader = s.know[me] && list.find(p => s.know[me][p] === CULT);
        if (my === CULT) return { ...d, a: { t: "target", p: list.includes(s.leader) && s.know[me][s.leader] === CULT ? s.leader : pick(list, rng) } };
        const safe = list.filter(p => s.know[me][p] !== CULT && p !== leader);
        return { ...d, a: { t: "target", p: rank(safe.length ? safe : list).reverse()[0] } };
      }
      if (k === "mermaid") return { ...d, a: { t: "target", p: rng() < .6 ? me : rank(list)[0] } };
      if (k === "convert") return { ...d, a: { t: "target", p: list.sort((a, b) => s.guns[b] - s.guns[a] + (rng() - .5) * 2)[0] } };
      if (k === "stash") return { ...d, a: { t: "target", p: pick(list.filter(p => s.know[me][p] === CULT).concat(list), rng) } };
      return { ...d, a: { t: "target", p: rank(list)[0] } };
    }
  }
}

// ───────── 화면 ─────────
const UI = { sceneEnd: 0, gid: -1, seenQ: 0, sig: "", pair: [], sel: null, mode: null, cflag: false, jump: false, look: null, hideMy: false, waitPool: false, handKey: "", shipKey: "", timers: [] };
const ROLE_CHIP = (v, p) => p === v.captain ? ["cap", "선장"] : p === v.lt ? ["lt", "부선장"] : p === v.nav ? ["nav", "항해사"] : null;
const ICON = {
  sailor: `<circle cx="24" cy="24" r="9" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="3" fill="currentColor"/>${[0, 45, 90, 135].map(a => `<rect x="22.5" y="3" width="3" height="42" rx="1.5" fill="currentColor" transform="rotate(${a} 24 24)"/>`).join("")}`,
  pirate: `<path d="M24 5C14 5 8 12 8 21c0 5 2 8 6 10v7h20v-7c4-2 6-5 6-10 0-9-6-16-16-16z" fill="currentColor"/><circle cx="17" cy="22" r="4.2" fill="#2a1a10"/><circle cx="31" cy="22" r="4.2" fill="#2a1a10"/><path d="M24 26l-3 6h6z" fill="#2a1a10"/>`,
  cult: `<path d="M3 24C10 12 38 12 45 24 38 36 10 36 3 24z" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="8" fill="currentColor"/><circle cx="24" cy="24" r="3.4" fill="#2a1a10"/><path d="M24 6v6M12 10l3 5M36 10l-3 5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`
};
const faceHTML = f => `<div class="kface f-${f}"><i class="kib"></i><svg class="kicon" viewBox="0 0 48 48">${ICON[f]}</svg><b>${FN[f]}</b><i class="kseal"></i></div>`;
const cardFaceHTML = c => `<b>${CN[c.c]}</b><small>${c.a ? CARD_ACT[c.a] : "무늬 없음"}</small>`;
const SHIP_SVG = `<svg viewBox="0 0 24 40"><path d="M12 1C19 10 20.5 26 17 38H7C3.500 26 5 10 12 1z" fill="#7a4a22" stroke="#3a2210" stroke-width="1.200"/><path d="M12 5c3 6 4 16 2.500 30M12 5c-3 6-4 16-2.500 30" fill="none" stroke="#a8743a" stroke-width=".8"/><path d="M6.500 15Q12 11 17.500 15L17 25H7z" fill="#f4ead2" stroke="#8a7a62" stroke-width=".8"/><rect x="11.400" y="9" width="1.200" height="22" fill="#3a2210"/></svg>`;
const CHEST_HTML = `<i class="clid"><i class="cband"></i><i class="cband r"></i></i><i class="cbody"><i class="cband"></i><i class="cband r"></i><i class="kclk"></i></i>`;
const BACK_HTML = `<i class="kbk"></i>`;

function renderGame(G, el, v, me, send, ui) {
  const n = ui.names, my = me >= 0 && v.turn.includes(me), end = v.phase === "end", alive = me >= 0 && v.alive[me];
  // 새 판이면 지난 판의 입력 상태와 연출 번호를 비운다. 처음 보는 사건만 연출한다
  if (UI.gid !== v.gid) { UI.gid = v.gid; UI.seenQ = v.seq <= 1 ? 0 : v.seq; UI.look = null; UI.handKey = ""; UI.shipKey = ""; }
  const fresh = v.evs.filter(e => e.q > UI.seenQ);
  UI.seenQ = v.seq;
  const sig = [v.phase, v.navs, v.captain, v.lt, v.nav, v.ask?.k, v.ask?.who, v.seq].join();
  if (UI.sig !== sig) { UI.sig = sig; UI.pair = []; UI.sel = null; UI.mode = null; UI.cflag = false; UI.jump = false; }
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dealing = fresh.some(e => e.k === "deal") && !calm, chesting = fresh.some(e => e.k === "chest") && !calm;
  if (dealing) UI.hideMy = true;
  if (chesting) UI.waitPool = true;

  // 눌러서 고를 수 있는 자리
  const special = UI.cflag && v.chars[me] === "admiral";
  let targets = [];
  if (my && UI.mode) targets = v.alive.map((a, p) => a && p !== me ? p : -1).filter(p => p >= 0);
  else if (my && v.phase === "appoint") targets = (special ? v.eligSpecial : v.elig) || [];
  else if (my && v.phase === "target") targets = v.ask.list;
  const chosen = v.phase === "appoint" ? UI.pair : UI.sel != null ? [UI.sel] : [];

  const who = p => esc(n[p]);
  let say;
  if (end) say = `${FN[v.win]} 승리: ${v.why}`;
  else if (v.phase === "appoint") say = my ? (v.emergency ? "항해사가 뛰어내렸어요. 새 항해사를 한 명 눌러요" : "부선장, 항해사 순서로 두 명을 눌러요") : `선장 ${who(v.captain)}${jo(who(v.captain), "이/가")} 부선장과 항해사를 정하는 중`;
  else if (v.phase === "mutiny") say = me >= 0 && v.committed.includes(me) ? "총을 냈어요. 다른 사람을 기다려요" : v.captain === me ? "반란이 있는지 모두가 총을 내는 중이에요" : "반란: 총을 몰래 내요. 많이 낸 사람이 새 선장이 돼요";
  else if (v.phase === "keep") say = v.hand ? "항로 카드 한 장만 남겨요. 나머지는 버려요" : "선장과 부선장이 항로 카드를 고르는 중";
  else if (v.phase === "pick") say = v.pool ? "항해사: 카드 하나로 항로를 정해요" : `항해사 ${who(v.nav)}${jo(who(v.nav), "이/가")} 항로를 정하는 중`;
  else if (v.phase === "target") {
    const k = v.ask.k, w = v.ask.who;
    say = my ? { search: "선실을 뒤질 사람을 눌러요", sacrifice: "크라켄에게 바칠 사람을 눌러요", mermaid: "버린 카드를 볼 사람을 눌러요", convert: "교단에 들일 사람을 눌러요", stash: "총 2자루를 줄 사람을 눌러요", tie: "새 선장을 눌러요" }[k]
      : { search: "선장이 선실을 뒤질 사람을 고르는 중", sacrifice: "선장이 제물을 고르는 중", mermaid: "선장이 인어에게 물을 사람을 고르는 중", ritual: "교단 의식이 치러지는 중", tie: `${who(w)}${jo(who(w), "이/가")} 새 선장을 고르는 중` }[k] || "고르는 중";
  } else say = "";

  // 남 자리
  const lm = v.lastMut && v.lastMut.at === v.navs && v.phase !== "mutiny" ? v.lastMut : null;
  const chip = (cls, t) => `<i class="kchip ${cls}">${t}</i>`;
  const seat = p => {
    if (end) return `<span class="krow">${chip("k-" + v.fac[p], FN[v.fac[p]])}</span><span class="krow">${chip("ch", CHARS[v.chars[p]].name)}</span>`;
    if (!v.alive[p]) return `<span class="krow">${chip("dead", "탈락")}</span>`;
    const r = ROLE_CHIP(v, p), k = v.know[p];
    return `<span class="krow">${chip("gun", `총${v.guns[p]}`)}${r ? chip("r-" + r[0], r[1]) : ""}${v.off.includes(p) && !r ? chip("off", "휴식") : ""}</span>
      <span class="krow">${chip("ch" + (v.used[p] ? " used" : ""), CHARS[v.chars[p]].name)}${k ? chip("k-" + k, KNOW_NAME[k]) : ""}${lm && p in lm.eff ? chip("mt", `낸 ${lm.eff[p]}`) : ""}</span>`;
  };
  const rimHtml = rim(v, me, ui, seat).replace('class="rim"', `class="rim${v.n > 6 ? " many" : ""}"`);

  // 바다 판: 가로 x -2~2, 세로 y 0~3
  const cols = REACH_X * 2 + 1, rows = REACH_Y + 1;
  let cells = "";
  for (let yy = REACH_Y; yy >= 0; yy--) for (let xx = -REACH_X; xx <= REACH_X; xx++) {
    const goal = yy === REACH_Y ? "n" : xx === REACH_X ? "e" : xx === -REACH_X ? "w" : "", evk = v.events[`${xx},${yy}`];
    cells += `<i class="kcell ${goal}${v.trail.some(t => t[0] === xx && t[1] === yy) ? " trail" : ""}" style="grid-column:${xx + REACH_X + 1};grid-row:${REACH_Y - yy + 1}">${evk ? `<em class="kev ${evk}">${evk === "search" ? "수색" : "제물"}</em>` : ""}</i>`;
  }
  const dir = (a, b) => !a || !b ? [0, 1] : [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
  const head = d => d[0] > 0 ? 90 : d[0] < 0 ? -90 : 0;
  const tl = v.trail, curHead = head(dir(tl[tl.length - 2], tl[tl.length - 1])), prevHead = head(dir(tl[tl.length - 3], tl[tl.length - 2]));
  const board = `<div class="kboard" style="--cols:${cols};--rows:${rows}">${cells}
    <b class="klab w" style="grid-column:1;grid-row:2/4">버뮤다 해역</b><b class="klab e" style="grid-column:${cols};grid-row:2/4">본토 항구</b><b class="klab n" style="grid-column:2/${cols};grid-row:1">크라켄 둥지</b>
    <span class="kship${end && v.win !== SAILOR && Date.now() > UI.sceneEnd ? " gone" : ""}" style="grid-column:${v.x + REACH_X + 1};grid-row:${REACH_Y - v.y + 1}"><span class="kship-bob" style="animation-delay:-${Date.now() % 2600}ms"><span class="kship-hull" style="transform:rotate(${curHead}deg)">${SHIP_SVG}</span></span></span></div>`;

  // 안내 두 줄
  let look = "";
  if (UI.look != null && UI.look !== me) look = `${who(UI.look)}: ${CHARS[v.chars[UI.look]].name}${v.used[UI.look] ? "(썼어요)" : ""}, ${CHARS[v.chars[UI.look]].text}. 선장 때 낸 카드 ${v.res[UI.look].map(c => CN[c]).join(" ") || "없음"}`;
  else look = `선장 ${who(v.captain)}${jo(who(v.captain), "이/가")} 낸 카드: ${v.res[v.captain].map(c => CN[c]).join(" ") || "아직 없어요"}. 자리를 누르면 카드를 봐요`;
  look = v.canMutiny ? look : `총이 모자라 더는 반란이 안 돼요. ${look}`;
  const info = `<p class="kinfo"><b>반란: 선장 뺀 모두가 낸 총이 ${v.thresh}자루 이상이면 선장이 바뀌어요</b><span>${look}</span></p>`;

  // 아래 조작 칸
  const fpw = me >= 0 ? FPOW[v.myFac] : null, C = me >= 0 ? CHARS[v.chars[me]] : null;
  const canSkill = my && alive && SKILL_PHASES.includes(v.phase);
  let skills = "";
  if (canSkill && C && !v.used[me]) {
    if ((C.on === "commit" && v.phase === "mutiny") || (C.on === "appoint" && v.phase === "appoint")) skills += `<button class="ksk${UI.cflag ? " on" : ""}" data-sk="flag">${C.name} ${UI.cflag ? "같이 써요" : "쓸래요"}</button>`;
    if (C.on === "now" && C.phases.includes(v.phase) && (v.phase !== "keep" || v.hand?.length === 2) && (!["redo", "anchor"].includes(v.chars[me]) || v.pool)) skills += `<button class="ksk${UI.mode === "c" ? " on" : ""}" data-sk="c">${C.name}</button>`;
  }
  if (canSkill && fpw && !v.fUsed) skills += `<button class="ksk kfac${UI.mode === "f" ? " on" : ""}" data-sk="f">${fpw.name}</button>`;
  const cardBtn = (c, i) => `<button class="kcard c-${c.c}${UI.waitPool && v.pool ? " kwait" : ""}" data-i="${i}" style="--i:${i}">${cardFaceHTML(c)}</button>`;
  const handKey = v.phase + v.navs + v.captain + (v.hand ? v.hand.length : 0);
  const handNew = UI.handKey !== handKey && !calm; UI.handKey = handKey;
  let acts = "", row2 = "";
  if (end) acts = `<p class="kwait2">${esc(v.why)}. 아래 기록에서 진행을 볼 수 있어요</p>`;
  else if (my && UI.mode) acts = `<p class="kwait2">${UI.mode === "c" ? C.name : fpw.name}: 대상을 눌러요</p><button class="ghost kx">취소</button>`;
  else if (my && v.phase === "appoint") {
    const need = v.emergency ? 1 : 2, nm = i => UI.pair[i] != null ? who(UI.pair[i]) : "-";
    acts = `<div class="kpins">${v.emergency ? `<span><small>항해사</small>${nm(0)}</span>` : `<span><small>부선장</small>${nm(0)}</span><span><small>항해사</small>${nm(1)}</span>`}</div><button class="go kgo" ${UI.pair.length === need ? "" : "disabled"}>이대로 정해요</button>`;
  } else if (v.phase === "mutiny" && me >= 0 && alive && me !== v.captain && !v.committed.includes(me)) {
    acts = `<span class="kgl">내 총 ${v.guns[me]}자루. 몇 자루 낼까요</span><div class="kguns">${Array.from({ length: Math.min(v.guns[me], 5) + 1 }, (_, i) => `<button class="kgun" data-n="${i}">${i}</button>`).join("")}</div>`;
  } else if (v.phase === "keep" && v.hand) acts = `<div class="khand${handNew ? " fresh" : ""}">${v.hand.map(cardBtn).join("")}</div>`;
  else if (v.phase === "pick" && v.pool) acts = `<div class="khand${handNew ? " fresh" : ""}">${v.pool.map(cardBtn).join("")}</div><button class="ghost kjump${UI.jump ? " on" : ""}" ${aliveCount2(v) > MIN_ALIVE ? "" : "disabled"}>${UI.jump ? "정말 뛰어내려요?" : "뛰어내려요"}</button>`;
  else if (my && v.phase === "target") acts = `<button class="go kgo" ${UI.sel != null ? "" : "disabled"}>${UI.sel != null ? who(UI.sel) + jo(who(UI.sel), "을/를") + " 골라요" : "사람을 눌러요"}</button>`;
  else {
    const st = v.phase === "mutiny" ? `총을 낸 사람 ${v.committed.length}명` : v.phase === "keep" ? `카드를 남긴 사람 ${2 - v.handN}/2` : v.phase === "appoint" ? "선장이 정하는 중" : "기다려요";
    acts = `<p class="kwait2">${st}</p>`;
  }
  if (skills) row2 = `<div class="kskills">${skills}</div>`;
  const kacts = `<div class="kacts"><div class="krow2">${acts}</div>${row2}</div>`;

  // 내 자리
  const f = v.myFac;
  const mine = me >= 0 && alive && f ? `<div class="myseat krmy" style="--s:${SEAT[me]}">
      <span class="kfc f-${f}${UI.hideMy ? " down" : ""}">${faceHTML(f)}<i class="kbk"></i></span>
      <div class="kt"><b>${who(me)}${ROLE_CHIP(v, me) ? " (" + ROLE_CHIP(v, me)[1] + ")" : ""}${v.off.includes(me) ? " (휴식)" : ""}</b>
      <span>${GOAL_TEXT[f]}</span><span>${C.name}${v.used[me] ? "(썼어요)" : ""}: ${C.text}</span><span>${fpw.name}${v.fUsed ? "(썼어요)" : ""}: ${fpw.text}</span>
      ${v.peek ? `<span class="kpeek">인어가 보여 준 버린 카드: ${v.peek.map(c => CN[c.c]).join(", ") || "없음"}</span>` : ""}</div></div>`
    : me >= 0 && !alive ? `<div class="myseat krmy dead"><div class="kt"><b>탈락했어요</b><span>${FN[v.myFac]}, ${GOAL_TEXT[v.myFac]}. 편이 이기면 같이 이겨요</span></div></div>` : "";

  el.innerHTML = `<div class="krakent">
    <p class="say">${say}<small>항해 ${v.navs}번째</small></p>
    ${rimHtml}
    <div class="kmid mid"><div class="kbw">${board}</div>${info}</div>
    ${kacts}${mine}
    <ol class="log">${v.log.map(x => `<li>${line(x, n)}</li>`).join("")}</ol>
  </div>`;

  // 눌림 연결
  const re = () => G.render(el, v, me, send, ui);
  el.querySelectorAll(".rim .tseat").forEach(t => {
    const p = +t.dataset.p;
    if (!v.alive[p]) t.classList.add("dead");
    if (chosen.includes(p)) t.classList.add("in");
    if (targets.includes(p)) {
      t.classList.add("tgt");
      t.onclick = () => {
        if (UI.mode) { const w = UI.mode; UI.mode = null; return send({ t: "use", w, p }); }
        if (v.phase === "appoint") { const i = UI.pair.indexOf(p); if (i >= 0) UI.pair.splice(i, 1); else if (UI.pair.length < (v.emergency ? 1 : 2)) UI.pair.push(p); }
        else UI.sel = UI.sel === p ? null : p;
        re();
      };
    } else t.onclick = () => { UI.look = UI.look === p ? null : p; re(); };
  });
  el.querySelector(".kx")?.addEventListener("click", () => { UI.mode = null; re(); });
  el.querySelectorAll("[data-sk]").forEach(b => b.onclick = () => {
    const k = b.dataset.sk;
    if (k === "flag") { UI.cflag = !UI.cflag; return re(); }
    if (k === "f" && v.myFac === PIRATE) return send({ t: "use", w: "f" });
    if (k === "c" && !CHARS[v.chars[me]].target) return send({ t: "use", w: "c" });
    UI.mode = UI.mode === k ? null : k; re();
  });
  el.querySelector(".kgo")?.addEventListener("click", () => {
    if (v.phase === "appoint") send(v.emergency ? { t: "appoint", nav: UI.pair[0], c: UI.cflag } : { t: "appoint", lt: UI.pair[0], nav: UI.pair[1], c: UI.cflag });
    else send({ t: "target", p: UI.sel });
  });
  el.querySelectorAll(".kgun").forEach(b => b.onclick = () => send({ t: "commit", n: +b.dataset.n, c: UI.cflag }));
  el.querySelectorAll(".kcard").forEach(b => b.onclick = () => { if (b.classList.contains("kwait")) return; send({ t: v.phase === "keep" ? "keep" : "pick", i: +b.dataset.i }); });
  el.querySelector(".kjump")?.addEventListener("click", () => { if (!UI.jump) { UI.jump = true; return re(); } send({ t: "jump" }); });
  if (UI.hideMy && !dealing) { /* 배분 연출이 끝나기 전 다시 그려도 카드는 뒷면으로 둔다 */ }
  if (UI.waitPool && !chesting) { /* 상자 연출이 끝나기 전 다시 그려도 카드는 숨긴다 */ }

  if (fresh.length) playEvents(el, v, me, fresh, ui, calm);
}
const aliveCount2 = v => v.alive.filter(Boolean).length;

function line(x, n) {
  const N = p => nameB(n, p), B = p => esc(n[p]);
  switch (x.k) {
    case "app": return `${N(x.cap)}의 지명: 부선장 ${B(x.lt)}, 항해사 ${B(x.nav)}`;
    case "mut": return `반란 ${x.ok ? "성공" : "실패"}: 총 ${x.total}자루(문턱 ${x.need})`;
    case "bound": return `${N(x.p)}${jo(B(x.p), "은/는")} 묶여서 총을 못 냈어요`;
    case "boss": return `새 선장 ${N(x.p)}${x.why === "drunk" ? " (만취로 넘어감)" : ""}`;
    case "nav": return `${x.n}번째 항해: ${CN[x.c]} 카드${x.a ? `(${CARD_ACT[x.a]})` : ""}, ${x.moved ? { B: "동쪽으로 한 칸", R: "서쪽으로 한 칸", Y: "북쪽으로 한 칸" }[x.c] : "닻을 내려 배가 멈췄어요"}`;
    case "search": return `${N(x.s)}${jo(B(x.s), "이/가")} ${B(x.p)}의 선실을 뒤졌어요`;
    case "sac": return `${N(x.s)}${jo(B(x.s), "이/가")} ${B(x.p)}${jo(B(x.p), "을/를")} 크라켄에게 바쳤어요`;
    case "mer": return `${B(x.p)}${jo(B(x.p), "이/가")} 버린 카드를 몰래 봤어요`;
    case "ritual": return `교단 의식: ${RITUAL_NAME[x.r]}`;
    case "conv": return "누군가 교단에 들어갔어요";
    case "gun": return `${N(x.p)}의 총이 ${x.d > 0 ? "+" : ""}${x.d}`;
    case "char": return `${N(x.s)}${jo(B(x.s), "이/가")} ${CHARS[x.id].name} 능력을 썼어요`;
    case "jump": return `${N(x.p)}${jo(B(x.p), "이/가")} 배에서 뛰어내렸어요`;
    case "skip": return x.t;
  }
  return "";
}

// ───────── 연출 ─────────
// 모든 움직임은 transform, opacity만 쓴다. 연출 조각은 #krfx 층에 올라가서 render가 다시 불려도 끊기지 않는다.
const EASE_OUT = "cubic-bezier(.2,.8,.2,1)", EASE_SOFT = "cubic-bezier(.4,0,.2,1)", EASE_IN = "cubic-bezier(.5,0,.9,.4)";
const easeOutBack = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const layer = () => { let L = document.getElementById("krfx"); if (!L) { L = document.createElement("div"); L.id = "krfx"; document.body.appendChild(L); } return L; };
const ctr = r => [r.left + r.width / 2, r.top + r.height / 2];
const later = (ms, fn) => setTimeout(fn, ms);
function put(cls, html, [cx, cy], w, h) {
  const e = document.createElement("div");
  e.className = "fx " + cls; e.style.cssText = `width:${w}px;height:${h}px;left:${cx - w / 2}px;top:${cy - h / 2}px`; e.innerHTML = html;
  layer().appendChild(e); return e;
}
function go(e, kf, opt = {}) {
  const a = e.animate(kf, { fill: "both", easing: EASE_OUT, ...opt });
  if (!opt.keep) a.finished.then(() => e.remove(), () => e.remove());
  return a;
}
// 포물선: 도착까지 점 14개를 직접 계산해 이어 붙인다. lift는 위로 솟는 높이, ease가 오버슈트를 준다
function arc(dx, dy, o = {}) {
  const N = 14, ease = o.ease || easeOutCubic, out = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, k = ease(t), s = (o.s0 ?? 1) + ((o.s1 ?? 1) - (o.s0 ?? 1)) * k;
    out.push({ transform: `translate(${dx * k}px,${dy * k - (o.lift || 0) * 4 * t * (1 - t)}px) rotate(${(o.rot0 || 0) + ((o.rot || 0) - (o.rot0 || 0)) * k}deg) scale(${s})`, offset: t, opacity: o.fade && i === N ? 0 : 1, easing: "linear" });
  }
  return out;
}
function flipCard(front, frontCls, w, h, pos, cls = "") {
  const e = put("fxflip " + cls, `<span class="kfl"><span class="fb"><i class="kbk"></i></span><span class="ff ${frontCls}">${front}</span></span>`, pos, w, h);
  return e;
}
const flipKf = (from = 0, to = 180) => [{ transform: `perspective(500px) rotateY(${from}deg) scale(1)` }, { transform: `perspective(500px) rotateY(${(from + to) / 2}deg) scale(1.12)`, offset: .5 }, { transform: `perspective(500px) rotateY(${to}deg) scale(1)` }];
const seatPos = (root, p, me) => ctr((root.querySelector(`.tseat[data-p="${p}"]`) || root.querySelector(".krmy .kfc") || root.querySelector(".krmy") || root).getBoundingClientRect());
function cellPos(root, x, y) {
  const r = root.querySelector(".kboard").getBoundingClientRect(), cw = r.width / (REACH_X * 2 + 1), ch = r.height / (REACH_Y + 1);
  return [r.left + (x + REACH_X + .5) * cw, r.top + (REACH_Y - y + .5) * ch, cw, ch];
}
function shake(root, delay = 0) {
  root.animate([{ transform: "translate(0,0)" }, { transform: "translate(-8px,3px) rotate(-.4deg)", offset: .14 }, { transform: "translate(7px,-4px) rotate(.4deg)", offset: .32 }, { transform: "translate(-5px,2px)", offset: .52 }, { transform: "translate(3px,-1px)", offset: .74 }, { transform: "translate(0,0)" }], { duration: 440, delay, easing: "ease-out" });
}
const rings = (pos, delay, k = 3, size = 36) => { for (let i = 0; i < k; i++) { const e = put("fxring", "", pos, size, size); go(e, [{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(.9)", opacity: .7, offset: .25 }, { transform: "scale(2.4)", opacity: 0 }], { duration: 760, delay: delay + i * 120 }); } };

// 연출 길이(ms). 같이 온 사건은 앞 연출이 끝나 갈 즈음 이어서 시작한다
const FX_MS = { deal: 1850, app: 1000, skill: 1300, rit: 1100, tgt: 1000, gun: 700, jump: 900, boss: 1650, chest: 1750, nav: 1900, fin: 1700 };
const mutMs = e => 220 + Object.keys(e.eff).length * 68 + 710 + 900;
const fxMs = e => e.k === "mut" ? mutMs(e) : e.k === "skill" && e.id === "flag" ? 0 : FX_MS[e.k] || 0;
function playEvents(root, v, me, fresh, ui, calm) {
  let t = 0;
  for (const e of fresh) {
    const fn = FX[e.k];
    if (!fn) continue;
    if (calm) { fxCalm(root, v, e); continue; }
    if (e.k === "fin") UI.sceneEnd = Date.now() + t + 1900;
    if (t === 0) fn(root, v, e, me, ui); else later(t, () => fn(root, v, e, me, ui));
    t += Math.max(0, fxMs(e) - 120);
  }
  // 끝 상자는 끝 장면이 끝난 뒤에 나온다(상자는 render가 끝난 다음에 붙는다)
  if (v.phase === "end" && !calm && fresh.length) later(40, () => { const box = document.querySelector(".endbox"); if (box) box.animate([{ opacity: 0 }, { opacity: 0, offset: .99 }, { opacity: 1 }], { duration: Math.max(300, t + 200), easing: "linear" }); });
}
// 움직임 줄이기: 자리를 옮기는 연출만 짧게 하고 나머지는 건너뛴다
function fxCalm(root, v, e, me) {
  if (e.k === "nav") { UI.waitPool = false; document.querySelectorAll(".kwait").forEach(x => x.classList.remove("kwait")); }
  if (e.k === "deal") { UI.hideMy = false; root.querySelector(".kfc")?.classList.remove("down"); }
  if (e.k === "chest") { UI.waitPool = false; root.querySelectorAll(".kwait").forEach(x => x.classList.remove("kwait")); }
  return 0;
}

const FX = {
  // 진영 나누기: 덱에서 카드가 각자 자리로, 내 카드는 가운데서 뒤집힌 뒤 내 자리로
  deal(root, v, e, me) {
    const [bx, by] = ctr(root.querySelector(".kboard").getBoundingClientRect()), [sx, sy] = ctr(root.getBoundingClientRect());
    const pile = put("fxpile", `<i class="kbk"></i><i class="kbk"></i><i class="kbk"></i>`, [bx, by], 30, 42);
    go(pile, [{ transform: "scale(.4)", opacity: 0 }, { transform: "scale(1.1)", opacity: 1, offset: .5 }, { transform: "scale(1)" }], { duration: 260, keep: true });
    const order = [...Array(v.n).keys()].filter(p => p !== me), last = order.length * 48 + 420;
    later(last + 40, () => pile.remove());
    order.forEach((p, i) => {
      const [tx, ty] = seatPos(root, p, me), c = put("fxcard", `<i class="kbk"></i>`, [bx, by], 30, 42);
      go(c, arc(tx - bx, ty - by, { lift: 46, rot: (i % 2 ? 1 : -1) * 8, s0: .9, s1: .7, ease: easeOutBack, fade: false }), { duration: 420, delay: 160 + i * 48, keep: true }).finished.then(() => go(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 160 }), () => c.remove());
    });
    if (me < 0) { UI.hideMy = false; return last + 200; }
    const f = v.myFac, big = flipCard(faceHTML(f), "", 132, 184, [sx, sy - 20], "big");
    go(big, [{ transform: `translate(${bx - sx}px,${by - sy + 20}px) scale(.23) rotate(-10deg)`, opacity: 1 }, { transform: "translate(0,-14px) scale(1.08) rotate(3deg)", offset: .72 }, { transform: "translate(0,0) scale(1) rotate(0)" }], { duration: 420, keep: true, easing: EASE_OUT });
    const fl = big.querySelector(".kfl");
    go(fl, flipKf(0, 180), { duration: 460, delay: 520, keep: true, easing: "cubic-bezier(.3,.7,.3,1)" });
    const seal = big.querySelector(".kseal");
    go(seal, [{ transform: "scale(2.4)", opacity: 0 }, { transform: "scale(.9)", opacity: 1, offset: .62 }, { transform: "scale(1)" }], { duration: 300, delay: 900, keep: true, easing: EASE_OUT });
    later(1500, () => {
      const dest = root.querySelector(".krmy .kfc");
      const [dx, dy] = dest ? ctr(dest.getBoundingClientRect()) : [sx, sy + 300];
      go(big, [{ transform: "translate(0,0) scale(1)" }, { transform: `translate(${(dx - sx) * .96}px,${dy - sy + 20 - 8}px) scale(.3)`, offset: .8 }, { transform: `translate(${dx - sx}px,${dy - sy + 20}px) scale(.27)` }], { duration: 340, easing: "cubic-bezier(.5,0,.3,1)" });
      later(300, () => { UI.hideMy = false; document.querySelectorAll(".krmy .kfc").forEach(x => { x.classList.remove("down"); x.animate([{ transform: "scale(1.2)" }, { transform: "scale(.96)", offset: .6 }, { transform: "scale(1)" }], { duration: 260 }); }); });
    });
    return 1850;
  },
  // 지명: 놋쇠 핀이 선장 자리에서 날아가 앉는다
  app(root, v, e, me) {
    const from = seatPos(root, e.cap, me);
    [[e.lt, "부"], [e.nav, "항"]].forEach(([p, ch], i) => {
      if (p < 0) return;
      const [tx, ty] = seatPos(root, p, me), pin = put("fxpin", `<b>${ch}</b>`, from, 26, 26);
      go(pin, arc(tx - from[0], ty - from[1] - 14, { lift: 54, rot: 360, ease: easeOutBack, s0: .5, s1: 1 }), { duration: 520, delay: i * 90, keep: true }).finished.then(() => {
        go(pin, [{ transform: `translate(${tx - from[0]}px,${ty - from[1] - 14}px) scale(1,1)` }, { transform: `translate(${tx - from[0]}px,${ty - from[1] - 10}px) scale(1.25,.7)`, offset: .3 }, { transform: `translate(${tx - from[0]}px,${ty - from[1] - 22}px) scale(.9,1.1)`, offset: .62 }, { transform: `translate(${tx - from[0]}px,${ty - from[1] - 14}px) scale(1,1)` }], { duration: 320, easing: EASE_OUT });
        later(240, () => go(pin, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }));
      }, () => {});
      later(500 + i * 90, () => rings([tx, ty], 0, 1, 30));
    });
    return 1000;
  },
  // 능력 카드: 자리에서 들려 올라 가운데로 커졌다가 제자리로 돌아간다
  skill(root, v, e, me) {
    if (e.id === "flag") return 0;
    const from = seatPos(root, e.s, me), [cx, cy] = ctr(root.getBoundingClientRect());
    const c = put("fxcard big paper", `<b>${CHARS[e.id].name}</b><small>능력 사용</small>`, from, 54, 74);
    const dx = cx - from[0], dy = cy - from[1] - 40;
    go(c, [{ transform: "translate(0,0) scale(1)", opacity: 0 }, { transform: "translate(0,5px) scale(.94)", opacity: 1, offset: .12 }, { transform: `translate(${dx * .6}px,${dy * .6 - 30}px) scale(2)`, offset: .4 }, { transform: `translate(${dx}px,${dy}px) scale(2.5) rotate(-2deg)`, offset: .52 }, { transform: `translate(${dx}px,${dy - 4}px) scale(2.45) rotate(1deg)`, offset: .74 }, { transform: `translate(${dx * .4}px,${dy * .4}px) scale(1.2)`, offset: .92, opacity: .9 }, { transform: "translate(0,0) scale(.6)", opacity: 0 }], { duration: 1300, easing: "ease-out" });
    return 1300;
  },
  rit(root, v, e) {
    const [cx, cy] = ctr(root.querySelector(".kboard").getBoundingClientRect());
    const c = put("fxcard big dark", `<b>${RITUAL_NAME[e.r]}</b><small>교단 의식</small>`, [cx, cy], 54, 74);
    go(c, [{ transform: "scale(.4) rotate(-14deg) translateY(40px)", opacity: 0 }, { transform: "scale(2.5) rotate(4deg)", opacity: 1, offset: .35 }, { transform: "scale(2.4) rotate(-2deg)", offset: .75 }, { transform: "scale(.6) translateY(-30px)", opacity: 0 }], { duration: 1100 });
    return 1100;
  },
  tgt(root, v, e, me) {
    if (e.w === "convert") { const [cx, cy] = ctr(root.querySelector(".kboard").getBoundingClientRect()); rings([cx, cy], 0, 2, 50); return 500; }
    const from = seatPos(root, e.from, me), to = seatPos(root, e.p, me), lbl = { search: "수", sacrifice: "제", mermaid: "인" }[e.w];
    const pin = put("fxpin dark", `<b>${lbl}</b>`, from, 28, 28);
    go(pin, arc(to[0] - from[0], to[1] - from[1], { lift: 50, rot: 300, ease: easeOutBack, s0: .6, s1: 1 }), { duration: 520, keep: true }).finished.then(() => go(pin, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }), () => {});
    later(480, () => { rings(to, 0, 2, 34); if (e.w === "sacrifice") tentacleAt(to, 0, 900); });
    return e.w === "sacrifice" ? 1100 : 800;
  },
  gun(root, v, e, me) {
    const p = seatPos(root, e.p, me);
    for (let i = 0; i < Math.min(3, Math.abs(e.d)); i++) {
      const c = put("fxbullet", "", p, 14, 14);
      go(c, e.d > 0
        ? [{ transform: "translate(0,0) scale(.4)", opacity: 0 }, { transform: `translate(${(i - 1) * 16}px,-34px) scale(1.1)`, opacity: 1, offset: .4 }, { transform: `translate(${(i - 1) * 22}px,-12px) scale(1)`, offset: .72 }, { transform: `translate(${(i - 1) * 22}px,-18px) scale(1)`, offset: .84 }, { transform: `translate(${(i - 1) * 22}px,-12px) scale(.8)`, opacity: 0 }]
        : [{ transform: "translate(0,-10px) scale(1)", opacity: 1 }, { transform: `translate(${(i - 1) * 18}px,-30px) scale(1.1)`, offset: .3 }, { transform: `translate(${(i - 1) * 26}px,30px) scale(.4)`, opacity: 0 }], { duration: 650, delay: i * 70, easing: EASE_OUT });
    }
    return 700;
  },
  jump(root, v, e, me) { const p = seatPos(root, e.p, me); rings(p, 120, 3, 40); const d = put("fxpin dark", "<b>풍</b>", [p[0], p[1] - 40], 26, 26); go(d, [{ transform: "translateY(0) scale(1)", opacity: 1 }, { transform: "translateY(60px) scale(.5) rotate(200deg)", opacity: 0 }], { duration: 520, easing: EASE_IN }); return 900; },
  // 반란: 총 카드가 한꺼번에 뒤집히고, 성공이면 화면이 흔들리며 쓸려 가고 실패면 옆으로 쓸려 나간다
  mut(root, v, e, me) {
    const ps = Object.keys(e.eff).map(Number), [bx, by] = ctr(root.querySelector(".kboard").getBoundingClientRect()), cards = [];
    ps.forEach((p, i) => {
      const pos = seatPos(root, p, me), c = flipCard(`<b>${e.eff[p]}</b>`, "gunface", 30, 42, [pos[0], pos[1] - 8]);
      cards.push([c, pos]);
      go(c, [{ transform: "translateY(10px) scale(.4)", opacity: 0 }, { transform: "translateY(-10px) scale(1.15)", opacity: 1, offset: .6 }, { transform: "translateY(0) scale(1)" }], { duration: 300, delay: i * 40, keep: true });
      go(c.querySelector(".kfl"), flipKf(0, 180), { duration: 380, delay: 220 + i * 40, keep: true, easing: "cubic-bezier(.3,.7,.3,1)" });
    });
    const sweep = 220 + ps.length * 40 + 380 + 330;
    cards.forEach(([c, pos], i) => later(sweep + i * 28, () => {
      if (e.ok) go(c, [{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${(bx - pos[0]) * .5}px,${(by - pos[1]) * .5 - 24}px) scale(1.1)`, offset: .5 }, { transform: `translate(${bx - pos[0]}px,${by - pos[1]}px) scale(.5)`, opacity: 0 }], { duration: 380, easing: EASE_SOFT });
      else go(c, [{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: `translate(${innerWidth * .65}px,${-30 - (i % 3) * 14}px) rotate(${40 + i * 6}deg)`, opacity: 0 }], { duration: 420, easing: EASE_IN });
    }));
    const end = sweep + ps.length * 28 + 380;
    later(end - 120, () => {
      const plaque = put("fxplaque" + (e.ok ? " ok" : " no"), `<b>${e.ok ? "반란 성공" : "반란 실패"}</b><small>총 ${e.total}자루 / 문턱 ${e.need}</small>`, [bx, by], 150, 54);
      go(plaque, [{ transform: "scale(1.8) rotate(-8deg)", opacity: 0 }, { transform: "scale(.94) rotate(-3deg)", opacity: 1, offset: .45 }, { transform: "scale(1) rotate(-3deg)", offset: .6 }, { transform: "scale(1) rotate(-3deg)", opacity: 1, offset: .86 }, { transform: "scale(.9) rotate(-3deg)", opacity: 0 }], { duration: 1000 });
      if (e.ok) shake(root);
    });
    return end + 900;
  },
  // 선장 깃발이 찢겨 내려가고 새 선장에게 날아가 앉는다
  boss(root, v, e, me) {
    const a = seatPos(root, e.from, me), b = seatPos(root, e.to, me);
    const flag = put("fxflag", `<i class="fpole"></i><i class="fl2"></i><i class="fr2"></i>`, [a[0], a[1] - 8], 34, 40);
    go(flag, [{ transform: "scale(.4) translateY(10px)", opacity: 0 }, { transform: "scale(1.1)", opacity: 1, offset: .4 }, { transform: "scale(1)" }], { duration: 200, keep: true });
    go(flag.querySelector(".fl2"), [{ transform: "rotate(0) translate(0,0)", opacity: 1 }, { transform: "rotate(-6deg) translate(-1px,1px)", offset: .2 }, { transform: "rotate(-52deg) translate(-12px,40px)", opacity: 0 }], { duration: 640, delay: 220, easing: EASE_IN, keep: true });
    go(flag.querySelector(".fr2"), [{ transform: "rotate(0) translate(0,0)", opacity: 1 }, { transform: "rotate(5deg) translate(1px,1px)", offset: .25 }, { transform: "rotate(38deg) translate(10px,46px)", opacity: 0 }], { duration: 700, delay: 280, easing: EASE_IN, keep: true });
    go(flag.querySelector(".fpole"), [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 700, keep: true });
    later(1000, () => flag.remove());
    const nf = put("fxflag whole", `<i class="fpole"></i><i class="kfw"></i>`, a, 34, 40);
    go(nf, arc(b[0] - a[0], b[1] - a[1] - 8, { lift: 90, rot0: -40, rot: 0, s0: .7, s1: 1, ease: easeOutBack }), { duration: 620, delay: 640, keep: true }).finished.then(() => {
      go(nf, [{ transform: `translate(${b[0] - a[0]}px,${b[1] - a[1] - 8}px) rotate(0) scale(1)` }, { transform: `translate(${b[0] - a[0]}px,${b[1] - a[1] - 8}px) rotate(-9deg) scale(1.15)`, offset: .35 }, { transform: `translate(${b[0] - a[0]}px,${b[1] - a[1] - 8}px) rotate(4deg) scale(.97)`, offset: .7 }, { transform: `translate(${b[0] - a[0]}px,${b[1] - a[1] - 8}px) rotate(0) scale(1)` }], { duration: 360, keep: true });
      rings(b, 0, 2, 34);
      later(700, () => go(nf, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }));
    }, () => {});
    return 1650;
  },
  // 항로 카드 상자: 떠올라 열리고, 흔들린 뒤 카드가 포물선으로 튀어나온다
  chest(root, v, e, me) {
    const [bx, by] = ctr(root.querySelector(".kboard").getBoundingClientRect());
    const sh = put("fxsh", "", [bx, by + 44], 110, 22), ch = put("fxchest", CHEST_HTML, [bx, by], 104, 84);
    go(sh, [{ transform: "scaleX(.5)", opacity: .55 }, { transform: "scaleX(1.25)", opacity: .26, offset: .7 }, { transform: "scaleX(1)", opacity: .32 }], { duration: 420, keep: true });
    go(ch, [{ transform: "translateY(80px) scale(.5)", opacity: 0 }, { transform: "translateY(-12px) scale(1.07)", opacity: 1, offset: .66 }, { transform: "translateY(0) scale(1)" }], { duration: 420, keep: true });
    go(ch, [{ transform: "translateY(0) scale(1,1)" }, { transform: "translateY(3px) scale(1.08,.88)", offset: .38 }, { transform: "translateY(-18px) scale(.96,1.08)", offset: .72 }, { transform: "translateY(0) scale(1,1)" }], { duration: 330, delay: 430, keep: true, composite: "replace" });
    go(ch, [0, -7, 6, -5, 4, -2, 0].map((r, i, a) => ({ transform: `translateX(${r * .6}px) rotate(${r}deg)`, offset: i / (a.length - 1) })), { duration: 380, delay: 770, keep: true, easing: "ease-in-out" });
    go(ch.querySelector(".clid"), [{ transform: "perspective(300px) rotateX(0)" }, { transform: "perspective(300px) rotateX(-128deg)", offset: .7 }, { transform: "perspective(300px) rotateX(-112deg)" }], { duration: 260, delay: 1010, keep: true });
    const navCards = [...root.querySelectorAll(".kwait")], to = navCards.length ? navCards.map(c => ctr(c.getBoundingClientRect())) : null, nv = seatPos(root, e.nav, me);
    for (let i = 0; i < e.n; i++) {
      const tp = to ? to[i] : [nv[0] + (i - (e.n - 1) / 2) * 18, nv[1] + 20], w = navCards[i]?.offsetWidth || 30, h = navCards[i]?.offsetHeight || 42;
      const c = flipCard(cardFaceHTML(v.pool?.[i] || { c: "B" }), v.pool ? "kcard c-" + v.pool[i].c : "", w, h, [bx, by - 10]);
      go(c, arc(tp[0] - bx, tp[1] - by + 10, { lift: 96, rot: (i - (e.n - 1) / 2) * 12, s0: .35, s1: 1, ease: easeOutBack }), { duration: 520, delay: 1100 + i * 70, keep: true });
      if (v.pool) go(c.querySelector(".kfl"), flipKf(0, 180), { duration: 300, delay: 1250 + i * 70, keep: true });
      later(1640 + i * 70, () => { if (to) go(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 80 }); else go(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 260 }); });
    }
    go(ch, [{ transform: "translateY(0) scale(1)", opacity: 1 }, { transform: "translateY(22px) scale(.78)", opacity: 0 }], { duration: 300, delay: 1420 });
    go(sh, [{ opacity: .3 }, { opacity: 0 }], { duration: 300, delay: 1420 });
    later(1700, () => { UI.waitPool = false; document.querySelectorAll(".kwait").forEach(x => { x.classList.remove("kwait"); x.animate([{ transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 160 }); }); });
    return 1750;
  },
  // 항해: 고른 카드만 항로로 날아가 뒤집히고, 버린 카드는 물에 빠지고, 그다음 배가 움직인다
  nav(root, v, e, me, ui, base = 0) {
    const o = seatPos(root, e.nav, me), dest = cellPos(root, e.to[0], e.to[1]), dd = [dest[0] - o[0], dest[1] - o[1]];
    const keep = put("fxcard", `<i class="kbk"></i>`, [o[0] + 12, o[1]], 36, 50), lost = put("fxcard", `<i class="kbk"></i>`, [o[0] - 12, o[1]], 36, 50);
    go(lost, [{ transform: "translate(0,0) rotate(-8deg) scale(.7)", opacity: 0 }, { transform: "translate(0,0) rotate(-8deg) scale(1)", opacity: 1, offset: .15 }, { transform: "translate(-4px,-4px) rotate(-16deg) scale(1.04)", offset: .3 }, { transform: "translate(5px,16px) rotate(8deg) scale(.9)", offset: .5 }, { transform: "translate(-3px,34px) rotate(-18deg) scale(.6)", opacity: .9, offset: .75 }, { transform: "translate(0,52px) rotate(-30deg) scale(.28)", opacity: 0 }], { duration: 780, easing: "ease-in" });
    later(300, () => rings([o[0] - 12, o[1] + 40], 0, 3, 34));
    const face = flipCard(cardFaceHTML(e), "kcard c-" + e.c, 58, 80, [o[0] + 12, o[1]]);
    keep.remove();
    go(face, [{ transform: "scale(.45) rotate(6deg)", opacity: 0 }, { transform: "scale(.62) rotate(6deg)", opacity: 1, offset: .15 }, ...arc(dd[0] - 12, dd[1], { lift: 70, rot: -4, s0: .62, s1: 1.3, ease: easeOutBack }).slice(1).map((k, i, a) => ({ ...k, offset: .15 + .85 * (i + 1) / (a.length) }))].map((k, i, a) => ({ ...k, offset: i / (a.length - 1) })), { duration: 520, delay: 140, keep: true, easing: "linear" });
    go(face.querySelector(".kfl"), flipKf(0, 180), { duration: 380, delay: 640, keep: true, easing: "cubic-bezier(.3,.7,.3,1)" });
    const tag = put("fxtag", esc(ui.names[e.nav]) + " 항해사", [dest[0], dest[1] + dest[3] * .8], 90, 20);
    go(tag, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 200, delay: 900, keep: true });
    later(1700, () => { go(face, [{ opacity: 1, transform: "scale(1.3)" }, { opacity: 0, transform: "scale(1.1) translateY(-14px)" }], { duration: 260 }); go(tag, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 }); });
    shipMove(root, v, e, 1020, dest);
    return 1900;
  },
  fin(root, v, e) { return endScene(root, v, e.win); }
};

// 배: 출발 칸에서 도착 칸까지 뱃머리를 돌리고, 부드럽게 가고, 물보라가 뒤따른다
function shipMove(root, v, e, delay, destPos) {
  const ship = root.querySelector(".kship"), hull = root.querySelector(".kship-hull");
  if (!ship) return;
  const from = cellPos(root, e.from[0], e.from[1]), dx = from[0] - destPos[0], dy = from[1] - destPos[1];
  const hd = d => d[0] > 0 ? 90 : d[0] < 0 ? -90 : 0, tl = v.trail;
  const cur = hd([Math.sign(e.to[0] - e.from[0]), Math.sign(e.to[1] - e.from[1])]), prev = hd([Math.sign((tl[tl.length - 2] || [0, 0])[0] - (tl[tl.length - 3] || [0, 0])[0]), Math.sign((tl[tl.length - 2] || [0, 0])[1] - (tl[tl.length - 3] || [0, 0])[1])]);
  let diff = ((cur - (e.moved ? prev : cur)) % 360 + 540) % 360 - 180;
  const over = diff === 0 ? 0 : diff > 0 ? 7 : -7;
  if (!e.moved) { ship.animate([{ transform: "rotate(0)" }, { transform: "rotate(-5deg)", offset: .25 }, { transform: "rotate(4deg)", offset: .55 }, { transform: "rotate(0)" }], { delay, duration: 520 }); return; }
  hull.animate([{ transform: `rotate(${cur - diff}deg)` }, { transform: `rotate(${cur + over}deg)`, offset: .3 }, { transform: `rotate(${cur}deg)` }], { delay, duration: 420, easing: EASE_OUT, fill: "backwards" });
  ship.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx}px,${dy}px)`, offset: .18 }, { transform: `translate(${-dx * .07}px,${-dy * .07}px)`, offset: .86 }, { transform: "translate(0,0)" }], { delay, duration: 860, easing: "cubic-bezier(.45,0,.25,1)", fill: "backwards" });
  for (let i = 0; i < 6; i++) {
    const k = (i + 1) / 7, w = put("fxwake", "", [from[0] - dx * k, from[1] - dy * k], 18, 8);
    go(w, [{ transform: `scale(.5) rotate(${cur}deg)`, opacity: 0 }, { transform: `scale(1) rotate(${cur}deg)`, opacity: .7, offset: .3 }, { transform: `scale(1.7) rotate(${cur}deg)`, opacity: 0 }], { duration: 640, delay: delay + 120 + i * 90 });
  }
}

// 결말 장면
function tentacleHTML(len, w0) {
  const wd = i => Math.max(10, w0 * (1 - i / (len + 3)));
  const seg = i => i >= len ? "" : `<s class="tseg" style="--w:${wd(i)}px;--l:${i ? (wd(i - 1) - wd(i)) / 2 : 0}px;--i:${i}">${seg(i + 1)}</s>`;
  return seg(0);
}
function tentacleAt(pos, delay, dur, deg = 0, len = 4, w0 = 22) {
  const t = put("fxtent", tentacleHTML(len, w0), pos, w0, 2);
  go(t, [{ transform: `rotate(${deg}deg) translateY(90px) scaleY(.2)`, opacity: 0 }, { transform: `rotate(${deg}deg) translateY(0) scaleY(1)`, opacity: 1, offset: .35 }, { transform: `rotate(${deg}deg) translateY(0) scaleY(1)`, opacity: 1, offset: .75 }, { transform: `rotate(${deg}deg) translateY(70px) scaleY(.4)`, opacity: 0 }], { duration: dur, delay });
  return t;
}
function endScene(root, v, win) {
  const ship = root.querySelector(".kship"), [sx, sy, cw, ch] = cellPos(root, v.x, v.y), W = innerWidth, H = innerHeight;
  const wash = put("fxwash " + win, "", [W / 2, H / 2], W, H);
  go(wash, [{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .85 }, { opacity: 0 }], { duration: 1700 });
  if (win === SAILOR) {
    const pier = put("fxpier", "", [sx + cw * .4, sy + ch * .1], cw * .9, 14);
    go(pier, [{ transform: "translateX(60px)", opacity: 0 }, { transform: "translateX(-3px)", opacity: 1, offset: .6 }, { transform: "translateX(0)" }], { duration: 500, keep: true });
    const pole = put("fxpole", `<i class="pole"></i><i class="pen"></i>`, [sx, sy - ch * .6], 26, ch * 1.1);
    go(pole.querySelector(".pen"), [{ transform: "translateY(" + ch * .8 + "px) scale(.6,1)" }, { transform: "translateY(-6px) scale(1.05,1)", offset: .75 }, { transform: "translateY(0) scale(1,1)" }], { duration: 900, delay: 420, keep: true, easing: EASE_OUT });
    go(pole.querySelector(".pen"), [{ rotate: "0deg" }, { rotate: "-6deg" }, { rotate: "5deg" }, { rotate: "-4deg" }, { rotate: "0deg" }].map((k, i, a) => ({ ...k, offset: i / 4 })), { duration: 700, delay: 1100, keep: true });
    for (let i = 0; i < 6; i++) { const b = put("fxbunt", "", [sx - cw * .5 + i * cw * .2, sy - ch * .7 + Math.sin(i) * 4], 12, 14); go(b, [{ transform: "scale(0) translateY(10px)", opacity: 0 }, { transform: "scale(1.3)", opacity: 1, offset: .6 }, { transform: "scale(1)" }, { transform: "scale(1)", opacity: 1, offset: .85 }, { opacity: 0 }], { duration: 1100, delay: 900 + i * 60 }); }
    ship?.animate([{ transform: "translateY(0) rotate(0)" }, { transform: "translateY(3px) rotate(2deg)", offset: .5 }, { transform: "translateY(0)" }], { duration: 700, delay: 100 });
    later(1700, () => { pole.remove(); pier.remove(); });
  } else if (win === PIRATE) {
    for (let i = 0; i < 3; i++) { const r = put("fxvortex", "", [sx, sy], cw * (2.2 - i * .4), ch * (1.5 - i * .25)); go(r, [{ transform: "scale(.2) rotate(0)", opacity: 0 }, { transform: "scale(1) rotate(" + (i % 2 ? -540 : 540) + "deg)", opacity: .8, offset: .5 }, { transform: "scale(1.1) rotate(" + (i % 2 ? -900 : 900) + "deg)", opacity: 0 }], { duration: 1600, delay: i * 90, easing: "ease-in-out" }); }
    ship?.animate([{ transform: "rotate(0) scale(1)", opacity: 1 }, { transform: "rotate(180deg) scale(.9)", opacity: 1, offset: .35 }, { transform: "rotate(660deg) scale(.4)", opacity: .8, offset: .8 }, { transform: "rotate(900deg) scale(.1)", opacity: 0 }], { duration: 1500, delay: 250, easing: "cubic-bezier(.4,0,.8,.6)", fill: "forwards" });
  } else {
    const aim = (fx, fy) => 90 + Math.atan2(sy - fy, sx - fx) * 180 / Math.PI + 90 - 90;
    [[0, sy + 70], [W, sy + 70], [sx - 30, H], [sx + 40, H]].forEach(([fx, fy], i) => {
      const dist = Math.hypot(sx - fx, sy - fy), len = Math.min(10, Math.ceil(dist / 32));
      tentacleAt([fx, fy], i * 90, 1500, 90 + (Math.atan2(sy - fy, sx - fx) * 180 / Math.PI), len, 44);
    });
    ship?.animate([{ transform: "rotate(0) translateY(0)" }, { transform: "rotate(-7deg)", offset: .3 }, { transform: "rotate(8deg) translateY(2px)", offset: .5 }, { transform: "rotate(-10deg) translateY(8px) scale(.9)", offset: .7 }, { transform: "rotate(18deg) translateY(30px) scale(.4)", opacity: 0 }], { duration: 1500, delay: 400, easing: "ease-in", fill: "forwards" });
    rings([sx, sy + 8], 800, 3, 50);
    void aim;
  }
  return 1700;
}
