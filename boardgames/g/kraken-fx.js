// 안개 바다 항해 연출. v.evs의 q 번호를 기억해 새 사건만 한 번씩, 순서대로 재생한다(contract.md 8장).
// 연출은 판 위 body 층(.krk-fxl)에 떠다니는 조각(flyer)과, 화면을 다시 그려도 이어 붙이는 DOM 애니메이션으로 나뉜다.
// 입력은 막지 않는다. 화면 상태(배 위치, 카드)는 이미 최종 값이고, 연출 중에는 그 자리를 잠깐 가려(hold) 날아와 앉는 모양으로 보여 준다.
import { MAPS, CHAR_BY_ID, CHAR_ART, RITUAL_KO, FACTION_KO } from "./kraken-data.js";
import { curve, placeXY, supplyLine } from "./kraken-board.js";
import { img, ART, CHIP_IMG, RIT_IMG, GOAL_KO, TEAM_KO, navCard } from "./kraken-bits.js";

const DOC = typeof document !== "undefined";
// 시간(ms). 한 연출 0.4~1.4초, 큰 순간만 길게.
const MS = {
  fly: 480, flyShort: 380, deal: 420, dealGap: 70, flip: 360, pop: 260, count: 300, shake: 900, bookFly: 340,
  ship: 900, arrow: 420, ripple: 560, plate: 1100, flash: 420, cardShow: 1000, halo: 700, big: 1500,
  tentacle: 560, pull: 480, fistGap: 110, chipGap: 260, winChip: 250, hold: 900
};
const ARC_PX = 56;              // 날아가는 조각이 위로 휘는 높이
const FLY_SAMPLES = 14;
const BACKLOG_FAST_AT = 4, BACKLOG_SPEED = 0.55;   // 밀린 사건이 많으면 빠르게
const HANDLER_MAX_MS = 6000;
const HOLD_MAX_MS = 7000;       // 가려 둔 자리를 풀어 주는 최대 시간(연출이 끊겨도 영영 안 보이는 일을 막는다)
const SHAKE_DEG = 6, SHAKE_SWINGS = 8;   // 일지 흔들기: 좌우 ±6도, 4번 왕복(8번 휘두름)
const BOOK_SIZE = [150, 116], CARD_BIG = [150, 210], CHAR_BIG = [150, 200], GUN_SIZE = [34, 22], FIST_SIZE = [36, 54], BADGE_SIZE = 44;

const S = { gid: null, q: 0, queue: [], busy: false, v: null, me: -1, names: [], redraw: null, holds: new Map(), doms: new Set(), book: null, speed: 1, layer: null, pre: new Map() };

// ───────── 바탕 도구 ─────────
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const sleep = ms => new Promise(r => setTimeout(r, ms * S.speed));
const root = () => (DOC ? document.querySelector(".krk") : null);
const q1 = s => root()?.querySelector(s);
const nm = p => S.names[p] ?? "";
const rectOfEl = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; };
const mid = (w, h) => ({ x: innerWidth / 2 - w / 2, y: innerHeight / 2 - h / 2, w, h, cx: innerWidth / 2, cy: innerHeight / 2 });
const rectOf = (sel, fb) => { const e = q1(sel); const r = e && rectOfEl(e); return r && r.w ? r : (fb ?? mid(60, 80)); };
const face = p => rectOf(`[data-k="ch${p}"]`);
const around = (r, w, h) => ({ x: r.cx - w / 2, y: r.cy - h / 2, w, h, cx: r.cx, cy: r.cy });
const seaRect = () => { const e = q1(".krk-sea"); return e ? rectOfEl(e) : mid(300, 300); };
const ease = t => (t < .5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
const easeOut = t => 1 - (1 - t) ** 3;
const lerp = (a, b, t) => a + (b - a) * t;
const fin = a => (a?.finished ?? Promise.resolve()).catch(() => {});

function layer() {
  if (!S.layer || !S.layer.isConnected) { S.layer = document.createElement("div"); S.layer.className = "krk-fxl"; S.layer.addEventListener("error", e => { if (/^(img|image)$/i.test(e.target.tagName)) e.target.classList.add("noart"); }, true); document.body.appendChild(S.layer); }
  return S.layer;
}
// 떠다니는 조각: 겉(.krk-fly)이 자리와 크기, 속(.in)이 흔들기와 뒤집기
function mk(html, r, cls = "") {
  const e = document.createElement("div");
  e.className = "krk-fly " + cls; e.innerHTML = `<div class="in">${html}</div>`;
  Object.assign(e.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
  layer().appendChild(e); return e;
}
const gone = (e, fade = 160) => fin(e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fade * S.speed, fill: "forwards" })).then(() => e.remove());
// a 자리에서 b 자리로 날리는 곡선 이동(크기는 너비 비율로, 위로 휘고 돌며 날아감)
function fly(e, a, b, { dur = MS.fly, arc = ARC_PX, rot = 0, spin = 0, scaleTo, ease: ez = ease } = {}) {
  const sc = scaleTo ?? (b.w / a.w || 1), kf = [];
  for (let i = 0; i <= FLY_SAMPLES; i++) {
    const t = i / FLY_SAMPLES, k = ez(t);
    kf.push({ transform: `translate(${(lerp(a.cx, b.cx, k) - a.cx).toFixed(1)}px, ${(lerp(a.cy, b.cy, k) - a.cy - arc * Math.sin(Math.PI * t)).toFixed(1)}px) rotate(${(rot * Math.sin(Math.PI * t) + spin * k).toFixed(1)}deg) scale(${lerp(1, sc, k).toFixed(3)})`, offset: t });
  }
  return fin(e.animate(kf, { duration: dur * S.speed, easing: "linear", fill: "forwards" }));
}
const flip = (inner, from = 180, dur = MS.flip) => fin(inner.animate([{ transform: `rotateY(${from}deg)` }, { transform: "rotateY(0deg)" }], { duration: dur * S.speed, easing: "cubic-bezier(.3,.8,.3,1)", fill: "forwards" }));
const popKf = [{ transform: "scale(.4)", offset: 0 }, { transform: "scale(1.25)", offset: .55 }, { transform: "scale(.94)", offset: .8 }, { transform: "scale(1)", offset: 1 }];
const popAnim = (e, dur = MS.pop) => e && fin(e.animate(popKf, { duration: dur * S.speed, easing: "ease-out" }));

