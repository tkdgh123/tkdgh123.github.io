// 1인칭 4구. 걷기 -> 엎드리기 -> 눈높이, 당점, 겨냥 -> 마우스 스트로크 -> 지켜보기
import * as THREE from "three";
import * as P from "./physics.js";
import * as W from "./world.js";
import { useFilmTone } from "./look.js";
import * as R4 from "./rules4.js";
import * as SND from "./sound.js";
import { makeGlide } from "./glide.js";

const $ = (s) => document.querySelector(s);
const TEST = new URLSearchParams(location.search).has("test");

// ---------- 설정 ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem("bill4." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("bill4." + k, JSON.stringify(v)); } catch {} },
};
const cfg = {
  gain: store.get("gain", 1.0),        // 스트로크 감도 (1 = 마우스 1px에 큐 0.2mm)
  aim: store.get("aim", 1.0),          // 마우스 감도 (둘러보기, 겨냥, 눈높이)
  lock: store.get("lock", false),      // 스트로크 고정: 치는 동안 큐가 옆으로 안 흔들림
  vol: store.get("vol", 0.8),
  showTip: store.get("showTip", true),
  table: store.get("table", "중대"),
  ball: store.get("ball", 65.5),
};

function params() {
  const big = cfg.table === "대대";
  const R = cfg.ball / 2000;
  return P.makeParams({ L: big ? 2.844 : 2.448, W: big ? 1.422 : 1.224, cushionH: big ? 0.037 : 0.040, R, m: cfg.ball === 63 ? 0.227 : 0.255 });
}
let p = params();

// ---------- 메뉴 ----------
const sujiSel = [$("#suji1"), $("#suji2")];
for (const s of sujiSel) { for (const v of R4.SUJI) s.add(new Option(v, v)); s.value = 100; }
$("#suji1").value = store.get("suji1", 100); $("#suji2").value = store.get("suji2", 100);
$("#optTip").checked = cfg.showTip; $("#optTable").value = cfg.table; $("#optBall").value = String(cfg.ball);
$("#optGain").value = cfg.gain; $("#optAim").value = cfg.aim; $("#optLock").checked = cfg.lock; $("#optVol").value = cfg.vol; SND.setVolume(cfg.vol);
let menuMode = store.get("mode", "solo");
function syncMenu() {
  document.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === menuMode));
  $("#p2row").hidden = menuMode !== "duo";
}
document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { menuMode = b.dataset.mode; syncMenu(); }));
syncMenu();

// ---------- 렌더러와 장면 ----------
const canvas = $("#gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
let sharp = Math.min(devicePixelRatio, 2);   // 화면 점 하나를 몇 칸으로 그리는지
renderer.setPixelRatio(sharp);
renderer.setSize(innerWidth, innerHeight);
useFilmTone(renderer);
renderer.outputColorSpace = THREE.SRGBColorSpace;

let world;
try {
  world = await W.loadWorld(renderer, p, cfg.table === "대대").catch((e) => {
    if (cfg.table !== "대대") throw e;   // 저장된 대대를 못 받으면 중대로라도 엶
    console.error(e); cfg.table = $("#optTable").value = "중대"; p = params(); return W.loadWorld(renderer, p, false);
  });
} catch (e) { $("#start").textContent = "방을 못 불러왔어요. 새로고침해 주세요"; throw e; }
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.01, 40);
camera.rotation.order = "YXZ";
addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

const COLORS = ["#f4f1e8", "#f0bf2a", "#c41e1a", "#c41e1a"];
let balls = [], ballMesh = [];
function makeBalls() {
  ballMesh.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.userData.tex.dispose(); });
  ballMesh = COLORS.map((c, i) => { const m = W.buildBall(c, p.R, i); m.quaternion.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0)); world.scene.add(m); return m; });
}
makeBalls();

// 큐
let cueIdx = 0, cueSpec = W.CUES[0], cueMesh = null;
function holdCue(i) {
  cueIdx = i; cueSpec = W.CUES[i];
  if (cueMesh) world.scene.remove(cueMesh);
  cueMesh = W.buildCue(i); cueMesh.visible = false; world.scene.add(cueMesh);
  world.cueMeshes.forEach((c, k) => (c.visible = k !== i));
}
holdCue(store.get("cue", 0));
const hand = W.buildHand(); hand.visible = false; world.scene.add(hand);
const glide = makeGlide(camera);

// 초크: 팁 면을 32x32 칸으로, 칸마다 묻은 정도 0..1
const tipCov = new Float32Array(32 * 32).fill(0.75);
const tipCells = [];
for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const x = (i + 0.5) / 16 - 1, y = (j + 0.5) / 16 - 1; if (x * x + y * y <= 1) tipCells.push([j * 32 + i, x, y]); }
// 공에 닿는 팁 자리: 팁 끝은 반지름 약 9.5mm(10원 동전) 둥근 면이라 당점이 가장자리로 갈수록 팁 가장자리가 닿음
// 초크 그림은 팁을 앞에서 본 모양: 오른쪽 당점(a>0)은 그림 오른쪽, 위 당점(b>0)은 그림 아래
const TIP_R = 0.010; // 팁 끝 둥근 면 반지름(10원 동전쯤)
function tipSpot(a, b) { const k = (TIP_R / (cueSpec.tip / 2)) / (1 + TIP_R / p.R); return [a * k, b * k]; }
function tipMuAt(a, b) {
  const [sx, sy] = tipSpot(a, b);
  let s = 0, n = 0; for (const [k, x, y] of tipCells) if (Math.hypot(x - sx, y - sy) < 0.3) { s += tipCov[k]; n++; }
  // 초크가 꽉 차면 0.66(Dr. Dave: 닿는 점 0.55R까지 안 빡), 없으면 0.25. 조금만 묻어도 빨리 회복되게 제곱근(설계값)
  return (0.25 + 0.41 * Math.sqrt(n ? s / n : 0)) * (cueSpec.worn ? 0.9 : 1);
}
function wearTip(speed, a, b) {
  const [sx, sy] = tipSpot(a, b);
  for (const [k, x, y] of tipCells) if (Math.hypot(x - sx, y - sy) < 0.35) tipCov[k] *= Math.max(0.55, 0.82 - 0.025 * speed);
}

// ---------- 게임 상태 ----------
let game = null, mode = "menu", sim = null, simT = 0, shotInfo = null, banking = null;
let swapping = false;   // 당구대를 불러오는 동안은 메뉴를 못 닫음
const me = { x: -2.1, z: 0.9, yaw: -Math.PI / 2 + 0.35, pitch: -0.35, eye: 1.62 };
const st = { phi: 0, a: 0, b: 0, elevUser: 0, eyeH: 0.22, headYaw: 0, headPitch: 0, rest: false, lean: 0 };
const stroke = { on: false, s: 0, dl: 0, hist: [], hit: false, hitT: 0, hitS: 0, u: 0 };
const keys = new Set();
let msgTimer = 0;
function say(t, sec = 2.6) { const m = $("#msg"); m.textContent = t; m.hidden = !t; msgTimer = sec; }

