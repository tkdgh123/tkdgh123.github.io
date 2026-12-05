/* 원정: 4~7장을 왼쪽에서 오른쪽으로 걸으며 푸는 공부 길.
   ai.html의 자료와 함수(QB, SL, SECS, CHN, QZP, Store, grade, figHTML, xHTML, markSolved, esc, shuffle, LET, qKo)를 그대로 쓴다.
   그래서 aipage.py로 새 강의안(예: 7-3)을 넣으면 원정에도 바로 칸이 생긴다. */
(() => {
const IMG = "road/img/";
const SAVE_KEY = "ai-road-v1";
const GATE_SIZE = 6;            // 관문 하나의 문제 수
const BOSS_SIZE = 8;            // 보스 문제 수
const MAX_HEARTS = 3;
const NODE_GAP = 180;           // 지도에서 칸 사이(px)
const ZONE_PAD = 300;           // 구역 앞뒤 여백(px)
const STAND_LEFT_OF_NODE = 74;  // 지도에서 캐릭터가 칸 왼쪽에 서는 거리
const FIRST_DOOR_X = 520;       // 관문 안 첫 문 위치
const DOOR_GAP = 480;
const HERO_START_X = 140;
const STOP_BEFORE_DOOR = 160;
const WALK_PX_PER_MS = 0.6;
const WALK_MS_MIN = 450;
const WALK_MS_MAX = 2200;
const WIPE_MS = 520;            // 먹 붓 화면 전환 한쪽 시간 (road.css의 --rd-wipe와 같게)
const GOAL_RANK = { "B": 0, "B+": 1, "A": 2, "A+": 3 };

// 장마다 땅. mapX, mapY는 출정 지도 그림에서 그곳의 자리(%).
const LANDS = {
  4: { place: "운무봉",   bg: "bg4.webp", mapX: 15, mapY: 34 },
  5: { place: "팔진채",   bg: "bg5.webp", mapX: 35, mapY: 50 },
  6: { place: "수담루",   bg: "bg6.webp", mapX: 57, mapY: 24 },
  7: { place: "풍랑 나루", bg: "bg7.webp", mapX: 85, mapY: 60 },
};
const CHAPTERS = Object.keys(LANDS).map(Number);

const q$ = (s, r = document) => r.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 저장 ---------- */
function dateAfter(days) {
  const d = new Date(); d.setDate(d.getDate() + days);
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const state = Object.assign(
  { route: [], goal: "A+", exam: dateAfter(7), cleared: {}, at: null },
  (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || "{}"); } catch (e) { return {}; } })()
);
const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} };

/* ---------- 길 만들기 ---------- */
const sectionsOf = ch => Object.keys(SECS).filter(s => +s.split("-")[0] === ch)
  .sort((a, b) => +a.split("-")[1] - +b.split("-")[1]);
const examLikely = q => (q.im || []).concat(q.ref || []).some(id => QZP[id]);
const questionsOf = sec => QB.filter(q => q.s === sec).map(q => q.id);

let nodes = [], zones = [], nodeById = {}, gateOfQuestion = {};

function buildRoute() {
  nodes = []; zones = []; gateOfQuestion = {};
  const viewW = Math.max(innerWidth, 900);
  let x = 0;
  state.route.forEach(ch => {
    const left = x;
    x += ZONE_PAD;
    sectionsOf(ch).forEach(sec => {
      const cards = SL.filter(c => c.s === sec);
      const key = cards.filter(c => c.key);
      if (cards.length) {
        nodes.push({ id: "card-" + sec, type: "card", ch, sec, x, label: sec + " 개념", cards: key.length ? key : cards, core: true });
        x += NODE_GAP;
      }
      const qs = questionsOf(sec);
      for (let i = 0; i < qs.length; i += GATE_SIZE) {
        const n = i / GATE_SIZE + 1;
        const node = { id: `gate-${sec}-${n}`, type: "gate", ch, sec, x, label: `${sec} 관문 ${n}`, questions: qs.slice(i, i + GATE_SIZE), core: n === 1 };
        node.questions.forEach(id => (gateOfQuestion[id] = node.id));
        nodes.push(node);
        x += NODE_GAP;
      }
    });
    const pool = QB.filter(q => q.ch === ch);
    const likely = pool.filter(examLikely);
    nodes.push({ id: "boss-" + ch, type: "boss", ch, x, label: ch + "장 보스", pool: (likely.length >= 4 ? likely : pool).map(q => q.id), core: true });
    x += ZONE_PAD;
    const width = Math.max(x - left, viewW);
    zones.push({ ch, left, width });
    x = left + width;
  });
  nodeById = Object.fromEntries(nodes.map(n => [n.id, n]));
  return x;
}

