// 스테이지 공부 화면의 움직임. 글은 모두 HTML에 있고 여기서는 판을 열고 카드를 넘기고 기록만 해요.
// 기록은 이 브라우저 localStorage에만 둬요. 어디로도 보내지 않아요.
//   stage:<data-unit>  이 단원에서 깬 판과 판마다 어디까지 읽었는지
//   stage:xp           모든 단원을 합친 경험치
//   stage:days         공부한 날짜 목록(연속 일수 계산용)
(() => {
  const XP_PER_CARD = 10;
  const XP_PER_LEVEL = 100;
  const SWIPE_PX = 50;
  const KEEP_DAYS = 60;

  document.documentElement.classList.add("js");
  const unitKey = "stage:" + document.body.dataset.unit;
  const load = (key, empty) => { try { return JSON.parse(localStorage.getItem(key)) ?? empty; } catch { return empty; } };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 저장이 막힌 브라우저면 이번 방문에만 기억해요 */ } };

  const unit = load(unitKey, { cleared: [], read: {} });
  let xp = load("stage:xp", 0);
  let days = load("stage:days", []);

  const store = document.querySelector(".store");
  const tiles = [...document.querySelectorAll(".map li")];
  const play = document.querySelector(".play");
  const deck = play.querySelector(".deck");
  const pips = play.querySelector(".pips");
  const title = play.querySelector("header h2");
  const prevBtn = play.querySelector(".prev");
  const nextBtn = play.querySelector(".next");
  const onBtn = play.querySelector(".onward");
  const gain = play.querySelector("[data-gain]");

  let stage = null;   // 지금 연 판 section
  let cards = [];
  let at = 0;
  let gained = 0;

  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const streak = () => {
    const set = new Set(days);
    const d = new Date();
    if (!set.has(today())) d.setDate(d.getDate() - 1);   // 오늘 아직 안 했으면 어제까지 이어진 것을 세요
    let n = 0;
    for (;;) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (!set.has(key)) return n;
      n++;
      d.setDate(d.getDate() - 1);
    }
  };

  function drawHud() {
    document.querySelector("[data-level]").textContent = Math.floor(xp / XP_PER_LEVEL) + 1;
    const filled = Math.floor((xp % XP_PER_LEVEL) / (XP_PER_LEVEL / 10));
    document.querySelectorAll(".xp i").forEach((seg, i) => seg.classList.toggle("on", i < filled));
    document.querySelector("[data-xp]").textContent = xp % XP_PER_LEVEL;
    document.querySelector("[data-streak]").textContent = streak();
    document.querySelector("[data-cleared]").textContent = unit.cleared.length;
  }

  function drawMap() {
    tiles.forEach((li, i) => {
      const id = li.dataset.stage;
      const clear = unit.cleared.includes(id);
      const open = !clear && (i === 0 || unit.cleared.includes(tiles[i - 1].dataset.stage));
      li.classList.toggle("clear", clear);
      li.classList.toggle("open", open);
      li.querySelector("button").disabled = !clear && !open;
    });
    document.querySelector(".goal").hidden = unit.cleared.length < tiles.length;
    drawHud();
  }

  function markSeen(i) {
    const id = stage.id;
    const best = unit.read[id] ?? -1;
    if (i > best) {
      unit.read[id] = i;
      if (!unit.cleared.includes(id)) { xp += XP_PER_CARD; gained += XP_PER_CARD; }
      if (!days.includes(today())) days = [...days, today()].slice(-KEEP_DAYS);
      save(unitKey, unit); save("stage:xp", xp); save("stage:days", days);
    }
  }

  function show(i) {
    at = i;
    cards.forEach((c, n) => c.classList.toggle("now", n === i));
    [...pips.children].forEach((p, n) => {
      p.classList.toggle("now", n === i);
      p.classList.toggle("seen", n < i || n <= (unit.read[stage.id] ?? -1));
    });
    cards[i].scrollTop = 0;
    prevBtn.disabled = i === 0;
    markSeen(i);
    drawHud();
  }

  function open(li) {
    stage = document.getElementById(li.dataset.stage);
    cards = [...stage.querySelectorAll(".card")];
    gained = 0;
    deck.append(stage);
    title.textContent = li.querySelector(".num").textContent + " " + stage.dataset.name;
    pips.replaceChildren(...cards.map(() => document.createElement("i")));
    play.classList.remove("done");
    nextBtn.hidden = false; prevBtn.hidden = false; onBtn.hidden = true;
    const read = unit.read[stage.id] ?? -1;
    const resume = unit.cleared.includes(stage.id) ? 0 : Math.min(read, cards.length - 1);
    play.showModal();
    show(Math.max(resume, 0));
  }

  function finish() {
    if (!unit.cleared.includes(stage.id)) unit.cleared.push(stage.id);
    save(unitKey, unit);
    gain.textContent = gained;
    play.classList.add("done");
    prevBtn.hidden = true; nextBtn.hidden = true;
    const i = tiles.findIndex(li => li.dataset.stage === stage.id);
    onBtn.hidden = i === tiles.length - 1;
    drawMap();
    (onBtn.hidden ? play.querySelector(".close") : onBtn).focus();
  }

  const next = () => { if (play.classList.contains("done")) return; at < cards.length - 1 ? show(at + 1) : finish(); };
  const prev = () => { if (!play.classList.contains("done") && at > 0) show(at - 1); };

  tiles.forEach(li => li.querySelector("button").addEventListener("click", () => open(li)));
  nextBtn.addEventListener("click", next);
  prevBtn.addEventListener("click", prev);
  onBtn.addEventListener("click", () => {
    const i = tiles.findIndex(li => li.dataset.stage === stage.id);
    play.close();
    open(tiles[i + 1]);
  });
  play.querySelector(".close").addEventListener("click", () => play.close());
  play.addEventListener("close", () => {
    if (stage) store.append(stage);
    cards.forEach(c => c.classList.remove("now"));
    stage = null;
    drawMap();
  });
  play.addEventListener("keydown", e => {
    if (e.key === "ArrowRight" || (e.key === "Enter" && e.target === nextBtn)) { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
  });

  // 휴대폰: 카드를 옆으로 밀어 넘겨요. 표나 코드처럼 옆으로 밀리는 칸 안에서는 넘기지 않아요.
  let startX = null, startY = null;
  deck.addEventListener("pointerdown", e => {
    startX = e.target.closest("pre, .wide") ? null : e.clientX;
    startY = e.clientY;
  });
  deck.addEventListener("pointerup", e => {
    if (startX === null) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) dx < 0 ? next() : prev();
    startX = null;
  });

  drawMap();
})();