function myBall() { return game ? game.players[game.turn].ball : 0; }

function placeBalls(pos) {
  balls = pos.map((xy, i) => P.newBall(i, xy[0], xy[1], p));
  syncMeshes(balls);
}
function syncMeshes(bs) { bs.forEach((b, i) => { ballMesh[i].visible = b.s !== -1; if (b.s !== -1) ballMesh[i].position.copy(W.toThree(b.r)); }); }

// ---------- 점수판 ----------
function drawBoard() {
  const { canvas: c, tex } = world.board, g = c.getContext("2d");
  g.fillStyle = "#050607"; g.fillRect(0, 0, 1024, 512);
  if (!game) { g.fillStyle = "#3d6"; g.font = "bold 64px monospace"; g.fillText("BILLIARD", 330, 280); tex.needsUpdate = true; return; }
  const rows = game.players;
  rows.forEach((pl, i) => {
    const y = 60 + i * 220, on = game.turn === i && !game.over;
    g.fillStyle = on ? "#16211a" : "#0b0d0e"; g.fillRect(24, y, 976, 196);
    g.fillStyle = i === 0 ? "#f4f1e8" : "#f0bf2a"; g.beginPath(); g.arc(90, y + 98, 34, 0, 7); g.fill();
    g.fillStyle = on ? "#7dffa0" : "#4f7d5b"; g.font = "bold 46px 'Pretendard Variable', sans-serif";
    g.fillText(pl.name, 150, y + 80);
    g.font = "32px 'Pretendard Variable', sans-serif"; g.fillStyle = "#6a8f76";
    g.fillText(game.mode === "solo" ? `득점 ${pl.points}  이닝 ${pl.innings}` : `수지 ${pl.suji}  이닝 ${pl.innings}`, 150, y + 140);
    g.font = "bold 150px monospace"; g.fillStyle = pl.finishing ? "#ff6a5a" : (on ? "#9dffb8" : "#4f7d5b");
    const t = game.mode === "solo" && !pl.finishing ? String(pl.left) : (pl.finishing ? "3C" : String(pl.left));
    g.textAlign = "right"; g.fillText(t, 980, y + 150); g.textAlign = "left";
  });
  if (game.mode === "solo") { g.fillStyle = "#4f7d5b"; g.font = "30px 'Pretendard Variable', sans-serif"; g.fillText("혼자 연습", 40, 330); }
  tex.needsUpdate = true;
}

function hud() {
  if (!game) return;
  const pl = game.players[game.turn];
  $("#turn").textContent = game.over ? `${game.players[game.winner].name} 승리` :
    `${pl.name}, ${R4.BALL_NAME[pl.ball]}, ${pl.finishing ? "마무리 쓰리쿠션" : pl.left + "점 남음"}`;
}

// ---------- 설정 바꾸기 ----------
function dropShot() { sim = null; stroke.on = false; stroke.hit = false; SND.rolling(0, 0.8); }
async function readCfg() {
  const t = $("#optTable").value, bl = +$("#optBall").value;
  cfg.showTip = $("#optTip").checked; cfg.gain = +$("#optGain").value; cfg.aim = +$("#optAim").value; cfg.lock = $("#optLock").checked; cfg.vol = +$("#optVol").value; SND.setVolume(cfg.vol);
  const newTable = t !== cfg.table, newBall = bl !== cfg.ball;
  const before = { table: cfg.table, ball: cfg.ball };
  cfg.table = t; cfg.ball = bl; $("#start").textContent = "새 게임";
  for (const k of ["showTip", "gain", "aim", "lock", "vol", "table", "ball"]) store.set(k, cfg[k]);
  if (!newTable && !newBall) return true;
  const next = params();
  if (newTable) {
    const old = world, buttons = [$("#start"), $("#resume"), $("#calib")];
    buttons.forEach((b) => (b.disabled = true)); swapping = true; $("#start").textContent = "당구대를 바꾸는 중";
    try { world = await W.loadWorld(renderer, next, t === "대대"); }
    catch (e) {
      console.error(e); Object.assign(cfg, before); store.set("table", cfg.table); store.set("ball", cfg.ball);
      $("#optTable").value = cfg.table; $("#optBall").value = String(cfg.ball);
      $("#start").textContent = `${t}를 못 불러왔어요. ${cfg.table}로 새 게임`; return false;
    } finally { swapping = false; buttons.forEach((b) => (b.disabled = false)); }
    $("#start").textContent = "새 게임"; old.dispose(); world.scene.add(hand); holdCue(cueIdx);
  }
  p = next; dropShot(); makeBalls(); drawBoard();
  if (banking) startBanking(); else placeBalls(R4.opening(p, 0));
  if (game && mode !== "calib") { stand(true); if (!banking) say("대나 공을 바꿔서 공을 처음 자리에 다시 놓았어요", 4); }
  return true;
}

$("#start").addEventListener("click", async () => {
  if (!(await readCfg())) return;
  store.set("mode", menuMode); store.set("suji1", +$("#suji1").value); store.set("suji2", +$("#suji2").value);
  const names = menuMode === "solo" ? ["연습"] : ["1번", "2번"];
  game = R4.newGame(menuMode, names.map((n, i) => ({ name: n, suji: +sujiSel[i].value })));
  dropShot(); banking = null; stand(true);
  const begin = () => { if (menuMode === "duo") startBanking(); else { placeBalls(R4.opening(p, 0)); say("공 가까이 가서 Space로 엎드려요", 4); } };
  drawBoard(); hud(); closeMenu();
  // 처음 한 번은 힘부터 맞춤 (가속을 끈 날 값은 마우스, 패드마다 크기가 달라서)
  if (store.get("calib", 0) || TEST) begin(); else startCalib(() => setTimeout(begin, 1500));
});
$("#calib").addEventListener("click", async () => { if (await readCfg()) { closeMenu(); startCalib(mode === "calib" ? calib.after : null); } });
$("#resume").addEventListener("click", async () => { if (await readCfg()) closeMenu(); });
function openMenu() { mode = mode === "menu" ? "menu" : mode; $("#menu").hidden = false; $("#resume").hidden = !game; canvas.style.cursor = ""; if (document.pointerLockElement) document.exitPointerLock(); }
function closeMenu() { $("#menu").hidden = true; canvas.style.cursor = "none"; lock(); }
// 마우스 포인터를 숨기고 화면이 마우스를 따라 돌게. 잠금이 안 걸렸으면 다음 클릭이나 키에서 다시 걺
// 운영체제 가속(포인터 정확도 향상)을 끈 날 값으로 받음: 손을 두 배 빨리 밀면 힘도 두 배. 브라우저가 못 하면 보통 잠금
function lock() {
  if (TEST || document.pointerLockElement === canvas || !$("#menu").hidden) return;
  const plain = () => { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} };
  try { const r = canvas.requestPointerLock({ unadjustedMovement: true }); if (r?.catch) r.catch(plain); else if (!r) setTimeout(() => { if (!document.pointerLockElement) plain(); }, 50); } catch { plain(); }
}
document.addEventListener("pointerlockchange", () => { if (!document.pointerLockElement && !TEST && mode !== "chalk" && mode !== "calib") openMenu(); });

