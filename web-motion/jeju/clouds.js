// 구름. 3차원 노이즈 속을 빛이 지나가는 만큼 따라가며 그리고, 앞 장면과 섞어 알갱이를 없애요.
import * as THREE from "three";
import { ATMO, LIGHT, SKY, AIR_FAR, Pass, target } from "./atmosphere.js";

const TILED = /* glsl */`
vec3 h33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float worley(vec3 p, float n) {
  p *= n; vec3 id = floor(p), f = fract(p); float m = 1.;
  for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) {
    vec3 o = vec3(x, y, z); vec3 q = o + h33(mod(id + o, n) + n * 3.1) - f; m = min(m, dot(q, q));
  }
  return 1. - sqrt(m);
}
float perlin(vec3 p, float n) {
  p *= n; vec3 i = floor(p), f = fract(p), w = f * f * f * (f * (f * 6. - 15.) + 10.); float r = 0.;
  for (int k = 0; k < 8; k++) {
    vec3 c = vec3(k & 1, (k >> 1) & 1, k >> 2), g = h33(mod(i + c, n) + n * 1.7) * 2. - 1.;
    vec3 a = mix(1. - w, w, c); r += a.x * a.y * a.z * dot(g, f - c);
  }
  return r;
}`;
const NOISE3 = TILED + /* glsl */`
uniform float uSlice;
void main() {
  vec3 p = vec3(vUv, uSlice);
  float f = perlin(p, 4.) + perlin(p, 8.) * .5 + perlin(p, 16.) * .25 + perlin(p, 32.) * .12;
  float w1 = worley(p, 4.) * .625 + worley(p, 8.) * .25 + worley(p, 16.) * .125;
  float w2 = worley(p, 8.) * .625 + worley(p, 16.) * .25 + worley(p, 28.) * .125;
  float b = clamp(f * .75 + .5, 0., 1.);
  o = vec4(clamp(w1 + b * (1. - w1), 0., 1.), w1, w2, b);
}`;
// r은 뭉게뭉게한 덮임, yz는 물결 기울기, a는 옆으로 길게 늘어진 새털구름
const NOISE2 = TILED + /* glsl */`
float fbm(vec2 u, float n, float z) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * perlin(vec3(u, z), n); n *= 2.; a *= .5; z += .137; } return s; }
void main() {
  float e = 1. / 512., h = fbm(vUv, 5., .31), hx = fbm(vUv + vec2(e, 0.), 5., .31), hy = fbm(vUv + vec2(0., e), 5., .31);
  float c = fbm(vUv + vec2(fbm(vUv, 4., .7), 0.) * .12, 4., .55);
  o = vec4(clamp(h * 1.15 + .5, 0., 1.), clamp((hx - h) * 26. + .5, 0., 1.), clamp((hy - h) * 26. + .5, 0., 1.), clamp(c * 1.5 + .5, 0., 1.));
}`;

