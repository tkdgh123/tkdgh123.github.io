// 화면 넷(시작, 찍기, 고르기, 꾸미기)을 잇는다.

import { Beauty, NO_BEAUTY } from "./beauty.js";
import { FaceTracker } from "./face.js";
import { cameraPermission, openCamera as openCameraStream, stopStream } from "./camera.js";
import { drawStrip, loadStripFonts } from "./strip.js";
import { PHOTO_W, PHOTO_H, SHOTS_TAKEN, SHOTS_KEPT, COUNTDOWN_SECONDS } from "./sizes.js";

const $ = (id) => document.getElementById(id);
const video = $("cam");
const look = $("look");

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

$("start").addEventListener("click", async () => {
  const start = $("start");
  const ask = $("camAsk");
  const error = $("camError");
  error.hidden = true;
  const label = start.textContent;
  start.disabled = true;
  start.textContent = "카메라 켜는 중";
  // 허용 창은 브라우저가 띄우는 것이라 페이지가 그대로면 멈춘 것처럼 보인다
  const permission = await cameraPermission();
  ask.hidden = permission?.state === "granted";
  if (permission) permission.onchange = () => { if (permission.state === "granted") ask.hidden = true; };
  try {
    await openCamera(permission);
  } catch (err) {
    console.error(err);
    error.hidden = false;
    error.textContent = CAMERA_ERRORS[err.name] ?? "카메라를 켜지 못했어요. 페이지를 새로 고친 뒤 다시 눌러 주세요.";
    return;
  } finally {
    ask.hidden = true;
    start.disabled = false;
    start.textContent = label;
  }
  state.liveFx ??= new Beauty($("live"));
  for (const li of $("film").children) li.replaceChildren();
  show("shoot");
  liveLoop();
  if (!state.tracker) loadFace();
});

// ---------- 찍기 ----------

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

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
  const count = $("count");
  for (let i = 0; i < SHOTS_TAKEN; i++) {
    $("shotNo").textContent = `${i + 1} / ${SHOTS_TAKEN}`;
    for (let s = COUNTDOWN_SECONDS; s > 0; s--) {
      count.textContent = s;
      await wait(1000);
    }
    count.textContent = "";
    state.shots.push(grabFrame());
    const flash = $("flash");
    flash.classList.remove("on");
    void flash.offsetWidth;
    flash.classList.add("on");
    putThumb(i);
    await wait(500);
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

$("reshoot").addEventListener("click", () => $("start").click());
$("restart").addEventListener("click", () => $("start").click());

$("toDecorate").addEventListener("click", () => {
  show("decorate");
  paintStrip();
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
    input.addEventListener("change", () => {
      state.frame = state.frames.find((f) => f.id === input.value);
      paintStrip();
    });
  }
  state.frame = state.frames.find((f) => f.id === $("swatches").querySelector("input:checked").value);
}

loadFrames();
loadStripFonts();
