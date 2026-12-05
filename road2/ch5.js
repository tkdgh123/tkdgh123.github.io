/* 5장 깃발성의 다섯 마당. 알고리즘 규칙이 곧 놀이 규칙이에요.
   5-1: 깃발 지도(CSP와 constraint graph), 퀸 네 명(N-Queens formulation)
   5-2: 막다른 성문(backtracking search), 깃발 거두기(filtering), 문지기 순서(MRV와 LCV)
   마당마다 play(놀이)는 정리에 쓸 자료를 돌려주고, stand(건너뛰었을 때)는 규칙대로 대신 해 본 자료를 돌려줘요.
   사부 말에서 개념 낱말은 강의대로 영어로 두고, 영어 낱말 뒤에는 조사를 되도록 안 붙여요. */

/* ================= 호주 지도 (모든 마당이 같이 써요) ================= */
const MAP_VARS = ["WA", "NT", "Q", "NSW", "V", "SA", "T"];
const REGION = {                       // pts: 지역 모양, at: 이름표(node) 자리
  WA:  { pts: "26,62 140,42 140,238 44,232 22,150", at: [78, 150] },
  NT:  { pts: "140,42 250,22 250,130 140,130", at: [196, 80] },
  Q:   { pts: "250,22 330,8 356,64 350,130 250,130", at: [302, 76] },
  SA:  { pts: "140,130 290,130 290,238 140,238", at: [214, 184] },
  NSW: { pts: "290,130 350,130 372,196 290,204", at: [328, 164] },
  V:   { pts: "290,204 372,196 340,240 290,238", at: [320, 222] },
  T:   { pts: "306,256 366,256 356,296 316,298", at: [336, 277] }
};
// 국경을 맞댄 아홉 쌍 (슬라이드 13쪽 constraint graph의 edge)
const ADJ = [["WA", "NT"], ["WA", "SA"], ["NT", "SA"], ["NT", "Q"], ["SA", "Q"], ["SA", "NSW"], ["SA", "V"], ["Q", "NSW"], ["NSW", "V"]];
const COLORS = ["R", "G", "B"];
const CNAME = { R: "빨강", G: "초록", B: "파랑" };
const SOLUTION = { WA: "R", NT: "G", Q: "R", NSW: "G", V: "R", SA: "B", T: "G" };   // 슬라이드 7쪽의 해

const keyOf = (a, b) => [a, b].sort().join("-");
const isAdj = (a, b) => ADJ.some(p => keyOf(...p) === keyOf(a, b));
const nbrs = v => ADJ.filter(p => p.includes(v)).map(p => p[0] === v ? p[1] : p[0]);
const clashes = paint => ADJ.filter(([a, b]) => paint[a] && paint[a] === paint[b]);
const blocker = (asg, v, c) => nbrs(v).find(n => asg[n] === c);   // v에 c를 넣으면 부딪히는 이웃

