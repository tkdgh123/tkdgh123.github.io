// 항구 의뢰소: 일꾼을 항구 가게에 보내 재화를 모으고 의뢰를 끝내 점수를 얻는 일꾼 놓기 (2~4명, 다섯 판)
import { esc, shuffle, SEAT, logPush, nameB, rim, jo } from "../lib.js";

const RN = ["생선", "나무", "소금", "비단"], RC = ["생", "나", "소", "비"];
const ROUNDS = 5, HAND = 4, KIND = ["잔치", "수리", "무역"];
const KIND_SET = 3;                // 같은 종류 의뢰를 이만큼 끝내면 덤 점수
const KIND_SET_PTS = 3;
const WORTH = [1.4, 1.4, 3, 3];    // 재화 하나의 점수 값(봇이 쓰는 어림값)

// 의뢰 30장: [종류, [생선, 나무, 소금, 비단], 동전, 점수, 덤 동전, 덤 재화(-1은 없음)]
// 점수는 흔한 재화 1.4, 귀한 재화 3, 동전 0.6을 반올림한 값에서 7점 이상은 1점씩 깎았어요(sim으로 맞춤)
const CT = [
  [0, [3, 0, 0, 0], 0, 4], [0, [2, 1, 0, 0], 0, 4], [0, [4, 0, 0, 0], 0, 6], [0, [3, 1, 0, 0], 0, 6],
  [0, [2, 0, 1, 0], 0, 6], [0, [4, 1, 0, 0], 0, 6], [0, [3, 0, 1, 0], 0, 6, 0, 0], [0, [5, 0, 0, 0], 0, 6, 1],
  [0, [2, 0, 0, 0], 2, 4], [0, [3, 0, 0, 1], 0, 6, 1],
  [1, [0, 3, 0, 0], 0, 4], [1, [1, 2, 0, 0], 0, 4], [1, [0, 4, 0, 0], 0, 6], [1, [0, 3, 1, 0], 0, 6, 0, 0],
  [1, [0, 2, 0, 1], 0, 6], [1, [1, 3, 0, 0], 0, 6], [1, [0, 5, 0, 0], 0, 6, 1], [1, [0, 2, 0, 0], 2, 4],
  [1, [0, 4, 1, 0], 0, 8], [1, [0, 3, 0, 0], 1, 5],
  [2, [0, 0, 2, 0], 0, 6], [2, [0, 0, 1, 1], 0, 6], [2, [0, 0, 0, 2], 0, 6], [2, [0, 0, 2, 1], 0, 8, 2],
  [2, [0, 0, 1, 2], 0, 8], [2, [0, 0, 0, 3], 0, 8, 0, 1], [2, [1, 0, 1, 0], 0, 4], [2, [0, 0, 3, 0], 0, 8, 2],
  [2, [0, 0, 2, 0], 3, 7], [2, [2, 0, 0, 1], 0, 6]
].map(([k, n, c, p, bc = 0, br = -1], id) => ({ id, k, n, c, p, bc, br }));

// 칸: g 재화, c 동전, any 아무 재화 수, mix 서로 다른 재화 수, board 1(한 장 고르기) 3(새로 갈고 고르기), first 다음 판 첫 차례, open 가게 열기, cap 들어갈 수 있는 일꾼 수
const BASE = [
  { id: "fish", n: "어시장", g: [2, 0, 0, 0] },
  { id: "wood", n: "벌목장", g: [0, 2, 0, 0] },
  { id: "salt", n: "염전", g: [0, 0, 1, 0], c: 1 },
  { id: "silk", n: "비단 가게", g: [0, 0, 0, 1], c: 1 },
  { id: "exch", n: "환전소", c: 4 },
  { id: "dock", n: "부두", any: 1, first: 1 },
  { id: "b1", n: "게시판 1", board: 1, c: 2 },
  { id: "b2", n: "게시판 2", board: 1 },
  { id: "b3", n: "게시판 3", board: 3 },
  { id: "open", n: "가게 열기", open: 1 },
  { id: "day", n: "품팔이", c: 2, cap: 9 }
];
// 새 가게 일곱 개(값은 sim으로 맞춘 값)
const SHOP = [
  { n: "큰 어시장", cost: 4, g: [3, 0, 0, 0] },
  { n: "제재소", cost: 4, g: [0, 3, 0, 0] },
  { n: "소금 창고", cost: 5, g: [0, 0, 2, 0] },
  { n: "염색 공방", cost: 5, g: [0, 0, 0, 2] },
  { n: "잡화점", cost: 4, mix: 2 },
  { n: "전당포", cost: 3, c: 5 },
  { n: "중개소", cost: 4, board: 1, soft: 1, c: 2 }
];
const TIDE_IDS = ["fish", "wood", "salt", "silk"];

