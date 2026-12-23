import * as THREE from "three";
import { loadMap, ORIGIN, SIZE, CLOSE_BOXES } from "./map.js";
import { Atmosphere, target } from "./atmosphere.js";
import { Surface } from "./surface.js";
import { Clouds } from "./clouds.js";
import { Finish } from "./finish.js";
import { along } from "./route.js";
import { sunDirection, moonDirection, starMatrix, altitude, sunrise, sunset, nowHour, clock } from "./sun.js";
import { BRIGHT } from "./stars.js";

// ---- 손볼 만한 값 ----
const TALL = 1.35;                 // 산 높이를 실제보다 몇 배로 세울지
const HAZE = 0.8;                  // 공기 속 먼지
const PIXELS = 1.7e6;              // 한 화면에 그릴 점 수의 위쪽 한도
const NEAR = 0.03, FAR = 900;      // km
const MOON_LIGHT = 0.00020;
const WINTER = [1, 1, .7, .2, 0, 0, 0, 0, 0, .3, .7, 1][new Date().getMonth()];   // 풀이 마른 정도
// 해 높이(도)마다 노출
const EXPOSURE = [[-18, 1500], [-12, 1400], [-9, 900], [-7, 330], [-5, 100], [-2, 31], [0, 21], [3, 14.5], [8, 11], [20, 9.5], [60, 8.5]];
// 달마다 눈이 쌓이는 높이(km). 9는 눈 없음
const SNOW_LINE = [1.05, 1.05, 1.3, 1.75, 9, 9, 9, 9, 9, 9, 1.8, 1.2][new Date().getMonth()];

const $ = s => document.querySelector(s);
const canvas = $("#view"), small = matchMedia("(max-width: 760px)").matches, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const v = x => ({ value: x });

const u = {
  uHaze: v(HAZE), uTall: v(TALL), uSnow: v(SNOW_LINE), uTime: v(0), uFrame: v(0), uExpose: v(10), uFade: v(0), uWarm: v(0), uGlow: v(0), uBlue: v(0), uWinter: v(WINTER),
  uSun: v(new THREE.Vector3(0, 1, 0)), uMoon: v(new THREE.Vector3(0, -1, 0)), uKey: v(new THREE.Vector3(0, 1, 0)), uMoonE: v(MOON_LIGHT), uCam: v(new THREE.Vector3()),
  uMap: v(new THREE.Vector4(...ORIGIN, ...SIZE)), uNear: v(CLOSE_BOXES), uNight: v(new THREE.Vector4()),
  uInvView: v(new THREE.Matrix4()), uTan: v(new THREE.Vector2()), uNearZ: v(NEAR), uFarZ: v(FAR), uWind: v(new THREE.Vector2()),
  uCover: v(0.3), uSea: v(0), uCirrus: v(0.5), uTurn: v(new THREE.Matrix3()), uNearOn: v(0),
};
for (const k of ["tHeight", "tSurf", "tSat", "tNear", "tNight", "tTrans", "tMulti", "tSky", "tShadow", "tAmbient", "tAir", "tNoise", "tCloud", "tScene", "tDepth", "tClouds"]) u[k] = v(null);

