/* 원정 2차 러프: 세상(땅, 시차 겹), 카메라, 주인공 관절 인형, 입력.
   땅 모양은 장마다 자료 파일의 LAND에서 받아요. 조절할 숫자는 이 맨 위에 모아 뒀어요. */
const WALK_MAX = 250;         // 최고 걸음 속도(px/s)
const WALK_ACCEL = 900;       // 누를 때 붙는 가속
const WALK_DECEL = 1300;      // 놓을 때 멎는 감속
const STRIDE = 44;            // 한 걸음 길이(px). 발이 미끄러지지 않게 걸음 박자를 거리에 묶어요
const CAM_FOLLOW = 3.2;       // 카메라가 따라오는 빠르기(클수록 바짝)
const CAM_ZOOM_FOLLOW = 2.2;
const CAM_LOOKAHEAD = 110;    // 가는 쪽을 미리 보는 거리
const PARALLAX = { far: 0.05, mid: 0.28, near: 0.55, front: 1.35 };
const PHONE_ZOOM = 0.72;      // 좁은 화면에서는 조금 멀리서 봐요

const $ = s => document.querySelector(s);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 땅 ---------- */
// 점들 사이를 Catmull-Rom 곡선으로 이어서 점 위치에서는 높이가 정확히 같아요
function groundY(x) {
  const P = LAND.points;
  if (x <= P[0][0]) return P[0][1];
  for (let i = 0; i < P.length - 1; i++) {
    if (x <= P[i + 1][0]) {
      const t = (x - P[i][0]) / (P[i + 1][0] - P[i][0]);
      const y0 = P[Math.max(0, i - 1)][1], y1 = P[i][1], y2 = P[i + 1][1], y3 = P[Math.min(P.length - 1, i + 2)][1];
      return 0.5 * (2 * y1 + (-y0 + y2) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t * t + (-y0 + 3 * y1 - 3 * y2 + y3) * t * t * t);
    }
  }
  return P[P.length - 1][1];
}

function drawGround() {
  const x0 = -600, x1 = LAND.end + 1200, top = -900, h = 2400;
  const svg = $("#ground");
  Object.assign(svg.style, { left: x0 + "px", top: top + "px", width: x1 - x0 + "px", height: h + "px" });
  svg.setAttribute("viewBox", `${x0} ${top} ${x1 - x0} ${h}`);
  let d = `M${x0} ${groundY(x0)}`;
  for (let x = x0; x <= x1; x += 8) d += ` L${x} ${groundY(x).toFixed(1)}`;
  const fill = d + ` L${x1} ${top + h} L${x0} ${top + h} Z`;
  // 풀 몇 포기 (러프)
  let grass = "";
  for (let x = x0; x < x1; x += 37) {
    const y = groundY(x), k = Math.sin(x * 0.37) * 4;
    grass += `M${x} ${y} q${2 + k} -9 ${5 + k} -14 M${x + 4} ${y} q${-1 + k} -6 ${-2 + k} -10 `;
  }
  svg.innerHTML = `
    <defs><linearGradient id="soil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2a3138"/><stop offset=".25" stop-color="#1b2126"/></linearGradient></defs>
    <path d="${fill}" fill="url(#soil)"/>
    <path d="${d}" fill="none" stroke="#5d6a72" stroke-width="3"/>
    <path d="${grass}" fill="none" stroke="#45525a" stroke-width="2" stroke-linecap="round"/>
    <polyline id="trail" fill="none" stroke="#b8322a" stroke-width="5" stroke-linejoin="round" stroke-dasharray="2 10" stroke-linecap="round" points=""/>`;
}

/* 산줄기 실루엣 겹 (러프: 손그림 대신 사인 곡선 몇 개를 겹친 선) */
function ridgeLine(seed, width, base, amp) {
  let d = `M0 1600 L0 ${base}`;
  for (let x = 0; x <= width; x += 24) {
    const y = base - amp * (0.55 * Math.sin(x * 0.0021 + seed) + 0.3 * Math.sin(x * 0.0057 + seed * 2.1) + 0.15 * Math.sin(x * 0.013 + seed * 3.7));
    d += ` L${x} ${y.toFixed(1)}`;
  }
  return d + ` L${width} 1600 Z`;
}
function drawLayers() {
  const w = (LAND.end + 2000) * PARALLAX.near + 3000;
  $("#layer-mid").innerHTML = `<path d="${ridgeLine(1.3, w, 120, 150)}" fill="#40525f" opacity=".55"/>
    <path d="${ridgeLine(4.1, w, 220, 90)}" fill="#33434e" opacity=".6"/>`;
  $("#layer-near").innerHTML = `<path d="${ridgeLine(2.7, w, 330, 80)}" fill="#232c33" opacity=".85"/>`;
  for (const id of ["#layer-mid", "#layer-near"]) Object.assign($(id).style, { width: w + "px", height: "1600px" });
}