const defOf = (s, id) => {
  const b = BASE.find(x => x.id === id);
  if (b) return b;
  const sh = s.shops.find(x => x.id === id);
  return sh ? { ...SHOP[sh.t], id, o: sh.o } : null;
};
const allDefs = s => [...BASE, ...s.shops.map(x => defOf(s, x.id))];
const tideRes = id => BASE.find(x => x.id === id).g.findIndex(x => x > 0);

function draw(s, rng) {
  if (!s.deck.length) { s.deck = shuffle(s.disc, rng); s.disc = []; }
  return s.deck.length ? s.deck.pop() : -1;
}
const can = (s, p, c) => c.n.every((x, i) => s.res[p][i] >= x) && s.coin[p] >= c.c;
const finables = (s, p) => s.hand[p].map((id, i) => can(s, p, CT[id]) ? i : -1).filter(i => i >= 0);

function grab(s, p, i, rng) {
  const id = s.board[i];
  if (id == null || id < 0) throw new Error("그 의뢰는 없어요");
  s.hand[p].push(id); s.board[i] = draw(s, rng);
  return id;
}
function afterPlace(s) { if (finables(s, s.cur).length) s.phase = "fin"; else next(s); }
function next(s) {
  s.placed++; s.phase = "place";
  if (s.placed >= s.n * s.W) return endRound(s);
  s.cur = (s.first + s.placed) % s.n;
}
function endRound(s) {
  s.occ = {};
  if (s.round >= ROUNDS) {
    s.phase = "end";
    s.extra = s.res.map((r, p) => r[2] + r[3] + (r[0] >> 1) + (r[1] >> 1) + Math.floor(s.coin[p] / 3));
    return;
  }
  s.round++; s.first = s.dock ?? (s.first + 1) % s.n; s.dock = null;
  s.placed = 0; s.cur = s.first; s.left = Array(s.n).fill(s.W);
  logPush(s, { t: "round", r: s.round, tide: s.tides[s.round - 1] });
}

function place(s, p, a, rng) {
  if (s.phase !== "place" || p !== s.cur) throw new Error("지금은 일꾼을 놓을 수 없어요");
  const d = defOf(s, a.slot);
  if (!d) throw new Error("그런 칸이 없어요");
  if ((s.occ[d.id] || []).length >= (d.cap || 1)) throw new Error("이미 일꾼이 있는 칸이에요");
  const hand = s.hand[p], full = hand.length >= HAND;
  if (d.board && !d.soft && full) throw new Error("의뢰는 4장까지 쥘 수 있어요");
  const live = s.board.some(x => x >= 0);
  const wantCard = d.board === 1 && !full && live;
  if (wantCard && !(s.board[a.pick] >= 0)) throw new Error("가져올 의뢰를 골라요");
  if (d.any && !(a.g >= 0 && a.g < 4)) throw new Error("받을 재화를 골라요");
  if (d.mix && !(Array.isArray(a.gs) && a.gs.length === d.mix && new Set(a.gs).size === d.mix && a.gs.every(r => r >= 0 && r < 4))) throw new Error("서로 다른 재화를 고르세요");
  let shopT = null;
  if (d.open) {
    shopT = s.shopRow[a.pick];
    if (shopT == null) throw new Error("열 가게를 골라요");
    if (s.coin[p] < SHOP[shopT].cost) throw new Error("동전이 모자라요");
  }
  const take = [0, 0, 0, 0];
  let coin = d.c || 0;
  if (d.g) d.g.forEach((x, i) => take[i] += x);
  if (s.tide === d.id) take[tideRes(d.id)]++;
  if (d.any) take[a.g]++;
  if (d.mix) a.gs.forEach(r => take[r]++);
  take.forEach((x, i) => s.res[p][i] += x);
  s.coin[p] += coin;
  if (d.o != null && d.o !== p) s.coin[d.o]++;
  if (d.first) s.dock = p;
  (s.occ[d.id] = s.occ[d.id] || []).push([p, s.W - s.left[p] + 1]);
  s.left[p]--;
  const txt = [...take.map((x, i) => x ? RN[i] + " " + x : ""), coin ? "동전 " + coin : ""].filter(Boolean);
  if (wantCard) txt.push("의뢰 1장");
  if (d.first) txt.push("다음 판 첫 차례");
  if (shopT != null) {
    s.coin[p] -= SHOP[shopT].cost;
    const id = "x" + shopT;
    s.shops.push({ id, t: shopT, o: p });
    s.shopRow[a.pick] = s.shopDeck.length ? s.shopDeck.pop() : null;
    s.shopRow = s.shopRow.filter(x => x != null);
    txt.push(SHOP[shopT].n + " 열기");
  }
  logPush(s, { t: "place", p, n: d.n, g: txt.join(", ") || "이 판 쉬기" });
  if (wantCard) grab(s, p, a.pick, rng);
  if (d.board === 3) {
    s.disc.push(...s.board.filter(x => x >= 0));
    s.board = [0, 1, 2, 3].map(() => draw(s, rng));
    s.phase = "pick";
    return;
  }
  afterPlace(s);
}

