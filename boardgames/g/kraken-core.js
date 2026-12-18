// 안개 바다 항해 규칙. 원작 보드게임(Feed the Kraken) 공식 규칙서 v1.0과 같은 진행을 DOM 없이 돌리는 순수 규칙이라 node로 시험한다.
// 규칙 명세는 C:\Users\user\ftk-notes\spec.md, 화면이 읽는 모양은 contract.md. 지도와 카드 값은 kraken-data.js에 있다.
// 숨은 정보(진영, 캐릭터 카드, 뽑은 항로 카드, 총 확정값)는 view(s, seat)가 그 자리 몫만 내보낸다.
import { shuffle } from "../lib.js";
import { MAPS, mapFor, CREW, MUTINY_NEED, OFF_DUTY, GUNS_EACH, GUNS_TOTAL, CHARS, CHAR_BY_ID, RITUALS, ZONE, FACTION_KO } from "./kraken-data.js";

// 시간으로 닫히는 고정 창(ms). 연출이 끝난 뒤부터 센다. 사람 입력 단계에는 시간 제한이 없다.
export const WINDOW_MS = { shown: 10000, draw: 8000, yellow: 8000 };
export const WINDOW_EXTEND_MS = 4000;   // 카드가 쓰일 때마다 늘어나는 시간
export const WINDOW_MAX_MS = 24000;     // 한 창이 열려 있을 수 있는 가장 긴 시간
export const SIDE_GRACE_MS = 3000;      // 카드를 본 사람이 확인을 끝낸 뒤 창에 남는 시간
// 공개 사건 하나를 모두의 화면이 연출하고 읽을 틈까지 주는 시간(ms). 연출(kraken-fx.js)도 이 값만큼 자막을 띄워 둔다.
// 봇과 시간 창은 앞선 사건 연출이 다 끝난 뒤에 움직여서, 판이 연출보다 앞서 나가지 않는다.
export const FX_MS = {
  deal: 8000, appoint: 3200, consult: 2400, ready: 250, reveal: 5600, mutiny: 3400, tie: 2400, tieout: 2000, captain: 2800,
  card: 4200, swap: 1800, give: 2000, supply: 2000, dealt: 2800, kept: 1400, redo: 1600, shake: 2000, logbook: 2400,
  nav: 6200, move: 3000, target: 1800, flog: 2600, feed: 4400, jump: 3400, ritual: 3200, inst: 2000, off: 2000, offmove: 1800,
  reshuffle: 1600, scope: 1600, look: 1600, end: 9000
};
// 봇이 생각하는 시간(ms, 최소와 최대). 실제 탁자에서 의논하고 고르는 몫을 줄여 담았다.
const THINK_MS = {
  appoint: [12000, 20000], consult: [5000, 8000], commit: [4000, 10000], shown: [4000, 8500], draw: [3000, 6500], yellow: [3000, 6000],
  tie: [3500, 6000], deal: [5000, 9000], logbook: [6000, 10000], target: [5000, 9000], ritual: [4000, 7000], side: [2500, 4500]
};
const THINK_FALLBACK = [2500, 4500], BOT_MIN_MS = 300;
const EV_MAX = 80, LOG_MAX = 60;
const WINDOWS = ["shown", "draw", "yellow"];
const TEAM_OF = { sailor: "sailor", pirate: "pirate", cult: "cult", cultist: "cult" };
const TEAM_KO = { sailor: "선원", pirate: "해적", cult: "교단" };
const ZONE_WIN = { [ZONE.S]: "sailor", [ZONE.P]: "pirate", [ZONE.C]: "cult" };
const ZONE_WHY = { sailor: "배가 선원 항구에 닿았어요", pirate: "배가 해적 만에 닿았어요", cult: "배가 크라켄에 닿았어요" };
const GOAL_COLOR = { sailor: "B", pirate: "R", cult: "Y" };

const range = n => [...Array(n).keys()];
const aliveList = s => range(s.n).filter(p => s.alive[p]);
const clockwise = (s, from) => range(s.n - 1).map(i => (from + 1 + i) % s.n);
const leaderSeat = s => s.orig.indexOf("cult");
const norm = c => ({ now: c?.now ?? Date.now(), rng: c?.rng ?? Math.random });
const bad = msg => { throw new Error(msg); };

// 사건 기록. to가 있으면 그 자리에게만 보이는 사건이다(받는 자리는 only에 적는다. 배 이동, 선장 교체 사건이 자기 to 값을 가져서 이름을 나눴다).
// q가 순번이라 화면은 본 번호 뒤 것만 한 번씩 재생한다.
// 공개 사건은 연출 시간만큼 s.busy(모두의 화면이 연출을 끝내는 시각)를 늘린다. 혼자 받는 사건은 늘리지 않는다(시간으로 비밀이 새지 않게).
function ev(s, e, to) {
  s.seq++;
  const x = { q: s.seq, ...e };
  if (to != null) x.only = to;
  s.evs.push(x); if (s.evs.length > EV_MAX) s.evs.shift();
  if (to == null) {
    s.log.push({ q: s.seq, ...e }); if (s.log.length > LOG_MAX) s.log.shift();
    if (FX_MS[e.k]) s.busy = Math.max(s.busy, s.now) + FX_MS[e.k];
  }
}
// 누가 무엇을 정해야 하는지가 바뀌면 그 순간(연출이 끝나는 때)을 s.mark에 적는다. 봇은 이때부터 생각한다.
const decisionKey = s => [s.phase, s.round, s.navs, s.captain, s.lt, s.nav, s.ap.ltBy, s.side?.k ?? "", s.side?.seat ?? "", s.queue.length, s.tie?.chooser ?? "", s.rit?.r ?? ""].join("|");
function timed(s, ctx, run) {
  s.now = ctx.now;
  const before = decisionKey(s), r = run();
  if (decisionKey(s) !== before) s.mark = Math.max(s.busy, ctx.now);
  return r;
}

// ───────── 준비 ─────────
export function setup(n, rng = Math.random, ctx = {}) {
  if (!(n >= 5 && n <= 11)) bad("안개 바다 항해는 5~11명이 해요");
  const mapId = ctx.map && MAPS[ctx.map] ? ctx.map : mapFor(n), M = MAPS[mapId];
  const comp = CREW[n][Math.floor(rng() * CREW[n].length)];
  const fac = shuffle([...Array(comp[0]).fill("sailor"), ...Array(comp[1]).fill("pirate"), "cult", ...Array(comp[3]).fill("cultist")], rng);
  const know = fac.map(() => ({}));
  fac.forEach((f, p) => { if (f === "pirate") fac.forEach((g, q) => { if (g === "pirate" && q !== p) know[p][q] = "pirate"; }); }); // 해적의 비밀 모임
  // 캐릭터 카드: 선장 카드를 뺀 21장에서 n-1장, 선장 카드를 더해 섞어 한 장씩. 선장 카드를 받은 사람이 첫 선장이고 남은 더미에서 한 장을 받는다.
  const others = shuffle(CHARS.filter(c => c.id !== "captain").map(c => c.id), rng);
  const dealt = shuffle([...others.slice(0, n - 1), "captain"], rng), left = others.slice(n - 1);
  const first = dealt.indexOf("captain");
  const chars = dealt.map(id => ({ id, up: false }));
  chars[first] = { id: left[0], up: false };
  const deck = shuffle(M.deck.map((c, i) => ({ id: i, ...c })), rng);
  const s = {
    n, map: mapId, gid: Math.floor(rng() * 1e9), fac, orig: [...fac], know,
    alive: Array(n).fill(true), mute: Array(n).fill(false), tok: range(n).map(() => []), flog: range(n).map(() => []),
    guns: Array(n).fill(GUNS_EACH), supply: GUNS_TOTAL - GUNS_EACH * n,
    chars, firstCap: first, captain: first, lt: -1, nav: -1, emergency: false, off: [], round: 1, navs: 0,
    resume: range(n).map(() => []), ship: M.start, trail: [M.start],
    deck, disc: [], rituals: shuffle([...RITUALS], rng), seen: [],
    phase: "appoint", until: 0, untilMax: 0, ready: [],
    ap: { ltBy: -1 }, rdy: Array(n).fill(false), auto: [], cm: Array(n).fill(0), rev: null,
    eq: false, agit: [], bar: [], rabble: false, dbl: [], pm: [], strat: [], inst: [],
    hand: Array(n).fill(null), book: [], smug: [], arch: [], archUsed: [], team: null,
    queue: [], tgt: null, side: null, rit: null, tie: null,
    last: { mut: null }, win: null, why: "", seq: 0, evs: [], log: [],
    now: 0, busy: 0, mark: 0
  };
  const c = norm({ ...ctx, rng });
  s.now = s.busy = c.now;
  ev(s, { k: "deal", first, map: mapId });
  enterAppoint(s, c);
  s.mark = s.busy;
  return s;
}