/* paint: {지역: 색}, edges: 그릴 선, bad: 빨갛게 칠할 선, sel: 고른 지역, faint: 선을 연하게 */
function mapSvg({ paint = {}, edges = [], bad = [], sel = "", faint = false } = {}) {
  const badKeys = new Set(bad.map(p => keyOf(...p)));
  const regs = MAP_VARS.map(v => `<polygon class="reg${paint[v] ? " c-" + paint[v] : ""}" data-r="${v}" points="${REGION[v].pts}"/>`).join("");
  const lines = edges.map(([a, b]) => {
    const [x1, y1] = REGION[a].at, [x2, y2] = REGION[b].at;
    return `<line class="edge${faint ? " faint" : ""}${badKeys.has(keyOf(a, b)) ? " bad" : ""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  }).join("");
  const nodes = MAP_VARS.map(v => {
    const [x, y] = REGION[v].at;
    return `<g class="node${v === sel ? " sel" : ""}" data-r="${v}"><circle cx="${x}" cy="${y}" r="16"/>
      <text class="nm" x="${x}" y="${y + (paint[v] ? -2 : 4)}">${v}</text>${paint[v] ? `<text class="cl" x="${x}" y="${y + 10}">${CNAME[paint[v]][0]}</text>` : ""}</g>`;
  }).join("");
  return `<svg class="mapsvg" viewBox="0 0 400 310" role="img" aria-label="호주 지도">${regs}${lines}${nodes}</svg>`;
}
const smallMap = opts => `<div class="smap small">${mapSvg(opts)}</div>`;

const SKIPPED = "놀이를 건너뛰어서 규칙대로 대신 해 본 결과예요. ";

/* ================= 놀이판 손잡이 ================= */
const stageOf = id => STATIONS.find(s => s.id === id);
function openStage(st, body) {
  openSheet("stage", `<p class="cuts-src">${srcLine(st)}</p>
    <div class="stage-main">${body}</div>
    <div class="qz-foot"><button class="btn btn-3" id="stage-pass">건너뛰기</button></div>`);
  $("#stage-pass").onclick = () => skipPhase();
}
const stageSay = html => { $("#ssay").innerHTML = html; };
const RIGHT = `<div class="stage-right"><p class="stage-say" id="ssay"></p><div id="sctl" class="sctl"></div></div>`;
const sa = t => `<b>사부</b> ${t}`;
// 다음 입력 하나: 지도 지역(r), 단추(v), 표 칸(d), 퀸 판 칸(row, col) 중 먼저 오는 것
const act = () => live(new Promise(res => {
  const on = (sel, f) => { const el = $(sel); if (el) el.onclick = e => { const x = f(e); if (x) res(x); }; };
  on("#smap", e => { const r = e.target.closest("[data-r]"); return r && { r: r.dataset.r }; });
  on("#sdom", e => { const d = e.target.closest("[data-d]"); return d && { d: d.dataset.d }; });
  on("#qboard", e => { const c = e.target.closest(".qc"); return c && { row: +c.dataset.row, col: +c.dataset.col }; });
  document.querySelectorAll("#sctl [data-v]").forEach(b => b.onclick = () => res({ v: b.dataset.v }));
}));
const colorBtns = (list, extra = () => "") => list.map(c => `<button class="btn btn-c c-${c}${extra(c, "cls")}" data-v="${c}" ${extra(c, "dis")}>${CNAME[c]}${extra(c, "sub")}</button>`).join("");

/* ================= 마당 1. 깃발 지도 = CSP와 constraint graph ================= */
function mapData(paint, skipped) {
  return {
    scene: smallMap({ paint, edges: ADJ }),
    line: (skipped ? SKIPPED : "") + "variable 7개, domain 3색, constraint는 국경을 맞댄 9쌍이에요. WA ≠ NT를 코드 한 조각으로 쓰면 implicit, 허용 쌍을 나열하면 explicit이에요. 모든 지역을 칠하고 모든 edge 양끝의 색이 다르면 solution이에요. T는 edge가 없는 independent subproblem이었어요."
  };
}
async function mapPlay() {
  await arrive(SPOT.map, "깃발 지도 앞까지 걸어가요");
  goal("깃발 지도");
  openStage(stageOf("map"), `<div class="stage-left"><div id="smap" class="smap"></div></div>${RIGHT}`);
  const edges = [];
  let sel = "";
  const csp = `<ul class="csp"><li><b>Variable</b> 지역 7개: WA, NT, Q, NSW, V, SA, T</li><li><b>Domain</b> {빨강, 초록, 파랑}</li><li><b>Constraint</b> 국경을 맞댄 두 지역은 다른 색</li></ul>`;
  stageSay(sa("이 지도를 CSP로 적는다. variable은 지역 일곱 개, domain은 {빨강, 초록, 파랑}, constraint는 국경을 맞댄 두 지역은 다른 색이다. 이 constraint를 선으로 그려라. 국경을 맞댄 두 지역을 차례로 눌러 잇는다."));
  // 1단계: 국경을 맞댄 쌍을 모두 이어 constraint graph를 만든다
  for (;;) {
    $("#smap").innerHTML = mapSvg({ edges, sel });
    $("#sctl").innerHTML = `${csp}<p class="sctl-now">이은 constraint ${edges.length}개</p><div class="sctl-acts"><button class="btn" data-v="done">다 이었어요</button></div>`;
    const a = await act();
    if (a.v === "done") {
      const rest = ADJ.filter(p => !edges.some(e => keyOf(...e) === keyOf(...p)));
      if (!rest.length) break;
      stageSay(sa(`${rest[0][0]} 쪽에 국경을 맞댄 이웃이 아직 남았다. 지도를 다시 봐라.`));
      continue;
    }
    if (!a.r) continue;
    if (!sel) { sel = a.r; continue; }
    if (sel === a.r) { sel = ""; continue; }
    const [x, y] = [sel, a.r];
    sel = "";
    if (edges.some(e => keyOf(...e) === keyOf(x, y))) stageSay(sa(`${x}와 ${y}는 이미 이었다.`));
    else if (isAdj(x, y)) { edges.push([x, y]); stageSay(sa(`${x}와 ${y}는 국경을 맞댔다. ${x} ≠ ${y}라는 constraint가 하나 생겼다. 이것을 그린 선이 edge다.`)); }
    else if (x === "T" || y === "T") stageSay(sa("T는 섬이다. 어느 지역과도 국경이 닿지 않는다."));
    else stageSay(sa(`${x}와 ${y}는 국경이 닿지 않는다. 같은 색이어도 되니 constraint가 없다.`));
  }
  $("#smap").innerHTML = mapSvg({ edges });
  stageSay(sa("선이 아홉 개다. node가 variable, edge가 constraint이니 이것이 constraint graph다. T에는 edge가 하나도 없다. 나머지 여섯을 푼 뒤 T에 아무 색이나 칠하면 되니 T는 independent subproblem이다."));
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">색칠하러 가기</button></div>`;
  await pick("#sctl [data-v]");
  // 2단계: 칠해 보고 goal test(완전한가, 모든 constraint를 만족하는가)를 받는다
  const paint = {};
  sel = "";
  stageSay(sa("이제 칠한다. 지역을 누르고 색을 골라라. 이웃과 같은 색이 되면 그 edge가 빨갛게 변한다. 다 칠했으면 해인지 검사해라. 해는 모든 variable에 값이 있고 모든 constraint를 만족하는 assignment다."));
  for (;;) {
    const bad = clashes(paint);
    $("#smap").innerHTML = mapSvg({ paint, edges, bad, sel });
    $("#sctl").innerHTML = `${sel ? `<p class="sctl-now">${sel}에 칠할 색</p><div class="sctl-acts">${colorBtns(COLORS)}</div>` : `<p class="sctl-now">칠할 지역을 누르세요</p>`}
      <div class="sctl-acts"><button class="btn btn-2" data-v="check">해인지 검사</button></div>`;
    const a = await act();
    if (a.r) { sel = a.r; continue; }
    if (COLORS.includes(a.v) && sel) {
      paint[sel] = a.v;
      const mine = clashes(paint).filter(p => p.includes(sel));
      if (mine.length) stageSay(sa(`${mine[0][0]}와 ${mine[0][1]}가 둘 다 ${CNAME[a.v]}이다. ${mine[0][0]} ≠ ${mine[0][1]}를 어겼다.`));
      sel = "";
      continue;
    }
    if (a.v !== "check") continue;
    const blank = MAP_VARS.filter(v => !paint[v]), now = clashes(paint);
    if (blank.length) stageSay(sa(`아직 칠하지 않은 지역이 있다: ${blank.join(", ")}. 해는 모든 variable에 값이 있어야 한다.`));
    else if (now.length) stageSay(sa(`${now[0][0]}와 ${now[0][1]}가 같은 색이라 ${now[0][0]} ≠ ${now[0][1]}를 어겼다. 해가 아니다.`));
    else break;
  }
  $("#smap").innerHTML = mapSvg({ paint, edges });
  stageSay(sa("일곱 지역에 모두 색이 있고 모든 edge 양끝의 색이 다르다. goal test를 통과했다. 이것이 solution이다."));
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">정리 보기</button></div>`;
  await pick("#sctl [data-v]");
  return mapData(paint, false);
}

/* ================= 마당 2. 퀸 네 명 = N-Queens formulation ================= */
const QN = 4;
const queenTilt = (r1, c1, r2, c2) => r1 === r2 ? "같은 행" : c1 === c2 ? "같은 열" : Math.abs(r1 - r2) === Math.abs(c1 - c2) ? "같은 대각선" : "";
// 퀸 놓인 칸 목록: rows 방식이면 Q_k = 열 번호(q[k]), cells 방식이면 1인 칸
const queenCells = (mode, q, cells) => mode === "rows" ? q.map((c, r) => [r, c]).filter(p => p[1] !== undefined) : [...cells].map(i => [Math.floor(i / QN), i % QN]);
function queenClashes(list) {
  const out = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const why = queenTilt(...list[i], ...list[j]);
    if (why) out.push([list[i], list[j], why]);
  }
  return out;
}
function boardHtml({ mode, q = [], cells = new Set(), bad = [], hint = [], small = false }) {
  const list = queenCells(mode, q, cells), badSet = new Set(bad.flatMap(p => [p[0], p[1]]).map(p => p[0] * QN + p[1]));
  let h = `<div class="qb${small ? " small" : ""}"><span></span>${[1, 2, 3, 4].map(c => `<span class="qb-col">${c}열</span>`).join("")}`;
  for (let i = 0; i < QN; i++) {
    h += `<span class="qb-lab">${mode === "rows" ? "Q" + (i + 1) : i + 1 + "행"}</span>`;
    for (let j = 0; j < QN; j++) {
      const on = list.some(p => p[0] === i && p[1] === j);
      h += `<button class="qc${(i + j) % 2 ? " dk" : ""}${on ? " on" : ""}${badSet.has(i * QN + j) ? " bad" : ""}${hint.includes(i * QN + j) ? " hint" : ""}" data-row="${i}" data-col="${j}" aria-label="${i + 1}행 ${j + 1}열">${on ? "♛" : ""}</button>`;
    }
  }
  return h + "</div>";
}
const QUEEN_SOLUTION = [1, 3, 0, 2];   // 슬라이드 12쪽 그림: Q1 = 2, Q2 = 4, Q3 = 1, Q4 = 3 (열은 0부터 센 값)
function queensData(q, skipped) {
  return {
    scene: `${boardHtml({ mode: "rows", q, small: true })}<p class="plan">${q.map((c, i) => `Q${i + 1} = ${c + 1}`).join(", ")}</p>`,
    line: (skipped ? SKIPPED : "") + "formulation 3에서는 variable 4개(Q1부터 Q4, domain은 열 번호)로 풀었어요. formulation 1에서는 variable 16개(X_ij, domain 0과 1)에 퀸이 N개라는 constraint Σ X_ij = N까지 필요했고, 퀸이 하나도 없는 빈 판도 쌍 constraint는 모두 통과했어요."
  };
}
async function queensPlay() {
  await arrive(SPOT.queens, "퀸 네 명이 서 있는 곳까지 걸어가요");
  goal("퀸 네 명");
  openStage(stageOf("queens"), `<div class="stage-left"><div id="qboard"></div></div>${RIGHT}`);
  // 1단계: formulation 3. variable은 퀸마다 하나, domain은 열 번호
  const q = [];
  stageSay(sa("퀸 네 명을 4 × 4 판에 놓는다. variable은 퀸마다 하나, Q1부터 Q4다. Qk는 k행에 있는 퀸의 열 번호이고 domain은 {1, 2, 3, 4}다. constraint는 어느 두 퀸도 서로 위협하지 않는 것, 같은 열이나 대각선에 놓지 않는 것이다. 행은 variable 이름에 이미 들어 있다."));
  for (;;) {
    const pairs = queenClashes(queenCells("rows", q));
    $("#qboard").innerHTML = boardHtml({ mode: "rows", q, bad: pairs });
    $("#sctl").innerHTML = `<ul class="qvars">${[0, 1, 2, 3].map(i => `<li>Q${i + 1} = <b>${q[i] === undefined ? "?" : q[i] + 1}</b></li>`).join("")}</ul>`;
    if (q.filter(c => c !== undefined).length === QN && !pairs.length) break;
    const a = await act();
    if (a.row === undefined) continue;
    q[a.row] = q[a.row] === a.col ? undefined : a.col;
    const now = queenClashes(queenCells("rows", q)).find(p => p[0][0] === a.row || p[1][0] === a.row);
    if (now) stageSay(sa(`Q${now[0][0] + 1}, Q${now[1][0] + 1} 두 퀸이 ${now[2]}에 있다. non-threatening constraint를 어겼다.`));
  }
  stageSay(sa(`해다. ${q.map((c, i) => `Q${i + 1} = ${c + 1}`).join(", ")}. variable 네 개에 열 번호만 넣어서 끝났다. 행마다 퀸이 하나라는 조건은 variable 정의에 들어 있어서 따로 constraint로 쓰지 않았다. 같은 판을 이번엔 칸마다 variable을 두는 방식으로 풀어 보자.`));
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">formulation 1로 해 보기</button></div>`;
  await pick("#sctl [data-v]");
  // 2단계: formulation 1. variable은 칸마다 하나, domain은 {0, 1}
  const sol = q.map((c, r) => r * QN + c), cells = new Set();
  let lesson = false;
  stageSay(sa("이번에는 칸마다 variable X가 하나다. domain은 {0, 1}이고 1이면 그 칸에 퀸이 있다. constraint는 같은 행, 같은 열, 같은 대각선의 두 칸이 둘 다 1이면 안 된다는 것이다. 먼저 판을 비운 채로 검사를 눌러 봐라."));
  for (;;) {
    const pairs = queenClashes(queenCells("cells", [], cells));
    $("#qboard").innerHTML = boardHtml({ mode: "cells", cells, bad: pairs, hint: lesson ? sol : [] });
    $("#sctl").innerHTML = `<p class="sctl-now">variable ${QN * QN}개, 1인 칸 ${cells.size}개</p><div class="sctl-acts"><button class="btn" data-v="check">검사</button></div>`;
    const a = await act();
    if (a.row !== undefined) {
      if (!lesson) { stageSay(sa("먼저 판을 비운 채로 검사를 눌러 봐라.")); continue; }
      const i = a.row * QN + a.col;
      cells.has(i) ? cells.delete(i) : cells.add(i);
      continue;
    }
    if (a.v !== "check") continue;
    if (pairs.length) { const p = pairs[0]; stageSay(sa(`X${p[0][0] + 1}${p[0][1] + 1} 칸과 X${p[1][0] + 1}${p[1][1] + 1} 칸이 둘 다 1이고 ${p[2]}에 있다. 쌍 constraint를 어겼다.`)); continue; }
    if (cells.size !== QN) {
      lesson = true;
      stageSay(sa(`${cells.size === 0 ? "쌍 constraint는 모두 통과했다. 둘 다 1인 칸이 없으니 어긴 쌍이 없기 때문이다. 퀸이 하나도 없는 판도 통과한다." : `쌍 constraint는 통과했지만 퀸이 ${cells.size}개다.`} 그래서 퀸이 정확히 N개라는 constraint, Σ X_ij = N이 따로 필요하다. 이제 방금 푼 해를 칸으로 옮겨 봐라. 반짝이는 네 칸을 누르면 1이 된다.`));
      continue;
    }
    break;
  }
  $("#qboard").innerHTML = boardHtml({ mode: "cells", cells });
  stageSay(sa("해다. 같은 판인데 variable이 열여섯 개였고 Σ X_ij = N 같은 constraint가 하나 더 필요했다. 퀸마다 variable을 두고 domain을 열 번호로 줄인 쪽이 해의 구조를 문제의 구조에 더 많이 담았다."));
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">정리 보기</button></div>`;
  await pick("#sctl [data-v]");
  return queensData(q, false);
}

/* ================= 마당 3. 막다른 성문 = backtracking search =================
   variable 순서 WA, NT, Q, NSW, V, SA, T 고정. 상태 s: asg(배정), i(지금 차례), tried(변수마다 이미 넣어 본 색) */
const BT_ORDER = ["WA", "NT", "Q", "NSW", "V", "SA", "T"];
function btNew() { return { asg: {}, i: 0, tried: BT_ORDER.map(() => new Set()), known: new Set(), assigns: 0, backs: 0, doom: null }; }
const btVar = s => BT_ORDER[s.i];
const btLegal = s => COLORS.filter(c => !s.tried[s.i].has(c) && !blocker(s.asg, btVar(s), c));
// 막다른 길을 한 번 겪게 하려고 Q에는 WA, NT가 안 쓴 색을 먼저 넣어요
const btThird = s => COLORS.find(c => c !== s.asg.WA && c !== s.asg.NT);
const btForced = s => btVar(s) === "Q" && !s.doom;
function btAssign(s, c) { if (btForced(s)) s.doom = c; s.tried[s.i].add(c); s.asg[btVar(s)] = c; s.i++; s.assigns++; s.known.clear(); }
function btBack(s) { s.tried[s.i] = new Set(); s.i--; delete s.asg[btVar(s)]; s.backs++; s.known.clear(); }
function btSim() {
  const s = btNew();
  while (s.i < BT_ORDER.length) {
    const legal = btLegal(s);
    if (!legal.length) { btBack(s); continue; }
    btAssign(s, btForced(s) ? btThird(s) : legal[0]);
  }
  return s;
}
function backData(s, skipped) {
  return {
    scene: smallMap({ paint: s.asg, edges: ADJ, faint: true }),
    line: (skipped ? SKIPPED : "") + `${s.assigns}번 배정하고 ${s.backs}번 되돌아갔어요. ${s.doom ? `WA와 NT를 다른 색으로 칠한 뒤 Q를 ${CNAME[s.doom]}으로 칠한 가지는 SA 차례가 되어서야 막혔고, 그 사이 NSW와 V에서 색을 바꿔 가며 헛걸음을 했어요.` : ""}`
  };
}
async function backPlay() {
  await arrive(SPOT.back, "막다른 성문까지 걸어가요");
  goal("막다른 성문");
  openStage(stageOf("back"), `<div class="stage-left"><div id="smap" class="smap"></div><ol class="seq" id="sseq"></ol></div>${RIGHT}`);
  const s = btNew();
  const draw = () => {
    const done = s.i >= BT_ORDER.length, v = btVar(s);
    $("#smap").innerHTML = mapSvg({ paint: s.asg, edges: ADJ, faint: true, sel: done ? "" : v });
    $("#sseq").innerHTML = BT_ORDER.map((n, k) => `<li class="${k < s.i ? "done" : k === s.i ? "now" : ""}">${n}</li>`).join("");
    if (done) return;
    $("#sctl").innerHTML = `<p class="sctl-now">${v}에 넣을 색</p>
      <div class="sctl-acts">${colorBtns(COLORS, (c, k) => k === "dis" ? (s.tried[s.i].has(c) || s.known.has(c) ? "disabled" : "") : k === "sub" ? (s.tried[s.i].has(c) ? "<small>시도함</small>" : s.known.has(c) ? "<small>충돌</small>" : "") : "")}</div>
      <div class="sctl-acts"><button class="btn btn-2" data-v="back">되돌아가기</button></div>
      <p class="b-seq">배정 ${s.assigns}번, 되돌아감 ${s.backs}번</p>`;
  };
  stageSay(sa("variable 순서는 WA, NT, Q, NSW, V, SA, T로 고정이다. 차례가 온 variable에 색을 하나 넣는다. 이미 칠한 이웃과 충돌하는 색은 시도하지 않는다. 넣을 색이 하나도 없으면 바로 앞 variable로 되돌아간다."));
  while (s.i < BT_ORDER.length) {
    draw();
    const a = await act();
    const v = btVar(s);
    if (a.v === "back") {
      if (btLegal(s).length) { stageSay(sa(`${v}는 아직 충돌하지 않는 색이 남았다. 되돌아가기는 넣을 색이 하나도 없을 때 한다.`)); continue; }
      const prev = BT_ORDER[s.i - 1], pc = s.asg[prev];
      btBack(s);
      stageSay(sa(btLegal(s).length
        ? `되돌아간다. ${prev}의 ${CNAME[pc]}을 지우고 ${prev}의 다음 색을 시도한다.`
        : `되돌아간다. ${prev}의 ${CNAME[pc]}을 지웠지만 ${prev}에도 시도할 색이 남지 않았다. 한 번 더 되돌아간다.`));
      continue;
    }
    if (!COLORS.includes(a.v)) continue;
    const c = a.v, b = blocker(s.asg, v, c);
    if (b) {
      s.known.add(c);
      const stuck = !btLegal(s).length && COLORS.filter(x => !s.tried[s.i].has(x)).every(x => s.known.has(x));
      stageSay(sa(`${v}는 ${b}와 이웃인데 ${b}가 이미 ${CNAME[c]}이다. 충돌하는 색은 시도하지 않는다.${stuck ? ` ${v}에 넣을 색이 하나도 없다. 막다른 길이다. 바로 앞 variable로 되돌아간다.` : ""}`));
      continue;
    }
    if (btForced(s) && c !== btThird(s)) { stageSay(sa(`이번에는 일부러 ${CNAME[btThird(s)]}부터 시도해 보자. 막다른 길을 한 번 겪어 봐야 되돌아가기를 안다.`)); continue; }
    btAssign(s, c);
    stageSay(sa(s.i < BT_ORDER.length ? `${v}는 ${CNAME[c]}. 다음 차례는 ${btVar(s)}다.` : ""));
  }
  draw();
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">정리 보기</button></div><p class="b-seq">배정 ${s.assigns}번, 되돌아감 ${s.backs}번</p>`;
  stageSay(sa(`일곱 variable에 모두 값이 있고 충돌이 없다. complete assignment이고 모든 constraint를 만족하니 goal이다. 배정 ${s.assigns}번, 되돌아감 ${s.backs}번.`));
  await pick("#sctl [data-v]");
  return backData(s, false);
}

/* ================= 남은 색 표 (마당 4, 5) =================
   dom: {변수: [남은 색]}, asg: {변수: 색}. 칠한 변수는 막대, 안 칠한 변수는 색 칸 셋 */
const fcInit = vars => Object.fromEntries(vars.map(v => [v, COLORS.slice()]));
// v에 c를 놓을 때 표에서 c가 지워질 이웃 (안 칠했고 표에 c가 남은 이웃)
const fcRemovals = (dom, asg, v, c) => nbrs(v).filter(n => !asg[n] && dom[n] && dom[n].includes(c));
function fcAssign(dom, asg, v, c) {
  const gone = fcRemovals(dom, asg, v, c);
  asg[v] = c;
  gone.forEach(n => { dom[n] = dom[n].filter(x => x !== c); });
  return gone;
}
function domHtml(vars, dom, asg, mark = {}) {
  return `<div class="dom">${vars.map(v => asg[v]
    ? `<div class="dom-row done"><b>${v}</b><span class="dom-bar c-${asg[v]}">${CNAME[asg[v]]}</span></div>`
    : `<div class="dom-row"><b>${v}</b>${COLORS.map(c => dom[v].includes(c)
        ? `<button class="chip c-${c}${mark[v + c] ? " cut" : ""}" data-d="${v}:${c}" aria-label="${v} ${CNAME[c]}">${CNAME[c][0]}</button>`
        : `<i class="chip gone"></i>`).join("")}${dom[v].length ? "" : '<em class="empty">비었어요</em>'}</div>`).join("")}</div>`;
}
const DOM4 = ["WA", "NT", "Q", "NSW", "V", "SA"];   // 슬라이드 9쪽 표의 여섯 줄 (T는 이웃이 없어 뺐어요)
const FILTER_STEPS = [["WA", "R"], ["Q", "G"], ["V", "B"]];

/* ================= 마당 4. 깃발 거두기 = filtering ================= */
function filterData(skipped) {
  const dom = fcInit(DOM4), asg = {};
  FILTER_STEPS.forEach(([v, c]) => fcAssign(dom, asg, v, c));
  return {
    scene: `<div class="dom-wrap">${domHtml(DOM4, dom, asg)}</div>`,
    line: (skipped ? SKIPPED : "") + "WA = 빨강, Q = 초록, V = 파랑을 칠하는 동안 이웃 표에서 같은 색을 지웠고, V를 칠한 뒤 SA의 표가 비었어요. SA는 칠하기 전인데도 실패를 미리 알았어요. constraint propagation은 WA = 빨강, Q = 초록 직후에 NT와 SA가 둘 다 {파랑}뿐인 것을 잡아냈어요."
  };
}
async function filterPlay() {
  await arrive(SPOT.filter, "깃발 거두기까지 걸어가요");
  goal("깃발 거두기");
  openStage(stageOf("filter"), `<div class="stage-left"><div id="smap" class="smap"></div><div id="sdom"></div></div>${RIGHT}`);
  let dom = fcInit(DOM4), asg = {};
  const draw = sel => { $("#smap").innerHTML = mapSvg({ paint: asg, edges: ADJ, faint: true, sel }); $("#sdom").innerHTML = domHtml(DOM4, dom, asg); };
  // 칠한 변수의 이웃 표에서 지울 칸을 눌러 지우게 한다. 맞는 칸만 지워져요
  async function eraseRound(v, c, why) {
    const need = new Set(fcRemovals(dom, asg, v, c));
    while (need.size) {
      const a = await act();
      if (!a.d) continue;
      const [n, k] = a.d.split(":");
      if (!nbrs(v).includes(n)) { stageSay(sa(`${n}는 ${v}와 이웃이 아니다. 이웃이 아니면 ${n}의 표는 그대로 둔다.`)); continue; }
      if (k !== c) { stageSay(sa(`${why} 지울 색은 ${CNAME[c]}이다.`)); continue; }
      dom[n] = dom[n].filter(x => x !== c); need.delete(n); draw(v);
    }
  }
  stageSay(sa("안 칠한 variable마다 남은 색 표(domain)를 들고 다닌다. variable에 색을 칠하면 그 variable과 이웃인 안 칠한 variable의 표에서 같은 색을 지운다. 이것이 forward checking이다. 내가 칠하는 순서는 WA, Q, V다. 지울 칸을 네가 눌러라."));
  for (const [v, c] of FILTER_STEPS) {
    asg[v] = c; draw(v);
    stageSay(sa(`${v}를 ${CNAME[c]}으로 칠했다. ${v}와 이웃인 안 칠한 variable의 표에서 ${CNAME[c]}을 모두 지워라.`));
    await eraseRound(v, c, `${v}가 ${CNAME[c]}이니`);
    await wait(500);
  }
  // 표가 빈 variable이 생겼다: 계속 칠할지 되돌아갈지
  stageSay(sa("SA의 표가 비었다. 이제 어떻게 할까?"));
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn btn-2" data-v="go">계속 칠한다</button><button class="btn" data-v="back">되돌아간다</button></div>`;
  for (;;) {
    const v = await pick("#sctl [data-v]");
    if (v === "back") break;
    stageSay(sa("SA는 아직 칠하지 않았지만 넣을 색이 하나도 없다. 이 가지는 어떻게 칠해도 실패다. 더 내려가 봐야 헛수고다."));
  }
  stageSay(sa("맞다. domain이 빈 variable이 있으면 그 자리에서 되돌아간다. 그냥 backtracking이라면 SA 차례까지 내려가서야 알았을 실패를 미리 잡았다."));
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">다음: constraint propagation</button></div>`;
  await pick("#sctl [data-v]");
  // 같은 판을 WA = 빨강, Q = 초록까지만 다시: forward checking이 놓치는 실패를 constraint propagation으로 잡는다
  dom = fcInit(DOM4); asg = {};
  fcAssign(dom, asg, "WA", "R"); fcAssign(dom, asg, "Q", "G");
  draw("NT");
  stageSay(sa("같은 판을 WA = 빨강, Q = 초록까지만 다시 칠했다. forward checking은 여기서 문제를 못 찾는다. 그런데 NT와 SA는 이웃이고 둘 다 {파랑}뿐이다. constraint에서 constraint로 이어 추론해 봐라. NT가 파랑이 된다면 그 이웃 SA의 표에서 지울 색을 눌러라."));
  for (;;) {
    const a = await act();
    if (a.d === "SA:B") break;
    if (a.d) stageSay(sa("지금 확실한 것은 NT에 파랑만 남았다는 사실이다. NT의 이웃 중 안 칠한 variable은 SA다. SA의 표에서 무엇을 지워야 할까?"));
  }
  dom.SA = []; draw("SA");
  stageSay(sa("SA의 표가 비었다. Q = 초록을 칠한 바로 그 순간 실패를 알았다. forward checking은 V를 칠한 뒤에야 알았다. 안 칠한 NT와 SA 사이의 constraint까지 이어서 추론하는 것이 constraint propagation이다."));
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">정리 보기</button></div>`;
  await pick("#sctl [data-v]");
  return filterData(false);
}

/* ================= 마당 5. 문지기 순서 = MRV와 LCV ================= */
const unpainted = asg => MAP_VARS.filter(v => !asg[v]);
function orderStart() {
  const dom = fcInit(MAP_VARS), asg = {};
  fcAssign(dom, asg, "WA", "R"); fcAssign(dom, asg, "NT", "G");
  return { dom, asg };
}
const mrvMin = st => Math.min(...unpainted(st.asg).map(v => st.dom[v].length));
const lcvCount = (st, v, c) => fcRemovals(st.dom, st.asg, v, c).length;
const lcvMin = (st, v) => Math.min(...st.dom[v].map(c => lcvCount(st, v, c)));
// 규칙대로 대신 해 본 한 판 (건너뛰기용)
function orderSim() {
  const st = orderStart(), picks = [];
  while (unpainted(st.asg).length) {
    const v = unpainted(st.asg).find(x => st.dom[x].length === mrvMin(st));
    const c = st.dom[v].find(x => lcvCount(st, v, x) === lcvMin(st, v));
    picks.push(v); fcAssign(st.dom, st.asg, v, c);
  }
  return { st, picks };
}
function orderData(asg, picks, skipped) {
  return {
    scene: smallMap({ paint: asg, edges: ADJ, faint: true }) + `<p class="plan">칠한 순서: ${picks.join(", ")}</p>`,
    line: (skipped ? SKIPPED : "") + `남은 값이 가장 적은 variable(MRV)부터 골랐고, 값은 이웃의 표에서 가장 적게 지우는 색(LCV)부터 골랐어요. 이번 판은 한 번도 되돌아가지 않았어요.`
  };
}
async function orderPlay() {
  await arrive(SPOT.order, "문지기 순서까지 걸어가요");
  goal("문지기 순서");
  openStage(stageOf("order"), `<div class="stage-left"><div id="smap" class="smap"></div><div id="sdom"></div></div>${RIGHT}`);
  let st = orderStart();
  const picks = [];
  const draw = (sel = "", mark = {}) => { $("#smap").innerHTML = mapSvg({ paint: st.asg, edges: ADJ, faint: true, sel }); $("#sdom").innerHTML = domHtml(MAP_VARS, st.dom, st.asg, mark); };
  // 변수 고르기: 남은 값이 가장 적은 변수여야 해요
  async function pickVar() {
    const rest = unpainted(st.asg);
    draw();
    $("#sctl").innerHTML = `<p class="sctl-now">다음에 칠할 variable</p><div class="sctl-acts">${rest.map(v => `<button class="btn btn-2" data-v="${v}">${v}<small>남은 색 ${st.dom[v].length}</small></button>`).join("")}</div>`;
    for (;;) {
      const a = await act();
      if (!rest.includes(a.v)) continue;
      if (st.dom[a.v].length > mrvMin(st)) { stageSay(sa(`${a.v}는 남은 색이 ${st.dom[a.v].length}개다. 남은 값이 더 적은 variable이 있다. 막히기 쉬운 곳부터 확인한다.`)); continue; }
      stageSay(sa(`${a.v}는 남은 색이 ${st.dom[a.v].length}개로 가장 적다. 막히기 쉬운 곳을 먼저 확인한다. 이것이 MRV다.`));
      return a.v;
    }
  }
  // 값 고르기: 색을 눌러 보면 지워질 칸이 미리 보이고, 가장 덜 지우는 값이어야 해요
  async function pickValue(v) {
    if (st.dom[v].length === 1) { stageSay(sa(`${v}는 남은 색이 ${CNAME[st.dom[v][0]]} 하나뿐이라 그 색으로 칠한다.`)); return st.dom[v][0]; }
    let pv = "";
    for (;;) {
      const gone = pv ? fcRemovals(st.dom, st.asg, v, pv) : [], emptied = gone.filter(n => st.dom[n].length === 1);
      draw(v, Object.fromEntries(gone.map(n => [n + pv, true])));
      $("#sctl").innerHTML = `<p class="sctl-now">${v}에 칠할 색</p>
        <div class="sctl-acts">${colorBtns(st.dom[v], (c, k) => k === "cls" && c === pv ? " on" : "")}</div>
        <p class="pv">${pv ? `${CNAME[pv]}으로 칠하면 ${gone.length ? `${gone.join(", ")}의 표에서 ${CNAME[pv]} ${gone.length}개가 지워져요.` : "이웃의 표에서 지워지는 색이 없어요."}${emptied.length ? ` ${emptied.join(", ")}의 표가 비어요.` : ""}` : "색을 눌러 보세요. 이웃의 표에서 지워질 색이 보여요."}</p>
        <div class="sctl-acts"><button class="btn" data-v="ok" ${pv ? "" : "disabled"}>이 색으로 칠하기</button></div>`;
      const a = await act();
      if (st.dom[v].includes(a.v)) { pv = a.v; continue; }
      if (a.v !== "ok") continue;
      if (gone.length > lcvMin(st, v)) {
        stageSay(sa(`${CNAME[pv]}은 이웃에서 ${gone.length}개를 지우는데, ${lcvMin(st, v)}개만 지우는 색이 있다.${emptied.length ? ` ${emptied.join(", ")}의 표가 비어 바로 막히기도 한다.` : ""} 값은 하나만 통하면 되니 이웃의 여지를 가장 많이 남기는 색부터 시도한다.`));
        continue;
      }
      stageSay(sa(`${CNAME[pv]}은 이웃에서 ${gone.length}개만 지운다. 이웃의 여지를 가장 많이 남기는 값이다. 이것이 LCV다.`));
      return pv;
    }
  }
  const put = async (v, c) => { picks.push(v); fcAssign(st.dom, st.asg, v, c); draw(v); await wait(600); };
  stageSay(sa("WA는 빨강, NT는 초록으로 칠했고 filtering도 끝났다. 표가 지금 상태다. 칠할 variable 하나를 골라라. 어느 것부터 칠하느냐에 따라 막힘을 언제 알아내는지가 달라진다."));
  // 1) MRV: 변수 고르기
  const v1 = await pickVar();
  await put(v1, await pickValue(v1));
  stageSay(sa(`${v1}를 칠하고 이웃의 표에서 같은 색을 지웠다. 막히기 쉬운 곳을 먼저 확인한 것이다.`));
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">다음: 값 고르기</button></div>`;
  await pick("#sctl [data-v]");
  // 2) LCV: 처음 상태로 돌아가 Q의 값을 고르기
  st = orderStart(); picks.length = 0;
  stageSay(sa("이번엔 처음 상태로 돌아가 Q를 칠한다고 하자. 값이 둘이다. 색을 눌러 보면 이웃의 표에서 지워질 색이 미리 보인다. 가장 덜 지우는 값부터 시도한다."));
  await put("Q", await pickValue("Q"));
  // 3) 같은 두 기준으로 끝까지
  stageSay(sa("같은 두 기준으로 끝까지 칠해 보자."));
  while (unpainted(st.asg).length) { const v = await pickVar(); await put(v, await pickValue(v)); }
  draw();
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">정리 보기</button></div>`;
  stageSay(sa("일곱 variable을 모두 칠했고 이번 판은 한 번도 되돌아가지 않았다. 막히는 길에 들어서지 않도록 variable은 MRV로, 값은 LCV로 골랐다."));
  await pick("#sctl [data-v]");
  return orderData(st.asg, picks, false);
}

/* ================= 장 손잡이 ================= */
CHAPTER.outro = async () => {
  await arrive(SPOT.exit, "성문 너머 6장 쪽으로 걸어가요");
  say("깃발성을 지났다.");
};

// 길가 표지판 (마당 이름)
function drawSigns() {
  const sign = (x, text) => { const m = document.createElement("div"); m.className = "mark sign"; m.style.left = x + "px"; m.style.top = groundY(x) + "px"; m.innerHTML = `<span>${text}</span>`; $("#signs").appendChild(m); };
  sign(SPOT.map + 60, "5-1 깃발 지도");
  sign(SPOT.queens + 60, "5-1 퀸 네 명");
  sign(SPOT.back + 60, "5-2 막다른 성문");
  sign(SPOT.filter + 60, "5-2 깃발 거두기");
  sign(SPOT.order + 60, "5-2 문지기 순서");
  sign(SPOT.exit + 160, "6장 쪽 문");
}

drawSigns();
runChapter(STATIONS, {
  map: { play: mapPlay, stand: () => mapData(SOLUTION, true) },
  queens: { play: queensPlay, stand: () => queensData(QUEEN_SOLUTION, true) },
  back: { play: backPlay, stand: () => backData(btSim(), true) },
  filter: { play: filterPlay, stand: () => filterData(true) },
  order: { play: orderPlay, stand: () => { const r = orderSim(); return orderData(r.st.asg, r.picks, true); } }
});