/* ---------- 주인공 관절 인형 ----------
   발 가운데가 (0,0), 위쪽이 음수. 각 부위는 관절을 축으로 돌아요. */
function drawHero() {
  $("#hero").innerHTML = `
  <svg viewBox="-60 -150 120 156" width="120" height="156" aria-hidden="true">
    <g id="h-body">
      <g id="h-ribbon" transform="translate(-6 -126)"><path d="M0 0 C-14 4 -26 14 -40 16 C-30 10 -18 6 -2 4Z" fill="#9e2b25"/></g>
      <g id="h-armB" transform="translate(0 -90)"><path d="M-5 0 L5 0 L6 22 L-6 22Z" fill="#c9ccc8" stroke="#1a1e24" stroke-width="2"/>
        <g id="h-foreB" transform="translate(0 22)"><path d="M-5 0 L5 0 L4 18 L-4 18Z" fill="#c9ccc8" stroke="#1a1e24" stroke-width="2"/><circle cy="21" r="4" fill="#d8b89a" stroke="#1a1e24" stroke-width="1.5"/></g></g>
      <g id="h-legB" transform="translate(0 -52)"><path d="M-6 0 L6 0 L5 26 L-5 26Z" fill="#3a4148" stroke="#1a1e24" stroke-width="2"/>
        <g id="h-shinB" transform="translate(0 26)"><path d="M-5 0 L5 0 L4 23 L-4 23Z" fill="#3a4148" stroke="#1a1e24" stroke-width="2"/><path d="M-5 22 L12 22 L12 27 L-5 27Z" fill="#1a1e24"/></g></g>
      <path d="M-13 -92 Q0 -98 13 -92 L11 -54 L-11 -54Z" fill="#eef0ec" stroke="#1a1e24" stroke-width="2.4"/>
      <g id="h-skirt" transform="translate(0 -56)"><path d="M-12 0 L12 0 L18 30 Q0 36 -18 30Z" fill="#eef0ec" stroke="#1a1e24" stroke-width="2.4"/></g>
      <path d="M-12 -60 L12 -60 L12 -53 L-12 -53Z" fill="#9e2b25"/>
      <g id="h-legF" transform="translate(0 -52)"><path d="M-6 0 L6 0 L5 26 L-5 26Z" fill="#4a525a" stroke="#1a1e24" stroke-width="2"/>
        <g id="h-shinF" transform="translate(0 26)"><path d="M-5 0 L5 0 L4 23 L-4 23Z" fill="#4a525a" stroke="#1a1e24" stroke-width="2"/><path d="M-5 22 L12 22 L12 27 L-5 27Z" fill="#1a1e24"/></g></g>
      <g id="h-head" transform="translate(0 -96)">
        <path d="M-4 0 L4 0 L4 -6 L-4 -6Z" fill="#d8b89a"/>
        <circle cx="2" cy="-15" r="11" fill="#e4c6a8" stroke="#1a1e24" stroke-width="2.2"/>
        <path d="M-10 -14 Q-10 -30 4 -28 Q14 -27 13 -16 Q6 -22 -2 -20 Q-6 -10 -10 -6Z" fill="#14171b"/>
        <circle cx="-3" cy="-30" r="5" fill="#14171b"/>
        <path d="M8 -15 l3 0" stroke="#1a1e24" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g id="h-armF" transform="translate(0 -90)"><path d="M-6 0 L6 0 L7 22 L-7 22Z" fill="#eef0ec" stroke="#1a1e24" stroke-width="2.2"/>
        <g id="h-foreF" transform="translate(0 22)"><path d="M-6 0 L6 0 L5 18 L-5 18Z" fill="#eef0ec" stroke="#1a1e24" stroke-width="2.2"/><circle cy="21" r="4" fill="#e4c6a8" stroke="#1a1e24" stroke-width="1.5"/></g></g>
    </g>
  </svg>`;
  const parts = {};
  for (const n of ["body", "ribbon", "armB", "foreB", "legB", "shinB", "skirt", "legF", "shinF", "head", "armF", "foreF"]) parts[n] = $("#h-" + n);
  return parts;
}

/* ---------- 상태 ---------- */
const hero = { x: 300, y: 0, vx: 0, speedMul: 1, face: 1, phase: 0, amp: 0, ribbon: 0, ribbonV: 0, mode: "free", target: null, onArrive: null };
const cam = { x: 300, y: -60, zoom: 1, mode: "follow", fx: 0, fy: 0, fz: 1, followZoom: null };
const input = { left: false, right: false };
let parts, vw = innerWidth, vh = innerHeight, baseZoom = 1, anchorY = 0.6;
const world = $("#world");

