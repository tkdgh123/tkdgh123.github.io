// 빛과 재질. 방과 당구대의 빛은 Blender에서 미리 구운 그림(lightmap)이고,
// 움직이는 것(공, 큐, 손)이 만드는 그림자와 공에 비치는 모습만 여기서 식으로 계산함.
import * as THREE from "three";

export const MAX_BLOCK = 12;   // 그림자를 만드는 손 둥근 덩어리 수
const ROOM_LIFT = 1.45;        // 방과 당구대 몸통 밝기. 1이면 구운 그대로인데 천장과 당구대 옆면이 까맣게 뭉침

// 세 셰이더(천, 나무 틀, 공)가 함께 쓰는 값. 좌표는 천 윗면이 y = 0
export const U = {
  uBall: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -9, 0, 0)) },   // 공 중심, 반지름(0이면 없음)
  uBallColor: { value: Array.from({ length: 4 }, () => new THREE.Color()) },
  uCueA: { value: new THREE.Vector4(0, 9, 0, 0) },   // 큐 팁 쪽 끝, 반지름(0이면 없음)
  uCueB: { value: new THREE.Vector4(0, 9, 0, 0) },   // 큐 뒤쪽 끝, 반지름
  uHand: { value: Array.from({ length: MAX_BLOCK }, () => new THREE.Vector4(0, -9, 0, 0)) },
  uHandOn: { value: 0 },
  uClothY: { value: 0 },
  uLamp: { value: new THREE.Vector3() },             // 등박스 반길이, 천에서 높이, 반폭
  uLampL: { value: new THREE.Color() },              // 등박스 밝기(radiance)
  uGap: { value: 3 },                                // 옆 테이블까지
  uHalf: { value: new THREE.Vector2() },             // 경기면 반길이, 반폭
  uCloth: { value: new THREE.Color() },
  uAmbient: { value: new THREE.Color() },            // 천에 닿는 빛 가운데 등박스 말고 방에서 오는 몫
  uRoomCube: { value: null },
  uRoom: { value: new THREE.Vector3() },             // 방 반폭, 천에서 천장까지, 반길이
  uFloor: { value: 0 },
  uCubeAt: { value: new THREE.Vector3() },
  uWeave: { value: null },
};