// ---------- 힘 맞추기: 평소 보통 힘으로 세 번 밀면 그 속도를 큐 2.5 m/s(공 약 3 m/s)로 ----------
const CALIB_CUE = 2.5, CALIB_N = 3;
const calib = { down: false, y: 0, hist: [], peak: 0, got: [], after: null };
function startCalib(after) {
  Object.assign(calib, { down: false, y: 0, hist: [], peak: 0, got: [], after });
  mode = "calib"; cueMesh.visible = false;
  say(`힘부터 맞춰요. 왼쪽 단추를 누른 채 평소 보통 힘으로 당겼다 밀어요 (0/${CALIB_N})`, 999);
}
function calibMove(dy, now) {
  if (!calib.down) return;
  calib.y += dy;
  calib.hist.push({ t: now, y: calib.y }); if (calib.hist.length > 40) calib.hist.shift();
  calib.peak = Math.max(calib.peak, -recentRate(calib.hist, "y", true));
}
function calibUp() {
  calib.down = false;
  if (calib.peak < 300) return say(`조금 더 빠르게 밀어요 (${calib.got.length}/${CALIB_N})`, 999);
  calib.got.push(calib.peak);
  if (calib.got.length < CALIB_N) return say(`좋아요, 한 번 더 같은 힘으로 (${calib.got.length}/${CALIB_N})`, 999);
  const med = calib.got.slice().sort((a, b) => a - b)[1];
  cfg.gain = Math.max(0.1, Math.min(6, CALIB_CUE / (0.0002 * med)));
  store.set("gain", cfg.gain); store.set("calib", Math.round(med)); $("#optGain").value = cfg.gain;
  mode = "walk";
  say(`힘을 맞췄어요. 지금처럼 밀면 보통 힘이에요 (스트로크 감도 ${cfg.gain.toFixed(2)})`, 4);
  calib.after?.();
}

// ---------- 뱅킹 (둘이 칠 때 선공 정하기) ----------
function startBanking() {
  banking = { who: 0, dist: [] };
  const q = p.L / 8;
  placeBalls([[-2 * q, 0.18], [-2 * q, -0.18], [99, 99], [99, 99]]);
  balls[1].s = balls[2].s = balls[3].s = -1; syncMeshes(balls);
  game.turn = 0;
  say("뱅킹: 1번이 흰 공을 앞 단쿠션에 맞혀 돌아오게 쳐요. 내 쪽 단쿠션에 더 가까이 서면 선공", 6);
}
function bankingDone() {
  const b = balls[banking.who];
  banking.dist[banking.who] = b.r[0] + p.xMax;
  if (banking.who === 0) {
    banking.who = 1; game.turn = 1;
    const q = p.L / 8;
    balls[0].s = -1; balls[1] = P.newBall(1, -2 * q, -0.18, p); syncMeshes(balls);
    say(`1번 ${(banking.dist[0] * 100).toFixed(0)}cm. 이제 2번이 노란 공으로`, 4);
    return;
  }
  const [d0, d1] = banking.dist;
  if (Math.abs(d0 - d1) < 0.005) { startBanking(); say("거리가 같아서 다시 해요. 1번이 흰 공으로", 5); return; }
  const win = d0 < d1 ? 0 : 1;
  // 이긴 사람이 선공, 선공은 흰 공
  game.players[win].ball = 0; game.players[1 - win].ball = 1;
  if (win === 1) game.players.reverse(), game.players.forEach((pl, i) => (pl.ball = i));
  game.turn = 0; banking = null;
  placeBalls(R4.opening(p, 0));
  say(`${game.players[0].name} 선공 (${(Math.min(d0, d1) * 100).toFixed(0)}cm 대 ${(Math.max(d0, d1) * 100).toFixed(0)}cm). 흰 공으로 쳐요`, 5);
  drawBoard(); hud();
}

// ---------- 서기, 걷기 ----------
const TABLE_HALF = () => [p.L / 2 + W.RAIL_W + 0.2, p.W / 2 + W.RAIL_W + 0.2];
function stand(reset) {
  mode = "walk"; stroke.on = false;
  if (reset) glide.stop();
  if (reset) Object.assign(me, { x: -p.L / 2 - 0.75, z: 0.55, yaw: -Math.PI / 2 + 0.5, pitch: -0.45 });
  else { // 엎드렸던 자리에서 일어남
    const back = 0.75, a = st.anchor || balls[myBall()].r;
    me.x = a[0] - Math.cos(st.phi) * back; me.z = -(a[1] - Math.sin(st.phi) * back);
    me.yaw = st.phi - Math.PI / 2; me.pitch = -0.6;
    pushOut();
    glide.bend(new THREE.Vector3(me.x, me.eye, me.z), cueMesh, hand);
  }
}
function pushOut() {
  for (const t of world.tables) {
    const [hx, hz] = TABLE_HALF(), dx = me.x - t.x, dz = me.z - t.z;
    if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
      if (hx - Math.abs(dx) < hz - Math.abs(dz)) me.x = t.x + Math.sign(dx || 1) * hx; else me.z = t.z + Math.sign(dz || 1) * hz;
    }
  }
  for (const b of world.blocks) {   // 의자, 계산대 같은 가구
    const hx = b.hx + 0.22, hz = b.hz + 0.22, dx = me.x - b.x, dz = me.z - b.z;
    if (Math.abs(dx) < hx && Math.abs(dz) < hz) { if (hx - Math.abs(dx) < hz - Math.abs(dz)) me.x = b.x + Math.sign(dx || 1) * hx; else me.z = b.z + Math.sign(dz || 1) * hz; }
  }
  me.x = Math.max(-W.ROOM.x / 2 + 0.3, Math.min(W.ROOM.x / 2 - 0.3, me.x));
  me.z = Math.max(-W.ROOM.z / 2 + 0.3, Math.min(W.ROOM.z / 2 - 0.3, me.z));
}
function walk(dt) {
  const sp = (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 0.6 : 1.4) * dt;
  let f = 0, s = 0;
  if (keys.has("KeyW")) f++; if (keys.has("KeyS")) f--; if (keys.has("KeyD")) s++; if (keys.has("KeyA")) s--;
  if (f || s) {
    const l = Math.hypot(f, s);
    me.x += (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * s) / l * sp;
    me.z += (-Math.cos(me.yaw) * f - Math.sin(me.yaw) * s) / l * sp;
    pushOut();
  }
  camera.position.set(me.x, me.eye, me.z);
  camera.rotation.set(me.pitch, me.yaw, 0);
}

