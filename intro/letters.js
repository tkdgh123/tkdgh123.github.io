// 창업실 아홉 자모의 자리와 모양.
// 세 글자 모두 "초성 + 세로 모음 + 받침"이라 칸 나누는 규칙이 하나다.
const JAMO = ["ㅊ", "ㅏ", "ㅇ", "ㅇ", "ㅓ", "ㅂ", "ㅅ", "ㅣ", "ㄹ"];

const mix = (a, b, t) => a + (b - a) * t;

// 나눔값 9개: 글자 너비 셋, 글자마다 윗줄 높이 셋, 초성 너비 셋
const WORD = [1 / 3, 1 / 3, 1 / 3, 0.57, 0.57, 0.57, 0.62, 0.62, 0.62];

// k번 자모가 화면을 다 차지할 때의 나눔값
function openedAt(k) {
  const s = Math.floor(k / 3), part = k % 3, v = WORD.slice();
  for (let i = 0; i < 3; i++) v[i] = i === s ? 1 : 0;
  v[3 + s] = part === 2 ? 0 : 1;
  v[6 + s] = part === 1 ? 0 : 1;
  return v;
}

// 나눔값 → 자모 아홉 칸. 세로로 긴 화면에서는 글자를 위에서 아래로 쌓는다.
function cellRects(v, box) {
  const tall = box.h > box.w, out = [];
  const sum = v[0] + v[1] + v[2];
  let at = 0;
  for (let s = 0; s < 3; s++) {
    const m = Math.max(0, v[s]) / sum;
    const g = tall
      ? { x: box.x, y: box.y + at * box.h, w: box.w, h: m * box.h }
      : { x: box.x + at * box.w, y: box.y, w: m * box.w, h: box.h };
    at += m;
    const r = Math.min(1, Math.max(0, v[3 + s])), c = Math.min(1, Math.max(0, v[6 + s]));
    out.push(
      { x: g.x, y: g.y, w: g.w * c, h: g.h * r },
      { x: g.x + g.w * c, y: g.y, w: g.w * (1 - c), h: g.h * r },
      { x: g.x, y: g.y + g.h * r, w: g.w, h: g.h * (1 - r) },
    );
  }
  return out;
}

function inset(r, p) {
  const px = Math.min(p, r.w * 0.16), py = Math.min(p, r.h * 0.16);
  return { x: r.x + px, y: r.y + py, w: r.w - px * 2, h: r.h - py * 2 };
}
const mixRect = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });

function leg(g, topX, topY, footX, footY, t) {
  // 발끝을 수평으로 자른 사선 획
  g.beginPath();
  g.moveTo(topX - t / 2, topY); g.lineTo(topX + t / 2, topY);
  g.lineTo(footX + t / 2, footY); g.lineTo(footX - t / 2, footY);
  g.closePath(); g.fill();
}
function sioh(g, r, t) {
  const w = Math.min(t * 1.16, r.w * 0.345), cx = r.x + r.w / 2;
  leg(g, cx, r.y, r.x + w / 2, r.y + r.h, w);
  leg(g, cx, r.y, r.x + r.w - w / 2, r.y + r.h, w);
}

function ring(g, r, t, hole = 1) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, rx = r.w / 2, ry = r.h / 2;
  const k = Math.min(t, rx * 0.62, ry * 0.62);
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.closePath();
  if (hole > 0.001) { g.moveTo(cx + (rx - k) * hole, cy); g.ellipse(cx, cy, (rx - k) * hole, (ry - k) * hole, 0, 0, Math.PI * 2); g.closePath(); }
  g.fill("evenodd");
}

// ㅊ의 치수. 머리카락 장면이 같은 자리를 쓴다.
function chieuch(r, t) {
  const bar = Math.min(t, r.h * 0.19), tick = Math.min(t * 0.95, r.h * 0.17), gap = Math.min(t * 0.24, r.h * 0.045);
  return { bar, tick, gap, barY: r.y + tick + gap, tickW: Math.min(t, r.w * 0.36) };
}

const DRAW = [
  (g, r, t, noTick) => {
    const d = chieuch(r, t), cx = r.x + r.w / 2;
    g.beginPath();
    if (!noTick) g.rect(cx - d.tickW / 2, r.y, d.tickW, d.tick + d.gap + 1);
    g.rect(r.x, d.barY, r.w, d.bar); g.fill();
    sioh(g, { x: r.x, y: d.barY + d.bar - 1, w: r.w, h: r.y + r.h - d.barY - d.bar + 1 }, t);
  },
  (g, r, t, noTick) => {
    const w = Math.min(t, r.w * 0.52), h = Math.min(t * 0.92, r.h * 0.3);
    g.beginPath(); g.rect(r.x, r.y, w, r.h);
    if (!noTick) g.rect(r.x, r.y + r.h / 2 - h / 2, r.w, h);
    g.fill();
  },
  (g, r, t) => ring(g, r, t),
  (g, r, t) => ring(g, r, t),
  (g, r, t, noTick) => {
    const w = Math.min(t, r.w * 0.52), h = Math.min(t * 0.92, r.h * 0.3);
    g.beginPath(); g.rect(r.x + r.w - w, r.y, w, r.h);
    if (!noTick) g.rect(r.x, r.y + r.h / 2 - h / 2, r.w, h);
    g.fill();
  },
  (g, r, t) => {
    const w = Math.min(t, r.w * 0.3), h = Math.min(t * 0.86, r.h * 0.26);
    g.beginPath(); g.rect(r.x, r.y, w, r.h);
    g.rect(r.x + r.w - w, r.y, w, r.h);
    g.rect(r.x, r.y + r.h - h, r.w, h);
    g.rect(r.x, r.y + (r.h - h) * 0.46, r.w, h);
    g.fill();
  },
  (g, r, t) => sioh(g, r, t),
  (g, r, t) => { const w = Math.min(t, r.w * 0.62); g.fillRect(r.x + r.w / 2 - w / 2, r.y, w, r.h); },
  (g, r, t) => {
    const w = Math.min(t, r.w * 0.3), h = Math.min(t * 0.8, r.h * 0.22), m = r.y + (r.h - h) / 2;
    g.beginPath(); g.rect(r.x, r.y, r.w, h);
    g.rect(r.x + r.w - w, r.y, w, m + h - r.y);
    g.rect(r.x, m, r.w, h);
    g.rect(r.x, m, w, r.y + r.h - m);
    g.rect(r.x, r.y + r.h - h, r.w, h);
    g.fill();
  },
];