function finish(s, p, i) {
  const id = s.hand[p][i], c = CT[id];
  if (!c || !can(s, p, c)) throw new Error("재화가 모자라요");
  c.n.forEach((x, r) => s.res[p][r] -= x);
  s.coin[p] -= c.c;
  s.hand[p].splice(i, 1); s.disc.push(id);
  s.pts[p] += c.p; s.done[p]++;
  s.coin[p] += c.bc;
  if (c.br >= 0) s.res[p][c.br]++;
  let set = false;
  if (++s.kinds[p][c.k] === KIND_SET) { s.pts[p] += KIND_SET_PTS; set = true; }
  logPush(s, { t: "fin", p, k: c.k, pts: c.p, set });
}

const total = (s, p) => s.pts[p] + (s.extra ? s.extra[p] : 0);

// ───────── 봇 ─────────
function deficit(s, p) {
  const N = [0, 0, 0, 0]; let c = 0;
  for (const id of s.hand[p]) { CT[id].n.forEach((x, i) => N[i] += x); c += CT[id].c; }
  return { r: N.map((x, i) => Math.max(0, x - s.res[p][i])), c: Math.max(0, c - s.coin[p]) };
}
function gainValue(df, g, coin) {
  let v = 0;
  for (let i = 0; i < 4; i++) { const u = Math.min(g[i], df.r[i]); v += u * WORTH[i] + (g[i] - u) * WORTH[i] * .35; }
  const cu = Math.min(coin, df.c);
  return v + cu * .9 + (coin - cu) * .4;
}
function cardScore(s, p, id) {
  const c = CT[id];
  let miss = 0;
  c.n.forEach((x, i) => miss += Math.max(0, x - s.res[p][i]) * WORTH[i]);
  miss += Math.max(0, c.c - s.coin[p]) * .6;
  const syn = [0, .8, 2.8][s.kinds[p][c.k]] || 0;
  return c.p + c.bc * .6 + (c.br >= 0 ? WORTH[c.br] * .6 : 0) + syn - miss * .9;
}
function bestCard(s, p) {
  let b = -1, bv = -1e9;
  s.board.forEach((id, i) => { if (id < 0) return; const v = cardScore(s, p, id); if (v > bv) { bv = v; b = i; } });
  return [b, bv];
}
const boardBase = h => h === 0 ? 11 : h === 1 ? 8 : h === 2 ? 3 : .5;
const OPEN_WEIGHT = .22;

