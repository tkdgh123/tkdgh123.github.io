/* 7장 여울 나루의 네 마당. 알고리즘 규칙이 곧 놀이 규칙이에요.
   미끄러운 나룻배(7-1): 계획과 정책
   할인 등불길(7-1): 할인
   레이싱 수레(7-2): 벨만 갱신을 층마다 손으로
   등불 격자(7-2): 가치 반복이 퍼지다 굳는 모습
   마당마다 play(놀이)는 정리에 쓸 자료를 돌려주고, stand(건너뛰었을 때)는 규칙대로 대신 해 본 자료를 돌려줘요. */

const SAIL_MS = 420;            // 배가 한 칸 가는 데 걸리는 시간
const SKIPPED = "놀이를 건너뛰어서 규칙대로 대신 해 본 결과예요. ";

/* ================= 격자 MDP (슬라이드 8쪽) ================= */
const DIRS = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] };
const SIDES = { N: ["W", "E"], E: ["N", "S"], S: ["E", "W"], W: ["S", "N"] };   // 고른 방향의 양옆
const DEG = { N: 0, E: 90, S: 180, W: 270 };
const KO_DIR = { N: "북", E: "동", S: "남", W: "서" };
const cid = (x, y) => x + "," + y;
function isTerm(c) { return c === GRID.gem || c === GRID.fire; }
const GCELLS = [];              // 위 행부터, 바위 칸은 뺌
for (let y = GRID.h; y >= 1; y--) for (let x = 1; x <= GRID.w; x++) if (cid(x, y) !== GRID.wall) GCELLS.push(cid(x, y));
const FREE = GCELLS.filter(c => !isTerm(c));

// 벽이나 바위나 가장자리에 막히면 제자리
function move(c, d) {
  const [x, y] = c.split(",").map(Number), nx = x + DIRS[d][0], ny = y + DIRS[d][1];
  return nx < 1 || nx > GRID.w || ny < 1 || ny > GRID.h || cid(nx, ny) === GRID.wall ? c : cid(nx, ny);
}
// 전이 함수 T(c, a, s'): 도착 칸이 같은 것은 확률을 합쳐요
function T(c, a) {
  const m = new Map(), add = (to, p) => m.set(to, (m.get(to) || 0) + p);
  add(move(c, a), 1 - NOISE);
  SIDES[a].forEach(s => add(move(c, s), NOISE / 2));
  return [...m].map(([to, p]) => ({ to, p }));
}
// 한 번 굴려 보기
function sample(c, a) {
  const r = Math.random(), dir = r < 1 - NOISE ? a : r < 1 - NOISE / 2 ? SIDES[a][0] : SIDES[a][1];
  return { dir, to: move(c, dir) };
}
// 행동을 고르는 방식(chooser)을 steps번 따랐을 때 칸별 확률. 종료 칸은 거기서 끝나요
function distAfter(chooser, steps) {
  let dist = { [GRID.start]: 1 };
  for (let t = 0; t < steps; t++) {
    const next = {};
    for (const [c, p] of Object.entries(dist)) {
      const a = isTerm(c) ? null : chooser(c, t);
      if (!a) { next[c] = (next[c] || 0) + p; continue; }
      for (const tr of T(c, a)) next[tr.to] = (next[tr.to] || 0) + p * tr.p;
    }
    dist = next;
  }
  return dist;
}
const POLICY_STEPS = 300;
const planOdds = plan => { const d = distAfter((c, t) => plan[t], plan.length); return { gem: d[GRID.gem] || 0, fire: d[GRID.fire] || 0 }; };
const policyOdds = pol => { const d = distAfter(c => pol[c], POLICY_STEPS); return { gem: d[GRID.gem] || 0, fire: d[GRID.fire] || 0 }; };
const pct = p => (Math.round(p * 1000) / 10) + "%";
const oddsText = o => `보석 ${pct(o.gem)}, 불 ${pct(o.fire)}, 나머지 ${pct(1 - o.gem - o.fire)}`;

// 가치 반복 한 번 쓸기: V_k에서 V_{k+1}을 만든다. 종료 칸은 Exit로 +1, -1을 받아요(V_0에서는 0).
const qOf = (V, c, a, gamma, living) => T(c, a).reduce((s, t) => s + t.p * (living + gamma * V[t.to]), 0);
function sweep(V, gamma, living) {
  const next = {}, pol = {}, q = {};
  for (const c of GCELLS) {
    if (isTerm(c)) { next[c] = c === GRID.gem ? 1 : -1; continue; }
    q[c] = {};
    for (const a of "NESW") q[c][a] = qOf(V, c, a, gamma, living);
    next[c] = Math.max(...Object.values(q[c]));
    const top = [..."NESW"].filter(a => q[c][a] > next[c] - 1e-9);
    pol[c] = top.length === 1 ? top[0] : null;     // 같은 값이 여럿이면 아직 정해지지 않은 칸
  }
  return { V: next, pol, q };
}
const zeroV = () => Object.fromEntries(GCELLS.map(c => [c, 0]));
function runToConverge(gamma) {
  let V = zeroV(), pol = {}, k = 0, polLast = 0, delta = 1;
  const deltas = [];
  while (k < 400 && !(k > 0 && delta < CONVERGE_EPS)) {
    const r = sweep(V, gamma, SWEEP_LIVING);
    delta = Math.max(...GCELLS.map(c => Math.abs(r.V[c] - V[c])));
    deltas.push(delta); k++;
    if (JSON.stringify(r.pol) !== JSON.stringify(pol)) polLast = k;
    V = r.V; pol = r.pol;
  }
  return { gamma, k, V, pol, deltas, polLast };
}
// 슬라이드 12쪽: 종료가 아닌 모든 칸에서 생존 보상이 -0.03일 때의 최적 정책
function optimalTable() {
  let V = zeroV(), pol = {};
  for (let k = 0; k < 400; k++) { const r = sweep(V, 1, -0.03); V = r.V; pol = r.pol; }
  return Object.fromEntries(FREE.map(c => [c, pol[c] || "N"]));
}

