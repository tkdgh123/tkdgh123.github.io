// 섬 순찰대 (1~4명, 협력) - 해 지기 전에 길 네 구간을 지나 등대에 닿는다. 모두 이기거나 모두 진다.
// 구간마다 진척을 (사람 수 + 3)만큼 쌓으면 다음 구간. 나아가기, 만남 풀기, 쉬기 중 하나를 차례로 하고 판 끝에 해 시계가 간다.
import { esc, shuffle, SEAT, logPush, nameB, rim, fan } from "../lib.js";

// ───────── 손으로 쓴 표 ─────────
const KIND = ["힘", "꾀", "마음"];
const KIND_COLOR = ["#c4552d", "#3b78b8", "#3c8d5a"];
const LUCK = [-2, -1, -1, -1, 0, 0, 0, 0, 1, 1, 1, 2];
const CARD_VALUES = { 3: [1, 2, 3], 4: [1, 2, 2, 3], 6: [1, 1, 2, 2, 3, 3] };
const MAX_ENERGY = 6, MAX_HAND = 6, START_ENERGY = 5, WAKE_ENERGY = 2, MAX_TABLE = 3, BIG_WIN = 3;
const SUN_CELLS = { 1: 46, 2: 38, 3: 26, 4: 21 };
const GOAL_PLUS = 3;                                 // 구간 진척 목표 = 사람 수 + 이 값

// kindBonus: 그 종류 카드 값에 더하는 수, rest: 쉴 때 기력을 더 얻음, fog: 운 카드 두 장 중 낮은 쪽, bridge: 실패하면 기력 -1, cliff: 성공하면 진척 하나 더
const ZONES = [
  { name: "갯벌길", diff: 4, tip: "힘 카드 값 +1", bonusKind: 0 },
  { name: "대숲", diff: 4, tip: "꾀 카드 값 +1", bonusKind: 1 },
  { name: "솔밭", diff: 4, tip: "쉬면 기력을 하나 더 얻어요", rest: true },
  { name: "안개 늪", diff: 5, tip: "운 카드를 두 장 뒤집어 낮은 쪽을 써요", fog: true },
  { name: "폭포 다리", diff: 5, tip: "나아가기에 실패하면 기력 -1", bridge: true },
  { name: "바위 고개", diff: 6, tip: "나아가기에 성공하면 진척을 하나 더", cliff: true }
];

// 인물: mix는 덱 12장 중 힘, 꾀, 마음 장수
const HEROES = [
  { name: "나무꾼", mix: [6, 3, 3], hand: 4, tip: "힘 위주" },
  { name: "길잡이", mix: [3, 6, 3], hand: 4, tip: "꾀 위주" },
  { name: "약초꾼", mix: [3, 3, 6], hand: 4, tip: "마음 위주, 쉬면 다른 한 사람도 기력 +1", mate: true },
  { name: "낚시꾼", mix: [4, 4, 4], hand: 5, tip: "고루, 손패 5장" }
];

