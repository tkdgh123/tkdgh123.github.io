// 물레방아 골짜기 — 둑으로 빗물을 가두고 방아를 돌려 밀가루를 빻는 일꾼 놓기 (2~4명)
// 만든 사람: Claude (사용자 김창식 요청, 2026-12-08)
// 물줄기는 사람 수만큼, 물줄기마다 터가 위에서 아래로 셋. 저마다 한 물줄기의 윗물에 둑 하나를 갖고 시작한다.
// 비는 위에서부터 둑을 채우고 넘치면 아래로 흐른다. 방아를 돌려 흘려보낸 물도 아랫둑이 받는다(남의 둑이어도).
import { esc, shuffle, SEAT, logPush, nameB, rim, clone } from "../lib.js";

const ROUNDS = 5, WORKERS = 3;
const START_COINS = 3, START_CAP = 2, MAX_CAP = 4, RAISE_COST = 2;
const CLOUD_WATER = 2;        // 구름 부르기로 내리는 물
const MARKET = [3, 2];        // 장터 첫 자리와 둘째 자리에서 받는 동전
const COIN_PER_POINT = 3;     // 끝에 남은 동전 이만큼이 1점
// 터의 높이: 이름, 물 한 방울을 빻을 때 점수, 둑 값(윗물 터는 처음 둑으로 다 차 있어서 값이 없다)
const TIER = [{ name: "윗물", drop: 3, cost: 0 }, { name: "가운데", drop: 2, cost: 3 }, { name: "아랫물", drop: 1, cost: 1 }];
// 주문: [한 번에 빻아야 하는 밀가루, 덤 점수]
const ORDERS = [[6, 1], [6, 1], [8, 2], [8, 2], [10, 3], [10, 3], [12, 4], [12, 4], [15, 5], [15, 5], [18, 7], [21, 9]];
// 일꾼을 놓는 곳. slots는 한 판에 들어가는 일꾼 수(0이면 제한 없음)
const SPOTS = [
  { id: "build", name: "둑 쌓기", sub: "빈 터에 둑", slots: n => n },
  { id: "raise", name: "둑 높이기", sub: `동전 ${RAISE_COST}, 담는 물 +1`, slots: n => n > 2 ? 2 : 1 },
  { id: "grind", name: "방아 돌리기", sub: "내 둑 모두, 판마다 한 번", slots: n => n },
  { id: "cloud", name: "구름 부르기", sub: `물 ${CLOUD_WATER}방울`, slots: () => 1 },
  { id: "market", name: "장터", sub: `동전 ${MARKET[0]}, 다음은 ${MARKET[1]}`, slots: () => MARKET.length },
  { id: "work", name: "품팔이", sub: "동전 1", slots: () => 0 }
];
const SPOT = Object.fromEntries(SPOTS.map(x => [x.id, x]));

const free = (s, id) => !SPOT[id].slots(s.n) || s.spots[id].length < SPOT[id].slots(s.n);
// 물 units(방울 번호들)를 물줄기 st의 tier부터 아래로 흘린다. 둑마다 빈 만큼 받고, 끝까지 못 받은 물은 사라진다
function pour(s, st, units, tier) {
  for (; tier < 3 && units.length; tier++) { const d = s.dams[st * 3 + tier]; while (d && d.w.length < d.cap && units.length) d.w.push(units.shift()); }
  return units.length;
}
const fresh = (s, k) => Array.from({ length: k }, () => s.wid++);
const mineIn = (s, p, st) => [0, 1, 2].map(t => st * 3 + t).filter(i => s.dams[i]?.p === p); // 그 물줄기의 내 둑들(위에서 아래로)
const hasRoom = (s, st) => [0, 1, 2].some(t => { const d = s.dams[st * 3 + t]; return d && d.w.length < d.cap; });

