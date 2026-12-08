// 숲 세 무리 — 무리마다 점수 내는 법이 다른 땅따먹기 (2~3명) — 만든 사람: Claude (사용자 김창식 요청, 2026-12-08)
// 숲터 아홉 곳에서 차례마다 동작을 세 번 한다: 모으기, 가기, 싸우기, 무리만의 동작.
// 수달은 방앗간을 지을 때, 까치는 여러 숲터에 깃들어 있을 때, 오소리는 굴을 늘리고 싸움에서 말을 잡을 때 점수를 낸다.
import { esc, SEAT, logPush, nameB, rim, dieHTML, spinDice, clone } from "../lib.js";

// 숲터 자리(판을 100×100으로 본 좌표)와 길
const POS = [[17, 17], [51, 15], [84, 20], [15, 50], [50, 49], [85, 53], [19, 83], [53, 85], [84, 84]];
const EDGE = [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [3, 6], [4, 7], [5, 8], [6, 7], [7, 8], [0, 4], [4, 8]];
const NEAR = POS.map((_, i) => EDGE.filter(e => e.includes(i)).map(e => e[0] === i ? e[1] : e[0]));

const OTTER = 0, MAGPIE = 1, BADGER = 2;
const FAC = [
  { name: "수달", mark: "수", build: "방앗간", home: 6, start: 4, own: "짓기", how: "방앗간을 지을 때 점수" },
  { name: "까치", mark: "까", build: null, home: 2, start: 5, own: "날아가기", how: "여러 숲터에 깃들면 점수" },
  { name: "오소리", mark: "오", build: "굴", home: 4, start: 4, own: "굴 파기", how: "굴을 늘리고 말을 잡으면 점수" }
];
const GOAL = 15;      // 이 점수에 닿은 사람이 나오면 그 바퀴까지 하고 끝
const ROUNDS = 12;    // 아무도 못 닿아도 이만큼 돌면 끝
const ACTS = 3;       // 차례마다 동작 수
const MAXW = 10;      // 한 무리가 판에 둘 수 있는 말
const MAXDEN = 4;
const MILL = [0, 0, 2, 2, 3, 3, 4, 4, 5, 5]; // 방앗간이 k채째일 때 받는 점수
const PERCH = [[8, 3], [6, 2], [4, 1]];      // 까치가 차례 끝에 깃든 숲터 수로 받는 점수
const DENPT = [[4, 3], [3, 2], [2, 1]];            // 오소리가 차례 끝에 굴 수로 받는 점수
const HIT = [0, 1, 1, 1, 2, 2];              // 주사위 눈 1~6이 내는 타격

const pieces = (nd, p) => nd.w[p] + nd.b[p];
function ruler(s, i) { // 말과 건물이 가장 많은 무리가 그 숲터를 차지한다(같으면 아무도 아님)
  const nd = s.nodes[i]; let best = -1, bv = 0, tie = false;
  for (let p = 0; p < s.n; p++) { const c = pieces(nd, p); if (c > bv) { bv = c; best = p; tie = false; } else if (c === bv && c > 0) tie = true; }
  return tie ? -1 : best;
}
const onBoard = (s, p) => s.nodes.reduce((a, nd) => a + nd.w[p], 0);
const builds = (s, p) => s.nodes.reduce((a, nd) => a + nd.b[p], 0);
const perches = (s, p) => s.nodes.filter(nd => nd.w[p] > 0).length;
const linked = (s, p, a, b) => NEAR[a].includes(b) || (s.fac[p] === BADGER && s.nodes[a].b[p] && s.nodes[b].b[p]);
const foesAt = (s, p, i) => [...Array(s.n).keys()].filter(q => q !== p && pieces(s.nodes[i], q) > 0);