const inPlan = n => n.core || GOAL_RANK[state.goal] >= GOAL_RANK.A;
const isCleared = n => state.cleared[n.id] !== undefined;
function isUnlocked(n) {
  const i = nodes.indexOf(n);
  return nodes.slice(0, i).every(b => !inPlan(b) || isCleared(b));
}
function daysUntilExam() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((new Date(state.exam + "T00:00:00") - today) / 86400000);
}
function unresolvedPits() {
  const pits = {};
  Object.values(Store.items).forEach(v => {
    if (v.resolved || !gateOfQuestion[v.qid]) return;
    (pits[gateOfQuestion[v.qid]] = pits[gateOfQuestion[v.qid]] || []).push(v.qid);
  });
  return pits;
}

/* ---------- 그림 조각 ---------- */
const coins = (got, total = 3) => `<span class="rd-coins" aria-label="엽전 ${got}개">${
  Array.from({ length: total }, (_, i) => `<img src="${IMG}${i < got ? "coin" : "coin_off"}.webp" alt="">`).join("")}</span>`;
const heroHTML = () => `<div class="rd-hero-wrap"><div class="rd-hero"></div></div>`;
const nodeArt = { card: "scroll.webp", gate: "gate_closed.webp", boss: "boss_gate.webp" };

/* ---------- 먹 붓 화면 전환 ---------- */
let wiping = false;
async function inkWipe(swap) {
  const ink = q$("#rd-ink");
  if (reduceMotion() || !ink) { swap(); return; }
  if (wiping) return;
  wiping = true;
  ink.hidden = false;
  ink.className = "rd-ink";
  void ink.offsetWidth;
  ink.classList.add("cover");
  await wait(WIPE_MS);
  swap();
  await wait(60);
  ink.classList.add("reveal");
  await wait(WIPE_MS);
  ink.hidden = true;
  wiping = false;
}