// ───────── 팀 정하기 ─────────
const teamBase = s => aliveList(s).filter(p => p !== s.captain);
// 부선장과 항해사로 정할 수 있는 사람. 쉬는 사람은 빠지고, 남는 사람이 모자라면 푯말을 무시한다.
function candidates(s, need, excl = []) {
  const base = teamBase(s).filter(p => !excl.includes(p));
  const open = base.filter(p => !s.off.includes(p));
  return open.length >= need ? open : base;
}
const emergencyCands = s => teamBase(s).filter(p => p !== s.lt);

function enterAppoint(s, ctx) {
  s.phase = "appoint"; s.ap = { ltBy: -1 }; s.ready = []; s.tgt = null; s.rit = null; s.tie = null;
  if (s.emergency) {
    if (!emergencyCands(s).length) { s.nav = -1; return afterAppoint(s, ctx); }
    return;
  }
  s.lt = -1; s.nav = -1;
  const base = teamBase(s);
  if (base.length < 2) { s.nav = base[0] ?? -1; return afterAppoint(s, ctx); } // 사람이 모자라 빈 자리는 항해 때 무작위로 푼다
}
function afterAppoint(s, ctx) {
  ev(s, { k: "appoint", cap: s.captain, lt: s.lt, nav: s.nav, emergency: s.emergency });
  if (s.emergency) return enterWindow(s, "draw", ctx);
  enterCommit(s, ctx);
}
function doAppoint(s, seat, a, ctx) {
  if (s.phase !== "appoint") bad("지금은 팀을 정하는 때가 아니에요");
  if (s.emergency) {
    if (seat !== s.captain) bad("선장이 비상 항해사를 정해요");
    if (!emergencyCands(s).includes(a.nav)) bad("그 사람은 항해사가 될 수 없어요");
    s.nav = a.nav; return afterAppoint(s, ctx);
  }
  if (s.ap.ltBy >= 0 && s.lt < 0) { // 자문관이 부선장을 정하는 차례
    if (seat !== s.ap.ltBy) bad("자문관이 부선장을 정해요");
    if (!candidates(s, 2).includes(a.lt)) bad("그 사람은 부선장이 될 수 없어요");
    s.lt = a.lt; ev(s, { k: "consult", p: seat, lt: a.lt }); return;
  }
  if (seat !== s.captain) bad("선장이 팀을 정해요");
  if (s.lt >= 0) {
    if (!candidates(s, 1, [s.lt]).includes(a.nav)) bad("그 사람은 항해사가 될 수 없어요");
    s.nav = a.nav; return afterAppoint(s, ctx);
  }
  const c = candidates(s, 2);
  if (a.lt === a.nav || !c.includes(a.lt) || !c.includes(a.nav)) bad("부선장과 항해사는 서로 다른 사람이어야 하고 쉬는 사람은 안 돼요");
  s.lt = a.lt; s.nav = a.nav; afterAppoint(s, ctx);
}

// ───────── 충성 시험 ─────────
const participants = s => aliveList(s).filter(p => p !== s.captain && !s.bar.includes(p));
const gunMax = (s, p) => (s.eq ? Math.min(1, s.guns[p]) : s.guns[p]);
const gunMin = (s, p) => (s.agit.includes(p) && s.guns[p] > 0 ? 1 : 0);

