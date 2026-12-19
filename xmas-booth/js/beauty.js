// 카메라 화면이나 찍어 둔 사진 한 장을 보정해서 그린다.
// 피부 매끈(가장자리를 살리는 흐림), 밝기, 얼굴 갸름, 눈 키우기, 색감을 셰이더 한 번에 처리한다.
// 라이브 화면과 저장 사진이 같은 함수를 지나서 미리 본 모습 그대로 저장된다.

import { PHOTO_W, PHOTO_H } from "./sizes.js";

const VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_p;
void main() {
  v_p = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_tex;
uniform vec4 u_crop;      // 원본에서 잘라 쓸 칸(x, y, 너비, 높이), 0~1
uniform float u_mirror;
uniform float u_aspect;   // 출력 가로/세로
uniform vec2 u_texel;     // 원본 한 픽셀 크기
uniform float u_face;     // 얼굴을 찾았으면 1
uniform vec2 u_eyeL, u_eyeR;
uniform float u_eyeRad;
uniform vec2 u_jawL, u_jawR, u_jawTo;
uniform float u_jawRad;
uniform vec2 u_faceC, u_faceR;
uniform float u_blurPx;
uniform float u_smooth, u_slim, u_eye, u_bright;
uniform int u_tone;       // 0 화사, 1 원본 색, 2 흑백

// 이웃 색이 얼마나 달라도 섞을지. 작을수록 잡티까지 섞고, 크면 눈썹, 입술 가장자리까지 지킨다.
const float COLOR_TOLERANCE = 22.0;
in vec2 v_p;
out vec4 o;

vec2 toTex(vec2 p) {
  float x = u_mirror > 0.5 ? 1.0 - p.x : p.x;
  return u_crop.xy + vec2(x, p.y) * u_crop.zw;
}

// 둥근 범위 안을 가운데 쪽에서 뽑아 와서 크게 보이게 한다.
vec2 bulge(vec2 p, vec2 c, float r, float s) {
  float l = length((p - c) * vec2(u_aspect, 1.0));
  if (l >= r) return p;
  float t = l / r;
  return c + (p - c) * (1.0 - s * (1.0 - t * t));
}

// from 둘레의 살을 to 쪽으로 민다. 바깥에서 뽑아 오면 안으로 들어간 것처럼 보인다.
vec2 push(vec2 p, vec2 from, vec2 to, float r, float s) {
  float l = length((p - from) * vec2(u_aspect, 1.0));
  if (l >= r) return p;
  float t = 1.0 - (l * l) / (r * r);
  return p - (to - from) * s * t * t;
}

float skinMask(vec3 c) {
  float cb = 0.5 - 0.168736 * c.r - 0.331264 * c.g + 0.5 * c.b;
  float cr = 0.5 + 0.5 * c.r - 0.418688 * c.g - 0.081312 * c.b;
  float m = smoothstep(0.50, 0.54, cr) * (1.0 - smoothstep(0.66, 0.70, cr));
  m *= smoothstep(0.28, 0.32, cb) * (1.0 - smoothstep(0.50, 0.54, cb));
  return m;
}

void main() {
  vec2 p = v_p;
  if (u_face > 0.5) {
    p = push(p, u_jawL, u_jawTo, u_jawRad, 0.16 * u_slim);
    p = push(p, u_jawR, u_jawTo, u_jawRad, 0.16 * u_slim);
    p = bulge(p, u_eyeL, u_eyeRad, 0.28 * u_eye);
    p = bulge(p, u_eyeR, u_eyeRad, 0.28 * u_eye);
  }
  vec2 uv = toTex(p);
  vec3 c0 = texture(u_tex, uv).rgb;

  // 가장자리를 살리는 흐림: 색이 비슷한 이웃만 섞는다.
  vec3 sum = c0;
  vec3 plain = c0;
  float wsum = 1.0;
  for (int ring = 1; ring <= 3; ring++) {
    float rr = float(ring) / 3.0;
    float spatial = exp(-rr * rr * 1.5);
    for (int k = 0; k < 8; k++) {
      float a = (float(k) + 0.5 * float(ring)) * 0.785398;
      vec2 off = vec2(cos(a), sin(a)) * u_blurPx * rr * u_texel;
      vec3 c = texture(u_tex, uv + off).rgb;
      vec3 d = c - c0;
      float w = spatial * exp(-dot(d, d) * COLOR_TOLERANCE);
      sum += c * w;
      wsum += w;
      plain += c;
    }
  }
  vec3 smoothed = sum / wsum;
  plain /= 25.0;

  float mask = skinMask(c0);
  if (u_face > 0.5) {
    vec2 q = (v_p - u_faceC) / u_faceR;
    mask *= 1.0 - smoothstep(0.85, 1.15, length(q));
  }
  vec3 c = mix(c0, smoothed, clamp(u_smooth * mask * 1.1, 0.0, 1.0));

  // 밝기: 어두운 곳을 들어 올리고 대비를 조금 눕힌다(플래시 받은 느낌).
  float b = u_bright;
  c = 1.0 - pow(1.0 - clamp(c, 0.0, 1.0), vec3(1.0 + 0.9 * b));
  c = mix(c, vec3(1.0), 0.05 * b);

  if (u_tone == 0) {
    // 화사: 분홍빛을 아주 조금, 채도는 살짝 낮추고 밝은 곳만 은은히 번지게.
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, 0.9);
    c *= vec3(1.025, 0.995, 1.0);
    vec3 glow = plain * plain;
    c = 1.0 - (1.0 - c) * (1.0 - 0.18 * glow);
  } else if (u_tone == 2) {
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    l = smoothstep(0.02, 0.98, l);
    c = vec3(l);
  }
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

// 얼굴 점 번호(MediaPipe 얼굴 그물 478점)
const LM = {
  irisR: 468, irisL: 473,
  eyeRout: 33, eyeRin: 133, eyeLin: 362, eyeLout: 263,
  jawR: 172, jawL: 397,
  noseTip: 4, chin: 152, brow: 10,
  cheekR: 234, cheekL: 454,
};

// 피부 흐림 반경 = 얼굴 너비 × 이 값(잡티 하나보다 넓게)
const BLUR_PER_FACE = 0.03;

export const NO_BEAUTY = { smooth: 0, bright: 0, slim: 0, eye: 0, tone: 1 };

export class Beauty {
  constructor(canvas) {
    this.canvas = canvas;
    canvas.width = PHOTO_W;
    canvas.height = PHOTO_H;
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: false });
    if (!gl) throw new Error("이 브라우저는 WebGL2를 쓸 수 없어요.");
    this.gl = gl;
    this.prog = link(gl, VERT, FRAG);
    this.u = {};
    const n = gl.getProgramParameter(this.prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(this.prog, i).name;
      this.u[name] = gl.getUniformLocation(this.prog, name);
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
  }

  // source: video나 canvas, face: 원본 기준 0~1 얼굴 점 배열이나 null
  draw(source, face, look, mirror = true) {
    const gl = this.gl;
    const sw = source.videoWidth || source.width;
    const sh = source.videoHeight || source.height;
    if (!sw || !sh) return;
    gl.viewport(0, 0, PHOTO_W, PHOTO_H);
    gl.useProgram(this.prog);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

    const crop = cropFor(sw, sh);
    const aspect = PHOTO_W / PHOTO_H;
    const u = this.u;
    gl.uniform1i(u.u_tex, 0);
    gl.uniform4f(u.u_crop, crop.x, crop.y, crop.w, crop.h);
    gl.uniform1f(u.u_mirror, mirror ? 1 : 0);
    gl.uniform1f(u.u_aspect, aspect);
    gl.uniform2f(u.u_texel, 1 / sw, 1 / sh);
    gl.uniform1f(u.u_smooth, look.smooth);
    gl.uniform1f(u.u_bright, look.bright);
    gl.uniform1f(u.u_slim, look.slim);
    gl.uniform1f(u.u_eye, look.eye);
    gl.uniform1i(u.u_tone, look.tone);

    if (face) {
      // 원본 좌표를 출력 좌표(잘라 내고 좌우 뒤집은 뒤)로 옮긴다.
      const at = (i) => {
        let x = (face[i].x - crop.x) / crop.w;
        const y = (face[i].y - crop.y) / crop.h;
        if (mirror) x = 1 - x;
        return [x, y];
      };
      const dist = (a, b) => Math.hypot((a[0] - b[0]) * aspect, a[1] - b[1]);
      const faceW = dist(at(LM.cheekR), at(LM.cheekL));
      const faceH = dist(at(LM.brow), at(LM.chin));
      const nose = at(LM.noseTip);
      const chin = at(LM.chin);
      const eyeW = (dist(at(LM.eyeRout), at(LM.eyeRin)) + dist(at(LM.eyeLin), at(LM.eyeLout))) / 2;
      gl.uniform1f(u.u_face, 1);
      gl.uniform2f(u.u_eyeL, ...at(LM.irisL));
      gl.uniform2f(u.u_eyeR, ...at(LM.irisR));
      gl.uniform1f(u.u_eyeRad, eyeW * 1.15);
      gl.uniform2f(u.u_jawL, ...at(LM.jawL));
      gl.uniform2f(u.u_jawR, ...at(LM.jawR));
      gl.uniform2f(u.u_jawTo, (nose[0] + chin[0]) / 2, (nose[1] + chin[1]) / 2);
      gl.uniform1f(u.u_jawRad, faceW * 0.42);
      const mid = at(LM.noseTip);
      gl.uniform2f(u.u_faceC, mid[0], mid[1] - faceH * 0.08);
      gl.uniform2f(u.u_faceR, (faceW * 0.62) / aspect, faceH * 0.72);
      // 흐림 반경은 얼굴 크기를 따라간다(가까이 오면 더 넓게).
      gl.uniform1f(u.u_blurPx, Math.max(2, faceW * crop.w * sw * BLUR_PER_FACE / aspect));
    } else {
      gl.uniform1f(u.u_face, 0);
      gl.uniform1f(u.u_blurPx, Math.max(2, sw * 0.006));
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

// 원본에서 출력 비율에 맞게 가운데를 잘라 낸다.
export function cropFor(sw, sh) {
  const want = PHOTO_W / PHOTO_H;
  const have = sw / sh;
  if (have > want) {
    const w = want / have;
    return { x: (1 - w) / 2, y: 0, w, h: 1 };
  }
  const h = have / want;
  return { x: 0, y: (1 - h) / 2, w: 1, h };
}

function link(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}
