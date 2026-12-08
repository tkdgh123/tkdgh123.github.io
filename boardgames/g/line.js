// 등불 잇기: 카드를 내고 같은 무늬 칸에 등불을 놓아 네 칸을 잇는 놀이 (2~4명)
// 판 7x7, 가운데는 등대(모두의 칸). 무늬 24가지(색 4 x 숫자 6)가 두 칸씩. 카드 56장(무늬 48, 바람 4, 불씨 4).
import { esc, shuffle, SEAT, logPush, nameB, rim, backs, fan, jo } from "../lib.js";

const N = 7, CELLS = N * N, HUB = 24;
const WIND = 100, SPARK = 101;
const HAND_SIZE = { 2: 6, 3: 5, 4: 4 };
const SPECIAL = { 2: [4, 4], 3: [4, 4], 4: [2, 6] };   // [바람, 불씨] 장수. 4명은 줄이 막혀 판이 차기 쉬워서 바람을 줄임
const MAX_TURNS = 240;                // 줄이 안 나는 판을 끊는 안전장치
export const COLOR_NAME = ["보라", "청록", "주황", "남색"];
export const SHAPE_NAME = ["동그라미", "세모", "네모", "마름모"];

const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
const runs = len => {
  const out = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [dr, dc] of dirs) {
    const er = r + (len - 1) * dr, ec = c + (len - 1) * dc;
    if (er < 0 || er >= N || ec < 0 || ec >= N) continue;
    out.push(Array.from({ length: len }, (_, i) => (r + i * dr) * N + c + i * dc));
  }
  return out;
};
const FOURS = runs(4), THREES = runs(3);
const FOURS_OF = Array.from({ length: CELLS }, (_, i) => FOURS.filter(w => w.includes(i)));
const place = i => `${Math.floor(i / N) + 1}줄 ${i % N + 1}칸`;
const patName = p => `${COLOR_NAME[p / 6 | 0]} ${p % 6 + 1}`;
const need = n => n === 2 ? 2 : 1;

// board = { pat, own, lock } 모양이면 상태(s)도 뷰(v)도 된다
const emptyCells = (b, p) => { const o = []; b.pat.forEach((x, i) => { if (x === p && b.own[i] < 0) o.push(i); }); return o; };
const isDead = (b, c) => c < 24 && !emptyCells(b, c).length;
const freeCells = b => b.own.map((o, i) => o < 0 && i !== HUB ? i : -1).filter(i => i >= 0);
const windCells = (b, seat) => b.own.map((o, i) => o >= 0 && o !== seat && !b.lock[i] ? i : -1).filter(i => i >= 0);
export function legalCells(b, c, seat) {
  if (c < 24) return emptyCells(b, c);
  if (c === SPARK) return freeCells(b);
  return windCells(b, seat);
}
const canPlayAny = (b, hand, seat) => hand.some(c => legalCells(b, c, seat).length);
const lineCount = (s, p) => s.lines.filter(l => l.o === p).length;
const mineOrHub = (s, i, p) => i === HUB || s.own[i] === p;
const tripleCount = (s, p) => THREES.filter(w => w.every(i => mineOrHub(s, i, p))).length;

function draw(s, seat, rng) {
  if (!s.deck.length) { s.deck = shuffle(s.disc, rng); s.disc = []; }
  if (s.deck.length) s.hands[seat].push(s.deck.pop());
  s.hands[seat].sort((a, b) => a - b);
}
function discard(s, seat, c) {
  s.hands[seat].splice(s.hands[seat].indexOf(c), 1);
  s.disc.push(c);
}
// 방금 놓은 칸이 만든 줄을 기록하고 그 칸들을 잠근다. 2명 판은 이미 있는 줄과 한 칸까지만 겹쳐도 새 줄
function registerLines(s, seat, cell) {
  let made = 0;
  for (const w of FOURS_OF[cell]) {
    if (!w.every(i => mineOrHub(s, i, seat))) continue;
    const dup = s.lines.some(l => l.o === seat && l.c.filter(i => w.includes(i)).length > 1);
    if (dup) continue;
    s.lines.push({ o: seat, c: w }); made++;
    w.forEach(i => { if (i !== HUB) s.lock[i] = 1; });
  }
  return made;
}
function endTurn(s) {
  s.cur = (s.cur + 1) % s.n; s.swapped = false; s.tn++;
  if (s.tn >= MAX_TURNS) s.phase = "end";
}