function enterCommit(s, ctx) {
  s.phase = "commit"; s.rdy = Array(s.n).fill(false); s.cm = Array(s.n).fill(0); s.auto = []; s.rev = null;
  s.rabble = false; s.dbl = []; s.pm = []; s.strat = []; s.inst = [];
  syncCommit(s, ctx);
}
// 카드나 총 변화 뒤: 규칙에 안 맞게 된 확정은 풀고, 총이 없는 사람은 0으로 자동 확정한 뒤, 모두 정했으면 공개한다.
function syncCommit(s, ctx) {
  const part = participants(s);
  for (const p of part) {
    if (s.auto.includes(p) && gunMax(s, p) > 0) { s.auto = s.auto.filter(x => x !== p); s.rdy[p] = false; }
    if (s.rdy[p] && (s.cm[p] > gunMax(s, p) || s.cm[p] < gunMin(s, p))) s.rdy[p] = false;
    s.cm[p] = Math.min(gunMax(s, p), Math.max(gunMin(s, p), s.cm[p]));
    if (gunMax(s, p) === 0 && !s.rdy[p]) { s.rdy[p] = true; s.cm[p] = 0; s.auto.push(p); }
  }
  if (part.every(p => s.rdy[p])) revealGuns(s, ctx);
}
function doCommit(s, seat, a, ctx) {
  if (s.phase !== "commit") bad("지금은 총을 내는 때가 아니에요");
  if (!participants(s).includes(seat)) bad("이번 반란에는 끼지 못해요");
  if (s.rdy[seat]) bad("이미 정했어요");
  const lo = gunMin(s, seat), hi = gunMax(s, seat);
  if (!Number.isInteger(a.n) || a.n < lo || a.n > hi) bad(`총은 ${lo}에서 ${hi}자루까지 낼 수 있어요`);
  s.cm[seat] = a.n; s.rdy[seat] = true; ev(s, { k: "ready", p: seat });
  syncCommit(s, ctx);
}
function revealGuns(s, ctx) {
  const part = participants(s);
  s.rev = range(s.n).map(p => (part.includes(p) ? s.cm[p] : 0));
  ev(s, { k: "reveal", rev: [...s.rev] });
  enterWindow(s, "shown", ctx);
}
const needNow = s => {
  const base = MUTINY_NEED(s.n);
  return s.eq ? 1 : s.rabble ? Math.ceil(base / 2) : base;
};
function resolveMutiny(s, ctx) {
  const need = needNow(s);
  const count = p => (s.pm.includes(p) ? 0 : s.rev[p] * (s.dbl.includes(p) ? 2 : 1));
  const total = range(s.n).reduce((a, p) => a + count(p), 0);
  // 새 선장을 가릴 때: 입막음과 중재자 대상은 0자루로 센다
  const value = p => (s.pm.includes(p) || s.mute[p] || !s.alive[p] || p === s.captain ? 0 : s.rev[p]);
  const top = Math.max(0, ...range(s.n).map(value));
  const ok = total >= need && top > 0; // 이기는 사람이 모두 입막음이면 선장이 될 사람이 없어 실패
  s.last.mut = { ok, total, need, rev: [...s.rev], from: s.captain, to: -1 };
  if (!ok) { ev(s, { k: "mutiny", ok: false, total, need }); endMutiny(s); return enterWindow(s, "draw", ctx); }
  const winners = range(s.n).filter(p => value(p) === top);
  ev(s, { k: "mutiny", ok: true, total, need });
  if (winners.length === 1) return finishMutiny(s, winners[0], ctx);
  s.tie = { chooser: s.captain, cands: winners }; s.phase = "tie";
  ev(s, { k: "tie", chooser: s.captain, cands: [...winners] });
}
function doTie(s, seat, a, ctx) {
  if (s.phase !== "tie" || seat !== s.tie.chooser) bad("지금 고를 차례가 아니에요");
  if (!s.tie.cands.includes(a.p)) bad("그 사람은 동점자가 아니에요");
  s.tie.cands = s.tie.cands.filter(p => p !== a.p);
  ev(s, { k: "tieout", chooser: seat, p: a.p });
  if (s.tie.cands.length === 1) { const w = s.tie.cands[0]; s.tie = null; return finishMutiny(s, w, ctx); }
  s.tie.chooser = a.p;
}
function finishMutiny(s, cap, ctx) {
  for (const p of range(s.n)) {
    const sub = s.rev[p];
    if (!sub) continue;
    let lose = sub;
    if (s.pm.includes(p)) lose = 0;                                   // 중재자: 돌려받음
    else if (s.strat.includes(p) && p !== cap) lose = 0;              // 책략가: 선장이 못 되면 돌려받음
    else if (s.chars[p].up && s.chars[p].id === "gunsmith") lose = sub - 1; // 총포공: 한 자루 돌려받음
    s.guns[p] -= lose; s.supply += lose;
  }
  s.last.mut.to = cap;
  endMutiny(s);
  changeCaptain(s, cap, "mutiny");
  s.lt = -1; s.nav = -1; s.emergency = false; s.round++;
  enterAppoint(s, ctx);
}
// 반란이 끝나면(성공이든 실패든) 이번 반란에만 걸리는 표시를 지우고 거절당한 사주꾼 카드를 다시 엎는다.
function endMutiny(s) {
  for (const x of s.inst) if (!x.ok && s.chars[x.by].id === "instigator") s.chars[x.by].up = false;
  s.eq = false; s.agit = []; s.bar = []; s.rabble = false; s.dbl = []; s.pm = []; s.strat = []; s.inst = [];
}
function changeCaptain(s, to, why) { ev(s, { k: "captain", from: s.captain, to, why }); s.captain = to; }
// 선장 자리를 시계 방향으로 이력 카드가 가장 적은 다음 사람에게(탈락자와 입막음 당한 사람은 건너뛰고, 동수면 시계 방향으로 먼저 오는 사람)
export function nextCaptain(s) {
  let best = -1;
  for (const p of clockwise(s, s.captain)) {
    if (!s.alive[p] || s.mute[p]) continue;
    if (best < 0 || s.resume[p].length < s.resume[best].length) best = p;
  }
  return best;
}

// ───────── 고정 창 ─────────
function enterWindow(s, k, ctx) {
  const from = Math.max(s.busy, ctx.now);
  s.phase = k; s.until = from + WINDOW_MS[k]; s.untilMax = from + WINDOW_MAX_MS; s.ready = [];
  ev(s, { k: "window", w: k, until: s.until });
}
function closeWindow(s, ctx) {
  const k = s.phase; s.ready = [];
  if (k === "shown") resolveMutiny(s, ctx);
  else if (k === "draw") startDeal(s, ctx);
  else if (k === "yellow") endNavigation(s, ctx);
}
export function nextTick(s, now) {
  if (!WINDOWS.includes(s.phase) || s.side) return null;
  return Math.max(0, s.until - now);
}
export function tick(s, c) {
  const ctx = norm(c);
  if (!WINDOWS.includes(s.phase) || s.side || ctx.now + 20 < s.until) return false;
  timed(s, ctx, () => closeWindow(s, ctx)); return true;
}
function doReady(s, seat, ctx) {
  if (!WINDOWS.includes(s.phase) || s.side) bad("지금은 누를 필요가 없어요");
  if (!s.ready.includes(seat)) s.ready.push(seat);
  if (aliveList(s).every(p => s.ready.includes(p))) closeWindow(s, ctx);
}

// ───────── 항로 카드 뽑기와 항해 ─────────
function drawCard(s, ctx) {
  if (!s.deck.length) { s.deck = shuffle(s.disc.splice(0), ctx.rng); ev(s, { k: "reshuffle", n: s.deck.length }); }
  return s.deck.pop() ?? null;
}
function startDeal(s, ctx) {
  if (s.deck.length < 4) { s.deck = shuffle(s.deck.concat(s.disc.splice(0)), ctx.rng); ev(s, { k: "reshuffle", n: s.deck.length }); }
  s.team = { cap: s.captain, lt: s.lt, nav: s.nav };
  s.book = []; s.hand = Array(s.n).fill(null); s.phase = "deal";
  const draw = (p, k) => Array.from({ length: k }, () => drawCard(s, ctx)).filter(Boolean);
  s.hand[s.captain] = draw(s.captain, s.smug.includes(s.captain) ? 3 : 2);
  if (s.lt >= 0) s.hand[s.lt] = draw(s.lt, s.smug.includes(s.lt) ? 3 : 2);
  else { // 부선장 자리가 비면 선장이 두 장을 엎어 뽑아 섞어 한 장만 무작위로 넣는다
    const two = draw(-1, 2), i = Math.floor(ctx.rng() * two.length);
    two.forEach((c, k) => (k === i ? s.book.push(c) : s.disc.push(c)));
  }
  s.smug = [];
  ev(s, { k: "dealt", who: range(s.n).filter(p => s.hand[p]) });
  for (const p of range(s.n)) if (s.hand[p]) ev(s, { k: "hand", cards: s.hand[p].map(c => ({ ...c })) }, p);
  maybeFinishDeal(s, ctx);
}
function doKeep(s, seat, a, ctx) {
  const h = s.hand[seat];
  if (s.phase !== "deal" || !h) bad("지금은 카드를 고르는 때가 아니에요");
  if (!Number.isInteger(a.i) || !h[a.i]) bad("그 카드는 없어요");
  const [c] = h.splice(a.i, 1);
  s.book.push(c); s.disc.push(...h); s.hand[seat] = null;
  ev(s, { k: "kept", p: seat });
  maybeFinishDeal(s, ctx);
}
function doRedo(s, seat, ctx) {
  const h = s.hand[seat];
  if (s.phase !== "deal" || !h) bad("지금은 카드를 고르는 때가 아니에요");
  if (!s.arch.includes(seat) || s.archUsed.includes(seat)) bad("기록관이 고른 사람만 한 번 다시 뽑아요");
  s.archUsed.push(seat);
  s.disc.push(...h);
  s.hand[seat] = Array.from({ length: 2 }, () => drawCard(s, ctx)).filter(Boolean);
  ev(s, { k: "redo", p: seat });
  ev(s, { k: "hand", cards: s.hand[seat].map(c => ({ ...c })) }, seat);
}
function maybeFinishDeal(s, ctx) {
  if (s.hand.some(Boolean)) return;
  s.arch = []; s.archUsed = [];
  s.book = shuffle(s.book, ctx.rng);
  ev(s, { k: "shake", n: s.book.length });
  if (s.nav < 0 || !s.alive[s.nav]) { // 항해사 자리가 비면 일지의 두 장 중 무작위 한 장
    const i = Math.floor(ctx.rng() * s.book.length), card = s.book[i];
    s.book.forEach((c, k) => { if (k !== i) s.disc.push(c); });
    s.book = []; return resolveNav(s, card, ctx);
  }
  s.phase = "logbook";
  ev(s, { k: "logbook", nav: s.nav }); ev(s, { k: "book", cards: s.book.map(c => ({ ...c })) }, s.nav);
}
function doNav(s, seat, a, ctx) {
  if (s.phase !== "logbook" || seat !== s.nav) bad("지금은 항해사가 고르는 때가 아니에요");
  if (!Number.isInteger(a.i) || !s.book[a.i]) bad("그 카드는 없어요");
  const card = s.book[a.i];
  s.book.forEach((c, k) => { if (k !== a.i) s.disc.push(c); });
  s.book = []; resolveNav(s, card, ctx);
}
function doJump(s, seat, ctx) {
  if (s.phase !== "logbook" || seat !== s.nav) bad("지금은 항해사만 할 수 있어요");
  s.disc.push(...s.book); s.book = [];
  s.alive[seat] = false; s.nav = -1; s.emergency = true; s.team = null; s.arch = []; s.archUsed = [];
  ev(s, { k: "jump", p: seat });
  enterAppoint(s, ctx);
}