const SHARED = /* glsl */`
uniform vec4 uBall[4]; uniform vec4 uCueA, uCueB; uniform vec4 uHand[${MAX_BLOCK}]; uniform float uHandOn;
uniform vec3 uLamp; uniform vec3 uLampL; uniform float uGap; uniform float uClothY; uniform vec2 uHalf;

// 네모난 등이 점 P의 면 N을 비추는 몫(0..1). 등 네 변을 도는 적분, 수평선 아래로 잘리는 몫은 구로 어림
vec3 edgeTerm(vec3 a, vec3 b) { float c = clamp(dot(a, b), -0.9999, 0.9999); float th = acos(c); return cross(a, b) * (th / max(sin(th), 1e-4)); }
float lampForm(vec3 P, vec3 N) {
  vec3 a = normalize(vec3(-uLamp.x, uLamp.y, -uLamp.z) - P), b = normalize(vec3(uLamp.x, uLamp.y, -uLamp.z) - P);
  vec3 c = normalize(vec3(uLamp.x, uLamp.y, uLamp.z) - P), d = normalize(vec3(-uLamp.x, uLamp.y, uLamp.z) - P);
  vec3 f = (edgeTerm(a, b) + edgeTerm(b, c) + edgeTerm(c, d) + edgeTerm(d, a)) / 6.2831853;
  if (f.y < 0.0) f = -f;
  float l = length(f), nl = dot(f, N) / l, w = sqrt(l);
  return l * (nl > w ? nl : nl > -w ? (nl + w) * (nl + w) / (4.0 * w) : 0.0);
}

// 등을 6x3칸으로 나눠 칸마다 가려졌는지 봄. 칸 사이는 가장자리를 칸 크기만큼 흐려서 메움
float lampSeen(vec3 P, vec3 N) {
  bool near = false;
  for (int k = 0; k < 4; k++) if (uBall[k].w > 0.0 && distance(P, uBall[k].xyz) < uBall[k].w * 7.0) near = true;
  bool cue = false;
  if (uCueA.w > 0.0) {
    vec3 ab = uCueB.xyz - uCueA.xyz; float h = clamp(dot(P - uCueA.xyz, ab) / dot(ab, ab), 0.0, 1.0); vec3 q = uCueA.xyz + ab * h;
    if (distance(P, q) < 0.10 + q.y * 1.6) cue = true;
  }
  bool hand = uHandOn > 0.5 && distance(P, uHand[0].xyz) < 0.42;
  if (!near && !cue && !hand) return 1.0;
  float sum = 0.0, tot = 0.0;
  for (int i = 0; i < 6; i++) for (int j = 0; j < 3; j++) {
    vec3 d = vec3((float(i) - 2.5) / 3.0 * uLamp.x, uLamp.y, (float(j) - 1.0) * 0.6667 * uLamp.z) - P;
    float l2 = dot(d, d); vec3 D = d / sqrt(l2);
    float w = max(dot(N, D), 0.0) * D.y / l2, v = 1.0;
    if (near) for (int k = 0; k < 4; k++) {
      vec3 oc = uBall[k].xyz - P; float b = dot(oc, D);
      if (uBall[k].w > 0.0 && b > 0.0) { float r = uBall[k].w, s = b * 0.17 + 0.0006; v *= smoothstep(r - s, r + s, sqrt(max(dot(oc, oc) - b * b, 0.0))); }
    }
    if (hand) for (int k = 0; k < ${MAX_BLOCK}; k++) {
      vec3 oc = uHand[k].xyz - P; float b = dot(oc, D);
      if (uHand[k].w > 0.0 && b > 0.0) { float r = uHand[k].w, s = b * 0.17 + 0.002; v *= smoothstep(r - s, r + s, sqrt(max(dot(oc, oc) - b * b, 0.0))); }
    }
    if (cue) {   // 빛줄기와 큐 축이 가장 가까운 거리
      vec3 e = uCueB.xyz - uCueA.xyz, o = uCueA.xyz - P; float ee = dot(e, e), ed = dot(e, D), eo = dot(e, o), od = dot(o, D);
      float t = clamp((ed * od - eo) / max(ee - ed * ed, 1e-5), 0.0, 1.0); vec3 q = o + e * t; float b = dot(q, D);
      if (b > 0.0) { float r = mix(uCueA.w, uCueB.w, t), s = b * 0.15 + 0.0006, g = sqrt(max(dot(q, q) - b * b, 0.0)); v *= 1.0 - (1.0 - smoothstep(-s, s, g - r)) * min(1.0, 2.0 * r / (r + s)); }
    }
    sum += w * v; tot += w;
  }
  return tot > 0.0 ? sum / tot : 1.0;
}
// 가까운 공이 둘레 빛을 막는 몫
float ballOcc(vec3 P, vec3 N) {
  float a = 1.0;
  for (int k = 0; k < 4; k++) if (uBall[k].w > 0.0) { vec3 d = uBall[k].xyz - P; float l2 = dot(d, d); a *= 1.0 - clamp(dot(N, d) / sqrt(l2), 0.0, 1.0) * min(uBall[k].w * uBall[k].w / l2, 1.0) * 0.92; }
  return a;
}
// 등박스 판이 반사 방향 R에 보이는 밝기(0..1). soft = 표면 거칠기만큼 흐림. 판은 세 칸
float lampMirror(vec3 P, vec3 R, float cz, float soft) {
  if (R.y < 0.02 || abs(P.x) > uHalf.x + 0.4 || abs(P.z - cz) > uHalf.y + 0.4) return 0.0;   // 벽과 가구에는 안 비침
  float t = (uLamp.y - P.y) / R.y; vec3 q = P + R * t; q.z -= cz; float s = soft * t + 0.004;
  float x = smoothstep(uLamp.x + s, uLamp.x - s, abs(q.x)) * smoothstep(uLamp.z + s, uLamp.z - s, abs(q.z));
  float bar = abs(abs(q.x) - uLamp.x / 3.0);
  return x * mix(1.0, smoothstep(0.013 - s, 0.017 + s, bar), clamp(0.03 / s, 0.0, 1.0));
}
`;