/* ---------- 출정 지도 (갈 곳 고르기) ---------- */
function renderSetup() {
  const root = q$("#road-root");
  const picked = new Set(state.route.length ? state.route : []);
  root.innerHTML = `
  <div class="rd-setup">
    <div class="rd-chart">
      <img class="rd-chart-img" src="${IMG}map.webp" alt="네 곳이 그려진 옛 산수 지도" width="1536" height="1024">
      <svg class="rd-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path id="rd-route-path"/></svg>
      ${CHAPTERS.map(ch => `
        <button class="rd-land" data-ch="${ch}" aria-pressed="${picked.has(ch)}" style="left:${LANDS[ch].mapX}%;top:${LANDS[ch].mapY}%">
          <img class="rd-seal" src="${IMG}seal.webp" alt="">
          <span class="rd-land-name"><b>${LANDS[ch].place}</b>${ch}장 ${esc(CHN[ch])}</span>
        </button>`).join("")}
    </div>
    <aside class="rd-setup-side">
      <h2>출정 지도</h2>
      <p class="rd-lead">갈 곳에 도장을 찍어요</p>
      <label class="rd-field">목표 성적
        <select id="rd-goal">${Object.keys(GOAL_RANK).reverse().map(g => `<option${g === state.goal ? " selected" : ""}>${g}</option>`).join("")}</select>
      </label>
      <label class="rd-field">시험 날짜 <input type="date" id="rd-exam" value="${state.exam}"></label>
      <p class="rd-sum" id="rd-sum"></p>
      <button class="rd-btn" id="rd-go">출정</button>
    </aside>
  </div>`;

  const draw = () => {
    const chosen = CHAPTERS.filter(ch => picked.has(ch));
    const pts = chosen.map(ch => [LANDS[ch].mapX, LANDS[ch].mapY]);
    const path = q$("#rd-route-path");
    path.setAttribute("d", pts.length > 1 ? "M" + pts.map((p, i) => {
      if (!i) return p.join(" ");
      const [px, py] = pts[i - 1];
      return `C ${px + (p[0] - px) / 2} ${py} ${px + (p[0] - px) / 2} ${p[1]} ${p[0]} ${p[1]}`;
    }).join(" ") : "");
    path.classList.remove("drawn"); void path.getBoundingClientRect(); path.classList.add("drawn");
    const qn = chosen.reduce((s, ch) => s + QB.filter(q => q.ch === ch).length, 0);
    q$("#rd-sum").textContent = chosen.length ? `${chosen.map(ch => ch + "장").join(", ")}, 문제 ${qn}개` : "아직 고른 곳이 없어요";
    q$("#rd-go").disabled = !chosen.length;
  };
  root.querySelectorAll(".rd-land").forEach(b => b.addEventListener("click", () => {
    const ch = +b.dataset.ch;
    picked.has(ch) ? picked.delete(ch) : picked.add(ch);
    b.setAttribute("aria-pressed", picked.has(ch));
    draw();
  }));
  q$("#rd-goal").addEventListener("change", e => { state.goal = e.target.value; save(); });
  q$("#rd-exam").addEventListener("change", e => { if (e.target.value) { state.exam = e.target.value; save(); } });
  q$("#rd-go").addEventListener("click", () => {
    state.route = CHAPTERS.filter(ch => picked.has(ch));
    save(); // 서 있던 칸이 새 길에 없으면 renderMap이 처음 자리로 돌려요
    inkWipe(renderMap);
  });
  draw();
}