export default {
  id: "line", name: "등불 잇기", min: 2, max: 4, time: "15분", solo: 3,
  sub: "카드를 내고 같은 무늬 칸에 등불을 놓아요. 넷을 나란히 이으면 한 줄",
  rules: [
    "판은 7×7칸이에요. 가운데 등대는 모두의 칸이라 등불을 놓을 수 없어요. 나머지 48칸에는 색, 모양, 숫자가 있는 무늬가 하나씩 있고 같은 무늬는 두 칸씩이에요.",
    "내 차례에 카드 한 장을 내고 한 장을 뽑아요. 무늬 카드는 그 무늬 두 칸 중 빈칸에 내 등불을 놓아요. 불씨는 아무 빈칸에 놓고, 바람은 남의 등불 하나를 치워요.",
    "가로, 세로, 대각선으로 이어진 네 칸이 모두 내 등불이면 한 줄이에요. 등대는 누구의 줄에도 들어가요. 완성된 줄의 등불은 바람으로 치울 수 없어요.",
    "두 칸이 다 찬 무늬 카드는 죽은 카드예요. 차례마다 한 번 죽은 카드를 버리고 새로 뽑을 수 있어요. 낼 카드가 하나도 없으면 한 장 버리고 뽑은 뒤 차례를 넘겨요.",
    "2명은 줄 두 개(겹치는 칸은 한 칸까지), 3명과 4명은 줄 한 개를 먼저 이은 사람이 이겨요.",
    "판이 다 차거나 모두가 못 두면 줄 수, 셋이 나란한 곳 수 순으로 순위를 매겨요."
  ],
  css: true,
  setup(n, rng) {
    const pat = shuffle([...Array(24).keys(), ...Array(24).keys()], rng);
    pat.splice(HUB, 0, -1);
    const deck = shuffle([...Array(24).keys(), ...Array(24).keys(), ...Array(SPECIAL[n][0]).fill(WIND), ...Array(SPECIAL[n][1]).fill(SPARK)], rng);
    const hands = Array.from({ length: n }, () => deck.splice(0, HAND_SIZE[n]).sort((a, b) => a - b));
    return {
      n, pat, own: Array(CELLS).fill(-1), lock: Array(CELLS).fill(0), lines: [], hands, deck, disc: [],
      cur: Math.floor(rng() * n), swapped: false, tn: 0, passes: 0, phase: "play", winner: null, last: null, log: []
    };
  },
  view(s, seat) {
    return {
      n: s.n, tn: s.tn, turn: this.turn(s), cur: s.cur, phase: s.phase, pat: s.pat, own: s.own, lock: s.lock, lines: s.lines,
      need: need(s.n), counts: s.hands.map(h => h.length), hand: seat >= 0 ? s.hands[seat] : null,
      deck: s.deck.length, disc: s.disc.length, swapped: s.swapped, last: s.last, log: s.log, winner: s.winner
    };
  },
  turn(s) { return s.phase === "play" ? [s.cur] : []; },
  apply(s, seat, a, { rng = Math.random } = {}) {
    if (s.phase !== "play") throw new Error("판이 끝났어요");
    if (seat !== s.cur) throw new Error("내 차례가 아니에요");
    if (!s.hands[seat].includes(a.c)) throw new Error("그 카드가 없어요");
    if (a.t === "swap") {
      if (!isDead(s, a.c)) throw new Error("두 칸이 다 찬 죽은 카드만 바꿀 수 있어요");
      if (s.swapped) throw new Error("죽은 카드는 차례마다 한 번만 바꿔요");
      discard(s, seat, a.c); draw(s, seat, rng); s.swapped = true;
      logPush(s, { k: "swap", s: seat });
      return;
    }
    if (a.t === "pass") {
      if (canPlayAny(s, s.hands[seat], seat)) throw new Error("낼 수 있는 카드가 있어요");
      discard(s, seat, a.c); draw(s, seat, rng);
      logPush(s, { k: "pass", s: seat });
      s.passes++;
      if (s.passes >= s.n) s.phase = "end"; else endTurn(s);
      return;
    }
    if (a.t !== "put") throw new Error("할 수 없는 행동이에요");
    const cell = a.cell;
    if (!Number.isInteger(cell) || cell < 0 || cell >= CELLS || cell === HUB) throw new Error("그 칸에는 놓을 수 없어요");
    if (!legalCells(s, a.c, seat).includes(cell)) {
      throw new Error(a.c === WIND ? "치울 수 있는 남의 등불을 골라요" : a.c === SPARK ? "빈칸을 골라요" : "카드와 같은 무늬의 빈칸을 골라요");
    }
    discard(s, seat, a.c);
    s.passes = 0;
    if (a.c === WIND) {
      const was = s.own[cell];
      s.own[cell] = -1; s.last = { cell, p: seat, k: "wind" };
      logPush(s, { k: "wind", s: seat, o: was, cell });
    } else {
      s.own[cell] = seat; s.last = { cell, p: seat, k: "put" };
      logPush(s, { k: a.c === SPARK ? "spark" : "put", s: seat, cell, c: a.c });
      if (registerLines(s, seat, cell)) logPush(s, { k: "line", s: seat });
    }
    draw(s, seat, rng);
    if (lineCount(s, seat) >= need(s.n)) { s.phase = "end"; s.winner = seat; return; }
    if (!freeCells(s).length) { s.phase = "end"; return; }
    endTurn(s);
  },
  over(s) {
    if (s.phase !== "end") return null;
    const key = p => [p === s.winner ? 1 : 0, lineCount(s, p), tripleCount(s, p)];
    const o = [...Array(s.n).keys()].sort((a, b) => {
      const x = key(a), y = key(b);
      for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return y[i] - x[i];
      return a - b;
    });
    const text = s.winner != null ? "줄을 먼저 이은 사람" : "줄이 많은 사람";
    return { text, rank: o.map((p, i) => [p, `${i + 1}등, 줄 ${lineCount(s, p)}, 셋 ${tripleCount(s, p)}`]) };
  },
  bot(s, seat, rng) {
    const d = { delay: 700 + rng() * 900 };
    const hand = s.hands[seat];
    const dead = hand.find(c => isDead(s, c));
    if (dead != null && !s.swapped) return { ...d, a: { t: "swap", c: dead } };
    let best = null, bv = -1e9;
    for (const c of new Set(hand)) {
      for (const cell of legalCells(s, c, seat)) {
        const v = (c === WIND ? windValue(s, seat, cell) : putValue(s, seat, cell)) + rng() * .6;
        if (v > bv) { bv = v; best = { t: "put", c, cell }; }
      }
    }
    if (best) return { ...d, a: best };
    return { ...d, a: { t: "pass", c: dead ?? hand[0] } };
  },
  badge(v, i) { return `줄 ${v.lines.filter(l => l.o === i).length}/${v.need}`; },
  render(el, v, me, send, ui) {
    const names = ui.names, myTurn = me >= 0 && v.turn.includes(me) && v.phase === "play";
    if (UI.tn !== v.tn || (UI.sel != null && !(v.hand || []).includes(UI.sel))) UI = { tn: v.tn, sel: null };
    const sel = myTurn ? UI.sel : null;
    const can = new Set(sel != null ? legalCells(v, sel, me) : []);
    const stuck = myTurn && v.hand && !canPlayAny(v, v.hand, me);
    const myLines = me >= 0 ? v.lines.filter(l => l.o === me).length : 0;

    const say = v.phase === "end" ? "판이 끝났어요"
      : !myTurn ? `${esc(names[v.cur])}의 차례예요`
      : stuck ? "낼 카드가 없어요. 한 장 버리고 뽑아요"
      : sel == null ? "내 차례예요. 카드를 한 장 골라요"
      : sel === WIND ? "바람이에요. 치울 남의 등불을 눌러요"
      : sel === SPARK ? "불씨예요. 놓을 빈칸을 눌러요"
      : isDead(v, sel) ? "죽은 카드예요. 바꿔 뽑을 수 있어요"
      : "밝은 칸을 눌러 등불을 놓아요";
    const small = `먼저 줄 ${v.need}개를 이어요${me >= 0 ? `, 내 줄 ${myLines}` : ""}`;

    const lantern = i => {
      const p = v.own[i];
      return `<span class="ln-lan${v.lock[i] ? " lk" : ""}" style="--s:${SEAT[p]}" data-k="l${i}" data-anim="drop"><b>${esc([...names[p]][0])}</b></span>`;
    };
    const cell = i => {
      if (i === HUB) return `<div class="ln-cell hub"><span>등대</span></div>`;
      const p = v.pat[i], o = v.own[i], on = can.has(i), last = v.last?.cell === i;
      const cls = `ln-cell${on ? " can" : sel != null && o < 0 ? " off" : ""}${last ? " fresh" : ""}`;
      const face = o >= 0 ? lantern(i) : `<i class="ln-pt c${p / 6 | 0} s${p / 6 | 0}"><b>${p % 6 + 1}</b></i>`;
      return on ? `<button class="${cls}" data-cell="${i}" aria-label="${place(i)}">${face}</button>` : `<div class="${cls}">${face}</div>`;
    };
    const bars = v.lines.map(l => {
      const [a, b] = [l.c[0], l.c[3]], ax = a % N + .5, ay = (a / N | 0) + .5, bx = b % N + .5, by = (b / N | 0) + .5;
      const len = Math.hypot(bx - ax, by - ay) / N * 100, ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
      return `<i class="lbar" style="--s:${SEAT[l.o]};left:${ax / N * 100}%;top:${ay / N * 100}%;width:${len}%;transform:rotate(${ang}deg)"></i>`;
    }).join("");

    const face = c => c === WIND ? `<i class="ln-sp">바람</i><small>치우기</small>`
      : c === SPARK ? `<i class="ln-sp">불씨</i><small>아무 빈칸</small>`
      : `<i class="ln-pt c${c / 6 | 0} s${c / 6 | 0}"><b>${c % 6 + 1}</b></i>${isDead(v, c) ? "<small>죽은 카드</small>" : ""}`;
    const seen = {};
    const hand = v.hand ? fan(v.hand.map(c => {
      const dead = isDead(v, c), k = seen[c] = (seen[c] || 0) + 1;
      return `<button class="ln-card${c === sel ? " sel" : ""}${dead ? " dead" : ""}${c >= 100 ? " ln-sp" + (c - 100) : ""}" data-c="${c}" data-k="h${c}-${k}" ${myTurn ? "" : "disabled"}>${face(c)}</button>`;
    })) : "";

    const acts = [];
    if (myTurn && sel != null && isDead(v, sel) && !v.swapped) acts.push(`<button class="swap">버리고 새로 뽑기</button>`);
    if (stuck) acts.push(`<button class="pass">${sel != null ? "이 카드 버리고 넘기기" : "카드를 골라 버리고 넘기기"}</button>`);

    const logText = x => {
      const w = nameB(names, x.s);
      return x.k === "put" ? `${w}${jo(w, "이/가")} ${patName(x.c)}, ${place(x.cell)}에 등불`
        : x.k === "spark" ? `${w}${jo(w, "이/가")} 불씨로 ${place(x.cell)}에 등불`
        : x.k === "wind" ? `${w}${jo(w, "이/가")} 바람으로 ${nameB(names, x.o)}의 ${place(x.cell)} 등불을 치움`
        : x.k === "line" ? `${w}${jo(w, "이/가")} 줄을 이었어요`
        : x.k === "swap" ? `${w}${jo(w, "이/가")} 죽은 카드를 바꿔 뽑음`
        : `${w}${jo(w, "이/가")} 카드를 버리고 넘김`;
    };

    el.innerHTML = `<div class="lnt">
      <p class="say">${say}<small>${small}</small></p>
      ${rim(v, me, ui, p => `${backs(v.counts[p])}<small>줄 ${v.lines.filter(l => l.o === p).length}/${v.need}</small>`)}
      <div class="lmid mid"><div class="lnb">${Array.from({ length: CELLS }, (_, i) => cell(i)).join("")}<div class="lbars">${bars}</div></div></div>
      <div class="lacts"><span class="ldeck">더미 ${v.deck}장</span>${acts.join("")}</div>
      ${hand}
      <ol class="log">${v.log.map(x => `<li>${logText(x)}</li>`).join("")}</ol>
    </div>`;

    const redo = () => this.render(el, v, me, send, ui);
    el.querySelectorAll(".ln-card:not([disabled])").forEach(b => b.onclick = () => { const c = +b.dataset.c; UI.sel = UI.sel === c ? null : c; redo(); });
    el.querySelectorAll(".ln-cell.can").forEach(b => b.onclick = () => send({ t: "put", c: sel, cell: +b.dataset.cell }));
    el.querySelector(".swap")?.addEventListener("click", () => send({ t: "swap", c: sel }));
    el.querySelector(".pass")?.addEventListener("click", () => {
      if (sel == null) return ui.toast("버릴 카드를 먼저 골라요");
      send({ t: "pass", c: sel });
    });
  }
};