/* ================= 그림 조각 ================= */
const arrowSvg = d => `<svg class="ar" viewBox="-10 -10 20 20" aria-hidden="true" style="transform:rotate(${DEG[d]}deg)"><path d="M0 -8 L7 2 L2 2 L2 8 L-2 8 L-2 2 L-7 2Z"/></svg>`;
const boatHtml = '<i class="boat" aria-label="배"></i>';
const fx2 = v => (v < 0 ? "−" : "") + Math.abs(v).toFixed(2);
const trim = v => String(+(+v).toFixed(4)).replace("-", "−");
const sub = k => String(k).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);

// 4열 3행 격자. cellFn(칸 이름)이 {cls, html, label}을 돌려줘요. label이 false면 +1, −1 글자를 빼요
function gridHtml(cellFn, cls = "") {
  const cells = [];
  for (let y = GRID.h; y >= 1; y--) for (let x = 1; x <= GRID.w; x++) {
    const c = cid(x, y), o = cellFn(c) || {};
    const kind = c === GRID.wall ? " wall" : c === GRID.gem ? " gem" : c === GRID.fire ? " fire" : "";
    const label = o.label === false ? "" : c === GRID.gem ? "<em>+1</em>" : c === GRID.fire ? "<em>−1</em>" : "";
    cells.push(`<div class="gc${kind}${o.cls ? " " + o.cls : ""}" data-c="${c}"><i class="gc-xy">${c === GRID.wall ? "" : c}</i>${label}${o.html || ""}</div>`);
  }
  return `<div class="gw ${cls}" role="img" aria-label="4열 3행 격자">${cells.join("")}</div>`;
}

/* ================= 놀이판 손잡이 ================= */
const ST = id => STATIONS.find(s => s.id === id);
function openStage(st, body) {
  openSheet("stage", `<p class="cuts-src">${srcLine(st)}</p>
    <div class="stage-main">${body}</div>
    <div class="qz-foot"><button class="btn btn-3" id="stage-pass">건너뛰기</button></div>`);
  $("#stage-pass").onclick = () => skipPhase();
}
const stageBody = `<div class="stage-left" id="gview"></div>
  <div class="stage-right"><p class="stage-say" id="ssay"></p><div id="sctl" class="sctl"></div></div>`;
const stageSay = html => { $("#ssay").innerHTML = html; };
const ctl = html => { $("#sctl").innerHTML = html; };
const view = html => { $("#gview").innerHTML = html; };
const SA = t => `<b>사부</b> ${t}`;

// 단추(data-v)나 .pick 칸(data-c)을 누르면 값을 돌려줘요
const getInput = () => live(new Promise(r => {
  document.querySelectorAll("#sctl [data-v]").forEach(b => b.onclick = () => r(b.dataset.v));
  document.querySelectorAll("#gview .pick").forEach(g => g.onclick = () => r("cell:" + g.dataset.c));
}));

function parseNum(s) {
  s = String(s).trim().replace(/,/g, ".").replace("−", "-");
  const f = s.match(/^(-?\d*\.?\d+)\s*\/\s*(\d*\.?\d+)$/);
  if (f) return +f[1] / +f[2];
  return /^-?\d*\.?\d+$/.test(s) ? +s : null;
}
/* 숫자 칸 여럿. 다 맞을 때까지 확인해요. 틀린 칸에는 식에 숫자를 넣은 힌트, 두 번 틀리면 풀이 전체를 보여 줘요.
   rows: {label, formula, answer, hint, reveal, done} */
async function askNumbers(rows) {
  const ok = rows.map(() => false), tries = rows.map(() => 0), vals = rows.map(() => "");
  while (!ok.every(Boolean)) {
    ctl(`<div class="nums">${rows.map((r, i) => `<label class="num${ok[i] ? " ok" : ""}">
        <span class="num-q">${r.label}</span>${r.formula ? `<code>${r.formula}</code>` : ""}
        <input data-i="${i}" inputmode="decimal" autocomplete="off" placeholder="숫자" value="${esc(vals[i])}" ${ok[i] ? "disabled" : ""}>
        ${ok[i] ? `<small class="num-hint good">${r.done}</small>` : tries[i] ? `<small class="num-hint">${tries[i] >= 2 ? r.reveal : r.hint}</small>` : ""}</label>`).join("")}</div>
      <div class="sctl-acts"><button class="btn" id="numok">확인</button></div>`);
    const open = document.querySelector("#sctl input:not(:disabled)");
    if (open) open.focus();
    document.querySelectorAll("#sctl input").forEach(inp => inp.onkeydown = e => { if (e.key === "Enter") $("#numok").click(); });
    await click("#numok");
    document.querySelectorAll("#sctl input").forEach(inp => { vals[+inp.dataset.i] = inp.value; });
    rows.forEach((r, i) => {
      if (ok[i] || !vals[i].trim()) return;
      const v = parseNum(vals[i]);
      if (v !== null && Math.abs(v - r.answer) < 0.005) ok[i] = true; else tries[i]++;
    });
  }
}