// ---------- 엎드리기 ----------
function tryStance() {
  if (!game || game.over) return say(game?.over ? "Esc에서 새 게임을 골라요" : "");
  if (sim) return say("공이 다 멈추면 쳐요");
  const b = balls[myBall()];
  if (b.s === -1) return;
  const bx = b.r[0], bz = -b.r[1];
  const dx = bx - me.x, dz = bz - me.z, d = Math.hypot(dx, dz);
  if (d > 1.9) return say(`${R4.BALL_NAME[myBall()]} 가까이 가서 엎드려요`);
  st.phi = Math.atan2(-dz, dx); // 물리 좌표의 겨냥각
  st.anchor = b.r.slice();
  st.a = 0; st.b = 0; st.elevUser = 0; st.headYaw = st.headPitch = 0;
  mode = "aim";
  updateStance(true);
  glide.bend(W.toThree(b.r), cueMesh, hand);
  cueMesh.visible = true;
}

// 큐 길이 방향 단위벡터 (물리 좌표, 큐가 미는 쪽)
const dirOf = (phi, th) => [Math.cos(phi) * Math.cos(th), Math.sin(phi) * Math.cos(th), -Math.sin(th)];

// 큐가 레일과 다른 공을 넘으려면 필요한 최소 각
function minElev(phi, a, b) {
  const c = balls[myBall()].r, R = p.R;
  for (let th = 0; th < 1.35; th += 0.004) {
    const D = dirOf(phi, th), side = P.V.unit(P.V.cross(D, [0, 0, 1])), up = P.V.cross(side, D);
    const k = Math.sqrt(Math.max(1 - a * a - b * b, 0));
    const con = P.V.add(c, P.V.mul(P.V.add(P.V.add(P.V.mul(side, a), P.V.mul(up, b)), P.V.mul(D, -k)), R));
    let ok = true;
    for (let t = 0.012; t < 1.0 && ok; t += 0.012) {
      const q = P.V.sub(con, P.V.mul(D, t)), rc = cueSpec.tip / 2 + t * 0.0055;
      const u = Math.max(Math.abs(q[0]) - p.L / 2, Math.abs(q[1]) - p.W / 2);  // 쿠션 코끝 선 너머 거리
      if (u > 0 && u < W.RAIL_W + 0.03) {
        const top = u < 0.042 ? p.cushionH + (W.RAIL_TOP - p.cushionH) * u / 0.042 : W.RAIL_TOP;   // 쿠션 윗면은 코끝에서 틀까지 올라감
        if (q[2] - rc < top + 0.002) ok = false;
      }
      for (let i = 0; i < 4 && ok; i++) if (i !== myBall() && balls[i].s !== -1 && P.V.len(P.V.sub(q, balls[i].r)) < R + rc + 0.002) ok = false;
    }
    if (ok) return th;
  }
  return 1.35;
}

let stance = null;
function updateStance(force) {
  const c = balls[myBall()].r;
  st.a = Math.max(-0.95, Math.min(0.95, st.a)); st.b = Math.max(-0.95, Math.min(0.95, st.b));
  if (Math.hypot(st.a, st.b) > 0.95) { const k = 0.95 / Math.hypot(st.a, st.b); st.a *= k; st.b *= k; }
  const need = minElev(st.phi, st.a, st.b);
  const th = Math.max(need, st.elevUser);
  const D = dirOf(st.phi, th), side = P.V.unit(P.V.cross(D, [0, 0, 1])), up = P.V.cross(side, D);
  const k = Math.sqrt(Math.max(1 - st.a * st.a - st.b * st.b, 0));
  const contact = P.V.add(c, P.V.mul(P.V.add(P.V.add(P.V.mul(side, st.a), P.V.mul(up, st.b)), P.V.mul(D, -k)), p.R));
  const bridgeLen = th > 0.5 ? 0.12 : 0.17;
  const bridge = P.V.sub(contact, P.V.mul(D, bridgeLen));
  // 손이 닿는지: 뒷손(팁에서 1.15m)이 틀 안으로 얼마나 들어가나
  const grip = P.V.sub(contact, P.V.mul([Math.cos(st.phi), Math.sin(st.phi), 0], 1.15));
  const ox = p.L / 2 + W.RAIL_W, oy = p.W / 2 + W.RAIL_W;
  const inside = Math.min(ox - Math.abs(grip[0]), oy - Math.abs(grip[1]));
  st.lean = inside; st.rest = inside > 0.38;
  const onRail = Math.abs(bridge[0]) > p.L / 2 || Math.abs(bridge[1]) > p.W / 2;
  stance = { th, need, D, side, up, contact, bridge, bridgeLen, onRail };
}

function stanceCamera() {
  const c = balls[myBall()].r, d = [Math.cos(st.phi), Math.sin(st.phi)];
  const back = 0.44 + st.eyeH * 0.4;
  // 끝까지 숙이면 턱이 큐에 닿아 눈이 큐 3cm 위. 큐를 들면 턱도 큐를 따라 올라감
  const cueZ = stance.contact[2] + Math.tan(stance.th) * (back - p.R);
  // 맛세이처럼 큐를 세우면(17도에서 40도 사이) 일어서서 머리를 큐 왼쪽으로 비키고 공을 내려다봄. 안 비키면 눈이 큐 속에 들어감
  const steep = THREE.MathUtils.smoothstep(stance.th, 0.3, 0.7), aside = 0.2 * steep;
  const eyeH = Math.max(st.eyeH, THREE.MathUtils.lerp(cueZ + 0.03, Math.min(cueZ + 0.03, 0.72), steep));
  const ex = c[0] - d[0] * back - d[1] * aside, ey = c[1] - d[1] * back + d[0] * aside;
  camera.position.copy(W.toThree([ex, ey, eyeH]));
  const look = 1.0 - 0.75 * steep;   // 공보다 이만큼 앞을 봄
  const pitch = -Math.atan2(eyeH - p.R, back + look), turn = -Math.atan2(aside, back + look);
  camera.rotation.set(pitch + st.headPitch, 0, 0);
  // three의 yaw: 물리 각 phi는 +x에서 시계 반대(위에서 볼 때). 카메라는 -z를 보므로 -pi/2 보정
  camera.rotation.y = st.phi - Math.PI / 2 + st.headYaw + turn;
}

// 브리지 손: 큐가 지나는 자리(브리지 점)에 홈이 오게. 천이나 레일 위에 손바닥
function placeHand() {
  if (!stance) return;
  const b = stance.bridge, cueR = cueSpec.tip / 2 + stance.bridgeLen * 0.0055;
  const groove = [b[0], b[1], b[2] - cueR];
  hand.visible = !st.rest;
  hand.position.copy(W.toThree(groove));
  hand.rotation.set(0, st.phi, 0);
  // 손바닥은 천(또는 레일 윗면) 높이에 닿게, 큐가 높으면 손을 세운 것처럼 같이 올림
  const floorZ = stance.onRail ? W.RAIL_TOP : 0;
  hand.scale.set(1, Math.max(0.7, Math.min(2.4, (groove[2] - floorZ) / 0.03)), 1);
  hand.position.y = W.CLOTH_Y + floorZ + 0.03 * hand.scale.y;
}
function placeCue(tipPos, D) {
  const back = W.toThree(P.V.sub(tipPos, D)).sub(W.toThree(tipPos)).normalize();
  cueMesh.position.copy(W.toThree(tipPos));
  cueMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), back);
}

