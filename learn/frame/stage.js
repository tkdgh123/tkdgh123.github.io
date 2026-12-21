// 스테이지 공부 화면의 게임 규칙. 화면 글은 모두 HTML에 있고 여기서는 숫자와 상태만 바꿔요.
// 기록은 이 브라우저 localStorage에만 둬요. 어디로도 보내지 않아요.
//   stage:<data-unit>  이 단원에서 깬 판, 판마다 어디까지 읽었는지, 별, 받은 상품, 연 상자, 오늘 복습한 판, 열쇠로 연 판
//   stage:game         모든 단원을 합친 경험치, 코인, 물건, 배지, 공부한 날짜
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
  const READ_MS_PER_CHAR = 25, READ_MS_MIN = 2000, READ_MS_MAX = 7000;   // 이보다 빨리 넘기면 경험치 없음
  const SWIPE_PX = 50, KEEP_DAYS = 120, BANNER_MS = 2400, TELL_MS = 1400, CLOCK_TICK_MS = 250;

  document.documentElement.classList.add("js");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const unitKey = "stage:" + document.body.dataset.unit;
  const load = (key, empty) => { try { return { ...empty, ...JSON.parse(localStorage.getItem(key)) }; } catch { return empty; } };
  const saveAll = () => { try { localStorage.setItem(unitKey, JSON.stringify(unit)); localStorage.setItem("stage:game", JSON.stringify(game)); } catch { /* 저장이 막힌 브라우저면 이번 방문에만 기억해요 */ } };

  const unit = load(unitKey, { cleared: [], read: {}, stars: {}, prized: [], quizPaid: {}, chests: {}, reviewed: {}, keyed: [] });
  const game = load("stage:game", { xp: 0, coins: 0, potions: 0, shields: 0, keys: 0, skins: ["base"], skin: "base", badges: [], chestsOpened: 0, bestCombo: 0, potionUsed: false, reviews: 0, days: [] });
  // 1판 기록(stage:xp, stage:days)이 있으면 옮겨 와요
  if (localStorage.getItem("stage:xp") && !localStorage.getItem("stage:game")) {
    try { game.xp = JSON.parse(localStorage.getItem("stage:xp")) || 0; game.days = JSON.parse(localStorage.getItem("stage:days")) || []; } catch { /* 옛 기록이 깨졌으면 새로 시작 */ }
  }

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

  // 오늘의 판: 그날 처음 들어왔을 때 갈 수 있는 판 가운데 날짜로 하나 골라 하루 동안 그대로 둬요. 경험치 두 배예요
  const reachable = () => ids.filter((id, i) => unit.cleared.includes(id) || unit.keyed.includes(id) || i === 0 || unit.cleared.includes(ids[i - 1]));
  const todayStage = () => {
    if (unit.today?.day === today) return unit.today.id;
    const can = reachable();
    let h = 0; for (const c of today + document.body.dataset.unit) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    unit.today = { day: today, id: can[h % can.length] };
    return unit.today.id;
  };

  // 화면 글 조각은 HTML의 <template>에 있어요. 숫자만 채워서, 정해 둔 자리의 글과 잠깐 바꿔 끼워요(위에 겹쳐 띄우지 않아요)
  const fill = (tpl, nums = []) => {
    const t = $(tpl).content.cloneNode(true);
    $$("[data-n]", t).forEach((el, i) => { el.textContent = nums[i] ?? ""; });
    return t;
  };
  const prizeName = type => $(`#t-prize-${type}`).content.textContent;
  const timers = new Map();
  function swapIn(host, tpl, nums, ms) {
    host.replaceChildren(fill(tpl, nums));
    host.parentElement.classList.add("noting");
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
    for (const [id, ok] of Object.entries(BADGES)) {
      if (!game.badges.includes(id) && ok()) {
        game.badges.push(id);
        say("#t-badge", $(`#badges [data-badge="${id}"] h3`).textContent);
      }
    }
  }

  function drawHud() {
    const { lv, into, need } = levelOf(game.xp);
    $$("[data-level]").forEach(el => { el.textContent = lv; });
    const filled = Math.floor(into / need * 10);
    $$(".xp i").forEach((seg, i) => seg.classList.toggle("on", i < filled));
    $("[data-xp]").textContent = `${into}/${need}`;
    $$("[data-coins]").forEach(el => { el.textContent = game.coins; });
    const s = streak();
    $("[data-streak]").textContent = s;
    $("[data-shields]").textContent = game.shields;
    $("[data-cleared]").textContent = unit.cleared.length;
    $("[data-stars]").textContent = starCount();
    $("[data-potions]").textContent = game.potions;
    $("[data-keys]").textContent = game.keys;
    $(".hud .boost").hidden = s < STREAK_BOOST_DAYS;
    const t = todayStage();
    $("[data-today]").textContent = tiles[ids.indexOf(t)].querySelector(".num").textContent;
    drawShop();
    $$("#badges [data-badge]").forEach(li => li.classList.toggle("got", game.badges.includes(li.dataset.badge)));
  }

  function drawMap() {
    const t = todayStage();
    tiles.forEach((li, i) => {
      const id = ids[i];
      const clear = unit.cleared.includes(id);
      const open = !clear && (i === 0 || unit.keyed.includes(id) || unit.cleared.includes(ids[i - 1]));
      li.classList.toggle("clear", clear);
      li.classList.toggle("open", open);
      li.classList.toggle("keyable", !clear && !open && game.keys > 0);
      li.classList.toggle("today", id === t);
      li.querySelector("button").disabled = !clear && !open && game.keys === 0;
      const got = starsOf(id);
      $$(".stars i", li).forEach((star, n) => star.classList.toggle("on", got[n]));
      $("[data-limit]", li).textContent = clockText(limitOf(id));
    });
    $(".goal").hidden = unit.cleared.length < ids.length;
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
    saveAll(); drawMap();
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
  }
  addEventListener("hashchange", route);

  // 판 하나 돌리기: 준비 화면, 카드 읽기(시계가 가요), 퀴즈, 결과
  let stage = null, cards = [], quizzes = [], at = 0, run = null, clockTimer = 0;
  const isReview = id => unit.cleared.includes(id);
  const mode = m => play.classList.contains(m);

  function multiplier() {
    let m = 1;
    if (stage.id === todayStage()) m *= 2;
    if (run.potion) m *= 2;
    if (streak() >= STREAK_BOOST_DAYS) m *= STREAK_BOOST;
    return m;
  }
  function drawChips() {
    $$(".c-today", play).forEach(el => { el.hidden = stage.id !== todayStage(); });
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
    quizzes.forEach(q => { q.classList.remove("now", "answered"); $$(".opts li", q).forEach(o => o.classList.remove("right", "wrong", "picked")); });
    const review = isReview(id);
    const reviewDone = review && unit.reviewed[id] === today;
    run = { review, reviewDone, potion: false, combo: 0, xp: 0, bonus: 0, seen: new Set(), slowRead: new Set(), shownAt: 0,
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
    onBtn.hidden = true; mapBtn.hidden = true;
    drawChips();
    if (!play.open) play.showModal();
    $(".go", play).focus();
  }

  function tick() {
    const left = run.limit * 1000 - (performance.now() - run.startAt);
    clockBox.textContent = left >= 0 ? clockText(Math.ceil(left / 1000)) : "+" + clockText(Math.floor(-left / 1000));
    clockBox.classList.toggle("over", left < 0);
    timeFill.style.width = Math.max(0, left / (run.limit * 1000)) * 100 + "%";
  }

  function begin(usePotion) {
    if (usePotion && game.potions > 0) { game.potions--; run.potion = true; game.potionUsed = true; saveAll(); }
    play.classList.remove("ready");
    run.mult = multiplier();
    drawChips();
    run.startAt = performance.now();
    clearInterval(clockTimer);
    clockTimer = setInterval(tick, CLOCK_TICK_MS);
    show(0);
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
    }
    bumpScore();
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
    chestBtn.hidden = true;
    play.classList.add("quiz");
    makePips(quizzes.length);
    $("[data-qn]", play).textContent = quizzes.length;
    showQ(0);
  }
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
    const opts = $$(".opts li", q), pick = opts.indexOf(btn.closest("li")) + 1, key = Number(q.dataset.answer);
    q.classList.add("answered");
    opts[pick - 1].classList.add("picked");
    opts[key - 1].classList.add("right");
    const ok = pick === key;
    if (!ok) opts[pick - 1].classList.add("wrong");
    pips.children[run.qi].classList.add(ok ? "right" : "wrong");
    if (ok) {
      run.right++;
      const paid = unit.quizPaid[stage.id] ??= [];
      let base = 0;
      if (!run.review && !paid.includes(run.qi)) { base = XP_QUIZ; paid.push(run.qi); }
      else if (run.review && !run.reviewDone) base = XP_QUIZ_REVIEW;
      const got = Math.round(base * run.mult);
      if (got) { run.xp += got; gainXp(got); bumpScore(); markDay(); saveAll(); checkBadges(); drawHud(); }
      tell("#t-right", got);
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
      if (run.qi < quizzes.length - 1) showQ(run.qi + 1); else finish();
      return;
    }
    score();
    if (at < cards.length - 1) show(at + 1); else if (quizzes.length) startQuiz(); else { run.readMs = performance.now() - run.startAt; clearInterval(clockTimer); finish(); }
  }
  function prev() { if (!mode("done") && !mode("ready") && !mode("quiz") && at > 0) show(at - 1); }

  function givePrize(type) {
    if (type === "potion") game.potions++;
    if (type === "shield") game.shields++;
    if (type === "key") game.keys++;
    if (type === "coins") game.coins += PRIZE_COINS;
    if ((type === "gold" || type === "crown") && !game.skins.includes(type)) game.skins.push(type);
  }

  function finish() {
    const id = stage.id;
    let coins = 0;
    const firstClear = !unit.cleared.includes(id);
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
    const crown = ids.every(x => unit.stars[x]?.quiz) && !game.skins.includes("crown");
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
    const rows = $$("dt:not([hidden]), dd:not([hidden])", res);
    rows.forEach(el => el.classList.remove("shown"));
    play.classList.remove("quiz");
    play.classList.add("done");
    rows.forEach((el, n) => setTimeout(() => el.classList.add("shown"), 120 + Math.floor(n / 2) * 180));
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
    cards.forEach(c => c.classList.remove("now"));
    quizzes.forEach(q => q.classList.remove("now"));
    stage = null; cards = []; quizzes = [];
    play.classList.remove("ready", "done", "quiz");
  }
  // 다음 판으로 바로 넘어가면 콤보가 이어져요. 지도로 나가면 끊겨요
  onBtn.addEventListener("click", () => { const i = ids.indexOf(stage.id), keep = run.combo; leave(); drawMap(); open(tiles[i + 1]); run.combo = keep; });
  mapBtn.addEventListener("click", () => play.close());
  $(".close", play).addEventListener("click", () => play.close());
  play.addEventListener("close", () => { leave(); drawMap(); });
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
