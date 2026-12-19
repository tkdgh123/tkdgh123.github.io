// 화면 넷(시작, 찍기, 고르기, 꾸미기)을 잇고 장면 사이 연출을 맡는다.

import { Beauty, NO_BEAUTY } from "./beauty.js";
import { FaceTracker } from "./face.js";
import { cameraPermission, openCamera as openCameraStream, stopStream } from "./camera.js";
import { drawStrip, loadStripFonts } from "./strip.js";
import { PHOTO_W, PHOTO_H, SHOTS_TAKEN, SHOTS_KEPT, COUNTDOWN_SECONDS } from "./sizes.js";

const $ = (id) => document.getElementById(id);
const video = $("cam");
const look = $("look");
const booth = $("booth");

const CURTAIN_MS = 1100;      // style.css .curtain 전환 시간과 맞춘다
const ZOOM_MS = 800;          // style.css .booth.zoom 전환 시간과 맞춘다
const ZOOM_OVERSHOOT = 1.15;  // 입구가 화면을 이만큼 넘치게 다가간다
const CANCEL_AFTER_MS = 4000; // 카메라가 이보다 늦으면 그만두기 단추를 보인다
const FLY_MS = 650;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const moving = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;
const INSIDE = new Set(["shoot", "pick", "decorate"]);

const state = {
  stream: null,
  tracker: null,
  liveFx: null,
  stillFx: null,
  shots: [],      // { frame: 캔버스(원본 그대로), face: 얼굴 점이나 null }
  picked: [],     // shots 번호, 고른 순서대로
  frames: [],
  frame: null,
  stickers: {},
  shooting: false,
  compare: false,
};

// ---------- 화면 바꾸기 ----------

function show(id) {
  for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== id;
  for (const li of document.querySelectorAll(".steps li")) {
    li.classList.toggle("now", li.dataset.step === id);
  }
  // 보정 칸은 하나만 두고 찍기, 꾸미기 화면 사이에서 옮긴다.
  if (id === "shoot") $("go").before(look);
  if (id === "decorate") $("lookSlot").append(look);
  document.body.classList.toggle("inside", INSIDE.has(id));
  const screen = $(id);
  screen.classList.remove("enter");
  void screen.offsetWidth;
  screen.classList.add("enter");
  window.scrollTo(0, 0);
}

// ---------- 보정 값 ----------

function readLook() {
  const v = (name) => look.querySelector(`input[name="${name}"]`).valueAsNumber / 100;
  return {
    smooth: v("smooth"),
    bright: v("bright"),
    slim: v("slim"),
    eye: v("eye"),
    tone: Number(look.querySelector('input[name="tone"]:checked').value),
  };
}

look.addEventListener("input", (e) => {
  if (e.target.type === "range") e.target.nextElementSibling.value = e.target.value;
  if (!$("pick").hidden) paintChoices();
  if (!$("decorate").hidden) paintStrip();
});

// ---------- 카메라 ----------

async function openCamera(permission) {
  const stream = await openCameraStream(permission);
  video.srcObject = stream;
  try {
    await video.play();
  } catch (err) {
    stopStream(stream);
    video.srcObject = null;
    throw err;
  }
  state.stream = stream;
}

function closeCamera() {
  stopStream(state.stream);
  state.stream = null;
}

function liveLoop() {
  if (!state.stream) return;
  if (video.readyState >= 2) {
    const face = state.tracker ? state.tracker.read(video) : null;
    state.liveFx.draw(video, face, readLook());
  }
  requestAnimationFrame(liveLoop);
}

async function loadFace() {
  const note = $("faceState");
  try {
    state.tracker = await FaceTracker.create();
    note.textContent = "";
    note.hidden = true;
  } catch (err) {
    console.error(err);
    note.textContent = "얼굴 보정을 불러오지 못해서 피부와 밝기만 바뀌어요.";
    look.classList.add("no-face");
  }
}