/* ---------- 원정 지도 ---------- */
function renderMap() {
  const root = q$("#road-root");
  const worldW = buildRoute();
  if (state.at && !nodeById[state.at]) state.at = null;

  const remaining = nodes.filter(n => inPlan(n) && !isCleared(n));
  const days = daysUntilExam();
  const perDay = remaining.length ? Math.ceil(remaining.length / Math.max(1, days)) : 0;
  const flagNode = remaining[Math.min(perDay, remaining.length) - 1];
  const starNodes = nodes.filter(n => n.type !== "card");
  const got = starNodes.reduce((s, n) => s + (state.cleared[n.id] || 0), 0);
  const pits = unresolvedPits();
  const firstLockedZone = zones.findIndex((z, i) => i > 0 && !isCleared(nodeById["boss-" + zones[i - 1].ch]));

  root.innerHTML = `
  <div class="rd-map">
    <header class="rd-bar">
      <h2>원정 <span>${state.route.map(ch => ch + "장").join(", ")}</span></h2>
      <p class="rd-today">${remaining.length ? `오늘 <b>${perDay}칸</b>, 시험까지 ${days > 0 ? days + "일" : "오늘"}` : "고른 길을 다 걸었어요"}</p>
      <p class="rd-total">${coins(1, 1)} ${got} / ${starNodes.length * 3}</p>
      <button class="rd-btn rd-btn-2 rd-sm" id="rd-reroute">행로 고치기</button>
    </header>
    <div class="rd-scroll" id="rd-scroll">
      <div class="rd-world" style="width:${worldW}px">
        ${zones.map((z, i) => `
          <div class="rd-zone" style="left:${z.left}px;width:${z.width}px">
            <div class="rd-zone-bg" style="background-image:url(${IMG}${LANDS[z.ch].bg})">
              <h3 class="rd-zone-title"><small>${LANDS[z.ch].place}</small>${z.ch}장 ${esc(CHN[z.ch])}</h3>
            </div>
            ${firstLockedZone !== -1 && i >= firstLockedZone ? `<div class="rd-fog"><p>${zones[i - 1] ? zones[i - 1].ch : ""}장 보스를 깨면 걷혀요</p></div>` : ""}
          </div>`).join("")}
        <div class="rd-road" aria-hidden="true"></div>
        ${nodes.map(n => {
          const locked = !isUnlocked(n);
          return `<button class="rd-node rd-${n.type}${locked ? " locked" : ""}${inPlan(n) ? "" : " off-plan"}${isCleared(n) ? " cleared" : ""}"
            data-id="${n.id}" style="left:${n.x}px" ${locked ? 'aria-disabled="true"' : ""}>
            <img class="rd-node-art" src="${IMG}${nodeArt[n.type]}" alt="">
            <span class="rd-node-label">${n.label}</span>
            ${n.type === "card" ? "" : coins(state.cleared[n.id] || 0)}
          </button>`;
        }).join("")}
        ${Object.entries(pits).map(([gid, qids]) => `
          <button class="rd-pit" data-gate="${gid}" style="left:${nodeById[gid].x + NODE_GAP / 2}px" aria-label="구덩이 ${qids.length}개 메우기">
            <img src="${IMG}pit.webp" alt=""><span>${qids.length}</span>
          </button>`).join("")}
        ${flagNode ? `<div class="rd-flag" style="left:${flagNode.x}px"><img src="${IMG}flag.webp" alt=""><span>오늘</span></div>` : ""}
        <div class="rd-map-hero" id="rd-map-hero">${heroHTML()}</div>
      </div>
    </div>
  </div>`;

  const scroller = q$("#rd-scroll");
  const hero = q$("#rd-map-hero");
  const startX = state.at ? nodeById[state.at].x - STAND_LEFT_OF_NODE : ZONE_PAD - 160;
  hero.style.transitionDuration = "0ms";
  hero.style.left = startX + "px";
  scroller.scrollLeft = startX - scroller.clientWidth * 0.35;

  q$("#rd-reroute").addEventListener("click", () => inkWipe(renderSetup));
  root.querySelectorAll(".rd-node").forEach(b => b.addEventListener("click", () => goToNode(nodeById[b.dataset.id])));
  root.querySelectorAll(".rd-pit").forEach(b => b.addEventListener("click", () => {
    const qids = unresolvedPits()[b.dataset.gate] || [];
    if (qids.length) inkWipe(() => startStage({ nodeId: b.dataset.gate, title: "구덩이 메우기", questions: qids, fillingPits: true }));
  }));
  // 세로 휠을 굴려도 옆으로 가요
  scroller.addEventListener("wheel", e => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { scroller.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
}

function walk(el, x, alsoMove) {
  const from = parseFloat(el.style.left);
  const dist = isNaN(from) ? 0 : Math.abs(x - from);
  const ms = dist < 1 || reduceMotion() ? 0 : Math.min(WALK_MS_MAX, Math.max(WALK_MS_MIN, dist / WALK_PX_PER_MS));
  el.style.transitionDuration = ms + "ms";
  el.classList.toggle("flip", x < from);
  if (alsoMove) alsoMove(ms);
  el.style.left = x + "px";
  if (!ms) return Promise.resolve();
  el.classList.remove(...ONE_SHOT);
  el.classList.add("walking");
  return wait(ms).then(() => el.classList.remove("walking", "flip"));
}

let busy = false;
async function goToNode(n) {
  if (busy || !isUnlocked(n)) return;
  busy = true;
  const scroller = q$("#rd-scroll");
  scroller.scrollTo({ left: n.x - scroller.clientWidth * 0.4, behavior: reduceMotion() ? "auto" : "smooth" });
  await walk(q$("#rd-map-hero"), n.x - STAND_LEFT_OF_NODE);
  state.at = n.id; save();
  busy = false;
  if (n.type === "card") showCards(n);
  else inkWipe(() => startStage(stageFor(n)));
}

function stageFor(n) {
  if (n.type === "boss") return { nodeId: n.id, title: n.label, questions: shuffle(n.pool).slice(0, BOSS_SIZE), boss: true };
  return { nodeId: n.id, title: n.label, questions: n.questions.slice() };
}

/* ---------- 개념 두루마리 ---------- */
function showCards(n) {
  let i = 0;
  const drawCard = () => {
    const c = n.cards[i], last = i === n.cards.length - 1;
    openSheet(`
      <p class="rd-count">${n.label}, ${i + 1} / ${n.cards.length}</p>
      <h3>${c.ko}</h3>
      <div class="rd-card-body">${xHTML(c.x)}</div>
      <div class="rd-actions">
        <button class="rd-btn rd-btn-2" id="rd-close">지도로</button>
        ${i ? '<button class="rd-btn rd-btn-2" id="rd-prev">앞 장</button>' : ""}
        <button class="rd-btn" id="rd-next">${last ? "다 읽었어요" : "다음 장"}</button>
      </div>`, true);
    q$("#rd-sheet").scrollTop = 0;
    q$("#rd-close").onclick = closeSheet;
    if (i) q$("#rd-prev").onclick = () => { i--; drawCard(); };
    q$("#rd-next").onclick = () => {
      if (!last) { i++; drawCard(); return; }
      state.cleared[n.id] = 3; save();
      closeSheet(); renderMap();
    };
  };
  drawCard();
}
function openSheet(html, scroll) {
  const ov = q$("#rd-overlay"), sh = q$("#rd-sheet");
  sh.innerHTML = html;
  sh.classList.toggle("rd-scrollpaper", !!scroll);
  if (ov.hidden) { ov.hidden = false; sh.classList.remove("unroll"); void sh.offsetWidth; sh.classList.add("unroll"); }
  const b = sh.querySelector(".rd-actions .rd-btn:last-child");
  if (b) b.focus({ preventScroll: true });
}
const closeSheet = () => { q$("#rd-overlay").hidden = true; };
// Esc나 바깥을 누르면 두루마리를 접어요 (닫기 단추가 있는 두루마리만)
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !q$("#rd-overlay").hidden && q$("#rd-close")) closeSheet();
});
q$("#rd-overlay").addEventListener("click", e => {
  if (e.target.id === "rd-overlay" && q$("#rd-close")) closeSheet();
});