const LOW = 0.72, HIGH = 1.62;
const MARCH = ATMO + LIGHT + SKY + /* glsl */`
uniform sampler2D tDepth, tNoise, tAmbient, tPast; uniform sampler3D tCloud, tAir;
uniform mat4 uInvView, uPastVP; uniform vec2 uTan, uWind, uRes; uniform float uCover, uSea, uFrame, uTime, uKeep; uniform vec3 uKey;
const float LO = ${LOW}, HI = ${HIGH};
uniform float uNearZ, uFarZ;
float cover(vec2 p) {
  float n = texture(tNoise, (p + uWind) * .021).r * .75 + texture(tNoise, (p + uWind) * .0067 + .37).r * .35;
  float d = length(p * vec2(.8, 1.15)), belt = smoothstep(17., 6., d) * uSea;          // 한라산 허리를 두르는 구름바다
  // 카메라가 구름 높이를 지날 때는 둘레를 비워 앞이 막히지 않게 해요
  float clear = smoothstep(LO - .15, LO + .1, uCam.y) * smoothstep(HI + .15, HI - .1, uCam.y);
  return clamp((n - (1.02 - uCover)) * 3.2 + belt * (.75 + n * .5), 0., 1.) * mix(1., smoothstep(1.5, 5., distance(p, uCam.xz)), clear);
}
float fineDist = 0.;
float density(vec3 p, bool rough) {
  float h = (p.y - LO) / (HI - LO); if (h < 0. || h > 1.) return 0.;
  float c = cover(p.xz); if (c < .01) return 0.;
  float top = mix(.35, 1., c) , prof = smoothstep(0., .10, h) * (1. - smoothstep(top * .55, top, h));
  vec3 q = vec3(p.x + uWind.x * 1.3, p.y * 1.25, p.z + uWind.y * 1.3);
  float b = texture(tCloud, q * .34).r * prof, d = clamp((b - (1. - c * .82)) / (c * .82 + .001), 0., 1.);
  if (d <= 0. || rough) return d;
  vec4 t = texture(tCloud, q * 1.55 + vec3(0., uTime * .003, 0.));
  float e = mix(t.b, 1. - t.b, clamp(h * 3., 0., 1.)) * .50 * (1. - d * .6);
  if (fineDist < 12.) { vec4 t2 = texture(tCloud, q * 5.1); e += (mix(t2.b, 1. - t2.b, clamp(h * 3., 0., 1.)) - .35) * .30 * (1. - d) * smoothstep(12., 3., fineDist); }
  return clamp((d - e) / (1. - e), 0., 1.) ;
}
float hg(float c, float g) { float k = 1. + g * g - 2. * g * c; return (1. - g * g) / (4. * PI * k * sqrt(k)); }
void main() {
  vec3 vd = vec3((vUv * 2. - 1.) * uTan, -1.), d = (uInvView * vec4(vd, 0.)).xyz; float zl = length(d); d /= zl;
  float z = texture(tDepth, vUv).r, ndc = z * 2. - 1., lin = 2. * uNearZ * uFarZ / (uFarZ + uNearZ - ndc * (uFarZ - uNearZ));
  float limit = z >= 1. ? 1e5 : lin * zl;
  float a = (LO - uCam.y) / d.y, b = (HI - uCam.y) / d.y, t0 = max(0., min(a, b)), t1 = min(max(a, b), min(limit, 95.));
  if (uCam.y > LO && uCam.y < HI) t0 = 0.;
  vec4 now = vec4(0., 0., 0., 1.); float where = 60.;
  if (t1 > t0) {
    float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uFrame * .61803399);
    float cs = dot(d, uKey), len = t1 - t0, stepL = clamp(len / float(STEPS), .04, .20 + t0 * .012), t = t0 + stepL * jit, T = 1., wd = 0., ww = 0.;
    vec3 keyC = uSun.y > -.14 ? vec3(1.) : vec3(uMoonE); vec3 L = vec3(0.);
    vec3 sky = texelFetch(tAmbient, ivec2(0), 0).rgb, low = texelFetch(tAmbient, ivec2(1, 0), 0).rgb;
    vec2 ph = vec2(mix(hg(cs, .82), hg(cs, -.2), .35), mix(hg(cs, .35), hg(cs, -.1), .5));
    for (int i = 0; i < STEPS + STEPS / 2; i++) {
      if (t > t1 || T < .015) break;
      vec3 p = uCam + d * t; fineDist = t; float n = density(p, false);
      if (n > 0.) {
        float od = 0., s = .05; fineDist = 99.;
        for (int k = 0; k < 5; k++) { od += density(p + uKey * s, k > 2) * s * .9; s *= 1.75; }
        float ext = n * 36., h = (p.y - LO) / (HI - LO), tau = od * 34.;
        vec3 sun = transmit(p.y, uSun.y > -.14 ? uSun.y : uMoon.y) * keyC * lit(p, .05);
        // 여러 번 튕긴 빛을 세 겹으로 흉내 내요
        vec3 S = sun * (ph.x * exp(-tau) + ph.y * .55 * exp(-tau * .28) + .035 * exp(-tau * .07)) * (1. - .55 * exp(-n * 9.) * step(cs, .3));
        S = S * 2.6 + mix(low * .30, sky, .25 + .75 * h) / (4. * PI) * (.40 + .9 * h);
        float st = exp(-ext * stepL); L += T * S * (1. - st); wd += T * (1. - st) * t; ww += T * (1. - st); T *= st;
      }
      t += stepL * (1. + max(0., t - t0) * .10) * (n > 0. ? 1. : 1.35);
    }
    if (ww > .001) {
      where = wd / ww;
      vec4 air = texture(tAir, vec3(vUv, sqrt(where / ${AIR_FAR}.))); 
      L = L * air.a + air.rgb * (1. - T) * min(1., where * 3.);
      float fade = smoothstep(90., 45., where); L *= fade; T = mix(1., T, fade);
    }
    now = vec4(L, T);
  }
  vec4 past = uPastVP * vec4(uCam + d * where, 1.); vec2 pu = past.xy / past.w * .5 + .5;
  if (uKeep > 0. && all(greaterThan(pu, vec2(0.))) && all(lessThan(pu, vec2(1.))) && past.w > 0.) {
    vec4 old = texture(tPast, pu); float move = length((pu - vUv) * uRes);
    if (now.a > .999 && old.a < .97) old = mix(old, now, .2);
    now = mix(now, old, uKeep * mix(1., .75, smoothstep(2., 24., move)));
  }
  o = max(now, 0.);
}`;

export class Clouds {
  constructor(u, small) {
    this.u = u; this.steps = small ? 28 : 44;
    this.noise2 = target(512, 512, { type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
    this.size3 = small ? 64 : 96;
    this.noise3 = new THREE.WebGL3DRenderTarget(this.size3, this.size3, this.size3, { depthBuffer: false });
    Object.assign(this.noise3.texture, { format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, generateMipmaps: false });
    u.tNoise.value = this.noise2.texture; u.tCloud.value = this.noise3.texture;
    this.a = target(2, 2); this.b = target(2, 2);
    this.own = { tPast: { value: null }, uPastVP: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2() }, uKeep: { value: 0 } };
    this.pass = new Pass(MARCH.replaceAll("STEPS", String(this.steps)), { ...u, ...this.own });
    this.vp = new THREE.Matrix4();
  }
  bake(r) {
    new Pass(NOISE2, {}).render(r, this.noise2);
    const s = { value: 0 }, p = new Pass(NOISE3, { uSlice: s });
    for (let i = 0; i < this.size3; i++) { s.value = (i + .5) / this.size3; p.render(r, this.noise3, i); }
  }
  resize(w, h) { this.a.setSize(w, h); this.b.setSize(w, h); this.own.uRes.value.set(w, h); this.own.uKeep.value = 0; }
  render(r, cam) {
    [this.a, this.b] = [this.b, this.a];
    this.own.tPast.value = this.b.texture;
    this.pass.render(r, this.a);
    this.own.uPastVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.own.uKeep.value = 0.93;
    return this.a.texture;
  }
}
