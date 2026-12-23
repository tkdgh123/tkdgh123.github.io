// 마무리. 하늘, 별, 새털구름, 해와 달을 뒤에 깔고 구름을 얹은 뒤 빛 번짐과 필름 색으로 눌러요.
import * as THREE from "three";
import { ATMO, LIGHT, SKY, AIR_FAR, Pass, target } from "./atmosphere.js";

const JOIN = ATMO + LIGHT + SKY + /* glsl */`
uniform sampler2D tScene, tDepth, tClouds, tNoise; uniform sampler3D tAir;
uniform mat4 uInvView; uniform vec2 uTan, uWind; uniform float uNearZ, uFarZ, uCirrus, uGlow, uTime; uniform vec3 uKey; uniform mat3 uTurn;
float moonFace(vec2 p) { return .72 + .5 * (texture(tNoise, p * .11 + .2).r - .5) - .5 * smoothstep(.5, .62, texture(tNoise, p * .06 + .61).r); }
void main() {
  vec3 d = (uInvView * vec4((vUv * 2. - 1.) * uTan, -1., 0.)).xyz; float zl = length(d); d /= zl;
  float z = texture(tDepth, vUv).r; vec4 pic = texture(tScene, vUv); vec3 c = pic.rgb, land = vec3(0.);
  // pic.a는 이 점을 땅이 덮은 비율이에요. 가장자리에서는 땅과 하늘을 비율대로 섞어요
  if (pic.a > 0.) {
    float ndc = z * 2. - 1., dist = z < 1. ? 2. * uNearZ * uFarZ / (uFarZ + uNearZ - ndc * (uFarZ - uNearZ)) * zl : 60.;
    float w = sqrt(min(dist, ${AIR_FAR}.) / ${AIR_FAR}.); vec4 air = texture(tAir, vec3(vUv, w));
    float n = clamp(w * float(textureSize(tAir, 0).z) * 2., 0., 1.); n *= n;
    land = c * mix(1., air.a, n) + air.rgb * n * pic.a;
  }
  if (pic.a < 1.) {
    c *= 1. - pic.a;
    vec3 T = transmit(uCam.y, d.y) ; vec3 stars = c * dot(T, vec3(.33));
    c = skyLight(normalize(vec3(d.x, max(d.y, -skyDip(uCam.y) + .0004), d.z)), uCam.y);
    // 은하수
    vec3 q3 = transpose(uTurn) * d; float gal = dot(q3, vec3(-.8677, -.1981, .4560)), gx = atan(q3.y, q3.x);
    float dust = texture(tNoise, vec2(gx * .32, gal * .9)).r + .5 * texture(tNoise, vec2(gx * 1.1, gal * 2.7) + .3).r;
    stars += vec3(.62, .72, 1.) * exp(-gal * gal * 26.) * smoothstep(.45, 1.15, dust) * uGlow * .035 * dot(T, vec3(.33));
    // 해
    float cs = dot(d, uSun), r = acos(clamp(cs, -1., 1.)) / .0062;
    if (r < 1.) c += T * 420. * (1. - .55 * (1. - sqrt(1. - r * r)));
    // 달
    vec3 mr = normalize(cross(vec3(0., 1., 0.), uMoon)), mu = cross(uMoon, mr); vec2 mp = vec2(dot(d, mr), dot(d, mu)) / .0075; float ml = length(mp);
    float moonOn = smoothstep(1., .94, ml) * step(0., dot(d, uMoon));
    c += stars * (1. - moonOn) + T * moonOn * moonFace(mp) * uGlow * 1.6;
    // 높이 뜬 새털구름. 해가 낮으면 아래쪽부터 붉게 물들어요
    if (d.y > .004) {
      float k = 1. / (d.y + .035), t = 8.5 * k; vec2 q = (uCam.xz + d.xz * t + uWind * 2.) ;
      vec2 s = mat2(.88, .47, -.47, .88) * q;
      float n = texture(tNoise, s * vec2(.0042, .0125)).a, n2 = texture(tNoise, s * vec2(.019, .058)).a, m = texture(tNoise, q * .0031 + .4).r;
      float v = smoothstep(.98 - uCirrus * .62, 1.5 - uCirrus * .5, n * .78 + n2 * .34 + (m - .5) * .9) * smoothstep(.0, .09, d.y);
      vec3 sunT = transmit(8.5, uSun.y + .03);
      float cz = dot(d, uSun), ph = .10 + .55 * pow(max(cz, 0.), 6.) + 1.6 * pow(max(cz, 0.), 48.);
      vec3 lum = sunT * ph * .62 + transmit(8.5, uMoon.y) * uMoonE * (.1 + pow(max(dot(d, uMoon), 0.), 20.)) + c * .25;
      c = mix(c, lum + c * .45, v * .8);
    }
  }
  c = c * (1. - pic.a) + land;
  // 구름은 절반 크기로 그렸으니 거리가 비슷한 이웃만 골라 섞어요
  vec2 cs2 = vec2(textureSize(tClouds, 0)), cp = vUv * cs2 - .5, ci = floor(cp), cf = cp - ci; vec4 k = vec4(0.); float kw = 0., zi = 1. / (1.0001 - z);
  for (int i = 0; i < 4; i++) {
    vec2 q = vec2(i & 1, i >> 1), uvq = (ci + q + .5) / cs2; float zq = 1. / (1.0001 - texture(tDepth, uvq).r);
    float w = mix(1. - cf.x, cf.x, q.x) * mix(1. - cf.y, cf.y, q.y) * (1e-4 + exp(-abs(log(zi / zq)) * 12.)); k += texture(tClouds, uvq) * w; kw += w;
  }
  k /= kw;
  o = vec4(c * k.a + k.rgb, 1.);
}`;
const DOWN = /* glsl */`
uniform sampler2D tIn; uniform float uFirst, uExpose;
void main() {
  vec2 e = .5 / vec2(textureSize(tIn, 0)) * 2.; vec3 s = texture(tIn, vUv).rgb * 4.;
  s += texture(tIn, vUv + e).rgb + texture(tIn, vUv - e).rgb + texture(tIn, vUv + vec2(e.x, -e.y)).rgb + texture(tIn, vUv - vec2(e.x, -e.y)).rgb; s /= 8.;
  if (uFirst > .5) { s *= uExpose; float m = max(s.r, max(s.g, s.b)); s *= smoothstep(1.1, 3.5, m); s = min(s, 60.); }
  o = vec4(s, 1.);
}`;
const UP = /* glsl */`
uniform sampler2D tIn, tAdd;
void main() {
  vec2 e = 1. / vec2(textureSize(tIn, 0)); vec3 s = vec3(0.);
  for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) s += texture(tIn, vUv + vec2(x, y) * e).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.;
  o = vec4(s * .9 + texture(tAdd, vUv).rgb, 1.);
}`;
const GRADE = ATMO + /* glsl */`
uniform sampler2D tIn, tBloom; uniform float uExpose, uWarm, uBlue, uFade, uTime;
vec3 agx(vec3 v) {
  v = mat3(.842479, .0423283, .0423757, .0784336, .878469, .0784336, .0792237, .0791661, .879142) * v;
  v = (clamp(log2(max(v, 1e-10)), -12.47393, 4.026069) + 12.47393) / 16.5;
  vec3 a = v * v, b = a * a;
  return 15.5 * b * a - 40.14 * b * v + 31.96 * b - 6.868 * a * v + .4298 * a + .1191 * v - .00232;
}
void main() {
  vec3 c = texture(tIn, vUv).rgb * uExpose + texture(tBloom, vUv).rgb * .075;
  vec2 q = vUv - .5; c *= 1. - dot(q, q) * .45;
  // 어두워지면 눈이 붉은빛부터 놓쳐 푸르게 보여요
  c *= mix(vec3(1.), vec3(.70, .98, 1.42), uBlue);
  c = agx(c);
  float l = dot(c, vec3(.2126, .7152, .0722));
  c = pow(max(c, 0.), vec3(1.16)); c = l + (c - pow(l, 1.16)) * 1.32 + pow(l, 1.16) - l;
  c = mat3(1.19687, -.0528968, -.0529716, -.0980209, 1.1519, -.0980434, -.0990297, -.0989612, 1.15107) * c;
  c *= mix(vec3(1.), vec3(1.03, 1., .965), uWarm);
  c = pow(clamp(c, 0., 1.), vec3(1.)) * uFade;
  o = vec4(c + (hash12(gl_FragCoord.xy + fract(uTime) * 91.) - .5) / 160., 1.);
}`;