// 만남: 이름, 바라는 종류, 난이도, 크기, 해코지, 보답
// 해코지: mostE 기력이 가장 많은 사람, anyE 아무나 한 사람, allDis 모두 손패 한 장 버림, prog 진척, road 다음 판 길 난이도, sun 해 시계
// 보답: prog 진척, allDraw 모두 카드 1장, sunBack 해 시계 되돌림, allE 모두 기력, draw2 푼 사람 카드 2장
const ENC = [
  { name: "멧돼지", w: 0, d: 5, z: 2, hz: ["mostE", 1], rw: ["prog", 1] },
  { name: "길 잃은 염소", w: 2, d: 4, z: 1, hz: ["none", 0], rw: ["allDraw", 1] },
  { name: "소나기", w: 1, d: 4, z: 1, hz: ["allDis", 1], rw: ["none", 0] },
  { name: "무너진 돌담", w: 0, d: 4, z: 1, hz: ["prog", 1], rw: ["prog", 1] },
  { name: "벌 떼", w: 1, d: 5, z: 1, hz: ["anyE", 1], rw: ["none", 0] },
  { name: "다친 왜가리", w: 2, d: 5, z: 2, hz: ["none", 0], rw: ["sunBack", 1] },
  { name: "짙은 안개", w: 1, d: 5, z: 1, hz: ["road", 1], rw: ["none", 0] },
  { name: "산딸기 덤불", w: 2, d: 3, z: 1, hz: ["none", 0], rw: ["allE", 1] },
  { name: "쓰러진 고목", w: 0, d: 4, z: 2, hz: ["road", 1], rw: ["prog", 1] },
  { name: "영리한 여우", w: 1, d: 4, z: 1, hz: ["allDis", 1], rw: ["draw2", 2] },
  { name: "떨어진 짐보따리", w: 1, d: 3, z: 1, hz: ["none", 0], rw: ["draw2", 2] },
  { name: "늪 뱀", w: 0, d: 5, z: 1, hz: ["anyE", 1], rw: ["none", 0] },
  { name: "길 표지석", w: 1, d: 3, z: 1, hz: ["none", 0], rw: ["prog", 1] },
  { name: "해질녘 그림자", w: 2, d: 5, z: 1, hz: ["sun", 1], rw: ["none", 0] },
  { name: "구르는 바위", w: 0, d: 6, z: 2, hz: ["prog", 1], rw: ["prog", 2] },
  { name: "노루", w: 2, d: 4, z: 1, hz: ["none", 0], rw: ["prog", 1] },
  { name: "찬바람", w: 2, d: 4, z: 1, hz: ["anyE", 1], rw: ["none", 0] },
  { name: "약수터", w: 2, d: 3, z: 1, hz: ["none", 0], rw: ["allE", 1] }
];
const HZ_TEXT = { none: "", mostE: n => `기력 최다 -${n}`, anyE: n => `아무나 기력 -${n}`, allDis: () => "모두 손패 1장 버림", prog: n => `진척 -${n}`, road: n => `다음 판 길 +${n}`, sun: n => `해 시계 +${n}` };
const RW_TEXT = { none: "", prog: n => `진척 +${n}`, allDraw: n => `모두 카드 ${n}장`, sunBack: () => "해 시계 한 칸 되돌림", allE: n => `모두 기력 +${n}`, draw2: n => `내가 카드 ${n}장` };
export const hzText = h => h[0] === "none" ? "없음" : HZ_TEXT[h[0]](h[1]);
export const rwText = r => r[0] === "none" ? "없음" : RW_TEXT[r[0]](r[1]);

// ───────── 규칙 계산 (화면에서도 같이 씀) ─────────
export const goalOf = n => (n === 1 ? 3 : n + GOAL_PLUS);
// 카드 한 장의 값: 구간 특성으로 오르는 값. 만남을 풀 때 바라는 종류가 아닌 카드는 1
export const cardValue = (zone, c) => c.v + (ZONES[zone].bonusKind === c.k ? 1 : 0);
export const advanceSum = (zone, cards) => cards.reduce((a, c) => a + cardValue(zone, c), 0);
export const solveSum = (zone, enc, cards) => cards.reduce((a, c) => a + (c.k === ENC[enc.c].w ? cardValue(zone, c) : 1), 0);
const luckAtLeast = x => LUCK.filter(l => l >= x).length / LUCK.length;

// ───────── 상태 만지기 ─────────
function drawCards(s, p, k, rng) {
  const P = s.P[p];
  for (let i = 0; i < k; i++) {
    if (!P.deck.length) { if (!P.disc.length) return; P.deck = shuffle(P.disc.splice(0), rng); }
    P.hand.push(P.deck.pop());
  }
}
function addEncounter(s, rng) {
  if (s.enc.length >= MAX_TABLE) return;
  if (!s.encDeck.length) s.encDeck = shuffle(s.encDisc.splice(0), rng);
  if (s.encDeck.length) s.enc.push({ c: s.encDeck.pop(), m: 0, u: s.uid++ });
}
function flipLuck(s, rng, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    if (!s.luck.length) s.luck = shuffle(s.luckDisc.splice(0), rng);
    const l = s.luck.pop(); s.luckDisc.push(l); out.push(l);
  }
  return out;
}
const lowest = (a, b) => (a < b ? a : b);