function fit() {
  vw = innerWidth; vh = innerHeight;
  baseZoom = vw < 700 ? PHONE_ZOOM : 1;
  anchorY = vh > vw * 1.3 ? 0.56 : 0.6;   // 세로로 긴 휴대폰은 땅이 너무 넓지 않게
}

/* 걷기: free는 입력대로, auto는 목표 지점까지 스스로 감속해 섬 */
function stepHero(dt) {
  let want = 0;
  const vmax = WALK_MAX * hero.speedMul;
  if (hero.mode === "free") want = (input.right - input.left) * vmax;
  else if (hero.mode === "auto") {
    const d = hero.target - hero.x;
    // 남은 거리에서 감속해 딱 멈출 수 있는 속도까지만 (v = √(2ad))
    want = Math.sign(d) * Math.min(vmax, Math.sqrt(2 * WALK_DECEL * 0.7 * hero.speedMul * Math.abs(d)));
    if (Math.abs(d) < 1.5 && Math.abs(hero.vx) < 60 * hero.speedMul) {
      hero.x = hero.target; hero.vx = 0; hero.mode = "locked";
      const cb = hero.onArrive; hero.onArrive = null; if (cb) cb();
      return;
    }
  }
  const speedingUp = want !== 0 && Math.sign(want) === Math.sign(hero.vx || want) && Math.abs(want) >= Math.abs(hero.vx);
  const a = (speedingUp ? WALK_ACCEL : WALK_DECEL) * hero.speedMul;
  const dv = want - hero.vx;
  hero.vx += Math.sign(dv) * Math.min(Math.abs(dv), a * dt);
  const dx = hero.vx * dt;
  hero.x = Math.max(-200, Math.min(LAND.end + 600, hero.x + dx));
  hero.y = groundY(hero.x);
  if (Math.abs(hero.vx) > 8) hero.face = Math.sign(hero.vx);
  hero.phase += Math.abs(dx) * Math.PI / STRIDE;
  const s = Math.min(1, Math.abs(hero.vx) / WALK_MAX);  // 빨리 달릴 때도 다리 폭은 걷기 최대까지만
  hero.amp += (s - hero.amp) * Math.min(1, dt * 10);
  // 머리끈: 속도 반대쪽으로 끌리는 용수철 (반 박자 늦게 따라와요)
  const ribbonTarget = 10 + hero.amp * 28 + Math.sin(performance.now() / 700) * 5;
  hero.ribbonV += ((ribbonTarget - hero.ribbon) * 40 - hero.ribbonV * 7) * dt;
  hero.ribbon += hero.ribbonV * dt;
}

function poseHero(t) {
  const p = hero.phase, A = hero.amp;
  const swing = Math.sin(p);
  const lean = A * 6;
  const bob = -Math.abs(Math.cos(p)) * 3.2 * A + Math.sin(t / 900) * 0.8 * (1 - A);
  const r = (el, deg, x, y) => el.setAttribute("transform", `translate(${x} ${y}) rotate(${deg.toFixed(2)})`);
  parts.body.setAttribute("transform", `translate(0 ${bob.toFixed(2)}) rotate(${lean.toFixed(2)} 0 -50)`);
  r(parts.legF, -swing * 30 * A, 0, -52);
  r(parts.legB, swing * 30 * A, 0, -52);
  r(parts.shinF, Math.max(0, Math.cos(p)) * 48 * A, 0, 26);
  r(parts.shinB, Math.max(0, -Math.cos(p)) * 48 * A, 0, 26);
  r(parts.armF, swing * 26 * A + 4, 0, -90);
  r(parts.armB, -swing * 26 * A + 4, 0, -90);
  r(parts.foreF, -12 - A * 14, 0, 22);
  r(parts.foreB, -12 - A * 14, 0, 22);
  r(parts.skirt, -lean * 0.8 + Math.sin(p * 2) * 2 * A, 0, -56);
  r(parts.head, -lean * 0.4, 0, -96);
  r(parts.ribbon, -hero.ribbon, -6, -126);
  $("#hero").style.transform = `translate(${hero.x}px, ${hero.y}px) scale(${hero.face}, 1)`;
}

function stepCamera(dt) {
  let tx, ty, tz;
  if (cam.mode === "frame") { tx = cam.fx; ty = cam.fy; tz = cam.fz; }
  else {
    tx = hero.x + hero.face * CAM_LOOKAHEAD * hero.amp;
    ty = hero.y - 70;
    tz = cam.followZoom || baseZoom;
  }
  const k = reduceMotion ? 1 : 1 - Math.exp(-CAM_FOLLOW * dt);
  const kz = reduceMotion ? 1 : 1 - Math.exp(-CAM_ZOOM_FOLLOW * dt);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.zoom += (tz - cam.zoom) * kz;
}

