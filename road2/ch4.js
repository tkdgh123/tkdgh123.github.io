/* 4장 운무봉의 여덟 마당. 알고리즘 규칙이 곧 놀이 규칙이에요.
   능선(4-1): 안개 능선, 재시작 부적, 온도 화로, 분신 셋, 칸 없는 비탈
   평지: 변덕 청소 사당(4-2), 눈 감은 청소기(4-3), 지도 없는 동굴(4-4)
   마당마다 play(놀이)는 정리에 쓸 자료를 돌려주고, stand(건너뛰었을 때)는 규칙대로 대신 해 본 자료를 돌려줘요. */

/* ================= 능선 손잡이 ================= */
function drawStones() {
  $("#stones").innerHTML = RIDGE.map((h, i) =>
    `<button class="stone" data-col="${i}" style="left:${colX(i)}px;top:${colY(i)}px" tabindex="-1" aria-label="${i}번 칸">
       <span class="stone-num">${h}</span></button>`).join("");
}
const stoneEl = i => $(`.stone[data-col="${i}"]`);
function lightStones(cols) {
  document.querySelectorAll(".stone.lit").forEach(s => s.classList.remove("lit", "here", "picked"));
  cols.forEach(c => { const s = stoneEl(c); if (s) s.classList.add("lit"); });
}
const drawTrail = cols => $("#trail").setAttribute("points", cols.map(c => `${colX(c)},${-hAt(c) * HEIGHT_PX - 10}`).join(" "));
// 칸 사이(소수 칸)의 높이도 땅 곡선에서 읽어요
const hAt = c => -groundY(colX(c)) / HEIGHT_PX;
// 같은 칸, 같은 종류 이름표는 하나로 합쳐요
function markCol(col, text, cls) {
  const same = $(`#marks .mark[data-col="${col}"][data-k="${cls}"]`);
  if (same) { same.firstChild.textContent += ", " + text; return; }
  const m = markAt(colX(col), colY(col), text, cls);
  m.dataset.col = col; m.dataset.k = cls;
}
// 가장 좋은 이웃 (양쪽이 같으면 오른쪽)
function bestNeighbor(c) {
  const L = c > 0 ? RIDGE[c - 1] : -Infinity, R = c < LAST_COL ? RIDGE[c + 1] : -Infinity;
  return R >= L ? { col: c + 1, h: R, dir: "right" } : { col: c - 1, h: L, dir: "left" };
}
function climb(c) { const path = [c]; for (let b = bestNeighbor(c); b.h > RIDGE[c]; b = bestNeighbor(c)) { c = b.col; path.push(c); } return path; }
async function poof(col) {
  $("#hero").classList.add("poof"); await wait(260);
  World.teleport(colX(col)); await wait(60);
  $("#hero").classList.remove("poof");
}
// 능선 전체 보기. 좁은 화면이면 위에 작은 능선 지도를 띄워 주인공 위치를 점으로 보여요
function overview() {
  const w = colX(LAST_COL) - colX(0) + COL_W * 2.2, h = (Math.max(...RIDGE) - Math.min(...RIDGE)) * HEIGHT_PX + 360;
  const whole = World.frameBox((colX(0) + colX(LAST_COL)) / 2, (colY(TOP_COL) + colY(0)) / 2 - 40, w, h, 0.42);
  const mm = $("#minimap");
  mm.hidden = whole;
  if (!whole) mm.innerHTML = ridgeSvg({ marks: [{ col: TOP_COL, label: `진짜 정상 ${RIDGE[TOP_COL]}`, cls: "top" }], extra: `<g id="mm-clones"></g><circle id="mm-hero" r="8" class="mm-hero"/>` });
}

/* 능선 그림 (정리 1컷). paths: [{cols, cls}], marks: [{col, label, cls}]. 칸 번호는 소수여도 돼요 */
const RS = { W: 380, H: 210, pad: 16, max: 112 };  // 위쪽에 이름표 자리를 남겨요
const rsX = i => RS.pad + i * (RS.W - RS.pad * 2) / LAST_COL, rsY = h => RS.H - RS.pad - h * (RS.H - RS.pad * 2) / RS.max;
function ridgeSvg({ paths = [], marks = [], extra = "" }) {
  const { W, H, pad } = RS, x = rsX, y = rsY;
  let curve = "";
  for (let c = 0; c <= LAST_COL + 1e-6; c += 0.25) curve += `${x(c).toFixed(1)},${y(hAt(c)).toFixed(1)} `;
  const pathEls = paths.map(p => `<polyline points="${p.cols.map(c => `${x(c).toFixed(1)},${(y(hAt(c)) - 6).toFixed(1)}`).join(" ")}" class="rs-path ${p.cls || ""}"/>` +
    `<circle cx="${x(p.cols[0])}" cy="${y(hAt(p.cols[0])) - 6}" r="4" class="rs-start ${p.cls || ""}"/>`).join("");
  // 글자가 그림 밖으로 나가지 않게 양 끝에서는 안쪽으로 붙이고, 시도 결과는 점 아래에 써요
  const anchor = c => c < 3 ? "start" : c > LAST_COL - 3 ? "end" : "middle";
  const markEls = marks.map(m => { const below = m.cls === "try", cy = y(hAt(m.col)) - 6;
    return `<g class="rs-mark ${m.cls || ""}"><circle cx="${x(m.col)}" cy="${cy}" r="6"/>
    <text x="${x(m.col)}" y="${below ? cy + 24 : cy - 14}" text-anchor="${anchor(m.col)}">${m.label}</text></g>`; }).join("");
  return `<svg class="ridge-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="능선 높이 그림">
    <polygon points="${pad},${H - pad} ${curve} ${W - pad},${H - pad}" class="rs-land"/>
    <text x="${pad}" y="${H - 4}" class="rs-axis">칸(state)</text><text x="${pad}" y="12" class="rs-axis">높이(objective function)</text>
    ${pathEls}${markEls}${extra}</svg>`;
}
const SKIPPED = "놀이를 건너뛰어서 규칙대로 대신 해 본 결과예요. ";

