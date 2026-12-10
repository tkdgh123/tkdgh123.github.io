// 공부 칸 첫 화면의 판.
// 끌어서 옮기기와 놓았을 때 미끄러지기는 GSAP의 Draggable, InertiaPlugin이 하고, 여기서는
// 확대(Ctrl+휠, 두 손가락, 단추), 섬으로 날아가기, 작은 지도, 마지막으로 연 곳 표시를 해요.
// 이 기기에 남은 기록(마지막으로 연 화면, 모의시험 점수)과 시험 접수까지 남은 날도 여기서 채워요.
// 판의 글과 링크는 모두 index.html에 있고 이 파일은 자리와 숫자만 바꿔요.
(() => {
  const root = document.documentElement;
  const stage = document.getElementById("stage");
  const board = document.getElementById("board");
  const sel = document.getElementById("sel");
  const mini = document.getElementById("mini");
  const pct = document.querySelector(".zoom .pct");
  const isles = [...board.querySelectorAll(".isle")];

  const MIN_SCALE = 0.2;
  const MAX_SCALE = 1.5;
  const START_SCALE = 0.5;      // 처음 열었을 때 배율
  const PHONE_SCALE = 0.85;     // 휴대폰에서 처음 배율과 섬으로 날아갈 때 배율. 글이 읽히는 크기예요
  const ZOOM_STEP = 1.25;       // + 단추 한 번에 커지는 비율
  const EDGE = 32;              // 판 가장자리에 남길 여백(화면 px)
  const LABEL_ROOM = 44;        // 섬 이름이 섬 위에 붙어서 위쪽에 더 남길 자리
  const FLY = 0.7;              // 섬으로 날아가는 시간(초)
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = () => innerWidth <= 640;

  /* ───── 이 기기의 기록 ───── */

  // 마지막으로 연 화면 (frame/last.js가 적어 둔 "learn:recent")
  let recent = [];
  try { recent = JSON.parse(localStorage.getItem("learn:recent")) || []; } catch { recent = []; }
  recent = recent.filter(item => item && typeof item.path === "string" && /^[\w-]+(\/[\w-]+)*\.html$/.test(item.path) && typeof item.title === "string");
  const last = recent[0];
  if (last) {
    const resume = document.querySelector(".resume");
    resume.href = last.path;
    resume.querySelector(".go").textContent = "이어 하기";
    resume.querySelector(".what").textContent = last.title;
  }

  // 마지막으로 연 화면이 판의 어느 칸인지: 주소 첫 마디로 찾아요
  function lastSpot() {
    if (!last) return { el: document.getElementById("p-f1"), text: "여기서 시작" };
    const p = last.path;
    let m, el = null;
    if ((m = p.match(/^f(\d+)\//))) el = document.getElementById("p-f" + m[1]);
    else if ((m = p.match(/^cert\/([\w-]+)\//))) el = document.getElementById("c-" + m[1]);
    else if ((m = p.match(/^game\/(\w+)\.html$/))) el = document.getElementById("g-" + m[1]);
    else if (/^a1\//.test(p)) el = board.querySelector(".basics pre");
    else if (/^play\//.test(p)) el = document.getElementById("games");
    return el ? { el, text: "이어서 " + last.title } : null;
  }

  // 모의시험 점수: exam.js가 적어 둔 "cert-exam:<이름>"의 마지막 기록
  for (const sheet of board.querySelectorAll(".sheets > li[data-exam]")) {
    let state = null;
    try { state = JSON.parse(localStorage.getItem("cert-exam:" + sheet.dataset.exam)); } catch { state = null; }
    const h = state && Array.isArray(state.history) ? state.history : [];
    const rec = h[h.length - 1];
    if (!rec || typeof rec.score !== "number") continue;
    const out = sheet.querySelector(".score");
    const [, mo, d] = String(rec.when || "").split("-").map(Number);
    const big = document.createElement("b");
    big.textContent = rec.score + "점";
    out.replaceChildren(big, (mo ? `${mo}월 ${d}일 모의시험, ` : "모의시험, ") + (rec.passed ? "합격선을 넘었어요" : "합격선 아래예요"));
    out.classList.toggle("fail", !rec.passed);
  }

  // 시험 접수까지 남은 날 (한국 시간 자정 기준)
  const day = s => new Date(`${s}T00:00:00+09:00`);
  const today = day(new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10));
  for (const li of board.querySelectorAll(".soonest li[data-from]")) {
    const from = day(li.dataset.from), to = day(li.dataset.to);
    const left = li.querySelector(".left");
    const days = Math.round((from - today) / 86400000);
    if (days > 0) left.textContent = `접수까지 ${days}일`;
    else if (today <= to) { left.textContent = "지금 접수 중"; left.classList.add("open"); }
    else left.textContent = "이번 회 접수는 끝났어요";
  }

  /* ───── 판과 목록 스위치 ───── */

  const gsapReady = () => window.gsap && window.Draggable && window.InertiaPlugin;
  const viewButtons = [...document.querySelectorAll(".view button")];
  let built = false;

  function setView(v) {
    if (v === "board" && !gsapReady()) v = "list";   // GSAP을 못 받으면 목록으로
    root.classList.toggle("board-view", v === "board");
    root.classList.toggle("list-view", v === "list");
    viewButtons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
    try { localStorage.setItem("learn:view", v); } catch { /* 저장이 막혀도 이번에는 그대로 보여요 */ }
    if (v === "board") {
      if (!built) return build();
      drag.enable();
      remeasure();
      fit();
    } else {
      if (built) {   // 판에서 쓰던 자리와 크기를 지워야 목록이 제자리에 쌓여요
        gsap.killTweensOf(cam);
        drag.disable();
        gsap.set(board, { clearProps: "transform,width,height" });
      }
      scrollTo(0, 0);
    }
  }
  viewButtons.forEach(b => b.addEventListener("click", () => setView(b.dataset.view)));
  if (!gsapReady()) viewButtons.find(b => b.dataset.view === "board").disabled = true;

  /* ───── 판 ───── */

  const cam = { x: 0, y: 0, s: START_SCALE };
  const tools = document.querySelector(".tools");
  let drag, W = 0, H = 0, spot = null;

  // 판 전체 크기: 섬들의 끝
  function measure() {
    W = Math.max(...isles.map(el => el.offsetLeft + el.offsetWidth));
    H = Math.max(...isles.map(el => el.offsetTop + el.offsetHeight));
  }
  const view = () => ({ w: stage.clientWidth, h: stage.clientHeight });
  // 판 끝을 붙일 때 비워 둘 자리: 넓은 화면은 오른쪽 작은 지도 줄, 휴대폰은 아래 단추 줄
  const reserve = () => phone() ? { r: 0, b: 120 } : { r: tools.offsetWidth + 16, b: 0 };

  // 판이 화면 밖으로 다 사라지지 않게 x, y의 범위를 정해요
  function bounds(s = cam.s) {
    const { w, h } = view(), keep = reserve();
    const a = w - W * s - EDGE - keep.r, b = h - H * s - EDGE - keep.b;
    return { minX: Math.min(EDGE, a), maxX: Math.max(EDGE, a), minY: Math.min(EDGE + LABEL_ROOM, b), maxY: Math.max(EDGE + LABEL_ROOM, b) };
  }
  const clampCam = () => {
    cam.s = gsap.utils.clamp(MIN_SCALE, MAX_SCALE, cam.s);
    const r = bounds();
    cam.x = gsap.utils.clamp(r.minX, r.maxX, cam.x);
    cam.y = gsap.utils.clamp(r.minY, r.maxY, cam.y);
  };

  // 카메라 값을 판에 입히고 배율, 작은 지도, 지금 보는 섬 표시를 맞춰요
  function apply() {
    gsap.set(board, { x: cam.x, y: cam.y, scale: cam.s });
    if (drag) { drag.applyBounds(bounds()); drag.update(); }
    chrome();
  }
  function chrome() {
    board.style.setProperty("--s", cam.s);
    board.style.setProperty("--inv", 1 / cam.s);
    pct.textContent = Math.round(cam.s * 100) + "%";
    paintMini();
    markHere();
    // cam에는 GSAP이 붙여 둔 _gsap도 있어서 세 값만 골라 적어요
    try { sessionStorage.setItem("learn:cam", JSON.stringify({ x: cam.x, y: cam.y, s: cam.s })); } catch { /* 넘어가요 */ }
  }

  // 화면의 한 점(px, py)을 그대로 둔 채 배율만 바꿔요
  function zoomAt(px, py, s) {
    s = gsap.utils.clamp(MIN_SCALE, MAX_SCALE, s);
    const bx = (px - cam.x) / cam.s, by = (py - cam.y) / cam.s;
    cam.s = s; cam.x = px - bx * s; cam.y = py - by * s;
    clampCam(); apply();
  }

  // 판의 네모(판 좌표)가 화면에 들어오게 날아가요. 넓은 화면에서는 오른쪽 작은 지도 자리를 비워 둬요
  function flyToRect(r, { maxScale = 1, minScale = 0, align = "center", dur = FLY } = {}) {
    const { h } = view();
    const w = view().w - reserve().r;
    let s = Math.min((w - EDGE * 2) / r.w, (h - EDGE * 2 - LABEL_ROOM) / r.h, maxScale);
    s = gsap.utils.clamp(MIN_SCALE, MAX_SCALE, Math.max(s, minScale));
    const x = align === "start" ? EDGE - r.x * s : (w - r.w * s) / 2 - r.x * s;
    const y = align === "start" ? EDGE + LABEL_ROOM - r.y * s : Math.max(EDGE + LABEL_ROOM, (h - r.h * s) / 2) - r.y * s;
    const goal = { x, y, s };
    gsap.killTweensOf(cam);
    stage.classList.add("moving");
    gsap.to(cam, { ...goal, duration: calm ? 0 : dur, ease: "power3.inOut", onUpdate: apply, onComplete: () => { clampCam(); apply(); stage.classList.remove("moving"); } });
  }
  const rectOf = el => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
  function fit() { flyToRect({ x: 0, y: 0, w: W, h: H }, { maxScale: START_SCALE }); }
  function flyToIsle(el) {
    const r = rectOf(el);
    if (phone()) flyToRect(r, { minScale: PHONE_SCALE, maxScale: PHONE_SCALE, align: "start" });
    else flyToRect(r, { maxScale: 0.9 });
  }

  // 판 좌표로 잰 요소의 자리 (섬 안쪽 요소도)
  function boardRect(el) {
    const a = el.getBoundingClientRect(), b = board.getBoundingClientRect();
    return { x: (a.left - b.left) / cam.s, y: (a.top - b.top) / cam.s, w: a.width / cam.s, h: a.height / cam.s };
  }

  // 마지막으로 연 곳을 파란 상자로 둘러요
  function placeSel() {
    spot = lastSpot();
    if (!spot) { sel.hidden = true; return; }
    const r = boardRect(spot.el), gap = 10;
    Object.assign(sel.style, { left: r.x - gap + "px", top: r.y - gap + "px", width: r.w + gap * 2 + "px", height: r.h + gap * 2 + "px" });
    sel.querySelector("b").textContent = spot.text;
    sel.hidden = false;
  }

  // 위 띠에서 화면 가운데에 있는 섬의 이름을 굵게
  const isleLinks = [...document.querySelectorAll(".isles a")];
  function markHere() {
    const { w, h } = view();
    const cx = (w / 2 - cam.x) / cam.s, cy = (h / 2 - cam.y) / cam.s;
    let best = null, bestD = Infinity;
    for (const el of isles) {
      const r = rectOf(el);
      const dx = Math.max(r.x - cx, 0, cx - r.x - r.w), dy = Math.max(r.y - cy, 0, cy - r.y - r.h);
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = el; }
    }
    isleLinks.forEach(a => a.classList.toggle("here", a.hash === "#" + best.id));
  }

  // 작은 지도: 섬 네모와 지금 보이는 곳
  let miniScale = 1, miniOff = { x: 0, y: 0 };
  const miniView = mini.querySelector(".view");
  function buildMini() {
    mini.querySelectorAll("i").forEach(i => i.remove());
    const pad = 10;
    miniScale = Math.min((mini.clientWidth - pad * 2) / W, (mini.clientHeight - pad * 2) / H);
    miniOff = { x: (mini.clientWidth - W * miniScale) / 2, y: (mini.clientHeight - H * miniScale) / 2 };
    for (const el of isles) {
      const r = rectOf(el), i = document.createElement("i");
      Object.assign(i.style, { left: miniOff.x + r.x * miniScale + "px", top: miniOff.y + r.y * miniScale + "px", width: r.w * miniScale + "px", height: r.h * miniScale + "px" });
      mini.prepend(i);
    }
  }
  function paintMini() {
    const { w, h } = view();
    const x = -cam.x / cam.s, y = -cam.y / cam.s;
    const L = Math.max(0, miniOff.x + x * miniScale), T = Math.max(0, miniOff.y + y * miniScale);
    const R = Math.min(mini.clientWidth, miniOff.x + (x + w / cam.s) * miniScale), B = Math.min(mini.clientHeight, miniOff.y + (y + h / cam.s) * miniScale);
    Object.assign(miniView.style, { left: L + "px", top: T + "px", width: Math.max(0, R - L) + "px", height: Math.max(0, B - T) + "px" });
  }
  function miniJump(e, dur) {
    const box = mini.getBoundingClientRect(), { w, h } = view();
    const bx = (e.clientX - box.left - miniOff.x) / miniScale, by = (e.clientY - box.top - miniOff.y) / miniScale;
    gsap.killTweensOf(cam);
    gsap.to(cam, { x: w / 2 - bx * cam.s, y: h / 2 - by * cam.s, duration: calm ? 0 : dur, ease: "power2.out", onUpdate: () => { clampCam(); apply(); } });
  }

  function build() {
    built = true;
    gsap.registerPlugin(Draggable, InertiaPlugin);
    measure();
    gsap.set(board, { transformOrigin: "0 0", width: W, height: H });

    // 처음 자리: 이번 창에서 보던 자리가 있으면 거기, 없으면 왼쪽 위에서 시작해 마지막으로 연 곳이 보이게
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem("learn:cam")); } catch { saved = null; }
    gsap.set(board, { x: 0, y: 0, scale: 1 }); cam.s = 1; cam.x = 0; cam.y = 0;
    placeSel();
    const r = spot && boardRect(spot.el);   // 배율이 1일 때 재야 판 좌표가 맞아요
    if (saved && [saved.x, saved.y, saved.s].every(Number.isFinite)) Object.assign(cam, { x: saved.x, y: saved.y, s: saved.s });
    else {
      const { w, h } = view();
      cam.s = phone() ? PHONE_SCALE : START_SCALE;
      cam.x = Math.max(EDGE, (w - W * cam.s) / 2);
      cam.y = EDGE + LABEL_ROOM;
      if (r) {   // 마지막으로 연 곳이 첫 화면 밖이면 그곳이 가운데 오게
        const sx = cam.x + r.x * cam.s, sy = cam.y + r.y * cam.s;
        if (sx + r.w * cam.s > w - EDGE || sy + r.h * cam.s > h - EDGE) { cam.x = w / 2 - (r.x + r.w / 2) * cam.s; cam.y = h / 2 - (r.y + r.h / 2) * cam.s; }
      }
    }
    clampCam();

    drag = Draggable.create(board, {
      type: "x,y",
      trigger: stage,
      inertia: !calm,
      dragClickables: true,      // 링크 위에서 눌러도 끌 수 있어요. 끈 뒤에는 그 링크가 안 눌려요
      allowContextMenu: true,
      minimumMovement: 4,
      bounds: bounds(),
      cursor: "grab",
      activeCursor: "grabbing",
      onPress() { gsap.killTweensOf(cam); stage.classList.add("moving"); },
      onDrag() { cam.x = this.x; cam.y = this.y; chrome(); },
      onThrowUpdate() { cam.x = this.x; cam.y = this.y; chrome(); },
      onRelease() { if (!this.tween) stage.classList.remove("moving"); },
      onThrowComplete() { stage.classList.remove("moving"); }
    })[0];

    buildMini();
    apply();

    // 휠: 그냥 돌리면 옮기고, Ctrl(맥은 Cmd)이나 노트북 터치패드를 두 손가락으로 벌리면 확대해요
    let wheelIdle = 0;
    stage.addEventListener("wheel", e => {
      e.preventDefault();
      gsap.killTweensOf(cam);
      stage.classList.add("moving");
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view().h : 1;
      const box = stage.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoomAt(e.clientX - box.left, e.clientY - box.top, cam.s * Math.exp(-e.deltaY * unit * 0.0022));
      else {
        const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX, dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY;
        cam.x -= dx * unit; cam.y -= dy * unit;
        clampCam(); apply();
      }
      clearTimeout(wheelIdle);
      wheelIdle = setTimeout(() => stage.classList.remove("moving"), 160);
    }, { passive: false });

    // 두 손가락으로 벌리고 오므리기 (휴대폰, 태블릿)
    let pinch = null;
    const mid = t => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    stage.addEventListener("touchstart", e => {
      if (e.touches.length !== 2) return;
      drag.endDrag(e); drag.disable();
      const box = stage.getBoundingClientRect(), m = mid(e.touches);
      pinch = { d: dist(e.touches), s: cam.s, bx: (m.x - box.left - cam.x) / cam.s, by: (m.y - box.top - cam.y) / cam.s };
    }, { passive: true });
    stage.addEventListener("touchmove", e => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const box = stage.getBoundingClientRect(), m = mid(e.touches);
      cam.s = gsap.utils.clamp(MIN_SCALE, MAX_SCALE, pinch.s * dist(e.touches) / pinch.d);
      cam.x = m.x - box.left - pinch.bx * cam.s;
      cam.y = m.y - box.top - pinch.by * cam.s;
      clampCam(); apply();
    }, { passive: false });
    stage.addEventListener("touchend", e => {
      if (!pinch || e.touches.length >= 2) return;
      pinch = null; drag.enable(); drag.update();
    });

    // 확대 단추
    const center = () => { const { w, h } = view(); return [w / 2, h / 2]; };
    document.querySelector(".zoom").addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      const [cx, cy] = center();
      const goal = { in: cam.s * ZOOM_STEP, out: cam.s / ZOOM_STEP, one: 1 }[b.dataset.zoom];
      if (b.dataset.zoom === "fit") return fit();
      const from = cam.s, to = gsap.utils.clamp(MIN_SCALE, MAX_SCALE, goal), t = { s: from };
      gsap.to(t, { s: to, duration: calm ? 0 : 0.3, ease: "power2.out", onUpdate: () => zoomAt(cx, cy, t.s) });
    });

    // 위 띠의 섬 이름: 그 섬으로 날아가요
    isleLinks.forEach(a => a.addEventListener("click", e => {
      if (!root.classList.contains("board-view")) return;
      e.preventDefault();
      flyToIsle(document.querySelector(a.hash));
    }));

    // 작은 지도를 누르거나 끌면 그곳으로
    let miniDown = false;
    mini.addEventListener("pointerdown", e => { miniDown = true; mini.setPointerCapture(e.pointerId); miniJump(e, 0.35); });
    mini.addEventListener("pointermove", e => { if (miniDown) miniJump(e, 0); });
    mini.addEventListener("pointerup", () => { miniDown = false; });

    // 키보드: Tab으로 옮겨 간 링크가 화면 밖이면 그곳으로, + - 0과 화살표
    board.addEventListener("focusin", e => {
      if (!root.classList.contains("board-view")) return;
      const r = boardRect(e.target), { w, h } = view();
      const sx = cam.x + r.x * cam.s, sy = cam.y + r.y * cam.s;
      if (sx < EDGE || sy < EDGE || sx + r.w * cam.s > w - EDGE || sy + r.h * cam.s > h - EDGE) {
        gsap.killTweensOf(cam);
        gsap.to(cam, { x: w / 2 - (r.x + r.w / 2) * cam.s, y: h / 2 - (r.y + r.h / 2) * cam.s, duration: calm ? 0 : 0.35, ease: "power2.out", onUpdate: () => { clampCam(); apply(); } });
      }
    });
    addEventListener("keydown", e => {
      if (!root.classList.contains("board-view") || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest("input, textarea, select")) return;
      const [cx, cy] = center(), PAN = 120;
      const keys = {
        "+": () => zoomAt(cx, cy, cam.s * ZOOM_STEP), "=": () => zoomAt(cx, cy, cam.s * ZOOM_STEP),
        "-": () => zoomAt(cx, cy, cam.s / ZOOM_STEP), "0": fit,
        ArrowLeft: () => { cam.x += PAN; clampCam(); apply(); }, ArrowRight: () => { cam.x -= PAN; clampCam(); apply(); },
        ArrowUp: () => { cam.y += PAN; clampCam(); apply(); }, ArrowDown: () => { cam.y -= PAN; clampCam(); apply(); }
      };
      if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
    });

    addEventListener("resize", () => { if (root.classList.contains("board-view")) { buildMini(); clampCam(); apply(); } });
    // 글꼴이 늦게 와서 칸 크기가 바뀌면 판 크기와 파란 상자를 다시 재요
    document.fonts && document.fonts.ready.then(() => { if (root.classList.contains("board-view")) remeasure(); });
  }

  // 배율 1로 놓고 판 크기와 파란 상자를 다시 잰 뒤 보던 자리로 돌아가요
  function remeasure() {
    const keep = { x: cam.x, y: cam.y, s: cam.s };
    gsap.set(board, { x: 0, y: 0, scale: 1 }); cam.s = 1;
    measure(); gsap.set(board, { width: W, height: H }); placeSel();
    Object.assign(cam, keep); buildMini(); clampCam(); apply();
  }

  setView(root.classList.contains("list-view") ? "list" : "board");
})();
