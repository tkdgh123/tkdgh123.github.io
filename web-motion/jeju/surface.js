// 땅과 바다. 카메라 둘레는 촘촘하고 멀수록 성긴 네모 고리(지오메트리 클립맵)를 겹쳐 지평선까지 덮어요.
import * as THREE from "three";
import { ATMO, LIGHT, SKY } from "./atmosphere.js";

const VERT = /* glsl */`
precision highp float;
in vec3 position;
uniform mat4 viewMatrix, projectionMatrix;
uniform sampler2D tHeight, tSurf, tNoise; uniform vec4 uMap; uniform vec3 uCam; uniform float uTall;
uniform float uCell; uniform vec2 uSnap; uniform float uHalf;
out vec3 vPos; out float vDist;
void main() {
  vec2 g = position.xy, edge = abs(g * uCell + uSnap - uCam.xz) / (uHalf * uCell);
  float m = smoothstep(.72, .92, max(edge.x, edge.y));
  g = mix(g, floor(g * .5) * 2., m);
  vec2 xz = g * uCell + uSnap, uv = (xz - uMap.xy) / uMap.zw;
  float inside = step(0., uv.x) * step(0., uv.y) * step(uv.x, 1.) * step(uv.y, 1.);
  float y = textureLod(tHeight, uv, max(0., log2(uCell / .032) + m)).r * inside * uTall;
  // 30m 자료에 없는 바위 결을 가파른 곳에만 더해요
  if (inside > 0. && uCell < .1) {
    vec2 s = textureLod(tSurf, uv, 0.).rg * 2. - 1.; float k = smoothstep(.02, .30, dot(s, s) * 2.25);
    y += k * (1. - m) * ((textureLod(tNoise, xz * 2.7, 0.).r - .5) * .075 + (textureLod(tNoise, xz * 9.1, 0.).r - .5) * .022);
  }
  float d = distance(xz, uCam.xz);
  vPos = vec3(xz.x, y, xz.y); vDist = d;
  gl_Position = projectionMatrix * viewMatrix * vec4(xz.x, y - d * d / 12720. - uCell * .015, xz.y, 1.);
}`;