function rotZ(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; }

// 스트로크 중 큐: 브리지를 받침점으로 뒷손이 옆으로 움직인 만큼 돎
function cueNow() {
  const D2 = rotZ(stance.D, stroke.dl);
  const tip = P.V.add(stance.bridge, P.V.mul(D2, stance.bridgeLen - 0.004 - stroke.s));
  return { D2, tip };
}

// 팁 선과 수구가 처음 만나는 점
function rayHit(o, D, c, R) {
  const oc = P.V.sub(o, c), bq = P.V.dot(oc, D), cq = P.V.dot(oc, oc) - R * R, disc = bq * bq - cq;
  if (disc < 0) return null;
  return -bq - Math.sqrt(disc);
}

function strokeUpdate() {
  const { D2, tip } = cueNow();
  placeCue(tip, D2);
  if (stroke.hit || !stroke.on) return;
  const c = balls[myBall()].r;
  const t = rayHit(stance.bridge, D2, c, p.R);
  const along = stance.bridgeLen - 0.004 - stroke.s;
  if (t == null) { if (along > stance.bridgeLen + p.R * 2) { stroke.on = false; say("큐가 공을 비껴갔어요"); } return; }
  if (along >= t) { stroke.s += along - t; shoot(D2, t); }
}

// 최근 30ms 동안 key 값이 변한 빠르기(초당). 마우스가 멈춘 틈에는 기록이 없어서, 당겼다 멈췄다 밀면 첫 기록 간격에
// 멈춘 시간이 통째로 들어가 힘이 몇 분의 일로 줄었음(11-26). 움직이는 동안 기록 간격은 화면 빠르기와 같으므로
// 한 칸을 최근 간격 가운데값의 두 배까지만 셈(화면이 느려 간격이 고르게 벌어진 건 그대로 둠)
// oneWay: 미는 방향이 바뀐 곳(당기던 기록)에서 멈춤. 밀기 시작하자마자 맞으면 당기던 움직임이 빼져 힘이 줄던 것 막음
function recentRate(h, key, oneWay) {
  const n = h.length; if (n < 2) return 0;
  const gaps = []; for (let k = Math.max(1, n - 10); k < n; k++) gaps.push(h[k].t - h[k - 1].t);
  const cap = 2 * Math.max(1, gaps.sort((a, b) => a - b)[gaps.length >> 1]);
  let d = 0, dt = 0, sign = 0;
  for (let k = n - 1; k > 0 && dt < 30; k--) {
    const step = (h[k][key] ?? 0) - (h[k - 1][key] ?? 0);
    if (oneWay) { if (!sign) sign = Math.sign(step); else if (Math.sign(step) !== sign) break; }
    d += step; dt += Math.min(h[k].t - h[k - 1].t, cap);
  }
  return dt > 0.5 ? d / (dt / 1000) : 0;
}
const strokeSpeed = () => -recentRate(stroke.hist, "s", true);

// 맞는 순간 큐 속도가 큐 축에서 옆으로 벌어진 각. 마우스가 옆으로 흔들린 만큼 + 자세가 불안할수록 커지는 몸 떨림
function strokePsi(speed, th) {
  const lat = -recentRate(stroke.hist, "dl") * stance.bridgeLen;   // 팁이 옆으로 가는 속도
  // 떨림 표준편차(도, 설계값): 기본 0.25, 레일 브리지 +0.3, 레스트 +0.5, 큐를 많이 들면 +0.3, 몸을 멀리 뻗으면 최대 +0.4, 브리지가 길면 +0.2
  const sd = 0.25 + (stance.onRail ? 0.3 : 0) + (st.rest ? 0.5 : 0) + (th > 0.2 ? 0.3 : 0) + Math.max(0, Math.min(0.4, (st.lean - 0.25) * 3)) + (stance.bridgeLen > 0.25 ? 0.2 : 0);
  let g = 0; for (let i = 0; i < 6; i++) g += Math.random(); g = (g - 3) / 0.707;
  return Math.atan2(lat, Math.max(speed, 0.05)) + g * sd * Math.PI / 180;
}

function shoot(D2, t) {
  stroke.hit = true; stroke.hitT = performance.now();
  const c = balls[myBall()].r;
  const pt = P.V.add(stance.bridge, P.V.mul(D2, t));
  const n = P.V.mul(P.V.sub(pt, c), 1 / p.R);              // 공 중심에서 닿은 점
  const side = P.V.unit(P.V.cross(D2, [0, 0, 1])), up = P.V.cross(side, D2);
  const a = P.V.dot(n, side), b = P.V.dot(n, up);
  const speed = Math.max(0, Math.min(8, strokeSpeed()));
  if (speed < 0.05) { stroke.hit = false; return; }
  const yaw = Math.atan2(D2[1], D2[0]), th = Math.asin(-D2[2]);
  const tipMu = tipMuAt(a, b);
  const ball = balls[myBall()];
  const psi = strokePsi(speed, th);
  const r = P.strike(ball, { speed, yaw, elev: th, a, b, M: cueSpec.M, endRatio: cueSpec.endRatio, eta: 0.87, tipMu, tipR: TIP_R, psi }, p);
  stroke.hitS = stroke.s; stroke.u = Math.max(0, speed - (p.m / cueSpec.M) * r.vb);
  wearTip(speed, a, b);
  // 공 표면에 초크 자국 (공이 돌아가 있는 만큼 거꾸로 돌려 공 기준 좌표로)
  const local = W.toThree(n).sub(new THREE.Vector3(0, W.CLOTH_Y, 0)).normalize().applyQuaternion(ballMesh[myBall()].quaternion.clone().invert());
  W.chalkMark(ballMesh[myBall()], local);
  sim = P.simulate(balls.map((o) => ({ ...o, r: o.r.slice(), v: o.v.slice(), w: o.w.slice() })), p, 200);
  simT = 0;
  shotInfo = { cue: myBall(), speed, a, b, th, miscue: r.miscue, foul: null };
  if (r.miscue === true) say("삑! 미스큐", 2);
  const tv = 0.25 + Math.min(1, speed / 4) ** 0.7;
  if (r.miscue === true) SND.play("miscue", tv, 0, 0.95 + Math.random() * 0.1);
  else if (r.miscue) SND.play("miscue", tv * 0.45, 0, 0.8 + Math.random() * 0.1);   // 팁이 살짝 미끄러진 소리
  else SND.play(speed > 2.5 ? "tip_hard" : "tip_soft", tv, 0, 0.95 + Math.random() * 0.1);
  evIdx = 0;
  lastShot = { speed, a, b, th: th * 180 / Math.PI, tipMu, psi: psi * 180 / Math.PI, need: r.need, miscue: r.miscue, vb: r.vb, hist: TEST ? stroke.hist.slice(-6).map((h) => [+h.t.toFixed(1), +h.s.toFixed(4)]) : undefined };
}
let lastShot = null, evIdx = 0;
// 공 자리에서 나는 소리: 눈 기준 좌우로 나누고 멀수록 작게
const earV = new THREE.Vector3();
function playAt(name, vol, r, rate) {
  earV.copy(W.toThree(r)).applyMatrix4(camera.matrixWorldInverse);
  const d = earV.length();
  SND.play(name, vol / (1 + d * 0.5), earV.x / (Math.abs(earV.z) + 0.4), rate * (0.96 + Math.random() * 0.08));
}