/* ================= 마당 1. 미끄러운 나룻배 = MDP와 정책 ================= */
function planValid(plan) {      // 미끄러지지 않는다고 쳤을 때 보석에 닿는 계획인가 (3장의 결정적 탐색)
  let c = GRID.start;
  for (const a of plan) { if (isTerm(c)) break; c = move(c, a); }
  return c === GRID.gem;
}
function slipText(a, s, from) {
  if (s.dir === a) return s.to === from ? "뜻대로 가려 했지만 막혀서 제자리" : "뜻대로 갔다";
  return `${s.dir}쪽으로 밀렸다` + (s.to === from ? ", 막혀서 제자리" : "");
}
const endText = c => c === GRID.gem ? "보석에 닿았다 (+1)" : c === GRID.fire ? "불에 빠졌다 (−1)" : `보석에 닿지 못하고 ${c} 칸에서 끝났다`;
const logHtml = log => `<ol class="glog">${log.map(l => `<li>${l}</li>`).join("")}</ol>`;
function ferryData(plan, pol, skipped) {
  const po = planOdds(plan), qo = policyOdds(pol);
  return {
    scene: gridHtml(c => isTerm(c) ? {} : { html: pol[c] ? arrowSvg(pol[c]) : "" }, "mini") +
      `<p class="plan">plan ${plan.join(", ")}: 보석 ${pct(po.gem)}<br>policy 표: 보석 ${pct(qo.gem)}</p>`,
    line: (skipped ? SKIPPED : "") + `plan(${plan.join(", ")})으로는 보석에 닿을 확률이 ${pct(po.gem)}, policy 표로는 ${pct(qo.gem)}였어요. policy는 미끄러진 뒤에도 도착한 state의 action을 다시 보기 때문이에요.`
  };
}
// 한 번 띄우기. chooser가 칸에서 고른 행동대로 가고, 물살은 T대로 굴려요
async function sail(chooser, maxSteps, SAIL = SAIL_MS) {
  let c = GRID.start; const log = [];
  view(gridHtml(g => g === c ? { html: boatHtml } : {}));
  for (let t = 0; t < maxSteps && !isTerm(c); t++) {
    const a = chooser(c, t);
    if (!a) break;
    const s = sample(c, a);
    log.push(`${t + 1}번째, ${c} 칸에서 action ${a}: ${slipText(a, s, c)}`);
    c = s.to;
    view(gridHtml(g => g === c ? { html: boatHtml } : {}));
    ctl(logHtml(log));
    await wait(SAIL);
  }
  return { end: c, log };
}
async function ferryPlay() {
  await arrive(SPOT.ferry, "미끄러운 나루터까지 걸어가요");
  goal("미끄러운 나루터");
  openStage(ST("ferry"), stageBody);
  view(gridHtml(c => c === GRID.start ? { html: boatHtml } : {}));

  /* 1부: 계획. 3장에서 하던 대로 행동 순서를 짠다 */
  stageSay(SA("이 나루는 물살이 세다. action은 N, E, S, W 넷이지만 transition model은 이렇다. 고른 방향으로 갈 확률이 0.8이고 양옆으로 0.1씩 밀리며, 막히면 제자리다. 배는 (1,1) state에서 출발한다. 보석(+1)까지 가는 action 순서, 곧 plan을 다섯 개 짜라."));
  const plan = []; let runs = 0, last = "";
  for (;;) {
    ctl(`<p class="sctl-now">plan ${plan.length}/${PLAN_LEN}</p>
      <ol class="slots">${Array.from({ length: PLAN_LEN }, (_, i) => `<li>${plan[i] ? arrowSvg(plan[i]) + plan[i] : ""}</li>`).join("")}</ol>
      <div class="acts4">${[..."NESW"].map(a => `<button class="btn btn-2" data-v="${a}" ${plan.length >= PLAN_LEN ? "disabled" : ""}>${arrowSvg(a)}${a}<small>${KO_DIR[a]}</small></button>`).join("")}</div>
      <div class="sctl-acts"><button class="btn btn-2" data-v="undo" ${plan.length ? "" : "disabled"}>하나 지우기</button>
        <button class="btn" data-v="run" ${plan.length === PLAN_LEN ? "" : "disabled"}>배 띄우기${runs ? `<small>${runs}번 띄웠어요</small>` : ""}</button></div>
      ${runs >= 2 ? `<div class="sctl-acts"><button class="btn" data-v="next">policy로 넘어가기</button></div>` : ""}${last}`);
    const v = await getInput();
    if (v === "undo") plan.pop();
    else if (v === "next") break;
    else if (v === "run") {
      if (!planValid(plan)) { stageSay(SA("미끄러지지 않는다고 쳐도 이 순서로는 보석에 닿지 않는다. 먼저 deterministic하게 보석까지 가는 plan을 세워라. 바위(2,2)와 불(4,2)은 피해서다.")); continue; }
      stageSay(SA("plan대로 띄운다. 물살이 매번 굴린다."));
      const r = await sail((c, t) => plan[t], PLAN_LEN);
      runs++;
      const o = planOdds(plan);
      last = logHtml(r.log) + `<p class="result">${endText(r.end)}</p><p class="odds">계산하면 이 plan이 보석에 닿을 확률은 ${pct(o.gem)}, 불에 빠질 확률은 ${pct(o.fire)}이에요.</p>`;
      stageSay(SA(r.end === GRID.gem ? "이번엔 닿았다. 그래도 다시 띄워 봐라. 같은 plan이 늘 같은 결과를 내지는 않는다." : "물살이 plan을 틀어 놓았다. 한 번 밀리면 남은 순서는 쓸모가 없어진다."));
    } else plan.push(v);
  }

  /* 2부: 정책. 칸마다 행동을 적은 표 */
  const pol = {}; let ran = 0; last = "";
  const draw = boat => view(gridHtml(c => {
    if (isTerm(c) || c === GRID.wall) return {};
    return { cls: "pick" + (pol[c] ? " set" : ""), html: (pol[c] ? arrowSvg(pol[c]) : '<span class="gc-q">?</span>') + (c === boat ? boatHtml : "") };
  }));
  stageSay(SA("이번엔 순서 대신 표를 쓴다. state마다 할 action 하나를 적는 것이 policy다. 어느 칸에 떨어지든 그 칸의 action을 따른다. 칸을 누를 때마다 N, E, S, W가 돌아가며 바뀐다."));
  for (;;) {
    draw();
    const left = FREE.filter(c => !pol[c]).length, o = left ? null : policyOdds(pol), po = planOdds(plan);
    ctl(`<p class="sctl-now">policy 표 ${FREE.length - left}/${FREE.length}칸</p>
      <div class="sctl-acts"><button class="btn btn-2" data-v="table">사부의 표 보기</button>
        <button class="btn" data-v="run" ${left ? "disabled" : ""}>배 띄우기${ran ? `<small>${ran}번 띄웠어요</small>` : ""}</button></div>
      ${o ? `<p class="odds">이 표를 따르면 ${oddsText(o)}. 아까 plan은 보석 ${pct(po.gem)}였어요.</p>` : ""}
      ${ran >= 1 ? `<div class="sctl-acts"><button class="btn" data-v="done">정리 보기</button></div>` : ""}${last}`);
    const v = await getInput();
    if (v === "done") break;
    if (v === "table") {
      Object.assign(pol, optimalTable());
      stageSay(SA("living reward가 −0.03일 때의 optimal policy 표다(슬라이드 12쪽). 불 바로 왼쪽 칸은 북쪽, 불 아래 칸은 서쪽이다. 직접 바꿔 가며 확률이 어떻게 변하나 봐라."));
    } else if (v === "run") {
      const o2 = policyOdds(pol);
      stageSay(SA("표를 따라 띄운다. 밀려도 도착한 state의 action을 다시 본다."));
      const r = await sail(c => pol[c], 40, 260);
      ran++;
      draw(r.end);
      last = logHtml(r.log) + `<p class="result">${endText(r.end)}</p>`;
      stageSay(SA(o2.gem > po.gem ? "같은 물살인데 policy가 plan보다 낫다. 밀린 칸에서 action을 다시 고르기 때문이다." : "아직 plan만큼도 못 간다. 보석 쪽을 향하지 않은 칸이나 불 쪽으로 향한 칸이 없나 봐라."));
    } else if (v.startsWith("cell:")) {
      const c = v.slice(5);
      pol[c] = "NESW"[("NESW".indexOf(pol[c]) + 1) % 4];
    }
  }
  return ferryData(plan, pol, false);
}
const ferryStand = () => ferryData(["N", "N", "E", "E", "E"], optimalTable(), true);