const FRAG = `precision highp float; precision highp sampler3D;\n` + ATMO + LIGHT + SKY + /* glsl */`
in vec3 vPos; in float vDist;
layout(location = 0) out vec4 o;
uniform sampler2D tSurf, tSat, tNear, tNight, tAmbient, tNoise, tHeight;
uniform vec4 uNear[4], uNight; uniform vec3 uKey; uniform float uTime, uTall, uSnow, uGlow, uCover, uWinter, uNearOn;
uniform vec2 uWind;

vec3 waves(vec2 p, float d) {
  vec2 n = vec2(0.); float t = uTime;
  n += (texture(tNoise, p * 1.1 + vec2(t * .010, t * .006)).yz - .5) * .9;
  n += (texture(tNoise, p * 3.7 - vec2(t * .021, -t * .017)).yz - .5) * .8;
  n += (texture(tNoise, p * .13 + vec2(t * .0011, 0.)).yz - .5) * .5;
  n *= .32 / (1. + d * .10);
  return normalize(vec3(n.x, 1., n.y));
}
float coverAt(vec2 p) { return texture(tNoise, (p + uWind) * .021).r; }

void main() {
  vec2 uv = (vPos.xz - uMap.xy) / uMap.zw;
  bool inside = all(greaterThan(uv, vec2(.002))) && all(lessThan(uv, vec2(.998)));
  vec4 surf = inside ? texture(tSurf, uv) : vec4(.5, .5, 0., 0.);
  vec3 eye = normalize(uCam - vec3(vPos.x, vPos.y - vDist * vDist / 12720., vPos.z));
  float range = length(uCam - vPos);
  vec4 fine = texture(tNoise, vPos.xz * 6.), mid = texture(tNoise, vPos.xz * 1.3), leaf = texture(tNoise, vPos.xz * 23.);
  float shore = surf.b + (mid.r - .5) * .10 * (1. - smoothstep(2., 14., range));
  float isLand = smoothstep(.47, .53, shore);
  vec3 sat = inside ? max(texture(tSat, uv).rgb * 1.7 - texture(tSat, uv, 2.5).rgb * .7, .002) : vec3(.01, .02, .04);
  vec2 gx = dFdx(vPos.xz), gy = dFdy(vPos.xz);
  for (int i = 0; i < 4; i++) {
    vec2 q = (vPos.xz - uNear[i].xy) / uNear[i].zw, e = min(q, 1. - q);
    float w = smoothstep(0., .12, min(e.x, e.y)) * uNearOn;
    if (w > 0.) {
      vec2 a = (clamp(q, .004, .996) + vec2(i % 2, i / 2)) * .5, ax = gx / uNear[i].zw * .5, ay = gy / uNear[i].zw * .5;
      sat = mix(sat, max(textureGrad(tNear, a, ax, ay).rgb * 1.9 - textureGrad(tNear, a, ax * 5. + .002, ay * 5. + .002).rgb * .9, .002), w);
    }
  }
  vec3 sky = texelFetch(tAmbient, ivec2(0), 0).rgb, low = texelFetch(tAmbient, ivec2(1, 0), 0).rgb;
  float alt = vPos.y / uTall, sunlit = lit(vec3(vPos.x, vPos.y + .006, vPos.z), .012 + range * .0006);
  vec2 cs = vPos.xz + uKey.xz / max(uKey.y, .12) * 1.1;
  sunlit *= 1. - .55 * smoothstep(1. - uCover, 1.25 - uCover, coverAt(cs)) * smoothstep(.03, .2, uKey.y);
  vec3 sunC = transmit(alt, uSun.y), moonC = transmit(alt, uMoon.y) * uMoonE;
  vec3 col = vec3(0.);

  if (isLand > 0.) {
    vec2 s = (surf.rg * 2. - 1.) * 1.5 * uTall;
    float near = 1. - smoothstep(1., 9., range);
    s += (fine.yz - .5) * (.16 + 1.1 * dot(s, s)) * near * 2. + (leaf.yz - .5) * .34 * (1. - smoothstep(.3, 3.5, range)) + (mid.yz - .5) * .22 * (1. - smoothstep(4., 25., range));
    vec3 n = normalize(vec3(s.x, 1., s.y)); float steep = 1. - n.y;
    // 사진에 밴 그늘을 조금 걷고 색을 살려요
    float g = dot(sat, vec3(.3, .55, .15)); vec3 base = sat * 2.1 + .006;
    // 겨울에는 풀밭이 누렇게 마르고 숲은 잎이 져 거뭇해요
    float green = smoothstep(.05, .45, (sat.g - max(sat.r, sat.b)) / max(sat.g, .001)), lit2 = smoothstep(.012, .055, g);
    vec3 dry = mix(vec3(.62, .60, .34), vec3(1.55, 1.10, .52), lit2) * g * 2.3 + .006;
    base = mix(base, dry, clamp(green * 1.3 + .15, 0., 1.) * uWinter * mix(.62, .82, lit2) * (.75 + .5 * mid.r));
    base = mix(base, vec3(.085, .075, .065) * (.6 + mid.r), smoothstep(.16, .4, steep) * .75);
    base *= .62 + .76 * mix(.5, fine.r * .55 + leaf.r * .45, 1. - smoothstep(1.5, 8., range));
    float line = uSnow + (mid.r - .5) * .34 + (fine.r - .5) * .22 * near + steep * 1.9 - s.y * .32;   // 북쪽 비탈에 더 쌓여요
    float snow = smoothstep(line - .08, line + .30, alt) * (1. - smoothstep(.10, .26, steep + (fine.r - .5) * .12));
    snow *= .42 + .58 * smoothstep(.015, .06, g * 1.9);         // 숲에는 눈이 덜 보여요
    base = mix(base, vec3(.82, .85, .9), snow);
    float ao = .55 + .45 * n.y;
    col = base / PI * (sunC * max(dot(n, uSun), 0.) * sunlit + moonC * max(dot(n, uMoon), 0.) * (uSun.y < -.1 ? sunlit : 1.) + mix(low, sky, .5 + .5 * n.y) * ao);
    // 밤에 켜지는 불빛. 밝기 분포는 위성이 잰 값이고 점 자리는 나눠 뿌려요
    if (uGlow > 0.) {
      vec2 nq = (vPos.xz - uNight.xy) / uNight.zw; vec3 v = texture(tNight, nq).rgb; float lum = max(0., dot(v, vec3(.4, .4, .2)) - .08) * (1. - smoothstep(.35, .7, alt));   // 산 위 눈이 불빛으로 찍힌 것은 빼요
      vec2 c = vPos.xz / .05, id = floor(c), f = fract(c) - .5; float h = hash12(id), h2 = hash12(id + 71.);
      vec2 off = (vec2(h2, hash12(id + 13.)) - .5) * .6; float px = max(length(fwidth(c)) * .7, .001), rad = max(.055, px * .8);
      // 지붕과 도로가 밝게 찍힌 자리에 불빛을 몰아 거리 모양이 드러나게 해요
      float roof = smoothstep(.035, .16, dot(sat, vec3(.33))), on = step(1. - clamp(lum * (.10 + 1.5 * roof * roof), 0., .85), h);
      float dot1 = on * exp(-dot(f - off, f - off) / (rad * rad)) * min(1., .0045 / (rad * rad) + .10);
      vec3 tint = h2 < .62 ? vec3(1., .58, .22) : h2 < .9 ? vec3(1., .86, .66) : vec3(.65, .82, 1.);
      col += uGlow * (tint * dot1 * (.5 + 16. * pow(h2, 6.)) * (.35 + 1.6 * lum) + vec3(1., .50, .17) * pow(lum, 2.2) * (.10 + .9 * roof) * .5 * smoothstep(.5, 9., range));
    }
  }
  if (isLand < 1.) {
    vec3 n = waves(vPos.xz, range), r = reflect(-eye, n); r.y = abs(r.y) + .004;
    float f = .02 + .98 * pow(1. - max(dot(n, eye), 0.), 5.) * (1. - .35 * smoothstep(0., 30., range));
    float rough = mix(.10, .22, smoothstep(.5, 40., range)), a2 = rough * rough * rough * rough;
    vec3 hs = normalize(eye + uSun), hm = normalize(eye + uMoon);
    float ns = max(dot(n, hs), 0.), nm = max(dot(n, hm), 0.);
    float ds = a2 / (PI * pow(ns * ns * (a2 - 1.) + 1., 2.)), dm = a2 / (PI * pow(nm * nm * (a2 - 1.) + 1., 2.));
    float shallow = smoothstep(.02, .42, surf.a) * (inside ? 1. : 0.);
    vec3 body = mix(vec3(.0035, .013, .026), mix(vec3(.010, .085, .095), sat * 1.6, .45), shallow * shallow);
    float up = max(uSun.y, 0.);
    vec3 water = body / PI * (sunC * up * sunlit * 1.6 + sky + moonC * max(uMoon.y, 0.));
    water = water * (1. - f) + skyLight(normalize(r), uCam.y) * f + (sunC * min(ds, 60.) * sunlit + moonC * min(dm, 60.)) * f * .25 * smoothstep(-.02, .04, 1.);
    // 갯바위에 부서지는 물거품
    float band = smoothstep(.17, .47, shore) * (1. - smoothstep(12., 40., range) * .6);
    float wash = smoothstep(.52, .74, fine.r * .5 + texture(tNoise, vPos.xz * 2.3 + vec2(uTime * .012, -uTime * .009)).r * .5 + .20 * sin(uTime * .6 + mid.r * 22. - shore * 26.));
    water = mix(water, vec3(.8) / PI * (sunC * max(uSun.y, .0) * sunlit + sky + moonC * max(uMoon.y, 0.)), band * wash * .8);
    col = mix(water, col, isLand);
  }
  o = vec4(col, 1.);
}`;