// 지금 그 자리가 일꾼을 놓을 수 있는 곳을 모두 꼽는다(화면의 밝은 칸과 봇이 같이 쓴다)
function legal(s, p) {
  const out = [{ t: "work" }];
  if (free(s, "market")) out.push({ t: "market" });
  s.dams.forEach((d, i) => {
    if (!d) { if (free(s, "build") && s.coins[p] >= TIER[i % 3].cost) out.push({ t: "build", i }); return; }
    if (d.p !== p) return;
    if (free(s, "raise") && d.cap < MAX_CAP && s.coins[p] >= RAISE_COST) out.push({ t: "raise", i });
  });
  if (!s.spots.grind.includes(p) && s.dams.some(d => d && d.p === p && d.w.length)) out.push({ t: "grind" }); // 방아는 판마다 한 번
  if (free(s, "cloud")) for (let st = 0; st < s.S; st++) if (hasRoom(s, st)) out.push({ t: "cloud", st });
  return out;
}

function startRound(s, rng) {
  s.rain = s.next;
  s.rain.forEach((k, st) => pour(s, st, fresh(s, k), 0));
  s.next = s.round < ROUNDS ? Array.from({ length: s.S }, () => 1 + Math.floor(rng() * 3)) : null;
  s.workers = Array(s.n).fill(WORKERS);
  s.spots = Object.fromEntries(SPOTS.map(x => [x.id, []]));
  s.cur = s.first;
  logPush(s, { k: "rain", r: s.rain });
}
function advance(s, rng) {
  for (let i = 1; i <= s.n; i++) { const p = (s.cur + i) % s.n; if (s.workers[p] > 0) { s.cur = p; return; } }
  if (s.round >= ROUNDS) { s.phase = "end"; return; }
  s.round++; s.first = (s.first + 1) % s.n;
  startRound(s, rng);
}
const total = (s, p) => s.score[p] + Math.floor(s.coins[p] / COIN_PER_POINT);
const damCount = (s, p) => s.dams.filter(d => d && d.p === p).length;