const CAMERA_ERRORS = {
  NotAllowedError: "카메라가 막혀 있어요. 주소창 왼쪽 아이콘을 눌러 카메라를 허용한 뒤 다시 눌러 주세요.",
  NotFoundError: "이 기기에서 카메라를 찾지 못했어요.",
  NotReadableError: "다른 프로그램(줌, 디스코드, 카메라 앱)이 카메라를 쓰고 있어요. 그 프로그램을 닫고 다시 눌러 주세요.",
};

// ---------- 부스에 들어가기 ----------

let entering = null;   // 지금 들어가는 중인 시도. 그만두기를 누르면 null로 바꿔 늦게 열린 카메라를 닫는다

async function enterBooth() {
  if (entering) return;
  const attempt = {};
  entering = attempt;
  const start = $("start");
  const ask = $("camAsk");
  const error = $("camError");
  const cancel = $("cancelEnter");
  show("intro");
  error.hidden = true;
  start.disabled = true;
  booth.classList.add("open");
  const showCancel = setTimeout(() => { cancel.hidden = false; }, CANCEL_AFTER_MS);

  // 허용 창은 브라우저가 띄우는 것이라 페이지가 그대로면 멈춘 것처럼 보인다
  const permission = await cameraPermission();
  ask.hidden = permission?.state === "granted";
  if (permission) permission.onchange = () => { if (permission.state === "granted") ask.hidden = true; };

  let failed = null;
  try {
    await Promise.all([openCamera(permission), wait(moving() ? CURTAIN_MS : 0)]);
  } catch (err) {
    failed = err;
  }
  clearTimeout(showCancel);
  ask.hidden = true;
  cancel.hidden = true;
  start.disabled = false;

  if (entering !== attempt) {        // 그만두기를 누른 뒤 카메라가 열렸다
    closeCamera();
    return;
  }
  entering = null;
  if (failed) {
    console.error(failed);
    booth.classList.remove("open");
    error.hidden = false;
    error.textContent = CAMERA_ERRORS[failed.name] ?? "카메라를 켜지 못했어요. 페이지를 새로 고친 뒤 다시 눌러 주세요.";
    return;
  }

  if (moving()) await zoomIntoDoor();
  beginShoot();
  if (moving()) {
    const whiteout = $("whiteout");
    await whiteout.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: "ease-out" }).finished;
    for (const a of whiteout.getAnimations()) a.cancel();   // 번쩍일 때 붙잡아 둔 흰 화면을 놓는다
  }
  booth.classList.remove("open", "zoom");
  booth.style.transform = "";
}

// 입구 가운데를 화면 가운데로 끌어오며 입구가 화면을 덮을 때까지 다가간 뒤 하얗게 번쩍인다
async function zoomIntoDoor() {
  const door = $("door");
  const box = booth.getBoundingClientRect();
  const cx = door.offsetLeft + door.offsetWidth / 2;
  const cy = door.offsetTop + door.offsetHeight / 2;
  const scale = ZOOM_OVERSHOOT * Math.max(innerWidth / door.offsetWidth, innerHeight / door.offsetHeight);
  booth.style.transformOrigin = `${cx}px ${cy}px`;
  booth.classList.add("zoom");
  booth.style.transform = `translate(${innerWidth / 2 - (box.left + cx)}px, ${innerHeight / 2 - (box.top + cy)}px) scale(${scale})`;
  await wait(ZOOM_MS * 0.7);
  await $("whiteout").animate([{ opacity: 0 }, { opacity: 1 }], { duration: ZOOM_MS * 0.3, fill: "forwards" }).finished;
}

function beginShoot() {
  state.liveFx ??= new Beauty($("live"));
  for (const li of $("film").children) li.replaceChildren();
  setPose(0);
  show("shoot");
  liveLoop();
  if (!state.tracker) loadFace();
}

$("start").addEventListener("click", enterBooth);
$("cancelEnter").addEventListener("click", () => {
  entering = null;
  $("cancelEnter").hidden = true;
  $("camAsk").hidden = true;
  $("start").disabled = false;
  booth.classList.remove("open");
});