export class Surface {
  constructor(u, small) {
    this.half = small ? 64 : 128; this.levels = small ? 9 : 9;
    const full = this.grid(0), ring = this.grid(this.half / 2 - 3);
    this.group = new THREE.Group(); this.meshes = [];
    for (let i = 0; i < this.levels; i++) {
      const own = { uCell: { value: 1 }, uSnap: { value: new THREE.Vector2() }, uHalf: { value: this.half } };
      const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...u, ...own }, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(i ? ring : full, mat); mesh.frustumCulled = false; mesh.renderOrder = i;
      this.meshes.push({ mesh, own }); this.group.add(mesh);
    }
  }
  grid(hole) {
    const n = this.half, w = 2 * n + 1, pos = new Float32Array(w * w * 3), idx = [];
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { pos[(j * w + i) * 3] = i - n; pos[(j * w + i) * 3 + 1] = j - n; }
    for (let j = 0; j < 2 * n; j++) for (let i = 0; i < 2 * n; i++) {
      const x = i - n, y = j - n;
      if (hole && x >= -hole && x < hole && y >= -hole && y < hole) continue;
      const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  }
  update(cam, above) {
    const first = 0.012 * (128 / this.half) * 2 ** Math.max(0, Math.floor(Math.log2(Math.max(above, .01) / .9)));
    this.meshes.forEach(({ own }, i) => {
      const cell = first * 2 ** i; own.uCell.value = cell;
      own.uSnap.value.set(Math.floor(cam.x / (2 * cell)) * 2 * cell, Math.floor(cam.z / (2 * cell)) * 2 * cell);
    });
  }
}
