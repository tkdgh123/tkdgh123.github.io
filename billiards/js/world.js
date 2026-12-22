// 당구장 장면: 실제 치수(m). three 좌표 = (물리 x, 높이, -물리 y)
// 방과 당구대는 Blender에서 만든 model/small.glb(중대), model/large.glb(대대)와 거기서 구운 빛 그림 세 장
import * as THREE from "three";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";
import { U, bakeLit, ballMaterial } from "./look.js";

export const CLOTH_Y = 0.755;     // 천 높이 (틀 윗면 0.805)
export const RAIL_TOP = 0.050;    // 천에서 틀 윗면까지
export const RAIL_W = 0.130;      // 쿠션 코끝에서 틀 바깥까지
export const ROOM = { x: 9.6, z: 11.0, h: 2.9 };
const LAMP_H = 1.05;              // 천에서 등박스 판까지

export const toThree = (r) => new THREE.Vector3(r[0], CLOTH_Y + r[2], -r[1]);

const here = (f) => new URL(f, import.meta.url).href;
const gltf = new GLTFLoader(), images = new THREE.TextureLoader();
let props = null;   // 손과 큐 (손과큐.blend). loadWorld가 처음 한 번 불러옴

// 가운데 점수판 화면 (틀은 방 모델에 있고, 글은 main이 그려 넣음)
function buildBoard() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  scr.position.set(ROOM.x / 2 - 0.0562, 1.86, 0); scr.rotation.y = -Math.PI / 2;
  return { group: scr, canvas: c, tex };
}

// 큐: 원점 = 팁 끝, +z 쪽이 뒤, 길이 1.42m
export const buildCue = (i) => props.getObjectByName("cue" + (i + 1)).clone();

export const CUES = [
  { name: "하우스 큐 1", M: 0.54, endRatio: 18, tip: 0.012, hard: "하드" },
  { name: "하우스 큐 2", M: 0.52, endRatio: 21, tip: 0.0115, hard: "미디엄", worn: true },
  { name: "개인 카본 큐", M: 0.525, endRatio: 36, tip: 0.012, hard: "미디엄" },
];

// 공: 4구 공은 무늬가 없어서 회전은 초크 자국으로만 보임
export function buildBall(color, R, index) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const g = c.getContext("2d"); g.fillStyle = color; g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), ballMaterial(tex, index));
  m.userData = { canvas: c, tex, R };
  U.uBallColor.value[index].set(color);
  return m;
}
// 공 표면 한 점(공 기준 단위벡터)에 초크 자국
export function chalkMark(ball, local) {
  const { canvas, tex } = ball.userData;
  const g = canvas.getContext("2d");
  // SphereGeometry uv: u = 경도, v = 위도
  const u = 0.5 + Math.atan2(local.z, -local.x) / (2 * Math.PI);
  const v = Math.acos(Math.max(-1, Math.min(1, local.y))) / Math.PI;
  const x = u * 512, y = v * 256;
  g.fillStyle = "rgba(40,90,170,0.45)";
  for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + (Math.random() - 0.5) * 7, y + (Math.random() - 0.5) * 5, 1.6 + Math.random() * 2.6, 1.2 + Math.random() * 2, 0, 0, 7); g.fill(); }
  tex.needsUpdate = true;
}

// 움직이는 것들의 자리를 셰이더에 알림 (그림자와 공에 비치는 모습)
export function syncLook(balls, cue, hand) {
  balls.forEach((m, i) => U.uBall.value[i].set(m.position.x, m.position.y - CLOTH_Y, m.position.z, m.visible ? m.userData.R : 0));
  if (cue?.visible) {
    const d = new THREE.Vector3(0, 0, 1).applyQuaternion(cue.quaternion), a = cue.position;
    U.uCueA.value.set(a.x, a.y - CLOTH_Y, a.z, 0.006); U.uCueB.value.set(a.x + d.x * 1.42, a.y + d.y * 1.42 - CLOTH_Y, a.z + d.z * 1.42, 0.0145);
  } else U.uCueA.value.w = 0;
  U.uHandOn.value = hand?.visible ? 1 : 0;
  if (hand?.visible) {
    hand.updateMatrixWorld(); const v = new THREE.Vector3();
    U.uHand.value.forEach((u, i) => { const q = hand.userData.blocks[i]; if (!q) return u.set(0, -9, 0, 0); v.set(q[0], q[1], q[2]).applyMatrix4(hand.matrixWorld); u.set(v.x, v.y - CLOTH_Y, v.z, q[3]); });
  }
}

const GLOSS = new Set(["rail", "apron", "trim", "pearl", "leg"]);   // 당구대에서 등박스가 비치는 재질