/* ================= 마당 2. 할인 등불길 = 보상 수열과 할인 ================= */
// 슬라이드 23쪽: a에서 나가면 10, e에서 나가면 1. 결정적 이동, 보상은 나갈 때만
const PIER_OPTS = { a: ["Exit", "Right"], b: ["Left", "Right"], c: ["Left", "Right"], d: ["Left", "Right"], e: ["Exit", "Left"] };
const PIER_FAR = PIER.names.length - 1;
function pierValue(i, act, g) {
  const n = PIER.names[i];
  if (act === "Exit") return PIER.exitReward[n];
  return act === "Left" ? 10 * g ** i : 1 * g ** (PIER_FAR - i);
}
function pierFormula(i, act, g) {
  const n = PIER.names[i], v = trim(pierValue(i, act, g));
  if (act === "Exit") return `Exit ${v}`;
  return act === "Left" ? `${n}에서 left는 10 × ${g}^${i} = ${v}` : `${n}에서 right는 1 × ${g}^${PIER_FAR - i} = ${v}`;
}
const pierBest = (i, g) => PIER_OPTS[PIER.names[i]].reduce((b, a) => pierValue(i, a, g) > pierValue(i, b, g) + 1e-12 ? a : b);
const pierOpt = (i, g, pol) => pol[PIER.names[i]] && pierValue(i, pol[PIER.names[i]], g) >= pierValue(i, pierBest(i, g), g) - 1e-12;
const actHtml = a => a === "Exit" ? "Exit" : arrowSvg(a === "Left" ? "W" : "E") + a.toLowerCase();
function pierHtml(g, pol, opts = {}) {
  return `<div class="pier">${PIER.names.map((n, i) => {
    const rw = PIER.exitReward[n];
    return `<div class="pr${opts.pick ? " pick" : ""}${pol[n] ? " set" : ""}${opts.bad && opts.bad.includes(n) ? " bad" : ""}" data-c="${n}">
      <b>${n}</b>${rw ? `<em>나가면 ${rw}</em>` : ""}
      <span class="pr-act">${pol[n] ? actHtml(pol[n]) : "?"}</span></div>`;
  }).join("")}</div>`;
}
const gemRow = (seq, g) => `<div class="seq">${seq.map((r, i) => `<div class="sq"><i style="--s:${(0.45 + 0.55 * g ** i).toFixed(2)}"></i><b>${r}</b><small>× ${trim(g ** i)}</small></div>`).join("")}</div>`;
function discountData(pol, skipped) {
  return {
    scene: `<p class="plan">γ = 0.5: [1, 2, 3]은 2.75, [3, 2, 1]은 4.25</p>${pierHtml(PIER_GAMMA_HARD, pol)}<p class="plan">γ = ${PIER_GAMMA_HARD}에서 policy (슬라이드 23쪽 퀴즈 2)</p>`,
    line: (skipped ? SKIPPED : "") + `γ = 0.5에서 합이 같은 두 reward 수열의 utility가 2.75와 4.25로 갈렸어요. γ = ${PIER_GAMMA_HARD}에서는 d칸이 right로 가고, d칸에서 left와 right가 같아지는 γ는 1/√10 ≈ 0.316이었어요.`
  };
}
const pierBestTable = g => Object.fromEntries(PIER.names.map((n, i) => [n, pierBest(i, g)]));
async function discountPlay() {
  await arrive(SPOT.discount, "할인 등불길까지 걸어가요");
  goal("할인 등불길");
  openStage(ST("discount"), stageBody);

  /* 1부: 보상 수열의 효용 (슬라이드 21쪽) */
  const G1 = 0.5;
  view(gemRow([1, 2, 3], G1) + gemRow([3, 2, 1], G1));
  stageSay(SA(`reward가 걸음마다 하나씩 나온다. 합은 둘 다 6인 reward 수열이 둘 있다. 한 층 내려갈 때마다 discount factor γ를 한 번 곱한다. γ = ${G1}로 utility U = r₀ + γr₁ + γ²r₂를 계산해라.`));
  await askNumbers([
    { label: "[1, 2, 3]의 utility", formula: "1 + γ × 2 + γ² × 3", answer: 2.75, hint: "1 + 0.5 × 2 + 0.25 × 3을 계산해요.", reveal: "1 + 1 + 0.75 = 2.75", done: "1 + 0.5 × 2 + 0.25 × 3 = 2.75" },
    { label: "[3, 2, 1]의 utility", formula: "3 + γ × 2 + γ² × 1", answer: 4.25, hint: "3 + 0.5 × 2 + 0.25 × 1을 계산해요.", reveal: "3 + 1 + 0.25 = 4.25", done: "3 + 0.5 × 2 + 0.25 × 1 = 4.25" }]);
  stageSay(SA("합은 둘 다 6인데 utility는 2.75와 4.25로 갈렸다. 큰 reward를 먼저 받는 쪽이 낫다. 이제 한 줄 나루로 간다."));
  ctl(`<div class="sctl-acts"><button class="btn" data-v="go">나루로</button></div>`);
  await pick("#sctl [data-v]");

  /* 2부: 슬라이드 23쪽 퀴즈 2. γ = 0.1일 때 칸마다 행동 */
  const pol = {}; let bad = [];
  const g2 = PIER_GAMMA_HARD;
  stageSay(SA(`a에서 Exit하면 10, e에서 Exit하면 1이다. transition은 deterministic이다. Exit 말고는 reward가 없고, n걸음 이동한 뒤 Exit하면 γⁿ × reward를 받는다. γ = ${g2}일 때 state마다 optimal policy를 정해라. 칸을 누를 때마다 바뀐다.`));
  for (;;) {
    view(pierHtml(g2, pol, { pick: true, bad }));
    const left = PIER.names.filter(n => !pol[n]).length;
    ctl(`<p class="sctl-now">γ = ${g2}, 칸 ${PIER.names.length - left}/${PIER.names.length}</p>
      <div class="sctl-acts"><button class="btn" data-v="check" ${left ? "disabled" : ""}>확인</button></div>`);
    const v = await getInput();
    if (v.startsWith("cell:")) {
      const n = v.slice(5), opts = PIER_OPTS[n], at = opts.indexOf(pol[n]);
      pol[n] = opts[(at + 1) % opts.length]; bad = bad.filter(b => b !== n);
    } else if (v === "check") {
      bad = PIER.names.filter((n, i) => !pierOpt(i, g2, pol));
      if (!bad.length) break;
      stageSay(SA("틀린 칸이 있다. 두 선택의 값을 비교해라. " + bad.map(n => { const i = PIER.names.indexOf(n); return PIER_OPTS[n].map(a => pierFormula(i, a, g2)).join(", "); }).join(". ") + ". 값이 큰 쪽이 policy다."));
    }
  }
  view(pierHtml(g2, pol));
  stageSay(SA("맞다. γ가 작으면 멀리 있는 10보다 가까운 1이 낫다. d에서는 right가 이긴다. 그러면 γ를 얼마로 하면 d에서 left와 right가 같아질까."));
  ctl(`<div class="sctl-acts"><button class="btn" data-v="go">다이얼로</button></div>`);
  await pick("#sctl [data-v]");

  /* 3부: 슬라이드 23쪽 퀴즈 3. d에서 left와 right가 같아지는 γ를 다이얼로 */
  const dI = PIER.names.indexOf("d");
  const dial = g => {
    const L = pierValue(dI, "Left", g), R = pierValue(dI, "Right", g), m = Math.max(L, R);
    view(`<div class="dial"><p class="dial-g">γ = <b>${g.toFixed(3)}</b></p>
      <div class="dbar"><span>left <small>10γ³ = ${trim(L)}</small></span><i style="width:${L / m * 100}%"></i></div>
      <div class="dbar"><span>right <small>γ = ${trim(R)}</small></span><i style="width:${R / m * 100}%"></i></div></div>`);
  };
  stageSay(SA("d에서 left는 세 걸음 뒤에 10이라 10γ³, right는 한 걸음 뒤에 1이라 γ다. 다이얼을 돌려 두 값이 같아지는 곳에 맞추고 확인을 눌러라."));
  ctl(`<input type="range" id="gdial" min="0.05" max="1" step="0.001" value="0.8" aria-label="γ 다이얼"><div class="sctl-acts"><button class="btn" id="gok">여기서 같다</button></div>`);
  dial(0.8);
  $("#gdial").oninput = () => dial(+$("#gdial").value);
  let tie = 0.8;
  for (;;) {
    await click("#gok");
    tie = +$("#gdial").value;
    if (Math.abs(tie - PIER_TIE_GAMMA) <= PIER_TIE_TOLERANCE) break;
    const L = pierValue(dI, "Left", tie), R = pierValue(dI, "Right", tie);
    stageSay(SA(`γ = ${tie.toFixed(3)}에서는 ${L > R ? "left" : "right"}가 더 크다. ${L > R ? "γ를 낮추면 left가 right보다 먼저 줄어든다." : "γ를 높이면 left가 right보다 빨리 커진다."}`));
  }
  stageSay(SA("맞다. 10γ³ = γ를 풀면 γ² = 1/10, γ ≈ 0.316이다. 이보다 크면 left가, 작으면 right가 낫다."));
  ctl(`<div class="sctl-acts"><button class="btn" data-v="go">정리 보기</button></div>`);
  await pick("#sctl [data-v]");
  return discountData(pol, false);
}
const discountStand = () => discountData(pierBestTable(PIER_GAMMA_HARD), true);