// Blender에서 온 재질에 구운 빛을 얹음. 환경맵은 반짝임(specular)에만 쓰고, 어두운 구석에선 그 반짝임도 줄임
// kind: "room" 그대로 / "gloss" 등박스가 또렷이 비침(나무 틀) / "cloth" 공 그림자를 받는 천
// tex가 없으면(가는 물건) 꼭짓점 색에 구운 빛이 들어 있음
export function bakeLit(mat, tex, scale, kind, env) {
  if (kind !== "cloth") scale *= ROOM_LIFT;
  if (tex) { mat.lightMap = tex; mat.lightMapIntensity = scale * Math.PI; } else mat.vertexColors = true;
  mat.envMap = env; mat.envMapIntensity = mat.roughness > 0.8 ? 0.25 : 1;    // 천과 카펫 같은 거친 면은 뿌연 반짝임이 끼지 않게
  const shadow = kind !== "room", K = (scale * Math.PI).toFixed(5);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <project_vertex>", "#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    const lightFrom = tex ? "vec3 baked = texture2D(lightMap, vLightMapUv).rgb * lightMapIntensity;" : `vec3 baked = vColor.rgb * ${K};`;
    if (!tex) sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW;\n" + SHARED + (kind === "cloth" ? CLOTH_DETAIL : ""))
      .replace("#include <lights_fragment_maps>", `
        vec3 wp = vec3(vW.x, vW.y - uClothY, vW.z), wn = normalize(inverseTransformDirection(normal, viewMatrix));
        float seen = 1.0, occ = 1.0;
        ${shadow ? "if (abs(wp.z) < uGap * 0.5) { seen = lampSeen(wp + wn * 0.0004, wn); occ = ballOcc(wp, wn); }" : ""}
        float lit = seen * 0.86 + occ * 0.14;
        ${lightFrom}
        irradiance += baked * lit;
        #ifdef USE_ENVMAP
        radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * lit * mix(smoothstep(0.0, 0.25, dot(baked, vec3(0.333))), 1.0, ${tex ? "metalnessFactor" : "0.0"});   // 가는 철사는 반짝이면 점선처럼 끊겨 보임
        #endif`)
      .replace("#include <opaque_fragment>", `
        ${kind !== "cloth" ? "outgoingLight += baked * lit * RECIPROCAL_PI * 0.04 * roughnessFactor * (1.0 - metalnessFactor);   // 거친 면의 옅은 겉면 반사" : ""}
        ${kind === "gloss" ? `{
          vec3 V = normalize(vW - cameraPosition), R = reflect(V, wn); float ndv = clamp(-dot(V, wn), 0.0, 1.0);
          float F = 0.045 + 0.955 * pow(1.0 - ndv, 5.0) * (1.0 - material.roughness * 0.6);
          outgoingLight += mix(vec3(F), material.specularColor, metalnessFactor) * uLampL * lampMirror(wp, R, floor(wp.z / uGap + 0.5) * uGap, material.roughness * material.roughness * 3.4) * mix(seen, 1.0, 0.4) * 0.8;
        }` : ""}
        ${kind === "cloth" ? `{
          vec3 V = normalize(cameraPosition - vW); float g = 1.0 - clamp(dot(V, wn), 0.0, 1.0);
          outgoingLight += irradiance * RECIPROCAL_PI * (vec3(0.022) + vec3(0.042, 0.071, 0.118) * g * g * g);   // 겉면 반사와, 비스듬히 보면 잔털이 받는 빛
        }` : ""}
        #include <opaque_fragment>`);
    if (kind === "cloth") sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= clothDetail(vW);");
  };
  mat.customProgramCacheKey = () => "bake-" + kind + (tex ? "" : K);
  mat.needsUpdate = true;
  return mat;
}

// 천 결: 가까이서만 보이는 짜임과 멀리서도 보이는 얼룩. 그림은 tex/cloth.webp (R 짜임, G 얼룩)
const CLOTH_DETAIL = /* glsl */`
uniform sampler2D uWeave;
float clothDetail(vec3 w) {
  float weave = texture2D(uWeave, w.xz * 14.0).r, blot = texture2D(uWeave, w.xz * 0.55 + 0.21).g;
  return (0.80 + 0.40 * weave) * (0.90 + 0.20 * blot);
}`;

