// 원정 채비 — 카드를 사 모아 내 덱을 키우고, 카드를 장소에 보내거나 원정에 실어 힘을 겨루는 게임 (2~4명)
// 만든 사람: Claude (사용자 김창식 요청, 2026-12-08)
// 판마다 손패 다섯 장을 한 장씩 쓴다: 장소에 보내기, 원정에 싣기(힘), 팔기(동전). 쓴 뒤에는 장터에서 한 장 살 수 있다.
import { esc, shuffle, SEAT, logPush, nameB, rim, backs, fan, clone } from "../lib.js";

const ROUNDS = 6, HAND = 5, ROW = 5;
const COIN_PER_POINT = 3; // 끝에 남은 동전 이만큼이 1점

// 장소 넷. 카드에 그려진 장소로만 보낼 수 있다
const PLACE = [
  { name: "야영지", mark: "야", c: "#3c8d5a" },
  { name: "망루", mark: "망", c: "#2f6fb0" },
  { name: "시장", mark: "시", c: "#b9861a" },
  { name: "모닥불", mark: "불", c: "#c4472b" }
];
// 장소마다 자리가 둘. 한 판에 한 장씩만 들어간다
const SLOT = [
  { k: 0, text: "카드 2장", draw: 2 }, { k: 0, text: "카드 1장 동전 1", draw: 1, coin: 1 },
  { k: 1, text: "힘 +3", pow: 3 }, { k: 1, text: "힘 +2 동전 1", pow: 2, coin: 1 },
  { k: 2, text: "동전 3", coin: 3 }, { k: 2, text: "동전 2, 1 싸게 사기", coin: 2, off: 1 },
  { k: 3, text: "태우고 2점", burn: true, vp: 2 }, { k: 3, text: "태우고 1점 동전 1", burn: true, vp: 1, coin: 1 }
];
// 판마다 가는 곳과 힘겨루기 상
const DEST = [
  { name: "나루터", r1: { vp: 2 }, r2: { coin: 2 } },
  { name: "고갯길", r1: { vp: 3 }, r2: { vp: 1 } },
  { name: "솔숲", r1: { vp: 2, coin: 2 }, r2: { vp: 1 } },
  { name: "옛 성터", r1: { vp: 4 }, r2: { vp: 2 } },
  { name: "눈 봉우리", r1: { vp: 5 }, r2: { vp: 2 } },
  { name: "용의 못", r1: { vp: 6 }, r2: { vp: 3 } }
];
// 카드: 이름, 값, 힘, 돈, 보낼 수 있는 장소, 끝에 받는 점수. 앞의 넷은 처음 덱, 나머지는 장터에 두 장씩
const CARDS = [
  ["짐꾼", 0, 0, 1, [2], 0], ["길잡이", 0, 1, 0, [0], 0], ["창잡이", 0, 1, 0, [1], 0], ["늙은 말", 0, 0, 1, [3], 0],
  ["약초꾼", 2, 0, 2, [2, 0], 0], ["척후병", 2, 2, 0, [1], 0], ["나룻배 사공", 2, 1, 1, [0], 0],
  ["장작꾼", 3, 1, 1, [3, 0], 0], ["방패잡이", 3, 3, 0, [1], 0], ["노새 몰이꾼", 3, 0, 3, [2], 0], ["지도쟁이", 3, 1, 1, [0, 1], 1],
  ["궁수", 4, 3, 1, [1, 0], 0], ["대상", 4, 0, 4, [2], 1], ["이야기꾼", 4, 0, 2, [3, 2], 2],
  ["산사람", 5, 4, 0, [1, 0], 1], ["길 대장", 5, 2, 2, [0, 1, 2], 1], ["보물 사냥꾼", 5, 1, 3, [2, 3], 2],
  ["기마 대장", 6, 5, 1, [1], 2], ["늙은 현자", 7, 1, 2, [0, 3], 4]
].map(([name, cost, pow, coin, at, vp]) => ({ name, cost, pow, coin, at, vp }));
const START = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3], FIRST_MARKET = 4;