// 친 뒤에도 큐가 계속 나가다 수구에 다시 닿으면 투터치
function followCheck() {
  if (!stroke.hit || !sim || shotInfo.foul) return;
  const dt = (performance.now() - stroke.hitT) / 1000;
  if (dt > 0.4) return;
  const bs = P.stateAt(sim, Math.min(dt, sim.tEnd), p)[shotInfo.cue];
  const { D2, tip } = cueNow();
  if (P.V.len(P.V.sub(tip, bs.r)) < p.R * 0.98 && dt > 0.004) { shotInfo.foul = "투터치(큐가 두 번 닿았어요)"; }
}

// ---------- 공 굴리기 ----------
const tmpQ = new THREE.Quaternion(), axis = new THREE.Vector3();
function rollBalls(dt) {
  simT += dt;
  const bs = P.stateAt(sim, Math.min(simT, sim.tEnd), p);
  bs.forEach((b, i) => {
    if (b.s === -1) { ballMesh[i].visible = false; return; }
    ballMesh[i].visible = true;
    ballMesh[i].position.copy(W.toThree(b.r));
    const w = b.w, wl = Math.hypot(w[0], w[1], w[2]);
    if (wl > 1e-6) { axis.set(w[0], w[2], -w[1]).normalize(); tmpQ.setFromAxisAngle(axis, wl * dt); ballMesh[i].quaternion.premultiply(tmpQ); }
  });
  // 이번 틀 동안 일어난 부딪침 소리
  const evs = sim.events;
  for (; evIdx < evs.length && evs[evIdx].t <= simT; evIdx++) {
    const e = evs[evIdx], r = bs[e.i].r;
    if (e.type === "bb") playAt(e.vn > 1.2 ? "click_hard" : "click_soft", 0.08 + Math.min(1, e.vn / 3) ** 0.8, r, 1);
    else if (e.type === "bc") playAt("cushion", 0.05 + Math.min(1, e.vn / 2.5) ** 0.8, r, 1);
    else if (e.type === "land") playAt("cushion", 0.35, r, 0.7);
  }
  let rs = 0; for (const b of bs) if (b.s === P.SLIDE || b.s === P.ROLL) rs += Math.hypot(b.v[0], b.v[1]);
  SND.rolling(Math.min(1, rs / 2) * 0.45, 0.8 + 0.35 * Math.min(1, rs / 2));
  if (simT > sim.tEnd + 0.4) { shotOver(bs); }
}

function shotOver(bs) {
  const evs = sim.events;
  balls = bs.map((b) => ({ ...b, v: [0, 0, 0], w: [0, 0, 0], s: b.s === -1 ? -1 : P.STOP }));
  dropShot();
  if (banking) { bankingDone(); if (mode !== "walk") stand(false); return; }
  const res = R4.judge(shotInfo.cue, evs, shotInfo.foul);
  const out = R4.apply(game, res);
  // 대 밖으로 나간 공은 초구 자리로
  const open = R4.opening(p, 0);
  balls.forEach((b, i) => {
    if (b.s !== -1) return;
    let [x, y] = open[i];
    for (let k = 0; k < 40; k++) {
      if (balls.every((o, j) => j === i || o.s === -1 || Math.hypot(o.r[0] - x, o.r[1] - y) > 2 * p.R + 0.002)) break;
      x += (k % 2 ? -1 : 1) * (k + 1) * 2.2 * p.R;
    }
    balls[i] = P.newBall(i, x, y, p);
  });
  syncMeshes(balls);
  shotLog.push({ ...lastShot, ...res, msg: out.msg, events: evs.length });
  say(out.msg, 3.5);
  drawBoard(); hud();
  // 친 사람은 엎드렸던 자리에서 일어나 다음 공으로 걸어감
  if (mode !== "walk") stand(false);
  if (!out.keep && game.mode === "duo" && !game.over) say(`${out.msg}  이제 ${game.players[game.turn].name} 차례`, 4);
}
const shotLog = [];

// ---------- 초크 ----------
const ck = $("#chalk"), ckg = ck.getContext("2d");
const chalkSt = { down: false, x: 0, y: 0, ang: 0, lastAng: null, turn: 0 };
function openChalk() {
  if (sim) return say("공이 멈춘 뒤에 칠해요");
  chalkSt.lying = mode === "aim";
  mode = "chalk"; $("#chalkWrap").hidden = false; cueMesh.visible = false;
  chalkSt.x = 0.2; chalkSt.y = -1.15; chalkSt.turn = 0; chalkSt.lastAng = null;
  drawChalk();
}
function closeChalk() { $("#chalkWrap").hidden = true; if (chalkSt.lying) stand(false); else mode = "walk"; say(`초크 ${Math.round(tipCoverage() * 100)}% 묻음`); }
function tipCoverage() { let s = 0; for (const [k] of tipCells) s += tipCov[k]; return s / tipCells.length; }
function chalkMove(dx, dy) {
  chalkSt.x = Math.max(-2.2, Math.min(2.2, chalkSt.x + dx / 90)); chalkSt.y = Math.max(-2.2, Math.min(2.2, chalkSt.y + dy / 90));
  if (chalkSt.down) {
    const ang = Math.atan2(chalkSt.y, chalkSt.x);
    if (chalkSt.lastAng != null) { let d = ang - chalkSt.lastAng; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; chalkSt.turn = chalkSt.turn * 0.97 + d; }
    chalkSt.lastAng = ang;
    const caking = Math.min(Math.abs(chalkSt.turn) / 6, 0.7);  // 돌려 비비면 떡져서 덜 묻음
    const amt = Math.hypot(dx, dy) / 90 * 0.9 * (1 - caking);
    for (const [k, x, y] of tipCells) {
      const d = Math.hypot(x - chalkSt.x, y - chalkSt.y);
      if (d < 0.75) tipCov[k] = Math.min(1, tipCov[k] + amt * (1 - d / 0.75));
    }
    if (Math.hypot(chalkSt.x, chalkSt.y) < 1.4 && amt > 0.003) SND.chalk(Math.min(1, amt * 25));
  } else chalkSt.lastAng = null;
  drawChalk();
}
function drawChalk() {
  const w = ck.width, h = ck.height, cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.3;
  ckg.clearRect(0, 0, w, h);
  // 페룰
  ckg.fillStyle = "#e9e5da"; ckg.beginPath(); ckg.arc(cx, cy, r * 1.04, 0, 7); ckg.fill();
  // 팁 가죽 + 초크. 가장자리 칸은 넉넉히 칠하고 둥글게 오려 계단이 안 보이게
  ckg.save(); ckg.beginPath(); ckg.arc(cx, cy, r, 0, 7); ckg.clip();
  for (const [k, x, y] of tipCells) {
    const c = tipCov[k], half = x * x + y * y > 0.8 ? r / 8 : r / 32;
    ckg.fillStyle = `rgb(${Math.round(120 - 80 * c)},${Math.round(84 + 10 * c)},${Math.round(60 + 110 * c)})`;
    ckg.fillRect(cx + x * r - half, cy + y * r - half, half * 2 + 1, half * 2 + 1);
  }
  ckg.restore();
  ckg.strokeStyle = "rgba(0,0,0,.35)"; ckg.lineWidth = 2; ckg.beginPath(); ckg.arc(cx, cy, r, 0, 7); ckg.stroke();
  // 초크 덩어리 (손에 쥔 쪽에서 본 모양)
  const qx = cx + chalkSt.x * r, qy = cy + chalkSt.y * r, s = r * 0.85;
  ckg.save(); ckg.translate(qx, qy); ckg.rotate(0.15);
  ckg.fillStyle = chalkSt.down ? "rgba(46,96,170,.92)" : "rgba(46,96,170,.6)"; ckg.fillRect(-s / 2, -s / 2, s, s);
  ckg.fillStyle = "rgba(255,255,255,.18)"; ckg.fillRect(-s / 2, -s / 2, s, s * 0.18);
  ckg.restore();
}
ck.width = 520; ck.height = 520;