function resolveNav(s, card, ctx) {
  s.navs++;
  s.resume[s.captain].push(card);
  ev(s, { k: "nav", card: { ...card }, cap: s.captain });
  const node = MAPS[s.map].nodes[s.ship], [dest, line] = node.p[card.color];
  ev(s, { k: "move", from: s.ship, to: dest, color: card.color, line });
  s.ship = dest; s.trail.push(dest);
  if (ZONE_WIN[dest]) return finish(s, ZONE_WIN[dest], ZONE_WHY[ZONE_WIN[dest]]);
  if (line) refillGuns(s);
  s.queue = [];
  const act = MAPS[s.map].nodes[dest].act;
  if (act) s.queue.push({ k: "mapact", act });
  if (card.kind) s.queue.push({ k: "card", kind: card.kind });
  if (card.kind === "uprising") s.queue.push({ k: "ritual" });
  if (card.color === "Y") s.queue.push({ k: "yellow" });
  s.queue.push({ k: "endnav" });
  advance(s, ctx);
}
// 보급선을 넘으면 살아 있는 모두가 총을 3자루까지 채운다(창고가 모자라면 선장부터 시계 방향으로 가능한 만큼)
function refillGuns(s) {
  const d = [];
  for (const p of [s.captain, ...clockwise(s, s.captain)]) {
    if (!s.alive[p]) continue;
    const k = Math.min(Math.max(0, GUNS_EACH - s.guns[p]), s.supply);
    if (k) { s.guns[p] += k; s.supply -= k; d.push([p, k]); }
  }
  ev(s, { k: "supply", d, why: "line" });
}
// 반란에 공개해 탁자에 놓인 총은 다른 카드로 가져가거나 버릴 수 없다
const avail = (s, p) => s.guns[p] - (s.phase === "shown" && s.rev ? s.rev[p] : 0);
const mapTargets = s => aliveList(s).filter(p => p !== s.captain);