// 지금 그 자리가 할 수 있는 동작을 모두 꼽는다(화면의 밝은 칸과 봇이 같이 쓴다)
function legal(s, p) {
  const f = s.fac[p], out = [{ t: "end" }], N = s.nodes, room = MAXW - onBoard(s, p);
  if (room > 0) {
    if (f === MAGPIE) { const at = N.map((nd, i) => nd.w[p] ? i : -1).filter(i => i >= 0); (at.length ? at : [FAC[f].home]).forEach(i => out.push({ t: "rec", i })); }
    else out.push({ t: "rec" });
  }
  N.forEach((nd, i) => {
    if (!nd.w[p]) return;
    for (let j = 0; j < 9; j++) if (j !== i) {
      if (linked(s, p, i, j)) for (let k = 1; k <= nd.w[p]; k++) out.push({ t: "mv", from: i, to: j, k });
      else if (f === MAGPIE) for (let k = 1; k <= Math.min(3, nd.w[p]); k++) out.push({ t: "fly", from: i, to: j, k });
    }
    foesAt(s, p, i).forEach(d => out.push({ t: "hit", i, d }));
    if (f === OTTER && !nd.b[p] && nd.w[p] >= 3 && ruler(s, i) === p) out.push({ t: "bld", i });
    if (f === BADGER && !nd.b[p] && nd.w[p] >= 2 && builds(s, p) < MAXDEN) out.push({ t: "bld", i });
  });
  return out;
}

function endTurn(s) {
  const p = s.cur, f = s.fac[p];
  let got = 0;
  if (f === MAGPIE) got = (PERCH.find(([k]) => perches(s, p) >= k) || [0, 0])[1];
  if (f === BADGER) got = (DENPT.find(([k]) => builds(s, p) >= k) || [0, 0])[1];
  if (got) { s.score[p] += got; logPush(s, { k: "end", s: p, n: got, c: f === MAGPIE ? perches(s, p) : builds(s, p) }); }
  if (s.score[p] >= GOAL) s.final = true;
  s.cur = (p + 1) % s.n; s.acts = ACTS;
  if (s.cur === 0) { if (s.final || s.round >= ROUNDS) s.phase = "end"; else s.round++; }
}