/* ---------- 관문 안 ---------- */
let run = null;
const doorX = i => FIRST_DOOR_X + i * DOOR_GAP;

function startStage(cfg) {
  closeSheet();
  run = { ...cfg, queue: cfg.questions.map(qid => ({ qid, repeat: false })), index: 0, hearts: MAX_HEARTS, wrong: [] };
  const n = nodeById[cfg.nodeId];
  const root = q$("#road-root");
  root.innerHTML = `
  <div class="rd-stage">
    <header class="rd-bar">
      <button class="rd-btn rd-btn-2 rd-sm" id="rd-back">지도로</button>
      <h2>${esc(run.title)}</h2>
      <div class="rd-hearts" id="rd-hearts" aria-label="남은 매화"></div>
      <p class="rd-doorcount" id="rd-doorcount"></p>
    </header>
    <div class="rd-scene" id="rd-scene">
      <div class="rd-scene-bg" id="rd-scene-bg" style="background-image:url(${IMG}${LANDS[n.ch].bg})"></div>
      <div class="rd-stage-world" id="rd-stage-world">
        <div class="rd-stage-road"></div>
        <div id="rd-doors"></div>
        <div class="rd-finish" id="rd-finish"><img src="${IMG}stele.webp" alt="목적지 돌비석"></div>
        <div class="rd-stage-hero" id="rd-stage-hero">${heroHTML()}</div>
      </div>
    </div>
    <div class="rd-panel" id="rd-panel"></div>
  </div>`;
  run.queue.forEach((item, i) => addDoor(item, i));
  placeGoal();
  renderHearts();
  q$("#rd-back").addEventListener("click", () => inkWipe(renderMap));
  const hero = q$("#rd-stage-hero");
  hero.style.transitionDuration = "0ms";
  hero.style.left = HERO_START_X + "px";
  moveCamera(HERO_START_X, 0);
  walkToDoor();
}

