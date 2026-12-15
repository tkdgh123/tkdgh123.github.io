// 종이 쌓기 장면. 스크롤 하나(u 0~1)로 전부 움직인다.
//   처음, 날을 따라 걸으며 쌓기, 줄이 달력으로 접힘, 달력, 종이가 날아가 책으로 묶임, 책장
// 움직일 때만 그린다. 멈춰 있으면 화면을 다시 그리지 않는다.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { days, papers, SPAN, koreanDay } from "./papers.js";
import { Shelf } from "./books.js";

const $ = id => document.getElementById(id);
const root = document.documentElement;
// style.css의 좁은 화면(휴대폰, 세로 태블릿)과 낮은 화면 조건과 같게
const NARROW = matchMedia("(max-width: 760px), (max-aspect-ratio: 9/10)"), LOW = matchMedia("(max-height: 560px), (max-width: 760px) and (max-height: 720px)");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// 스크롤 구간
const WALK = [.03, .6], FOLD = [.6, .7], GATHER = [.77, .94];
const CALENDAR_AT = .735, SHELF_AT = .97;
const TRACK = 1750;   // 전체 스크롤 길이(svh)

// 종이와 줄
const PAPER = { w: 1.5, h: .036, d: 1.06 }, STEP = .045, GAP = 2.4;
// 달력: 일요일부터 일곱 칸, 한 주가 한 줄. FLAT은 달력에서 더미를 누르는 정도(뒷줄이 보이게)
const CELL = { x: 1.95, z: 1.7 }, FLAT = .55;
const STUDY = 0xfbfaf5, KIND = { design: 0x2b44a6, make: 0x2b44a6, game: 0x1d1e21, etc: 0xcfcabb, locked: 0x8d8c86 };
const PAGE = 0xf2f1ec;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
const out = x => 1 - (1 - clamp(x)) ** 3;
const part = (u, [a, b]) => clamp((u - a) / (b - a));
const mix = THREE.MathUtils.lerp;

function makeRenderer() {
  try { return new THREE.WebGLRenderer({ canvas: $("cv"), antialias: true }); } catch { return null; }
}
const renderer = makeRenderer();
root.classList.remove("wait");
if (renderer) start();   // 3D가 안 되는 기기에는 책 목록이 그대로 남는다