function makeStars() {
  const pos = [], mag = [];
  for (const [ra, dec, m] of BRIGHT) { const a = ra * Math.PI / 12, d = dec * Math.PI / 180; pos.push(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)); mag.push(m); }
  // 나머지 어두운 별은 고르게 뿌리고, 은하수(은하 북극 적경 192.86도, 적위 27.13도) 둘레에 더 몰아요
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pole = new THREE.Vector3(-0.8677, -0.1981, 0.4560), p = new THREE.Vector3();
  for (let i = 0; i < 5200; i++) {
    const y = rnd() * 2 - 1, t = rnd() * Math.PI * 2, r = Math.sqrt(1 - y * y); p.set(r * Math.cos(t), y, r * Math.sin(t));
    if (Math.abs(p.dot(pole)) > 0.16 + rnd() * 1.1) continue;
    pos.push(p.x, p.y, p.z); mag.push(3.0 + 3.2 * Math.sqrt(rnd()));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("mag", new THREE.Float32BufferAttribute(mag, 1));
  const uTurn = u.uTurn, uDot = v(1);
  const m = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: { ...u, uTurn, uDot }, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false,
    vertexShader: `precision highp float; in vec3 position; in float mag; uniform mat3 uTurn; uniform mat4 viewMatrix, projectionMatrix; uniform float uGlow, uDot, uTime; out vec3 vC;
      void main(){ vec3 d = uTurn * position; float b = pow(2.512, 2.2 - mag); float tw = 1. + .35 * sin(uTime * (3. + fract(mag * 91.7) * 4.) + mag * 200.) * smoothstep(.6, .05, d.y);
      vC = mix(vec3(.72, .82, 1.), vec3(1., .84, .66), fract(mag * 37.3)) * min(b, 14.) * uGlow * 3.4 * tw; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * d, 1.); gl_Position.z = gl_Position.w * .999999; gl_PointSize = uDot * (1.9 + 1.5 * clamp(b * .3, 0., 2.6)); }`,
    fragmentShader: `precision highp float; in vec3 vC; out vec4 o; void main(){ vec2 p = gl_PointCoord * 2. - 1.; o = vec4(vC * exp(-dot(p, p) * 3.2), 0.); }`,
  });
  const points = new THREE.Points(g, m); points.frustumCulled = false; points.renderOrder = 20;
  return { points, uTurn, uDot };
}
// 밤바다에 켜지는 고깃배 불빛
function makeBoats() {
  const pos = []; let seed = 41; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { const a = rnd() * Math.PI * 2, r = 1 + 0.5 * rnd(); pos.push(Math.cos(a) * 46 * r, 0.012, 4 + Math.sin(a) * 27 * r, 0.4 + rnd()); }
  const g = new THREE.BufferGeometry(); g.setAttribute("spot", new THREE.Float32BufferAttribute(pos, 4)); g.setAttribute("position", new THREE.Float32BufferAttribute(new Array(270).fill(0), 3));
  const uDot = v(1);
  const m = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: { ...u, uDot }, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false,
    vertexShader: `precision highp float; in vec4 spot; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; uniform float uGlow, uDot; out vec3 vC;
      void main(){ float d = distance(spot.xz, uCam.xz); gl_Position = projectionMatrix * viewMatrix * vec4(spot.x, spot.y - d * d / 12720. + .02, spot.z, 1.);
      vC = vec3(.86, .97, 1.) * uGlow * spot.w * 9. * clamp(14. / d, .12, 1.5); gl_PointSize = uDot * clamp(90. / d, 3., 12.); }`,
    fragmentShader: `precision highp float; in vec3 vC; out vec4 o; void main(){ vec2 p = gl_PointCoord * 2. - 1.; o = vec4(vC * (exp(-dot(p, p) * 9.) + .16 * exp(-abs(p.x) * 9.) * step(0., p.y) * (1. - p.y)), 0.); }`,
  });
  const points = new THREE.Points(g, m); points.frustumCulled = false; points.renderOrder = 21;
  return { points, uDot };
}

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  if (!renderer.extensions.get("EXT_color_buffer_float")) throw new Error("float target");
  const wait = $(".wait b");
  // 사진이 오기 전에 깔아 두는 색. 땅은 어두운 풀빛, 밤 불빛은 없음
  const plain = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
  u.tSat.value = plain(12, 16, 7); u.tNear.value = plain(12, 16, 7); u.tNight.value = plain(0, 0, 0);
  let nearTo = 0;
  const map = await loadMap(renderer, p => { wait.textContent = Math.round(p * 100) + "%"; }, photos => {
    for (const k in photos) { u[k].value?.dispose(); u[k].value = photos[k]; }
    if (photos.tNear) nearTo = 1;
  });
  u.tHeight.value = map.height; u.tSurf.value = map.surf; u.uNight.value.copy(map.nightBox);

  const atmosphere = new Atmosphere(u, small), surface = new Surface(u, small), clouds = new Clouds(u, small), finish = new Finish(u), stars = makeStars(), boats = makeBoats();
  clouds.bake(renderer);
  const scene = new THREE.Scene(); scene.add(surface.group, stars.points, boats.points);
  const camera = new THREE.PerspectiveCamera(45, 1, NEAR, FAR);
  const picture = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: small ? 2 : 4, depthTexture: new THREE.DepthTexture(2, 2, THREE.FloatType) });
  u.tScene.value = picture.texture; u.tDepth.value = picture.depthTexture;

  let scale = 1, width = 0, height = 0;
  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    const most = Math.min(devicePixelRatio, Math.sqrt(PIXELS / (width * height))), dpr = most * scale;
    renderer.setPixelRatio(1); renderer.setSize(Math.round(width * dpr), Math.round(height * dpr), false);
    const w = canvas.width, h = canvas.height;
    picture.setSize(w, h); clouds.resize(w >> 1, h >> 1); finish.resize(w, h);
    stars.uDot.value = boats.uDot.value = Math.max(1, dpr);
    camera.aspect = width / height;
  }
  resize(); addEventListener("resize", resize);

  // ---- 스크롤, 해 끌기, 둘러보기 ----
  const progress = () => clamp(scrollY / (document.documentElement.scrollHeight - innerHeight));
  let at = progress(), turn = 0, tilt = 0, turnTo = 0, tiltTo = 0, mouse = [0, 0], mouseNow = [0, 0];
  let hour = along(at).hour, picked = null, pickedAt = 0, weather = null;
  const hold = h => { picked = clamp(h, 4, 24); pickedAt = progress(); };

  let grab = null;
  canvas.addEventListener("pointerdown", e => { grab = [e.clientX, e.clientY, turnTo, tiltTo]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => {
    mouse = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5];
    if (!grab) return;
    turnTo = grab[2] + (e.clientX - grab[0]) / innerWidth * 1.6;
    if (e.pointerType === "mouse") tiltTo = clamp(grab[3] + (e.clientY - grab[1]) / innerHeight * .9, -.5, .7);
  });
  for (const k of ["pointerup", "pointercancel"]) canvas.addEventListener(k, () => { grab = null; });

  const sky = $(".sky"), knob = $(".sun"), label = knob.querySelector("output"), FROM = 4, TO = 24;
  const top = Math.max(...Array.from({ length: 81 }, (_, i) => altitude(FROM + i / 4)));
  const spot = h => [(h - FROM) / (TO - FROM) * 400, 70 - clamp(altitude(h) / top, -.34, 1) * 62];
  const line = (a, b) => { let s = ""; for (let i = 0; i <= 60; i++) { const [x, y] = spot(a + (b - a) * i / 60); s += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); } return s; };
  $(".sky .day").setAttribute("d", line(sunrise, sunset)); $(".sky .night").setAttribute("d", line(FROM, sunrise) + line(sunset, TO));
  const fromX = x => { const b = sky.getBoundingClientRect(); return FROM + clamp((x - b.left) / b.width) * (TO - FROM); };
  knob.addEventListener("pointerdown", e => { knob.setPointerCapture(e.pointerId); e.preventDefault(); knob.focus({ preventScroll: true }); });
  knob.addEventListener("pointermove", e => { if (knob.hasPointerCapture(e.pointerId)) hold(fromX(e.clientX)); });
  knob.addEventListener("keydown", e => {
    const by = { ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25 }[e.key];
    if (by) { hold((picked ?? hour) + by); e.preventDefault(); }
  });
  $(".now").addEventListener("click", async e => {
    const button = e.currentTarget; hold(Math.max(4, nowHour()));
    try {
      const c = (await (await fetch("https://api.open-meteo.com/v1/forecast?latitude=33.36&longitude=126.53&elevation=20&current=temperature_2m,cloud_cover,cloud_cover_low&timezone=Asia%2FSeoul", { referrerPolicy: "no-referrer" })).json()).current;
      weather = { low: c.cloud_cover_low / 100, all: c.cloud_cover / 100 }; button.textContent = `지금 제주 ${Math.round(c.temperature_2m)}°C, 구름 ${c.cloud_cover}%`;
    } catch { weather = null; }
  });
  $("[data-sunrise]").textContent = clock(sunrise); $("[data-sunset]").textContent = clock(sunset);

  const sections = [...document.querySelectorAll("section")].map(el => ({ el, p: +el.dataset.at })), foot = $("footer");
  const exposure = alt => {
    let i = 0; while (i < EXPOSURE.length - 2 && alt > EXPOSURE[i + 1][0]) i++;
    const [a, x] = EXPOSURE[i], [b, y] = EXPOSURE[i + 1]; return Math.exp(Math.log(x) + (Math.log(y) - Math.log(x)) * clamp((alt - a) / (b - a)));
  };
  const eye = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3();
  let last = performance.now(), slow = 0, count = 0, fade = 0;

  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, (t - last) / 1000); slow += t - last; last = t;
    if (++count === 45) {
      const ms = slow / count; count = 0; slow = 0;
      if (ms > 25 && ms < 400 && scale > .5) { scale = Math.max(.5, scale * .84); resize(); } else if (ms < 12.5 && scale < 1) { scale = Math.min(1, scale * 1.12); resize(); }
    }
    const follow = k => calm ? 1 : 1 - Math.exp(-dt * k);
    at += (progress() - at) * follow(3.2);
    const r = along(at);
    if (picked !== null && Math.abs(progress() - pickedAt) > .02) { picked = null; weather = null; $(".now").textContent = "지금 제주"; turnTo = tiltTo = 0; }
    hour += ((picked ?? r.hour) - hour) * follow(picked === null ? 6 : 5);
    if (!grab && Math.abs(progress() - at) > .004) { turnTo *= 1 - follow(2); tiltTo *= 1 - follow(2); }
    turn += (turnTo - turn) * follow(7); tilt += (tiltTo - tilt) * follow(7);
    mouseNow = mouseNow.map((m, i) => m + ((calm ? 0 : mouse[i]) - m) * follow(2.5));

    // 해, 달, 별
    const sun = sunDirection(hour), moon = moonDirection(hour), sunAlt = Math.asin(sun[1]) * 180 / Math.PI;
    u.uSun.value.set(...sun); u.uMoon.value.set(...moon); u.uMoonE.value = MOON_LIGHT * clamp((moon[1] + .02) / .12) * clamp((-sunAlt - 3) / 6);
    u.uKey.value.copy(sunAlt > -8 ? u.uSun.value : u.uMoon.value); if (u.uKey.value.y < .002) { u.uKey.value.y = .002; u.uKey.value.normalize(); }
    stars.uTurn.value.fromArray(starMatrix(hour));
    const ex = exposure(sunAlt); u.uExpose.value = ex; u.uGlow.value = clamp((-sunAlt - 3) / 7) ** 1.5 / ex; u.uBlue.value = clamp((-sunAlt + .5) / 6) * .8; u.uWarm.value = clamp(1 - Math.abs(sunAlt - 2) / 12);
    stars.points.visible = boats.points.visible = sunAlt < -2;

    // 카메라
    const portrait = clamp(1.25 - camera.aspect, 0, .75);
    camera.fov = r.fov * (1 + portrait * .42); camera.position.set(...r.cam); camera.position.y *= 1 + (TALL - 1) * .9;
    dir.set(r.look[0], r.look[1] * TALL, r.look[2]).sub(camera.position).normalize();
    side.crossVectors(dir, up).normalize();
    dir.applyAxisAngle(side, -tilt * -1 - mouseNow[1] * .05).applyAxisAngle(up, turn - mouseNow[0] * .09);
    if (!calm) camera.position.y += Math.sin(t / 2600) * .004;
    const ground = map.heightAt(camera.position.x, camera.position.z) * TALL; camera.position.y = Math.max(camera.position.y, ground + .07);
    camera.lookAt(eye.copy(camera.position).add(dir)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    u.uCam.value.copy(camera.position); u.uInvView.value.copy(camera.matrixWorld);
    const tan = Math.tan(camera.fov * Math.PI / 360); u.uTan.value.set(tan * camera.aspect, tan);

    u.uTime.value = calm ? 0 : t / 1000; u.uFrame.value = calm ? 0 : (u.uFrame.value + 1) % 64;
    u.uWind.value.set(hour * 1.9 + (calm ? 0 : t * .0000055), hour * .7);
    u.uCover.value = weather === null ? r.cover : .14 + weather.low * .34; u.uSea.value = r.sea; u.uCirrus.value = weather === null ? r.cirrus : weather.all * .85;
    fade += (1 - fade) * follow(1.1); u.uFade.value = fade;

    u.uNearOn.value += (nearTo - u.uNearOn.value) * follow(2);
    surface.update(camera.position, camera.position.y - ground);
    atmosphere.update(renderer);
    renderer.setRenderTarget(picture); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, camera);
    u.tClouds.value = clouds.render(renderer, camera);
    finish.render(renderer);

    // 글과 해 단추
    for (const { el, p } of sections) { const near = 1 - Math.abs(at - p) / .052, on = clamp(near * 1.6) * (picked === null || p === 0 ? 1 : 1); el.style.opacity = on; el.style.visibility = on ? "visible" : "hidden"; el.style.transform = calm ? "" : `translateY(${(at - p) * -420}px)`; }
    const end = clamp((at - .97) / .03); foot.style.opacity = end; foot.style.pointerEvents = end > .5 ? "auto" : "none";
    const [x, y] = spot(clamp(hour, FROM, TO)); knob.style.transform = `translate(${x / 400 * sky.clientWidth}px, ${y}px)`;
    knob.classList.toggle("moon", sunAlt < -1); label.textContent = clock(hour); knob.setAttribute("aria-valuenow", hour.toFixed(2)); knob.setAttribute("aria-valuetext", clock(hour));
  }
  document.body.classList.add("ready");
  requestAnimationFrame(frame);
}
start().catch(e => {
  console.error(e);
  document.body.classList.add("broken");
  $(".wait").textContent = "이 브라우저나 연결에서는 제주를 그리지 못했어요. 새로고침하거나 최신 크롬에서 열어 주세요.";
});