// 카드 한 장 = (고유 번호 << 5) | 종류. 종류가 같아도 서로 다른 카드로 움직임을 따라갈 수 있다
const T = c => CARDS[c & 31];
const mk = (s, type) => (s.uid++ << 5) | type;
const price = (s, c) => Math.max(0, T(c).cost - s.off);
const canBuy = (s, p) => s.row.some(c => c != null && price(s, c) <= s.coins[p]);
const rewardText = r => [r.vp ? `${r.vp}점` : "", r.coin ? `동전 ${r.coin}` : ""].filter(Boolean).join(" ");
const cardPoints = (s, p) => [...s.hands[p], ...s.decks[p], ...s.discs[p], ...s.played[p]].reduce((a, c) => a + T(c).vp, 0);
const total = (s, p) => s.score[p] + cardPoints(s, p) + Math.floor(s.coins[p] / COIN_PER_POINT);

function draw(s, p, k, rng) {
  for (; k > 0; k--) {
    if (!s.decks[p].length) { if (!s.discs[p].length) return; s.decks[p] = shuffle(s.discs[p], rng); s.discs[p] = []; }
    s.hands[p].push(s.decks[p].pop());
  }
}
function give(s, p, r, got) { s.score[p] += r.vp || 0; s.coins[p] += r.coin || 0; got.push([p, r.vp || 0, r.coin || 0]); }

function endRound(s, rng) {
  const D = DEST[s.dests[s.round - 1]], got = [];
  const ranked = [...Array(s.n).keys()].filter(p => s.pow[p] > 0).sort((a, b) => s.pow[b] - s.pow[a]);
  if (ranked.length) {
    const top = s.pow[ranked[0]], firsts = ranked.filter(p => s.pow[p] === top);
    if (firsts.length > 1) firsts.forEach(p => give(s, p, D.r2, got)); // 1등이 여럿이면 모두 2등 상
    else {
      give(s, firsts[0], D.r1, got);
      const rest = ranked.filter(p => s.pow[p] < top);
      if (rest.length) rest.filter(p => s.pow[p] === s.pow[rest[0]]).forEach(p => give(s, p, D.r2, got));
    }
  }
  logPush(s, { k: "round", d: s.dests[s.round - 1], got });
  s.last = { k: "round", d: s.dests[s.round - 1], pow: s.pow.slice(), got, q: ++s.seq };
  for (let p = 0; p < s.n; p++) { s.discs[p].push(...s.played[p], ...s.hands[p]); s.played[p] = []; s.hands[p] = []; s.pow[p] = 0; }
  s.slots = SLOT.map(() => null); s.off = 0;
  if (s.round >= ROUNDS) { s.phase = "end"; return; }
  s.round++; s.first = (s.first + 1) % s.n; s.cur = s.first; s.step = "play";
  for (let p = 0; p < s.n; p++) draw(s, p, HAND, rng);
}
// 손패가 남은 다음 사람에게. 모두 다 썼으면 판을 마친다
function nextSeat(s, rng) {
  s.off = 0;
  for (let i = 1; i <= s.n; i++) { const p = (s.cur + i) % s.n; if (s.hands[p].length) { s.cur = p; s.step = "play"; return; } }
  endRound(s, rng);
}