// 카드 앞뒤 두 면(뒤집을 수 있는 조각)
const twoFace = (back, front) => `<div class="cf"><div class="b">${back}</div><div class="f">${front}</div></div>`;
const NAV_BACK = img("nav-back", "full"), CH_BACK = img("ch-back", "full");
const chFront = id => `${img("ch-" + CHAR_ART[id], "full")}<span class="cfn">${CHAR_BY_ID[id].ko}</span>`;

// ───────── 가려 두기(hold)와 화면을 다시 그려도 이어 붙는 DOM 애니메이션 ─────────
function hold(sel, max = HOLD_MAX_MS) {
  const t = S.holds.get(sel); if (t) clearTimeout(t.timer);
  S.holds.set(sel, { timer: setTimeout(() => release(sel), max) });
  root()?.querySelectorAll(sel).forEach(e => e.classList.add("fx-hold"));
}
function release(sel) {
  const t = S.holds.get(sel); if (t) clearTimeout(t.timer);
  S.holds.delete(sel);
  root()?.querySelectorAll(sel).forEach(e => e.classList.remove("fx-hold"));
}
function applyHolds() { for (const sel of S.holds.keys()) root()?.querySelectorAll(sel).forEach(e => e.classList.add("fx-hold")); }

function playDom(ent, elapsed) {
  root()?.querySelectorAll(ent.sel).forEach((e, i) => {
    const a = e.animate(ent.frames, { ...ent.opts, delay: ((ent.opts.delay || 0) + (ent.stagger ? ent.stagger(e, i) : 0)) * S.speed, duration: ent.opts.duration * S.speed, fill: "backwards" });
    a.currentTime = elapsed;
  });
}
function dom(sel, frames, opts, stagger) {
  const ent = { sel, frames, opts, stagger, t0: performance.now(), total: ((opts.delay || 0) + (stagger ? 1200 : 0) + opts.duration) * S.speed };
  S.doms.add(ent); playDom(ent, 0);
  return sleepRaw(ent.total);
}
const sleepRaw = ms => new Promise(r => setTimeout(r, ms));
function resumeDoms() {
  const now = performance.now();
  for (const ent of [...S.doms]) { const el = now - ent.t0; if (el >= ent.total) S.doms.delete(ent); else if (el > 30) playDom(ent, el); }
}

// ───────── 사건 받기 ─────────
// 화면을 그리기 전에 부른다: 새 사건을 줄에 넣고, 아직 안 보여 준 배 이동은 이전 칸에 두게 한다.
export function ingest(v, me, names, redraw) {
  if (!DOC) return;
  S.v = v; S.me = me; S.names = names; S.redraw = redraw;
  if (S.gid !== v.gid) {
    S.gid = v.gid; S.queue = []; S.holds.clear(); S.doms.clear();
    const fresh = v.evs.some(e => e.k === "deal") && v.seq <= 2;
    S.q = fresh ? 0 : v.seq;
  }
  const news = v.evs.filter(e => e.q > S.q);
  if (!news.length) return;
  S.q = Math.max(S.q, ...news.map(e => e.q));
  if (reduced()) return;
  for (const e of news) { if (H[e.k]) { S.queue.push(e); PRE[e.k]?.(e); } }
}
// 지금 연출 차례가 안 된 배 이동을 뺀 판 보기(배가 미리 도착해 있지 않게)
export function boardView(v) {
  const pend = S.queue.filter(e => e.k === "move");
  if (!pend.length || v.gid !== S.gid) return v;
  return { ...v, ship: pend[0].from, trail: v.trail.slice(0, Math.max(1, v.trail.length - pend.length)) };
}
// 화면을 그린 뒤 부른다: 가려 둔 것과 진행 중인 애니메이션을 새 DOM에 이어 붙이고, 줄을 돌린다.
export function runFx(el) {
  if (!DOC || !el?.isConnected) return;
  applyHolds(); resumeDoms();
  pump();
}
async function pump() {
  if (S.busy) return;
  S.busy = true;
  try {
    while (S.queue.length) {
      const e = S.queue.shift();
      S.speed = S.queue.length >= BACKLOG_FAST_AT ? BACKLOG_SPEED : 1;
      try { await Promise.race([H[e.k](e), sleepRaw(HANDLER_MAX_MS)]); } catch (err) { console.warn("연출 오류", e.k, err); }
    }
  } finally { S.busy = false; S.speed = 1; if (S.book && !S.queue.length) setTimeout(() => { if (!S.busy && S.book) { S.book.remove(); S.book = null; } }, 2500); }
}

// ───────── 조각 만들기 도우미 ─────────
const gunAt = r => mk(img("gun", "full"), around(r, GUN_SIZE[0], GUN_SIZE[1]));
const stat = a => rectOf(`[data-a="${a}"]`);
function bigText(txt, cls = "") { const e = document.createElement("div"); e.className = "krk-big " + cls; e.textContent = txt; layer().appendChild(e); return e; }
function plate(txt, sub, cls) {
  const e = document.createElement("div"); e.className = "krk-plate " + cls; e.innerHTML = `<b>${txt}</b>${sub ? `<small>${sub}</small>` : ""}`; layer().appendChild(e);
  return e;
}
function ring(r, cls) { const e = document.createElement("i"); e.className = "krk-ring " + cls; Object.assign(e.style, { left: r.cx + "px", top: r.cy + "px" }); layer().appendChild(e); return e; }
function discardFly(from, n = 1) {
  return Promise.all(Array.from({ length: n }, async (_, i) => {
    await sleepRaw(i * 80);
    const f = mk(NAV_BACK, around(from, 34, 48)), to = stat("disc");
    await fly(f, around(from, 34, 48), around(to, 22, 30), { dur: MS.flyShort, rot: 40 + i * 25, arc: 36 });
    await gone(f, 120);
  }));
}