// 칸 행동, 카드 행동, 의식을 차례로 처리한다. 사람 입력이 필요한 단계에서는 멈췄다가 그 입력이 오면 다시 부른다.
function advance(s, ctx) {
  s.phase = "act"; s.rit = null;
  while (s.queue.length) {
    const st = s.queue[0];
    if (st.k === "mapact") {
      const c = mapTargets(s);
      if (!c.length) { s.queue.shift(); continue; }
      s.phase = "target"; s.tgt = { k: st.act, cands: c }; return;
    }
    if (st.k === "card") {
      if (st.kind === "mermaid" || st.kind === "telescope") {
        const c = mapTargets(s);
        if (!c.length) { s.queue.shift(); continue; }
        s.phase = "target"; s.tgt = { k: st.kind, cands: c }; return;
      }
      s.queue.shift();
      const t = s.team.nav;
      if (st.kind === "drunk") { const nx = nextCaptain(s); if (nx >= 0) changeCaptain(s, nx, "drunk"); }
      else if (st.kind === "armed" && t >= 0 && s.alive[t] && s.supply > 0) { s.guns[t]++; s.supply--; ev(s, { k: "supply", d: [[t, 1]], why: "armed" }); }
      else if (st.kind === "disarm" && t >= 0 && s.alive[t] && s.guns[t] > 0) { s.guns[t]--; s.supply++; ev(s, { k: "supply", d: [[t, -1]], why: "disarm" }); }
      continue;
    }
    if (st.k === "ritual") {
      s.queue.shift();
      if (!s.rituals.length) { ev(s, { k: "ritual", r: null }); continue; }
      const r = s.rituals.splice(Math.floor(ctx.rng() * s.rituals.length), 1)[0], L = leaderSeat(s);
      s.seen.push(r); ev(s, { k: "ritual", r });
      s.phase = "ritual"; s.rit = { r };
      if (r === "search") {
        const list = [...new Set([s.team.cap, s.team.lt, s.team.nav])].filter(p => p >= 0).map(p => ({ p, f: s.fac[p] }));
        list.forEach(x => { if (x.p !== L) s.know[L][x.p] = x.f; });
        s.side = { k: "cultsearch", seat: L, list, resume: true };
      }
      return;
    }
    if (st.k === "yellow") { s.queue.shift(); return enterWindow(s, "yellow", ctx); }
    if (st.k === "endnav") { s.queue.shift(); return endNavigation(s, ctx); }
  }
}
function doTarget(s, seat, a, ctx) {
  if (s.phase !== "target" || seat !== s.captain) bad("지금은 선장이 사람을 고르는 때가 아니에요");
  const t = s.tgt, p = a.p;
  if (!t.cands.includes(p)) bad("고를 수 없는 사람이에요");
  s.queue.shift(); s.tgt = null; s.phase = "act";
  ev(s, { k: "target", w: t.k, p });
  const cap = s.captain;
  switch (t.k) {
    case "cabin":
      s.tok[p].push("cabin"); s.know[cap][p] = s.fac[p];
      s.side = { k: "cabin", seat: cap, p, f: s.fac[p], resume: true }; break;
    case "flog": {
      s.tok[p].push("flog");
      const own = TEAM_OF[s.fac[p]], opts = ["pirate", "sailor", "cult"].filter(x => x !== own), r = opts[Math.floor(ctx.rng() * opts.length)];
      s.flog[p].push(r); ev(s, { k: "flog", p, not: r }); break;
    }
    case "tongue": s.mute[p] = true; s.tok[p].push("tongue"); break;
    case "feed":
      s.alive[p] = false; s.tok[p].push("feed"); ev(s, { k: "feed", p });
      if (s.fac[p] === "cult") return finish(s, "cult", "교단장이 크라켄에게 바쳐졌어요");
      break;
    case "mermaid":
      s.side = { k: "mermaid", seat: p, cards: shuffle(s.disc.slice(-3).map(c => ({ ...c })), ctx.rng), resume: true }; break;
    case "telescope": {
      if (!s.deck.length) { s.deck = shuffle(s.disc.splice(0), ctx.rng); ev(s, { k: "reshuffle", n: s.deck.length }); }
      const top = s.deck[s.deck.length - 1];
      if (top) s.side = { k: "scope", seat: p, card: { ...top }, resume: true };
      break;
    }
  }
  if (!s.side) advance(s, ctx);
}
// 확인이 필요한 개인 창(선실 수색, 인어, 망원경, 망꾼, 사주꾼, 교단의 선실 수색)
function doSide(s, seat, a, ctx) {
  const sd = s.side;
  if (seat !== sd.seat) bad("다른 사람이 확인하는 중이에요");
  switch (sd.k) {
    case "scope": case "look":
      if (typeof a.discard !== "boolean") bad("버릴지 그대로 둘지 골라요");
      if (a.discard) s.disc.push(s.deck.pop());
      ev(s, { k: sd.k === "scope" ? "scope" : "look", p: seat, discard: a.discard }); break;
    case "inst": {
      if (typeof a.accept !== "boolean") bad("받아들일지 골라요");
      const ent = s.inst.find(x => x.to === seat && x.ok == null);
      if (a.accept) { s.rev[seat] = s.guns[seat]; ent.ok = true; } else ent.ok = false;
      ev(s, { k: "inst", by: sd.by, p: seat, accept: a.accept, rev: [...s.rev] }); break;
    }
    default: if (a.t !== "ack") bad("확인했다고 눌러요");
  }
  s.side = null;
  if (sd.resume) return advance(s, ctx);
  if (WINDOWS.includes(s.phase)) { s.until = Math.max(s.until, ctx.now + SIDE_GRACE_MS); s.untilMax = Math.max(s.untilMax, s.until); }
}
// 교단장이 개종하려고 고를 수 있는 사람: 살아 있고, 선실 수색이나 채찍질을 받지 않았고, 교단장 자신과 이미 아는 신도가 아닌 사람.
// 교단장이 모르는 신도(11명 판)도 후보에 든다. 그 사람을 고르면 서로 알아보게 될 뿐이다.
export const convertible = s => { const L = leaderSeat(s); return aliveList(s).filter(p => p !== L && !s.tok[p].includes("cabin") && !s.tok[p].includes("flog") && s.know[L][p] !== "cultist"); };
function doRitual(s, seat, a, ctx) {
  if (s.phase !== "ritual" || s.side || seat !== leaderSeat(s)) bad("지금은 교단장이 의식을 하는 때가 아니에요");
  const L = seat, r = s.rit.r;
  if (r === "convert") {
    const list = convertible(s);
    if (list.length ? !list.includes(a.p) : a.p !== -1) bad("개종할 수 없는 사람이에요");
    if (a.p >= 0) {
      const was = s.fac[a.p];
      s.fac[a.p] = "cultist"; s.know[a.p][L] = "cult"; s.know[L][a.p] = "cultist"; // 이미 신도였던 사람이면 서로 알아보기만 한다
      ev(s, { k: "converted", leader: L, already: was === "cultist" }, a.p); ev(s, { k: "convertDone", p: a.p, already: was === "cultist" }, L);
    }
  } else if (r === "stash") {
    const give = a.give && typeof a.give === "object" ? a.give : {}, ent = Object.entries(give).map(([p, k]) => [+p, k]);
    const total = ent.reduce((x, [, k]) => x + k, 0), want = Math.min(3, s.supply);
    if (!ent.every(([p, k]) => Number.isInteger(k) && k > 0 && s.alive[p]) || total !== want) bad(`보급 창고의 총 ${want}자루를 나눠 줘요`);
    ent.forEach(([p, k]) => { s.guns[p] += k; s.supply -= k; });
    ev(s, { k: "supply", d: ent.map(([p, k]) => [p, k]), why: "stash" });
  } else bad("이 의식은 확인만 해요");
  s.rit = null;
  advance(s, ctx);
}
function endNavigation(s, ctx) {
  s.off = OFF_DUTY(s.n).map(k => s.team[k]).filter(p => p >= 0); // 이번 항해의 사람에게 푯말(전에 쉬던 사람은 풀림)
  ev(s, { k: "off", off: [...s.off] });
  s.team = null; s.arch = []; s.archUsed = []; s.smug = []; s.emergency = false; s.round++;
  enterAppoint(s, ctx);
}
function finish(s, win, why) {
  s.win = win; s.why = why; s.phase = "end"; s.queue = []; s.side = null; s.tgt = null; s.rit = null; s.tie = null;
  ev(s, { k: "end", win, why, fac: [...s.fac], orig: [...s.orig] });
}