export default {
  id: "trail", name: "섬 순찰대", min: 1, max: 4, time: "20분", solo: 3,
  sub: "다 같이 한편이에요. 해 지기 전에 길 네 구간을 지나 등대까지",
  rules: [
    "다 같이 한편이에요. 해가 지기 전에 길 네 구간을 지나 등대에 닿으면 모두 이기고, 해 시계가 다 가면 모두 져요.",
    "구간마다 진척을 (사람 수 + 3)칸 쌓으면 다음 구간으로 가요. 구간에는 길 난이도와 특성이 하나씩 있어요.",
    "내 차례에 하나를 해요. 나아가기는 카드 1~2장을 내고 운 카드 한 장을 뒤집어, 합이 길 난이도 이상이면 진척 +1이고 3 넘게 넘기면 +2예요.",
    "만남 풀기는 나와 있는 만남 하나를 골라 카드 1~2장을 내요. 만남이 바라는 종류의 카드는 제값이고 다른 종류는 1로 쳐요. 합과 운이 난이도 이상이면 표시 하나가 쌓이고, 크기만큼 쌓이면 풀려서 보답을 받아요.",
    "쉬기는 카드 2장을 뽑고 기력 +1이에요. 기력이 0이 되면 그 판 끝에 해 시계가 한 칸 더 가고 기력 2로 일어나요.",
    "모두 한 번씩 하면 판이 끝나요. 안 풀린 만남이 해코지를 하고, 새 만남이 나오고, 손패를 채우고, 해 시계가 한 칸 가요. 모두의 손패가 공개예요."
  ],
  css: true,
  setup(n, rng) {
    const s = {
      n, zs: shuffle([0, 1, 2, 3, 4, 5], rng).slice(0, 4), si: 0, prog: 0, goal: goalOf(n), clock: 0, sun: SUN_CELLS[n], cur: 0, road: 0, roadNow: 0,
      enc: [], encDeck: shuffle(ENC.map((_, i) => i), rng), encDisc: [], luck: shuffle([...LUCK], rng), luckDisc: [], P: [], uid: 0, cid: 0, seq: 0, last: null, log: [], done: null
    };
    for (let p = 0; p < n; p++) {
      const H = HEROES[p % 4], deck = [];
      H.mix.forEach((cnt, k) => CARD_VALUES[cnt].forEach(v => deck.push({ id: s.cid++, k, v })));
      s.P.push({ h: p % 4, e: START_ENERGY, hand: [], deck: shuffle(deck, rng), disc: [] });
      drawCards(s, p, H.hand, rng);
    }
    addEncounter(s, rng);
    return s;
  },
  view(s, seat) {
    return {
      n: s.n, zs: s.zs, si: s.si, prog: s.prog, goal: s.goal, clock: s.clock, sun: s.sun, cur: s.cur, roadNow: s.roadNow, enc: s.enc, last: s.last, done: s.done, log: s.log,
      P: s.P.map(p => ({ h: p.h, e: p.e, hand: p.hand, deckN: p.deck.length })), turn: this.turn(s)
    };
  },
  turn(s) { return s.done ? [] : [s.cur]; },
  apply(s, seat, a, { rng }) {
    if (s.done) throw new Error("판이 끝났어요");
    if (seat !== s.cur) throw new Error("내 차례가 아니에요");
    const P = s.P[seat], zone = s.zs[s.si], Z = ZONES[zone];
    const takeCards = ids => {
      if (!Array.isArray(ids) || ids.length < 1 || ids.length > 2 || new Set(ids).size !== ids.length) throw new Error("카드를 한두 장 골라요");
      const cs = ids.map(id => P.hand.find(c => c.id === id));
      if (cs.some(c => !c)) throw new Error("손패에 없는 카드예요");
      return cs;
    };
    const spend = cs => { P.hand = P.hand.filter(c => !cs.includes(c)); P.disc.push(...cs); };
    const luckRoll = () => { const f = flipLuck(s, rng, Z.fog ? 2 : 1); return { all: f, use: Z.fog ? lowest(f[0], f[1]) : f[0] }; };
    const rec = x => { s.last = { q: ++s.seq, p: seat, ...x }; };
    if (a.t === "adv") {
      const cs = takeCards(a.ids), L = luckRoll(), need = Z.diff + s.roadNow, sum = advanceSum(zone, cs), total = sum + L.use, ok = total >= need;
      let gain = ok ? (total - need >= BIG_WIN ? 2 : 1) : 0;
      if (ok && Z.cliff) gain++;
      spend(cs);
      if (!ok && Z.bridge && P.e > 0) P.e--;
      s.prog += gain;
      rec({ t: "adv", cards: cs.map(c => ({ k: c.k, v: c.v })), luck: L.all, sum, total, need, ok, gain, bridge: !ok && Z.bridge });
      logPush(s, { k: "adv", s: seat, sum, l: L.use, need, ok, gain });
      checkZone(s);
    } else if (a.t === "solve") {
      const e = s.enc[a.e]; if (!e) throw new Error("그 만남이 없어요");
      const cs = takeCards(a.ids), L = luckRoll(), E = ENC[e.c], sum = solveSum(zone, e, cs), total = sum + L.use, ok = total >= E.d;
      const gain = ok ? (total - E.d >= BIG_WIN ? 2 : 1) : 0;
      spend(cs);
      e.m += gain;
      const solved = e.m >= E.z;
      rec({ t: "solve", cards: cs.map(c => ({ k: c.k, v: c.v })), luck: L.all, sum, total, need: E.d, ok, gain, name: E.name, solved });
      logPush(s, { k: "solve", s: seat, name: E.name, sum, l: L.use, need: E.d, ok, solved });
      if (solved) { s.enc.splice(a.e, 1); s.encDisc.push(e.c); reward(s, seat, E, rng); }
      checkZone(s);
    } else if (a.t === "rest") {
      drawCards(s, seat, Math.min(2, Math.max(0, MAX_HAND - P.hand.length)), rng);
      P.e = Math.min(MAX_ENERGY, P.e + 1 + (Z.rest ? 1 : 0));
      if (HEROES[P.h].mate && s.n > 1) {
        const others = s.P.map((q, i) => i).filter(i => i !== seat).sort((x, y) => s.P[x].e - s.P[y].e);
        s.P[others[0]].e = Math.min(MAX_ENERGY, s.P[others[0]].e + 1);
        rec({ t: "rest", mate: others[0] });
      } else rec({ t: "rest" });
      logPush(s, { k: "rest", s: seat, mate: s.last.mate ?? null });
    } else throw new Error("모르는 행동이에요");
    if (s.done) return;
    s.cur++;
    if (s.cur >= s.n) endRound(s, rng);
  },
  over(s) {
    if (!s.done) return null;
    const win = s.done === "win";
    const text = win ? `등대에 닿았어요, 해 시계 ${s.clock}/${s.sun}칸` : "해가 졌어요. 등대까지 닿지 못했어요";
    return { text, rank: [...Array(s.n).keys()].map(p => [p, win ? "다 같이 이겼어요" : "다 같이 졌어요"]) };
  },
  bot(s, seat, rng) {
    const d = { delay: 800 + rng() * 800 }, P = s.P[seat], zone = s.zs[s.si], Z = ZONES[zone];
    const pairs = [];
    for (let i = 0; i < P.hand.length; i++) { pairs.push([P.hand[i]]); for (let j = i + 1; j < P.hand.length; j++) pairs.push([P.hand[i], P.hand[j]]); }
    // 카드 조합마다 이길 확률을 재서, 확률에서 아까운 카드 값을 조금 뺀 점수가 가장 높은 것을 골라요
    const bestFor = (sumOf, need) => {
      let best = null;
      for (const cs of pairs) {
        const sum = sumOf(cs), x = luckAtLeast(need - sum), p = Z.fog ? x * x : x, score = p - 0.02 * sum;
        if (!best || score > best.score) best = { ids: cs.map(c => c.id), p, score };
      }
      return best;
    };
    const cands = [];
    const adv = bestFor(cs => advanceSum(zone, cs), Z.diff + s.roadNow);
    if (adv) cands.push({ v: adv.p * (1.1 + (Z.cliff ? 0.9 : 0)), a: { t: "adv", ids: adv.ids } });
    s.enc.forEach((e, i) => {
      const E = ENC[e.c], b = bestFor(cs => solveSum(zone, e, cs), E.d);
      if (!b) return;
      const left = E.z - e.m, w = hazardWeight(E.hz) + 0.8 * rewardWeight(E.rw, s.n);
      cands.push({ v: b.p * w / left + (left === 1 ? 0.15 : 0), a: { t: "solve", e: i, ids: b.ids } });
    });
    const weak = P.hand.length <= 2 || (adv && adv.p < 0.3);
    cands.push({ v: 0.1 + (P.e <= 1 ? 0.8 : P.e <= 2 ? 0.2 : 0) + (weak ? 0.4 : 0) - (P.hand.length >= 5 ? 0.6 : 0) + (Z.rest ? 0.25 : 0), a: { t: "rest" } });
    cands.sort((x, y) => y.v - x.v);
    return { ...d, a: cands[0].a };
  },
  badge(v, i) { return `기력 ${v.P[i].e}`; },
  render(el, v, me, send, ui) {
    const n = ui.names, my = me >= 0 && v.cur === me && !v.done, zone = v.zs[v.si], Z = ZONES[zone];
    const hand = me >= 0 ? v.P[me].hand : [];
    if (!my || !UI.sel.every(id => hand.some(c => c.id === id))) UI.sel = [];
    const chosen = UI.sel.map(id => hand.find(c => c.id === id));
    const road = Z.diff + v.roadNow;
    const mini = c => `<i class="tmc k${c.k}"><u>${KIND[c.k][0]}</u><b>${c.v}</b></i>`;
    const pips = (k, max) => Array.from({ length: max }, (_, i) => `<u class="${i < k ? "on" : ""}"></u>`).join("");
    const energy = p => `<span class="ten" title="기력">기력<span class="pips">${pips(v.P[p].e, MAX_ENERGY)}</span></span>`;
    const seatBox = p => `<span class="thero">${HEROES[v.P[p].h].name}</span>${energy(p)}<span class="tmini">${v.P[p].hand.map(mini).join("")}</span>`;

    // 해 시계와 구간 띠
    const left = v.sun - v.clock;
    const sunCells = Array.from({ length: v.sun }, (_, i) => `<i class="${i < v.clock ? "past" : ""}${i === v.clock ? " now" : ""}"></i>`).join("");
    const strip = v.zs.map((z, i) => `<span class="tzs${i < v.si ? " done" : i === v.si ? " cur" : ""}"><small>${i + 1}구간</small>${ZONES[z].name}</span>`).join("");

    // 가운데: 지금 구간과 만남
    const lastOf = v.last, seatName = lastOf ? nameB(n, lastOf.p) : "";
    const encHtml = v.enc.map((e, i) => {
      const E = ENC[e.c], can = my && chosen.length > 0, sum = solveSum(zone, e, chosen);
      return `<button class="tenc k${E.w}" data-i="${i}" data-k="e${e.u}" data-anim="drop" ${can ? "" : "disabled"}>
        <b>${E.name}</b>
        <span class="twant"><i style="--c:${KIND_COLOR[E.w]}">${KIND[E.w]}</i>난이도 ${E.d}</span>
        <span class="tmk" title="표시">${Array.from({ length: E.z }, (_, j) => `<u class="${j < e.m ? "on" : ""}"></u>`).join("")}</span>
        ${can ? `<em class="need${sum >= E.d ? " hi" : ""}">합 ${sum} / ${E.d}</em>` : ""}
        <small class="hz">해코지 ${hzText(E.hz)}</small><small class="rw">보답 ${rwText(E.rw)}</small></button>`;
    }).join("") || `<p class="tnone">나와 있는 만남이 없어요</p>`;
    let res = "";
    if (lastOf) {
      const L = lastOf, verb = L.t === "adv" ? "나아가기" : L.t === "solve" ? `${esc(L.name)} 풀기` : "쉬기";
      if (L.t === "rest") res = `<div class="tres">${seatName} 쉬었어요${L.mate != null ? `, ${nameB(n, L.mate)}도 기력 +1` : ""}</div>`;
      else res = `<div class="tres ${L.ok ? "ok" : "bad"}"><span class="tfx">${L.cards.map(mini).join("")}<span class="tplus">+</span>${L.luck.map((l, i) => `<i class="tlk${L.luck.length > 1 && l !== Math.min(...L.luck) ? " off" : ""}" data-k="lk${L.q}-${i}" data-anim="flip"><b>${l > 0 ? "+" + l : l}</b></i>`).join("")}</span>
        <span class="trt">${seatName} ${verb}: 합 ${L.total} / 필요 ${L.need}, <b>${L.ok ? (L.t === "adv" ? `성공 진척 +${L.gain}` : L.solved ? "풀었어요" : `표시 +${L.gain}`) : "실패"}</b>${L.bridge ? ", 기력 -1" : ""}</span></div>`;
    }
    const advSum = advanceSum(zone, chosen), canGo = my && chosen.length > 0;
    const say = v.done ? (v.done === "win" ? "등대에 닿았어요" : "해가 졌어요") : my ? "카드 1~2장을 고르고 나아가기나 만남을 눌러요, 아니면 쉬어요" : `${esc(n[v.cur])}의 차례예요`;
    const sub = v.done ? "" : my ? (chosen.length ? `고른 카드 ${chosen.length}장` : "먼저 카드를 골라요") : `${HEROES[v.P[v.cur].h].name}가 정하는 중`;
    el.innerHTML = `<div class="trl">
      <p class="say">${say}<small>${sub}</small></p>
      <div class="tsun"><span>해 시계</span><span class="tcells" style="--k:${v.sun}">${sunCells}</span><em>${left}칸 남음</em></div>
      <div class="tstrip">${strip}</div>
      ${rim(v, me, ui, seatBox)}
      <div class="tmid mid">
        <div class="tzone"><div class="tzh"><b>${Z.name}</b><span class="tdiff">길 난이도 <strong>${road}</strong>${v.roadNow ? `<small>안개로 +${v.roadNow}</small>` : ""}</span></div>
          <p>${Z.tip}</p>
          <span class="tprog" title="진척">${pips(v.prog, v.goal)}<em>${v.prog}/${v.goal}</em></span></div>
        <div class="tencs">${encHtml}</div>
        ${res}
      </div>
      ${me >= 0 ? `<div class="myseat" style="--s:${SEAT[me]}"><b>${esc(n[me])}</b>${HEROES[v.P[me].h].name}${energy(me)}</div>` : ""}
      ${me >= 0 ? fan(hand.map(c => `<button class="tc k${c.k}${UI.sel.includes(c.id) ? " sel" : ""}" data-id="${c.id}" data-k="c${c.id}" data-anim="slide" ${my ? "" : "disabled"}><small>${KIND[c.k]}</small><b>${c.v}</b></button>`)) : ""}
      ${me >= 0 ? `<div class="acts"><button class="tgo" ${canGo ? "" : "disabled"}>나아가기<small>${chosen.length ? `합 ${advSum} / ${road}` : `난이도 ${road}`}</small></button><button class="ghost trest" ${my ? "" : "disabled"}>쉬기<small>카드 2장, 기력 +${1 + (Z.rest ? 1 : 0)}</small></button></div>` : ""}
      <ol class="log">${v.log.map(x => `<li>${line(x, n)}</li>`).join("")}</ol>
    </div>`;
    const re = () => this.render(el, v, me, send, ui);
    el.querySelectorAll(".tc:not([disabled])").forEach(b => b.onclick = () => {
      const id = +b.dataset.id;
      UI.sel = UI.sel.includes(id) ? UI.sel.filter(x => x !== id) : UI.sel.length >= 2 ? [UI.sel[1], id] : [...UI.sel, id];
      re();
    });
    const ids = () => { const x = UI.sel; UI.sel = []; return x; };
    el.querySelector(".tgo")?.addEventListener("click", () => send({ t: "adv", ids: ids() }));
    el.querySelector(".trest")?.addEventListener("click", () => send({ t: "rest" }));
    el.querySelectorAll(".tenc:not([disabled])").forEach(b => b.onclick = () => send({ t: "solve", e: +b.dataset.i, ids: ids() }));
  }
};
const UI = { sel: [] };