function addDoor(item, i) {
  const d = document.createElement("div");
  d.className = "rd-door" + (run.boss ? " boss" : "") + (item.repeat ? " repeat" : "");
  d.style.left = doorX(i) + "px";
  const closed = run.boss ? "boss_gate.webp" : "gate_closed.webp";
  const open = run.boss ? "boss_gate_open.webp" : "gate_open.webp";
  d.innerHTML = `<img class="rd-door-open" src="${IMG}${open}" alt=""><img class="rd-door-closed" src="${IMG}${closed}" alt="">
    <span class="rd-door-no">${item.repeat ? "다시" : i + 1}</span>`;
  q$("#rd-doors").appendChild(d);
}
function placeGoal() {
  const x = doorX(run.queue.length);
  q$("#rd-finish").style.left = x + "px";
  q$("#rd-stage-world").style.width = x + q$("#rd-scene").clientWidth + "px";
  q$("#rd-doorcount").textContent = `문 ${Math.min(run.index + 1, run.queue.length)} / ${run.queue.length}`;
}
function moveCamera(x, ms) {
  const off = Math.max(0, x - q$("#rd-scene").clientWidth * 0.28);
  const w = q$("#rd-stage-world"), bg = q$("#rd-scene-bg");
  w.style.transitionDuration = bg.style.transitionDuration = ms + "ms";
  w.style.transform = `translateX(${-off}px)`;
  bg.style.transform = `translateX(${-off * 0.12}px)`; // 먼 배경은 천천히
}
function renderHearts(lost) {
  q$("#rd-hearts").innerHTML = Array.from({ length: MAX_HEARTS }, (_, i) =>
    `<img src="${IMG}${i < run.hearts ? "plum" : "plum_off"}.webp" alt="">`).join("");
  if (lost !== undefined) replay(q$("#rd-hearts").children[lost], "fall");
}
// 한 번만 도는 움직임(뛰기, 아픔, 떨어짐)을 처음부터 다시 틀어요. 남아 있던 다른 움직임은 지워요.
const ONE_SHOT = ["hop", "hurt", "fall"];
function replay(el, cls) { if (!el) return; el.classList.remove(...ONE_SHOT); void el.offsetWidth; el.classList.add(cls); }

async function walkToDoor() {
  q$("#rd-panel").innerHTML = "";
  placeGoal();
  const x = doorX(run.index) - STOP_BEFORE_DOOR;
  await walk(q$("#rd-stage-hero"), x, ms => moveCamera(x, ms));
  showQuestion();
}