// ───────── 캐릭터 카드 ─────────
const windowOf = s => (s.phase === "appoint" ? "appoint" : s.phase === "commit" ? "team" : WINDOWS.includes(s.phase) ? s.phase : null);
// 이 자리의 카드가 지금 쓸 수 있으면 대상 후보와 함께 돌려주고, 못 쓰면 null. 남의 카드는 알려 주지 않는다.
export function cardCan(s, seat) {
  if (seat < 0 || !s.alive[seat] || s.side || s.phase === "end") return null;
  const c = s.chars[seat], ch = CHAR_BY_ID[c.id], w = windowOf(s);
  if (c.up || !w || (ch.win !== "any" && ch.win !== w)) return null;
  const alive = aliveList(s), others = alive.filter(p => p !== seat);
  const team = [s.captain, s.lt].filter(p => p >= 0 && s.alive[p]);
  const info = { id: c.id, tgt: ch.tgt, win: ch.win, cands: [] };
  switch (c.id) {
    case "agitator": case "minstrel": info.cands = alive; break;
    case "archivist": case "smuggler": info.cands = team; break;
    case "bosun": if (s.lt < 0 || s.nav < 0) return null; break;
    case "cook": if (nextCaptain(s) < 0) return null; break;
    case "consultant": if (s.emergency || s.ap.ltBy >= 0 || seat === s.captain || teamBase(s).length < 2) return null; break;
    case "collector": info.cands = [s.captain, s.lt, s.nav].filter(p => p >= 0 && s.alive[p]); if (!info.cands.length) return null; break;
    case "equalizer": if (s.eq) return null; break;
    case "gunslinger": if (s.supply < 1) return null; break;
    case "gunsmith": if (avail(s, seat) < 1) return null; break;
    case "herbalist": {
      const recv = alive.filter(p => !s.off.includes(p));
      if (!s.off.length || !recv.length) return null;
      info.cands = recv; info.from = [...s.off]; break;
    }
    case "instigator": info.cands = others.filter(p => p !== s.captain && !s.bar.includes(p)); if (!info.cands.length) return null; break;
    case "kleptomaniac": info.cands = others.filter(p => avail(s, p) > 0); if (!info.cands.length) return null; break;
    case "lookout": if (!s.deck.length && !s.disc.length) return null; break;
    case "strategist": if (s.strat.includes(seat)) return null; break;
    case "mentor": info.cands = [...alive.filter(p => s.chars[p].up), seat]; if (info.cands.length < 2) return null; break;
    case "peacemaker": case "troublemaker": info.cands = alive.filter(p => s.rev?.[p] > 0); if (!info.cands.length) return null; break;
    case "rabble": if (s.rabble) return null; break;
    case "spiritualist": if (alive.length < 3) return null; info.cands = alive; info.recv = alive; break;
  }
  return info;
}
function useCard(s, seat, a, ctx) {
  const info = cardCan(s, seat);
  if (!info) bad("지금은 이 카드를 쓸 수 없어요");
  const id = info.id, ps = Array.isArray(a.ps) ? a.ps.map(Number) : [];
  const need = { none: 0, p1: 1, p1t: 1, cl: 1, used: 1, p2: 2, p3: 2 }[info.tgt];
  if (ps.length !== need || new Set(ps).size !== need || !ps.every(p => info.cands.includes(p))) bad("대상을 다시 골라 주세요");
  const t = ps[0];
  let to = null, from = null;
  if (id === "spiritualist") { to = Number(a.to); if (!info.recv.includes(to) || ps.includes(to)) bad("받을 사람을 다시 골라 주세요"); }
  if (id === "herbalist") { from = info.from.length === 1 && a.from == null ? info.from[0] : Number(a.from); if (!info.from.includes(from) || from === t) bad("옮길 푯말과 받을 사람을 다시 골라 주세요"); }
  s.chars[seat].up = true;
  ev(s, { k: "card", p: seat, id, ps, to, from });
  let teamCard = false;
  switch (id) {
    case "agitator": ps.forEach(p => { if (!s.agit.includes(p)) s.agit.push(p); }); teamCard = true; break;
    case "archivist": s.arch.push(t); break;
    case "smuggler": s.smug.push(t); break;
    case "bosun": [s.lt, s.nav] = [s.nav, s.lt]; ev(s, { k: "swap", lt: s.lt, nav: s.nav }); break;
    case "cook": {
      const nx = nextCaptain(s);
      changeCaptain(s, nx, "cook"); s.lt = -1; s.nav = -1; s.round++;
      return enterAppoint(s, ctx);
    }
    case "consultant": s.ap.ltBy = seat; break;
    case "collector": {
      const team = [s.captain, s.lt, s.nav].filter(p => p >= 0 && p !== t && s.alive[p]), d = [];
      for (const p of team) if (avail(s, t) > 0) { s.guns[t]--; s.guns[p]++; d.push([t, p]); }
      ev(s, { k: "give", d }); teamCard = true; break;
    }
    case "equalizer": s.eq = true; teamCard = true; break;
    case "gunslinger": { const k = Math.min(2, s.supply); s.guns[seat] += k; s.supply -= k; ev(s, { k: "supply", d: [[seat, k]], why: "gunslinger" }); break; }
    case "gunsmith": s.guns[seat]--; s.supply++; ev(s, { k: "supply", d: [[seat, -1]], why: "gunsmith" }); break;
    case "herbalist": s.off = s.off.map(p => (p === from ? t : p)); ev(s, { k: "offmove", from, to: t }); break;
    case "instigator": s.inst.push({ by: seat, to: t, ok: null }); s.side = { k: "inst", seat: t, by: seat, resume: false }; break;
    case "kleptomaniac": s.guns[t]--; s.guns[seat]++; ev(s, { k: "give", d: [[t, seat]] }); break;
    case "lookout": {
      if (!s.deck.length) { s.deck = shuffle(s.disc.splice(0), ctx.rng); ev(s, { k: "reshuffle", n: s.deck.length }); }
      s.side = { k: "look", seat, card: { ...s.deck[s.deck.length - 1] }, resume: false }; break;
    }
    case "strategist": s.strat.push(seat); break;
    case "mentor": s.chars[t].up = false; break;
    case "minstrel": ps.forEach(p => { if (!s.bar.includes(p)) s.bar.push(p); }); teamCard = true; break;
    case "peacemaker": s.pm.push(t); break;
    case "rabble": s.rabble = true; break;
    case "spiritualist": { const d = []; for (const p of ps) if (avail(s, p) > 0) { s.guns[p]--; s.guns[to]++; d.push([p, to]); } ev(s, { k: "give", d }); break; }
    case "troublemaker": s.dbl.push(t); break;
  }
  if (s.phase === "commit") {
    if (teamCard) { for (const p of participants(s)) if (s.guns[p] > 0) { s.rdy[p] = false; s.auto = s.auto.filter(x => x !== p); } }
    syncCommit(s, ctx);
  } else if (WINDOWS.includes(s.phase)) {
    // 카드 연출이 끝난 뒤에도 다른 사람이 받아칠 틈이 남게 늘린다(카드는 한 사람 한 번이라 끝없이 늘지는 않는다)
    s.untilMax = Math.max(s.untilMax, s.busy + WINDOW_EXTEND_MS);
    s.until = Math.min(s.untilMax, Math.max(s.until + WINDOW_EXTEND_MS, s.busy + WINDOW_EXTEND_MS)); s.ready = [];
  }
}

// ───────── 행동 ─────────
export function apply(s, seat, a, c) {
  const ctx = norm(c);
  if (!a || typeof a.t !== "string") bad("알 수 없는 행동이에요");
  if (s.phase === "end") bad("판이 끝났어요");
  const leaderOk = s.phase === "ritual" && seat === leaderSeat(s);
  if (!(seat >= 0 && seat < s.n)) bad("자리가 없어요");
  if (!s.alive[seat] && !leaderOk && !(s.side && s.side.seat === seat)) bad("탈락해서 할 수 없어요");
  if (s.side) {
    if (seat !== s.side.seat) bad("다른 사람이 카드를 확인하는 중이에요");
    return timed(s, ctx, () => doSide(s, seat, a, ctx));
  }
  const acts = {
    card: () => useCard(s, seat, a, ctx), ready: () => doReady(s, seat, ctx), appoint: () => doAppoint(s, seat, a, ctx),
    commit: () => doCommit(s, seat, a, ctx), tie: () => doTie(s, seat, a, ctx), keep: () => doKeep(s, seat, a, ctx),
    redo: () => doRedo(s, seat, ctx), nav: () => doNav(s, seat, a, ctx), jump: () => doJump(s, seat, ctx),
    target: () => doTarget(s, seat, a, ctx), ritual: () => doRitual(s, seat, a, ctx)
  };
  if (!Object.hasOwn(acts, a.t)) bad("지금은 할 수 없는 동작이에요");
  return timed(s, ctx, acts[a.t]);
}
export function turn(s) {
  if (s.phase === "end") return [];
  if (s.side) return [s.side.seat];
  switch (s.phase) {
    case "appoint": return [s.ap.ltBy >= 0 && s.lt < 0 && !s.emergency ? s.ap.ltBy : s.captain];
    case "commit": return participants(s).filter(p => !s.rdy[p]);
    case "shown": case "draw": case "yellow": return aliveList(s).filter(p => !s.ready.includes(p));
    case "tie": return [s.tie.chooser];
    case "deal": return range(s.n).filter(p => s.hand[p]);
    case "logbook": return [s.nav];
    case "target": return [s.captain];
    case "ritual": return [leaderSeat(s)];
  }
  return [];
}
export function over(s) {
  if (s.phase !== "end") return null;
  const won = p => TEAM_OF[s.fac[p]] === s.win;
  const order = range(s.n).sort((a, b) => won(b) - won(a) || a - b);
  return { text: `${TEAM_KO[s.win]} 승리 (${s.why})`, rank: order.map(p => [p, `${FACTION_KO[s.orig[p]]}${s.orig[p] !== s.fac[p] ? ", 신도가 됨" : ""}, ${won(p) ? "이김" : "짐"}`]) };
}

// ───────── 보이는 것 ─────────
// 교단장이 하는 일은 누가 하는지가 비밀이라, 그 단계의 "차례"는 본인에게만 알린다.
const secretTurn = s => s.phase === "ritual" || s.side?.k === "cultsearch";
const sidePayload = sd => { const { k, seat, resume, ...rest } = sd; return { k, ...rest }; };
const publicSide = (s, seat) => (!s.side ? null : s.side.k === "cultsearch" ? (seat === s.side.seat ? { k: "cultsearch", seat } : { k: "cultsearch" }) : { k: s.side.k, seat: s.side.seat, by: s.side.by ?? null });