function plan(s, p, rng) {
  const df = deficit(s, p), hand = s.hand[p], full = hand.length >= HAND;
  const [bi, bv] = bestCard(s, p);
  const out = [];
  for (const d of allDefs(s)) {
    if ((s.occ[d.id] || []).length >= (d.cap || 1)) continue;
    const g = [0, 0, 0, 0]; let c = d.c || 0, a = { t: "place", slot: d.id }, v = 0;
    if (d.g) d.g.forEach((x, i) => g[i] += x);
    if (s.tide === d.id) g[tideRes(d.id)]++;
    if (d.any) {
      let r = 0, rv = -1;
      for (let i = 0; i < 4; i++) { const x = (df.r[i] > g[i] ? WORTH[i] : WORTH[i] * .35) + rng() * .1; if (x > rv) { rv = x; r = i; } }
      g[r]++; a.g = r;
    }
    if (d.mix) {
      const o = [0, 1, 2, 3].sort((x, y) => (df.r[y] > 0 ? WORTH[y] : WORTH[y] * .35) - (df.r[x] > 0 ? WORTH[x] : WORTH[x] * .35) + (rng() - .5) * .2);
      a.gs = o.slice(0, d.mix); a.gs.forEach(r => g[r]++);
    }
    v = gainValue(df, g, c);
    if (d.first) v += 1;
    if (d.o != null && d.o !== p) v -= .8;
    if (d.board) {
      if (d.board === 3) { if (full) continue; v += boardBase(hand.length) + 1.5 - 1; }
      else if (full) { if (!d.soft) continue; }
      else if (bi >= 0) { v += boardBase(hand.length) * (d.soft ? .8 : 1) + .3 * Math.max(0, bv); a.pick = bi; }
      else if (!d.soft) continue;
    }
    if (d.open) {
      const left = ROUNDS - s.round;
      let best = null, bs = -1e9;
      s.shopRow.forEach((t, i) => {
        const sh = SHOP[t]; if (s.coin[p] < sh.cost) return;
        const gg = [0, 0, 0, 0]; if (sh.g) sh.g.forEach((x, k) => gg[k] += x); if (sh.mix) { gg[2]++; gg[3]++; }
        const per = gainValue(df, gg, sh.c || 0) + (sh.board ? 2 : 0) + .5;
        const sc = per * left * OPEN_WEIGHT - sh.cost * .5 + rng() * .3;
        if (sc > bs) { bs = sc; best = i; }
      });
      if (best == null || s.shops.filter(x => x.o === p).length >= 2) continue;
      v = bs + 2; a.pick = best;
    }
    out.push([v + rng() * .4, a]);
  }
  out.sort((x, y) => y[0] - x[0]);
  return out;
}

