// 하늘 빛. 공기 분자와 먼지가 햇빛을 흩뜨리는 양을 계산해요 (Hillaire 2020 방식).
// 표 네 장(투과, 여러 번 흩어진 빛, 하늘, 공기 원근)과 산 그림자 높이 지도를 만들어요. 길이 단위는 km예요.
import * as THREE from "three";

export const ATMO = /* glsl */`
#define PI 3.14159265
const float RG = 6360., RT = 6460.;
uniform float uHaze;
void medium(float h, out vec3 sr, out float sm, out vec3 ext) {
  h = max(h, 0.);
  sr = vec3(5.802, 13.558, 33.1) * 1e-3 * exp(-h / 8.);
  sm = 3.996e-3 * uHaze * exp(-h / 1.2);
  ext = sr + sm * 1.1 + vec3(.95, 1.55, .085) * 1e-3 * max(0., 1. - abs(h - 25.) / 15.);
}
float hitSphere(vec3 p, vec3 d, float r) {
  float b = dot(p, d), c = dot(p, p) - r * r, q = b * b - c;
  if (q < 0.) return -1.;
  q = sqrt(q);
  return -b - q > 0. ? -b - q : -b + q;
}
vec2 sunUV(float h, float mu) { return vec2(.5 + .5 * sign(mu) * sqrt(abs(mu)), sqrt(clamp(h / (RT - RG), 0., 1.))); }
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`;
export const LIGHT = /* glsl */`
uniform sampler2D tTrans, tMulti, tShadow;
uniform vec3 uSun, uMoon, uCam;
uniform float uMoonE;
uniform vec4 uMap;
vec3 transmit(float h, float mu) { return texture(tTrans, sunUV(h, mu)).rgb; }
// 산 그림자가 닿는 높이보다 위에 있으면 빛을 받아요
float lit(vec3 p, float soft) {
  vec2 uv = (p.xz - uMap.xy) / uMap.zw;
  if (any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) return 1.;
  return smoothstep(-soft, soft, p.y - texture(tShadow, uv).r);
}`;
export const SKY = /* glsl */`
uniform sampler2D tSky;
float skyDip(float h) { return acos(clamp(RG / (RG + max(h, .0005)), 0., 1.)); }
vec3 skyLight(vec3 d, float h) {
  float a = asin(clamp(d.y, -1., 1.)) + skyDip(h);
  return texture(tSky, vec2(atan(d.z, d.x) / (2. * PI), .5 + .5 * sign(a) * sqrt(min(1., abs(a) / (PI * .5))))).rgb;
}`;
const VERT = `out vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const HEAD = `precision highp float; precision highp sampler3D; in vec2 vUv; layout(location = 0) out vec4 o;\n`;

// 화면 한 장을 채우는 그리기
const tri = new THREE.BufferGeometry();
tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const camera = new THREE.Camera();
export class Pass {
  constructor(frag, uniforms, extra = {}) {
    this.material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: "precision highp float; in vec3 position;\n" + VERT, fragmentShader: HEAD + frag, uniforms, depthTest: false, depthWrite: false, ...extra });
    const mesh = new THREE.Mesh(tri, this.material); mesh.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(mesh);
  }
  render(renderer, target, layer) { renderer.setRenderTarget(target, layer); renderer.render(this.scene, camera); }
}
export const target = (w, h, opt = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...opt });

const TRANS = ATMO + /* glsl */`
void main() {
  float s = vUv.x * 2. - 1., mu = s * abs(s), h = vUv.y * vUv.y * (RT - RG);
  vec3 p = vec3(0., RG + max(h, .001), 0.), d = vec3(sqrt(1. - mu * mu), mu, 0.);
  if (mu < 0. && dot(p, p) * (1. - mu * mu) < RG * RG) { o = vec4(0.); return; }
  float len = hitSphere(p, d, RT), dt = len / 64.; vec3 sum = vec3(0.);
  for (int i = 0; i < 64; i++) { vec3 a, e; float m; medium(length(p + d * (float(i) + .5) * dt) - RG, a, m, e); sum += e * dt; }
  o = vec4(exp(-sum), 1.);
}`;
const MULTI = ATMO + `uniform sampler2D tTrans;` + /* glsl */`
void main() {
  float s = vUv.x * 2. - 1., mu = s * abs(s), h = vUv.y * vUv.y * (RT - RG);
  vec3 p0 = vec3(0., RG + clamp(h, .01, 99.), 0.), sun = vec3(sqrt(1. - mu * mu), mu, 0.), lum = vec3(0.), f = vec3(0.);
  for (int i = 0; i < 64; i++) {
    float t = 2.39996 * float(i), y = 1. - (float(i) + .5) / 32., r = sqrt(1. - y * y); vec3 d = vec3(cos(t) * r, y, sin(t) * r);
    float g = hitSphere(p0, d, RG); bool ground = y < 0. && g > 0.; float len = ground ? g : hitSphere(p0, d, RT), dt = len / 20.;
    vec3 T = vec3(1.);
    for (int k = 0; k < 20; k++) {
      vec3 p = p0 + d * (float(k) + .5) * dt, sr, e; float sm, r2 = length(p); medium(r2 - RG, sr, sm, e);
      vec3 st = exp(-e * dt), sc = sr + sm, q = (1. - st) / max(e, 1e-7);
      lum += T * q * sc * texture(tTrans, sunUV(r2 - RG, dot(p, sun) / r2)).rgb / (4. * PI); f += T * q * sc; T *= st;
    }
    if (ground) { vec3 n = normalize(p0 + d * g); lum += T * texture(tTrans, sunUV(0., dot(n, sun))).rgb * max(dot(n, sun), 0.) * .12 / PI; }
  }
  lum *= 1. / 64.; f /= 64.;
  o = vec4(lum / (1. - f), 1.);
}`;
const INTEGRATE = /* glsl */`
float phaseR(float c) { return 3. / (16. * PI) * (1. + c * c); }
float phaseM(float c) { const float g = .8; return 3. / (8. * PI) * (1. - g * g) * (1. + c * c) / ((2. + g * g) * pow(1. + g * g - 2. * g * c, 1.5)); }
vec3 integrate(vec3 d, float len, float steps, float jitter, bool shade, out vec3 T) {
  vec3 p0 = vec3(0., RG + max(uCam.y, .002), 0.), L = vec3(0.); T = vec3(1.);
  float cs = dot(d, uSun), cm = dot(d, uMoon), rs = phaseR(cs), ms = phaseM(cs), rm = phaseR(cm), mm = phaseM(cm), last = 0.;
  for (float i = 0.; i < steps; i++) {
    float w = (i + 1.) / steps, t1 = len * w * w, dt = t1 - last, t = last + dt * jitter; last = t1;
    vec3 p = p0 + d * t, sr, e; float sm, r = length(p), h = r - RG; medium(h, sr, sm, e);
    vec3 up = p / r, st = exp(-e * dt), q = (1. - st) / max(e, 1e-7), sc = sr + sm;
    float mu = dot(up, uSun), mm2 = dot(up, uMoon), v = shade && h < 2.4 ? lit(vec3(uCam.x + d.x * t, h, uCam.z + d.z * t), .06) : 1.;
    vec3 ts = transmit(h, mu), tm = transmit(h, mm2) * uMoonE;
    vec3 S = (sr * rs + sm * ms) * ts * v + sc * texture(tMulti, sunUV(h, mu)).rgb
           + (sr * rm + sm * mm) * tm * v + sc * texture(tMulti, sunUV(h, mm2)).rgb * uMoonE;
    L += T * q * S; T *= st;
  }
  return L;
}`;
const SKYVIEW = ATMO + LIGHT + INTEGRATE + /* glsl */`
void main() {
  float az = vUv.x * 2. * PI, s = vUv.y * 2. - 1., h = max(uCam.y, .0005);
  float alt = clamp(s * abs(s) * PI * .5 - acos(RG / (RG + h)), -PI * .5, PI * .5);
  vec3 d = vec3(cos(az) * cos(alt), sin(alt), sin(az) * cos(alt)), p = vec3(0., RG + max(uCam.y, .002), 0.), T;
  float g = s < 0. ? hitSphere(p, d, RG) : -1.;
  o = vec4(integrate(d, g > 0. ? g : hitSphere(p, d, RT), 40., .4, true, T), 1.);
}`;
export const AIR_FAR = 220;
const AIR = ATMO + LIGHT + INTEGRATE + /* glsl */`
uniform mat4 uInvView; uniform vec2 uTan; uniform float uSlice;
void main() {
  vec3 d = normalize((uInvView * vec4((vUv * 2. - 1.) * uTan, -1., 0.)).xyz), T; vec3 p = vec3(0., RG + max(uCam.y, .002), 0.);
  float len = uSlice * uSlice * ${AIR_FAR}.;
  if (d.y < 0.) { float g = hitSphere(p, d, RG - .02); if (g > 0.) len = min(len, g); }
  vec3 L = integrate(d, len, 6. + uSlice * 26., .5, true, T);
  o = vec4(L, dot(T, vec3(1. / 3.)));
}`;
const SHADOW = /* glsl */`
uniform sampler2D tHeight; uniform vec4 uMap; uniform vec3 uKey;
void main() {
  vec2 xz = uMap.xy + vUv * uMap.zw, dir = uKey.xz / max(length(uKey.xz), 1e-4);
  float slope = uKey.y / max(length(uKey.xz), 1e-4), top = -1., t = .05;
  for (int i = 0; i < 56; i++) {
    vec2 uv = (xz + dir * t - uMap.xy) / uMap.zw; float drop = t * slope;
    if (drop > 2. || any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) break;
    top = max(top, textureLod(tHeight, uv, log2(1. + t * .35)).r - drop);
    t = t * 1.1 + .02;
  }
  o = vec4(top, 0., 0., 1.);
}`;
// 땅과 바다가 하늘에서 받는 빛 (왼쪽 칸은 하늘 전체, 오른쪽 칸은 지평선 근처)
const AMBIENT = ATMO + SKY + /* glsl */`
uniform vec3 uCam;
void main() {
  vec3 sum = vec3(0.); bool low = vUv.x > .5;
  for (int i = 0; i < 48; i++) {
    float t = 2.39996 * float(i), u = (float(i) + .5) / 48., y = low ? .02 + u * .25 : sqrt(u), r = sqrt(1. - y * y);
    sum += skyLight(vec3(cos(t) * r, y, sin(t) * r), uCam.y);
  }
  o = vec4(sum / 48. * PI, 1.);
}`;

export class Atmosphere {
  constructor(u, small) {
    this.u = u; this.slices = small ? 20 : 32;
    this.trans = target(256, 64); this.multi = target(32, 32); this.sky = target(256, 160, { wrapS: THREE.RepeatWrapping });
    this.shadow = target(small ? 704 : 1408, small ? 576 : 1152, { format: THREE.RedFormat }); this.ambient = target(2, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.air = new THREE.WebGL3DRenderTarget(small ? 32 : 64, small ? 32 : 40, this.slices, { depthBuffer: false });
    Object.assign(this.air.texture, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    u.tTrans.value = this.trans.texture; u.tMulti.value = this.multi.texture; u.tSky.value = this.sky.texture;
    u.tShadow.value = this.shadow.texture; u.tAmbient.value = this.ambient.texture; u.tAir.value = this.air.texture;
    this.uSlice = { value: 0 };
    this.passes = { trans: new Pass(TRANS, u), multi: new Pass(MULTI, u), sky: new Pass(SKYVIEW, u), air: new Pass(AIR, { ...u, uSlice: this.uSlice }), shadow: new Pass(SHADOW, u), ambient: new Pass(AMBIENT, u) };
    this.ready = false; this.key = new THREE.Vector3();
  }
  update(r) {
    if (!this.ready) { this.passes.trans.render(r, this.trans); this.passes.multi.render(r, this.multi); this.ready = true; }
    if (this.key.distanceToSquared(this.u.uKey.value) > 1e-7) { this.key.copy(this.u.uKey.value); this.passes.shadow.render(r, this.shadow); }
    this.passes.sky.render(r, this.sky); this.passes.ambient.render(r, this.ambient);
    for (let i = 0; i < this.slices; i++) { this.uSlice.value = (i + .5) / this.slices; this.passes.air.render(r, this.air, i); }
  }
}