function showQuestion() {
  const q = QMAP[run.queue[run.index].qid];
  const order = q.t === "mc" ? shuffle(q.o.map((_, i) => i)) : [];
  run.order = order;
  const body = q.t === "mc"
    ? `<p class="rd-hint">맞는 것을 모두 고르세요. 하나도 없으면 고르지 않고 문을 엽니다.</p>
       <div class="rd-opts">${order.map((oi, pos) => `<button type="button" class="rd-opt" data-oi="${oi}" aria-pressed="false">
         <span class="rd-lt">${LET[pos]}</span><span>${q.o[oi][0]}${qKo ? `<small>${q.o[oi][1]}</small>` : ""}</span></button>`).join("")}</div>`
    : `<input class="rd-input" id="rd-answer" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="답 (영어나 한국어)" aria-label="답">`;
  q$("#rd-panel").innerHTML = `<form class="rd-panel-in" id="rd-form">
    <div class="rd-qhead"><span class="rd-sec">${q.s} ${esc(SECS[q.s] || "")}</span>
      <button type="button" class="rd-btn rd-btn-2 rd-sm" id="rd-ko" aria-pressed="${qKo}">한글 해석</button></div>
    <div class="rd-q">${q.q}</div>${qKo ? `<div class="rd-qk">${q.k}</div>` : ""}
    ${figHTML(q, false)}${body}
    <div class="rd-actions"><button type="button" class="rd-btn rd-btn-2" id="rd-skip">모르겠어요</button><button class="rd-btn" type="submit">문 열기</button></div>
  </form>`;
  const panel = q$("#rd-panel");
  panel.scrollTop = 0;
  panel.querySelectorAll(".rd-opt").forEach(b => b.addEventListener("click", () =>
    b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true")));
  q$("#rd-ko").addEventListener("click", () => {
    const sel = [...panel.querySelectorAll('.rd-opt[aria-pressed="true"]')].map(b => b.dataset.oi);
    const txt = q$("#rd-answer") ? q$("#rd-answer").value : "";
    qKo = !qKo; try { localStorage.setItem("ai-quiz-ko", qKo ? "1" : "0"); } catch (e) {}
    const keep = run.order; showQuestion(); run.order = keep;
    sel.forEach(oi => { const b = panel.querySelector(`.rd-opt[data-oi="${oi}"]`); if (b) b.setAttribute("aria-pressed", "true"); });
    if (q$("#rd-answer")) q$("#rd-answer").value = txt;
  });
  q$("#rd-form").addEventListener("submit", e => { e.preventDefault(); answer(q, false); });
  q$("#rd-skip").addEventListener("click", () => answer(q, true));
  const first = panel.querySelector(".rd-opt, #rd-answer");
  if (first) first.focus({ preventScroll: true });
}

function answer(q, skip) {
  let picked = [], text = "";
  if (!skip) {
    if (q.t === "mc") picked = [...q$("#rd-panel").querySelectorAll('.rd-opt[aria-pressed="true"]')].map(b => +b.dataset.oi);
    else { text = q$("#rd-answer").value.trim(); if (!text) { q$("#rd-answer").focus(); return; } }
  }
  const correct = skip ? false : grade(q, picked, text);
  const ansStr = q.t === "mc"
    ? (picked.length ? picked.map(oi => LET[run.order.indexOf(oi)] + ". " + q.o[oi][0].replace(/<[^>]+>/g, "")).join(" / ") : (skip ? "(모르겠어요)" : "(아무것도 고르지 않음)"))
    : (text || "(모르겠어요)");
  const item = run.queue[run.index];
  // 같은 판에서 다시 나온 문제는 오답노트를 바꾸지 않아요(바로 앞에서 본 답이라서)
  if (!item.repeat) { Store.record(q, correct, ansStr); markSolved(q.id, correct); }

  const door = q$("#rd-doors").children[run.index];
  const hero = q$("#rd-stage-hero");
  if (correct) {
    door.classList.add("open");
    replay(hero, "hop");
  } else {
    run.hearts--;
    renderHearts(run.hearts);
    replay(q$("#rd-scene"), "shake");
    replay(hero, "hurt");
    door.classList.add("open", "forced");
    if (!run.wrong.includes(q.id)) run.wrong.push(q.id);
    if (run.hearts > 0) {
      const again = { qid: q.id, repeat: true };
      run.queue.push(again);
      addDoor(again, run.queue.length - 1);
      placeGoal();
    }
  }
  showVerdict(q, correct, picked, text);
}

function showVerdict(q, correct, picked, text) {
  const out = run.hearts <= 0;
  let detail = "";
  if (q.t === "mc") {
    detail = `<div class="rd-opts">${run.order.map((oi, pos) => {
      const o = q.o[oi], chose = picked.includes(oi);
      const cls = o[2] ? (chose ? "ok" : "ok miss") : (chose ? "bad" : "");
      const tag = o[2] ? (chose ? "정답" : "놓친 정답") : (chose ? "고른 오답" : "");
      return `<div class="rd-opt done ${cls}"><span class="rd-lt">${LET[pos]}</span><span>${o[0]}<small>${o[1]}</small>
        <small class="rd-why">${tag ? `<b>${tag}</b> ` : ""}${o[3]}</small></span></div>`;
    }).join("")}</div>`;
  } else {
    detail = `<p class="rd-ans">내 답 <b>${text ? esc(text) : "(없음)"}</b>, 정답 <b>${esc(q.show)}</b></p>`;
  }
  const verdict = correct ? `<p class="rd-verdict ok">맞아요. 문이 열렸어요</p>`
    : `<p class="rd-verdict bad">${out ? "매화가 다 졌어요" : "틀렸어요. 이 문제는 뒤에서 다시 나와요"}</p>`;
  q$("#rd-panel").innerHTML = `<div class="rd-panel-in">${verdict}
    <div class="rd-q">${q.q}</div><div class="rd-qk">${q.k}</div>${figHTML(q, true)}
    ${detail}<div class="rd-exp">${xHTML(q.e)}</div>
    <div class="rd-actions">${out
      ? '<button class="rd-btn rd-btn-2" id="rd-tomap">지도로</button><button class="rd-btn" id="rd-retry">처음부터</button>'
      : '<button class="rd-btn" id="rd-next">다음 문</button>'}</div></div>`;
  q$("#rd-panel").scrollTop = 0;
  if (out) {
    q$("#rd-retry").onclick = () => inkWipe(() => startStage(run));
    q$("#rd-tomap").onclick = () => inkWipe(renderMap);
    q$("#rd-retry").focus({ preventScroll: true });
  } else {
    q$("#rd-next").onclick = goNext;
    q$("#rd-next").focus({ preventScroll: true });
  }
}

async function goNext() {
  run.index++;
  if (run.index < run.queue.length) { walkToDoor(); return; }
  q$("#rd-panel").innerHTML = "";
  const x = doorX(run.queue.length) - 40;
  await walk(q$("#rd-stage-hero"), x, ms => moveCamera(x, ms));
  replay(q$("#rd-stage-hero"), "hop");
  finishStage();
}

function finishStage() {
  const n = nodeById[run.nodeId];
  if (!run.fillingPits) state.cleared[n.id] = Math.max(state.cleared[n.id] || 0, run.hearts);
  state.at = n.id; save();

  const bySec = {}, byType = { sa: 0, mc: 0 };
  run.wrong.forEach(id => { const q = QMAP[id]; bySec[q.s] = (bySec[q.s] || 0) + 1; byType[q.t]++; });
  const weak = run.wrong.length
    ? `<ul class="rd-weak">${Object.entries(bySec).map(([s, k]) => `<li>${s} ${esc(SECS[s] || "")}에서 ${k}문제</li>`).join("")}
       ${byType.sa ? `<li>단답 문제 ${byType.sa}개</li>` : ""}${byType.mc ? `<li>모두 고르기 문제 ${byType.mc}개</li>` : ""}</ul>
       <p>틀린 문제는 오답노트에 들어갔고, 지도에는 구덩이로 남았어요.</p>`
    : "<p>틀린 문제가 없어요.</p>";
  const nextZone = n.type === "boss" ? zones[zones.findIndex(z => z.ch === n.ch) + 1] : null;
  openSheet(`<h3>${run.fillingPits ? "구덩이를 메웠어요" : esc(n.label) + " 통과"}</h3>
    ${run.fillingPits ? "" : `<div class="rd-bigcoins">${coins(run.hearts)}</div>`}
    <h4>틀린 곳</h4>${weak}
    ${nextZone ? `<p>${LANDS[nextZone.ch].place}의 안개가 걷혔어요.</p>` : ""}
    <div class="rd-actions"><button class="rd-btn" id="rd-done">지도로</button></div>`);
  q$("#rd-done").onclick = () => { closeSheet(); inkWipe(renderMap); };
}

/* ---------- 탭 열기 ---------- */
function open() {
  const page = q$("#page-road");
  const top = q$("header.top");
  page.style.setProperty("--rd-top", (top ? top.offsetHeight : 0) + "px");
  if (run && q$("#rd-stage-world")) return;   // 풀던 관문은 그대로
  state.route.length ? renderMap() : renderSetup();
}
window.Road = { open };
if (!q$("#page-road").hidden) open();   // 주소가 #road로 열렸을 때
})();