function screenOf(x, y) { return [vw / 2 + (x - cam.x) * cam.zoom, vh * anchorY + (y - cam.y) * cam.zoom]; }

function render(t) {
  const z = cam.zoom;
  world.style.transform = `translate(${vw / 2 - cam.x * z}px, ${vh * anchorY - cam.y * z}px) scale(${z})`;
  world.style.setProperty("--inv", Math.min(1.9, 1 / z).toFixed(3)); // 멀리서 볼 때도 글자는 읽히는 크기로
  const layer = (id, f, yBase) => {
    const lz = 1 + (z - 1) * f;
    $(id).style.transform = `translate(${vw / 2}px, ${vh * yBase}px) scale(${lz}) translate(${-cam.x * f - vw / 2}px, ${-cam.y * f * 0.6}px)`;
  };
  if (!reduceMotion) {
    layer("#layer-mid", PARALLAX.mid, 0.12);
    layer("#layer-near", PARALLAX.near, 0.2);
    $("#layer-far").style.transform = `translate(${-cam.x * PARALLAX.far}px, ${-cam.y * PARALLAX.far}px) scale(${1.04 + (z - 1) * 0.05})`;
    $("#fog-front").style.backgroundPosition = `${-cam.x * PARALLAX.front}px 0, ${-cam.x * PARALLAX.front * 0.7 + t * 0.01}px 0`;
  }
  poseHero(t);
  if (World.onFrame) World.onFrame(t);
}

let last = performance.now();
function loop(t) {
  const dt = Math.min(0.05, (t - last) / 1000); last = t;
  stepHero(dt); stepCamera(dt); render(t);
  requestAnimationFrame(loop);
}

/* ---------- 입력: 키보드 ←→, 화면 왼쪽과 오른쪽 절반 누르고 있기 ---------- */
addEventListener("keydown", e => {
  if (e.target.closest && e.target.closest("input, .sheet")) return;
  if (e.key.startsWith("Arrow")) $("#hint").classList.add("gone");
  if (e.key === "ArrowLeft") { input.left = true; World.onKey && World.onKey("left", e); }
  if (e.key === "ArrowRight") { input.right = true; World.onKey && World.onKey("right", e); }
});
addEventListener("keyup", e => {
  if (e.key === "ArrowLeft") input.left = false;
  if (e.key === "ArrowRight") input.right = false;
});
const game = $("#game");
game.addEventListener("pointerdown", e => {
  if (e.target.closest("button, a, .dock, .say, .menu, .banner")) return;
  const right = e.clientX > vw / 2;
  input.right = right; input.left = !right;
  $("#hint").classList.add("gone");
});
for (const ev of ["pointerup", "pointercancel", "pointerleave"]) game.addEventListener(ev, () => { input.left = input.right = false; });
addEventListener("blur", () => { input.left = input.right = false; });
addEventListener("resize", fit);

/* ---------- 밖에서 쓰는 손잡이 ---------- */
const World = {
  onFrame: null, onKey: null,
  walkTo(x) { return new Promise(res => { hero.mode = "auto"; hero.target = x; hero.onArrive = res; }); },
  free() { hero.mode = "free"; },
  lock() { hero.mode = "locked"; input.left = input.right = false; },
  teleport(x) { hero.x = x; hero.y = groundY(x); hero.vx = 0; },
  snapCam() { cam.x = hero.x; cam.y = hero.y - 70; },
  follow() { cam.mode = "follow"; cam.followZoom = null; },
  frame(x, y, zoom) { cam.mode = "frame"; cam.fx = x; cam.fy = y; cam.fz = zoom; },
  // 넓이 w, 높이 h 상자가 화면에 다 들어오게. 좁은 화면이면 너무 작아지니 주인공을 따라가며 zoomNarrow까지만 물러나요(false를 돌려줌)
  frameBox(cx, cy, w, h, zoomNarrow) {
    if (vw < 700) { cam.mode = "follow"; cam.followZoom = zoomNarrow; return false; }
    this.frame(cx, cy, Math.min(vw / w, (vh * 0.62) / h));
    return true;
  },
  heroScreen() { return screenOf(hero.x, hero.y); },
  screenOf, hero, cam, input
};

fit();
$("#layer-far").style.backgroundImage = `url(${LAND.bg})`;
drawGround(); drawLayers();
parts = drawHero();
hero.y = groundY(hero.x);
cam.x = hero.x; cam.y = hero.y - 70; cam.zoom = baseZoom;
requestAnimationFrame(loop);