/* ================= 마당 1. 안개 능선 = 언덕 오르기 ================= */
function hillData(path, skipped) {
  const end = path[path.length - 1];
  return {
    scene: ridgeSvg({ paths: [{ cols: path }], marks: [{ col: end, label: `멈춘 곳 ${RIDGE[end]}`, cls: "stop" }, { col: TOP_COL, label: `진짜 정상 ${RIDGE[TOP_COL]}`, cls: "top" }] }),
    line: (skipped ? SKIPPED : "") + `${path[0]}번 칸에서 ${path.length - 1}걸음 올라 높이 ${RIDGE[end]}에서 멈췄어요. 양옆보다 높을 뿐 가장 높은 곳은 아니었어요.`
  };
}
async function hillPlay() {
  await arrive(colX(START_COL), "오른쪽 능선 입구까지 걸어가요", 2500);
  $("#hint").classList.add("gone");
  document.body.classList.add("fogged");
  goal("가장 높은 봉우리를 찾아요. 안개 때문에 바로 옆 발판만 보여요");
  say("<b>사부</b> 더 높은 쪽으로 한 발. 더 높은 곳이 없으면 그 자리에서 멈춘다.");
  let cur = START_COL;
  const path = [cur];
  const choose = () => live(new Promise(res => {
    const d = dock(`
      <button class="btn btn-2 step" data-c="left" ${cur === 0 ? "disabled" : ""}>왼쪽 발판 <b>${cur > 0 ? RIDGE[cur - 1] : "없음"}</b></button>
      <button class="btn btn-2 step stop" data-c="stop">여기서 멈춘다<small>지금 ${RIDGE[cur]}</small></button>
      <button class="btn btn-2 step" data-c="right">오른쪽 발판 <b>${RIDGE[cur + 1]}</b></button>`);
    d.querySelectorAll("button").forEach(b => b.onclick = () => res(b.dataset.c));
    document.querySelectorAll(".stone").forEach(s => s.onclick = () => {
      const c = +s.dataset.col;
      if (c === cur - 1) res("left"); else if (c === cur + 1) res("right"); else if (c === cur) res("stop");
    });
    World.onKey = k => res(k);
  }));
  for (;;) {
    lightStones([cur - 1, cur, cur + 1]);
    stoneEl(cur).classList.add("here");
    const c = await choose();
    const best = bestNeighbor(cur);
    if (c === "stop") {
      if (best.h > RIDGE[cur]) { say(`<b>사부</b> 아직 ${best.h}짜리 neighbor가 있다.`); continue; }
      break;
    }
    if (best.h <= RIDGE[cur]) { say("<b>사부</b> 양옆이 모두 지금보다 낮다. 규칙대로라면?"); continue; }
    if (c !== best.dir) { say("<b>사부</b> 가장 높은 neighbor로 간다."); continue; }
    say("");
    cur = best.col; path.push(cur); drawTrail(path);
    dock("");
    await walk(colX(cur));
  }
  World.onKey = null;
  document.querySelectorAll(".stone").forEach(s => s.onclick = null);
  dock("");
  say("여기가 정상인가?");
  await wait(1300);
  // 안개가 걷히고 능선 전체가 보여요
  document.body.classList.remove("fogged");
  $("#stones").classList.add("all");
  lightStones([]);
  overview();
  markCol(cur, `멈춘 곳 ${RIDGE[cur]}`, "stop");
  markCol(TOP_COL, `진짜 정상 ${RIDGE[TOP_COL]}`, "top");
  say("안개가 걷혔다. 진짜 정상은 저 멀리 있었다.");
  goal("안개 능선 끝");
  dock(`<button class="btn" id="go">정리 보기</button>`);
  await click("#go");
  return hillData(path, false);
}

/* ================= 마당 2. 재시작 부적 = 무작위 재시작 ================= */
function restartData(tries, skipped) {
  const best = tries.reduce((a, t) => RIDGE[t.end] > RIDGE[a.end] ? t : a);
  const ends = {};
  tries.forEach((t, i) => (ends[t.end] = ends[t.end] || []).push(i + 1));
  return {
    scene: ridgeSvg({ paths: tries.map((t, i) => ({ cols: t.path, cls: "t" + i })), marks: Object.entries(ends).map(([c, n]) => ({ col: +c, label: `${n.join(", ")}번 부적`, cls: "try" })) }),
    line: (skipped ? SKIPPED : "") + `세 번 떨어진 곳은 ${tries.map(t => t.start + "번").join(", ")} 칸이었고, 남긴 결과는 높이 ${RIDGE[best.end]}예요.`
  };
}
const randomTry = () => { const s = Math.random() * RIDGE.length | 0, path = climb(s); return { start: s, end: path[path.length - 1], path }; };
async function restartPlay() {
  overview();
  markCol(TOP_COL, `진짜 정상 ${RIDGE[TOP_COL]}`, "top");
  if (World.hero.x < colX(0) || World.hero.x > colX(LAST_COL)) await poof(FAKE_COL);
  goal("재시작 부적 3장. 아무 데나 떨어져 처음부터 다시 올라요");
  say("<b>사부</b> 갇히면 다른 곳에서 처음부터 다시 오른다. 그중 가장 좋은 것을 남긴다.");
  const tries = [];
  const board = () => tries.map((t, i) => `<li>${i + 1}번 부적: ${t.start}번 칸에 떨어져 높이 <b>${RIDGE[t.end]}</b></li>`).join("");
  for (let k = 0; k < 3; k++) {
    dock(`<ol class="board">${board()}</ol><button class="btn" id="go">부적 쓰기 <small>남은 ${3 - k}장</small></button>`);
    await click("#go");
    dock(`<ol class="board">${board()}</ol>`);
    const t = randomTry();
    await poof(t.start);
    World.hero.speedMul = 1.8;
    for (let i = 1; i < t.path.length; i++) { drawTrail(t.path.slice(0, i + 1)); await walk(colX(t.path[i])); }
    World.hero.speedMul = 1;
    tries.push(t);
    markCol(t.end, `${k + 1}번 ${RIDGE[t.end]}`, "try");
    await wait(500);
  }
  const best = Math.max(...tries.map(t => RIDGE[t.end]));
  say(best === RIDGE[TOP_COL] ? "세 번 중 가장 좋은 결과, 진짜 정상을 남긴다." : `세 번 모두 진짜 정상 비탈에 떨어지지 못했다. 가장 좋은 건 ${best}.`);
  dock(`<ol class="board">${board()}</ol><button class="btn" id="go">정리 보기</button>`);
  await click("#go");
  return restartData(tries, false);
}