export function view(s, seat = -1) {
  const me = seat >= 0 && seat < s.n ? seat : -1, end = s.phase === "end", L = leaderSeat(s);
  const raw = turn(s);
  const v = {
    n: s.n, map: s.map, gid: s.gid, seq: s.seq, phase: s.phase, round: s.round, navs: s.navs, firstCap: s.firstCap,
    ship: s.ship, trail: s.trail, captain: s.captain, lt: s.lt, nav: s.nav, emergency: s.emergency, team: s.team, off: s.off,
    players: range(s.n).map(p => ({
      seat: p, alive: s.alive[p], mute: s.mute[p], guns: s.guns[p], off: s.off.includes(p), tok: s.tok[p], not: s.flog[p],
      resume: s.resume[p], charUp: s.chars[p].up, char: s.chars[p].up || end ? s.chars[p].id : null
    })),
    supply: s.supply, deckN: s.deck.length, discN: s.disc.length, ritualsLeft: s.rituals.length, ritualsSeen: s.seen,
    need: needNow(s), mods: { eq: s.eq, agit: s.agit, bar: s.bar, rabble: s.rabble, dbl: s.dbl, pm: s.pm, strat: s.strat },
    commit: s.phase === "commit" ? { who: participants(s), ready: participants(s).filter(p => s.rdy[p]) } : null,
    rev: s.phase === "shown" || s.phase === "tie" ? s.rev : null,
    window: WINDOWS.includes(s.phase) ? { k: s.phase, until: s.until, untilMax: s.untilMax, ready: s.ready, paused: !!s.side } : null,
    tie: s.tie, tgt: s.tgt ? { k: s.tgt.k, who: s.captain, cands: s.tgt.cands } : null,
    side: publicSide(s, me), dealing: s.phase === "deal" ? range(s.n).filter(p => s.hand[p]) : null,
    bookN: s.phase === "logbook" ? s.book.length : 0,
    ritual: s.phase === "ritual" ? { r: s.rit.r } : null,
    last: s.last, win: s.win, why: s.why, final: end ? { fac: s.fac, orig: s.orig } : null,
    turn: secretTurn(s) ? (me >= 0 && raw.includes(me) ? [me] : []) : raw,
    evs: s.evs.filter(e => e.only == null || e.only === me).map(({ only, ...e }) => e),
    log: s.log, me: null, can: {}
  };
  if (me >= 0) {
    const m = {
      seat: me, faction: s.fac[me], orig: s.orig[me], know: s.know[me], char: { id: s.chars[me].id, up: s.chars[me].up },
      hand: s.hand[me], book: s.phase === "logbook" && me === s.nav ? s.book : null,
      draft: s.cm[me], committed: !!s.rdy[me] && s.phase === "commit", redo: !!s.hand[me] && s.arch.includes(me) && !s.archUsed.includes(me),
      side: s.side && s.side.seat === me ? sidePayload(s.side) : null
    };
    v.me = m; v.can = canBlock(s, me, L);
  }
  return v;
}
function canBlock(s, seat, L) {
  const can = {};
  if (s.phase === "end") return can;
  if (s.side) { if (s.side.seat === seat) can.side = sidePayload(s.side); return can; }
  const alive = s.alive[seat];
  switch (s.phase) {
    case "appoint":
      if (!alive) break;
      if (s.emergency) { if (seat === s.captain) can.appoint = { need: ["nav"], nav: emergencyCands(s) }; }
      else if (s.ap.ltBy >= 0 && s.lt < 0) { if (seat === s.ap.ltBy) can.appoint = { need: ["lt"], lt: candidates(s, 2) }; }
      else if (seat === s.captain) can.appoint = s.lt >= 0 ? { need: ["nav"], nav: candidates(s, 1, [s.lt]) } : { need: ["lt", "nav"], lt: candidates(s, 2), nav: candidates(s, 2) };
      break;
    case "commit":
      if (participants(s).includes(seat) && !s.rdy[seat]) can.commit = { min: gunMin(s, seat), max: gunMax(s, seat) };
      break;
    case "shown": case "draw": case "yellow":
      if (alive && !s.ready.includes(seat)) can.ready = true;
      break;
    case "tie": if (seat === s.tie.chooser) can.tie = { cands: s.tie.cands }; break;
    case "deal": if (s.hand[seat]) can.keep = { cards: s.hand[seat], redo: s.arch.includes(seat) && !s.archUsed.includes(seat) }; break;
    case "logbook": if (seat === s.nav) can.nav = { cards: s.book, jump: true }; break;
    case "target": if (seat === s.captain) can.target = { k: s.tgt.k, cands: s.tgt.cands }; break;
    case "ritual":
      if (seat === L) {
        can.ritual = { r: s.rit.r };
        if (s.rit.r === "convert") can.ritual.list = convertible(s);
        if (s.rit.r === "stash") { can.ritual.total = Math.min(3, s.supply); can.ritual.cands = aliveList(s); }
      }
      break;
  }
  const c = cardCan(s, seat);
  if (c) can.card = c;
  return can;
}
export const badge = (v, i) => (v.players[i].alive ? `총 ${v.players[i].guns}` : "탈락");