// ---------- 입력 ----------
function onMove(dx, dy, t = performance.now()) {
  if (mode === "walk") { me.yaw -= dx * 0.0014 * cfg.aim; me.pitch = Math.max(-1.45, Math.min(1.2, me.pitch - dy * 0.0014 * cfg.aim)); return; }
  if (mode === "chalk") return chalkMove(dx, dy);
  if (mode === "calib") return calibMove(dy, t);
  if (mode === "aim" || mode === "roll") {
    if (stroke.on && !stroke.hit && mode === "aim") {
      const g = 0.0002 * cfg.gain;
      stroke.s = Math.min(0.32, stroke.s + dy * g);
      if (!cfg.lock) stroke.dl += dx * g / 0.95 * (st.rest ? 1.8 : 1);
      stroke.hist.push({ t, s: stroke.s, dl: stroke.dl }); if (stroke.hist.length > 40) stroke.hist.shift();
      strokeUpdate();
      return;
    }
    if (stroke.on && stroke.hit) {
      // 친 뒤 큐는 공에 운동량을 넘겨 느려진 속도(stroke.u)에서 출발해 브리지 손에 잡혀 점점 멈춤(0.12초 시간 상수, 4m/s로 치면 약 15cm 더 나감)
      // 손이 더 밀어도 그보다 앞으로는 못 감
      const t = (performance.now() - stroke.hitT) / 1000, want = stroke.s + dy * 0.0002 * cfg.gain;
      stroke.s = Math.max(-0.22, Math.min(0.32, Math.max(want, stroke.hitS - stroke.u * 0.12 * (1 - Math.exp(-t / 0.12)))));
      return;
    }
    if (rmb || mode === "roll") { st.headYaw -= dx * 0.0013 * cfg.aim; st.headPitch = Math.max(-0.9, Math.min(0.9, st.headPitch - dy * 0.0013 * cfg.aim)); return; }
    const fine = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 0.1 : 1;
    st.phi -= dx * 0.0005 * fine * cfg.aim;
    st.eyeH = Math.max(0.04, Math.min(0.75, st.eyeH - dy * 0.0006 * cfg.aim));
    updateStance();
  }
}
let rmb = false;
addEventListener("mousemove", (e) => { if (document.pointerLockElement === canvas || TEST || ($("#menu").hidden && mode !== "menu")) onMove(e.movementX, e.movementY); });
addEventListener("mousedown", (e) => {
  SND.unlock();
  lock();
  if (!$("#menu").hidden) return;
  if (e.button === 2) { rmb = true; return; }
  if (e.button !== 0) return;
  if (mode === "chalk") { chalkSt.down = true; return; }
  if (mode === "calib") { Object.assign(calib, { down: true, y: 0, hist: [{ t: performance.now(), y: 0 }], peak: 0 }); return; }
  if (mode === "aim" && !sim) {
    if (st.rest && !stroke.on) say("손이 안 닿아 레스트를 대고 쳐요", 1.5);
    Object.assign(stroke, { on: true, s: 0, dl: 0, hist: [{ t: performance.now(), s: 0, dl: 0 }], hit: false });
    strokeUpdate();
  }
});
addEventListener("mouseup", (e) => {
  if (e.button === 2) { rmb = false; if (mode === "aim" && (st.headYaw || st.headPitch)) glide.headBack(cueMesh, hand); if (mode === "aim") st.headYaw = st.headPitch = 0; return; }
  if (e.button !== 0) return;
  if (mode === "chalk") { chalkSt.down = false; return; }
  if (mode === "calib") { if (calib.down) calibUp(); return; }
  if (stroke.on) { stroke.on = false; if (stroke.hit) mode = sim ? "roll" : mode; else { glide.cueBack(cueMesh, hand); stroke.s = 0; stroke.dl = 0; } }
});
addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("keydown", (e) => {
  SND.unlock();
  if (e.code !== "Escape") lock();
  if (!$("#menu").hidden) { if (e.code === "Escape" && game && !swapping) closeMenu(); return; }
  if (e.code === "Tab") { e.preventDefault(); $("#score").hidden = false; renderScore(); return; }
  keys.add(e.code);
  if (e.code === "Escape") { if (mode === "chalk") closeChalk(); else openMenu(); return; }
  if (e.code === "KeyH") { $("#help").hidden = !$("#help").hidden; return; }
  if (mode === "calib") return;
  if (e.code === "KeyX") { cfg.lock = !cfg.lock; store.set("lock", cfg.lock); $("#optLock").checked = cfg.lock; say(cfg.lock ? "스트로크 고정: 큐가 옆으로 안 흔들려요" : "스트로크 고정 풀림: 손이 흔들리면 큐도 흔들려요", 2); return; }
  if (e.code === "KeyC") { if (mode === "chalk") closeChalk(); else openChalk(); return; }
  if (e.code === "Space") {
    e.preventDefault();
    if (mode === "walk") tryStance(); else if (mode === "aim" || mode === "roll") { if (!stroke.on) stand(false); }
    return;
  }
  if (mode === "walk" && e.code === "KeyE") pickCue();
  if (mode === "aim" && !stroke.on) {
    const step = 0.00035 * (e.shiftKey ? 0.25 : 1);
    if (e.code === "KeyQ") { st.phi += step; updateStance(); }
    if (e.code === "KeyE") { st.phi -= step; updateStance(); }
  }
});
addEventListener("keyup", (e) => { keys.delete(e.code); if (e.code === "Tab") $("#score").hidden = true; });

