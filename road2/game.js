/* 마당 진행. 모든 장이 같이 써요.
   한 마당 = 짧은 놀이, 개념 노트(슬라이드 순서대로 한 쪽씩), 복기 문제. 어느 단계든 '건너뛰기'로 다음 단계로 가고,
   '마당 목록'에서 아무 마당이나 다른 장으로 바로 가요. */

const CHAPTERS = [
  { no: 4, name: "운무봉", href: "index.html", ready: true },
  { no: 5, name: "깃발성", href: "ch5.html", ready: true },
  { no: 6, name: "대국정", href: "ch6.html", ready: true },
  { no: 7, name: "여울 나루", href: "ch7.html", ready: true }
];

/* ---------- 화면 손잡이 ---------- */
const goal = t => { $("#hud-goal").textContent = t; };
const sayEl = $("#say");
function say(text) { sayEl.innerHTML = text; sayEl.hidden = !text; sayEl.classList.remove("pop"); void sayEl.offsetWidth; sayEl.classList.add("pop"); }
function dock(html) { $("#dock").innerHTML = html; return $("#dock"); }
function markAt(x, y, text, cls = "") {
  const m = document.createElement("div");
  m.className = "mark " + cls;
  m.style.left = x + "px"; m.style.top = y + "px";
  m.innerHTML = `<span>${text}</span>`;
  $("#marks").appendChild(m);
  return m;
}

/* ---------- 건너뛰기 ----------
   단계마다 RUN 번호를 올려요. 기다리던 약속은 번호가 바뀌었으면 SKIP으로 끊겨서
   건너뛴 단계의 남은 코드가 화면을 건드리지 않아요. */
const SKIP = { skip: true };
let RUN = 0, rejectPhase = null, jumpTarget = null;
const live = p => { const r = RUN; return p.then(v => { if (r !== RUN) throw SKIP; return v; }); };
const wait = ms => live(new Promise(r => setTimeout(r, ms)));
const walk = x => live(World.walkTo(x));
const click = sel => live(new Promise(r => { $(sel).onclick = () => r(); }));
// 여러 단추 중 누른 것의 data-v 값
const pick = sel => live(new Promise(r => document.querySelectorAll(sel).forEach(b => b.onclick = () => r(b.dataset.v))));
const watchers = [];
const until = test => live(new Promise(r => watchers.push({ test, r })));

function phase(fn) {
  return new Promise((res, rej) => {
    RUN++;
    rejectPhase = () => rej(SKIP);
    fn().then(res, e => { if (e !== SKIP) rej(e); });
  });
}
// 건너뛰면 undefined를 돌려줘요
async function step(fn) {
  try { return await phase(fn); } catch (e) { if (e === SKIP) return undefined; throw e; }
}
function skipPhase() {
  RUN++; watchers.length = 0;
  const r = rejectPhase; rejectPhase = null;
  if (r) r();
}
const jumped = () => jumpTarget !== null;

/* ---------- 매 프레임 ---------- */
World.onFrame = t => {
  for (let i = watchers.length - 1; i >= 0; i--) if (watchers[i].test()) { watchers[i].r(); watchers.splice(i, 1); }
  const mm = $("#minimap");
  if (!mm.hidden) mm.style.top = $(".hud").offsetHeight + 2 + "px";
  const topLimit = mm.hidden ? $(".hud").offsetHeight + 8 : mm.offsetTop + mm.offsetHeight + 8;
  // 말풍선은 주인공 머리 위
  if (!sayEl.hidden) {
    const [x, y] = World.heroScreen();
    const w = sayEl.offsetWidth;
    sayEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + "px";
    sayEl.style.top = Math.max(topLimit, y - 170 * World.cam.zoom - sayEl.offsetHeight) + "px";
  }
  if (CHAPTER.onFrame) CHAPTER.onFrame(t);
};

/* 건너뛴 단계가 남긴 것을 치워요 */
function resetScene() {
  closeSheet(); dock(""); say("");
  $("#marks").innerHTML = "";
  $("#minimap").hidden = true;
  document.body.classList.remove("fogged");
  World.onKey = null;
  const h = World.hero;
  h.speedMul = 1; h.onArrive = null;
  World.lock(); World.follow();
  $("#hero").classList.remove("poof"); $("#hero").hidden = false;
  if (CHAPTER.reset) CHAPTER.reset();
}

/* 걸어서 x까지. 다른 마당에서 건너뛰어 왔으면 가까이 옮겨 줘요 */
async function arrive(x, text, far = 1300) {
  const h = World.hero;
  if (h.x > x + 40 || h.x < x - far) { World.teleport(x - 520); World.snapCam(); }
  World.follow(); World.free(); goal(text);
  await until(() => World.hero.x >= x - 30);
  World.lock();
  await walk(x);
}

/* ---------- 출처 띠 ---------- */
const srcLine = st => `${CHAPTER.no}장 ${st.sec} ${SEC_NAMES[st.sec]}, 슬라이드 ${st.pages}쪽`;
let bannerTimer = 0;
function showBanner(st, n) {
  $("#hud-place").textContent = `마당 ${n} ${st.name}`;
  $("#hud-src").textContent = srcLine(st);
  const b = $("#banner");
  b.innerHTML = `<p class="banner-src">${srcLine(st)}</p><p class="banner-name"><b>마당 ${n}</b> ${st.name}</p><p class="banner-topic">${st.topic}</p>`;
  b.hidden = false; b.classList.remove("out");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.add("out"), 3200);
}
$("#banner").addEventListener("click", () => $("#banner").classList.add("out"));
$("#banner").addEventListener("transitionend", e => { if ($("#banner").classList.contains("out")) $("#banner").hidden = true; });