/* ================= 마당 3. 온도 화로 = 담금질 모사 ================= */
// 한 걸음: 아무 이웃 하나, 같거나 좋으면 가고 나쁘면 e^(−ΔE/T) 확률로만 감
function annealStep(cur, T) {
  const n = cur === 0 ? 1 : cur === LAST_COL ? LAST_COL - 1 : cur + (Math.random() < 0.5 ? -1 : 1);
  const dE = RIDGE[cur] - RIDGE[n];
  const p = dE <= 0 ? 1 : Math.exp(-dE / T), roll = Math.random();
  return { n, dE, p, roll, take: dE <= 0 || roll < p };
}
function annealRun(kind) {
  let cur = FAKE_COL, T = ANNEAL.T0, t = 0, bad = 0;
  while (T >= ANNEAL.T_STOP) { const s = annealStep(cur, T); if (s.take) { if (s.dE > 0) bad++; cur = s.n; } t++; T = ANNEAL.T0 * Math.pow(ANNEAL[kind], t); }
  return { kind, end: cur, steps: t, bad };
}
const kindName = k => k === "slow" ? "천천히" : "빨리";
function annealData(runs, skipped) {
  const ends = {};
  runs.forEach(r => (ends[r.end] = ends[r.end] || []).push(`${kindName(r.kind)} ${RIDGE[r.end]}`));
  return {
    scene: ridgeSvg({ marks: [{ col: FAKE_COL, label: "출발", cls: "stop" }, ...Object.entries(ends).map(([c, l]) => ({ col: +c, label: l.join(", "), cls: "try" }))] }),
    line: (skipped ? SKIPPED : "") + runs.map(r => `${kindName(r.kind)} 식혔을 때 ${r.steps}걸음, 내리막 ${r.bad}번 받고 높이 ${RIDGE[r.end]}`).join(". ") + "."
  };
}
async function annealPlay() {
  overview();
  markCol(TOP_COL, `진짜 정상 ${RIDGE[TOP_COL]}`, "top");
  await poof(FAKE_COL);
  goal(`온도 화로. 처음 멈췄던 local maximum(높이 ${RIDGE[FAKE_COL]})에서 출발해요`);
  say("<b>사부</b> 아무 neighbor나 하나 뽑는다. 좋으면 가고, 나쁘면 temperature만큼만 운에 맡긴다.");
  let cur = FAKE_COL;
  const fmt = T => T.toFixed(T < 10 ? 2 : 1);
  const furnace = (T, s, extra = "") => `
    <div class="furnace">
      <div class="f-temp"><span>temperature T</span><b>${fmt(T)}</b><i style="--t:${Math.min(1, T / ANNEAL.T0)}"></i></div>
      <div class="f-step">${s ? (s.dE <= 0
        ? `${s.n}번 칸(${RIDGE[s.n]})은 같거나 더 높아요. 그냥 가요.`
        : `${s.n}번 칸(${RIDGE[s.n]})은 ΔE = ${s.dE}만큼 나빠요. e^(−${s.dE}/${fmt(T)}) = <b>${s.p.toFixed(2)}</b>
           <span class="f-bar"><i style="width:${s.p * 100}%"></i><em style="left:${s.roll * 100}%"></em></span>
           주사위 ${s.roll.toFixed(2)}, ${s.take ? "확률 안이라 <b>내려가요</b>" : "확률 밖이라 <b>안 가요</b>"}`) : "한 걸음을 뽑아 보세요."}</div>
      ${extra}
    </div>`;
  // 처음 세 걸음은 손으로 뽑아 보기 (T = T0)
  let s = null;
  for (let i = 0; i < 3; i++) {
    dock(furnace(ANNEAL.T0, s, `<button class="btn" id="go">한 걸음 뽑기 <small>${3 - i}번 남음</small></button>`));
    await click("#go");
    s = annealStep(cur, ANNEAL.T0);
    if (s.take) cur = s.n;
    dock(furnace(ANNEAL.T0, s));
    if (s.take) await walk(colX(cur)); else await wait(900);
  }
  // 이제 식히기를 골라 끝까지
  const runs = [];
  for (;;) {
    dock(furnace(ANNEAL.T0, s, `<div class="f-pick">
      <button class="btn btn-2" data-v="slow">천천히 식히기<small>T = 40 × 0.995^t</small></button>
      <button class="btn btn-2" data-v="fast">빨리 식히기<small>T = 40 × 0.85^t</small></button></div>`));
    say(runs.length ? "<b>사부</b> 다른 식히기로도 해 보아라." : "<b>사부</b> 어떻게 식힐지 골라라.");
    const kind = await pick("[data-v]");
    say("");
    await poof(FAKE_COL); cur = FAKE_COL;
    let T = ANNEAL.T0, t = 0, fast = 1, bad = 0;
    World.hero.speedMul = 5;
    while (T >= ANNEAL.T_STOP) {
      s = annealStep(cur, T);
      if (s.take) { if (s.dE > 0) bad++; cur = s.n; }
      World.hero.mode = "auto"; World.hero.target = colX(cur); World.hero.onArrive = null;
      t++; T = ANNEAL.T0 * Math.pow(ANNEAL[kind], t);
      if (t % fast === 0 || T < ANNEAL.T_STOP) {
        dock(furnace(T, s, `<p class="f-count">${t}걸음째, 지금 높이 ${RIDGE[cur]}, 받아 준 내리막 ${bad}번</p>
          ${kind === "slow" ? `<button class="btn btn-2" id="ff">${fast === 1 ? "빨리 감기" : "보통 빠르기"}</button>` : ""}`));
        const ff = $("#ff"); if (ff) ff.onclick = () => { fast = fast === 1 ? 6 : 1; };
        await wait(kind === "slow" ? 28 : 260);
      }
    }
    await walk(colX(cur));
    World.hero.speedMul = 1;
    runs.push({ kind, end: cur, steps: t, bad });
    markCol(cur, `${kindName(kind)} ${RIDGE[cur]}`, kind);
    const kinds = new Set(runs.map(r => r.kind));
    dock(furnace(T, s, `<p class="f-count">${t}걸음 만에 T가 ${ANNEAL.T_STOP}보다 작아져 멈췄어요. 도착 높이 <b>${RIDGE[cur]}</b>.</p>
      <div class="f-pick"><button class="btn btn-2" data-v="again">${kinds.size < 2 ? "다른 식히기로 해 보기" : "한 번 더"}</button>
      <button class="btn" data-v="go">정리 보기</button></div>`));
    if (await pick(".f-pick [data-v]") === "go") break;
  }
  return annealData(runs, false);
}