// ───────── 사건마다 아껴 둘 것(사건이 줄에 들어올 때 바로) ─────────
const PRE = {
  appoint: e => { if (S.me !== e.cap) hold('[data-a="b-lt"],[data-a="b-nav"]'); },
  captain: () => hold('[data-a="cap"],[data-a="book"]'),
  nav: e => hold(`[data-k="rc${e.card.id}"]`),
  end: () => hold(".winart,.fchip"),
  deal: () => hold('[data-k^="ch"],[data-a="cap"],[data-a="book"]')
};

// ───────── 사건 연출 ─────────
const H = {
  // 시작: 진영 주머니(나만), 해적 모임, 캐릭터 카드 나눠 주기, 선장 카드 공개와 삼각모, 일지
  async deal(e) {
    const v = S.v;
    if (v.me) await chipReveal(v.me);
    const seats = v.players.map(p => p.seat), start = mid(70, 94);
    await Promise.all(seats.map(async (p, i) => {
      await sleepRaw(i * MS.dealGap);
      const f = mk(CH_BACK, start), to = face(p);
      await fly(f, start, to, { dur: MS.deal, arc: 30, rot: (i % 2 ? 1 : -1) * 14 });
      release(`[data-k="ch${p}"]`); gone(f, 100); popAnim(q1(`[data-k="ch${p}"]`), 220);
    }));
    await sleep(120);
    const cap = mk(twoFace(CH_BACK, chFront("captain")), around(face(e.first), 58, 74), "card");
    const big = mid(...CHAR_BIG);
    await fly(cap, around(face(e.first), 58, 74), big, { dur: 380, arc: 0 }); await flip(cap.firstChild, 180, MS.flip);
    await sleep(520);
    await fly(cap, big, around(face(e.first), 58, 74), { dur: 320, arc: 0 }); gone(cap, 120);
    // 삼각모와 일지가 새 선장에게 놓임
    const to = [["cap", "badge-cap", BADGE_SIZE], ["book", "logbook-closed", 46]];
    await Promise.all(to.map(async ([a, name, w], i) => {
      await sleepRaw(i * 100);
      const from = around(face(e.first), w, w), f = mk(img(name, "full"), mid(w * 2, w * 2));
      const dest = stat(a); await fly(f, mid(w * 2, w * 2), around(dest, w, w), { dur: MS.fly, arc: 50, rot: i ? -20 : 20 }); gone(f, 100);
      void from; release(`[data-a="${a}"]`); popAnim(q1(`[data-a="${a}"]`));
    }));
    release('[data-k^="ch"]');
  },

  async appoint(e) {
    const from = face(e.cap), jobs = [["badge-lt", e.lt, "b-lt"], ["badge-nav", e.nav, "b-nav"]].filter(([, p]) => p >= 0);
    if (S.me === e.cap) { jobs.forEach(([, , a]) => popAnim(q1(`[data-a="${a}"]`))); return; }
    await Promise.all(jobs.map(async ([name, , a], i) => {
      await sleepRaw(i * 120);
      const f = mk(img(name, "full"), around(from, BADGE_SIZE, BADGE_SIZE));
      await fly(f, around(from, BADGE_SIZE, BADGE_SIZE), around(stat(a), 24, 24), { dur: MS.flyShort, arc: 44, spin: 240 });
      gone(f, 100); release(`[data-a="${a}"]`); popAnim(q1(`[data-a="${a}"]`));
    }));
  },
  async consult(e) {
    const f = mk(img("badge-lt", "full"), around(face(e.p), BADGE_SIZE, BADGE_SIZE)), b = around(face(e.lt), 26, 26);
    await fly(f, around(face(e.p), BADGE_SIZE, BADGE_SIZE), b, { dur: MS.flyShort, arc: 40, spin: 200 }); gone(f, 100);
  },
  async ready(e) { dom(`.krk-p[data-p="${e.p}"] .fist`, popKf, { duration: 240 }); },

  // 총 공개: "충성을 보여라! 하나, 둘, 셋", 주먹(총)들이 가운데로 모였다 펴지며 사람 앞에 놓이고 합계가 올라감
  async reveal(e) {
    const who = e.rev.map((n, p) => [p, n]).filter(([, n]) => n > 0), sea = seaRect();
    hold(who.map(([p]) => `[data-a="tg${p}"]`).join(",") || ".none");
    const head = bigText("충성을 보여라!", "cry"); await sleep(MS.count * .8); head.remove();
    for (const w of ["하나", "둘", "셋"]) { const t = bigText(w, "count"); popAnim(t, MS.count); await sleep(MS.count); t.remove(); }
    const total = e.rev.reduce((a, b) => a + b, 0), num = bigText("0", "tally"); let sum = 0;
    const flyers = who.map(([p, n], i) => {
      const a = around(face(p), FIST_SIZE[0], FIST_SIZE[1]), ang = (i / Math.max(1, who.length)) * Math.PI * 2, c = { ...around({ cx: sea.cx + Math.cos(ang) * 46, cy: sea.cy + Math.sin(ang) * 30 }, FIST_SIZE[0], FIST_SIZE[1]) };
      return [p, n, mk(img("fist-blue", "full"), a), a, c];
    });
    await Promise.all(flyers.map(async ([p, n, f, a, c], i) => { await sleepRaw(i * MS.fistGap / 2); await fly(f, a, c, { dur: MS.flyShort, arc: 30, rot: 20 }); sum += n; num.textContent = sum; popAnim(num, 200); }));
    await sleep(260);
    await Promise.all(flyers.map(async ([p, n, f, a, c], i) => {
      await sleepRaw(i * MS.fistGap / 2);
      f.firstChild.innerHTML = img("gun", "full"); popAnim(f.firstChild, 200);
      const to = around(rectOf(`[data-a="tg${p}"]`, a), FIST_SIZE[0], FIST_SIZE[1]);
      await fly(f, c, to, { dur: MS.fly, arc: 22, rot: -14 }); gone(f, 80); release(`[data-a="tg${p}"]`); popAnim(q1(`[data-a="tg${p}"]`));
    }));
    void total; gone(num, 300);
  },

  // 반란 결과: 성공이면 빨간 번쩍, 판 흔들림, 명패가 탁, 낸 총이 창고로 쓸려 감. 실패는 조용히.
  async mutiny(e) {
    const sea = seaRect();
    if (!e.ok) {
      const pl = plate("반란 실패", `합계 ${e.total} / 필요 ${e.need}`, "fail");
      await fin(pl.animate([{ opacity: 0, transform: "translate(-50%, -40%)" }, { opacity: 1, transform: "translate(-50%, -50%)", offset: .25 }, { opacity: 1, transform: "translate(-50%, -50%)", offset: .8 }, { opacity: 0, transform: "translate(-50%, -56%)" }], { duration: 1000 * S.speed })); pl.remove(); return;
    }
    const fl = document.createElement("div"); fl.className = "krk-flash"; layer().appendChild(fl);
    fin(fl.animate([{ opacity: 0 }, { opacity: .7, offset: .12 }, { opacity: 0 }], { duration: 420 * S.speed })).then(() => fl.remove());
    const pic = document.createElement("img"); pic.className = "krk-flashimg"; pic.src = ART + "fx-mutiny.webp"; layer().appendChild(pic);
    fin(pic.animate([{ opacity: 0, transform: "translate(-50%, -50%) scale(1.08)" }, { opacity: .9, transform: "translate(-50%, -50%) scale(1)", offset: .2 }, { opacity: .9, offset: .7 }, { opacity: 0, transform: "translate(-50%, -50%) scale(1)" }], { duration: 1100 * S.speed })).then(() => pic.remove());
    dom(".krk-sea", [{ transform: "translateX(0)" }, { transform: "translateX(-9px)", offset: .12 }, { transform: "translateX(8px)", offset: .3 }, { transform: "translateX(-5px)", offset: .5 }, { transform: "translateX(3px)", offset: .72 }, { transform: "translateX(0)" }], { duration: 500, easing: "ease-out" });
    await sleep(260);
    const pl = plate("반란 성공", `합계 ${e.total} / 필요 ${e.need}`, "ok");
    const drop = fin(pl.animate([{ transform: "translate(-50%, -190%) rotate(-7deg)", opacity: 0 }, { transform: "translate(-50%, -46%) rotate(2deg)", opacity: 1, offset: .5 }, { transform: "translate(-50%, -53%) rotate(-1deg)", offset: .7 }, { transform: "translate(-50%, -50%) rotate(0deg)", opacity: 1, offset: .85 }, { transform: "translate(-50%, -50%)", opacity: 1 }], { duration: 560 * S.speed, fill: "forwards" }));
    const rev = S.v?.last?.mut?.rev || [], sup = stat("supply");
    await drop; await sleep(260);
    rev.forEach(async (n, p) => { for (let i = 0; i < Math.min(n, 3); i++) { await sleepRaw(i * 90 + p * 25); const a = around(face(p), GUN_SIZE[0], GUN_SIZE[1]), f = mk(img("gun", "full"), a); await fly(f, a, around(sup, 22, 14), { dur: 520, arc: 26, rot: 60 }); gone(f, 80); } });
    await sleep(520); pl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 * S.speed, fill: "forwards" }); await sleep(260); pl.remove(); void sea;
  },

  // 선장 교체: 삼각모와 일지가 새 선장에게 포물선으로 날아감(만취면 술병이 굴러감)
  async captain(e) {
    const a = around(face(e.from), BADGE_SIZE, BADGE_SIZE), b = around(rectOf('[data-a="cap"]', face(e.to)), 28, 28);
    const f = mk(img("badge-cap", "full"), a), bk = mk(img("logbook-closed", "full"), around(a, 40, 30));
    const jobs = [fly(f, a, b, { dur: 680, arc: 90, spin: 360 }), fly(bk, around(a, 40, 30), around(rectOf('[data-a="book"]', face(e.to)), 28, 22), { dur: 680, arc: 64, rot: -16 })];
    if (e.why === "drunk") { const bt = mk(img("ic-drunk", "full"), around(a, 40, 40)); jobs.push(fly(bt, around(a, 40, 40), around(face(e.to), 40, 40), { dur: 760, arc: 20, spin: 540 }).then(() => gone(bt, 160))); }
    await Promise.all(jobs); gone(f, 100); gone(bk, 100); release('[data-a="cap"],[data-a="book"]');
    popAnim(q1('[data-a="cap"]')); popAnim(q1('[data-a="book"]'));
  },

  // 항로 카드 나눠 줌: 더미에서 엎어져 날아오고, 내 것만 내 칸에서 뒤집힘
  async dealt(e) {
    const deck = stat("deck"), mine = S.v?.me?.hand || [];
    const slots = [...(root()?.querySelectorAll(".krk-do .pickcard .nv") || [])];
    const jobs = [];
    e.who.forEach((p, wi) => {
      const n = p === S.me ? Math.max(1, mine.length) : 2;
      for (let i = 0; i < n; i++) jobs.push([p, i, wi * 2 + i]);
    });
    if (S.me >= 0 && e.who.includes(S.me)) hold(".krk-do .pickcard .nv");
    await Promise.all(jobs.map(async ([p, i, order]) => {
      await sleepRaw(order * 75);
      const a = around(deck, 40, 56), f = mk(twoFace(NAV_BACK, p === S.me && slots[i] ? slots[i].outerHTML : NAV_BACK), a, "card");
      const target = p === S.me && slots[i] ? rectOfEl(slots[i]) : face(p), t = p === S.me ? target : around(target, 28, 40);
      await fly(f, a, t, { dur: 520, arc: 70, rot: (order % 2 ? 1 : -1) * 18, scaleTo: t.w / a.w });
      if (p === S.me && slots[i]) { await flip(f.firstChild, 180, MS.flip); f.remove(); const sel = `.krk-do .pickcard:nth-child(${i + 1}) .nv`; release(".krk-do .pickcard .nv"); void sel; }
      else gone(f, 160);
    }));
    release(".krk-do .pickcard .nv");
  },
  async hand() {},
  async kept(e) {
    const holder = rectOf('[data-a="book"]', face(S.v?.captain ?? e.p)), from = face(e.p);
    const jobs = [discardFly(from, 1)];
    if (e.p !== S.v?.captain) {
      const f = mk(NAV_BACK, around(from, 40, 56));
      jobs.push(fly(f, around(from, 40, 56), around(holder, 20, 28), { dur: MS.fly, arc: 40, rot: 25 }).then(async () => { gone(f, 100); popAnim(q1('[data-a="book"]')); }));
    }
    await Promise.all(jobs);
  },
  async redo(e) { await discardFly(face(e.p), 2); },

  // 일지 흔들기: 가운데로 올라와 좌우 ±6도, 4번 왕복 0.9초, 끝에 살짝 튀며 멈춤
  async shake() {
    const holder = rectOf('[data-a="book"]', face(S.v?.captain ?? 0)), from = around(holder, 40, 31);
    hold('[data-a="book"]');
    const f = S.book ?? mk(img("logbook-closed", "full"), from, "krk-book"); S.book = f;
    const big = mid(...BOOK_SIZE);
    await fly(f, from, big, { dur: MS.bookFly, arc: 24 });
    const kf = [{ transform: "rotate(0deg)", offset: 0 }];
    for (let i = 1; i <= SHAKE_SWINGS; i++) kf.push({ transform: `rotate(${i % 2 ? -SHAKE_DEG : SHAKE_DEG}deg)`, offset: i * .095 });
    kf.push({ transform: "rotate(0deg) translateY(-12px) scale(1.07)", offset: .87 }, { transform: "rotate(0deg) translateY(0) scale(.97)", offset: .95 }, { transform: "rotate(0deg) scale(1)", offset: 1 });
    await fin(f.firstChild.animate(kf, { duration: MS.shake * S.speed, easing: "ease-in-out" }));
  },
  // 일지가 항해사에게 날아가 열림, 부채처럼 펴진 카드 두 장은 항해사만 앞면을 봄
  async logbook(e) {
    const f = S.book, meNav = S.me === e.nav;
    hold('[data-a="book"]');
    const cur = f ? rectOfEl(f) : around(rectOf('[data-a="book"]', face(e.nav)), 40, 31);
    const book = f ?? mk(img("logbook-closed", "full"), cur, "krk-book");
    const to = meNav ? rectOf('[data-a="bookopen"]', around(face(e.nav), 90, 56)) : around(face(e.nav), 70, 54);
    if (meNav) hold('[data-a="bookopen"]');
    await fly(book, around(cur, cur.w, cur.h), to, { dur: MS.fly, arc: 60, rot: 12, scaleTo: to.w / cur.w });
    await fin(book.firstChild.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: 120 * S.speed, fill: "forwards" }));
    book.firstChild.innerHTML = img("logbook-open", "full");
    await fin(book.firstChild.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 160 * S.speed, fill: "forwards" }));
    S.book = null;
    if (meNav) {
      release('[data-a="bookopen"]');
      dom('[data-a="bookopen"] .pickcard', [{ transform: "translateY(18px) scale(.6) rotate(0deg)", opacity: 0 }, { transform: "translateY(0) scale(1)", opacity: 1 }], { duration: 320 }, (_, i) => i * 80);
      gone(book, 140);
    } else { await sleep(480); gone(book, 200); }
    release('[data-a="book"]');
  },

  // 선장이 일지를 열어 카드 공개: 일지가 선장에게 돌아가 열리고, 카드가 뒤집혀 커졌다가 이력 줄로 날아가 쌓임
  async nav(e) {
    const v = S.v, navP = v.nav >= 0 ? v.nav : e.cap, from = around(face(navP), 40, 31);
    const slot = `[data-k="rc${e.card.id}"]`;
    const f = S.book ?? mk(img("logbook-closed", "full"), from, "krk-book"); S.book = null;
    const cur = f.isConnected ? rectOfEl(f) : from;
    discardFly(face(navP), 1);
    const holder = around(rectOf('[data-a="book"]', face(e.cap)), 54, 42);
    await fly(f, cur, holder, { dur: MS.fly, arc: 50, rot: -10, scaleTo: holder.w / cur.w });
    f.firstChild.innerHTML = img("logbook-open", "full");
    const cardA = around(holder, 36, 50), cf = mk(twoFace(NAV_BACK, navCard(e.card, "", "big")), cardA, "card");
    const big = mid(...CARD_BIG), col = e.card.color;
    await fly(cf, cardA, big, { dur: 420, arc: 40, scaleTo: big.w / cardA.w });
    flip(cf.firstChild, 180, MS.flip);
    ring(big, "r-" + col); await sleep(180); ring(big, "r-" + col);
    await sleep(MS.cardShow - 180);
    gone(f, 200);
    const to = rectOf(slot, around(face(e.cap), 18, 24));
    await fly(cf, big, to, { dur: 420, arc: 20, scaleTo: to.w / big.w });
    gone(cf, 60); release(slot); popAnim(q1(slot)); release('[data-a="book"]');
  },

  // 배 이동: 카드 색 화살표가 반짝이고, 배가 곡선으로 출렁이며 가고 항적이 남고, 도착하면 파문 두 겹
  async move(e) {
    S.redraw?.();
    const map = S.v.map, c = curve(map, e.from, e.to), svg = q1(".krk-map"); if (!svg) return;
    dom(`.ars[data-at="${e.from}"] .ar-${e.color}`, [{ opacity: .4, transform: "scale(1)" }, { opacity: 1, transform: "scale(1.7)", offset: .25 }, { opacity: .5, transform: "scale(1)", offset: .5 }, { opacity: 1, transform: "scale(1.7)", offset: .75 }, { opacity: 1, transform: "scale(1)" }], { duration: MS.arrow, easing: "ease-out" });
    await sleep(MS.arrow);
    const kf = [], bob = [];
    for (let i = 0; i <= FLY_SAMPLES; i++) {
      const t = i / FLY_SAMPLES, k = ease(t), [x, y] = c.at(k);
      kf.push({ transform: `translate(${(x - c.x1).toFixed(1)}px, ${(y - c.y1).toFixed(1)}px)`, offset: t });
      bob.push({ transform: `translateY(${(-9 * Math.sin(t * Math.PI * 4)).toFixed(1)}px) rotate(${(4 * Math.sin(t * Math.PI * 3)).toFixed(1)}deg)`, offset: t });
    }
    const wakes = svg.querySelectorAll(".wk.last").length || 1;
    dom(".krk-ship", kf, { duration: MS.ship, easing: "linear" });
    dom(".krk-ship .bob", bob, { duration: MS.ship, easing: "linear" });
    dom(".wk.last", [{ opacity: 0, transform: "scale(.2)" }, { opacity: .85, transform: "scale(1.5)", offset: .5 }, { opacity: .55, transform: "scale(1)" }], { duration: 300 }, (el, i) => (i / wakes) * MS.ship * .9);
    await sleep(MS.ship);
    const fxg = q1(".fxg");
    if (fxg) for (let i = 0; i < 2; i++) {
      const r = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
      r.setAttribute("class", "rip"); r.setAttribute("cx", c.x1); r.setAttribute("cy", c.y1 + 4); r.setAttribute("rx", 64); r.setAttribute("ry", 22); fxg.appendChild(r);
      fin(r.animate([{ transform: "scale(.3)", opacity: .9 }, { transform: "scale(1.5)", opacity: 0 }], { duration: MS.ripple * S.speed, delay: i * 160 * S.speed, easing: "ease-out", fill: "backwards" })).then(() => r.remove());
    }
    if (e.line && fxg) {
      const pts = supplyLine(map);
      if (pts.length > 1) {
        const pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
        pl.setAttribute("class", "sline"); pl.setAttribute("points", pts.map(p => p.join(",")).join(" ")); fxg.appendChild(pl);
        fin(pl.animate([{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: 1000 * S.speed })).then(() => pl.remove());
      }
    }
    await sleep(MS.ripple * .6);
  },

  // 총이 창고에서 사람에게, 또는 사람에게서 창고로. 총이 부서지면(무장 해제) 튀며 사라짐
  async supply(e) {
    const sup = stat("supply"), jobs = [];
    for (const [p, k] of e.d) for (let i = 0; i < Math.min(3, Math.abs(k)); i++) jobs.push((async () => {
      await sleepRaw(i * 90 + jobs.length * 30);
      const here = rectOf(`[data-k="g${p}"]`, face(p)), a = around(k > 0 ? sup : here, GUN_SIZE[0], GUN_SIZE[1]), b = around(k > 0 ? here : sup, 22, 14);
      const f = mk(img(e.why === "disarm" ? "ic-disarmed" : "gun", "full"), a);
      await fly(f, a, b, { dur: 520, arc: 40, rot: 50 });
      if (e.why === "disarm") await fin(f.animate([{ transform: f.style.transform, opacity: 1 }, { opacity: 0 }], { duration: 220 * S.speed }));
      gone(f, 80); dom(`[data-k="g${p}"]`, popKf, { duration: 240 });
    })());
    await Promise.all(jobs);
  },

  async target(e) { const r = face(e.p); const rg = ring(r, "r-pick"); fin(rg.animate([{ transform: "translate(-50%, -50%) scale(.6)", opacity: 1 }, { transform: "translate(-50%, -50%) scale(1.6)", opacity: 0 }], { duration: 600 * S.speed })).then(() => rg.remove()); await sleep(320); },
  // 채찍질: 가로 번쩍과 도장
  async flog(e) {
    const r = face(e.p), bar = document.createElement("i"); bar.className = "krk-lash"; bar.style.top = r.cy + "px"; layer().appendChild(bar);
    fin(bar.animate([{ transform: "scaleX(0)", opacity: 1 }, { transform: "scaleX(1)", opacity: 1, offset: .35 }, { transform: "scaleX(1)", opacity: 0 }], { duration: 380 * S.speed })).then(() => bar.remove());
    dom(`.krk-p[data-p="${e.p}"] .stamp`, [{ transform: "rotate(-9deg) scale(2.6)", opacity: 0 }, { transform: "rotate(-9deg) scale(.95)", opacity: 1, offset: .6 }, { transform: "rotate(-9deg) scale(1)", opacity: 1 }], { duration: 340, delay: 220, easing: "ease-in" });
    dom(`.krk-p[data-p="${e.p}"] .face`, [{ translate: "0 0" }, { translate: "-4px 0", offset: .2 }, { translate: "4px 0", offset: .45 }, { translate: "-2px 0", offset: .7 }, { translate: "0 0" }], { duration: 300, delay: 220 });
    await sleep(620);
  },
  // 크라켄에게 바치기: 청록 촉수 둘이 화면 아래에서 올라와 카드를 잡고 끌고 감, 물보라, 카드는 회색으로 가라앉음
  async feed(e) {
    const r = face(e.p), sel = `.krk-p[data-p="${e.p}"] .face`;
    hold(sel);
    const clone = mk(`<div class="fclone">${q1(sel + " .art")?.outerHTML || img("ch-back", "art")}</div>`, r);
    const H = innerHeight;
    const sv = document.createElement("div"); sv.className = "krk-tent"; layer().appendChild(sv);
    const th = Math.max(240, Math.min(300, H - r.cy + 40));
    // 두 촉수가 같은 높이에서 마주 보면 하트처럼 보여서, 오른쪽은 짧게 낮은 데서 카드 아래를 감는다
    const arms = [["fx-tentacle-1", 386 / 512, .76, -10, 1, -40], ["fx-tentacle-2", 262 / 512, .33, 14, .72, 26]].map(([name, ratio, tipX, nudge, k, dy]) => {
      const el = document.createElement("img"), h = th * k; el.src = ART + name + ".webp"; el.alt = ""; el.draggable = false;
      Object.assign(el.style, { height: h + "px", width: h * ratio + "px", left: r.cx - h * ratio * tipX + nudge + "px", top: r.cy + dy + "px" });
      sv.appendChild(el); return el;
    });
    arms.forEach((el, i) => el.animate([{ transform: `translateY(${th + 60}px)` }, { transform: "translateY(0)" }], { duration: MS.tentacle * S.speed, delay: i * 90 * S.speed, easing: "cubic-bezier(.2,.8,.3,1)", fill: "both" }));
    await sleep(MS.tentacle + 90);
    await fin(clone.animate([{ translate: "0 0" }, { translate: "-3px 0", offset: .25 }, { translate: "3px 0", offset: .5 }, { translate: "-2px 0", offset: .75 }, { translate: "0 0" }], { duration: 260 * S.speed }));
    const pull = [{ transform: "translateY(0) scale(1)", opacity: 1, filter: "grayscale(0)" }, { transform: `translateY(${H - r.cy + 40}px) scale(.55)`, opacity: .2, filter: "grayscale(1)" }];
    clone.animate(pull, { duration: MS.pull * S.speed, easing: "cubic-bezier(.6,0,.9,.5)", fill: "forwards" });
    sv.animate([{ transform: "translateY(0)" }, { transform: `translateY(${H - r.cy + 120}px)` }], { duration: MS.pull * S.speed, easing: "cubic-bezier(.6,0,.9,.5)", fill: "forwards" });
    await sleep(MS.pull * .85);
    for (let i = 0; i < 3; i++) { const rg = ring({ cx: r.cx, cy: Math.min(H - 20, r.cy + 90) }, "r-splash"); fin(rg.animate([{ transform: "translate(-50%, -50%) scale(.2)", opacity: .9 }, { transform: "translate(-50%, -50%) scale(1.7)", opacity: 0 }], { duration: 520 * S.speed, delay: i * 120 * S.speed, fill: "backwards" })).then(() => rg.remove()); }
    await sleep(420);
    sv.remove(); clone.remove(); release(sel);
    dom(sel, [{ opacity: 0 }, { opacity: 1 }], { duration: 360 });
  },
  // 항해사가 명령을 거부: 카드가 판 가장자리로 뛰어내려 물보라
  async jump(e) {
    const r = face(e.p), sel = `.krk-p[data-p="${e.p}"] .face`, sea = seaRect();
    hold(sel);
    const clone = mk(`<div class="fclone">${q1(sel + " .art")?.outerHTML || img("ch-back", "art")}</div>`, r);
    const edge = { cx: r.cx < sea.cx ? sea.x - 14 : sea.x + sea.w + 14, cy: sea.y + sea.h * .55, w: r.w * .7, h: r.h * .7 };
    const out = fly(clone, r, edge, { dur: 520, arc: 80, rot: 0, spin: r.cx < sea.cx ? -160 : 160, scaleTo: .7 });
    await sleep(380);
    const sp = document.createElement("img"); sp.className = "krk-flashimg splash"; sp.src = ART + "fx-overboard.webp"; layer().appendChild(sp);
    fin(sp.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 760 * S.speed })).then(() => sp.remove());
    await out;
    await fin(clone.animate([{ opacity: 1, filter: "grayscale(0)" }, { opacity: 0, filter: "grayscale(1)" }], { duration: 300 * S.speed, fill: "forwards" }));
    clone.remove(); release(sel); dom(sel, [{ opacity: 0 }, { opacity: 1 }], { duration: 360 }); await sleep(260);
  },

  // 캐릭터 카드 쓰기: 카드가 가운데로 커지고 효과 글, 대상으로 줄, 제자리로 돌아가 눕음
  async card(e) {
    const ch = CHAR_BY_ID[e.id], sel = `[data-k="ch${e.p}"]`, from = face(e.p), big = mid(...CHAR_BIG);
    hold(sel);
    const f = mk(twoFace(CH_BACK, chFront(e.id)), around(from, from.w, from.h), "card");
    await fly(f, from, big, { dur: 350, arc: 30, scaleTo: big.w / from.w });
    flip(f.firstChild, 180, 280);
    const tx = document.createElement("div"); tx.className = "krk-cardtxt"; tx.innerHTML = `<b>${ch.ko}</b><span>${ch.text}</span>`; layer().appendChild(tx);
    popAnim(tx, 240);
    const lines = (e.ps || []).concat(e.to != null ? [e.to] : []).map(p => { const t = face(p), ln = document.createElement("i"); ln.className = "krk-link"; const dx = t.cx - from.cx, dy = t.cy - from.cy; Object.assign(ln.style, { left: from.cx + "px", top: from.cy + "px", width: Math.hypot(dx, dy) + "px", transform: `rotate(${Math.atan2(dy, dx)}rad)` }); layer().appendChild(ln); fin(ln.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 300 * S.speed, fill: "forwards" })); return ln; });
    await sleep(MS.cardShow);
    tx.remove(); lines.forEach(l => gone(l, 200));
    await fly(f, big, face(e.p), { dur: 340, arc: 0, scaleTo: from.w / big.w });
    gone(f, 80); release(sel); popAnim(q1(sel), 220);
  },
  async swap() { const v = S.v; if (!v) return; const a = face(v.lt), b = face(v.nav); const f1 = mk(img("badge-lt", "full"), around(b, 34, 34)), f2 = mk(img("badge-nav", "full"), around(a, 34, 34)); await Promise.all([fly(f1, around(b, 34, 34), around(a, 26, 26), { dur: 520, arc: 50 }), fly(f2, around(a, 34, 34), around(b, 26, 26), { dur: 520, arc: -50 })]); gone(f1, 80); gone(f2, 80); },
  async give(e) { await Promise.all(e.d.map(async ([a, b], i) => { await sleepRaw(i * 110); const A = around(face(a), GUN_SIZE[0], GUN_SIZE[1]), f = mk(img("gun", "full"), A); await fly(f, A, around(face(b), 22, 14), { dur: 480, arc: 44, rot: 60 }); gone(f, 80); dom(`[data-k="g${b}"]`, popKf, { duration: 240 }); })); },
  async offmove(e) { const A = around(face(e.from), 40, 36), f = mk(img("offduty", "full"), A); await fly(f, A, around(face(e.to), 26, 24), { dur: 500, arc: 50, rot: 20 }); gone(f, 80); },
  async off(e) { await Promise.all(e.off.map(async (p, i) => { const sel = `[data-a="off${p}"]`; hold(sel); await sleepRaw(i * 90); const to = rectOf(sel, face(p)), A = around({ cx: to.cx, cy: to.cy - 70 }, 40, 36), f = mk(img("offduty", "full"), A); await fly(f, A, to, { dur: 380, arc: 0, ease: easeOut }); gone(f, 60); release(sel); popAnim(q1(sel)); })); },

  // 교단 의식 카드 공개
  async ritual(e) {
    if (!e.r) return;
    const A = mid(60, 84), big = mid(CARD_BIG[0], CARD_BIG[1]), f = mk(twoFace(img("rit-back", "full"), img(RIT_IMG[e.r], "full")), { ...A, y: -100 }, "card");
    await fly(f, { ...A, y: -100, cy: -58 }, big, { dur: 420, arc: 0, scaleTo: big.w / A.w });
    flip(f.firstChild, 180, MS.flip);
    const cap = document.createElement("div"); cap.className = "krk-cardtxt"; cap.innerHTML = `<b>교단 의식: ${RITUAL_KO[e.r].name}</b>`; layer().appendChild(cap);
    await sleep(900); cap.remove(); await gone(f, 260);
  },
  async converted(e) {
    const c = document.createElement("div"); c.className = "krk-dim"; c.innerHTML = `<div class="pouchrev">${img("chip-cultist", "c")}<h3>당신은 이제 신도입니다</h3><p>교단장은 ${nm(e.leader)}</p></div>`; layer().appendChild(c);
    await fin(c.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 2200 * S.speed })); c.remove();
  },
  async reshuffle() { const a = stat("disc"), b = stat("deck"); await Promise.all([0, 1, 2].map(async i => { await sleepRaw(i * 90); const A = around(a, 28, 40), f = mk(NAV_BACK, A); await fly(f, A, around(b, 28, 40), { dur: 420, arc: 30, rot: 40 }); gone(f, 80); })); },
  async scope() { const a = around(stat("deck"), 28, 40), f = mk(NAV_BACK, a), b = mid(70, 98); await fly(f, a, b, { dur: 360, arc: 0 }); await sleep(260); await fly(f, b, a, { dur: 320, arc: 0, scaleTo: 1 }); gone(f, 80); },
  look() { return H.scope(); },

  // 끝: 승리 장면이 위에서 내려오고 진영 칩이 한 사람씩 뒤집힘
  async end() {
    release(".winart");
    dom(".winart", [{ transform: "translateY(-900px)" }, { transform: "translateY(14px)", offset: .8 }, { transform: "translateY(0)" }], { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)" });
    await sleep(500);
    const chips = root()?.querySelectorAll(".fchip") || [];
    release(".fchip");
    dom(".fchip", [{ transform: "rotateY(90deg) scale(.6)", opacity: 0 }, { transform: "rotateY(-12deg) scale(1.15)", opacity: 1, offset: .65 }, { transform: "rotateY(0deg) scale(1)", opacity: 1 }], { duration: 400 }, (_, i) => i * MS.winChip);
    await sleep(chips.length * MS.winChip + 400);
  }
};