function start() {
  root.classList.add("live");
  $("scene").hidden = false;
  $("track").style.height = TRACK + "svh";

  renderer.setClearColor(PAGE);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PAGE, 14, 46);
  // 방 안의 부드러운 빛(반사, 그늘)에 해 하나로 그림자
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;
  const cam = new THREE.PerspectiveCamera(38, 1, .1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d6cc, .9));
  const sun = new THREE.DirectionalLight(0xfffaf0, 2.1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -.0004;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 16, bottom: -16, near: 1, far: 60 });
  scene.add(sun, sun.target);

  // 바닥, 시간 줄, 날짜 눈금
  const lineX = days.map(d => d.no * GAP), last = lineX.at(-1);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(last + 120, 90), new THREE.ShadowMaterial({ opacity: .12 }));
  ground.rotation.x = -Math.PI / 2; ground.position.x = last / 2; ground.receiveShadow = true; scene.add(ground);
  const ink = new THREE.MeshBasicMaterial({ color: 0x151514, transparent: true });
  const ruler = new THREE.Group(); scene.add(ruler);
  const mark = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .006, d), ink); m.position.set(x, .003, z); ruler.add(m); };
  mark(last + 6, .012, last / 2, 1.05);
  for (let i = 0; i <= SPAN; i++) mark(.012, i % 5 ? .1 : .22, i * GAP, 1.05 + (i % 5 ? .05 : .11));

  // 달력 자리: 줄 끝에서 조금 뒤
  const CAL = new THREE.Vector3(last - 5, 0, -9);
  const firstWeekday = new Date(days[0].day).getUTCDay(), WEEKS = Math.ceil((firstWeekday + SPAN) / 7);
  const cellX = col => CAL.x + (col - 3) * CELL.x, cellZ = row => CAL.z + (row - (WEEKS - 1) / 2) * CELL.z;
  const calX = days.map(d => cellX((d.no + firstWeekday) % 7)), calZ = days.map(d => cellZ(Math.floor((d.no + firstWeekday) / 7)));

  // 종이 전부를 한 번에 그린다
  const face = new THREE.MeshStandardMaterial({ map: paperGrain(), roughness: .92 });
  const edge = new THREE.MeshStandardMaterial({ color: 0xcfc9bb, roughness: .95 });
  const sheets = new THREE.InstancedMesh(new THREE.BoxGeometry(PAPER.w, PAPER.h, PAPER.d), [edge, edge, face, edge, edge, edge], papers.length);
  sheets.castShadow = sheets.receiveShadow = true; sheets.frustumCulled = false; scene.add(sheets);
  const color = new THREE.Color();
  papers.forEach((p, i) => {
    sheets.setColorAt(i, color.setHex(KIND[p.book] ?? STUDY));
    p.turn = (Math.random() - .5) * .2; p.dx = (Math.random() - .5) * .07; p.dz = (Math.random() - .5) * .06;
  });

  // 달력에서 고를 때 쓰는 보이지 않는 상자 (더미마다 하나, 화면에는 넣지 않는다)
  const hits = days.map((d, j) => {
    const h = Math.max(.25, d.papers.length * STEP * FLAT + .1), m = new THREE.Mesh(new THREE.BoxGeometry(CELL.x * .92, h, CELL.z * .85));
    m.position.set(calX[j], h / 2, calZ[j]); m.updateMatrixWorld();
    return m;
  });

  const shelf = new Shelf(scene, new THREE.Vector3(CAL.x, 8, -23), wake);

  // 화면 위 글씨: 날짜, 달력의 요일과 주
  const label = (text, cls = "") => { const s = document.createElement("span"); s.textContent = text; s.className = cls; $("dates").append(s); return s; };
  const short = iso => iso.slice(5).replace("-", ".");
  const dayLabels = days.map(d => label(short(d.day)));
  const calLabels = [
    ...[..."일월화수목금토"].map((t, i) => ({ el: label(t, "week"), x: cellX(i), z: cellZ(0) - CELL.z * .95 })),
    ...Array.from({ length: WEEKS }, (_, w) => {
      const sunday = new Date(Date.parse(days[0].day) + (w * 7 - firstWeekday) * 864e5);
      return { el: label(short(sunday.toISOString().slice(0, 10)), "sunday"), x: cellX(0) - CELL.x * .6, z: cellZ(w) };
    }),
  ];

  // ── 화면 크기 ──
  let W, H, narrow, low, calView, walkShift;
  function resize() {
    if (W === innerWidth && H === $("cv").clientHeight) return;   // 주소창만 움직였을 때
    W = innerWidth; H = $("cv").clientHeight; narrow = NARROW.matches; low = LOW.matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.fov = narrow ? 52 : 38;
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    // 달력이 들어갈 자리(px)에 맞춰 카메라 거리와 화면 밀기를 정한다. 넓은 화면은 오른쪽, 좁은 화면은 글 아래
    const area = narrow ? { x: 16, y: 304, w: W - 32, h: H - 304 - (low ? 8 : 60) } : { x: W * .45, y: low ? 64 : 84, w: W * .52, h: H - (low ? 80 : 168) };
    const perUnit = Math.min(area.w / (CELL.x * (narrow ? 8.9 : 8.3)), area.h / (WEEKS * CELL.z * .9 + 1.6));
    const far = H / (2 * tan * perUnit), tilt = THREE.MathUtils.degToRad(60);
    calView = {
      pos: new THREE.Vector3(CAL.x, Math.sin(tilt) * far, CAL.z + Math.cos(tilt) * far),
      shift: [W / 2 - (area.x + area.w / 2) - perUnit * .95, H / 2 - (area.y + area.h / 2)],
    };
    walkShift = narrow ? [0, -H * .17] : [-W * .185, -H * .06];   // 걷는 동안 더미가 글을 비켜 서게 화면을 민다
    shelf.layout(W, H, narrow, low, tan);
    wake();
  }

  // ── 달력에서 날 고르기 ──
  let mx = 0, my = 0, px = 0, py = 0, hover = -1, picked = -1, onCalendar = false;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function dayAt(x, y) {
    ray.setFromCamera(ndc.set(x / W * 2 - 1, 1 - y / H * 2), cam);
    const hit = ray.intersectObjects(hits)[0];
    return hit ? hits.indexOf(hit.object) : -1;
  }
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX / W - .5; my = e.clientY / H - .5;
    hover = onCalendar && e.target === $("cv") ? dayAt(e.clientX, e.clientY) : -1;
    $("cv").classList.toggle("pick", hover >= 0);
    wake();
  });
  $("cv").addEventListener("click", e => {
    if (!onCalendar) return;
    const j = dayAt(e.clientX, e.clientY);
    picked = j === picked ? -1 : j;
    wake();
  });
  addEventListener("keydown", e => {
    if (!onCalendar || shelf.reading || !/^Arrow(Left|Right)$/.test(e.key)) return;
    picked = clamp(picked + (e.key === "ArrowRight" ? 1 : -1), 0, days.length - 1);
    hover = -1;
    wake();
  });

  // ── 건너뛰기 ──
  const places = { cal: CALENDAR_AT, shelf: SHELF_AT };
  for (const month of ["10", "11", "12"]) {
    const j = days.findIndex(d => d.day.slice(5, 7) === month);
    places[month] = WALK[0] + (WALK[1] - WALK[0]) * (lineX[j] + 1.7) / (last + 2.3);
  }
  const scrollRange = () => Math.max(1, root.scrollHeight - innerHeight);
  const go = place => scrollTo(0, places[place] * scrollRange());
  $("jump").addEventListener("click", e => { const b = e.target.closest("button"); if (b) go(b.dataset.to); });

  // ── 그리기 ──
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), euler = new THREE.Euler(), v = new THREE.Vector3(), w = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1), zero = new THREE.Vector3(), size = new THREE.Vector3(), bound = new THREE.Vector3();
  const standing = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
  const look = new THREE.Vector3();
  const lift = new Float32Array(days.length);
  let u = null, running = false, then = 0, awakeUntil = 0;
  function wake() {
    awakeUntil = performance.now() + 250;
    if (!running) { running = true; then = performance.now(); requestAnimationFrame(frame); }
  }
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", resize);

  function frame(now) {
    const dt = clamp((now - then) / 1000, 0, .05); then = now;
    const ease = k => calm ? 1 : 1 - Math.exp(-dt * k);
    const goal = clamp(scrollY / scrollRange());
    u = u === null ? goal : u + (goal - u) * ease(5.5);
    if (Math.abs(goal - u) < 1e-5) u = goal;
    px += (mx - px) * ease(3); py += (my - py) * ease(3);

    const walk = part(u, WALK), fold = part(u, FOLD), gather = part(u, GATHER);
    const turnUp = smooth(fold), toShelf = smooth(gather * 1.35);
    const cx = -1.5 + walk * (last + 2.3);   // 마지막 날을 조금 지나야 그날 종이가 다 내려앉는다

    // 카메라: 줄 옆, 달력 위, 책장 앞
    cam.position.set(cx - 2.6, narrow ? 4.6 : 3.4, narrow ? 9.5 : 8).lerp(calView.pos, turnUp).lerp(shelf.eye, toShelf);
    look.set(cx + .6, narrow ? 1.6 : 1.1, 0).lerp(CAL, turnUp).lerp(shelf.center, toShelf);
    if (!calm) cam.position.add(v.set(px * 1.2, -py * .6, 0));
    cam.lookAt(look);
    const shift = k => mix(walkShift[k], calView.shift[k], turnUp) * (1 - toShelf);
    cam.setViewOffset(W, H, shift(0), shift(1), W, H);
    cam.updateMatrixWorld();
    scene.fog.near = 14 + turnUp * 50; scene.fog.far = 46 + turnUp * 120;
    sun.target.position.set(look.x, look.y * toShelf, look.z);
    sun.position.set(-6, 14, 9).lerp(w.set(-7, 9, 18), toShelf).add(sun.target.position);
    ink.opacity = 1 - smooth(fold * 2.5); ruler.visible = ink.opacity > 0;

    onCalendar = fold === 1 && gather === 0;
    if (!onCalendar) { hover = picked = -1; $("cv").classList.remove("pick"); }
    const focus = hover >= 0 ? hover : picked;
    let moving = now < awakeUntil || u !== goal || Math.abs(mx - px) + Math.abs(my - py) > .002;
    for (let j = 0; j < lift.length; j++) {
      const to = +(j === focus);
      lift[j] += (to - lift[j]) * ease(10);
      if (Math.abs(to - lift[j]) < .004) lift[j] = to; else moving = true;
    }
    moving = shelf.update(gather, ease) || moving;

    for (let i = 0; i < papers.length; i++) {
      const p = papers[i], j = p.day, n = days[j].papers.length, up = lift[j];
      // 카메라가 다가가면 그날 종이가 위에서 차례로 떨어진다
      const arrive = fold > 0 ? 1 : clamp((cx - lineX[j] + 1.6) / 2.2);
      const a = calm ? +(arrive > 0) : out((arrive - p.nth / n * .75) / .25);
      if (a <= 0) { sheets.setMatrixAt(i, m4.compose(zero, q.identity(), zero)); continue; }
      // 줄에서 달력으로: 앞날부터 차례로 옮겨 앉는다. 고른 더미는 종이 사이가 벌어진다
      const f = smooth((fold - j / days.length * .35) / .45), press = 1 + (FLAT - 1) * f;
      v.set(
        mix(lineX[j], calX[j], f) + p.dx,
        (p.nth + .5) * STEP * press * (1 + up * .6) + up * .12 + (1 - a) * 3.5 + Math.sin(f * Math.PI) * 1.6,
        calZ[j] * f + p.dz);
      q.setFromEuler(euler.set(0, p.turn * (1 + up * 1.5) + (1 - a) * 1.2, (1 - a) * .3));
      size.copy(one);
      // 달력에서 책으로: 날짜 차례대로 날아올라 세워지고 자기 책의 자기 쪽에 꽂힌다
      const g = smooth((gather - i / papers.length * .48) / .34);
      if (g > 0) {
        shelf.page(p, w, bound);
        v.lerp(w, g); v.y += Math.sin(g * Math.PI) * 2.2;
        q.slerp(standing, g); size.lerp(bound, g);
      }
      sheets.setMatrixAt(i, m4.compose(v, q, size));
    }
    sheets.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
    overlay({ settled: Math.abs(goal - u) < .03, fold, gather, focus, cx });
    if (moving) requestAnimationFrame(frame); else running = false;
  }

  // ── 장면 위 글씨 ──
  function put(el, x, z, show) {
    v.set(x, 0, z).project(cam);
    const on = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    el.style.visibility = on ? "visible" : "hidden";
    if (on) el.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px, ${((1 - v.y) / 2 * H).toFixed(1)}px) translate(${el.className === "sunday" ? -100 : -50}%, -50%)`;
  }
  const nearest = x => lineX.reduce((best, at, j) => Math.abs(at - x) < Math.abs(lineX[best] - x) ? j : best, 0);
  let shown = -1;
  function overlay({ settled, fold, gather, focus, cx }) {
    const walking = u > WALK[0] * .7 && fold < .2, atShelf = gather === 1;
    days.forEach((d, j) => {
      const hot = onCalendar && j === focus;
      if (onCalendar) put(dayLabels[j], calX[j], calZ[j] + .78, hot);
      else put(dayLabels[j], lineX[j], 1.5, fold === 0);
      dayLabels[j].classList.toggle("hot", hot);
    });
    for (const l of calLabels) put(l.el, l.x, l.z, onCalendar);

    const gone = smooth(u / .025);
    $("hero").style.opacity = 1 - gone; $("hero").style.visibility = gone === 1 ? "hidden" : "";
    $("key").style.opacity = +(gone > .5 && gather < .1);

    // 지금 보는 날: 걷는 동안은 카메라 앞, 달력에서는 고른 날. 빨리 지나가는 동안은 글을 바꾸지 않는다
    const front = nearest(cx + .2);
    let want = -1;
    if (onCalendar) want = focus;
    else if (walking) want = settled ? front : shown;
    if (want !== shown) showDay(want);
    $("calText").classList.toggle("on", onCalendar && want < 0);
    $("shelfText").classList.toggle("on", atShelf);
    shelf.labels(atShelf, cam, W, H);

    const here = atShelf ? "shelf" : fold > .5 ? "cal" : walking ? days[front].day.slice(5, 7) : "";
    for (const b of $("jump").children) b.toggleAttribute("aria-current", b.dataset.to === here);
  }

  let timer, counting;
  function showDay(j) {
    const box = $("day"), cal = onCalendar;
    shown = j;
    box.classList.add("out"); clearTimeout(timer); cancelAnimationFrame(counting);
    if (j < 0) return;
    timer = setTimeout(() => {
      const d = days[j], n = d.papers.length, room = low ? 2 : narrow ? 3 : 8;
      const titles = d.papers.filter(p => p[1]).map(p => p[1]), veiled = n - titles.length;
      const fit = room - (veiled ? 1 : 0), list = titles.length > fit ? titles.slice(0, Math.max(1, fit - 1)) : titles;
      box.innerHTML = `<p class="date">${koreanDay(d.day)}</p><div class="row"><p class="n"><b>0</b>장</p><ul class="log"></ul></div><p class="what"></p>`;
      const log = box.querySelector(".log"), num = box.querySelector(".n b");
      const add = (text, cls = "") => { const li = document.createElement("li"); li.textContent = text; li.className = cls; li.style.setProperty("--i", log.children.length); log.append(li); };
      list.forEach(t => add(t));
      if (titles.length > list.length) add(`그 밖에 ${titles.length - list.length}장`, "veil");
      if (veiled) add(`제목을 가린 종이 ${veiled}장`, "veil");
      box.querySelector(".what").textContent = d.what;
      box.classList.toggle("cal", cal);
      box.classList.remove("out");
      // 장수는 0부터 세어 올라간다
      const t0 = performance.now();
      const count = now => {
        const p = calm ? 1 : clamp((now - t0) / 700);
        num.textContent = Math.round(n * out(p));
        if (p < 1) counting = requestAnimationFrame(count);
      };
      counting = requestAnimationFrame(count);
    }, calm ? 0 : 160);
  }

  resize();
  shelf.start(() => go("shelf"));
}

// 종이 결: 옅은 섬유와 가장자리 그늘
function paperGrain() {
  const c = Object.assign(document.createElement("canvas"), { width: 256, height: 256 }), g = c.getContext("2d"), r = Math.random;
  g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(90,80,60,${r() * .05})`; g.fillRect(r() * 256, r() * 256, 1, 1); }
  g.lineWidth = .6;
  for (let i = 0; i < 140; i++) {
    const x = r() * 256, y = r() * 256, a = r() * 6.3, l = 4 + r() * 10;
    g.strokeStyle = `rgba(110,100,80,${.03 + r() * .04})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (const [x0, y0, x1, y1] of [[0, 0, 10, 0], [256, 0, 246, 0], [0, 0, 0, 10], [0, 256, 0, 246]]) {
    const shade = g.createLinearGradient(x0, y0, x1, y1);
    shade.addColorStop(0, "rgba(70,60,40,.16)"); shade.addColorStop(1, "rgba(70,60,40,0)");
    g.fillStyle = shade; g.fillRect(0, 0, 256, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