export default {
  id: "dam", name: "물레방아 골짜기", min: 2, max: 4, time: "15분", solo: 3,
  sub: "둑으로 빗물을 가두고 방아를 돌려 밀가루를 빻아요",
  rules: [
    `다섯 판을 해요. 판마다 일꾼 ${WORKERS}명을 돌아가며 한 명씩 놓아요. 자리가 찬 곳에는 그 판에 더 못 놓아요.`,
    "저마다 한 물줄기의 윗물에 둑 하나를 갖고 시작해요. 판이 시작되면 예보대로 비가 내려요. 물은 위에서부터 둑을 채우고, 넘치면 아랫둑으로 흘러요.",
    `둑 쌓기는 빈 터에 물 ${START_CAP}방울을 담는 내 둑을 지어요. 가운데는 동전 ${TIER[1].cost}, 아랫물은 동전 ${TIER[2].cost}이에요. 남의 물줄기에 지어도 돼요. 둑 높이기는 동전 ${RAISE_COST}를 내고 내 둑이 담는 물을 하나 늘려요(${MAX_CAP}방울까지).`,
    `방아 돌리기는 판마다 한 번, 내 둑을 모두 열어 밀가루를 빻아요. 물 한 방울마다 윗물 ${TIER[0].drop}점, 가운데 ${TIER[1].drop}점, 아랫물 ${TIER[2].drop}점이에요. 흘린 물은 아랫둑이 받아요. 남의 둑이어도 받아요.`,
    "한 번에 빻은 밀가루가 주문에 적힌 양 이상이면 그 주문을 채우고 덤 점수를 받아요. 채울 수 있는 것 가운데 점수가 가장 큰 것 하나예요.",
    `구름 부르기는 물줄기 하나에 물 ${CLOUD_WATER}방울을 내려요. 장터와 품팔이는 동전을 받아요.`,
    `다섯 판 뒤 점수에 남은 동전 ${COIN_PER_POINT}개마다 1점을 더해 가장 높은 사람이 이겨요.`
  ],
  css: true,
  setup(n, rng) {
    const S = n; // 물줄기는 사람 수만큼. 저마다 한 줄기의 윗물에 처음 둑을 갖고 시작한다
    const s = { n, S, round: 1, first: 0, cur: 0, phase: "play", seq: 0, wid: 1, last: null, log: [],
      coins: Array(n).fill(START_COINS), score: Array(n).fill(0), filled: Array(n).fill(0), workers: [], spots: {},
      dams: Array(S * 3).fill(null), rain: null, next: null, orders: [], odeck: shuffle(ORDERS.map((_, i) => i), rng) };
    for (let p = 0; p < n; p++) s.dams[p * 3] = { p, cap: START_CAP, w: [] };
    for (let i = 0; i < 3; i++) s.orders.push(s.odeck.pop());
    s.next = Array.from({ length: S }, () => 1 + Math.floor(rng() * 3));
    startRound(s, rng);
    return s;
  },
  view(s) { const { odeck, ...pub } = clone(s); return { ...pub, turn: this.turn(s) }; },
  turn(s) { return s.phase === "end" ? [] : [s.cur]; },
  apply(s, seat, a, ctx = {}) {
    if (s.phase === "end" || seat !== s.cur) throw new Error("내 차례가 아니에요");
    if (!legal(s, seat).some(x => x.t === a.t && x.i === a.i && x.st === a.st)) throw new Error("지금은 놓을 수 없는 곳이에요");
    const rng = ctx.rng || Math.random;
    s.spots[a.t].push(seat); s.workers[seat]--;
    s.last = { k: a.t, s: seat, i: a.i, st: a.st, q: ++s.seq };
    if (a.t === "work") { s.coins[seat]++; logPush(s, { k: "work", s: seat }); }
    else if (a.t === "market") { const c = MARKET[s.spots.market.length - 1]; s.coins[seat] += c; logPush(s, { k: "market", s: seat, n: c }); }
    else if (a.t === "build") { s.coins[seat] -= TIER[a.i % 3].cost; s.dams[a.i] = { p: seat, cap: START_CAP, w: [] }; logPush(s, { k: "build", s: seat, tier: a.i % 3 }); }
    else if (a.t === "raise") { s.coins[seat] -= RAISE_COST; s.dams[a.i].cap++; logPush(s, { k: "raise", s: seat, n: s.dams[a.i].cap }); }
    else if (a.t === "cloud") { const lost = pour(s, a.st, fresh(s, CLOUD_WATER), 0); logPush(s, { k: "cloud", s: seat, n: CLOUD_WATER - lost }); }
    else if (a.t === "grind") {
      // 내 둑을 모두 연다. 물줄기마다 아랫둑 물부터 흘려보내야 윗둑 물을 아랫둑이 다시 받는다
      let flour = 0;
      const at = [];
      for (let st = 0; st < s.S; st++) {
        const mine = mineIn(s, seat, st);
        const out = mine.map(i => { const u = s.dams[i].w; s.dams[i].w = []; if (u.length) { flour += u.length * TIER[i % 3].drop; at.push(i); } return u; });
        for (let k = mine.length - 1; k >= 0; k--) pour(s, st, out[k], mine[k] % 3 + 1);
      }
      let oi = -1; // 채울 수 있는 주문 가운데 점수가 가장 큰 것
      s.orders.forEach((o, j) => { if (o != null && flour >= ORDERS[o][0] && (oi < 0 || ORDERS[o][1] > ORDERS[s.orders[oi]][1])) oi = j; });
      const bonus = oi >= 0 ? ORDERS[s.orders[oi]][1] : 0;
      if (oi >= 0) { s.filled[seat]++; s.orders[oi] = s.odeck.length ? s.odeck.pop() : null; }
      s.score[seat] += flour + bonus;
      s.last.flour = flour; s.last.bonus = bonus; s.last.at = at;
      logPush(s, { k: "grind", s: seat, n: flour, b: bonus });
    }
    advance(s, rng);
  },
  over(s) {
    if (s.phase !== "end") return null;
    const o = [...Array(s.n).keys()].sort((a, b) => total(s, b) - total(s, a) || damCount(s, b) - damCount(s, a));
    return { text: "다섯 판 방아를 다 돌렸어요", rank: o.map(p => [p, `${total(s, p)}점 (밀가루와 주문 ${s.score[p]}, 동전 ${Math.floor(s.coins[p] / COIN_PER_POINT)})`]) };
  },
  // 봇: 놓을 수 있는 곳을 하나씩 놓아 본 판을 재서 가장 좋은 곳에 놓는다
  bot(s, seat, rng) {
    const worth = t => {
      const left = ROUNDS - t.round, same = t.round === s.round; // left = 앞으로 올 비의 횟수
      let v = t.score[seat] + t.coins[seat] * (left ? .42 : 1 / COIN_PER_POINT), held = 0;
      t.dams.forEach((d, i) => {
        if (!d) return;
        const drop = TIER[i % 3].drop, st = (i / 3) | 0;
        const now = d.w.length * drop;                                             // 지금 고인 물
        const soon = left ? Math.min(d.cap - d.w.length, t.next[st]) * drop : 0;   // 다음 비에 더 받을 물(차 있으면 못 받는다)
        const each = Math.min(d.cap, 2.2) * drop;                                  // 그 뒤로 판마다 받을 물
        const future = (soon + Math.max(0, left - 1) * each) * .6;
        if (d.p === seat) { held += now; v += future; } else v -= (now * .7 + future) * .3;
      });
      // 고인 물: 이번 판에 아직 방아를 돌릴 수 있으면 거의 제값, 다음 판으로 넘기면 조금, 마지막 판이면 0
      const can = !same || (t.workers[seat] > 0 && !t.spots.grind.includes(seat));
      return v + held * (can ? .92 : left ? .7 : 0);
    };
    let best = { t: "work" }, bv = -1e9;
    for (const a of legal(s, seat)) {
      const t = clone(s);
      try { this.apply(t, seat, a, { rng: () => .5 }); } catch { continue; }
      const v = worth(t) + rng() * .4;
      if (v > bv) { bv = v; best = a; }
    }
    return { delay: 900 + rng() * 600, a: best };
  },
  badge(v, i) { return `${v.score[i]}점`; },
  render(el, v, me, send, ui) {
    const n = ui.names, my = v.phase !== "end" && v.cur === me;
    if (!my || UI.q !== v.seq) UI.mode = null;
    UI.q = v.seq;
    const acts = my ? legal(v, me) : [], L = v.last;
    const can = new Set(acts.filter(a => a.t === UI.mode).map(a => a.t === "cloud" ? "c" + a.st : a.i));
    const pegs = (k, c) => `<span class="dpegs">${Array.from({ length: k }, () => `<u style="--s:${c}"></u>`).join("")}</span>`;
    const site = (st, tier) => {
      const i = st * 3 + tier, d = v.dams[i], on = can.has(i);
      const gain = L?.k === "grind" && L.at[0] === i ? `<em class="dgain" data-k="dg${L.q}" data-anim="pop">+${L.flour + L.bonus}</em>` : "";
      if (!d) return `<button class="dsite empty${on ? " can" : ""}" data-i="${i}" ${on ? "" : "disabled"}>${on ? `<small>값 ${TIER[tier].cost}</small>` : ""}</button>`;
      return `<button class="dsite${on ? " can" : ""}${d.p === me ? " mine" : ""}" data-i="${i}" style="--s:${SEAT[d.p]}" ${on ? "" : "disabled"} title="${esc(n[d.p])}">
        <span class="dpond">${Array.from({ length: d.cap }, (_, k) => k < d.w.length ? `<i class="on" data-k="dw${d.w[k]}" data-anim="drop"></i>` : "<i></i>").join("")}</span><span class="dwall"></span>${gain}</button>`;
    };
    const spot = x => {
      const cap = x.slots(v.n), used = v.spots[x.id], full = cap && used.length >= cap;
      const ok = my && !UI.mode && acts.some(a => a.t === x.id);
      return `<button class="dspot${UI.mode === x.id ? " sel" : ""}${full ? " full" : ""}" data-spot="${x.id}" ${ok ? "" : "disabled"}><b>${x.name}</b><small>${x.sub}</small>
        <span class="dslots">${cap ? Array.from({ length: cap }, (_, k) => `<u ${k < used.length ? `class="on" style="--s:${SEAT[used[k]]}" data-k="dp${v.round}-${x.id}${k}" data-anim="drop"` : ""}></u>`).join("") : used.map((p, k) => `<u class="on" style="--s:${SEAT[p]}" data-k="dp${v.round}-${x.id}${k}" data-anim="drop"></u>`).join("")}</span></button>`;
    };
    const say = v.phase === "end" ? "방아를 다 돌렸어요" : !my ? `${esc(n[v.cur])} 차례예요`
      : UI.mode === "build" ? "둑을 쌓을 터를 눌러요" : UI.mode === "raise" ? "높일 둑을 눌러요" : UI.mode === "cloud" ? "비를 부를 물줄기를 눌러요" : "일꾼을 놓을 곳을 골라요";
    el.innerHTML = `<div class="damt">
      <p class="say">${say}<small>${v.round}판째, ${ROUNDS}판까지</small></p>
      ${rim(v, me, ui, p => `<small>동전 ${v.coins[p]}</small>${pegs(v.workers[p], SEAT[p])}`)}
      <div class="dbox mid"><div class="dgrid">
        <div class="dvalley" style="--S:${v.S}">
          <span class="dlab">${v.next ? "다음 비" : "마지막 판"}</span>
          ${Array.from({ length: v.S }, (_, st) => `<button class="dcloud${can.has("c" + st) ? " can" : ""}" data-st="${st}" ${can.has("c" + st) ? "" : "disabled"}>${v.next ? Array.from({ length: v.next[st] }, () => "<i></i>").join("") : ""}</button>`).join("")}
          ${TIER.map((T, tier) => `<span class="dlab"><b>${T.name}</b><small>방울당 ${T.drop}점</small><small>${T.cost ? `둑 값 ${T.cost}` : "처음 둑"}</small></span>${Array.from({ length: v.S }, (_, st) => site(st, tier)).join("")}`).join("")}
        </div>
        <div class="dside">
          <div class="dspots">${SPOTS.map(spot).join("")}</div>
          <div class="dorders"><b>주문</b>${v.orders.map((o, j) => o == null ? "" : `<span data-k="do${o}" data-anim="pop">${ORDERS[o][0]} 이상 <em>+${ORDERS[o][1]}점</em></span>`).join("")}</div>
        </div>
      </div></div>
      ${me >= 0 ? `<div class="myseat" style="--s:${SEAT[me]}"><b>${esc(n[me])}</b><span>동전 <em>${v.coins[me]}</em></span><span class="dmine">일꾼 ${pegs(v.workers[me], SEAT[me])}</span><em>${v.score[me]}점</em></div>` : ""}
      ${UI.mode ? `<div class="acts"><button class="ghost" data-x>다른 곳에 놓기</button></div>` : ""}
      <ol class="log">${v.log.map(x => x.k === "rain" ? `<li>비가 내렸어요: ${x.r.join(", ")}방울</li>`
        : `<li>${nameB(n, x.s)} ${x.k === "work" ? "품팔이, 동전 +1" : x.k === "market" ? `장터, 동전 +${x.n}` : x.k === "build" ? `${TIER[x.tier].name}에 둑을 쌓음` : x.k === "raise" ? `둑을 높임, 이제 ${x.n}방울` : x.k === "cloud" ? `구름을 불러 물 ${x.n}방울` : `방아를 돌려 ${x.n}점${x.b ? `, 주문 덤 ${x.b}점` : ""}`}</li>`).join("")}</ol>
    </div>`;
    const re = () => this.render(el, v, me, send, ui);
    el.querySelectorAll(".dspot").forEach(b => b.onclick = () => {
      const id = b.dataset.spot;
      if (id === "work" || id === "market" || id === "grind") return send({ t: id });
      UI.mode = id; re();
    });
    el.querySelector("[data-x]")?.addEventListener("click", () => { UI.mode = null; re(); });
    el.querySelectorAll(".dsite.can").forEach(b => b.onclick = () => send({ t: UI.mode, i: +b.dataset.i }));
    el.querySelectorAll(".dcloud.can").forEach(b => b.onclick = () => send({ t: "cloud", st: +b.dataset.st }));
  }
};
// 고르는 중인 일꾼 자리
const UI = { mode: null, q: -1 };