export async function loadWorld(renderer, p, big) {
  const name = big ? "large" : "small";
  if (!props) { props = (await gltf.loadAsync(here("../model/hands.glb"))).scene; props.traverse((o) => { if (o.isMesh && o.material.map) o.material.map.anisotropy = 8; }); }
  const [model, weave, ...maps] = await Promise.all([gltf.loadAsync(here(`../model/${name}.glb`)), images.loadAsync(here("../tex/cloth.webp")), ...["cloth", "table", "room"].map((k) => images.loadAsync(here(`../model/${name}-${k}.webp`)))]);
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.anisotropy = 8;
  const scene = new THREE.Scene(); scene.add(model.scene);
  const part = {}; let info = null;
  model.scene.traverse((o) => { if (o.userData.info) info = JSON.parse(o.userData.info); });
  for (const k of ["cloth", "table", "room", "thin"]) part[k] = model.scene.getObjectByName(k);

  // 등박스와 방 크기를 셰이더에 알림
  const lampL = new THREE.Color(...info.lamp.color).multiplyScalar(info.lamp.L);
  U.uClothY.value = CLOTH_Y; U.uGap.value = info.gap; U.uHalf.value.set(p.L / 2, p.W / 2);
  U.uLamp.value.set(info.lamp.size[0] / 2, LAMP_H, info.lamp.size[1] / 2); U.uLampL.value.copy(lampL);
  const a = U.uLamp.value.x / LAMP_H, b = U.uLamp.value.z / LAMP_H, sa = Math.hypot(1, a), sb = Math.hypot(1, b);
  const lampShare = 2 / Math.PI * (a / sa * Math.atan(b / sa) + b / sb * Math.atan(a / sb));   // 등박스가 경기면 가운데를 비추는 몫
  U.uAmbient.value.setRGB(...info.mid.map((v, i) => Math.max(0, v - lampL.toArray()[i] * lampShare)));
  U.uRoom.value.set(ROOM.x / 2, ROOM.h - CLOTH_Y, ROOM.z / 2); U.uFloor.value = -CLOTH_Y;

  // 재질에 구운 빛 얹기
  const baked = [];
  [...maps, null].forEach((t, i) => {
    const key = ["cloth", "table", "room", "thin"][i];
    if (t) { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; t.anisotropy = 4; }
    const seen = new Map();
    part[key].traverse((o) => {
      if (!o.isMesh) return;
      const src = o.material;
      if (!seen.has(src)) {
        const m = src.clone();
        if (m.map) m.map.anisotropy = 8;
        if (src.name === "lamp") m.emissive.copy(lampL), (m.emissiveIntensity = 1);
        if (src.name.startsWith("cloth")) { U.uCloth.value.copy(m.color); U.uWeave.value = weave; }
        seen.set(src, bakeLit(m, t, info.light[key], src.name.startsWith("cloth") ? "cloth" : GLOSS.has(src.name) ? "gloss" : "room", null)); baked.push(m);
      }
      o.material = seen.get(src);
    });
  });

  // 방을 한 바퀴 찍어 둠: 공에는 등박스와 당구대를 뺀 그림(그 둘은 셰이더가 정확한 자리에 그림), 큐와 손에는 다 있는 그림
  const at = new THREE.Vector3(0, CLOTH_Y + 0.25, 0), pm = new THREE.PMREMGenerator(renderer);
  const shoot = (size) => { const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); const cam = new THREE.CubeCamera(0.05, 20, rt); cam.position.copy(at); scene.add(cam); cam.update(renderer, scene); scene.remove(cam); return rt; };
  part.cloth.visible = part.table.visible = false; const roomRT = shoot(512); part.cloth.visible = part.table.visible = true;
  const allRT = shoot(256);
  U.uRoomCube.value = roomRT.texture; U.uCubeAt.value.set(0, at.y - CLOTH_Y, 0);
  const envRT = pm.fromCubemap(roomRT.texture), env = envRT.texture; for (const m of baked) { m.envMap = env; m.needsUpdate = true; }
  const sceneRT = pm.fromCubemap(allRT.texture); scene.environment = sceneRT.texture; allRT.dispose(); pm.dispose();

  const board = buildBoard(); scene.add(board.group);
  // 큐걸이에 거는 큐 세 자루 (팁이 위)
  const rack = new THREE.Group();
  const cueMeshes = CUES.map((_, i) => {
    const c = buildCue(i); c.rotation.x = Math.PI / 2; c.position.set(ROOM.x / 2 - 0.098, 0.203 + 1.42, -(1.55 + (i - 1) * 0.13)); c.userData.cueIndex = i; rack.add(c); return c;
  });
  scene.add(rack);

  const tables = [0, info.gap, -info.gap].map((z) => ({ x: 0, z }));
  const blocks = info.blocks.map(([x0, x1, y0, y1]) => ({ x: (x0 + x1) / 2, z: -(y0 + y1) / 2, hx: (x1 - x0) / 2, hz: (y1 - y0) / 2 }));
  const dispose = () => { weave.dispose(); board.tex.dispose(); board.group.geometry.dispose(); board.group.material.dispose(); roomRT.dispose(); envRT.dispose(); sceneRT.dispose(); model.scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose(); o.material.dispose(); } }); };
  return { scene, board, rack, cueMeshes, tables, blocks, dispose };
}

// 브리지 손(왼손 오픈 브리지, 세 손가락 장갑). 원점 = 큐가 얹히는 엄지와 검지 뿌리 사이 홈, 천은 y -0.03, +x = 큐가 나가는 쪽
export function buildHand() {
  const g = props.getObjectByName("hand").clone();
  g.userData.blocks = JSON.parse(g.userData.blocks);   // 그림자용 둥근 덩어리
  return g;
}
