// 스테이지 공부 화면의 게임 규칙. 화면 글은 모두 HTML에 있고 여기서는 숫자와 상태만 바꿔요.
// 기록은 이 브라우저 localStorage에만 둬요. 어디로도 보내지 않아요.
//   stage:<data-unit>  이 단원에서 깬 판, 판마다 어디까지 읽었는지, 연 상자, 오늘 복습한 판, 열쇠로 연 판
//   stage:game         모든 단원을 합친 경험치, 코인, 물건, 배지, 공부한 날짜
(() => {
  // 바꿀 만한 숫자
  const XP_CARD = 10;           // 처음 읽는 카드 한 장
  const XP_REVIEW = 5;          // 깬 판을 다시 읽을 때 카드 한 장(판마다 하루 한 번)
  const LEVEL_BASE = 100, LEVEL_STEP = 20;   // 레벨 n에서 n+1까지 필요한 경험치 = BASE + STEP * (n - 1)
  const COIN_LEVEL = 3, COIN_CLEAR = 2, COIN_REVIEW = 1;
  const CHEST_MIN = 1, CHEST_MAX = 5;
  const COMBO_EVERY = 5;        // 콤보 5, 10, 15...마다 그 수만큼 보너스 경험치
  const STREAK_BOOST_DAYS = 3, STREAK_BOOST = 1.5;
  const READ_MS_PER_CHAR = 25, READ_MS_MIN = 2000, READ_MS_MAX = 7000;   // 이보다 빨리 넘기면 경험치 없음
  const SWIPE_PX = 50, KEEP_DAYS = 120, BANNER_MS = 2400, TELL_MS = 1400;

  document.documentElement.classList.add("js");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const unitKey = "stage:" + document.body.dataset.unit;
  const load = (key, empty) => { try { return { ...empty, ...JSON.parse(localStorage.getItem(key)) }; } catch { return empty; } };
  const saveAll = () => { try { localStorage.setItem(unitKey, JSON.stringify(unit)); localStorage.setItem("stage:game", JSON.stringify(game)); } catch { /* 저장이 막힌 브라우저면 이번 방문에만 기억해요 */ } };

  const unit = load(unitKey, { cleared: [], read: {}, chests: {}, reviewed: {}, keyed: [] });
  const game = load("stage:game", { xp: 0, coins: 0, potions: 0, shields: 0, keys: 0, skins: ["base"], skin: "base", badges: [], chestsOpened: 0, bestCombo: 0, potionUsed: false, reviews: 0, days: [] });
  // 1판 기록(stage:xp, stage:days)이 있으면 옮겨 와요
  if (localStorage.getItem("stage:xp") && !localStorage.getItem("stage:game")) {
    try { game.xp = JSON.parse(localStorage.getItem("stage:xp")) || 0; game.days = JSON.parse(localStorage.getItem("stage:days")) || []; } catch { /* 옛 기록이 깨졌으면 새로 시작 */ }
  }

  const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = dayKey(new Date());
  const shiftDay = (key, n) => { const [y, m, d] = key.split("-").map(Number); return dayKey(new Date(y, m - 1, d + n)); };

  const tiles = $$(".map li");
  const ids = tiles.map(li => li.dataset.stage);
  const play = $(".play"), deck = $(".deck", play), pips = $(".pips", play), store = $(".store");
  const prevBtn = $(".prev", play), nextBtn = $(".next", play), onBtn = $(".onward", play), mapBtn = $(".tomap", play);
  const chestBtn = $(".chest", play), comboBox = $(".combo", play);
  const playNote = $(".play > header .note"), barNote = $(".gamebar .note"), midNote = $(".play .mid .note");
  const scoreBox = $(".play .score");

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

  // 오늘의 판: 날짜로 고른, 지금 들어갈 수 있는 판 하나. 경험치 두 배예요
  const reachable = () => ids.filter((id, i) => unit.cleared.includes(id) || unit.keyed.includes(id) || i === 0 || unit.cleared.includes(ids[i - 1]));
  const todayStage = () => {
    const can = reachable();
    let h = 0; for (const c of today + document.body.dataset.unit) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return can[h % can.length];
  };

  // 화면 글 조각은 HTML의 <template>에 있어요. 숫자만 채워서, 정해 둔 자리의 글과 잠깐 바꿔 끼워요(위에 겹쳐 띄우지 않아요)
  const fill = (tpl, nums) => {
    const t = $(tpl).content.cloneNode(true);
    $$("[data-n]", t).forEach((el, i) => { el.textContent = nums[i] ?? ""; });
    return t;
  };
  const timers = new Map();
  function swapIn(host, tpl, nums, ms) {
    host.replaceChildren(fill(tpl, nums));
    host.parentElement.classList.add("noting");
    clearTimeout(timers.get(host));
    timers.set(host, setTimeout(() => host.parentElement.classList.remove("noting"), ms));
  }
  // 큰 알림(레벨 업, 배지, 열쇠, 방패): 판 화면이면 제목 줄, 지도면 게임 막대의 레벨 자리
  const say = (tpl, ...nums) => swapIn(play.open ? playNote : barNote, tpl, nums, BANNER_MS);
  // 작은 알림(빨라요, 콤보, 상자): 판 화면 아래 가운데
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
        say("#t-badge", $(`.badges [data-badge="${id}"] h3`).textContent);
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
    $("[data-potions]").textContent = game.potions;
    $("[data-keys]").textContent = game.keys;
    $(".hud .boost").hidden = s < STREAK_BOOST_DAYS;
    const t = todayStage();
    $("[data-today]").textContent = tiles[ids.indexOf(t)].querySelector(".num").textContent;
    drawShop();
    $$(".badges [data-badge]").forEach(li => li.classList.toggle("got", game.badges.includes(li.dataset.badge)));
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
    });
    $(".goal").hidden = unit.cleared.length < ids.length;
    placeToken();
    drawHud();
  }

  // 말은 처음 열린(아직 안 깬) 판에 서요. 다 깼으면 마지막 판에
  const token = $(".token");
  function placeToken() {
    const li = tiles.find(li => li.classList.contains("open")) || tiles[tiles.length - 1];
    const map = $(".map").getBoundingClientRect(), b = li.querySelector("button").getBoundingClientRect();
    const narrow = matchMedia("(max-width: 720px)").matches;
    token.style.left = (narrow ? b.left - map.left + 11 : b.left - map.left + 14) + "px";
    token.style.top = (narrow ? b.top - map.top + b.height / 2 - 16 : b.top - map.top - 36) + "px";
    token.className = "token skin-" + game.skin;
    token.hidden = false;
  }
  addEventListener("resize", () => requestAnimationFrame(placeToken));

  // 상점
  const shop = $(".shop");
  function drawShop() {
    $$("li[data-item]", shop).forEach(li => {
      const item = li.dataset.item, price = Number(li.dataset.price);
      const skin = li.dataset.skin;
      const owned = skin && game.skins.includes(skin);
      li.classList.toggle("owned", !!owned && game.skin !== skin);
      li.classList.toggle("using", !!owned && game.skin === skin);
      $(".buy", li).disabled = skin ? (game.skin === skin || (!owned && game.coins < price)) : game.coins < price;
      const have = $("[data-have]", li);
      if (have) have.textContent = { potion: game.potions, shield: game.shields, key: game.keys }[item] ?? "";
    });
  }
  shop.addEventListener("click", e => {
    const btn = e.target.closest(".buy");
    if (!btn) return;
    const li = btn.closest("li"), item = li.dataset.item, price = Number(li.dataset.price), skin = li.dataset.skin;
    if (skin && game.skins.includes(skin)) { game.skin = skin; }
    else {
      if (game.coins < price) return;
      game.coins -= price;
      if (item === "potion") game.potions++;
      if (item === "shield") game.shields++;
      if (item === "key") game.keys++;
      if (skin) { game.skins.push(skin); game.skin = skin; }
    }
    saveAll(); drawMap();
  });

  // 판 하나 돌리기
  let stage = null, cards = [], at = 0, run = null;
  const isReview = id => unit.cleared.includes(id);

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

  function open(li) {
    const id = li.dataset.stage;
    if (!li.classList.contains("open") && !li.classList.contains("clear")) {
      if (game.keys < 1) return;
      game.keys--; unit.keyed.push(id); saveAll(); drawMap();
      say("#t-key", li.querySelector(".num").textContent);
    }
    stage = document.getElementById(id);
    cards = $$(".card", stage);
    const review = isReview(id);
    const reviewDone = review && unit.reviewed[id] === today;
    run = { review, reviewDone, potion: false, combo: 0, xp: 0, bonus: 0, seen: new Set(), shownAt: 0,
      chestAt: !review && !unit.chests[id] ? 1 + Math.floor(Math.random() * Math.max(1, cards.length - 2)) : -1, chestGot: 0 };
    deck.append(stage);
    $("header h2", play).textContent = li.querySelector(".num").textContent + " " + stage.dataset.name;
    $(".s-name", play).textContent = stage.dataset.name;
    pips.replaceChildren(...cards.map(() => document.createElement("i")));
    // 시작 화면
    $("[data-cards]", play).textContent = cards.length;
    $(".s-new", play).hidden = review;
    $(".s-review", play).hidden = !review || reviewDone;
    $(".s-done", play).hidden = !reviewDone;
    $(".usepotion", play).hidden = game.potions < 1 || reviewDone;
    $("[data-potions-left]", play).textContent = game.potions;
    play.classList.remove("done");
    play.classList.add("ready");
    $("[data-run-xp]", play).textContent = 0;
    onBtn.hidden = true; mapBtn.hidden = true;
    drawChips();
    if (!play.open) play.showModal();
    $(".go", play).focus();
  }

  function begin(usePotion) {
    if (usePotion && game.potions > 0) { game.potions--; run.potion = true; game.potionUsed = true; saveAll(); }
    play.classList.remove("ready");
    drawChips();
    const read = unit.read[stage.id] ?? -1;
    show(run.review ? 0 : Math.max(0, Math.min(read, cards.length - 1)));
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
    chestBtn.hidden = !(i === run.chestAt && !run.chestGot);
    comboBox.hidden = run.combo < 2;
    $(".mult", play).textContent = "x" + multiplier();
    $("[data-combo]", play).textContent = run.combo;
    run.shownAt = performance.now();
  }

  // 다음으로 넘길 때 지금 카드의 경험치를 정해요
  function score() {
    const i = at;
    const card = cards[i];
    if (run.seen.has(i) || run.reviewDone) return;
    if (!run.review && i <= (unit.read[stage.id] ?? -1)) { run.seen.add(i); return; }
    const needMs = Math.max(READ_MS_MIN, Math.min(READ_MS_MAX, card.textContent.trim().length * READ_MS_PER_CHAR));
    if (performance.now() - run.shownAt < needMs) {
      run.combo = 0;
      tell("#t-fast");
      return;
    }
    run.seen.add(i);
    const base = run.review ? XP_REVIEW : XP_CARD;
    const got = Math.round(base * multiplier());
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

  function next() {
    if (play.classList.contains("done") || play.classList.contains("ready")) return;
    score();
    if (at < cards.length - 1) show(at + 1); else finish();
  }
  function prev() { if (!play.classList.contains("done") && !play.classList.contains("ready") && at > 0) show(at - 1); }

  function finish() {
    const id = stage.id;
    let coins = 0;
    const firstClear = !unit.cleared.includes(id);
    if (firstClear) { unit.cleared.push(id); coins += COIN_CLEAR; }
    else if (!run.reviewDone) { unit.reviewed[id] = today; game.reviews++; coins += COIN_REVIEW; }
    game.coins += coins;
    markDay();
    saveAll();
    // 결과 줄을 차례로 보여요
    const res = $(".result", play);
    $("[data-r-cards]", res).textContent = run.seen.size;
    $("[data-r-mult]", res).textContent = (run.potion || id === todayStage() || streak() >= STREAK_BOOST_DAYS) ? "x" + multiplier() : "x1";
    $("[data-r-combo]", res).textContent = "+" + run.bonus;
    $("[data-r-chest]", res).textContent = "+" + run.chestGot;
    $("[data-r-xp]", res).textContent = "+" + (run.xp + run.bonus);
    $("[data-r-coins]", res).textContent = "+" + coins;
    $$(".r-chest", res).forEach(el => { el.hidden = !run.chestGot; });
    $(".r-review", res).hidden = firstClear;
    $(".r-first", res).hidden = !firstClear;
    const rows = $$("dt:not([hidden]), dd:not([hidden])", res);
    rows.forEach(el => el.classList.remove("shown"));
    play.classList.add("done");
    rows.forEach((el, n) => setTimeout(() => el.classList.add("shown"), 120 + Math.floor(n / 2) * 180));
    const i = ids.indexOf(id);
    onBtn.hidden = i === ids.length - 1;
    mapBtn.hidden = false;
    drawMap();
    checkBadges();
    drawHud();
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
    if (stage) store.append(stage);
    cards.forEach(c => c.classList.remove("now"));
    stage = null; cards = [];
    play.classList.remove("ready", "done");
  }
  // 다음 판으로 바로 넘어가면 콤보가 이어져요. 지도로 나가면 끊겨요
  onBtn.addEventListener("click", () => { const i = ids.indexOf(stage.id), keep = run.combo; leave(); drawMap(); open(tiles[i + 1]); run.combo = keep; });
  mapBtn.addEventListener("click", () => play.close());
  $(".close", play).addEventListener("click", () => play.close());
  play.addEventListener("close", () => { leave(); drawMap(); });
  play.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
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

  // 상점과 배지 창
  $$("[data-open]").forEach(b => b.addEventListener("click", () => $(b.dataset.open).showModal()));
  $$(".sheet .x").forEach(b => b.addEventListener("click", () => b.closest("dialog").close()));

  checkBadges();
  saveAll();
  drawMap();
})();