/* ================= 마당 3. 레이싱 수레 = 벨만 갱신을 층마다 손으로 ================= */
// 슬라이드 15쪽: T와 보상. 보상은 전이마다 붙어요.
const RACE = {
  Cool: { Slow: [{ to: "Cool", p: 1, r: 1 }], Fast: [{ to: "Cool", p: 0.5, r: 2 }, { to: "Warm", p: 0.5, r: 2 }] },
  Warm: { Slow: [{ to: "Cool", p: 0.5, r: 1 }, { to: "Warm", p: 0.5, r: 1 }], Fast: [{ to: "Overheated", p: 1, r: -10 }] }
};
const RACE_STATES = ["Cool", "Warm"];
const RACE_ACTS = ["Slow", "Fast"];
const raceQ = (s, a, Vk) => RACE[s][a].reduce((sum, t) => sum + t.p * (t.r + RACE_GAMMA * Vk[t.to]), 0);
const raceFormula = (s, a, k) => RACE[s][a].map(t => `${t.p} × (${trim(t.r)} + V${sub(k - 1)}(${t.to}))`).join(" + ");
const raceNumbers = (s, a, Vk) => RACE[s][a].map(t => `${t.p} × (${trim(t.r)} + ${trim(Vk[t.to])})`).join(" + ");
// 한 층 쌓기 (사부가 대신): V_{k+1}과 정책
function raceLayer(Vk) {
  const V = { Overheated: 0 }, pol = {};
  for (const s of RACE_STATES) {
    const q = Object.fromEntries(RACE_ACTS.map(a => [a, raceQ(s, a, Vk)]));
    pol[s] = q.Fast > q.Slow ? "Fast" : "Slow"; V[s] = q[pol[s]];
  }
  return { V, pol };
}
function raceTable(layers, upTo) {
  const rows = [];
  for (let k = layers.length - 1; k >= 0; k--) {
    const L = layers[k];
    rows.push(`<tr><th>V${sub(k)}</th>${["Cool", "Warm", "Overheated"].map(s => `<td class="${L && L[s] !== undefined ? "" : "blank"}${k === upTo ? " now" : ""}">${L && L[s] !== undefined ? trim(L[s]) : "?"}</td>`).join("")}</tr>`);
  }
  return `<table class="vt"><thead><tr><th></th><th class="cool">Cool</th><th class="warm">Warm</th><th class="over">Overheated</th></tr></thead><tbody>${rows.join("")}</tbody></table>
    <table class="tr-key"><caption>슬라이드 15쪽 transition과 reward</caption>
      <tr><th>Cool, Slow</th><td>Cool 1.0, +1</td></tr><tr><th>Cool, Fast</th><td>Cool 0.5, Warm 0.5, +2</td></tr>
      <tr><th>Warm, Slow</th><td>Cool 0.5, Warm 0.5, +1</td></tr><tr><th>Warm, Fast</th><td>Overheated 1.0, −10</td></tr></table>`;
}
function raceData(layers, skipped) {
  const rows = layers.map((L, k) => `V${sub(k)} = (${trim(L.Cool)}, ${trim(L.Warm)}, 0)`).join(", ");
  const last = layers.length - 1;
  return {
    scene: `<table class="vt mini"><thead><tr><th></th><th class="cool">Cool</th><th class="warm">Warm</th><th class="over">Over</th></tr></thead><tbody>${layers.map((L, k) => `<tr><th>V${sub(k)}</th><td>${trim(L.Cool)}</td><td>${trim(L.Warm)}</td><td>0</td></tr>`).reverse().join("")}</tbody></table>
      <p class="plan">policy: Cool이면 Fast, Warm이면 Slow</p>`,
    line: (skipped ? SKIPPED : "") + `${rows}. policy는 V₁부터 Cool이면 Fast, Warm이면 Slow로 그대로였고, discount가 없으니 value는 층마다 ${trim(layers[last].Cool - layers[last - 1].Cool)}씩 계속 커졌어요.`
  };
}
function raceStand() {
  const layers = [{ Cool: 0, Warm: 0, Overheated: 0 }];
  for (let k = 1; k <= RACE_ROUNDS + RACE_AUTO_ROUNDS; k++) layers.push(raceLayer(layers[k - 1]).V);
  return raceData(layers, true);
}
async function bellmanPlay() {
  await arrive(SPOT.bellman, "레이싱 수레까지 걸어가요");
  goal("레이싱 수레");
  openStage(ST("bellman"), stageBody);
  const layers = [{ Cool: 0, Warm: 0, Overheated: 0 }];
  const show = k => view(raceTable(layers.concat(k > layers.length - 1 ? [{}] : []), k));
  stageSay(SA("로봇 자동차는 Cool, Warm, Overheated 중 한 state에 있고 Slow나 Fast를 고른다. discount는 없다(γ = 1). 남은 걸음이 없으면 value는 0이다(V₀ = 0). 이 V₀에서 한 층씩 올라가며 모든 state의 value를 만든다. state마다 action별 Q를 구하고, 가장 큰 Q를 그 층의 V에 적는 것이 규칙이다."));
  ctl(`<div class="sctl-acts"><button class="btn" data-v="go">V₁ 만들기</button></div>`);
  show(0);
  await pick("#sctl [data-v]");

  for (let k = 1; k <= RACE_ROUNDS; k++) {
    const prev = layers[k - 1], cur = { Overheated: 0 };
    layers.push(cur);
    for (const s of RACE_STATES) {
      show(k);
      const q = {};
      const rows = RACE_ACTS.filter(a => !(s === "Warm" && a === "Fast")).map(a => ({
        label: `Q(${s}, ${a})`, formula: raceFormula(s, a, k), answer: raceQ(s, a, prev),
        hint: `V${sub(k - 1)} 값을 넣으면 ${raceNumbers(s, a, prev)}예요.`,
        reveal: `${raceNumbers(s, a, prev)} = ${trim(raceQ(s, a, prev))}`, done: `${raceNumbers(s, a, prev)} = ${trim(raceQ(s, a, prev))}`
      }));
      stageSay(SA(k === 1
        ? `${s}부터다. Q(s, a)는 transition마다 T × (reward + γ × V₀(다음 state))를 더한 것이다. 슬라이드 15쪽 표를 보며 구해라.${s === "Warm" ? " Warm에서 Fast는 확률 1.0으로 Overheated, reward −10이라 이길 수 없어서 건너뛴다." : ""}`
        : `이번엔 V${sub(k - 1)} 층을 읽어 V${sub(k)} 층을 만든다. ${s}의 Q를 구해라. 왼쪽 표에서 V${sub(k - 1)} 줄을 읽으면 된다.${s === "Warm" ? " Warm의 Fast는 여전히 −10이라 건너뛴다." : ""}`));
      await askNumbers(rows);
      for (const a of RACE_ACTS) q[a] = raceQ(s, a, prev);
      // 가장 큰 Q를 고른다
      for (;;) {
        ctl(`<p class="sctl-now">V${sub(k)}(${s})에 적을 값은 더 큰 Q예요</p>
          <div class="sctl-acts">${RACE_ACTS.map(a => `<button class="btn btn-2 qpick" data-v="${a}">Q(${s}, ${a})<b>${trim(q[a])}</b></button>`).join("")}</div>`);
        const a = await pick("#sctl [data-v]");
        if (q[a] >= Math.max(...Object.values(q)) - 1e-9) { cur[s] = q[a]; break; }
        stageSay(SA(`V는 action 중 가장 좋은 쪽의 Q다. Q(${s}, ${a})는 ${trim(q[a])}인데 더 큰 값이 있다.`));
      }
      stageSay(SA(`V${sub(k)}(${s}) = ${trim(cur[s])}. ${s}에서는 ${q.Fast > q.Slow ? "Fast" : "Slow"}가 더 낫다.`));
      show(k);
      await wait(700);
    }
  }
  // 사부가 같은 규칙으로 더 쌓는다
  const stack = () => {
    const n = layers.length - 1;
    show(n);
    stageSay(SA(n === RACE_ROUNDS
      ? `V₁은 (2, 1, 0), V₂는 (3.5, 2.5, 0)이다. 슬라이드 14쪽 표와 같다. 같은 규칙으로 한 층 더 쌓아 볼까.`
      : `V${sub(n)} = (${trim(layers[n].Cool)}, ${trim(layers[n].Warm)}, 0). Cool은 ${trim(layers[n].Cool - layers[n - 1].Cool)}만큼 커졌다. policy는 그대로고, discount가 없고 과열하지 않는 한 끝나지 않는 문제라 value는 끝없이 커진다.`));
    const more = n < RACE_ROUNDS + RACE_AUTO_ROUNDS;
    ctl(`<div class="sctl-acts">${more ? `<button class="btn btn-2" data-v="more">한 층 더 쌓기</button>` : ""}<button class="btn" data-v="go">정리 보기</button></div>`);
  };
  stack();
  for (;;) {
    const v = await pick("#sctl [data-v]");
    if (v === "go") break;
    layers.push(raceLayer(layers[layers.length - 1]).V);
    stack();
  }
  return raceData(layers, false);
}

