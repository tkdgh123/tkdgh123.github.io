// 스테이지 공부 화면의 게임 규칙. 화면 글은 모두 HTML에 있고 여기서는 숫자와 상태만 바꿔요.
// 기록은 이 브라우저 localStorage에만 둬요. 어디로도 보내지 않아요.
//   stage:<data-unit>  이 단원에서 깬 판, 판마다 어디까지 읽었는지, 별, 받은 상품, 연 상자, 오늘 복습한 판, 열쇠로 연 판, 문제마다 다음 복습 날(due)
//   stage:game         모든 단원을 합친 경험치, 코인, 물건, 배지, 공부한 날짜. 단원마다 따로인 배지는 "이름:단원"으로 저장해요
// 왕관 말처럼 한 단원에만 있는 상품은 body의 data-unit-prize에 적어요.
// 판마다 추천 시간(초)은 section.stage의 data-time, 퀴즈 만점 상품은 data-prize에 손으로 적어요.
(() => {
  // 바꿀 만한 숫자
  const XP_CARD = 10;           // 처음 읽는 카드 한 장
  const XP_REVIEW = 5;          // 깬 판을 다시 읽을 때 카드 한 장(판마다 하루 한 번)
  const XP_QUIZ = 15;           // 퀴즈 한 문제를 처음 맞혔을 때
  const XP_QUIZ_REVIEW = 5;     // 다시 보기에서 맞혔을 때
  const LEVEL_BASE = 100, LEVEL_STEP = 20;   // 레벨 n에서 n+1까지 필요한 경험치 = BASE + STEP * (n - 1)
  const COIN_LEVEL = 3, COIN_CLEAR = 2, COIN_REVIEW = 1;
  const CHEST_MIN = 1, CHEST_MAX = 5;
  const PRIZE_COINS = 10;       // 상품이 코인일 때
  const COMBO_EVERY = 5;        // 콤보 5, 10, 15...마다 그 수만큼 보너스 경험치
  const STREAK_BOOST_DAYS = 3, STREAK_BOOST = 1.5;
  const READ_MS_PER_CHAR = 60, READ_MS_MIN = 3000, READ_MS_MAX = 20000;  // 1초에 약 16자보다 빨리 넘기면 경험치 없음
  // 오늘의 복습: 맞힌 문제는 1, 3, 7, 14, 30일 뒤에 다시 내고, 틀린 문제는 그날 바로 다시 내요
  const REVIEW_DAYS = [1, 3, 7, 14, 30];
  const DRILL_MAX = 10;         // 복습 한 번에 내는 문제 수
  const XP_DRILL = 10, DRILL_MULT = 2, COIN_DRILL = 2;   // 복습에서 맞힌 문제 하나의 경험치, 복습 배율, 복습 한 번의 코인
  const SWIPE_PX = 50, KEEP_DAYS = 120, BANNER_MS = 2400, TELL_MS = 1400, CLOCK_TICK_MS = 250;
  const TIME_LOW = 0.2;         // 남은 시간이 이 비율 아래면 시간 막대가 주황
  // 움직임(밀리초)
  const MOVE_MS = 260, LEAVE_MS = 180, CLOSE_MS = 200, STAMP_MS = 950, COUNT_MS = 700;
  const EASE = "cubic-bezier(.2, .8, .3, 1)";
  const FLOAT_ROOM = 70;       // 떠오르는 숫자가 위로 뜨려면 필요한 높이(px)

  document.documentElement.classList.add("js");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const unitName = document.body.dataset.unit;
  const unitKey = "stage:" + unitName;
  // 단원마다 따로 받는 배지. 이름만 저장하던 때의 기록은 단원이 1단원뿐이었어요
  const PER_UNIT_BADGES = ["unit-clear", "all-stars"], FIRST_UNIT = "programming-1";
  const badgeKey = id => PER_UNIT_BADGES.includes(id) ? `${id}:${unitName}` : id;
  const load = (key, empty) => { try { return { ...empty, ...JSON.parse(localStorage.getItem(key)) }; } catch { return empty; } };
  const saveAll = () => { try { localStorage.setItem(unitKey, JSON.stringify(unit)); localStorage.setItem("stage:game", JSON.stringify(game)); } catch { /* 저장이 막힌 브라우저면 이번 방문에만 기억해요 */ } };

  const unit = load(unitKey, { cleared: [], read: {}, stars: {}, prized: [], quizPaid: {}, chests: {}, reviewed: {}, keyed: [], due: {} });
  const game = load("stage:game", { xp: 0, coins: 0, potions: 0, shields: 0, keys: 0, skins: ["base"], skin: "base", badges: [], chestsOpened: 0, bestCombo: 0, potionUsed: false, reviews: 0, days: [] });
  // 1판 기록(stage:xp, stage:days)이 있으면 옮겨 와요
  if (localStorage.getItem("stage:xp") && !localStorage.getItem("stage:game")) {
    try { game.xp = JSON.parse(localStorage.getItem("stage:xp")) || 0; game.days = JSON.parse(localStorage.getItem("stage:days")) || []; } catch { /* 옛 기록이 깨졌으면 새로 시작 */ }
  }

  game.badges = [...new Set(game.badges.map(id => PER_UNIT_BADGES.includes(id) ? `${id}:${FIRST_UNIT}` : id))];

  const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = dayKey(new Date());
  const shiftDay = (key, n) => { const [y, m, d] = key.split("-").map(Number); return dayKey(new Date(y, m - 1, d + n)); };
  const clockText = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

  const tiles = $$(".map li");
  const ids = tiles.map(li => li.dataset.stage);
  const limitOf = id => Number(document.getElementById(id).dataset.time);
  const play = $(".play"), deck = $(".deck", play), pips = $(".pips", play), store = $(".store");
  const prevBtn = $(".prev", play), nextBtn = $(".next", play), onBtn = $(".onward", play), mapBtn = $(".tomap", play);
  const chestBtn = $(".chest", play), comboBox = $(".combo", play);
  const playNote = $(".play > header .note"), barNote = $(".gamebar .note"), midNote = $(".play .mid .note");
  const scoreBox = $(".play .score"), clockBox = $("[data-clock]", play), timeFill = $(".timebar i", play);

  // 연속 방패: 빠진 날이 방패 수 이하면 그날들을 채워 연속을 지켜요
  (() => {
    const last = [...game.days].sort().pop();
    if (!last || last >= shiftDay(today, -1)) return;
    const gap = [];
    for (let d = shiftDay(last, 1); d < today; d = shiftDay(d, 1)) gap.push(d);
    if (gap.length <= game.shields) {
      game.shields -= gap.length;
      game.days.push(...gap);
      saveAll();
      setTimeout(() => say("#t-shield", gap.length), 600);
    }
  })();

  const streak = () => {
    const set = new Set(game.days);
    let d = set.has(today) ? today : shiftDay(today, -1), n = 0;
    while (set.has(d)) { n++; d = shiftDay(d, -1); }
    return n;
  };
  const levelOf = xp => { let lv = 1, need = LEVEL_BASE; while (xp >= need) { xp -= need; lv++; need = LEVEL_BASE + LEVEL_STEP * (lv - 1); } return { lv, into: xp, need }; };
  // 별 셋: 다 읽기, 추천 시간 안에 읽기, 퀴즈 만점
  const starsOf = id => [unit.cleared.includes(id), !!unit.stars[id]?.time, !!unit.stars[id]?.quiz];
  const starCount = () => ids.reduce((n, id) => n + starsOf(id).filter(Boolean).length, 0);

  delete unit.today;   // 3판까지 쓰던 '오늘의 판' 기록

  // 문제마다 이름(판:순서)과 정답 보기를 표시해 둬요. 보기를 섞어도 정답을 잃지 않아요
  const knownQ = new Set();
  ids.forEach((id, n) => $$(".q", document.getElementById(id)).forEach((q, k) => {
    q.dataset.qid = id + ":" + k;
    knownQ.add(q.dataset.qid);
    q.dataset.from = tiles[n].querySelector(".num").textContent;
    $$(".opts li", q)[Number(q.dataset.answer) - 1].dataset.right = "";
    // 이 판 기록보다 먼저 깬 판의 문제는 오늘 첫 복습으로 잡아요
    if (unit.cleared.includes(id) && !unit.due[q.dataset.qid]) unit.due[q.dataset.qid] = { box: 0, day: today, miss: false };
  }));
  // 1세대~4세대처럼 순서가 뜻인 보기(data-fixed)는 섞지 않아요
  function resetQuiz(q) {
    q.classList.remove("now", "answered");
    const ol = $(".opts", q), lis = [...ol.children];
    lis.forEach(o => o.classList.remove("right", "wrong", "picked"));
    if (ol.hasAttribute("data-fixed")) return;
    for (let i = lis.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [lis[i], lis[j]] = [lis[j], lis[i]]; }
    ol.append(...lis);
  }
  // 맞히면 다음 복습 간격이 한 칸 늘어요. 아직 복습할 날이 안 된 문제는 그대로 둬요. 틀리면 처음 칸으로 가서 오늘 다시 나와요
  function grade(qid, ok) {
    const d = unit.due[qid];
    if (!ok) { unit.due[qid] = { box: 0, day: today, miss: true }; return; }
    if (d && d.day > today) return;
    const box = d ? Math.min(d.box + (d.miss ? 0 : 1), REVIEW_DAYS.length - 1) : 0;
    unit.due[qid] = { box, day: shiftDay(today, REVIEW_DAYS[box]), miss: false };
  }
  // 나중에 페이지에서 빠진 문제의 기록은 버려요
  unit.due = Object.fromEntries(Object.entries(unit.due).filter(([qid]) => knownQ.has(qid)));
  // 오늘 낼 문제: 틀린 것 먼저, 그다음 오래 기다린 것부터
  const qOrder = qid => { const [id, k] = qid.split(":"); return ids.indexOf(id) * 100 + Number(k); };
  const dueList = () => Object.entries(unit.due).filter(([, d]) => d.day <= today)
    .sort(([a, x], [b, y]) => (y.miss - x.miss) || x.day.localeCompare(y.day) || qOrder(a) - qOrder(b)).map(([qid]) => qid);

  // 화면 글 조각은 HTML의 <template>에 있어요. 숫자만 채워서, 정해 둔 자리의 글과 잠깐 바꿔 끼워요(위에 겹쳐 띄우지 않아요)
  const fill = (tpl, nums = []) => {
    const t = $(tpl).content.cloneNode(true);
    $$("[data-n]", t).forEach((el, i) => { el.textContent = nums[i] ?? ""; });
    return t;
  };
  const prizeName = type => $(`#t-prize-${type}`).content.textContent;

  // 화면 효과. 움직임 줄이기를 켠 기기에서는 하지 않아요
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fxLayer = () => play.open ? $(".fx", play) : $("body > .fx");
  const BIT_COLORS = { pass: ["clear", "open", "paper"], coin: ["open", "open", "paper"], party: ["open", "clear", "boost", "paper", "sky"] };
  const drop = el => el.remove();
  // 네모 조각이 el 가운데에서 튀어 올랐다 떨어져요
  function burst(el, { n = 12, colors = "pass", spread = 90, lift = 60 } = {}) {
    if (calm() || !el) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    const x = r.left + r.width / 2, y = r.top + r.height / 2, layer = fxLayer(), palette = BIT_COLORS[colors];
    for (let k = 0; k < n; k++) {
      const bit = document.createElement("i"), size = 6 + Math.round(Math.random() * 5);
      bit.className = "bit " + palette[k % palette.length];
      bit.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
      layer.append(bit);
      const a = Math.random() * Math.PI * 2, d = spread * (0.45 + Math.random() * 0.55);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.6 - lift * (0.5 + Math.random() * 0.5), spin = (Math.random() - 0.5) * 540;
      bit.animate([
        { transform: "translate(-50%, -50%)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(calc(-50% + ${dx * 1.2}px), calc(-50% + ${dy + 70}px)) rotate(${spin}deg)`, opacity: 0 }
      ], { duration: 650 + Math.random() * 300, easing: "cubic-bezier(.25, .7, .45, 1)" }).onfinish = () => drop(bit);
    }
  }
  // 판 위쪽에서 종이 조각이 쏟아져요(클리어, 목표 달성)
  function confetti(el, n = 40) {
    if (calm() || !el) return;
    const r = el.getBoundingClientRect(), layer = fxLayer(), palette = BIT_COLORS.party;
    for (let k = 0; k < n; k++) {
      const bit = document.createElement("i"), w = 6 + Math.round(Math.random() * 6);
      bit.className = "bit " + palette[k % palette.length];
      bit.style.cssText = `left:${r.left + Math.random() * r.width}px;top:${r.top - 10}px;width:${w}px;height:${Math.round(w * 1.4)}px`;
      layer.append(bit);
      const fall = 220 + Math.random() * 260, drift = (Math.random() - 0.5) * 120, spin = (Math.random() - 0.5) * 900;
      bit.animate([
        { transform: "translate(-50%, -40px)", opacity: 0 },
        { transform: `translate(-50%, 0) rotate(${spin / 4}deg)`, opacity: 1, offset: 0.15 },
        { transform: `translate(calc(-50% + ${drift}px), ${fall}px) rotate(${spin}deg)`, opacity: 0 }
      ], { duration: 1300 + Math.random() * 700, delay: Math.random() * 250, easing: "cubic-bezier(.3, .6, .5, 1)", fill: "backwards" }).onfinish = () => drop(bit);
    }
  }
  // "+15" 같은 숫자가 el 위로 떠올라요
  function floatUp(el, text) {
    if (calm() || !el || !text) return;
    const r = el.getBoundingClientRect(), pop = document.createElement("b");
    if (!r.width) return;
    pop.className = "pop";
    pop.textContent = text;
    // 화면 맨 위(판 머리 줄의 점수)에서는 위로 뜰 자리가 없어서 아래로 내려와요
    const down = r.top < FLOAT_ROOM, way = down ? 1 : -1;
    pop.style.cssText = `left:${r.left + r.width / 2}px;top:${down ? r.bottom + 4 : r.top - 20}px`;
    fxLayer().append(pop);
    pop.animate([
      { transform: "translate(-50%, 0)", opacity: 0 },
      { transform: `translate(-50%, ${way * 10}px)`, opacity: 1, offset: 0.2 },
      { transform: `translate(-50%, ${way * 36}px)`, opacity: 0 }
    ], { duration: 900, easing: "ease-out" }).onfinish = () => drop(pop);
  }
  // 판 가운데에 큰 도장이 찍혔다 사라져요. 글은 HTML의 .fx 안에 있어요
  function stamp(name, delay = 0) {
    if (calm()) return;
    const el = $(`.fx [data-stamp="${name}"]`, play);
    el.getAnimations().forEach(a => a.cancel());
    el.animate([
      { transform: "translate(-50%, -50%) scale(1.9) rotate(-10deg)", opacity: 0 },
      { transform: "translate(-50%, -50%) scale(1) rotate(-4deg)", opacity: 1, offset: 0.18 },
      { transform: "translate(-50%, -50%) scale(1.04) rotate(-4deg)", opacity: 1, offset: 0.24 },
      { transform: "translate(-50%, -50%) scale(1) rotate(-4deg)", opacity: 1, offset: 0.72 },
      { transform: "translate(-50%, -80%) scale(1) rotate(-4deg)", opacity: 0 }
    ], { duration: STAMP_MS, delay, easing: "ease-out", fill: "backwards" });
  }
  // 숫자를 0부터 세어 올려요
  function countUp(el, to, prefix = "") {
    if (calm()) { el.textContent = prefix + to; return; }
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / COUNT_MS);
      el.textContent = prefix + Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // CSS 움직임 하나를 처음부터 다시 틀어요
  function flash(el, cls) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  }
  const timers = new Map();
  function swapIn(host, tpl, nums, ms) {
    host.replaceChildren(fill(tpl, nums));
    host.parentElement.classList.add("noting");
    flash(host, "in");
    clearTimeout(timers.get(host));
    timers.set(host, setTimeout(() => host.parentElement.classList.remove("noting"), ms));
  }
  // 큰 알림(레벨 업, 배지, 열쇠, 방패, 상품): 판 화면이면 제목 줄, 지도면 게임 막대의 레벨 자리
  const say = (tpl, ...nums) => swapIn(play.open ? playNote : barNote, tpl, nums, BANNER_MS);
  // 작은 알림(빨라요, 콤보, 상자, 정답): 판 화면 아래 가운데
  const tell = (tpl, ...nums) => swapIn(midNote, tpl, nums, TELL_MS);
  function bumpScore() {
    $("[data-run-xp]", play).textContent = run.xp + run.bonus;
    scoreBox.classList.remove("bump"); void scoreBox.offsetWidth; scoreBox.classList.add("bump");
  }

  function gainXp(n) {
    const before = levelOf(game.xp).lv;
    game.xp += n;
    const after = levelOf(game.xp).lv;
    if (after > before) {
      game.coins += COIN_LEVEL * (after - before);
      say("#t-level", after, COIN_LEVEL * (after - before));
      burst(play.open ? playNote : barNote, { n: 18, colors: "coin", spread: 120 });
    }
  }
  function markDay() { if (!game.days.includes(today)) game.days = [...game.days, today].slice(-KEEP_DAYS); }

  // 배지: 조건은 여기, 이름과 설명은 HTML의 배지 목록에 있어요
  const BADGES = {
    "first-clear": () => unit.cleared.length >= 1,
    "five-clear": () => unit.cleared.length >= 5,
    "unit-clear": () => unit.cleared.length >= ids.length,
    "quiz-perfect": () => Object.values(unit.stars).some(s => s.quiz),
    "time-5": () => Object.values(unit.stars).filter(s => s.time).length >= 5,
    "all-stars": () => starCount() >= ids.length * 3,
    "streak-3": () => streak() >= 3,
    "streak-7": () => streak() >= 7,
    "level-5": () => levelOf(game.xp).lv >= 5,
    "level-10": () => levelOf(game.xp).lv >= 10,
    "combo-20": () => game.bestCombo >= 20,
    "chest-5": () => game.chestsOpened >= 5,
    "potion": () => game.potionUsed,
    "review": () => game.reviews >= 1
  };
  function checkBadges() {
    const had = game.badges.length;
    for (const [id, ok] of Object.entries(BADGES)) {
      if (!game.badges.includes(badgeKey(id)) && ok()) {
        game.badges.push(badgeKey(id));
        say("#t-badge", $(`#badges [data-badge="${id}"] h3`).textContent);
        burst(play.open ? playNote : barNote, { n: 10, colors: "party" });
      }
    }
    if (game.badges.length > had) saveAll();   // 판을 끝낸 뒤 바로 닫아도 받은 배지가 남게
  }

  function drawHud() {
    const { lv, into, need } = levelOf(game.xp);
    $$("[data-level]").forEach(el => { el.textContent = lv; });
    const filled = Math.floor(into / need * 10);
    $$(".xp i").forEach((seg, i) => seg.classList.toggle("on", i < filled));
    $("[data-xp]").textContent = `${into}/${need}`;
    $$("[data-coins]").forEach(el => { el.textContent = game.coins; });
    const s = streak();
    // 연속, 방패, 물약, 열쇠는 하나라도 생기면 보여요
    const chip = (sel, n) => { const el = $(sel); el.textContent = n; el.closest("li").hidden = n === 0; };
    chip("[data-streak]", s);
    chip("[data-shields]", game.shields);
    chip("[data-potions]", game.potions);
    chip("[data-keys]", game.keys);
    $("[data-cleared]").textContent = unit.cleared.length;
    $("[data-stars]").textContent = starCount();
    $(".hud .boost").hidden = s < STREAK_BOOST_DAYS;
    const x2 = ids.some(isTodayStage);
    $(".hud li.today").hidden = !x2;
    $(".hud li.x2day").hidden = x2 || !stops.length;
    $("[data-x2-day]").textContent = stops.map(s => $("time", s).textContent).join(", ");
    drawShop();
    $$("#badges [data-badge]").forEach(li => li.classList.toggle("got", game.badges.includes(badgeKey(li.dataset.badge))));
  }

  // 공부 차례의 하루 분량: 지도 칸 안 .stop 책갈피까지가 그날 목표예요. 날짜는 책갈피의 time에 손으로 적어요
  const stops = $$(".map .stop"), planBox = $(".plan");
  const stopAt = s => tiles.indexOf(s.closest("li"));
  const leftTo = s => tiles.slice(0, stopAt(s) + 1).filter(li => !unit.cleared.includes(li.dataset.stage)).length;
  const goalStop = () => stops.find(s => leftTo(s) > 0) || stops[stops.length - 1];
  // 오늘 단원 x2: 책갈피 날짜가 오늘인 하루 분량(앞 책갈피 다음 판부터 그 책갈피 판까지)은 모두 경험치 두 배예요.
  // 날짜표에서 오늘이 다른 단원이면 이 단원에는 x2가 없어요
  function isTodayStage(id) {
    const i = ids.indexOf(id);
    let from = 0;
    for (const s of stops) {
      const to = stopAt(s);
      if ($("time", s).dateTime === today && i >= from && i <= to) return true;
      from = to + 1;
    }
    return false;
  }
  function drawPlan() {
    stops.forEach(s => s.classList.toggle("reached", leftTo(s) === 0));
    if (!planBox || !stops.length) return;
    const s = goalStop(), time = $("time", s), left = leftTo(s);
    planBox.classList.toggle("today", time.dateTime === today);
    planBox.classList.toggle("done", left === 0);
    $("[data-goal-day]", planBox).textContent = time.textContent;
    $("[data-goal-to]", planBox).textContent = tiles[stopAt(s)].querySelector(".num").textContent;
    $("[data-goal-left]", planBox).textContent = left;
  }

  const dueBox = $(".due");
  function drawDue() {
    const all = Object.values(unit.due), list = dueList();
    dueBox.hidden = !all.length;
    if (!all.length) return;
    const miss = list.filter(qid => unit.due[qid].miss).length;
    dueBox.classList.toggle("empty", !list.length);
    $("[data-due-miss]", dueBox).textContent = miss;
    $("[data-due-old]", dueBox).textContent = list.length - miss;
    const next = all.map(d => d.day).filter(d => d > today).sort()[0];
    $("[data-due-next]", dueBox).textContent = next ? `${Number(next.slice(5, 7))}/${Number(next.slice(8))}` : "";
  }

  function drawMap() {
    tiles.forEach((li, i) => {
      const id = ids[i];
      const clear = unit.cleared.includes(id);
      const open = !clear && (i === 0 || unit.keyed.includes(id) || unit.cleared.includes(ids[i - 1]));
      li.classList.toggle("clear", clear);
      li.classList.toggle("open", open);
      li.classList.toggle("keyable", !clear && !open && game.keys > 0);
      li.querySelector("button").disabled = !clear && !open && game.keys === 0;
      const got = starsOf(id);
      $$(".stars i", li).forEach((star, n) => star.classList.toggle("on", got[n]));
      $("[data-limit]", li).textContent = clockText(limitOf(id));
    });
    $(".goal").hidden = unit.cleared.length < ids.length;
    drawPlan();
    drawDue();
    placeToken();
    drawHud();
  }

  // 말은 처음 열린(아직 안 깬) 판 위쪽 틈에 서요. 다 깼으면 마지막 판 위에
  const token = $(".token"), map = $(".map");
  function placeToken() {
    if (!map.offsetParent) return;
    const li = tiles.find(li => li.classList.contains("open")) || tiles[tiles.length - 1];
    const box = map.getBoundingClientRect(), b = li.querySelector("button").getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(map).rowGap), tall = token.offsetHeight || 26;
    const narrow = matchMedia("(max-width: 720px)").matches;
    token.style.left = (b.left - box.left + (narrow ? 44 : 14)) + "px";
    token.style.top = (b.top - box.top - (gap + tall) / 2 - 2) + "px";
    token.className = "token skin-" + game.skin;
    token.hidden = false;
  }
  addEventListener("resize", () => requestAnimationFrame(placeToken));

  // 상점
  const shop = $("#shop");
  function drawShop() {
    $$("li[data-item]", shop).forEach(li => {
      const item = li.dataset.item, price = Number(li.dataset.price);
      const skin = li.dataset.skin, prizeOnly = li.hasAttribute("data-prize-only");
      const owned = skin && game.skins.includes(skin);
      li.classList.toggle("owned", !!owned && game.skin !== skin);
      li.classList.toggle("using", !!owned && game.skin === skin);
      $(".buy", li).disabled = skin ? (game.skin === skin || (!owned && (prizeOnly || game.coins < price))) : game.coins < price;
      const have = $("[data-have]", li);
      if (have) have.textContent = { potion: game.potions, shield: game.shields, key: game.keys }[item] ?? "";
    });
  }
  shop.addEventListener("click", e => {
    const btn = e.target.closest(".buy");
    if (!btn || btn.disabled) return;
    const li = btn.closest("li"), item = li.dataset.item, price = Number(li.dataset.price), skin = li.dataset.skin;
    if (skin && game.skins.includes(skin)) { game.skin = skin; }
    else {
      if (li.hasAttribute("data-prize-only") || game.coins < price) return;
      game.coins -= price;
      if (item === "potion") game.potions++;
      if (item === "shield") game.shields++;
      if (item === "key") game.keys++;
      if (skin) { game.skins.push(skin); game.skin = skin; }
    }
    burst(btn, { n: 12, colors: "coin", spread: 70 });
    saveAll(); drawMap();
    flash($("[data-have]", li), "got");
  });

  // 상점과 배지는 지도 자리에 바꿔 보여요(#shop, #badges). 뒤로 가기로 지도에 돌아와요
  const views = $$(".view");
  let mapScroll = 0;
  function route() {
    const view = views.find(v => "#" + v.id === location.hash);
    const wasView = document.body.classList.contains("viewing");
    if (view && !wasView) mapScroll = scrollY;
    views.forEach(v => { v.hidden = v !== view; });
    document.body.classList.toggle("viewing", !!view);
    $$(".gamebar .tab").forEach(a => a.toggleAttribute("aria-current", a.getAttribute("href") === location.hash));
    if (view) scrollTo(0, 0);
    if (!view && wasView) { placeToken(); scrollTo(0, mapScroll); }
    if (!calm() && !!view !== wasView) {
      (view ? [view] : $$(".hud, .map")).forEach(el => el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: MOVE_MS, easing: EASE }));
    }
  }
  addEventListener("hashchange", route);

  // 판 하나 돌리기: 준비 화면, 카드 읽기(시계가 가요), 퀴즈, 결과
  let stage = null, cards = [], quizzes = [], at = 0, run = null, clockTimer = 0;
  const isReview = id => unit.cleared.includes(id);
  const mode = m => play.classList.contains(m);

  function multiplier() {
    let m = 1;
    if (isTodayStage(stage.id)) m *= 2;
    if (run.potion) m *= 2;
    if (streak() >= STREAK_BOOST_DAYS) m *= STREAK_BOOST;
    return m;
  }
  function drawChips() {
    $$(".c-today", play).forEach(el => { el.hidden = !isTodayStage(stage.id); });
    $$(".c-potion", play).forEach(el => { el.hidden = !run.potion; });
    $$(".c-streak", play).forEach(el => { el.hidden = streak() < STREAK_BOOST_DAYS; });
  }
  function drawStars(row, got, fresh = []) {
    $$("li", row).forEach((li, n) => { li.classList.toggle("got", got[n]); li.classList.toggle("new", !!fresh[n]); });
  }
  const makePips = n => pips.replaceChildren(...Array.from({ length: n }, () => document.createElement("i")));

  // 배율이 1이면 보너스가 없으니 칩을 흐리게 둬요
  function showMult(m) {
    const chip = $(".mult", play);
    chip.textContent = "x" + m;
    chip.classList.toggle("plain", m === 1);
  }

  // 판 안의 화면(시작, 카드, 퀴즈, 결과)을 바꿀 때 나가는 것은 옆으로 빠지고 들어오는 것은 반대쪽에서 들어와요.
  // 판 높이도 한 번에 튀지 않고 새 높이로 따라가요. dir 1은 앞으로, -1은 뒤로, "up"은 결과, 0은 높이만
  const shownBox = () => mode("ready") ? $(".start", play) : mode("done") ? $(".result", play) : $(".card.now, .q.now", deck);
  function morph(change, dir = 0) {
    if (calm() || !play.open) { change(); return; }
    const from = deck.offsetHeight, old = shownBox();
    change();
    const now = shownBox();
    if (dir && now && old !== now) {
      const dx = dir === "up" ? 0 : 28 * dir, dy = dir === "up" ? 28 : 0;
      deck.scrollTop = 0;
      now.getAnimations().forEach(a => a.cancel());
      now.classList.remove("leaving");
      now.animate([{ opacity: 0, transform: `translate(${dx}px, ${dy}px)` }, { opacity: 1, transform: "none" }], { duration: MOVE_MS, easing: EASE });
      if (old && deck.contains(old)) {
        old.classList.add("leaving");
        const out = old.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translate(${-dx}px, ${-dy / 3}px)` }], { duration: LEAVE_MS, easing: "ease-in", fill: "forwards" });
        out.onfinish = () => { old.classList.remove("leaving"); out.cancel(); };
      }
    }
    // 앞의 높이 움직임이 남아 있으면 끊고 지금 높이에서 새로 시작해요
    deck.getAnimations().forEach(a => a.cancel());
    const to = deck.offsetHeight;
    if (Math.abs(to - from) > 1) {
      deck.classList.add("moving");
      deck.animate([{ height: from + "px" }, { height: to + "px" }], { duration: MOVE_MS, easing: EASE }).onfinish = () => deck.classList.remove("moving");
    } else deck.classList.remove("moving");
  }
  // 판 화면을 닫을 때도 아래로 빠지며 사라져요
  function closePlay() {
    if (!play.open || play.classList.contains("closing")) return;
    if (calm()) { play.close(); return; }
    play.classList.add("closing");
    setTimeout(() => { play.classList.remove("closing"); play.close(); }, CLOSE_MS);
  }

  function open(li) {
    const id = li.dataset.stage;
    if (!li.classList.contains("open") && !li.classList.contains("clear")) {
      if (game.keys < 1) return;
      game.keys--; unit.keyed.push(id); saveAll(); drawMap();
      say("#t-key", li.querySelector(".num").textContent);
    }
    stage = document.getElementById(id);
    cards = $$(".card", stage);
    quizzes = $$(".q", stage);
    quizzes.forEach(resetQuiz);
    const review = isReview(id);
    const reviewDone = review && unit.reviewed[id] === today;
    run = { drill: false, missed: [], review, reviewDone, potion: false, combo: 0, xp: 0, bonus: 0, seen: new Set(), slowRead: new Set(), shownAt: 0,
      startAt: 0, readMs: 0, qi: 0, right: 0, limit: limitOf(id),
      chestAt: !review && !unit.chests[id] ? 1 + Math.floor(Math.random() * Math.max(1, cards.length - 2)) : -1, chestGot: 0 };
    deck.append(stage);
    $("header h2", play).textContent = li.querySelector(".num").textContent + " " + stage.dataset.name;
    $(".s-name", play).textContent = stage.dataset.name;
    makePips(cards.length);
    // 준비 화면
    const start = $(".start", play), prized = unit.prized.includes(id);
    $("[data-limit]", start).textContent = clockText(run.limit);
    $("[data-cards]", start).textContent = cards.length;
    $("[data-quiz-n]", start).textContent = quizzes.length;
    $(".prize-name", start).textContent = prizeName(stage.dataset.prize);
    $(".s-prize", start).hidden = prized;
    $(".s-prized", start).hidden = !prized;
    drawStars($(".starrow", start), starsOf(id));
    $(".s-new", start).hidden = review;
    $(".s-review", start).hidden = !review || reviewDone;
    $(".s-done", start).hidden = !reviewDone;
    $(".usepotion", start).hidden = game.potions < 1 || reviewDone;
    $("[data-potions-left]", start).textContent = game.potions;
    play.classList.remove("done", "quiz");
    play.classList.add("ready");
    $("[data-run-xp]", play).textContent = 0;
    showMult(multiplier());
    clockBox.textContent = clockText(run.limit);
    clockBox.classList.remove("over");
    timeFill.style.width = "100%";
    timeFill.classList.remove("low");
    onBtn.hidden = true; mapBtn.hidden = true;
    drawChips();
    if (!play.open) play.showModal();
    $(".go", play).focus();
  }

  function tick() {
    const left = run.limit * 1000 - (performance.now() - run.startAt);
    clockBox.textContent = left >= 0 ? clockText(Math.ceil(left / 1000)) : "+" + clockText(Math.floor(-left / 1000));
    clockBox.classList.toggle("over", left < 0);
    const share = left / (run.limit * 1000);
    timeFill.style.width = Math.max(0, share) * 100 + "%";
    timeFill.classList.toggle("low", share < TIME_LOW);
  }

  function begin(usePotion) {
    if (usePotion && game.potions > 0) { game.potions--; run.potion = true; game.potionUsed = true; saveAll(); }
    run.mult = multiplier();
    drawChips();
    run.startAt = performance.now();
    clearInterval(clockTimer);
    clockTimer = setInterval(tick, CLOCK_TICK_MS);
    morph(() => { play.classList.remove("ready"); show(0); }, 1);
    stamp("go");
    nextBtn.focus();
  }

  function show(i) {
    at = i;
    cards.forEach((c, n) => c.classList.toggle("now", n === i));
    const best = run.review ? -1 : (unit.read[stage.id] ?? -1);
    [...pips.children].forEach((p, n) => {
      p.classList.toggle("now", n === i);
      p.classList.toggle("seen", n !== i && (n <= best || run.seen.has(n)));
    });
    prevBtn.disabled = i === 0;
    nextBtn.disabled = false;
    chestBtn.hidden = !(i === run.chestAt && !run.chestGot);
    comboBox.hidden = run.combo < 2;
    showMult(run.mult);
    $("[data-combo]", play).textContent = run.combo;
    run.shownAt = performance.now();
  }

  // 다음으로 넘길 때 지금 카드를 제대로 읽었는지 보고 경험치를 정해요
  function score() {
    const i = at;
    const needMs = Math.max(READ_MS_MIN, Math.min(READ_MS_MAX, cards[i].textContent.trim().length * READ_MS_PER_CHAR));
    const slow = performance.now() - run.shownAt >= needMs;
    if (slow) run.slowRead.add(i);
    if (run.seen.has(i) || run.reviewDone) return;
    if (!run.review && i <= (unit.read[stage.id] ?? -1)) { run.seen.add(i); return; }
    if (!slow) {
      run.combo = 0;
      tell("#t-fast");
      flash(pips.children[i], "miss");
      return;
    }
    run.seen.add(i);
    const got = Math.round((run.review ? XP_REVIEW : XP_CARD) * run.mult);
    run.xp += got;
    run.combo++;
    game.bestCombo = Math.max(game.bestCombo, run.combo);
    gainXp(got);
    if (run.combo % COMBO_EVERY === 0) {
      run.bonus += run.combo;
      gainXp(run.combo);
      tell("#t-combo", run.combo, run.combo);
      burst($(".mid", play), { n: 16, colors: "party", spread: 110 });
    }
    bumpScore();
    floatUp(scoreBox, "+" + got);
    flash(pips.children[i], "pop");
    if (!run.review) unit.read[stage.id] = Math.max(unit.read[stage.id] ?? -1, i);
    markDay();
    saveAll();
    checkBadges();
    drawHud();
  }

  // 퀴즈: 카드는 덮고 한 문제씩 풀어요. 시계는 퀴즈에 들어가면 멈춰요
  function startQuiz() {
    run.readMs = performance.now() - run.startAt;
    clearInterval(clockTimer);
    tick();
    cards.forEach(c => c.classList.remove("now"));
    enterQuiz();
  }
  function enterQuiz() {
    chestBtn.hidden = true;
    play.classList.add("quiz");
    makePips(quizzes.length);
    $("[data-qn]", play).textContent = quizzes.length;
    showQ(0);
  }

  // 오늘의 복습: 판의 문제를 복사해 와서 문제만 풀어요. 시계와 별, 상품은 없어요
  const drillStage = $("#drill"), drillBox = $(".quiz", drillStage);
  function openDrill() {
    const list = dueList().slice(0, DRILL_MAX);
    if (!list.length) return;
    drillBox.replaceChildren(...list.map(qid => $(`#${qid.split(":")[0]} [data-qid="${qid}"]`).cloneNode(true)));
    stage = drillStage; cards = []; quizzes = $$(".q", drillBox);
    quizzes.forEach(q => { q.classList.remove("hit-right", "hit-wrong"); resetQuiz(q); });
    run = { drill: true, missed: [], review: false, reviewDone: false, potion: false, combo: 0, xp: 0, bonus: 0, seen: new Set(), slowRead: new Set(),
      shownAt: 0, startAt: 0, readMs: 0, qi: 0, right: 0, limit: 0, chestAt: -1, chestGot: 0,
      mult: DRILL_MULT * (streak() >= STREAK_BOOST_DAYS ? STREAK_BOOST : 1) };
    deck.append(stage);
    $("header h2", play).textContent = stage.dataset.name;
    play.classList.remove("ready", "done");
    play.classList.add("drill");
    $("[data-run-xp]", play).textContent = 0;
    showMult(run.mult);
    onBtn.hidden = true; mapBtn.hidden = true;
    if (!play.open) play.showModal();
    enterQuiz();
  }
  $(".d-go", dueBox).addEventListener("click", openDrill);
  function showQ(i) {
    run.qi = i;
    quizzes.forEach((q, n) => q.classList.toggle("now", n === i));
    [...pips.children].forEach((p, n) => p.classList.toggle("now", n === i));
    $("[data-qi]", play).textContent = i + 1;
    nextBtn.disabled = true;
    $(".opts button", quizzes[i]).focus();
  }
  function answer(btn) {
    const q = btn.closest(".q");
    if (!mode("quiz") || !q.classList.contains("now") || q.classList.contains("answered")) return;
    const opts = $$(".opts li", q), pick = opts.indexOf(btn.closest("li")) + 1, key = opts.findIndex(li => li.hasAttribute("data-right")) + 1;
    const ok = pick === key;
    grade(q.dataset.qid, ok);
    if (!ok) run.missed.push(q);
    saveAll();
    morph(() => {
      q.classList.add("answered");
      opts[pick - 1].classList.add("picked");
      opts[key - 1].classList.add("right");
      if (!ok) opts[pick - 1].classList.add("wrong");
    });
    pips.children[run.qi].classList.add(ok ? "right" : "wrong");
    flash(pips.children[run.qi], "pop");
    flash(q, ok ? "hit-right" : "hit-wrong");
    if (ok) {
      run.right++;
      let base = 0;
      if (run.drill) base = XP_DRILL;
      else {
        const paid = unit.quizPaid[stage.id] ??= [];
        if (!run.review && !paid.includes(run.qi)) { base = XP_QUIZ; paid.push(run.qi); }
        else if (run.review && !run.reviewDone) base = XP_QUIZ_REVIEW;
      }
      const got = Math.round(base * run.mult);
      if (got) { run.xp += got; gainXp(got); bumpScore(); markDay(); saveAll(); checkBadges(); drawHud(); }
      tell("#t-right", got);
      burst($("button", opts[key - 1]), { n: 14, spread: 120 });
      floatUp($("button", opts[key - 1]), got ? "+" + got : "");
    } else {
      tell("#t-wrong", key);
    }
    nextBtn.disabled = false;
    nextBtn.focus();
  }
  deck.addEventListener("click", e => { const b = e.target.closest(".q .opts button"); if (b) answer(b); });

  function next() {
    if (mode("done") || mode("ready")) return;
    if (mode("quiz")) {
      if (!quizzes[run.qi].classList.contains("answered")) return;
      if (run.qi < quizzes.length - 1) morph(() => showQ(run.qi + 1), 1); else morph(run.drill ? finishDrill : finish, "up");
      return;
    }
    score();
    if (at < cards.length - 1) morph(() => show(at + 1), 1);
    else if (quizzes.length) { morph(startQuiz, 1); stamp("quiz"); }
    else { run.readMs = performance.now() - run.startAt; clearInterval(clockTimer); morph(finish, "up"); }
  }
  function prev() { if (!mode("done") && !mode("ready") && !mode("quiz") && at > 0) morph(() => show(at - 1), -1); }

  function givePrize(type) {
    if (type === "potion") game.potions++;
    if (type === "shield") game.shields++;
    if (type === "key") game.keys++;
    if (type === "coins") game.coins += PRIZE_COINS;
    if ((type === "gold" || type === "crown") && !game.skins.includes(type)) game.skins.push(type);
  }

  // 결과 줄을 차례로 보이고 경험치를 세어 올려요. 틀린 문제는 제목을 적어 둬요
  function showResult(res) {
    $$(".r-drill", res).forEach(el => { el.hidden = !run.drill; });
    $$(".r-stage", res).forEach(el => { el.hidden = run.drill; });
    const missBox = $(".r-missed", res);
    missBox.hidden = !run.missed.length;
    $("ul", missBox).replaceChildren(...run.missed.map(q => { const li = document.createElement("li"); li.textContent = $("h3", q).textContent; return li; }));
    const rows = $$("dt:not([hidden]), dd:not([hidden])", res);
    rows.forEach(el => el.classList.remove("shown"));
    play.classList.remove("quiz");
    play.classList.add("done");
    const rowAt = el => 120 + Math.floor(rows.indexOf(el) / 2) * 180;
    rows.forEach(el => setTimeout(() => el.classList.add("shown"), rowAt(el)));
    const xpBox = $("[data-r-xp]", res);
    if (!calm()) { xpBox.textContent = "+0"; setTimeout(() => countUp(xpBox, run.xp + run.bonus, "+"), rowAt(xpBox)); }
    return rowAt;
  }
  function finishDrill() {
    const coins = run.right ? COIN_DRILL : 0;
    game.coins += coins;
    markDay();
    saveAll();
    const res = $(".result", play);
    $$(".r-first, .r-review, .r-chest, .r-prize", res).forEach(el => { el.hidden = true; });
    $("[data-r-quiz]", res).textContent = run.right;
    $("[data-r-quiz-n]", res).textContent = quizzes.length;
    $("[data-r-mult]", res).textContent = "x" + run.mult;
    $("[data-r-xp]", res).textContent = "+" + run.xp;
    $("[data-r-coins]", res).textContent = "+" + coins;
    $("[data-r-left]", res).textContent = dueList().length;
    showResult(res);
    setTimeout(() => confetti(res, run.right === quizzes.length ? 40 : 16), 200);
    quizzes.forEach(q => q.classList.remove("now"));
    mapBtn.hidden = false;
    drawMap();
    checkBadges();
    drawHud();
    mapBtn.focus();
  }

  let mapFx = null;   // 지도로 돌아갔을 때 반짝일 칸
  function finish() {
    const id = stage.id;
    let coins = 0;
    const firstClear = !unit.cleared.includes(id);
    const stop = stops.length ? goalStop() : null, goalLeft = stop ? leftTo(stop) : 0;
    if (firstClear) { unit.cleared.push(id); coins += COIN_CLEAR; }
    else if (!run.reviewDone) { unit.reviewed[id] = today; game.reviews++; coins += COIN_REVIEW; }
    game.coins += coins;
    // 별과 상품
    const before = starsOf(id);
    const inTime = run.slowRead.size === cards.length && run.readMs <= run.limit * 1000;
    const perfect = quizzes.length > 0 && run.right === quizzes.length;
    unit.stars[id] = { time: before[1] || inTime, quiz: before[2] || perfect };
    const after = starsOf(id);
    const prize = perfect && !unit.prized.includes(id) ? stage.dataset.prize : null;
    if (prize) { givePrize(prize); unit.prized.push(id); }
    const crown = document.body.dataset.unitPrize === "crown" && ids.every(x => unit.stars[x]?.quiz) && !game.skins.includes("crown");
    if (crown) givePrize("crown");
    markDay();
    saveAll();
    // 결과 줄을 차례로 보여요
    const res = $(".result", play);
    drawStars($(".starrow", res), after, after.map((s, n) => s && !before[n]));
    $("[data-r-time]", res).textContent = clockText(Math.round(run.readMs / 1000));
    $("[data-r-limit]", res).textContent = clockText(run.limit);
    $("[data-r-time]", res).parentElement.classList.toggle("over", run.readMs > run.limit * 1000);
    $("[data-r-quiz]", res).textContent = run.right;
    $("[data-r-quiz-n]", res).textContent = quizzes.length;
    $("[data-r-mult]", res).textContent = "x" + run.mult;
    $("[data-r-combo]", res).textContent = "+" + run.bonus;
    $("[data-r-chest]", res).textContent = "+" + run.chestGot;
    $("[data-r-xp]", res).textContent = "+" + (run.xp + run.bonus);
    $("[data-r-coins]", res).textContent = "+" + coins;
    $$(".r-chest", res).forEach(el => { el.hidden = !run.chestGot; });
    $$(".r-prize", res).forEach(el => { el.hidden = !prize; });
    if (prize) $(".prize-name", res).textContent = prizeName(prize);
    $(".r-review", res).hidden = firstClear;
    $(".r-first", res).hidden = !firstClear;
    // 결과 연출: 클리어 도장, 종이 조각, 새 별, 경험치 세기, 상품, 오늘 목표 달성
    const rowAt = showResult(res);
    if (firstClear) { stamp("clear"); setTimeout(() => confetti(res), 200); }
    else setTimeout(() => confetti(res, 16), 200);
    const starLis = $$(".starrow li", res);
    after.forEach((got, n) => { if (got && !before[n]) setTimeout(() => burst(starLis[n], { n: 10, colors: "coin", spread: 60 }), 380 + n * 150); });
    if (prize) setTimeout(() => burst($("dd.r-prize", res), { n: 14, colors: "party" }), rowAt($("dd.r-prize", res)));
    const goalNow = !!stop && goalLeft > 0 && leftTo(stop) === 0;
    if (goalNow) setTimeout(() => { stamp("goal"); confetti(res, 60); }, firstClear ? STAMP_MS : 300);
    mapFx = { cleared: firstClear ? id : null, opened: firstClear ? ids[ids.indexOf(id) + 1] : null, goal: goalNow };
    quizzes.forEach(q => q.classList.remove("now"));
    const i = ids.indexOf(id);
    onBtn.hidden = i === ids.length - 1;
    mapBtn.hidden = false;
    drawMap();
    checkBadges();
    drawHud();
    if (crown) say("#t-prize", prizeName("crown"));
    else if (prize) say("#t-prize", prizeName(prize));
    (onBtn.hidden ? mapBtn : onBtn).focus();
  }

  chestBtn.addEventListener("click", () => {
    const got = CHEST_MIN + Math.floor(Math.random() * (CHEST_MAX - CHEST_MIN + 1));
    run.chestGot = got;
    game.coins += got; game.chestsOpened++;
    unit.chests[stage.id] = true;
    saveAll();
    burst(chestBtn, { n: 16, colors: "coin", spread: 100 });
    floatUp(chestBtn, "+" + got);
    chestBtn.hidden = true;
    tell("#t-chest", got);
    checkBadges(); drawHud();
  });

  tiles.forEach(li => $("button", li).addEventListener("click", () => open(li)));
  $(".go", play).addEventListener("click", () => begin(false));
  $(".usepotion", play).addEventListener("click", () => begin(true));
  nextBtn.addEventListener("click", next);
  prevBtn.addEventListener("click", prev);
  // 판을 치우는 일은 닫기 이벤트를 기다리지 않고 바로 해요. 닫기 이벤트는 늦게 와서, 다음 판을 연 뒤에 그 판을 치워 버린 적이 있어요
  function leave() {
    clearInterval(clockTimer);
    if (stage) store.append(stage);
    if (stage === drillStage) drillBox.replaceChildren();
    cards.forEach(c => c.classList.remove("now"));
    quizzes.forEach(q => q.classList.remove("now"));
    $$(".leaving", play).forEach(el => { el.getAnimations().forEach(a => a.cancel()); el.classList.remove("leaving"); });
    stage = null; cards = []; quizzes = [];
    play.classList.remove("ready", "done", "quiz", "drill");
  }
  // 다음 판으로 바로 넘어가면 콤보가 이어져요. 지도로 나가면 끊겨요
  onBtn.addEventListener("click", () => { const i = ids.indexOf(stage.id), keep = run.combo; morph(() => { leave(); drawMap(); open(tiles[i + 1]); }, 1); run.combo = keep; });
  mapBtn.addEventListener("click", closePlay);
  $(".close", play).addEventListener("click", closePlay);
  play.addEventListener("cancel", e => { e.preventDefault(); closePlay(); });
  play.addEventListener("close", () => { leave(); drawMap(); showMapFx(); });
  // 지도로 돌아오면 방금 깬 칸과 새로 열린 칸이 한 번 반짝이고, 목표를 채웠으면 목표 줄도 반짝여요
  function showMapFx() {
    const fx = mapFx;
    mapFx = null;
    if (!fx || calm()) return;
    const li = tiles[ids.indexOf(fx.cleared)];
    if (li) { flash(li, "just"); burst($("button", li), { n: 14 }); }
    const next = tiles[ids.indexOf(fx.opened)];
    if (next) flash(next, "fresh");
    if (fx.goal) { flash(planBox, "got"); burst($(".p-day", planBox), { n: 20, colors: "party", spread: 120 }); }
  }
  play.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    if (mode("quiz") && /^[1-4]$/.test(e.key)) { const b = $$(".opts button", quizzes[run.qi])[Number(e.key) - 1]; if (b) answer(b); }
  });
  // 폰: 카드를 옆으로 밀어 넘겨요
  let sx = null, sy = 0;
  deck.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; });
  deck.addEventListener("pointerup", e => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) dx < 0 ? next() : prev();
    sx = null;
  });

  checkBadges();
  saveAll();
  drawMap();
  route();
})();