// 진영 주머니: 어두워지며 내 칩이 흔들리다 올라옴. 해적이면 해적 모임으로 동료가 한 사람씩 켜짐
async function chipReveal(m) {
  const fac = m.faction, box = document.createElement("div");
  const mates = Object.entries(m.know).filter(([, f]) => f === "pirate");
  box.className = "krk-dim";
  box.innerHTML = `<div class="pouchrev">${img(CHIP_IMG[fac], "c")}<h3>당신은 ${FACTION_KO[fac]}</h3><p>${GOAL_KO[fac]}</p>${mates.length ? `<h4>해적 모임</h4><div class="allies"></div>` : ""}</div>`;
  layer().appendChild(box);
  box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 * S.speed, fill: "forwards" });
  const c = box.querySelector(".c");
  await fin(c.animate([{ transform: "scale(.3) rotate(0deg)", offset: 0 }, { transform: "scale(.9) rotate(-14deg)", offset: .25 }, { transform: "scale(.95) rotate(12deg)", offset: .45 }, { transform: "scale(.95) rotate(-8deg)", offset: .6 }, { transform: "scale(1.2) rotate(0deg)", offset: .82 }, { transform: "scale(1) rotate(0deg)", offset: 1 }], { duration: 900 * S.speed, easing: "ease-out" }));
  const al = box.querySelector(".allies");
  for (const [p] of mates) { const a = document.createElement("span"); a.className = "ally"; a.innerHTML = `${img("chip-pirate", "")}<b>${nm(+p)}</b>`; al.appendChild(a); popAnim(a, 240); await sleep(MS.chipGap); }
  await sleep(mates.length ? 700 : 900);
  await fin(box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 * S.speed, fill: "forwards" })); box.remove();
}

// 부선장, 항해사 배지를 놓을 때(선원 줄을 눌렀을 때) 자리 단추에서 카드로 날아가 앉으며 튐
export function flyBadge(slot, p, fromRect) {
  if (!DOC || reduced() || !fromRect) return;
  const sel = `[data-a="pend${slot}"]`, to = rectOf(sel, null); if (!to) return;
  hold(sel, 900);
  const a = around({ cx: fromRect.left + 24, cy: fromRect.top + fromRect.height / 2 }, 34, 34), f = mk(img("badge-" + slot, "full"), a);
  fly(f, a, around(to, to.w, to.h), { dur: MS.flyShort, arc: 36, spin: 180 }).then(() => { gone(f, 60); release(sel); popAnim(q1(sel), 240); });
}