export default {
  id: "camp", name: "원정 채비", min: 2, max: 4, time: "25분", solo: 3,
  sub: "카드를 사 모아 덱을 키우고, 원정마다 힘을 겨뤄요",
  rules: [
    `여섯 판을 해요. 판마다 손패 ${HAND}장을 받고, 돌아가며 한 장씩 써요.`,
    "카드를 쓰는 길은 셋이에요. 보내기는 카드에 그려진 장소의 빈자리에 보내 그 자리 효과를 받아요. 싣기는 카드의 힘을 이번 원정에 더해요. 팔기는 카드의 돈만큼 동전을 받아요.",
    "카드를 쓴 뒤 장터에 펼쳐진 카드 한 장을 동전으로 살 수 있어요. 산 카드는 내 덱 맨 위에 놓여 다음 판에 손에 들어와요.",
    "모닥불에 보낸 카드는 덱에서 영영 빠지고 그 대신 점수를 받아요. 약한 카드를 태우면 좋은 카드가 더 자주 손에 와요.",
    "모두 손패를 다 쓰면 원정에 실은 힘을 겨뤄요. 가장 센 사람이 1등 상, 다음이 2등 상을 받아요. 1등이 여럿이면 모두 2등 상을 받아요. 힘이 0이면 상이 없어요.",
    `여섯 판 뒤 받은 점수, 내 카드에 적힌 점수, 남은 동전 ${COIN_PER_POINT}개마다 1점을 더해 가장 높은 사람이 이겨요.`
  ],
  css: true,
  setup(n, rng) {
    const s = { n, uid: 1, round: 1, first: 0, cur: 0, step: "play", off: 0, phase: "play", seq: 0, last: null, log: [],
      coins: Array(n).fill(0), pow: Array(n).fill(0), score: Array(n).fill(0),
      hands: [], decks: [], discs: [], played: [], slots: SLOT.map(() => null), row: [], mdeck: [], dests: [] };
    s.dests = [...shuffle([0, 1, 2], rng), ...shuffle([3, 4, 5], rng)]; // 상이 작은 곳 셋 다음에 큰 곳 셋
    for (let t = FIRST_MARKET; t < CARDS.length; t++) s.mdeck.push(mk(s, t), mk(s, t));
    shuffle(s.mdeck, rng);
    for (let i = 0; i < ROW; i++) s.row.push(s.mdeck.pop());
    for (let p = 0; p < n; p++) {
      s.decks.push(shuffle(START.map(t => mk(s, t)), rng)); s.hands.push([]); s.discs.push([]); s.played.push([]);
      draw(s, p, HAND, rng);
    }
    return s;
  },
  view(s, seat) {
    const { hands, decks, discs, mdeck, played, ...pub } = clone(s);
    return { ...pub, turn: this.turn(s), hand: seat >= 0 ? hands[seat] : [], handN: hands.map(h => h.length),
      deckN: decks.map(d => d.length), discN: discs.map(d => d.length), marketLeft: mdeck.length,
      final: s.phase === "end" ? [...Array(s.n).keys()].map(p => total(s, p)) : null };
  },
  turn(s) { return s.phase === "end" ? [] : [s.cur]; },
  apply(s, seat, a, ctx = {}) {
    if (s.phase === "end" || seat !== s.cur) throw new Error("내 차례가 아니에요");
    const rng = ctx.rng || Math.random;
    if (s.step === "buy") {
      if (a.t === "skip") return nextSeat(s, rng);
      const c = a.t === "buy" ? s.row[a.m] : null;
      if (c == null) throw new Error("살 카드를 골라요");
      const cost = price(s, c);
      if (s.coins[seat] < cost) throw new Error("동전이 모자라요");
      s.coins[seat] -= cost; s.decks[seat].push(c);
      s.row[a.m] = s.mdeck.length ? s.mdeck.pop() : null;
      s.last = { k: "buy", s: seat, c, q: ++s.seq }; logPush(s, { k: "buy", s: seat, c });
      return nextSeat(s, rng);
    }
    const H = s.hands[seat], i = H.indexOf(a.c);
    if (i < 0) throw new Error("손에 없는 카드예요");
    const card = T(a.c);
    let burn = false;
    if (a.t === "load") { s.pow[seat] += card.pow; logPush(s, { k: "load", s: seat, c: a.c }); }
    else if (a.t === "sell") { s.coins[seat] += card.coin; logPush(s, { k: "sell", s: seat, c: a.c }); }
    else if (a.t === "send") {
      const sl = SLOT[a.slot];
      if (!sl) throw new Error("없는 자리예요");
      if (s.slots[a.slot] != null) throw new Error("이미 찬 자리예요");
      if (!card.at.includes(sl.k)) throw new Error("그 장소로는 못 보내는 카드예요");
      s.slots[a.slot] = seat; burn = !!sl.burn;
      s.pow[seat] += sl.pow || 0; s.coins[seat] += sl.coin || 0; s.score[seat] += sl.vp || 0; s.off = sl.off || 0;
      logPush(s, { k: "send", s: seat, c: a.c, slot: a.slot });
    } else throw new Error("지금은 할 수 없는 행동이에요");
    H.splice(i, 1);
    if (!burn) s.played[seat].push(a.c);
    if (a.t === "send" && SLOT[a.slot].draw) draw(s, seat, SLOT[a.slot].draw, rng);
    s.last = { k: a.t, s: seat, c: a.c, slot: a.slot, q: ++s.seq };
    if (canBuy(s, seat)) s.step = "buy"; else nextSeat(s, rng);
  },
  over(s) {
    if (s.phase !== "end") return null;
    const o = [...Array(s.n).keys()].sort((a, b) => total(s, b) - total(s, a) || s.score[b] - s.score[a]);
    return { text: "여섯 원정을 다 마쳤어요", rank: o.map(p => [p, `${total(s, p)}점 (원정과 모닥불 ${s.score[p]}, 카드 ${cardPoints(s, p)}, 동전 ${Math.floor(s.coins[p] / COIN_PER_POINT)})`]) };
  },
  // 봇: 자리 효과가 그 카드를 그냥 쓰는 것보다 나으면 보내고, 아니면 힘과 돈 중 값진 쪽으로 쓴다
  bot(s, seat, rng) {
    const left = ROUNDS - s.round, D = DEST[s.dests[s.round - 1]];
    const VP = 1.6, cv = left ? .75 : VP / COIN_PER_POINT;
    const delay = 800 + rng() * 600;
    if (s.step === "buy") {
      let best = { t: "skip" }, bv = .3;
      s.row.forEach((c, m) => {
        if (c == null || price(s, c) > s.coins[seat]) return;
        const t = T(c), use = Math.min(left, 3) * .5;
        const v = t.vp * VP + (t.pow * .8 + t.coin * .7 + t.at.length * .4) * use - price(s, c) * (left ? .22 : cv) + rng() * .3;
        if (v > bv) { bv = v; best = { t: "buy", m }; }
      });
      return { delay, a: best };
    }
    const gap = s.pow[seat] - Math.max(0, ...s.pow.filter((_, p) => p !== seat));
    const prize = (D.r1.vp || 0) * VP + (D.r1.coin || 0) * cv;
    const pv = Math.min(1.5, Math.max(.4, prize / 6)) * (gap > 4 ? .3 : gap < -8 ? .4 : 1); // 힘 한 점의 값
    const plain = t => Math.max(t.pow * pv, t.coin * cv);
    const keep = t => t.vp * VP + (t.pow * .5 + t.coin * .45 + t.at.length * .2) * Math.min(left, 3) * .5; // 덱에 남겨 둘 값
    let best = null, bv = -1e9;
    for (const c of s.hands[seat]) {
      const t = T(c), base = plain(t);
      const tryIt = (a, v) => { v += rng() * .2; if (v > bv) { bv = v; best = a; } };
      tryIt(t.pow * pv >= t.coin * cv ? { t: "load", c } : { t: "sell", c }, base * .02); // 그냥 쓰기는 기준 0, 값진 카드부터
      SLOT.forEach((sl, slot) => {
        if (s.slots[slot] != null || !t.at.includes(sl.k)) return;
        const gain = (sl.draw || 0) * 1.1 + (sl.pow || 0) * pv + (sl.coin || 0) * cv + (sl.off ? .5 : 0) + (sl.vp || 0) * VP - (sl.burn ? keep(t) : 0);
        tryIt({ t: "send", c, slot }, gain - base);
      });
    }
    return { delay, a: best };
  },
  badge(v, i) { return `${v.final ? v.final[i] : v.score[i]}점`; },
  render(el, v, me, send, ui) {
    const n = ui.names, my = v.phase !== "end" && v.cur === me;
    if (!my || v.step !== "play" || !v.hand.includes(UI.sel)) UI.sel = null;
    const D = DEST[v.dests[v.round - 1]], sel = UI.sel != null ? T(UI.sel) : null;
    const card = (c, cost) => {
      const t = T(c);
      return `<span class="kc"><b class="kname">${t.name}</b><span class="kst">${t.pow ? `<i class="kp">힘 ${t.pow}</i>` : ""}${t.coin ? `<i class="km">돈 ${t.coin}</i>` : ""}</span>
        <span class="kat">${t.at.map(k => `<u style="--c:${PLACE[k].c}">${PLACE[k].mark}</u>`).join("")}</span>${t.vp ? `<em class="kv">${t.vp}점</em>` : ""}${cost != null ? `<s class="kcost">${cost}</s>` : ""}</span>`;
    };
    const slot = (sl, i) => {
      const who = v.slots[i], can = sel && who == null && sel.at.includes(sl.k);
      return `<button class="cslot${can ? " can" : ""}${who != null ? " taken" : ""}" data-slot="${i}" style="--c:${PLACE[sl.k].c}" ${can ? "" : "disabled"}>
        <b>${sl.text}</b>${who != null ? `<u class="cwho" style="--s:${SEAT[who]}" data-k="cw${v.round}-${i}" data-anim="drop"></u>` : ""}</button>`;
    };
    const say = v.phase === "end" ? "원정이 모두 끝났어요" : !my ? `${esc(n[v.cur])} 차례예요`
      : v.step === "buy" ? "장터에서 한 장 사거나 넘겨요" : sel ? "밝아진 자리를 누르거나 싣기, 팔기를 골라요" : "쓸 카드를 골라요";
    el.innerHTML = `<div class="campt">
      <p class="say">${say}<small>${v.round}판째, ${ROUNDS}판까지</small></p>
      ${rim(v, me, ui, p => `<small>힘 ${v.pow[p]}, 동전 ${v.coins[p]}</small>${backs(v.handN[p])}`)}
      <div class="cbox mid"><div class="cgrid">
        <div class="cleft">
          <div class="cdest">
            <div class="cdname"><small>이번 원정</small><b>${D.name}</b></div>
            <div class="cprize"><span>1등 <b>${rewardText(D.r1)}</b></span><span>2등 <b>${rewardText(D.r2)}</b></span></div>
            <div class="cpow">${v.pow.map((x, p) => `<span style="--s:${SEAT[p]}" title="${esc(n[p])}"><i></i><b data-k="cp${p}">${x}</b></span>`).join("")}</div>
          </div>
          <div class="cplaces">${[0, 1, 2, 3].map(k => `<div class="cplace" style="--c:${PLACE[k].c}"><h4>${PLACE[k].name}</h4>${SLOT.map((sl, i) => sl.k === k ? slot(sl, i) : "").join("")}</div>`).join("")}</div>
        </div>
        <div class="cmarket"><h4>장터<small>남은 카드 ${v.marketLeft}장</small></h4>
          <div class="kmarket">${v.row.map((c, m) => c == null ? `<span class="kb none"></span>`
            : `<button class="kb" data-m="${m}" data-k="kc${c}" data-anim="pop" ${my && v.step === "buy" && price(v, c) <= v.coins[me] ? "" : "disabled"}>${card(c, price(v, c))}</button>`).join("")}</div>
        </div>
      </div></div>
      ${me >= 0 ? `<div class="myseat" style="--s:${SEAT[me]}"><b>${esc(n[me])}</b><span class="cmoney" data-k="cm">동전 <em>${v.coins[me]}</em></span><span>힘 <em>${v.pow[me]}</em></span><span>덱 ${v.deckN[me]}, 버린 더미 ${v.discN[me]}</span></div>
        ${fan(v.hand.map(c => `<button class="kb${UI.sel === c ? " sel" : ""}" data-c="${c}" data-k="kc${c}" data-anim="slide" ${my && v.step === "play" ? "" : "disabled"}>${card(c)}</button>`))}` : ""}
      <div class="acts">${!my ? "" : v.step === "buy" ? `<button class="ghost" data-a="skip">안 사고 넘기기</button>`
        : `<button data-a="load" ${sel ? "" : "disabled"}>싣기${sel ? ` 힘 +${sel.pow}` : ""}</button><button data-a="sell" ${sel ? "" : "disabled"}>팔기${sel ? ` 동전 +${sel.coin}` : ""}</button>`}</div>
      <ol class="log">${v.log.map(x => x.k === "round"
        ? `<li><b>${DEST[x.d].name}</b> 힘겨루기: ${x.got.length ? x.got.map(([p, vp, coin]) => `${nameB(n, p)} ${rewardText({ vp, coin })}`).join(", ") : "아무도 힘을 싣지 않았어요"}</li>`
        : `<li>${nameB(n, x.s)} ${T(x.c).name} ${x.k === "load" ? `싣기, 힘 +${T(x.c).pow}` : x.k === "sell" ? `팔기, 동전 +${T(x.c).coin}` : x.k === "buy" ? "삼" : `${PLACE[SLOT[x.slot].k].name}에 보냄`}</li>`).join("")}</ol>
    </div>`;
    const re = () => this.render(el, v, me, send, ui);
    el.querySelectorAll(".fan .kb").forEach(b => b.onclick = () => { const c = +b.dataset.c; UI.sel = UI.sel === c ? null : c; re(); });
    el.querySelectorAll(".cslot.can").forEach(b => b.onclick = () => send({ t: "send", c: UI.sel, slot: +b.dataset.slot }));
    el.querySelectorAll(".kmarket .kb[data-m]").forEach(b => b.onclick = () => send({ t: "buy", m: +b.dataset.m }));
    el.querySelectorAll("[data-a]").forEach(b => b.onclick = () => send(b.dataset.a === "skip" ? { t: "skip" } : { t: b.dataset.a, c: UI.sel }));
  }
};
// 고르는 중인 손패 카드
const UI = { sel: null };