export default {
  id: "guild", name: "항구 의뢰소", color: "#2a7f8f", min: 2, max: 4, time: "25분", solo: 3,
  sub: "일꾼을 가게에 보내 재화를 모으고 의뢰를 끝내 점수를 얻어요",
  rules: [
    "일꾼을 항구 가게에 한 명씩 보내요. 가게마다 일꾼은 하나만 들어가요. 2명이면 일꾼 4개, 3~4명이면 3개로 다섯 판을 해요.",
    "첫 사람부터 돌아가며 일꾼을 하나씩 놓고 그 가게의 재화나 동전을 받아요. 모두 다 놓으면 일꾼을 거두고 다음 판이에요. 밀물이 든 가게는 재화를 하나 더 줘요.",
    "일꾼을 놓은 뒤에는 손에 쥔 의뢰 한 장을 끝낼 수 있어요. 재화를 내면 점수를 받고 덤이 붙은 의뢰는 덤도 받아요. 같은 종류 의뢰를 3장 끝내면 3점을 더 받아요.",
    "게시판에서 새 의뢰를 가져와요(손에 4장까지). 부두는 다음 판 첫 차례와 재화 하나를 줘요. 가게 열기에서 동전을 내면 새 가게가 칸으로 늘고, 남이 쓰면 주인이 동전 1을 받아요.",
    "다섯 판 뒤 남은 귀한 재화는 하나에 1점, 흔한 재화는 둘에 1점, 동전은 셋에 1점이에요. 점수가 가장 높은 사람이 이기고 같으면 의뢰를 더 많이 끝낸 사람, 그래도 같으면 동전이 많은 사람이 이겨요."
  ],
  css: true,
  setup(n, rng) {
    const W = n === 2 ? 4 : 3;
    const tides = [];
    for (let i = 0; i < ROUNDS + 1; i++) { let t; do t = TIDE_IDS[Math.floor(rng() * 4)]; while (t === tides[i - 1]); tides.push(t); }
    const s = {
      n, W, round: 1, first: 0, cur: 0, placed: 0, phase: "place", dock: null, occ: {}, shops: [], log: [],
      left: Array(n).fill(W), res: Array.from({ length: n }, () => [0, 0, 0, 0]), coin: Array.from({ length: n }, (_, i) => 4 + i),
      pts: Array(n).fill(0), done: Array(n).fill(0), kinds: Array.from({ length: n }, () => [0, 0, 0]), hand: Array.from({ length: n }, () => []),
      deck: shuffle([...Array(CT.length).keys()], rng), disc: [], tides, tide: tides[0], extra: null
    };
    for (let p = 0; p < n; p++) { s.hand[p].push(s.deck.pop(), s.deck.pop()); }
    s.board = [0, 1, 2, 3].map(() => s.deck.pop());
    s.shopDeck = shuffle([...Array(SHOP.length).keys()], rng);
    s.shopRow = [s.shopDeck.pop(), s.shopDeck.pop(), s.shopDeck.pop()];
    logPush(s, { t: "round", r: 1, tide: tides[0] });
    return s;
  },
  view(s) {
    return {
      n: s.n, turn: this.turn(s), W: s.W, round: s.round, first: s.first, cur: s.cur, placed: s.placed, phase: s.phase,
      tide: s.tides[s.round - 1], nextTide: s.round < ROUNDS ? s.tides[s.round] : null, occ: s.occ, shops: s.shops,
      shopRow: s.shopRow, board: s.board, hand: s.hand, res: s.res, coin: s.coin, left: s.left, pts: s.pts, done: s.done,
      kinds: s.kinds, log: s.log, dock: s.dock, extra: s.extra
    };
  },
  turn(s) { return s.phase === "end" ? [] : [s.cur]; },
  apply(s, seat, a, { rng }) {
    if (s.phase === "end") throw new Error("판이 끝났어요");
    if (seat !== s.cur) throw new Error("내 차례가 아니에요");
    if (a.t === "place") return place(s, seat, a, rng);
    if (a.t === "pick" && s.phase === "pick") {
      grab(s, seat, a.pick, rng);
      return afterPlace(s);
    }
    if (a.t === "fin" && s.phase === "fin") { finish(s, seat, a.i); return next(s); }
    if (a.t === "skip" && s.phase === "fin") return next(s);
    throw new Error("지금은 할 수 없어요");
  },
  over(s) {
    if (s.phase !== "end") return null;
    const T = [...Array(s.n).keys()].sort((a, b) => total(s, b) - total(s, a) || s.done[b] - s.done[a] || s.coin[b] - s.coin[a] || b - a);
    return { text: "점수가 가장 높은 사람", rank: T.map((p, i) => [p, `${i + 1}등, ${total(s, p)}점 (의뢰 ${s.done[p]}장)`]) };
  },
  bot(s, seat, rng) {
    const d = { delay: 700 + rng() * 900 };
    if (s.phase === "pick") return { ...d, a: { t: "pick", pick: bestCard(s, seat)[0] } };
    if (s.phase === "fin") {
      let b = -1, bv = -1e9;
      for (const i of finables(s, seat)) {
        const c = CT[s.hand[seat][i]];
        const v = c.p + c.bc * .6 + (c.br >= 0 ? 1.5 : 0) + (s.kinds[seat][c.k] === 2 ? 3 : 0) + rng() * .2;
        if (v > bv) { bv = v; b = i; }
      }
      return { ...d, a: { t: "fin", i: b } };
    }
    return { ...d, a: plan(s, seat, rng)[0][1] };
  },
  badge(v, i) { return `${v.pts[i] + (v.extra ? v.extra[i] : 0)}점`; },

  // ───────── 화면 ─────────
  render(el, v, me, send, ui) {
    const self = this, n = ui.names;
    const sig = [v.round, v.placed, v.cur, v.phase].join();
    if (UI.sig !== sig) { UI.sig = sig; UI.pop = null; UI.sel = null; }
    const mine = me >= 0 && v.turn.includes(me);
    const defs = [...BASE, ...v.shops.map(x => ({ ...SHOP[x.t], id: x.id, o: x.o }))];
    const slotName = id => defs.find(x => x.id === id).n;
    const R = me >= 0 ? v.res[me] : [0, 0, 0, 0], C = me >= 0 ? v.coin[me] : 0;
    const myHand = me >= 0 ? v.hand[me] : [];
    const full = myHand.length >= HAND;
    const fin = mine && v.phase === "fin" ? myHand.map((id, i) => i).filter(i => can({ res: v.res, coin: v.coin }, me, CT[myHand[i]])) : [];
    if (mine && v.phase === "fin" && UI.sel == null && fin.length) UI.sel = fin.reduce((a, i) => CT[myHand[i]].p > CT[myHand[a]].p ? i : a, fin[0]);
    const pickNow = mine && v.phase === "pick";

    const say = v.phase === "end" ? "다섯 판이 끝났어요"
      : pickNow ? "새로 간 의뢰 중 하나를 골라요"
      : mine && v.phase === "fin" ? "의뢰를 끝낼 수 있어요"
      : mine ? "일꾼을 놓을 칸을 눌러요"
      : `${esc(n[v.cur])}${jo(esc(n[v.cur]), "이/가")} ${v.phase === "fin" ? "의뢰를 끝낼지 보는" : "일꾼을 놓는"} 중`;
    const sub = `${v.round}/${ROUNDS}판, 밀물 ${slotName(v.tide)}${v.nextTide ? ", 다음 밀물 " + slotName(v.nextTide) : ""}`;

    // 칸
    const gv = d => {
      let h = "";
      if (d.g) d.g.forEach((x, i) => { if (x) h += chip(i, x); });
      if (d.any) h += `<span class="g"><i class="gi ra">?</i>1</span>`;
      if (d.mix) h += `<span class="g"><i class="gi ra">?</i>${d.mix}</span>`;
      if (d.c) h += `<span class="g"><i class="gi rn">동</i>${d.c}</span>`;
      if (d.board) h += `<span class="g"><i class="gi rq">의</i>1</span>`;
      const note = d.first ? "첫 차례" : d.board === 3 ? "새로 갈기" : d.open ? "동전을 내요" : d.mix ? "서로 다른" : d.cap ? "누구나" : "";
      return `<span class="gv">${h}</span>${note ? `<small>${note}</small>` : ""}`;
    };
    const cell = d => {
      const ws = v.occ[d.id] || [], busy = ws.length >= (d.cap || 1);
      const ok = mine && v.phase === "place" && !busy && !(d.board && !d.soft && full);
      const tag = v.tide === d.id ? `<em class="gtg">밀물 +1</em>` : "";
      const own = d.o != null ? `<u class="gow" style="--s:${SEAT[d.o]}"></u>` : "";
      const wk = ws.map(([p, o]) => `<i class="gwk" style="--s:${SEAT[p]}" data-k="w${p}.${o}" data-anim="drop">${esc(n[p][0])}</i>`).join("");
      return `<${ok ? "button" : "div"} class="gs${busy ? " busy" : ""}${v.tide === d.id ? " tide" : ""}${ok ? " ok" : ""}" data-s="${d.id}">${own}<b>${d.n}</b>${gv(d)}${tag}${wk ? `<span class="gwks">${wk}</span>` : ""}</${ok ? "button" : "div"}>`;
    };
    const slotsH = defs.map(cell).join("");

    const board = v.board.map(id => id < 0 ? `<span class="gcc none"></span>` : cardH(id)).join("");
    const shopsH = v.shopRow.map(t => shopH(t)).join("");

    const myCards = myHand.map((id, i) => {
      const f = fin.includes(i);
      return cardH(id, { have: { res: R, coin: C }, btn: f, cls: (f ? "can" : "") + (UI.sel === i ? " sel" : ""), i });
    }).join("");
    const resRow = me >= 0 ? `<div class="gmres">${[0, 1, 2, 3].map(r => `<span class="g"><i class="gi r${r}">${RC[r]}</i><b>${R[r]}</b></span>`).join("")}<span class="g"><i class="gi rn">동</i><b>${C}</b></span><span class="gw">${Array.from({ length: v.left[me] }, (_, j) => `<i class="gwk" style="--s:${SEAT[me]}" data-k="w${me}.${v.W - v.left[me] + 1 + j}">${esc(n[me][0])}</i>`).join("")}</span></div>` : "";

    // 창
    let pop = "";
    const boardPick = (title, mode, slot) => `<div class="sheet gsh"><div class="in"><p>${title}</p><div class="gpick">${v.board.map((id, i) => id < 0 ? "" : `<button class="gbp" data-i="${i}" data-m="${mode}" data-slot="${slot || ""}">${cardH(id, { nokey: 1, have: { res: R, coin: C } })}</button>`).join("")}</div>${mode === "pick" ? "" : `<button class="ghost x">닫기</button>`}</div></div>`;
    if (pickNow) pop = boardPick("새로 간 의뢰 중 하나를 골라요", "pick");
    else if (UI.pop && mine && v.phase === "place") {
      const P = UI.pop;
      if (P.k === "board") pop = boardPick(P.title || "가져올 의뢰를 골라요", "place", P.slot);
      else if (P.k === "any" || P.k === "mix") pop = `<div class="sheet gsh"><div class="in"><p>${P.k === "any" ? "받을 재화를 골라요" : "서로 다른 재화 둘을 골라요"}</p><div class="gpick res">${[0, 1, 2, 3].map(r => `<button class="grb${(P.sel || []).includes(r) ? " on" : ""}" data-r="${r}"><i class="gi r${r}">${RC[r]}</i>${RN[r]}</button>`).join("")}</div>${P.k === "mix" ? `<button class="gmixgo" ${(P.sel || []).length === 2 ? "" : "disabled"}>받기</button>` : ""}<button class="ghost x">닫기</button></div></div>`;
      else if (P.k === "open") pop = `<div class="sheet gsh"><div class="in"><p>열 가게를 골라요</p><div class="gpick shops">${v.shopRow.map((t, i) => `<button class="gop" data-i="${i}" ${C >= SHOP[t].cost ? "" : "disabled"}>${shopH(t, 1)}</button>`).join("")}</div><button class="ghost x">닫기</button></div></div>`;
    }

    const lines = v.log.map(x => x.t === "round" ? `<li>${x.r}번째 판, 밀물은 ${slotName(x.tide)}</li>`
      : x.t === "fin" ? `<li>${nameB(n, x.p)}${jo(nameB(n, x.p), "이/가")} ${KIND[x.k]} 의뢰를 끝내 ${x.pts}점${x.set ? ", 같은 종류 셋으로 3점 더" : ""}</li>`
      : `<li>${nameB(n, x.p)}: ${x.n}, ${x.g}</li>`).join("");

    const riminner = p => `<small class="rr">${[0, 1, 2, 3].map(r => `<b class="t${r}">${RC[r]}${v.res[p][r]}</b>`).join("")}</small><small>동${v.coin[p]} 의뢰${v.hand[p].length} 일꾼${v.left[p]}</small>`;
    const endInfo = v.phase === "end" ? `<div class="gend">${[...Array(v.n).keys()].map(p => `<span>${nameB(n, p)} ${v.pts[p]}점 + 남은 것 ${v.extra[p]}점</span>`).join("")}</div>` : "";

    el.innerHTML = `<div class="gld">
      <p class="say">${say}<small>${sub}</small></p>
      ${rim(v, me, ui, riminner)}
      <div class="mid gmid">
        <section class="gplace"><div class="gslots">${slotsH}</div></section>
        <section class="gmarket"><div class="gcards">${board}</div><div class="gshops">${shopsH}</div></section>
        <section class="gmine">${resRow}<div class="ghand" style="--n:${Math.max(myHand.length, 1)}">${myCards}</div></section>
      </div>
      ${mine && v.phase === "fin" ? `<div class="acts"><button class="gfin" ${UI.sel != null ? "" : "disabled"}>끝내기</button><button class="ghost gskip">넘기기</button></div>` : ""}
      ${endInfo}
      <ol class="log">${lines}</ol>
      ${pop}
    </div>`;
    const re = () => self.render(el, v, me, send, ui);
    const doPlace = a => { UI.pop = null; send({ t: "place", ...a }); };
    el.querySelectorAll("button.gs").forEach(b => b.onclick = () => {
      const d = defs.find(x => x.id === b.dataset.s);
      if (d.open) { UI.pop = { k: "open", slot: d.id }; return re(); }
      if (d.any) { UI.pop = { k: "any", slot: d.id }; return re(); }
      if (d.mix) { UI.pop = { k: "mix", slot: d.id, sel: [] }; return re(); }
      if (d.board === 1 && !full && v.board.some(x => x >= 0)) { UI.pop = { k: "board", slot: d.id }; return re(); }
      doPlace({ slot: d.id });
    });
    el.querySelectorAll(".gbp").forEach(b => b.onclick = () => {
      if (b.dataset.m === "pick") return send({ t: "pick", pick: +b.dataset.i });
      doPlace({ slot: b.dataset.slot, pick: +b.dataset.i });
    });
    el.querySelectorAll(".grb").forEach(b => b.onclick = () => {
      const P = UI.pop, r = +b.dataset.r;
      if (P.k === "any") return doPlace({ slot: P.slot, g: r });
      P.sel = P.sel.includes(r) ? P.sel.filter(x => x !== r) : P.sel.length < 2 ? [...P.sel, r] : [P.sel[1], r];
      re();
    });
    el.querySelector(".gmixgo")?.addEventListener("click", () => doPlace({ slot: UI.pop.slot, gs: UI.pop.sel }));
    el.querySelectorAll(".gop").forEach(b => b.onclick = () => doPlace({ slot: UI.pop.slot, pick: +b.dataset.i }));
    el.querySelectorAll(".sheet .x").forEach(b => b.onclick = () => { UI.pop = null; re(); });
    el.querySelectorAll(".ghand button.gcc").forEach(b => b.onclick = () => { UI.sel = +b.dataset.i; re(); });
    el.querySelector(".gfin")?.addEventListener("click", () => { const i = UI.sel; UI.sel = null; send({ t: "fin", i }); });
    el.querySelector(".gskip")?.addEventListener("click", () => send({ t: "skip" }));
  }
};

