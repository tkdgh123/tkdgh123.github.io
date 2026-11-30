// 고스톱 — 화투 48장으로 같은 달끼리 짝을 맞춰 먹고, 점수가 나면 "고"로 더 갈지 "스톱"으로 끝낼지 정하는 전통 놀이 (2~3명, 돈 없이 점수만)
// 점수 나는 기준: 둘이면 7점, 셋이면 3점. 광, 열끗, 띠, 피와 고도리, 홍단, 청단, 초단. 쪽, 뻑, 따닥, 싹쓸이는 피를 하나씩 빼앗음.
// 11-27: 흔들기(같은 달 셋을 쥐고 바닥에 없을 때 보여 주고 내기)와 폭탄(같은 달 셋 + 바닥 하나를 한꺼번에 먹고 피 하나씩)은 한 번마다 점수 두 배.
import { esc, shuffle, SEAT, logPush, nameB, rim, backs, fan } from "../lib.js";

const MON = ["", "송학", "매조", "벚꽃", "흑싸리", "난초", "모란", "홍싸리", "공산", "국화", "단풍", "오동", "비"];
const MCOL = ["", "#3c7a3a", "#c94f7c", "#e88aa8", "#4a4a4a", "#6a5acd", "#d9472b", "#b33a5a", "#5a6f8a", "#e0a526", "#c8401f", "#6b4a2a", "#2f6fb0"];
const DEF = { 1: ["g", "dh", "p", "p"], 2: ["yb", "dh", "p", "p"], 3: ["g", "dh", "p", "p"], 4: ["yb", "dc", "p", "p"], 5: ["y", "dc", "p", "p"], 6: ["y", "dq", "p", "p"],
  7: ["y", "dc", "p", "p"], 8: ["g", "yb", "p", "p"], 9: ["y", "dq", "p", "p"], 10: ["y", "dq", "p", "p"], 11: ["g", "pp", "p", "p"], 12: ["gb", "y", "db", "pp"] };
export const CARDS = (() => { const c = []; for (let m = 1; m <= 12; m++) DEF[m].forEach(k => c.push({ id: c.length, m, k })); return c; })();
const kind = c => c.k[0] === "p" ? "p" : c.k[0];
const piv = c => c.k === "pp" ? 2 : c.k === "p" ? 1 : 0;
const RANK = c => ({ g: 50, y: 30, d: 20, p: 5 })[kind(c)] + (c.k === "yb" ? 8 : 0) + (c.k === "pp" ? 8 : 0);
const LABEL = c => ({ g: "광", gb: "비광", y: "열끗", yb: "열끗(새)", dh: "홍단", dq: "청단", dc: "초단", db: "띠", p: "피", pp: "쌍피" })[c.k];

export function score(cap) {
  const g = cap.filter(c => kind(c) === "g"), y = cap.filter(c => kind(c) === "y"), d = cap.filter(c => kind(c) === "d"), pi = cap.reduce((a, c) => a + piv(c), 0);
  let s = 0; const why = [];
  if (g.length === 5) { s += 15; why.push("오광 15"); } else if (g.length === 4) { s += 4; why.push("사광 4"); } else if (g.length === 3) { const v = g.some(c => c.k === "gb") ? 2 : 3; s += v; why.push(`삼광 ${v}`); }
  if (y.length >= 5) { s += y.length - 4; why.push(`열끗 ${y.length - 4}`); }
  if (y.filter(c => c.k === "yb").length === 3) { s += 5; why.push("고도리 5"); }
  if (d.length >= 5) { s += d.length - 4; why.push(`띠 ${d.length - 4}`); }
  for (const [k, nm] of [["dh", "홍단"], ["dq", "청단"], ["dc", "초단"]]) if (d.filter(c => c.k === k).length === 3) { s += 3; why.push(`${nm} 3`); }
  if (pi >= 10) { s += pi - 9; why.push(`피 ${pi - 9}`); }
  return { s, why, g: g.length, pi };
}
function steal(s, p) {
  for (let o = 0; o < s.n; o++) {
    if (o === p) continue;
    const cap = s.cap[o];
    let i = cap.findIndex(c => c.k === "p"); if (i < 0) i = cap.findIndex(c => c.k === "pp");
    if (i >= 0) s.cap[p].push(cap.splice(i, 1)[0]);
  }
}
const best = list => [...list].sort((a, b) => RANK(b) - RANK(a))[0];