// ---------- 찍기 ----------

function setPose(i) {
  const cards = $("poseCards").children;
  for (let k = 0; k < cards.length; k++) cards[k].classList.toggle("now", k === i % cards.length);
  $("poseNo").textContent = `${i + 1} / ${SHOTS_TAKEN}`;
}

function restartAnimation(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

// 방금 찍힌 화면의 사본을 i번째 필름 칸까지 날려 보낸다
async function flyToFilm(i) {
  const live = $("live");
  const from = live.getBoundingClientRect();
  const to = $("film").children[i].getBoundingClientRect();
  const ghost = document.createElement("canvas");
  ghost.width = live.width;
  ghost.height = live.height;
  ghost.getContext("2d").drawImage(live, 0, 0);
  ghost.className = "fly";
  Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(ghost);
  const move = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`;
  await ghost.animate([{ transform: "none" }, { transform: move }], { duration: FLY_MS, delay: 120, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "forwards" }).finished;
  ghost.remove();
}

function grabFrame() {
  const c = document.createElement("canvas");
  c.width = video.videoWidth;
  c.height = video.videoHeight;
  c.getContext("2d").drawImage(video, 0, 0);
  const face = state.tracker?.points ? state.tracker.points.map((p) => ({ ...p })) : null;
  return { frame: c, face };
}

function putThumb(i) {
  const slot = $("film").children[i];
  const thumb = document.createElement("canvas");
  renderShot(state.shots[i], readLook(), thumb, 240);
  slot.replaceChildren(thumb);
  restartAnimation(slot, "got");
}

// 찍은 한 장을 보정해서 target 캔버스에 너비 width로 그린다.
function renderShot(shot, lookNow, target, width = PHOTO_W) {
  state.stillFx ??= new Beauty($("glCanvas"));
  state.stillFx.draw(shot.frame, shot.face, lookNow);
  target.width = width;
  target.height = Math.round((width * PHOTO_H) / PHOTO_W);
  target.getContext("2d").drawImage(state.stillFx.canvas, 0, 0, target.width, target.height);
  return target;
}

$("go").addEventListener("click", async () => {
  if (state.shooting) return;
  state.shooting = true;
  state.shots = [];
  for (const li of $("film").children) li.replaceChildren();
  $("go").disabled = true;
  // 폰에서는 단추가 카메라 화면 아래에 있어서, 숫자 세는 화면이 보이게 위로 올린다
  document.querySelector(".stage").scrollIntoView({ behavior: moving() ? "smooth" : "auto", block: "start" });
  const count = $("count");
  for (let i = 0; i < SHOTS_TAKEN; i++) {
    $("shotNo").textContent = `${i + 1} / ${SHOTS_TAKEN}`;
    setPose(i);
    for (let s = COUNTDOWN_SECONDS; s > 0; s--) {
      count.textContent = s;
      restartAnimation(count, "tick");
      await wait(1000);
    }
    count.textContent = "";
    state.shots.push(grabFrame());
    restartAnimation($("shutter"), "on");
    if (moving()) {
      flyToFilm(i).then(() => putThumb(i));
      await wait(700);
    } else {
      putThumb(i);
      await wait(500);
    }
  }
  $("shotNo").textContent = "";
  state.shooting = false;
  $("go").disabled = false;
  closeCamera();
  state.picked = [];
  buildChoices();
  show("pick");
});

// ---------- 고르기 ----------

function buildChoices() {
  const list = $("choices");
  list.replaceChildren();
  state.shots.forEach((shot, i) => {
    const li = $("choiceTpl").content.firstElementChild.cloneNode(true);
    const btn = li.querySelector("button");
    btn.dataset.index = i;
    btn.setAttribute("aria-label", `${i + 1}번째 사진`);
    btn.addEventListener("click", () => togglePick(i));
    li.style.setProperty("--n", i);
    list.append(li);
  });
  paintChoices();
  updatePicks();
}

function paintChoices() {
  const lookNow = readLook();
  for (const btn of $("choices").querySelectorAll("button")) {
    renderShot(state.shots[btn.dataset.index], lookNow, btn.querySelector("canvas"), 540);
  }
}

function togglePick(i) {
  const at = state.picked.indexOf(i);
  if (at >= 0) state.picked.splice(at, 1);
  else if (state.picked.length < SHOTS_KEPT) state.picked.push(i);
  updatePicks();
}

function updatePicks() {
  for (const btn of $("choices").querySelectorAll("button")) {
    const order = state.picked.indexOf(Number(btn.dataset.index));
    btn.setAttribute("aria-pressed", order >= 0);
    btn.querySelector(".order").textContent = order >= 0 ? order + 1 : "";
  }
  $("pickCount").textContent = `${state.picked.length} / ${SHOTS_KEPT}`;
  $("choices").classList.toggle("full", state.picked.length === SHOTS_KEPT);
  $("toDecorate").disabled = state.picked.length !== SHOTS_KEPT;
}

$("reshoot").addEventListener("click", enterBooth);
$("restart").addEventListener("click", enterBooth);

// 고른 네 장이 인화기 배출구에서 밀려 나오며 서서히 선명해진다
$("toDecorate").addEventListener("click", () => {
  show("decorate");
  paintStrip();
  restartAnimation(document.querySelector(".paper"), "printing");
});

// ---------- 꾸미기 ----------

function today() {
  const d = new Date();
  const two = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())}`;
}

function paintStrip() {
  if (!state.frame || state.picked.length !== SHOTS_KEPT) return;
  const lookNow = state.compare ? NO_BEAUTY : readLook();
  const photos = state.picked.map((i) => renderShot(state.shots[i], lookNow, document.createElement("canvas")));
  drawStrip($("strip"), {
    photos,
    frame: state.frame,
    memo: $("memo").value,
    dateText: $("showDate").checked ? today() : "",
    stickers: state.stickers,
    showStickers: $("showStickers").checked,
  });
}

for (const id of ["memo", "showDate", "showStickers"]) $(id).addEventListener("input", paintStrip);

const compare = $("compare");
const setCompare = (on) => {
  if (state.compare === on) return;
  state.compare = on;
  paintStrip();
};
compare.addEventListener("pointerdown", () => setCompare(true));
for (const ev of ["pointerup", "pointerleave", "pointercancel"]) compare.addEventListener(ev, () => setCompare(false));
compare.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") setCompare(true); });
compare.addEventListener("keyup", () => setCompare(false));

$("save").addEventListener("click", () => {
  $("strip").toBlob((blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `christmas-4cut-${today().replaceAll(".", "")}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, "image/png");
});

// 프레임을 바꿀 때 띠가 반 바퀴 돌아 새 프레임으로 넘어온다
async function flipStrip(change) {
  const strip = $("strip");
  if (!moving()) return change();
  const half = { duration: 160, easing: "ease-in" };
  await strip.animate([{ transform: "perspective(1200px) rotateY(0)" }, { transform: "perspective(1200px) rotateY(90deg)" }], half).finished;
  change();
  await strip.animate([{ transform: "perspective(1200px) rotateY(-90deg)" }, { transform: "perspective(1200px) rotateY(0)" }], { ...half, easing: "ease-out" }).finished;
}

async function loadFrames() {
  state.frames = await (await fetch("frames.json")).json();
  const names = new Set(state.frames.flatMap((f) => f.stickers.map((s) => s.name)));
  await Promise.all([...names].map((name) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { state.stickers[name] = img; resolve(); };
    img.onerror = resolve;
    img.src = `img/stickers/${name}.webp`;
  })));
  for (const input of $("swatches").querySelectorAll("input")) {
    input.addEventListener("change", () => flipStrip(() => {
      state.frame = state.frames.find((f) => f.id === input.value);
      paintStrip();
    }));
  }
  state.frame = state.frames.find((f) => f.id === $("swatches").querySelector("input:checked").value);
}

loadFrames();
loadStripFonts();