const UI = { sig: "", pop: null, sel: null };

const chip = (r, n) => `<span class="g"><i class="gi r${r}">${RC[r]}</i>${n}</span>`;
const coinChip = n => `<span class="g"><i class="gi rn">동</i>${n}</span>`;

// 의뢰 카드: have가 있으면 가진 것/필요한 것, 모자란 줄은 붉게
function cardH(id, o = {}) {
  const d = CT[id], hv = o.have;
  const row = (cls, ch, need, has) => `<span class="q${hv && has < need ? " lack" : ""}"><i class="gi ${cls}">${ch}</i>${hv ? Math.min(has, need) + "/" + need : need}</span>`;
  const q = [...d.n.map((x, i) => x ? row("r" + i, RC[i], x, hv ? hv.res[i] : 0) : ""), d.c ? row("rn", "동", d.c, hv ? hv.coin : 0) : ""].join("");
  const bonus = d.bc || d.br >= 0 ? `<small class="gcb">덤 ${d.bc ? coinChip(d.bc) : ""}${d.br >= 0 ? chip(d.br, 1) : ""}</small>` : "";
  const tag = o.btn ? "button" : "span";
  return `<${tag} class="gcc k${d.k} ${o.cls || ""}" ${o.nokey ? "" : `data-k="ct${id}"`} ${o.i != null ? `data-i="${o.i}"` : ""}><span class="gch"><em class="gck">${KIND[d.k]}</em><b class="gcp">${d.p}점</b></span><span class="gcq">${q}</span>${bonus}</${tag}>`;
}
function shopH(t, big) {
  const d = SHOP[t];
  let h = "";
  if (d.g) d.g.forEach((x, i) => { if (x) h += chip(i, x); });
  if (d.mix) h += `<span class="g"><i class="gi ra">?</i>${d.mix}</span>`;
  if (d.c) h += coinChip(d.c);
  if (d.board) h += `<span class="g"><i class="gi rq">의</i>1</span>`;
  return `<span class="gshp" ${big ? "" : `data-k="sh${t}"`}><b>${d.n}</b><span class="gv">${h}</span><small>값 ${coinChip(d.cost)}</small></span>`;
}