/* ================= 마당 4. 등불 격자 = 가치 반복과 수렴 ================= */
const lampView = (V, pol, hot = []) => view(gridHtml(c => c === GRID.wall ? {} : {
  cls: "lamp" + (V[c] < 0 ? " neg" : "") + (hot.includes(c) ? " hot" : ""), label: false,
  html: `<b class="lv" style="--l:${Math.min(1, Math.abs(V[c])).toFixed(2)}">${fx2(V[c])}</b>${pol && pol[c] ? arrowSvg(pol[c]) : ""}`
}));
const deltaBars = deltas => `<div class="dbars" role="img" aria-label="쓸 때마다 가장 크게 바뀐 값">${deltas.map(d => `<i style="height:${Math.max(2, Math.min(100, (Math.log10(Math.max(d, 1e-9)) + 4) / 4 * 100))}%" title="${d.toFixed(5)}"></i>`).join("")}</div>
  <p class="dnote">막대는 iteration마다 가장 크게 바뀐 값이에요(로그 눈금). 바닥에 닿으면 ${CONVERGE_EPS}보다 작아져 converge한 거예요.</p>`;
const termsOf = (V, c, a, g) => T(c, a).map(t => `${trim(t.p)} × (${SWEEP_LIVING} + ${g} × ${fx2(V[t.to])}<sub>${t.to}</sub>)`).join(" + ");
function lanternData(runs, skipped) {
  const [a, b] = runs;
  return {
    scene: gridHtml(c => c === GRID.wall ? {} : { label: false, html: `<b class="lv mini-v">${fx2(a.V[c])}</b>${a.pol[c] ? arrowSvg(a.pol[c]) : ""}` }, "mini lamp-grid") +
      `<p class="plan">γ = ${a.gamma}: value ${a.k}번, policy ${a.polLast}번<br>γ = ${b.gamma}: value ${b.k}번, policy ${b.polLast}번</p>`,
    line: (skipped ? SKIPPED : "") + `γ = ${a.gamma}에서는 ${a.k}번 iteration해서 value가 converge했고, policy는 ${a.polLast}번째에 먼저 굳었어요. γ = ${b.gamma}로 낮추니 ${b.k}번 만에 converge했어요. discount가 셀수록 먼 곳의 reward가 빨리 사라지기 때문이에요.`
  };
}
const lanternStand = () => lanternData([runToConverge(SWEEP_GAMMA), runToConverge(SWEEP_GAMMA_FAST)], true);
// 한 판: byHand면 두 번째 쓸기의 두 칸을 직접 한다. 굳을 때까지 쓴 결과를 돌려줘요.
async function sweepRun(gamma, byHand) {
  let V = zeroV(), pol = {}, k = 0, polLast = 0;
  const deltas = [];
  const apply = r => {
    const delta = Math.max(...GCELLS.map(c => Math.abs(r.V[c] - V[c])));
    deltas.push(delta); k++;
    if (JSON.stringify(r.pol) !== JSON.stringify(pol)) polLast = k;
    V = r.V; pol = r.pol;
    return delta;
  };
  const status = (msg = "") => ctl(`<p class="sctl-now">iteration ${k}번${deltas.length ? `, 가장 크게 바뀐 값 ${deltas[deltas.length - 1].toFixed(5)}` : ""}</p>
    ${deltas.length ? deltaBars(deltas) : ""}${msg}`);
  lampView(V, null);
  stageSay(SA(byHand
    ? `state마다 등불이 있다. 처음엔 모두 꺼져 있다(V₀ = 0). noise 0.2, discount factor γ = ${gamma}, living reward 0이다. iteration 한 번마다 모든 state의 value를 Bellman update로 새로 정한다. 보석과 불 칸은 한 번 iteration하고 나면 늘 +1, −1이다(Exit).`
    : `이번엔 discount factor를 γ = ${gamma}로 낮춘다. 같은 규칙으로 converge할 때까지 iteration한다.`));
  ctl(`<div class="sctl-acts"><button class="btn" data-v="s">${byHand ? "첫 번째 iteration" : "converge할 때까지"}</button></div>`);
  await pick("#sctl [data-v]");
  if (byHand) {
    apply(sweep(V, gamma, SWEEP_LIVING));
    lampView(V, null);
    stageSay(SA("보석 칸이 +1, 불 칸이 −1이 됐다. 나머지는 아직 reward를 받을 길이 없어서 0이다. 이제 V₁ 층을 읽어 V₂ 층을 만든다. 두 칸은 네가 직접 한다."));
    const hot = [];
    const handV = {};
    for (const c of ["3,3", "3,2"]) {
      const r = sweep(V, gamma, SWEEP_LIVING), best = Math.max(...Object.values(r.q[c]));
      for (;;) {
        ctl(`<p class="sctl-now">${c} 칸 새 값 V₂ = 가장 큰 Q</p>
          <div class="qrows">${[..."NESW"].map(a => `<button class="qrow" data-v="${a}">${arrowSvg(a)}<span class="qf">${termsOf(V, c, a, gamma)}</span><b>= ${fx2(r.q[c][a])}</b></button>`).join("")}</div>`);
        const a = await pick("#sctl [data-v]");
        if (r.q[c][a] >= best - 1e-9) {
          handV[c] = best; hot.push(c);
          lampView({ ...V, ...handV }, null, hot);
          stageSay(SA(c === "3,3"
            ? `${c}은 E가 가장 크다. 보석으로 가는 길이 80%라 0.8 × 0.9 × 1 = 0.72가 들어온다. 보석 옆 등불이 먼저 켜졌다.`
            : `${c}은 불 바로 왼쪽이다. N이나 S는 10% 확률로 불에 들어가서 −0.09, E는 −0.72이고, W는 바위에 박아 버티니 0이다. 가장 큰 값 0이 들어간다.`));
          await wait(1100);
          break;
        }
        stageSay(SA("V는 네 Q 중 가장 큰 값이다. 더 큰 Q가 있다."));
      }
    }
    stageSay(SA("나머지 칸은 같은 규칙으로 사부가 한꺼번에 한다."));
    apply(sweep(V, gamma, SWEEP_LIVING));
    lampView(V, pol, GCELLS.filter(c => !isTerm(c)));
    status();
    await wait(1000);
  }
  // 굳을 때까지
  const done = () => deltas.length && deltas[deltas.length - 1] < CONVERGE_EPS;
  let auto = !byHand;
  for (let guard = 0; guard < 400; guard++) {
    if (!auto) {
      status(`<div class="sctl-acts"><button class="btn btn-2" data-v="one">iteration 한 번</button><button class="btn" data-v="auto">converge할 때까지</button></div>`);
      auto = await pick("#sctl [data-v]") === "auto";
      if (!auto) { apply(sweep(V, gamma, SWEEP_LIVING)); lampView(V, pol); if (done()) break; else continue; }
    }
    apply(sweep(V, gamma, SWEEP_LIVING));
    lampView(V, pol); status();
    if (done()) break;
    await wait(SWEEP_AUTO_MS);
  }
  lampView(V, pol); status();
  stageSay(SA(`${k}번 iteration하니 value가 거의 안 변한다(convergence). policy는 ${polLast}번째 iteration부터 그대로였다. value가 다 굳기 전에 policy가 먼저 converge할 수 있다.`));
  return { gamma, k, V, pol, deltas, polLast };
}
async function lanternPlay() {
  await arrive(SPOT.lantern, "등불 격자까지 걸어가요");
  goal("등불 격자");
  openStage(ST("lantern"), stageBody);
  const runs = [await sweepRun(SWEEP_GAMMA, true)];
  const summary = () => `<ol class="board">${runs.map(r => `<li>γ = ${r.gamma}: value ${r.k}번, policy ${r.polLast}번째에 굳음</li>`).join("")}</ol>`;
  ctl(`${summary()}<div class="sctl-acts"><button class="btn btn-2" data-v="fast">γ를 ${SWEEP_GAMMA_FAST}로 낮춰 다시</button></div>`);
  await pick("#sctl [data-v]");
  runs.push(await sweepRun(SWEEP_GAMMA_FAST, false));
  stageSay(SA(`discount factor가 γ = ${SWEEP_GAMMA_FAST}면 ${runs[1].k}번, ${SWEEP_GAMMA}면 ${runs[0].k}번이다. γᵏ가 빨리 0으로 가니 먼 곳의 reward가 금방 사라져서 일찍 converge한다.`));
  ctl(`${summary()}<div class="sctl-acts"><button class="btn" data-v="go">정리 보기</button></div>`);
  await pick("#sctl [data-v]");
  return lanternData(runs, false);
}

/* ================= 장 손잡이 ================= */
CHAPTER.outro = async () => {
  await arrive(SPOT.exit, "여울 건너 다음 장 쪽으로 걸어가요");
  say("여울 나루를 건넜다.");
};

// 길가 표지판 (마당 이름)
function drawSigns() {
  const sign = (x, text) => { const m = document.createElement("div"); m.className = "mark sign"; m.style.left = x + "px"; m.style.top = groundY(x) + "px"; m.innerHTML = `<span>${text}</span>`; $("#signs").appendChild(m); };
  sign(SPOT.ferry + 60, "7-1 미끄러운 나룻배");
  sign(SPOT.discount + 60, "7-1 할인 등불길");
  sign(SPOT.bellman + 60, "7-2 레이싱 수레");
  sign(SPOT.lantern + 60, "7-2 등불 격자");
  sign(SPOT.exit + 160, "다음 장 쪽 나루");
}

drawSigns();
runChapter(STATIONS, {
  ferry: { play: ferryPlay, stand: ferryStand },
  discount: { play: discountPlay, stand: discountStand },
  bellman: { play: bellmanPlay, stand: raceStand },
  lantern: { play: lanternPlay, stand: lanternStand }
});