export default {
  id: "gostop", name: "고스톱", color: "#c8401f", min: 2, max: 3, time: "20분", solo: 2,
  sub: "화투로 같은 달끼리 짝을 맞춰요. 점수가 나면 고, 아니면 스톱. 돈 없이 점수만",
  setup(n, rng) {
    const deck = shuffle(CARDS.map(c => ({ ...c })), rng), hs = n === 2 ? 10 : 7, fl = n === 2 ? 8 : 6;
    const hands = Array.from({ length: n }, () => deck.splice(0, hs).sort((a, b) => a.m - b.m));
    return { n, deck, hands, floor: deck.splice(0, fl), cap: Array.from({ length: n }, () => []), go: Array(n).fill(0), shake: Array(n).fill(0), last: Array(n).fill(0), cur: 0, phase: "play", log: [], win: null, flip: null, nagari: false };
  },
  view(s, seat) {
    return { n: s.n, floor: s.floor, cap: s.cap, go: s.go, shake: s.shake, cur: s.cur, phase: s.phase, log: s.log, win: s.win, flip: s.flip, nagari: s.nagari, final: s.final ?? null,
      deckN: s.deck.length, counts: s.hands.map(h => h.length), hand: seat >= 0 ? s.hands[seat] : null, scores: s.cap.map(c => score(c)), need: s.n === 2 ? 7 : 3, turn: this.turn(s) };
  },
  turn(s) { return s.win != null || s.nagari ? [] : [s.cur]; },
  apply(s, seat, a) {
    if (s.win != null || s.nagari || seat !== s.cur) throw new Error("내 차례가 아니에요");
    if (s.phase === "gostop") {
      if (a.t === "go") { s.go[seat]++; s.last[seat] = score(s.cap[seat]).s; logPush(s, { k: "go", s: seat, n: s.go[seat] }); return this.next(s); }
      if (a.t === "stop") return this.stop(s, seat);
      throw new Error("고 또는 스톱");
    }
    if (a.t !== "play" && a.t !== "bomb") throw new Error("낼 패를 골라요");
    const H = s.hands[seat], got = [];
    const same = m => s.floor.filter(f => f.m === m);
    let c, fa = [], stage = -1, pairA = null;
    if (a.t === "bomb") { // 폭탄: 같은 달 셋 + 바닥 하나
      const tri = H.filter(x => x.m === a.m), fl = same(a.m);
      if (tri.length !== 3 || fl.length !== 1) throw new Error("같은 달 셋을 쥐고 바닥에 하나 있을 때만 폭탄이 돼요");
      s.hands[seat] = H.filter(x => x.m !== a.m); s.floor = s.floor.filter(f => f.m !== a.m);
      got.push(...tri, fl[0]); c = tri[0]; s.shake[seat]++; steal(s, seat); logPush(s, { k: "bomb", s: seat, m: a.m });
    } else {
    const i = H.findIndex(x => x.id === a.id);
    if (i < 0) throw new Error("그 패가 없어요");
    if (a.shake) { // 흔들기: 같은 달 셋을 쥐고 바닥에 그 달이 없을 때
      if (H.filter(x => x.m === H[i].m).length !== 3 || same(H[i].m).length) throw new Error("같은 달 셋을 쥐고 바닥에 없을 때만 흔들 수 있어요");
      s.shake[seat]++; logPush(s, { k: "shake", s: seat, m: H[i].m });
    }
    c = H.splice(i, 1)[0];
    // 1) 낸 패
    fa = same(c.m); stage = fa.length;
    if (fa.length === 0) s.floor.push(c);
    else if (fa.length === 3) { got.push(c, ...fa); s.floor = s.floor.filter(f => f.m !== c.m); logPush(s, { k: "sweep3", s: seat }); steal(s, seat); }
    else { pairA = fa.length === 1 ? fa[0] : best(fa); }
    }
    // 2) 뒤집은 패
    const d = s.deck.pop(); s.flip = d;
    if (d) {
      if (stage === 1 && d.m === c.m) { s.floor.push(c, d); logPush(s, { k: "ppuk", s: seat }); pairA = null; }       // 뻑: 셋 다 바닥에
      else if (stage === 0 && d.m === c.m) { s.floor = s.floor.filter(f => f !== c); got.push(c, d); logPush(s, { k: "jjok", s: seat }); steal(s, seat); } // 쪽
      else if (stage === 2 && d.m === c.m) { got.push(c, d, ...fa); s.floor = s.floor.filter(f => f.m !== c.m); pairA = null; logPush(s, { k: "ttadak", s: seat }); steal(s, seat); } // 따닥
      else {
        const fd = same(d.m).filter(f => f !== pairA);
        if (fd.length === 0) s.floor.push(d);
        else if (fd.length === 3) { got.push(d, ...fd); s.floor = s.floor.filter(f => f.m !== d.m); steal(s, seat); }
        else { const pb = fd.length === 1 ? fd[0] : best(fd); got.push(d, pb); s.floor = s.floor.filter(f => f !== pb); }
      }
    }
    if (pairA) { got.push(c, pairA); s.floor = s.floor.filter(f => f !== pairA); }
    s.cap[seat].push(...got);
    logPush(s, { k: "play", s: seat, c, d, n: got.length });
    if (!s.floor.length && got.length && (s.deck.length || s.hands.some(h => h.length))) { logPush(s, { k: "clean", s: seat }); steal(s, seat); }
    const sc = score(s.cap[seat]).s;
    if (sc >= (s.n === 2 ? 7 : 3) && sc > s.last[seat]) {
      if (!s.hands[seat].length) return this.stop(s, seat); // 마지막 패면 바로 스톱
      s.phase = "gostop"; return;
    }
    this.next(s);
  },
  next(s) {
    s.phase = "play";
    if (s.hands.every(h => !h.length)) { s.nagari = true; logPush(s, { k: "nagari" }); return; }
    do s.cur = (s.cur + 1) % s.n; while (!s.hands[s.cur].length);
  },
  stop(s, p) {
    const me = score(s.cap[p]);
    let mult = 1; const why = [];
    if (s.go[p] >= 3) { mult *= 2 ** (s.go[p] - 2); why.push(`${s.go[p]}고`); }
    if (s.shake[p]) { mult *= 2 ** s.shake[p]; why.push(`흔들기 ${s.shake[p]}번`); }
    const others = [...Array(s.n).keys()].filter(o => o !== p);
    if (me.pi >= 10 && others.some(o => score(s.cap[o]).pi < 5)) { mult *= 2; why.push("피박"); }
    if (me.g >= 3 && others.some(o => score(s.cap[o]).g === 0)) { mult *= 2; why.push("광박"); }
    s.final = { p, base: me.s + s.go[p], mult, total: (me.s + s.go[p]) * mult, why: [...me.why, ...why] };
    s.win = p; logPush(s, { k: "stop", s: p, t: s.final.total });
  },
  over(s) {
    if (s.nagari) return { text: "나가리 (아무도 못 남)", rank: [...Array(s.n).keys()].map(p => [p, `${score(s.cap[p]).s}점`]) };
    if (s.win == null) return null;
    const o = [...Array(s.n).keys()].sort((a, b) => (b === s.win) - (a === s.win) || score(s.cap[b]).s - score(s.cap[a]).s);
    return { text: `${s.final.total}점 스톱 (${s.final.why.join(", ")})`, rank: o.map(p => [p, p === s.win ? `${s.final.total}점으로 남` : `${score(s.cap[p]).s}점`]) };
  },
  bot(s, seat, rng) {
    const d = { delay: 900 + rng() * 600 };
    if (s.phase === "gostop") {
      const opp = Math.max(...s.cap.map((c, o) => o === seat ? 0 : score(c).s));
      return { ...d, a: { t: opp <= 2 && s.hands[seat].length >= 3 && s.go[seat] < 2 && rng() < .6 ? "go" : "stop" } };
    }
    const H = s.hands[seat], cnt = m => H.filter(x => x.m === m).length;
    const bm = H.find(x => cnt(x.m) === 3 && s.floor.filter(f => f.m === x.m).length === 1);
    if (bm) return { ...d, a: { t: "bomb", m: bm.m } };
    let bc = H[0], bv = -1e9;
    for (const c of H) {
      const m = s.floor.filter(f => f.m === c.m);
      let v = m.length === 0 ? -RANK(c) * .3 : m.length === 2 ? RANK(c) + RANK(best(m)) : RANK(c) + m.reduce((a, f) => a + RANK(f), 0);
      if (m.length === 3) v += 40;
      v += rng();
      if (v > bv) { bv = v; bc = c; }
    }
    return { ...d, a: { t: "play", id: bc.id, shake: cnt(bc.m) === 3 && !s.floor.some(f => f.m === bc.m) } };
  },
  badge(v, i) { return `${v.scores[i].s}점${v.go[i] ? `, ${v.go[i]}고` : ""}${v.shake?.[i] ? `, 흔듦 ${v.shake[i]}` : ""}`; },
  css: true,
  render(el, v, me, send, ui) {
    const n = ui.names, my = v.cur === me && v.win == null && !v.nagari;
    const SHORT = c => ({ g: "광", gb: "비광", y: "열끗", yb: "새", dh: "홍단", dq: "청단", dc: "초단", db: "띠", p: "피", pp: "쌍피" })[c.k];
    // 화투 한 장: 달 그림(art/hw-N.webp) + 왼쪽 위 달 숫자 + 왼쪽 아래 종류. 그림이 없으면 달 색
    const card = (c, tag = "span", attrs = "", cls = "", k = true, i = 0) => `<${tag} class="hwc s-${c.k} ${cls}" ${k ? `data-k="h${c.id}"` : ""} style="--h:${MCOL[c.m]};--img:url(../art/hw-${c.m}.webp);--i:${i}" title="${c.m}월 ${LABEL(c)}" ${attrs}><i class="hwm">${c.m}</i><em class="hwk">${SHORT(c)}</em></${tag}>`;
    const mini = (c, i) => `<i class="hwc mini s-${c.k}" data-k="h${c.id}" style="--h:${MCOL[c.m]};--img:url(../art/hw-${c.m}.webp);--i:${i}" title="${c.m}월 ${LABEL(c)}"></i>`;
    // 먹은 패 무더기: 광, 열끗, 띠, 피
    const piles = (cap, cls) => `<div class="gpiles ${cls}">${[["g", "광"], ["y", "열끗"], ["d", "띠"], ["p", "피"]].map(([k, nm]) => { const l = cap.filter(c => kind(c) === k); return `<span class="gpile${l.length ? "" : " none"}" style="--n:${l.length}"><span class="gpc">${l.map(mini).join("")}</span><small>${nm} ${k === "p" ? l.reduce((a, c) => a + piv(c), 0) : l.length}</small></span>`; }).join("")}</div>`;
    const others = [...Array(v.n).keys()].filter(p => p !== me);
    const hl = v.hand ? new Set(v.hand.filter(c => v.floor.some(f => f.m === c.m)).map(c => c.id)) : new Set();
    const byM = {}; v.floor.forEach(c => (byM[c.m] ||= []).push(c));
    const months = Object.keys(byM).map(Number).sort((a, b) => a - b);
    const hm = new Set(v.hand?.map(c => c.m));
    const acts = my && v.phase === "play" && v.hand ? (() => { const ms = [...new Set(v.hand.map(c => c.m))].filter(m => v.hand.filter(c => c.m === m).length === 3); return ms.map(m => { const f = v.floor.filter(c => c.m === m).length; return f === 1 ? `<button class="bomb" data-m="${m}">${m}월 폭탄, 넷 먹고 두 배</button>` : f === 0 ? `<button class="ghost shk" data-id="${v.hand.find(c => c.m === m).id}">${m}월 흔들고 내기, 두 배</button>` : ""; }).join(""); })() : "";
    el.innerHTML = `<div class="gostopt">
      <p class="say">${v.nagari ? "나가리예요" : v.win != null ? "판이 끝났어요" : my ? (v.phase === "gostop" ? `${v.scores[me].s}점! 고 할까요, 스톱 할까요?` : "패를 골라요. 올라온 패는 짝이 있어요") : `${esc(n[v.cur])} 차례`}<small>${v.need}점부터 스톱</small></p>
      ${rim(v, me, ui, p => `${backs(v.counts[p])}<small class="gsc">${v.scores[p].s}점${v.go[p] ? `, ${v.go[p]}고` : ""}${v.shake?.[p] ? `, 흔듦 ${v.shake[p]}` : ""}</small>${piles(v.cap[p], others.length === 1 ? "op1" : "op")}`)}
      <div class="gmid mid" style="--fw:${(() => { const k = months.length + 1 + (v.flip ? 1 : 0); return k <= 6 ? 66 : k <= 8 ? 58 : k <= 10 ? 52 : 46; })()}px">
        <div class="gdeck"><span class="gstack"><s></s><s></s><s></s><b>${v.deckN}</b></span>${v.flip ? `<span class="gflip">${card(v.flip, "span", "", "", false)}<small>뒤집은 패</small></span>` : ""}</div>
        ${months.map(m => `<div class="gm${hm.has(m) && my ? " hit" : ""}" style="--n:${byM[m].length}">${byM[m].map((c, i) => card(c, "span", "", "", true, i)).join("")}</div>`).join("")}
        ${v.floor.length ? "" : `<p class="gnone">바닥이 비었어요</p>`}
      </div>
      ${my && v.phase === "gostop" ? `<div class="acts"><button class="go">고 (${v.go[me] + 1}고)</button><button class="ghost gstop">스톱</button></div>` : ""}
      ${acts ? `<div class="acts">${acts}</div>` : ""}
      ${me >= 0 ? `<div class="myseat" style="--s:${SEAT[me]}"><b>${esc(n[me])}</b>${v.scores[me].s}점${v.go[me] ? `, ${v.go[me]}고` : ""}${v.scores[me].why.length ? `<span class="gwhy">${v.scores[me].why.join(", ")}</span>` : ""}</div>${piles(v.cap[me], "me")}` : ""}
      ${v.hand ? fan(v.hand.map(c => card(c, "button", `data-id="${c.id}" ${my && v.phase === "play" ? "" : "disabled"}`, hl.has(c.id) ? "up" : ""))) : ""}
      <ol class="log">${v.log.map(x => `<li>${line(x, n)}</li>`).join("")}</ol>
    </div>`;
    el.querySelectorAll(".fan .hwc:not([disabled])").forEach(b => b.onclick = () => send({ t: "play", id: +b.dataset.id }));
    el.querySelectorAll(".bomb").forEach(b => b.onclick = () => send({ t: "bomb", m: +b.dataset.m }));
    el.querySelectorAll(".shk").forEach(b => b.onclick = () => send({ t: "play", id: +b.dataset.id, shake: true }));
    el.querySelector(".go")?.addEventListener("click", () => send({ t: "go" }));
    el.querySelector(".gstop")?.addEventListener("click", () => send({ t: "stop" }));
  }
};
function line(x, n) {
  const b = i => nameB(n, i);
  switch (x.k) {
    case "play": return `${b(x.s)} ${x.c.m}월 ${LABEL(x.c)} 냄${x.d ? `, ${x.d.m}월 뒤집음` : ""}${x.n ? `, ${x.n}장 먹음` : ""}`;
    case "ppuk": return `${b(x.s)} 뻑!`;
    case "jjok": return `${b(x.s)} 쪽! 피 하나씩 받음`;
    case "ttadak": return `${b(x.s)} 따닥! 피 하나씩 받음`;
    case "sweep3": return `${b(x.s)} 뻑 먹기! 피 하나씩 받음`;
    case "clean": return `${b(x.s)} 싹쓸이! 피 하나씩 받음`;
    case "go": return `${b(x.s)} ${x.n}고!`;
    case "bomb": return `${b(x.s)} ${x.m}월 폭탄! 넷 먹고 피 하나씩, 두 배`;
    case "shake": return `${b(x.s)} ${x.m}월 흔들기! 두 배`;
    case "stop": return `${b(x.s)} 스톱, ${x.t}점`;
    case "nagari": return "나가리";
  }
  return "";
}