/* ---------- 마당 목록 ---------- */
let stationList = [], current = 0;
function openMenu() {
  const bySec = {};
  stationList.forEach((st, i) => (bySec[st.sec] = bySec[st.sec] || []).push(i));
  const next = CHAPTERS.find(c => c.no === CHAPTER.no + 1);
  $("#menu-in").innerHTML = `
    <div class="menu-head"><h2>${CHAPTER.title}</h2><button class="btn btn-2" id="menu-close">닫기</button></div>
    ${Object.entries(bySec).map(([sec, ids]) => `<section class="menu-sec"><h3>${sec} ${SEC_NAMES[sec]}</h3>
      ${ids.map(i => `<button class="menu-item${i === current ? " now" : ""}" data-i="${i}"><b>마당 ${i + 1}</b> ${stationList[i].name}<small>${stationList[i].topic}, 슬라이드 ${stationList[i].pages}쪽</small></button>`).join("")}</section>`).join("")}
    <section class="menu-sec"><h3>다른 장</h3><div class="menu-chs">
      ${CHAPTERS.map(c => c.no === CHAPTER.no ? `<span class="menu-ch now">${c.no}장</span>`
        : c.ready ? `<a class="menu-ch" href="${c.href}">${c.no}장 ${c.name}</a>` : `<span class="menu-ch off">${c.no}장 준비 중</span>`).join("")}
    </div></section>
    ${next && next.ready ? `<a class="btn menu-next" href="${next.href}">다음 장(${next.no}장)으로 바로 가기</a>` : ""}`;
  $("#menu").hidden = false;
  $("#menu-close").onclick = closeMenu;
  $("#menu-in").querySelectorAll(".menu-item").forEach(b => b.onclick = () => { closeMenu(); jumpTarget = +b.dataset.i; skipPhase(); });
}
const closeMenu = () => { $("#menu").hidden = true; };
$("#btn-menu").onclick = openMenu;
$("#btn-skip").onclick = () => skipPhase();
$("#menu").addEventListener("click", e => { if (e.target.id === "menu") closeMenu(); });

/* ---------- 슬라이드 크게 보기 ---------- */
document.addEventListener("click", e => {
  const img = e.target.closest("img.zoomable");
  if (!img) return;
  $("#zoom-img").src = img.src; $("#zoom-cap").textContent = img.alt;
  $("#zoom").hidden = false;
});
$("#zoom").addEventListener("click", () => { $("#zoom").hidden = true; });
addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!$("#zoom").hidden) $("#zoom").hidden = true; else closeMenu();
});

/* ---------- 한 장 돌리기 ---------- */
const wrongQs = [];
const question = id => QUESTIONS[id] || OWN_QUESTIONS[id];

async function runStation(st, n) {
  resetScene();
  showBanner(st, n);
  history.replaceState(null, "", "#" + st.id);
  if (n > 1) $("#hint").classList.add("gone");
  let data = await step(() => st.play());
  if (jumped()) return;
  $("#hint").classList.add("gone");
  if (!data) data = st.stand();          // 놀이를 건너뛰면 규칙대로 대신 해 본 결과로 정리해요
  resetScene();
  await step(() => Quiz.cards(st, data));
  if (jumped()) return;
  for (const item of st.quiz) {
    const ok = await step(() => Quiz.ask(question(item.id), item.lead, data.scene, item.img));
    if (jumped()) return;
    if (ok === false) wrongQs.push(item);
  }
}

async function runChapter(stations, plays) {
  stationList = stations.map(st => Object.assign({}, st, plays[st.id]));
  const fromHash = stationList.findIndex(st => "#" + st.id === location.hash);
  current = Math.max(0, fromHash);
  while (current < stationList.length) {
    jumpTarget = null;
    await runStation(stationList[current], current + 1);
    current = jumped() ? jumpTarget : current + 1;
  }
  await finishChapter();
}

async function finishChapter() {
  resetScene();
  history.replaceState(null, "", location.pathname);
  $("#hud-place").textContent = "장 마무리"; $("#hud-src").textContent = `${CHAPTER.no}장 정리`;
  for (const item of wrongQs.splice(0)) { await step(() => Quiz.ask(question(item.id), "앞에서 틀린 문제예요. 한 번 더.", "", item.img)); if (jumped()) return finishJump(); }
  for (const item of FINAL_QUIZ) { await step(() => Quiz.ask(question(item.id), item.lead, "", item.img)); if (jumped()) return finishJump(); }
  resetScene();
  await step(() => CHAPTER.outro());
  if (jumped()) return finishJump();
  const next = CHAPTERS.find(c => c.no === CHAPTER.no + 1);
  dock(`${next && next.ready ? `<a class="btn" href="${next.href}">${next.no}장으로</a>` : `<p class="dock-note">다음 장은 준비 중이에요</p>`}
    <button class="btn btn-2" id="again">처음부터 다시</button>`);
  $("#again").onclick = () => { location.hash = ""; location.reload(); };
}
// 마무리 중에 목록에서 마당을 고르면 그 마당부터 다시 돌아요
function finishJump() { const i = jumpTarget; location.hash = stationList[i].id; location.reload(); }