// 구간을 다 채웠으면 다음 구간으로, 넷째까지 지나면 성공
function checkZone(s) {
  while (s.prog >= s.goal && !s.done) {
    s.prog -= s.goal; s.si++;
    if (s.si >= 4) { s.done = "win"; return; }
    logPush(s, { k: "zone", z: s.zs[s.si] });
  }
}
function reward(s, seat, E, rng) {
  const [t, k] = E.rw;
  if (t === "prog") s.prog += k;
  else if (t === "allDraw") s.P.forEach((_, p) => drawCards(s, p, k, rng));
  else if (t === "sunBack") s.clock = Math.max(0, s.clock - k);
  else if (t === "allE") s.P.forEach(p => { p.e = Math.min(MAX_ENERGY, p.e + k); });
  else if (t === "draw2") drawCards(s, seat, k, rng);
}
// 판 끝: 손패 채우기, 안 풀린 만남의 해코지, 새 만남, 기력 0인 사람 일으키기, 해 시계
function endRound(s, rng) {
  s.P.forEach((P, p) => drawCards(s, p, HEROES[P.h].hand - P.hand.length, rng));
  let road = 0, extra = 0;
  for (const e of s.enc) {
    const [t, k] = ENC[e.c].hz;
    if (t === "mostE") { const m = s.P.reduce((b, q, i) => (q.e > s.P[b].e ? i : b), 0); s.P[m].e = Math.max(0, s.P[m].e - k); }
    else if (t === "anyE") { const m = Math.floor(rng() * s.n); s.P[m].e = Math.max(0, s.P[m].e - k); }
    else if (t === "allDis") s.P.forEach(P => { if (P.hand.length) { const i = P.hand.reduce((b, c, j) => (c.v < P.hand[b].v ? j : b), 0); P.disc.push(...P.hand.splice(i, 1)); } });
    else if (t === "prog") s.prog = Math.max(0, s.prog - k);
    else if (t === "road") road += k;
    else if (t === "sun") extra += k;
  }
  if (s.enc.length) logPush(s, { k: "hz", names: s.enc.map(e => ENC[e.c].name) });
  const fresh = s.si >= 2 ? 2 : 1;
  for (let i = 0; i < fresh; i++) addEncounter(s, rng);
  s.P.forEach((P, p) => { if (P.e <= 0) { P.e = WAKE_ENERGY; extra++; logPush(s, { k: "faint", s: p }); } });
  s.clock += 1 + extra; s.roadNow = road; s.cur = 0;
  if (s.clock >= s.sun) s.done = "lose";
}
const hazardWeight = h => ({ none: 0, mostE: 0.5, anyE: 0.5, allDis: 0.5, prog: 1, road: 0.7, sun: 1.3 })[h[0]] * (h[0] === "prog" ? h[1] : 1);
const rewardWeight = (r, n) => ({ none: 0, prog: r[1], allDraw: 0.4 + 0.1 * n, sunBack: 1.2, allE: 0.3 + 0.1 * n, draw2: 0.6 })[r[0]];

function line(x, n) {
  const b = i => nameB(n, i);
  switch (x.k) {
    case "adv": return `${b(x.s)} 나아가기 ${x.sum}${x.l >= 0 ? "+" : ""}${x.l} / ${x.need}, ${x.ok ? `진척 +${x.gain}` : "실패"}`;
    case "solve": return `${b(x.s)} ${esc(x.name)} ${x.sum}${x.l >= 0 ? "+" : ""}${x.l} / ${x.need}, ${x.ok ? (x.solved ? "풀었어요" : "표시 +1") : "실패"}`;
    case "rest": return `${b(x.s)} 쉬었어요${x.mate != null ? `, ${b(x.mate)}도 기력 +1` : ""}`;
    case "zone": return `${ZONES[x.z].name}에 들어섰어요`;
    case "hz": return `안 푼 만남이 해코지: ${x.names.map(esc).join(", ")}`;
    case "faint": return `${b(x.s)} 기력이 떨어져 쓰러졌다 일어났어요, 해 시계 +1`;
  }
  return "";
}