// 공: 등박스, 파란 천, 쿠션, 옆 공, 방이 비치는 페놀 수지
export function ballMaterial(map, index) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, map: { value: map }, uMe: { value: index } },
    vertexShader: /* glsl */`varying vec3 vP, vN; varying vec2 vUv2;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv2 = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      varying vec3 vP, vN; varying vec2 vUv2;
      uniform sampler2D map; uniform int uMe; uniform vec3 uBallColor[4]; uniform vec3 uCloth, uAmbient, uRoom, uCubeAt; uniform float uFloor; uniform samplerCube uRoomCube;
      ${SHARED}
      vec3 clothAt(vec3 q) { return uCloth * (uLampL * lampForm(q, vec3(0.0, 1.0, 0.0)) + uAmbient); }
      // 공 겉 색: 등, 방, 천에서 되비친 파란 빛
      vec3 skin(vec3 P, vec3 N, vec3 albedo, vec3 under) {
        float self = 0.95 * (1.0 - 0.80 * smoothstep(0.0, -1.0, N.y));   // 바닥 쪽은 제 그림자 진 천을 봄
        return albedo * (uLampL * lampForm(P, N) + uAmbient * (0.5 + 0.5 * N.y) + under * (0.5 - 0.5 * N.y) * self);
      }
      vec3 room(vec3 P, vec3 R) {   // 방 상자에 맞춰 어긋남을 바로잡은 cubemap
        vec3 lo = vec3(-uRoom.x, uFloor, -uRoom.z), hi = uRoom, inv = 1.0 / (R + vec3(1e-6));
        vec3 t = max((hi - P) * inv, (lo - P) * inv); float k = min(min(t.x, t.y), t.z);
        vec3 d = P + R * k - uCubeAt; return textureCube(uRoomCube, d).rgb;
      }
      void main() {
        vec3 P = vec3(vP.x, vP.y - uClothY, vP.z), N = normalize(vN), V = normalize(vP - cameraPosition);
        vec3 albedo = texture2D(map, vUv2).rgb;
        vec3 under = clothAt(vec3(P.x, 0.0, P.z));
        vec3 col = skin(P, N, albedo, under);
        // 옆 공이 가리고 물들임
        for (int k = 0; k < 4; k++) if (k != uMe && uBall[k].w > 0.0) {
          vec3 d = uBall[k].xyz - P; float l2 = dot(d, d), o = clamp(dot(N, d) / sqrt(l2), 0.0, 1.0) * min(uBall[k].w * uBall[k].w / l2, 1.0);
          col = col * (1.0 - o * 0.8) + albedo * uBallColor[k] * uLampL * 0.10 * o;
        }
        vec3 R = reflect(V, N);
        float F = 0.05 + 0.95 * pow(1.0 - clamp(-dot(V, N), 0.0, 1.0), 5.0);
        vec3 spec; float best = 1e9; int hit = -1;
        for (int k = 0; k < 4; k++) if (k != uMe && uBall[k].w > 0.0) {
          vec3 oc = P - uBall[k].xyz; float b = dot(oc, R), c = dot(oc, oc) - uBall[k].w * uBall[k].w, h = b * b - c;
          if (h > 0.0 && b < 0.0) { float t = -b - sqrt(h); if (t < best) { best = t; hit = k; } }
        }
        if (hit >= 0) {
          vec3 q = P + R * best, n = normalize(q - uBall[hit].xyz), a = uBallColor[hit];
          spec = skin(q, n, a, clothAt(vec3(q.x, 0.0, q.z))) + 0.05 * uLampL * lampMirror(q, reflect(R, n), 0.0, 0.01);
        } else {
          // 쿠션(코끝 선에 선 낮은 벽), 천, 방 순서로 만남
          vec2 tw = (sign(R.xz) * uHalf - P.xz) / (R.xz + sign(R.xz) * 1e-6 + 1e-7); float tc = min(tw.x, tw.y); float yc = P.y + R.y * tc;
          if (yc < 0.0) { vec3 q = P + R * (-P.y / R.y); vec3 c = clothAt(q); float own = length(q.xz - uBall[uMe].xz) / uBall[uMe].w; spec = c * mix(0.25, 1.0, smoothstep(0.2, 1.7, own)) * ballOcc(q + vec3(0.0, 0.0005, 0.0), vec3(0.0, 1.0, 0.0)); }
          else if (yc < 0.046 && tc > 0.0) spec = clothAt(P + R * tc) * mix(0.45, 0.9, yc / 0.046);
          else spec = room(P, R);
          spec += uLampL * lampMirror(P, R, 0.0, 0.007);
        }
        col = col * (1.0 - F) + spec * F;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// 필름 톤: three의 AgX에서 밝기 곡선만 Blender "AgX Medium High Contrast"에 맞춘 식으로 바꿈
// (흰색, 천색, 빨강, 갈색을 14스톱에 걸쳐 재서 맞춤, 평균 오차 2/255)
export function useFilmTone(renderer) {
  const chunk = THREE.ShaderChunk, agx = chunk.tonemapping_pars_fragment, from = agx.indexOf("vec3 AgXToneMapping("), body = agx.slice(from, agx.indexOf("\n}", from) + 2);
  const film = body.replace("AgXToneMapping", "CustomToneMapping").replace("agxDefaultContrastApprox( color )", "clamp( 1.0147 * pow( 1.0 + exp( - 11.4555 * ( color - 0.6584 ) ), vec3( - 0.7912 ) ), 0.0, 1.0 )");
  chunk.tonemapping_pars_fragment = agx.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", film);
  renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.0;
}