// ───────── 봇 ─────────
// 봇은 자기 자리에서 보이는 view만으로 판단한다. 선원은 파랑, 해적은 빨강, 교단은 노랑을 좋아하고 아는 만큼 편을 고른다.
// 0 이상 1 미만의 고정된 수. 같은 결정 순간(mark)의 같은 자리는 다시 물어도 같은 생각 시간이 나온다.
const unit = (...xs) => { let h = 2166136261; for (const x of xs) { h ^= x >>> 0; h = Math.imul(h, 16777619); h ^= h >>> 13; } return (h >>> 0) / 4294967296; };
// 봇이 움직일 때까지 남은 시간: 앞선 연출이 끝나고(busy), 결정 순간(mark)부터 생각 시간이 지난 뒤
function botDelay(s, seat, now, side) {
  const [lo, hi] = THINK_MS[side ? "side" : s.phase === "appoint" && s.ap.ltBy >= 0 && s.lt < 0 ? "consult" : s.phase] || THINK_FALLBACK;
  const at = Math.max(s.busy, s.mark + lo + (hi - lo) * unit(s.gid, s.mark % 4294967296, seat + 1));
  return Math.max(BOT_MIN_MS, at - now);
}
// 칸마다 세 바다(해적 만, 선원 항구, 크라켄)까지 가장 적게 몇 번 움직이면 닿는지. 지도마다 한 번만 센다.
const REACH = {}, FAR = 20;
function reach(mapId) {
  if (REACH[mapId]) return REACH[mapId];
  const nodes = Object.entries(MAPS[mapId].nodes), out = {};
  for (const [z, team] of Object.entries(ZONE_WIN)) {
    const d = { [z]: 0 }, q = [z];
    while (q.length) { const x = q.shift(); for (const [id, nd] of nodes) if (d[id] == null && Object.values(nd.p).some(([to]) => to === x)) { d[id] = d[x] + 1; q.push(id); } }
    out[team] = d;
  }
  return (REACH[mapId] = out);
}
// 배가 그 칸에 가면 내 진영에 얼마나 좋은지: 내 바다에 가까울수록, 남의 바다에서 멀수록 높다
function worth(mapId, at, goal) {
  if (ZONE_WIN[at]) return ZONE_WIN[at] === goal ? 100 : -100;
  const r = reach(mapId), far = t => r[t][at] ?? FAR;
  return -far(goal) + .5 * Math.min(...Object.keys(r).filter(t => t !== goal).map(far));
}
export function bot(s, seat, rng, c) {
  const v = view(s, seat), can = v.can, me = v.me;
  if (!me) return null;
  const delay = botDelay(s, seat, c?.now ?? Date.now(), !!can.side);
  const R = a => ({ a, delay });
  const goal = TEAM_OF[me.faction], gc = GOAL_COLOR[goal];
  const ally = p => p === seat || (me.know[p] && TEAM_OF[me.know[p]] === goal);
  const foe = p => !!me.know[p] && TEAM_OF[me.know[p]] !== goal;
  const sus = p => {
    if (p === seat) return -3;
    if (foe(p)) return 3;
    if (ally(p)) return -3;
    let x = 0;
    for (const k of v.players[p].resume) x += goal === "cult" ? (k.color === "Y" ? -.5 : 0) : k.color === gc ? -.4 : .4;
    if (goal === "sailor" && v.players[p].not.includes("sailor")) x += 1;
    if (goal === "pirate" && v.players[p].not.includes("pirate")) x += 1;
    return x + (rng() - .5);
  };
  const byTrust = list => [...list].sort((a, b) => sus(a) - sus(b));
  const rndOf = list => list[Math.floor(rng() * list.length)];
  const good = k => (goal === "cult" ? (k.color === "Y" ? 1 : rng() * .8) : k.color === gc ? 1 : 0);

  if (can.side) {
    const sd = can.side;
    if (sd.k === "scope" || sd.k === "look") return R({ t: "side", discard: good(sd.card) < .5 && rng() < .75 });
    if (sd.k === "inst") return R({ t: "side", accept: rng() < .35 });
    return R({ t: "ack" });
  }
  if (can.tie) return R({ t: "tie", p: rndOf(can.tie.cands) });
  if (can.target) {
    const k = can.target.k, cs = can.target.cands;
    if (k === "feed") {
      let pool = cs.filter(p => !(goal === "cult" && ally(p)) && !ally(p));
      if (!pool.length) pool = cs;
      return R({ t: "target", p: foe(pool[0]) ? pool[0] : byTrust(pool).reverse()[0] });
    }
    if (k === "cabin" || k === "flog") return R({ t: "target", p: rndOf(cs.filter(p => !me.know[p]).length ? cs.filter(p => !me.know[p]) : cs) });
    if (k === "tongue") return R({ t: "target", p: byTrust(cs).reverse()[0] });
    return R({ t: "target", p: rndOf(cs) });
  }
  if (can.ritual) {
    const rt = can.ritual;
    if (rt.r === "convert") return R({ t: "ritual", p: rt.list.length ? rndOf(rt.list) : -1 });
    const give = {}; let left = rt.total;
    const friends = rt.cands.filter(p => ally(p));
    while (left > 0) { const p = rndOf(friends.length ? friends : rt.cands); give[p] = (give[p] || 0) + 1; left--; }
    return R({ t: "ritual", give });
  }
  if (can.card && rng() < (can.ready ? .3 : .12)) {
    const a = botCard(can.card, v, seat, rng, ally, foe);
    if (a) return R(a);
  }
  if (can.appoint) {
    const ap = can.appoint;
    if (ap.need.length === 2) { const o = byTrust(ap.lt); return R({ t: "appoint", lt: o[0], nav: o[1] }); }
    return R({ t: "appoint", [ap.need[0]]: byTrust(ap[ap.need[0]])[0] });
  }
  // 카드는 색만 보지 않고 배가 실제로 갈 칸을 따져 고른다(같은 노랑도 칸에 따라 해적 만으로 간다)
  const goTo = k => MAPS[v.map].nodes[v.ship]?.p[k.color]?.[0];
  const worthOf = k => (goTo(k) ? worth(v.map, goTo(k), goal) : 0) + rng() * .2;
  if (can.keep) {
    const ks = can.keep, sc = ks.cards.map(worthOf);
    if (ks.redo && Math.max(...ks.cards.map(good)) < .5 && rng() < .5) return R({ t: "redo" });
    return R({ t: "keep", i: sc.indexOf(Math.max(...sc)) });
  }
  if (can.nav) {
    const sc = can.nav.cards.map(worthOf), best = Math.max(...sc);
    if (best < -50 && rng() < .9) return R({ t: "jump" }); // 두 장 다 남의 바다로 가면 뛰어내려 막는다
    return R({ t: "nav", i: sc.indexOf(best) });
  }
  if (can.commit) {
    const team = [v.captain, v.lt, v.nav].filter(p => p >= 0 && p !== seat);
    const worry = team.length ? team.reduce((x, p) => x + sus(p), 0) / team.length : 0;
    // 배가 내 목적지와 반대로 많이 기울었을수록 반란에 더 건다
    const col = MAPS[v.map].nodes[v.ship]?.c ?? 0, drift = goal === "sailor" ? -col : goal === "pirate" ? col : Math.abs(col) - 1;
    const against = Math.min(.9, Math.max(.06, .1 + worry * .22 + Math.max(0, drift) * .12));
    const { min, max } = can.commit;
    let n = rng() < against ? max : rng() < .08 ? Math.min(max, 1) : 0;
    if (rng() < .3 && n > 1) n = 1 + Math.floor(rng() * n);
    return R({ t: "commit", n: Math.max(min, Math.min(max, n)) });
  }
  if (can.ready) return R({ t: "ready" });
  return null;
}
function botCard(info, v, seat, rng, ally, foe) {
  const pickN = (list, k) => { const l = [...list]; const out = []; while (out.length < k && l.length) out.push(l.splice(Math.floor(rng() * l.length), 1)[0]); return out; };
  const a = { t: "card", ps: [] };
  const c = info.cands;
  switch (info.tgt) {
    case "none": return a;
    case "p1": case "p1t": case "cl": case "used": {
      let list = c.filter(p => p !== seat);
      if (info.id === "mentor") list = list.filter(p => p !== seat);
      if (info.id === "kleptomaniac" || info.id === "instigator" || info.id === "troublemaker") list = list.filter(p => !ally(p) || rng() < .3);
      if (info.id === "archivist" || info.id === "smuggler") list = c.filter(p => ally(p) || rng() < .5);
      if (info.id === "collector") list = c.filter(p => !ally(p));
      if (info.id === "herbalist") { list = c.filter(p => p !== seat || rng() < .5); }
      if (!list.length) return null;
      a.ps = [list[Math.floor(rng() * list.length)]];
      if (info.id === "herbalist") { if (info.from.length === 1 && a.ps[0] === info.from[0]) return null; a.from = info.from.filter(f => f !== a.ps[0])[Math.floor(rng() * (info.from.length - (info.from.includes(a.ps[0]) ? 1 : 0)))]; if (a.from == null) return null; }
      return a;
    }
    case "p2": { if (c.length < 2) return null; a.ps = pickN(c.filter(p => !ally(p)).length >= 2 ? c.filter(p => !ally(p)) : c, 2); return a; }
    case "p3": {
      if (c.length < 3) return null;
      const r = pickN(info.recv.filter(p => ally(p)).length ? info.recv.filter(p => ally(p)) : info.recv, 1)[0];
      const two = pickN(c.filter(p => p !== r), 2); if (two.length < 2) return null;
      a.ps = two; a.to = r; return a;
    }
  }
  return null;
}