export default {
  id: "woods", name: "숲 세 무리", min: 2, max: 3, time: "20분", solo: 3,
  sub: "무리마다 점수 내는 법이 달라요. 숲터를 차지하며 다퉈요",
  rules: [
    "숲터 아홉 곳이 길로 이어져 있어요. 내 차례에 동작을 세 번 해요. 같은 동작을 또 해도 돼요.",
    "모으기는 내 건물이 있는 숲터마다 말을 하나씩 늘려요(까치는 깃든 숲터 한 곳에 둘). 가기는 한 숲터의 말을 이웃 숲터로 옮겨요. 한 무리는 말을 10개까지 둬요.",
    "싸우기는 같은 숲터의 다른 무리와 주사위를 하나씩 굴려요. 눈 1은 빗나감, 2~4는 한 대, 5~6은 두 대이고, 그 숲터에 있는 내 말 수보다 많이 때릴 수는 없어요. 말이 다 사라진 뒤 남은 타격은 건물을 부수고, 부순 쪽이 1점을 받아요.",
    "수달은 말이 셋 이상 있고 말과 건물이 가장 많은 숲터에서 말 하나를 방앗간으로 바꿔요. 둘째와 셋째 방앗간은 2점, 넷째와 다섯째는 3점, 여섯째와 일곱째는 4점이에요.",
    "까치는 길이 없어도 말 셋까지 아무 숲터로 날아가요. 차례가 끝날 때 깃든 숲터가 4곳이면 1점, 6곳이면 2점, 8곳이면 3점이에요.",
    "오소리는 말이 둘 이상 있는 숲터에 굴을 파요(4개까지). 굴끼리는 이어져 있고 굴에서 막을 때는 한 대를 더 때려요. 잡은 말 하나마다 1점, 차례가 끝날 때 굴이 2개면 1점, 3개면 2점, 4개면 3점이에요.",
    `누가 ${GOAL}점에 닿으면 그 바퀴까지 하고 끝나요. ${ROUNDS}바퀴가 지나도 끝나요. 점수가 가장 높은 무리가 이겨요.`
  ],
  css: true,
  setup(n, rng) {
    const order = [0, 1, 2]; // 무리는 자리마다 무작위
    for (let i = 2; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const fac = order.slice(0, n);
    const s = { n, fac, cur: 0, acts: ACTS, round: 1, phase: "play", final: false, score: Array(n).fill(0), log: [], last: null, seq: 0,
      nodes: POS.map(() => ({ w: Array(n).fill(0), b: Array(n).fill(0) })) };
    fac.forEach((f, p) => { const nd = s.nodes[FAC[f].home]; nd.w[p] = FAC[f].start; if (FAC[f].build) nd.b[p] = 1; });
    return s;
  },
  view(s) { return { ...clone(s), turn: this.turn(s) }; },
  turn(s) { return s.phase === "end" ? [] : [s.cur]; },
  apply(s, seat, a, ctx = {}) {
    if (s.phase === "end" || seat !== s.cur) throw new Error("내 차례가 아니에요");
    const ok = legal(s, seat).some(x => x.t === a.t && x.i === a.i && x.from === a.from && x.to === a.to && x.k === a.k && x.d === a.d);
    if (!ok) throw new Error("지금은 할 수 없는 동작이에요");
    const f = s.fac[seat], N = s.nodes, rng = ctx.rng || Math.random;
    s.last = null;
    if (a.t === "end") { logPush(s, { k: "pass", s: seat }); return endTurn(s); }
    if (a.t === "rec") {
      let room = MAXW - onBoard(s, seat), put = [];
      if (f === MAGPIE) { const k = Math.min(2, room); N[a.i].w[seat] += k; put = [a.i]; }
      else {
        const at = N.map((nd, i) => nd.b[seat] ? i : -1).filter(i => i >= 0);
        for (const i of at.length ? at : [FAC[f].home]) if (room > 0) { N[i].w[seat]++; room--; put.push(i); }
      }
      s.last = { k: "rec", s: seat, at: put, q: ++s.seq }; logPush(s, { k: "rec", s: seat, n: put.length });
    } else if (a.t === "mv" || a.t === "fly") {
      N[a.from].w[seat] -= a.k; N[a.to].w[seat] += a.k;
      s.last = { k: a.t, s: seat, from: a.from, to: a.to, n: a.k, q: ++s.seq }; logPush(s, { k: a.t, s: seat, n: a.k });
    } else if (a.t === "bld") {
      N[a.i].b[seat] = 1;
      if (f === OTTER) { N[a.i].w[seat]--; const got = MILL[Math.min(builds(s, seat), MILL.length - 1)]; s.score[seat] += got; logPush(s, { k: "mill", s: seat, n: got }); }
      else logPush(s, { k: "den", s: seat });
      s.last = { k: "bld", s: seat, at: [a.i], q: ++s.seq };
    } else if (a.t === "hit") {
      const nd = N[a.i], d = a.d, ra = 1 + Math.floor(rng() * 6), rd = 1 + Math.floor(rng() * 6);
      const den = s.fac[d] === BADGER && nd.b[d] && nd.w[d] > 0;
      const ha = Math.min(HIT[ra - 1], nd.w[seat]), hd = Math.min(HIT[rd - 1], nd.w[d]) + (den ? 1 : 0);
      const killD = Math.min(ha, nd.w[d]), killA = Math.min(hd, nd.w[seat]);
      let razed = false;
      nd.w[d] -= killD; nd.w[seat] -= killA;
      if (ha > killD && nd.w[d] === 0 && nd.b[d]) { nd.b[d] = 0; razed = true; s.score[seat]++; }
      if (f === BADGER) s.score[seat] += killD;
      if (s.fac[d] === BADGER) s.score[d] += killA;
      s.last = { k: "hit", s: seat, d, i: a.i, ra, rd, ha, hd, killA, killD, razed, q: ++s.seq };
      logPush(s, { k: "hit", s: seat, d, a: killD, b: killA, r: razed });
    }
    if (--s.acts <= 0) endTurn(s);
  },
  over(s) {
    if (s.phase !== "end") return null;
    const tot = p => s.nodes.reduce((a, nd) => a + pieces(nd, p), 0);
    const o = [...Array(s.n).keys()].sort((a, b) => s.score[b] - s.score[a] || tot(b) - tot(a));
    return { text: `${FAC[s.fac[o[0]]].name} 무리가 숲을 얻었어요`, rank: o.map(p => [p, `${FAC[s.fac[p]].name} ${s.score[p]}점`]) };
  },
  // 봇: 할 수 있는 동작을 하나씩 해 본 판을 무리별 잣대로 재서 가장 좋은 것을 고른다(싸움은 서로 한 대씩 맞는다고 침)
  bot(s, seat, rng) {
    const worth = t => {
      const f = t.fac[seat]; let v = t.score[seat] * 10, w = 0, pres = 0;
      t.nodes.forEach((nd, i) => {
        const mine = nd.w[seat], foe = nd.w.reduce((a, x, p) => p === seat ? a : a + x, 0);
        w += mine; if (mine) pres++;
        if (f === OTTER) { if (!nd.b[seat] && mine >= 3 && ruler(t, i) === seat) v += 5; if (nd.b[seat]) v += 4 + (mine ? 1 : 0) - (foe > mine ? 3 : 0); }
        if (f === MAGPIE && mine === 1 && foe >= 2) v -= 1.5;
        if (f === BADGER) { if (nd.b[seat]) v += 4; else if (mine >= 2) v += 3; v += Math.min(mine, foe) * .8; }
        for (let p = 0; p < t.n; p++) if (p !== seat) v -= nd.w[p] * .5 + nd.b[p] * 2;
      });
      v += w * (f === MAGPIE ? .9 : .7);
      if (f === MAGPIE) v += pres * 2.5 + (pres >= 3 ? 3 : 0) + (pres >= 5 ? 4 : 0) + (pres >= 7 ? 4 : 0);
      t.score.forEach((x, p) => { if (p !== seat) v -= x * 6; });
      return v;
    };
    let best = { t: "end" }, bv = -1e9;
    for (const a of legal(s, seat)) {
      if ((a.t === "mv" || a.t === "fly") && a.k > 3 && a.k < s.nodes[a.from].w[seat] - 1) continue; // 수를 다 훑지 않아도 됨
      const t = clone(s);
      try { this.apply(t, seat, a, { rng: () => .3 }); } catch { continue; }
      const v = (a.t === "end" ? worth(s) - 2 : worth(t)) + rng() * 1.2;
      if (v > bv) { bv = v; best = a; }
    }
    return { delay: 800 + rng() * 700, a: best };
  },
  badge(v, i) { return `${FAC[v.fac[i]].name} ${v.score[i]}점`; },
  render(el, v, me, send, ui) {
    const n = ui.names, my = v.phase !== "end" && v.cur === me, f = me >= 0 ? v.fac[me] : -1;
    if (!my || UI.q !== v.seq + ":" + v.cur + ":" + v.acts) { UI.mode = null; UI.from = null; UI.to = null; }
    UI.q = v.seq + ":" + v.cur + ":" + v.acts;
    const acts = my ? legal(v, me) : [];
    const has = t => acts.some(a => a.t === t);
    // 지금 고르는 단계에서 누를 수 있는 숲터
    const can = new Set();
    if (UI.mode === "rec") acts.filter(a => a.t === "rec").forEach(a => can.add(a.i));
    if (UI.mode === "bld" || UI.mode === "hit") acts.filter(a => a.t === UI.mode).forEach(a => can.add(a.i));
    if (UI.mode === "mv" || UI.mode === "fly") acts.filter(a => a.t === UI.mode && (UI.from == null || a.from === UI.from)).forEach(a => can.add(UI.from == null ? a.from : a.to));
    const mv = UI.to != null ? acts.filter(a => a.t === UI.mode && a.from === UI.from && a.to === UI.to) : null; // 몇 마리 보낼지 고르는 중
    const hitWho = UI.mode === "hit" && UI.from != null ? acts.filter(a => a.t === "hit" && a.i === UI.from) : null; // 누구와 싸울지 고르는 중

    const L = v.last, fresh = L && L.q !== UI.seen;
    const fname = p => `<b style="color:${SEAT[p]}">${FAC[v.fac[p]].name}</b>`;
    const piece = (p, k, cls = "") => `<span class="wp ${cls}" style="--s:${SEAT[p]}"><b>${FAC[v.fac[p]].mark}</b>${k > 1 ? `<em>${k}</em>` : ""}</span>`;
    const node = (nd, i) => {
      const r = ruler(v, i), tags = [];
      for (let p = 0; p < v.n; p++) {
        if (nd.b[p]) tags.push(`<span class="wb ${v.fac[p] === OTTER ? "mill" : "den"}" style="--s:${SEAT[p]}" data-k="wb${i}-${p}" data-anim="drop" title="${FAC[v.fac[p]].build}"></span>`);
        if (nd.w[p]) tags.push(piece(p, nd.w[p]));
      }
      const on = can.has(i), sel = UI.from === i || UI.to === i;
      return `<button class="wnode${on ? " can" : ""}${sel ? " sel" : ""}${fresh && (L.at?.includes(i) || L.to === i || L.i === i) ? " now" : ""}" data-i="${i}" style="left:${POS[i][0]}%;top:${POS[i][1]}%;--r:${r >= 0 ? SEAT[r] : "transparent"}" ${on ? "" : "disabled"}>${tags.join("")}</button>`;
    };
    const say = v.phase === "end" ? "판이 끝났어요" : !my ? `${esc(n[v.cur])}(${FAC[v.fac[v.cur]].name}) 차례예요`
      : mv ? "몇 마리를 보낼까요" : hitWho ? "누구와 싸울까요"
      : UI.mode === "mv" ? (UI.from == null ? "보낼 말이 있는 숲터를 눌러요" : "어디로 갈지 눌러요")
      : UI.mode === "fly" ? (UI.from == null ? "날아오를 숲터를 눌러요" : "내려앉을 숲터를 눌러요")
      : UI.mode === "hit" ? "싸울 숲터를 눌러요" : UI.mode === "bld" ? `${FAC[f].build} 지을 숲터를 눌러요` : UI.mode === "rec" ? "말을 모을 숲터를 눌러요"
      : "동작을 골라요";
    // 싸움 결과: 두 주사위와 잡힌 말 수
    const fight = L?.k === "hit" ? `<div class="wfight" data-k="wf${L.q}" data-anim="pop"><span>${fname(L.s)}${dieHTML(L.ra, fresh ? "rolling" : "")}<em>${L.ha}대</em></span><i>대</i><span>${fname(L.d)}${dieHTML(L.rd, fresh ? "rolling" : "")}<em>${L.hd}대</em></span></div>` : "";
    const btn = (mode, label, okNow) => `<button data-m="${mode}" ${okNow ? "" : "disabled"}>${label}</button>`;
    el.innerHTML = `<div class="woodst">
      <p class="say">${say}<small>${v.round}바퀴째${my ? `, 동작 ${v.acts}번 남음` : ""}${v.final ? ", 마지막 바퀴" : ""}</small></p>
      ${rim(v, me, ui, p => `<small>${FAC[v.fac[p]].name} ${v.score[p]}점</small>`)}
      <div class="wbox mid"><div class="wmap">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${EDGE.map(([a, b]) => `<line x1="${POS[a][0]}" y1="${POS[a][1]}" x2="${POS[b][0]}" y2="${POS[b][1]}"/>`).join("")}</svg>
        ${v.nodes.map(node).join("")}
      </div></div>
      <div class="wlast">${fight}</div>
      ${me >= 0 ? `<div class="myseat" style="--s:${SEAT[me]}"><b>${esc(n[me])}</b><span>${FAC[f].name}: ${FAC[f].how}</span><em>${v.score[me]}점</em></div>` : ""}
      ${!my ? "" : mv ? `<div class="acts wcount">${mv.filter(a => a.k <= 4 || a.k === mv.length).map(a => `<button data-k2="${a.k}">${a.k === mv.length && a.k > 1 ? "모두 " + a.k : a.k}</button>`).join("")}<button class="ghost" data-m="x">취소</button></div>`
        : hitWho ? `<div class="acts">${hitWho.map(a => `<button data-d="${a.d}">${FAC[v.fac[a.d]].name}</button>`).join("")}<button class="ghost" data-m="x">취소</button></div>`
        : UI.mode ? `<div class="acts"><button class="ghost" data-m="x">취소</button></div>`
        : `<div class="acts wmain">${btn("rec", "모으기", has("rec"))}${btn("mv", "가기", has("mv"))}${btn("hit", "싸우기", has("hit"))}${btn(f === MAGPIE ? "fly" : "bld", FAC[f].own, has(f === MAGPIE ? "fly" : "bld"))}<button class="ghost" data-m="end">마치기</button></div>`}
      <ol class="log">${v.log.map(x => `<li>${nameB(n, x.s)} ${x.k === "rec" ? `말 ${x.n}곳에 모음` : x.k === "mv" ? `말 ${x.n} 이동` : x.k === "fly" ? `말 ${x.n} 날아감` : x.k === "mill" ? `방앗간 지음, ${x.n}점` : x.k === "den" ? "굴을 팜"
        : x.k === "hit" ? `${FAC[v.fac[x.d]].name}와 싸워 ${x.a} 잡고 ${x.b} 잃음${x.r ? ", 건물 부숨" : ""}` : x.k === "end" ? `차례 끝에 ${x.n}점` : "차례를 마침"}</li>`).join("")}</ol>
    </div>`;
    const re = () => this.render(el, v, me, send, ui);
    el.querySelectorAll("[data-m]").forEach(b => b.onclick = () => {
      const m = b.dataset.m;
      if (m === "end") return send({ t: "end" });
      if (m === "x") { UI.mode = UI.from = UI.to = null; return re(); }
      if (m === "rec" && f !== MAGPIE) return send({ t: "rec" });
      UI.mode = m; UI.from = UI.to = null; re();
    });
    el.querySelectorAll(".wnode.can").forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      if (UI.mode === "rec") return send({ t: "rec", i });
      if (UI.mode === "bld") return send({ t: "bld", i });
      if (UI.mode === "hit") { const who = acts.filter(a => a.t === "hit" && a.i === i); if (who.length === 1) return send(who[0]); UI.from = i; return re(); }
      if (UI.from == null) { UI.from = i; return re(); }
      const ks = acts.filter(a => a.t === UI.mode && a.from === UI.from && a.to === i);
      if (ks.length === 1) return send(ks[0]);
      UI.to = i; re();
    });
    el.querySelectorAll("[data-k2]").forEach(b => b.onclick = () => send({ t: UI.mode, from: UI.from, to: UI.to, k: +b.dataset.k2 }));
    el.querySelectorAll("[data-d]").forEach(b => b.onclick = () => send({ t: "hit", i: UI.from, d: +b.dataset.d }));
    // 방금 일어난 일: 주사위 구르기, 말이 길을 따라 가는 모습
    if (fresh) {
      UI.seen = L.q;
      spinDice(el);
      if ((L.k === "mv" || L.k === "fly") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const map = el.querySelector(".wmap"), g = document.createElement("span");
        g.className = "wp wgo"; g.style.setProperty("--s", SEAT[L.s]); g.innerHTML = `<b>${FAC[v.fac[L.s]].mark}</b>${L.n > 1 ? `<em>${L.n}</em>` : ""}`;
        g.style.left = POS[L.from][0] + "%"; g.style.top = POS[L.from][1] + "%";
        map.appendChild(g);
        const dx = (POS[L.to][0] - POS[L.from][0]) / 100 * map.clientWidth, dy = (POS[L.to][1] - POS[L.from][1]) / 100 * map.clientHeight;
        g.animate([{ transform: "translate(-50%, -50%)", opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${L.k === "fly" ? 1.25 : 1})`, opacity: 1, offset: .85 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`, opacity: 0 }],
          { duration: L.k === "fly" ? 420 : 320, easing: "cubic-bezier(.3,.7,.3,1)" }).finished.then(() => g.remove(), () => g.remove());
      }
    }
  }
};
// 고르는 중인 것(동작 종류, 떠날 숲터, 닿을 숲터)과 마지막으로 보여 준 일
const UI = { mode: null, from: null, to: null, q: "", seen: 0 };