/* ================= 마당 4. 분신 셋 = 지역 빔 탐색 ================= */
const beamCandidates = beam => [...new Set(beam.flatMap(c => [c - 1, c + 1]).filter(c => c >= 0 && c <= LAST_COL))].sort((a, b) => a - b);
const topK = cand => [...cand].sort((a, b) => RIDGE[b] - RIDGE[a]).slice(0, BEAM_K);
function beamRun() {
  let beam = BEAM_START.slice(); const hist = [beam];
  for (;;) {
    const cand = beamCandidates(beam);
    if (Math.max(...cand.map(c => RIDGE[c])) <= Math.max(...beam.map(c => RIDGE[c]))) return hist;
    beam = topK(cand).sort((a, b) => a - b); hist.push(beam);
  }
}
function beamData(hist, skipped) {
  const last = hist[hist.length - 1], best = Math.max(...last.map(c => RIDGE[c]));
  const lost = BEAM_START.filter(c => ![c - 1, c + 1].some(n => hist[1] && hist[1].includes(n)));
  return {
    scene: ridgeSvg({ marks: [...BEAM_START.map(c => ({ col: c, label: "출발", cls: "stop" })), ...last.map(c => ({ col: c, label: `끝 ${RIDGE[c]}`, cls: "try" }))] }),
    line: (skipped ? SKIPPED : "") + `분신 셋이 ${BEAM_START.join(", ")}번 칸에서 출발해 ${hist.length - 1}번 옮기고 높이 ${best}에 닿았어요. ` +
      (lost.length ? `첫 번째에 ${lost.join(", ")}번 칸 분신의 successor는 낮아서 버려지고, 셋이 높은 쪽으로 몰렸어요. ` : "") +
      "부적 셋(random restart)은 서로 몰랐지만 분신 셋(local beam search)은 successor를 한데 모아 비교했어요."
  };
}
// 분신 그림: 주인공 그림을 복사해 이름(id)만 지워요
function placeClones(beam) {
  const els = [...document.querySelectorAll(".clone")];
  beam.forEach((c, i) => {
    let el = els[i];
    if (!el) { el = document.createElement("div"); el.className = "clone"; el.innerHTML = $("#hero").innerHTML.replace(/ id="[^"]*"/g, ""); $("#world").appendChild(el); }
    el.style.left = colX(c) + "px"; el.style.top = colY(c) + "px";
  });
  // 좁은 화면에서는 능선 지도에 분신 자리를 점으로 찍어요
  const mm = $("#mm-clones");
  if (mm) mm.innerHTML = beam.map(c => `<circle cx="${rsX(c)}" cy="${rsY(RIDGE[c]) - 6}" r="7" class="mm-clone"/>`).join("");
}
async function beamPlay() {
  overview();
  $("#hero").hidden = true;
  let beam = BEAM_START.slice();
  World.teleport(colX(beam[beam.length - 1]));
  placeClones(beam);
  goal("분신 셋. 셋의 successor를 모두 모아 가장 높은 세 곳(k = 3)만 남겨요");
  say("");
  const hist = [beam];
  for (let round = 0; ; round++) {
    const cand = beamCandidates(beam);
    if (Math.max(...cand.map(c => RIDGE[c])) <= Math.max(...beam.map(c => RIDGE[c]))) break;
    lightStones(cand);
    let next;
    if (round < 2) {
      next = await beamChoose(cand, round);
    } else {
      dock(`<p class="dock-note">이제 사부가 같은 규칙으로 옮겨요</p>`);
      await wait(700);
      next = topK(cand);
    }
    beam = next.sort((a, b) => a - b); hist.push(beam);
    lightStones([]);
    placeClones(beam);
    World.teleport(colX(beam[beam.length - 1]));
    await wait(700);
  }
  lightStones([]);
  const best = Math.max(...beam.map(c => RIDGE[c]));
  dock(`<p class="dock-note">successor 중에 지금 가장 높은 ${best}보다 높은 곳이 없어 멈췄어요.</p><button class="btn" id="go">정리 보기</button>`);
  await click("#go");
  return beamData(hist, false);
}
// 후보 칸을 셋 골라 '옮기기'. 가장 높은 셋이 아니면 사부가 바로잡아요
async function beamChoose(cand, round) {
  const want = topK(cand).map(c => RIDGE[c]).sort((a, b) => b - a).join();
  const picked = new Set();
  for (;;) {
    const draw = msg => {
      dock(`<p class="dock-note">${msg}</p>
        <div class="cand">${cand.map(c => `<button class="btn btn-2 cand-b${picked.has(c) ? " on" : ""}" data-v="${c}">${c}번 칸<b>${RIDGE[c]}</b></button>`).join("")}</div>
        <button class="btn" data-v="ok" ${picked.size === BEAM_K ? "" : "disabled"}>옮기기 <small>${picked.size}/${BEAM_K}</small></button>`);
      document.querySelectorAll(".stone.lit").forEach(s => s.classList.toggle("picked", picked.has(+s.dataset.col)));
    };
    draw(round === 0 ? "<b>사부</b> 셋이 각자 양옆을 봤다. 모두 모아 가장 높은 셋을 골라라." : `셋의 successor ${cand.length}곳 중 가장 높은 셋을 골라요`);
    for (;;) {
      const v = await live(new Promise(r => {
        document.querySelectorAll("#dock [data-v]").forEach(b => b.onclick = () => r(b.dataset.v));
        document.querySelectorAll(".stone.lit").forEach(s => s.onclick = () => r(s.dataset.col));
      }));
      if (v === "ok") break;
      const c = +v;
      if (picked.has(c)) picked.delete(c); else if (picked.size < BEAM_K) picked.add(c);
      draw(round === 0 ? "<b>사부</b> 셋이 각자 양옆을 봤다. 모두 모아 가장 높은 셋을 골라라." : `셋의 successor ${cand.length}곳 중 가장 높은 셋을 골라요`);
    }
    const got = [...picked].map(c => RIDGE[c]).sort((a, b) => b - a).join();
    if (got === want) { say(""); return [...picked]; }
    picked.clear();
    say("<b>사부</b> 더 높은 successor가 남았다. 누구의 successor인지는 따지지 않고 높이만 본다.");
  }
}

/* ================= 마당 5. 칸 없는 비탈 = 연속 공간 ================= */
const slopeAt = c => (hAt(c + 0.02) - hAt(c - 0.02)) / 0.04;   // 칸당 높이 변화(기울기)
function slopeRun() {
  let c = GRAD_START_X; const path = [c];
  for (let i = 0; i < 60; i++) { const d = GRAD_ALPHA * slopeAt(c); if (Math.abs(d) < 0.04) break; c += d; path.push(c); }
  return path;
}
function slopeData(path, skipped) {
  const end = path[path.length - 1], h = Math.round(hAt(end));
  return {
    scene: ridgeSvg({ paths: [{ cols: path }], marks: [{ col: end, label: `멈춘 곳 ${h}`, cls: "stop" }, { col: TOP_COL, label: `진짜 정상 ${RIDGE[TOP_COL]}`, cls: "top" }] }),
    line: (skipped ? SKIPPED : "") + `${path.length - 1}걸음 만에 gradient가 거의 0인 곳(높이 ${h})에서 멈췄어요. 비탈이 가파를 때 걸음이 길고 꼭대기에 가까울수록 짧아졌어요. 그래도 더 높은 봉우리는 몰랐어요(local optimum).`
  };
}
function gradArrow(c) {
  let el = $("#grad");
  if (!el) { el = document.createElement("div"); el.id = "grad"; el.className = "grad"; $("#marks").appendChild(el); }
  const g = slopeAt(c), len = Math.min(170, Math.abs(g) * 16 + 14);
  el.style.left = colX(c) + "px"; el.style.top = -hAt(c) * HEIGHT_PX + "px";
  el.innerHTML = `<svg width="${len + 12}" height="24" style="transform:scaleX(${g < 0 ? -1 : 1})" aria-hidden="true"><line x1="0" y1="12" x2="${len}" y2="12"/><path d="M${len - 2} 4 L${len + 10} 12 L${len - 2} 20Z"/></svg>
    <span>gradient ${g >= 0 ? "+" : ""}${g.toFixed(1)}</span>`;
}
async function slopePlay() {
  World.follow();
  World.teleport(colX(GRAD_START_X)); World.snapCam();
  $("#stones").classList.add("hide");
  goal("칸이 없는 비탈. 어디든 설 수 있어서 neighbor를 셀 수 없어요(continuous space)");
  say("<b>사부</b> 이 비탈엔 발판이 없다. 한 칸 옆도, 반 칸 옆도, 그 사이도 다 neighbor다.");
  dock(`<button class="btn" data-v="grid">격자를 씌워 보기</button>`);
  await pick("#dock [data-v]");
  $("#stones").classList.remove("hide"); $("#stones").classList.add("grid");
  say("<b>사부</b> 간격 δ마다 발판을 하나씩 두면 앞 마당들의 방법이 그대로 통한다. 촘촘할수록 정확하지만 칸이 늘어난다.");
  dock(`<button class="btn" data-v="go">격자(discretization)를 걷고 gradient로 가 보기</button>`);
  await pick("#dock [data-v]");
  $("#stones").classList.remove("grid"); $("#stones").classList.add("hide");
  say("<b>사부</b> 발밑 gradient가 오르막 쪽을 가리킨다. α × gradient만큼 그쪽으로 간다.");
  goal("gradient 쪽으로 한 발씩. 걸음 크기는 α × gradient예요");
  let c = GRAD_START_X; const path = [c];
  for (let i = 0; i < 60; i++) {
    gradArrow(c);
    const d = GRAD_ALPHA * slopeAt(c);
    if (Math.abs(d) < 0.04) break;
    if (i < 4) {
      dock(`<button class="btn" data-v="s">gradient 쪽으로 한 발 <small>이번 걸음 ${Math.abs(d).toFixed(2)}칸</small></button>`);
      await pick("#dock [data-v]");
    } else if (i === 4) { dock(`<p class="dock-note">같은 규칙으로 계속 가요</p>`); }
    c += d; path.push(c);
    drawTrail(path);
    await walk(colX(c));
    if (i >= 4) await wait(250);
  }
  dock("");
  say("gradient가 거의 0이다. 여기가 정상인가?");
  await wait(1200);
  overview();
  $("#stones").classList.remove("hide");
  markCol(TOP_COL, `진짜 정상 ${RIDGE[TOP_COL]}`, "top");
  say("gradient는 가까운 꼭대기(local optimum)까지만 데려다준다.");
  dock(`<button class="btn" id="go">정리 보기</button>`);
  await click("#go");
  return slopeData(path, false);
}

/* ================= 진공청소기 세계 (4-2, 4-3) =================
   상태 번호는 교재 그대로: 1 A칸 둘 다 더러움, 2 B칸 둘 다 더러움, 3 A칸 A만 더러움, 4 B칸 A만 더러움,
   5 A칸 B만 더러움, 6 B칸 B만 더러움, 7 A칸 둘 다 깨끗, 8 B칸 둘 다 깨끗 */
const vac = n => { const k = n - 1; return { pos: k & 1 ? "B" : "A", dA: k & 4 ? 0 : 1, dB: k & 2 ? 0 : 1 }; };
const vacN = (pos, dA, dB) => 1 + (pos === "B" ? 1 : 0) + (dA ? 0 : 4) + (dB ? 0 : 2);
const isGoalVac = n => n === 7 || n === 8;
// 결정적 세계
function vacMove(n, a) {
  const v = vac(n);
  if (a === "Left") return vacN("A", v.dA, v.dB);
  if (a === "Right") return vacN("B", v.dA, v.dB);
  return v.pos === "A" ? vacN("A", 0, v.dB) : vacN("B", v.dA, 0);
}
// 변덕스러운 Suck: 더러운 칸이면 치우고 가끔 옆 칸까지, 깨끗한 칸이면 가끔 먼지를 흘림
function vacResults(n, a) {
  if (a !== "Suck") return [vacMove(n, a)];
  const v = vac(n), hereDirty = v.pos === "A" ? v.dA : v.dB;
  const out = hereDirty ? [vacMove(n, "Suck"), vacN(v.pos, 0, 0)] : [n, v.pos === "A" ? vacN("A", 1, v.dB) : vacN("B", v.dA, 1)];
  return [...new Set(out)];
}
// 작은 상태 그림: 두 칸, 청소기, 먼지
function vacSvg(n, cls = "") {
  const v = vac(n), dirt = x => `<g class="v-dirt"><circle cx="${x - 6}" cy="22" r="2.6"/><circle cx="${x}" cy="24" r="2.6"/><circle cx="${x + 5}" cy="21" r="2.6"/></g>`;
  const bot = x => `<g class="v-bot"><rect x="${x - 7}" y="7" width="14" height="13" rx="4"/><rect x="${x - 11}" y="18" width="10" height="3" rx="1.5"/></g>`;
  return `<svg class="vac ${cls}" viewBox="0 0 72 32" aria-label="state ${n}"><rect class="v-cell" x="1" y="1" width="34" height="30"/><rect class="v-cell" x="37" y="1" width="34" height="30"/>
    ${v.dA ? dirt(14) : ""}${v.dB ? dirt(52) : ""}${bot(v.pos === "A" ? 22 : 58)}</svg>`;
}
const ACTIONS = ["Left", "Suck", "Right"];

/* 무대: 덮개 안에 놀이판을 띄워요. 건너뛰기는 덮개 아래 단추로 */
function openStage(st, body) {
  openSheet("stage", `<p class="cuts-src">${srcLine(st)}</p>
    <div class="stage-main">${body}</div>
    <div class="qz-foot"><button class="btn btn-3" id="stage-pass">건너뛰기</button></div>`);
  $("#stage-pass").onclick = () => skipPhase();
}
const stageSay = html => { $("#ssay").innerHTML = html; };

/* ================= 마당 6. 변덕 청소 사당 = AND-OR 탐색 ================= */
// 나무 마디: { s, status: open|goal|loop, act, kids, tried }
function firstOpen(n, path) {
  if (n.status !== "open") return null;
  if (!n.act) return { node: n, path };
  for (const k of n.kids) { const f = firstOpen(k, [...path, n.s]); if (f) return f; }
  return null;
}
function treeHtml(n, cur) {
  const tag = n.status === "goal" ? "<em>goal</em>" : n.status === "loop" ? "<em>cycle</em>" : "";
  let h = `<div class="t-node"><div class="t-or ${n === cur ? "cur" : n.act ? "done" : n.status}">${vacSvg(n.s)}<b>${n.s}</b>${tag}</div>`;
  if (n.tried && n.tried.length) h += `<div class="t-fails">${n.tried.map(a => `<s>${a}</s>`).join("")}</div>`;
  if (n.act) h += `<div class="t-edge">${n.act}</div><div class="t-and${n.kids.length > 1 ? " many" : ""}"><i></i></div>
    <div class="t-kids">${n.kids.map(k => treeHtml(k, cur)).join("")}</div>`;
  return h + "</div>";
}
function planSeq(n) {
  if (n.status === "goal") return [];
  if (n.kids.length === 1) return [n.act, ...planSeq(n.kids[0])];
  const [a, b] = [...n.kids].sort((x, y) => (x.status === "goal") - (y.status === "goal"));
  return [n.act, `if State = ${a.s} then [${planSeq(a).join(", ")}] else [${planSeq(b).join(", ")}]`];
}
const planText = root => `[${planSeq(root).join(", ")}]`;
function attach(n, a, path) {
  const kids = vacResults(n.s, a).map(s => ({ s, status: isGoalVac(s) ? "goal" : [...path, n.s].includes(s) ? "loop" : "open", tried: [] }));
  return kids;
}
function andorData(root, skipped) {
  return {
    scene: `<div class="tree small">${treeHtml(root, null)}</div><p class="plan">${planText(root)}</p>`,
    line: (skipped ? "놀이를 건너뛰어서 교재의 해로 정리했어요. " : "") + "네모(OR node)에서는 action을 하나씩 골랐고, 동그라미(AND node)에서는 나올 수 있는 outcome을 모두 막았어요. 나무를 읽으면 위의 conditional plan이 돼요."
  };
}
function andorStand() {
  const root = { s: 1, status: "open", tried: [] };
  const steps = [[1, "Suck"], [5, "Right"], [6, "Suck"]];
  for (const [s, a] of steps) { const f = firstOpen(root, []); f.node.act = a; f.node.kids = attach(f.node, a, f.path); }
  return andorData(root, true);
}
async function andorPlay() {
  await arrive(SPOT.andor, "변덕 청소 사당까지 걸어가요");
  goal("변덕 청소 사당");
  openStage(STATIONS.find(s => s.id === "andor"), `
    <div class="stage-left"><div class="tree" id="tree"></div></div>
    <div class="stage-right"><p class="stage-say" id="ssay"></p><div id="sctl" class="sctl"></div></div>`);
  stageSay("<b>사부</b> 이 청소기의 Suck은 변덕스럽다. 더러운 칸을 치우다 가끔 옆 칸까지 치우고, 깨끗한 칸에서는 가끔 먼지를 흘린다. 1번 state에서 출발해, 무슨 일이 일어나도 둘 다 깨끗한 goal state(7, 8)에 닿는 conditional plan을 짜라.");
  const root = { s: 1, status: "open", tried: [] };
  for (;;) {
    const f = firstOpen(root, []);
    if (!f) break;
    const n = f.node;
    $("#tree").innerHTML = treeHtml(root, n);
    $("#sctl").innerHTML = `<p class="sctl-now">지금 고를 곳(OR node): state ${n.s}</p>${vacSvg(n.s, "big")}
      <p class="vac-key">빨간 네모가 청소기, 갈색 점이 먼지예요</p>
      <div class="sctl-acts">${ACTIONS.map(a => `<button class="btn btn-2" data-v="${a}" ${n.tried.includes(a) ? "disabled" : ""}>${a}</button>`).join("")}</div>`;
    const a = await pick("#sctl [data-v]");
    const kids = attach(n, a, f.path);
    const outs = kids.map(k => k.s);
    const loops = kids.filter(k => k.status === "loop").map(k => k.s);
    if (loops.length) {
      n.tried.push(a);
      stageSay(`<b>사부</b> ${n.s}번에서 ${a} 하면 결과는 ${outs.join(" 또는 ")}. ${loops.join(", ")}번은 이미 지나온 state라 cycle이다. cycle이 생기는 action은 failure로 치고 다른 action을 고른다.`);
      continue;
    }
    n.act = a; n.kids = kids;
    stageSay(outs.length > 1
      ? `<b>사부</b> ${a} 하면 결과는 ${outs.join(" 또는 ")} 중 하나다. 어느 쪽인지는 환경이 고르니 모두 대비해야 한다. 이것이 AND다.`
      : `<b>사부</b> ${a} 하면 결과는 ${outs[0]}번 하나뿐이다.${isGoalVac(outs[0]) ? " goal이다." : ""}`);
  }
  $("#tree").innerHTML = treeHtml(root, null);
  stageSay(`<b>사부</b> 잎이 모두 goal이다. conditional plan이 완성됐다.<span class="plan">${planText(root)}</span>`);
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn btn-2" data-v="test">환경이 고르게 세 번 돌려 보기</button><button class="btn" data-v="go">정리 보기</button></div><ol class="board" id="runs"></ol>`;
  for (;;) {
    const v = await pick("#sctl [data-v]");
    if (v === "go") break;
    $("#runs").innerHTML = [0, 1, 2].map(() => {
      let n = root; const log = [];
      while (n.status !== "goal") { const outs = vacResults(n.s, n.act), s2 = outs[Math.random() * outs.length | 0]; log.push(`${n.s}에서 ${n.act} 하니 ${s2}`); n = n.kids.find(k => k.s === s2); }
      return `<li>${log.join(", ")}. goal</li>`;
    }).join("");
  }
  return andorData(root, false);
}

/* ================= 마당 7. 눈 감은 청소기 = 믿음 상태 ================= */
const ALL8 = [1, 2, 3, 4, 5, 6, 7, 8];
const setText = b => `{${b.join(", ")}}`;
function beliefGrid(b, gone = [], cls = "") {
  return `<div class="bgrid ${cls}">${ALL8.map(n => `<div class="btile${b.includes(n) ? " on" : ""}${gone.includes(n) ? " gone" : ""}"><b>${n}</b>${vacSvg(n)}</div>`).join("")}</div>`;
}
function beliefData(hist, skipped) {
  const row = hist.map((h, i) => `${i ? `<span class="b-act">${h.a}</span>` : ""}${beliefGrid(h.b, [], "mini")}`).join("");
  return {
    scene: `<div class="b-hist">${row}</div><p class="b-two">observation이 있을 때: {1, 3}에서 Right 하면 predict {2, 4}, [B, Dirty]로 update {2}</p>`,
    line: (skipped ? "놀이를 건너뛰어서 교재의 action sequence로 정리했어요. " : "") +
      `보지 못하는 채로 ${hist.slice(1).map(h => h.a).join(", ")} 순서로 했더니 belief state 크기가 ${hist.map(h => h.b.length).join(", ")}개로 바뀌었어요. percept가 없으니 if 없이 action sequence만으로 풀렸어요.`
  };
}
function beliefStand() {
  let b = ALL8; const hist = [{ a: null, b }];
  for (const a of ["Right", "Suck", "Left", "Suck"]) { b = [...new Set(b.map(s => vacMove(s, a)))].sort(); hist.push({ a, b }); }
  return beliefData(hist, true);
}
async function beliefPlay() {
  await arrive(SPOT.belief, "눈 감은 청소기에게 걸어가요");
  goal("눈 감은 청소기");
  openStage(STATIONS.find(s => s.id === "belief"), `
    <div class="stage-left" id="bview"></div>
    <div class="stage-right"><p class="stage-say" id="ssay"></p><div id="sctl" class="sctl"></div></div>`);
  stageSay("<b>사부</b> 이 청소기는 아무것도 보지 못한다(sensorless). 자기가 어느 칸인지도, 어디가 더러운지도 모른다. 그래서 belief state는 여덟 state 전부다. action만으로 둘 다 깨끗한 state(7이나 8)를 확실하게 만들어라.");
  let b = ALL8; const hist = [{ a: null, b }];
  const view = (gone = []) => { $("#bview").innerHTML = beliefGrid(b, gone) + `<p class="b-now">belief state <b>${b.length}</b>개 ${setText(b)}</p>`; };
  const next = a => [...new Set(b.map(s => vacMove(s, a)))].sort();
  // belief state가 그대로인 action은 쓸모없어요. 한 번은 기록하고, 그 뒤로는 단추를 막아요.
  // 전에 있던 belief state로 돌아오면 그 사이 기록을 지워서 기록이 늘지 않게 해요.
  const same = a => setText(next(a)) === setText(b);
  let wasted = false;
  view();
  for (;;) {
    $("#sctl").innerHTML = `<div class="sctl-acts">${ACTIONS.map(a => `<button class="btn btn-2" data-v="${a}"${wasted && same(a) ? " disabled" : ""}>${a}</button>`).join("")}</div>
      <p class="b-seq">한 action: ${hist.slice(1).map(h => h.a).join(", ") || "아직 없음"}</p>
      ${wasted ? `<p class="b-seq">belief state가 그대로인 action은 막아 뒀어요.</p>` : ""}`;
    const a = await pick("#sctl [data-v]:not(:disabled)");
    const nb = next(a), useless = same(a);
    const back = useless ? -1 : hist.findIndex(h => setText(h.b) === setText(nb));
    const gone = b.filter(s => !nb.includes(s));
    view(gone); await wait(450);
    b = nb;
    if (back >= 0) hist.splice(back + 1); else hist.push({ a, b });
    view();
    if (b.every(isGoalVac)) break;
    if (useless) {
      wasted = true;
      stageSay(`<b>사부</b> ${a} 해도 ${setText(b)} 그대로다. 줄어든 것이 없으니 쓸모없는 action이다. 이런 건 한 번 해 봤으면 됐다. 이제부터는 막는다.`);
    } else if (back >= 0) stageSay(`<b>사부</b> 전에 있던 ${setText(b)}로 돌아왔다. 제자리를 돈 셈이니 그 사이 action은 지운다.`);
    else if (hist.length >= 5 && b.length > 2) stageSay("<b>사부</b> 먼저 한쪽 끝으로 몰면 적어도 자기 위치는 확실해진다.");
    else stageSay(`<b>사부</b> ${a} 하니 belief state가 ${setText(b)}로 바뀌었다.`);
  }
  stageSay(`<b>사부</b> 어디서 시작했든 이제 ${setText(b)}뿐이다. percept 없이 action sequence만으로 확실해졌다.`);
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="next">다음: 자기 칸만 보이는 청소기</button></div>`;
  await pick("#sctl [data-v]");
  // 두 번째 판: 예측과 갱신
  b = [1, 3]; view();
  stageSay("<b>사부</b> 이번엔 자기 칸만 보인다(partially observable). 지금 A칸이고 A는 더럽다. B는 모른다. 그래서 belief state는 {1, 3}이다. Right 해 보아라.");
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="Right">Right</button></div>`;
  await pick("#sctl [data-v]");
  b = [2, 4]; view([1, 3]); await wait(400); view();
  stageSay("<b>사부</b> 1은 2로, 3은 4로 옮겨 간다. 아직 보기 전이니 둘 다 가능하다. 이것이 predict다. 이제 observation을 받아라.");
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="see">observation 받기</button></div>`;
  await pick("#sctl [data-v]");
  view([4]); await wait(450); b = [2]; view();
  stageSay("<b>사부</b> [B, Dirty]가 보였다. 4는 B가 깨끗한 state라 이 observation과 맞지 않으니 지운다. 남은 것은 {2}. 이것이 update다. predict가 먼저, update가 다음이다.");
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">정리 보기</button></div>`;
  await pick("#sctl [data-v]");
  return beliefData(hist, false);
}

/* ================= 마당 8. 지도 없는 동굴 = 온라인 DFS ================= */
// 2×2 동굴: A B / C D. 에이전트는 이 표를 모르고, 칸마다 할 수 있는 행동만 알아요(슬라이드 5~7쪽)
const CAVE = { A: { Right: "B", Down: "C" }, B: { Down: "D", Left: "A" }, C: { Up: "A", Right: "D" }, D: { Up: "B", Left: "C" } };
const CAVE_ACTIONS = { A: ["Right", "Down"], B: ["Down", "Left"], C: ["Up", "Right"], D: ["Up", "Left"] };
function caveAgent() { return { cur: "A", prev: null, act: null, back: false, result: {}, untried: {}, unback: {}, seen: ["A"], steps: 0, backs: 0 }; }
// 지금 칸에 막 도착했을 때 표를 고쳐요 (ONLINE-DFS-AGENT의 앞부분)
function caveArrive(g) {
  const s = g.cur;
  if (!g.untried[s]) { g.untried[s] = CAVE_ACTIONS[s].slice(); g.unback[s] = g.unback[s] || []; }
  if (g.prev) { g.result[`${g.prev},${g.act}`] = s; if (!g.back) g.unback[s].unshift(g.prev); }
}
// 다음 행동: 안 해 본 것이 있으면 choice(없으면 맨 뒤), 없으면 되돌아가기, 그것도 없으면 끝(null)
function caveNext(g, choice) {
  const s = g.cur, u = g.untried[s];
  if (u.length) { const a = choice && u.includes(choice) ? choice : u[u.length - 1]; u.splice(u.indexOf(a), 1); return { a, back: false }; }
  if (!g.unback[s].length) return null;
  const to = g.unback[s].shift();
  const a = Object.keys(CAVE[s]).find(b => g.result[`${s},${b}`] === to);
  return { a, back: true };
}
function caveGo(g, mv) {
  g.prev = g.cur; g.act = mv.a; g.back = mv.back; g.cur = CAVE[g.cur][mv.a]; g.steps++;
  if (mv.back) g.backs++;
  if (!g.seen.includes(g.cur)) g.seen.push(g.cur);
}
function caveView(g, goalOn) {
  const cell = s => `<div class="cv-cell${g.seen.includes(s) ? " seen" : ""}${g.cur === s ? " here" : ""}"><b>${g.seen.includes(s) ? s : "?"}</b>${goalOn && s === "D" ? "<small>출구</small>" : ""}${g.cur === s ? '<i class="cv-me"></i>' : ""}</div>`;
  const rows = (obj, f) => ["A", "B", "C", "D"].filter(s => obj[s]).map(s => `<tr><th>${s}</th><td>${f(obj[s], s)}</td></tr>`).join("") || `<tr><td>비어 있음</td></tr>`;
  const res = Object.entries(g.result).map(([k, v]) => `<tr><th>${k.replace(",", ", ")}</th><td>${v}</td></tr>`).join("") || `<tr><td>비어 있음</td></tr>`;
  return `<div class="cave">${["A", "B", "C", "D"].map(cell).join("")}</div>
    <div class="cv-tables">
      <table><caption>untried</caption>${rows(g.untried, v => v.length ? v.join(", ") : "없음")}</table>
      <table><caption>result</caption>${res}</table>
      <table><caption>unbacktracked</caption>${rows(g.unback, v => v.length ? v.join(", ") : "없음")}</table>
    </div>`;
}
function caveFull(g) { for (let mv = caveNext(g); mv; mv = caveNext(g)) { caveGo(g, mv); caveArrive(g); } return g; }
function onlineData(steps1, g, skipped) {
  const res = Object.entries(g.result).map(([k, v]) => `result[${k.replace(",", ", ")}] = ${v}`).join("<br>");
  return {
    scene: `<div class="cv-learn">${res}</div>`,
    line: (skipped ? SKIPPED : "") + `출구 D까지 ${steps1}걸음. 출구가 없다고 친 두 번째 판에서는 ${g.steps - steps1}걸음 만에 전이 ${Object.keys(g.result).length}개를 배워 지도를 다 그렸고, 그중 ${g.backs}걸음은 막다른 곳에서 온 길로 실제로 걸어 돌아간 것이었어요.`
  };
}
function onlineStand() {
  const g = caveAgent(); caveArrive(g);
  caveGo(g, caveNext(g)); caveArrive(g); caveGo(g, caveNext(g)); caveArrive(g);   // A에서 Down, C에서 Right로 D (슬라이드 6쪽)
  const steps1 = g.steps;
  return onlineData(steps1, caveFull(g), true);
}
async function onlinePlay() {
  await arrive(SPOT.online, "동굴 입구까지 걸어가요");
  goal("지도 없는 동굴");
  openStage(STATIONS.find(s => s.id === "online"), `
    <div class="stage-left" id="cview"></div>
    <div class="stage-right"><p class="stage-say" id="ssay"></p><div id="sctl" class="sctl"></div></div>`);
  const g = caveAgent(); caveArrive(g);
  stageSay("<b>사부</b> 동굴 지도는 없다. 출구가 D라는 것과, 칸마다 갈 수 있는 방향만 안다. 어디로 가면 어디가 나오는지는 직접 가 봐야 안다. untried action 하나를 골라라.");
  let goalOn = true;
  const draw = () => { $("#cview").innerHTML = caveView(g, goalOn); };
  while (g.cur !== "D") {
    draw();
    $("#sctl").innerHTML = `<p class="sctl-now">${g.cur}칸의 untried action</p><div class="sctl-acts">${g.untried[g.cur].map(a => `<button class="btn btn-2" data-v="${a}">${a}</button>`).join("")}</div>`;
    const a = await pick("#sctl [data-v]");
    const from = g.cur;
    caveGo(g, caveNext(g, a)); caveArrive(g);
    stageSay(`<b>사부</b> ${from}칸에서 ${a} 하니 ${g.cur}칸이 나왔다. 그래서 result[${from}, ${a}] = ${g.cur}라고 적고, ${g.cur}칸의 unbacktracked에 ${from}칸을 넣어 돌아갈 길을 남긴다.`);
  }
  const steps1 = g.steps;
  goalOn = false; draw();
  stageSay(`<b>사부</b> 출구 D에 닿았다. ${steps1}걸음. 이번엔 출구가 없다고 치고 동굴 지도를 끝까지 그려 보자. untried action이 없으면 온 길로 걸어 돌아간다(backtrack).`);
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">지도 그리기 시작</button></div>`;
  await pick("#sctl [data-v]");
  let auto = false;
  for (;;) {
    const mv = caveNext(g);
    if (!mv) break;
    if (!auto) {
      $("#sctl").innerHTML = `<p class="sctl-now">${mv.back ? `${g.cur}칸에 untried action이 없어요. backtrack해요` : `${g.cur}칸의 untried action ${mv.a}`}</p>
        <div class="sctl-acts"><button class="btn" data-v="one">한 걸음</button><button class="btn btn-2" data-v="all">끝까지</button></div>`;
      auto = await pick("#sctl [data-v]") === "all";
    }
    const from = g.cur;
    caveGo(g, mv); caveArrive(g); draw();
    stageSay(mv.back
      ? `<b>사부</b> ${from}칸에서 더 해 볼 것이 없다. unbacktracked에서 ${g.cur}칸을 꺼내고, result 표에서 찾은 action(${mv.a})으로 실제로 걸어 돌아갔다.`
      : `<b>사부</b> ${from}칸에서 ${mv.a} 하니 ${g.cur}칸. result 표에 적었다.`);
    if (auto) await wait(650);
  }
  stageSay(`<b>사부</b> 어느 칸에도 untried action도, 돌아갈 곳(unbacktracked)도 남지 않았다. result 표가 곧 동굴 지도다.`);
  $("#sctl").innerHTML = `<div class="sctl-acts"><button class="btn" data-v="go">정리 보기</button></div>`;
  await pick("#sctl [data-v]");
  return onlineData(steps1, g, false);
}

/* ================= 장 손잡이 ================= */
CHAPTER.reset = () => {
  $("#stones").className = "";
  lightStones([]);
  document.querySelectorAll(".stone").forEach(s => s.onclick = null);
  drawTrail([]);
  document.querySelectorAll(".clone").forEach(c => c.remove());
};
CHAPTER.onFrame = () => {
  const dot = $("#mm-hero");
  if (dot) dot.style.display = $("#hero").hidden ? "none" : "";
  if (dot && !$("#minimap").hidden) {
    const h = World.hero;
    dot.setAttribute("cx", rsX((h.x - RIDGE_X0) / COL_W)); dot.setAttribute("cy", rsY(-h.y / HEIGHT_PX) - 6);
  }
  // 안개: 주인공 양옆 한 칸까지만 맑아요
  if (document.body.classList.contains("fogged")) {
    const [x] = World.heroScreen(), r = COL_W * 1.45 * World.cam.zoom, F = "rgba(221,228,232,.97)";
    $("#fog-veil").style.background = `linear-gradient(90deg, ${F} 0, ${F} ${x - r - 70}px, rgba(221,228,232,0) ${x - r + 30}px, rgba(221,228,232,0) ${x + r - 30}px, ${F} ${x + r + 70}px, ${F} 100%)`;
  }
};
CHAPTER.outro = async () => {
  await arrive(SPOT.exit, "고개 너머 5장 쪽으로 걸어가요");
  say("운무봉을 지났다.");
};

// 길가 표지판 (마당 이름)
function drawSigns() {
  const sign = (x, text) => { const m = document.createElement("div"); m.className = "mark sign"; m.style.left = x + "px"; m.style.top = groundY(x) + "px"; m.innerHTML = `<span>${text}</span>`; $("#signs").appendChild(m); };
  sign(colX(0) - 260, "4-1 운무봉 능선");
  sign(SPOT.andor + 60, "4-2 변덕 청소 사당");
  sign(SPOT.belief + 60, "4-3 눈 감은 청소기");
  sign(SPOT.online + 60, "4-4 지도 없는 동굴");
  sign(SPOT.exit + 160, "5장 쪽 고개");
}

drawStones(); drawSigns();
runChapter(STATIONS, {
  hill: { play: hillPlay, stand: () => hillData(climb(START_COL), true) },
  restart: { play: restartPlay, stand: () => restartData([randomTry(), randomTry(), randomTry()], true) },
  anneal: { play: annealPlay, stand: () => annealData([annealRun("slow"), annealRun("fast")], true) },
  beam: { play: beamPlay, stand: () => beamData(beamRun(), true) },
  slope: { play: slopePlay, stand: () => slopeData(slopeRun(), true) },
  andor: { play: andorPlay, stand: andorStand },
  belief: { play: beliefPlay, stand: beliefStand },
  online: { play: onlinePlay, stand: onlineStand }
});