export class Finish {
  constructor(u) {
    this.u = u; this.joined = target(2, 2);
    this.join = new Pass(JOIN, u);
    this.levels = Array.from({ length: 6 }, () => [target(2, 2), target(2, 2)]);
    this.io = { tIn: { value: null }, tAdd: { value: null }, tBloom: { value: null }, uFirst: { value: 0 } };
    const all = { ...u, ...this.io };
    this.down = new Pass(DOWN, all); this.up = new Pass(UP, all); this.grade = new Pass(GRADE, all);
  }
  resize(w, h) {
    this.joined.setSize(w, h);
    this.levels.forEach((pair, i) => pair.forEach(t => t.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))));
  }
  render(r) {
    this.join.render(r, this.joined);
    let src = this.joined.texture; const last = this.levels.length - 1;
    this.levels.forEach(([a], i) => { this.io.tIn.value = src; this.io.uFirst.value = i ? 0 : 1; this.down.render(r, a); src = a.texture; });
    for (let i = last - 1; i >= 0; i--) { this.io.tIn.value = src; this.io.tAdd.value = this.levels[i][0].texture; this.up.render(r, this.levels[i][1]); src = this.levels[i][1].texture; }
    this.io.tIn.value = this.joined.texture; this.io.tBloom.value = src;
    this.grade.render(r, null);
  }
}