function aimKeys(dt) {
  if (mode !== "aim" || stroke.on) return;
  const v = 0.55 * dt;
  let ch = false;
  if (keys.has("KeyW")) { st.b += v; ch = true; } if (keys.has("KeyS")) { st.b -= v; ch = true; }
  if (keys.has("KeyD")) { st.a += v; ch = true; } if (keys.has("KeyA")) { st.a -= v; ch = true; }
  if (keys.has("KeyR")) { st.elevUser = Math.min(1.35, Math.max(st.elevUser, stance.th) + 0.45 * dt); ch = true; }
  if (keys.has("KeyF")) { st.elevUser = Math.max(0, Math.min(st.elevUser, stance.th) - 0.45 * dt); ch = true; }
  if (ch) updateStance();
}

const ray = new THREE.Raycaster();
function pickCue() {
  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = ray.intersectObjects(world.cueMeshes, true);
  if (!hits.length || hits[0].distance > 2.2) return say("큐걸이 앞에서 큐를 보고 E");
  let o = hits[0].object; while (o && o.userData.cueIndex == null) o = o.parent;
  if (!o) return;
  holdCue(o.userData.cueIndex); store.set("cue", cueIdx);
  say(`${cueSpec.name}를 들었어요 (${Math.round(cueSpec.M * 1000)}g, 팁 ${cueSpec.tip * 1000}mm ${cueSpec.hard})`, 3);
}

function renderScore() {
  if (!game) return;
  $("#scoreBody").innerHTML = game.players.map((pl) => `<tr><td>${pl.name}</td><td>${R4.BALL_NAME[pl.ball]}</td><td>${pl.suji}</td><td>${pl.finishing ? "마무리" : pl.left}</td><td>${pl.points}</td><td>${pl.innings}</td><td>${pl.high}</td><td>${pl.fouls}</td></tr>`).join("");
  $("#scoreLog").textContent = game.log.slice(-6).map((l) => `${l.who}: ${l.msg}`).join("\n");
}

// 당점 그림
const tipC = $("#tip"), tg = tipC.getContext("2d");
function drawTip() {
  const show = cfg.showTip && (mode === "aim");
  tipC.hidden = !show; if (!show) return;
  const s = tipC.width, c = s / 2, r = s * 0.42;
  tg.clearRect(0, 0, s, s);
  tg.fillStyle = COLORS[myBall()]; tg.beginPath(); tg.arc(c, c, r, 0, 7); tg.fill();
  tg.strokeStyle = "rgba(0,0,0,.2)"; tg.beginPath(); tg.moveTo(c - r, c); tg.lineTo(c + r, c); tg.moveTo(c, c - r); tg.lineTo(c, c + r); tg.stroke();
  const tr = cueSpec.tip / 2 / p.R * r;
  tg.fillStyle = "rgba(43,95,168,.9)"; tg.beginPath(); tg.arc(c + st.a * r, c - st.b * r, tr, 0, 7); tg.fill();
  tg.fillStyle = "#ddd"; tg.font = "12px Pretendard Variable, sans-serif"; tg.textAlign = "center";
  tg.fillText(`큐 ${(stance.th * 180 / Math.PI).toFixed(0)}°${st.rest ? "  레스트" : ""}`, c, s - 4);
}

// ---------- 루프 ----------
// 초당 50장이 안 나오면 선명도를 1로 낮춰 보고, 빨라지면 중간값까지 다시 올려 봄. 안 빨라지면 그래픽 탓이 아니라
// 배터리 절약이 화면을 초당 30장으로 묶은 것이라 원래대로 되돌리고 그만둠. 45장의 가운데값으로 보아 잠깐 튀는 것은 무시
const full = sharp, gaps = [];
let smoothStep = sharp > 1 ? "보기" : "끝", slowMs = 0;
function setSharp(v) { sharp = v; renderer.setPixelRatio(v); }
function keepSmooth(ms) {
  if (smoothStep === "끝") return;
  gaps.push(ms); if (gaps.length < 45) return;
  const mid = gaps.sort((a, b) => a - b)[22]; gaps.length = 0;
  if (smoothStep === "보기") { if (mid > 20) { slowMs = mid; smoothStep = "낮춤"; setSharp(1); } }
  else if (smoothStep === "낮춤") { const helped = mid < slowMs * 0.9; smoothStep = helped ? "중간" : "끝"; setSharp(helped ? (1 + full) / 2 : full); }
  else { smoothStep = "끝"; if (mid > 20) setSharp(1); }
}
let last = performance.now();
function frame(now) {
  keepSmooth(now - last);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (msgTimer > 0 && (msgTimer -= dt) <= 0) $("#msg").hidden = true;
  if (mode === "walk") walk(dt);
  aimKeys(dt);
  if ((mode === "aim" || mode === "roll") && stance) {
    if (!stroke.on && !stroke.hit) placeCue(P.V.sub(stance.contact, P.V.mul(stance.D, 0.004 + 0.0)), stance.D);
    else { const { D2, tip } = cueNow(); placeCue(tip, D2); }
    stanceCamera(); placeHand();
    glide.update(dt, cueMesh, hand, false);
  } else if (mode === "walk") glide.update(dt, cueMesh, hand, true);
  else hand.visible = false;
  if (sim) { followCheck(); rollBalls(dt); }
  drawTip();
  W.syncLook(ballMesh, cueMesh, hand);
  renderer.render(world.scene, camera);
  requestAnimationFrame(frame);
}
drawBoard();
$("#start").disabled = false; $("#start").textContent = "새 게임";
camera.position.set(-2.5, 1.55, 1.75); camera.lookAt(0.25, 0.80, -0.35);
me.yaw = camera.rotation.y; me.pitch = camera.rotation.x;
placeBalls(R4.opening(p, 0));
requestAnimationFrame(frame);

// 시험용 손잡이 (?test 일 때 봇이 같은 입력 길로 침)
window.__bill = { place: (pos) => placeBalls(pos), get world() { return world; }, get p() { return p; }, get balls() { return balls; }, get mode() { return mode; }, get sim() { return sim; }, get game() { return game; }, st, stroke, me, onMove, tryStance, stand, keys, shotLog, get stance() { return stance; }, updateStance, camera, renderer, P, tipCov, get cueSpec() { return cueSpec; }, holdCue, openChalk, closeChalk, chalkSt, tipCoverage, renderScore, get lastShot() { return lastShot; }, startCalib, calib, get cfg() { return cfg; } };