let UI = { tn: -1, sel: null };       // 고르는 중인 카드(판이 넘어가면 지움)

// ───────── 봇 계산 ─────────
// 내 줄이 될 수 있는 창(네 칸)이면 모은 수에 따라 점수, 남의 창이면 막는 점수
const OWN_VAL = [0, 1, 3, 12, 60];
const BLOCK_VAL = [0, .3, 1.5, 25];
function windowInfo(s, w, p) {
  let mine = 0, foe = Array(s.n).fill(0), blocked = false;
  for (const i of w) {
    if (i === HUB) { mine++; foe = foe.map(x => x + 1); continue; }
    const o = s.own[i];
    if (o === p) mine++;
    else if (o >= 0) { foe[o]++; blocked = true; }
  }
  return { mine, foe, blocked };
}
function putValue(s, seat, cell) {
  let v = 0;
  const myLines = lineCount(s, seat);
  for (const w of FOURS_OF[cell]) {
    const { mine, foe, blocked } = windowInfo(s, w, seat);
    if (!blocked) {
      if (mine === 3) v += myLines + 1 >= need(s.n) ? 1e5 : 60;
      else v += OWN_VAL[mine + 1] - OWN_VAL[mine];
    }
    for (let o = 0; o < s.n; o++) {
      if (o === seat) continue;
      // 그 창에 나나 다른 사람 등불이 없을 때만 o의 창
      const others = w.some(i => i !== HUB && s.own[i] >= 0 && s.own[i] !== o);
      if (others || foe[o] < 1) continue;
      v += foe[o] === 3 ? (lineCount(s, o) + 1 >= need(s.n) ? 5000 : 300) * .9 : BLOCK_VAL[foe[o]] * .9;
    }
  }
  return v;
}
function windValue(s, seat, cell) {
  const o = s.own[cell];
  let v = -.5;
  for (const w of FOURS_OF[cell]) {
    if (w.some(i => i !== HUB && s.own[i] >= 0 && s.own[i] !== o)) continue;
    const k = w.filter(i => i === HUB || s.own[i] === o).length;
    v += k === 4 ? 0 : k === 3 ? (lineCount(s, o) + 1 >= need(s.n) ? 5000 : 300) * .8 : BLOCK_VAL[k] * .8;
  }
  return v;
}
