// 자모 아홉 개가 열렸을 때 하는 짓. 모두 play(g, cell, letter, t, a, now, ptr, dt)
//  cell 놀 자리(다 열리면 화면 절반), letter 글자 자리, t 획 두께, a 열린 정도 0~1, ptr 마우스(이 칸 안에 있을 때만), whole 칸 전체
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const TAU = Math.PI * 2;
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// ㅊ 교수님 머리 뽑기: 맨 위 획이 머리카락. 당기면 뽑혀서 ㅈ이 된다.
const hair = { x: 0, y: 0, vx: 0, vy: 0, out: 0, fall: null };
function profHair(g, c, r, t, a, now, ptr, dt) {
  g.fillStyle = "#f3f1e7";
  DRAW[0](g, r, t, true);
  const d = chieuch(r, t), root = { x: r.x + r.w / 2, y: d.barY + d.bar * 0.3 };
  const len = Math.min(r.h * 0.42, d.barY - c.y + d.bar * 0.2 + r.h * 0.1);
  let goal = { x: root.x + Math.sin(now * 1.7) * len * 0.35, y: root.y - len * (0.92 + 0.06 * Math.sin(now * 3.1)) };
  if (ptr && Math.hypot(ptr.x - root.x, ptr.y - root.y) < len * 2.2) goal = { x: ptr.x, y: ptr.y };
  if (!hair.x) { hair.x = root.x; hair.y = root.y - len; }
  hair.vx += ((goal.x - hair.x) * 160 - hair.vx * 11) * dt;
  hair.vy += ((goal.y - hair.y) * 160 - hair.vy * 11) * dt;
  hair.x += hair.vx * dt; hair.y += hair.vy * dt;
  const pulled = Math.hypot(hair.x - root.x, hair.y - root.y);
  if (ptr && pulled > len * 1.45 && hair.out <= 0) {
    hair.out = 1.5;
    hair.fall = { x: (hair.x + root.x) / 2, y: (hair.y + root.y) / 2, vx: hair.vx * 0.15, vy: -260, a: Math.atan2(hair.y - root.y, hair.x - root.x), l: pulled };
  }
  g.fillStyle = "#0b0b0c";
  const strand = (x0, y0, x1, y1, w, bend) => {
    const nx = -(y1 - y0), ny = x1 - x0, n = Math.hypot(nx, ny) || 1, mx = (x0 + x1) / 2 + nx * bend, my = (y0 + y1) / 2 + ny * bend;
    g.beginPath(); g.moveTo(x0 - (nx / n) * w / 2, y0 - (ny / n) * w / 2);
    g.quadraticCurveTo(mx - (nx / n) * w / 2, my - (ny / n) * w / 2, x1, y1);
    g.quadraticCurveTo(mx + (nx / n) * w / 2, my + (ny / n) * w / 2, x0 + (nx / n) * w / 2, y0 + (ny / n) * w / 2);
    g.fill();
  };
  if (hair.out > 0) {
    hair.out -= dt;
    const f = hair.fall; f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += 5 * dt;
    strand(f.x - Math.cos(f.a) * f.l / 2, f.y - Math.sin(f.a) * f.l / 2, f.x + Math.cos(f.a) * f.l / 2, f.y + Math.sin(f.a) * f.l / 2, d.tickW * 0.3, 0.2);
    if (hair.out <= 0) { hair.x = root.x; hair.y = root.y; }
  } else strand(root.x, root.y, hair.x, hair.y, d.tickW * mix(1, 0.34, a), clamp((hair.x - goal.x) / 400, -0.3, 0.3) + 0.12 * Math.sin(now * 1.7));
}

// ㅏ 학과 진로 지도: 기둥은 갈림길 이정표, 판자가 기둥을 축으로 돌며 다른 직무를 가리킨다
const BOARDS = [["데이터 분석", 0, "#ffc91a", "#0b0b0c", 0], ["IT 기획", 0.31, "#ffffff", "#11204a", 2.1], ["마케팅", 0.62, "#ff5a3c", "#0b0b0c", 4.2]];
// 글자는 크기가 바뀔 때마다 새로 그리면 느려서, 다 열렸을 때 크기로 한 번 찍어 두고 늘여 쓴다
const SIGN_FONT = 'px "Pretendard Variable", Pretendard, sans-serif', signs = new Map();
const signSize = (name, H, L) => Math.min(H * 0.5, L * 1.02 / (name.length * 0.9));
function sign(name, ink, px) {
  const key = name + Math.round(px); if (signs.has(key)) return signs.get(key);
  signs.set(key, null);
  const font = "800 " + px + SIGN_FONT;
  document.fonts.load(font, name).then(() => {
    const pic = document.createElement("canvas"), q = pic.getContext("2d"); pic.width = px * name.length; pic.height = px * 1.4;
    q.font = font; q.letterSpacing = "-0.05em"; q.textAlign = "center"; q.textBaseline = "middle"; q.fillStyle = ink; q.fillText(name, pic.width / 2, pic.height / 2);
    signs.set(key, pic);
  });
  return null;
}
function jobmap(g, c, r, t, a, now, ptr, dt, cell, spot) {
  const w0 = Math.min(t, r.w * 0.52), h0 = Math.min(t * 0.92, r.h * 0.3), w = w0 * mix(1, 0.42, a);
  const axis = mix(r.x + w0 / 2, r.x + r.w / 2, a), H = Math.min(r.h * 0.2, r.w * 0.34), L = r.w * 0.6;
  g.fillStyle = "#fff"; g.fillRect(axis - w / 2, r.y, w, r.h);
  if (a < 0.4) { g.globalAlpha = 1 - a / 0.4; g.fillRect(axis, r.y + r.h / 2 - h0 / 2, r.w - w0 / 2, h0); g.globalAlpha = 1; }
  BOARDS.forEach(([name, y, col, ink, lag], i) => {
    // 바람에 흔들리다가 이따금 반대쪽으로 휙 돈다
    const beat = (now + lag) / 3.4, turn = Math.floor(beat), f = clamp((beat - turn) * 2.6), e = 1 - (1 - f) ** 3;
    const yaw = (turn + e + i) * Math.PI + Math.sin(now * 2 + lag) * 0.16 + Math.sin(f * 14) * (1 - f) * 0.3;
    const cos = Math.cos(yaw), near = 1 + Math.sin(yaw) * 0.16, back = 1 - Math.sin(yaw) * 0.05, top = r.y + r.h * (0.07 + y * 0.78), mid = top + H / 2;
    const px = u => axis + cos * L * a * u, hh = u => H / 2 * mix(1, near, Math.max(0, u)) * (u < 0 ? back : 1);
    g.fillStyle = col; g.beginPath();
    g.moveTo(px(-0.3), mid - hh(-0.3)); g.lineTo(px(0.82), mid - hh(0.82)); g.lineTo(px(1), mid); g.lineTo(px(0.82), mid + hh(0.82)); g.lineTo(px(-0.3), mid + hh(-0.3));
    g.closePath(); g.fill();
    const px0 = signSize(name, Math.min(spot.h * 0.2, spot.w * 0.34), spot.w * 0.6) * spot.scale, pic = a > 0.02 && sign(name, ink, px0);
    if (pic && a > 0.5 && Math.abs(cos) > 0.12) {
      const k = signSize(name, H, L) / px0;
      g.save(); g.translate(px(0.27), mid); g.scale(Math.abs(cos) * k, (near * 0.5 + 0.5) * k); g.drawImage(pic, -pic.width / 2, -pic.height * 0.48); g.restore();
    }
  });
}

// ㅇ 당구 4구: 고리가 메워져 빨간 공이 되고, 흰 공과 노란 공이 점무늬를 굴리며 부딪친다
const spun = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
const balls = [{ x: .2, y: .75, vx: 1.1, vy: -.7, c: "#fff", dot: "#e5271b", shade: "#cfd6df", m: spun() }, { x: .8, y: .2, vx: -.8, vy: .9, c: "#ffc928", dot: "#0b0b0c", shade: "#e0a200", m: spun() }];
const red = { x: 0, y: 0, vx: 0, vy: 0, m: spun() };
const DOT_SIN = 0.2, DOT_COS = Math.sqrt(1 - DOT_SIN * DOT_SIN); // 점의 반지름(공 반지름의 배)
const DOTS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
// 굴러간 거리만큼 공의 방향 행렬을 돌린다
function roll(m, dx, dy, R) {
  const d = Math.hypot(dx, dy); if (d < 1e-4) return;
  const th = d / R, ax = -dy / d, ay = dx / d, co = Math.cos(th), si = Math.sin(th), k = 1 - co;
  const q = [co + ax * ax * k, ax * ay * k, ay * si, ax * ay * k, co + ay * ay * k, -ax * si, -ay * si, ax * si, co], n = m.slice();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[i * 3 + j] = q[i * 3] * n[j] + q[i * 3 + 1] * n[3 + j] + q[i * 3 + 2] * n[6 + j];
}
roll(red.m, 0.6, 0.45, 1); // 점이 비스듬히 보이는 자세에서 시작
function ball(g, x, y, R, col, shade, dot, m) {
  if (R < 0.5) return;
  g.save(); g.beginPath(); g.arc(x, y, R, 0, TAU); g.clip();
  g.fillStyle = shade; g.fillRect(x - R, y - R, R * 2, R * 2);
  g.fillStyle = col; g.beginPath(); g.arc(x - R * 0.13, y - R * 0.15, R, 0, TAU); g.fill();
  g.fillStyle = dot;
  for (const [a, b, c] of DOTS) {
    const dx = m[0] * a + m[1] * b + m[2] * c, dy = m[3] * a + m[4] * b + m[5] * c, dz = m[6] * a + m[7] * b + m[8] * c;
    if (dz < -DOT_SIN) continue;
    // 점은 구면 위의 작은 원. 뒤로 넘어간 부분은 공의 테두리로 당겨 납작한 판처럼 튀어나오지 않게 한다
    const flat = Math.hypot(dx, dy) || 1, ux = flat > 0.01 ? -dy / flat : 1, uy = flat > 0.01 ? dx / flat : 0;
    const vx = -dz * uy, vy = dz * ux, vz = dx * uy - dy * ux;
    g.beginPath();
    for (let i = 0; i < 40; i++) {
      const co = Math.cos(i / 40 * TAU) * DOT_SIN, si = Math.sin(i / 40 * TAU) * DOT_SIN;
      let px = dx * DOT_COS + ux * co + vx * si, py = dy * DOT_COS + uy * co + vy * si; const pz = dz * DOT_COS + vz * si;
      if (pz < 0) { const l = Math.hypot(px, py) || 1; px /= l; py /= l; }
      g.lineTo(x + px * R, y + py * R);
    }
    g.fill();
  }
  g.restore();
}
function billiards(g, c, r, t, a, now, ptr, dt) {
  const R = Math.min(r.w, r.h) / 2, cx = r.x + r.w / 2, cy = r.y + r.h / 2, q = mix(1, 0.72, a);
  red.vx += (-red.x * 26 - red.vx * 3.4) * dt; red.vy += (-red.y * 26 - red.vy * 3.4) * dt;
  red.x += red.vx * dt; red.y += red.vy * dt; roll(red.m, red.vx * dt * R, red.vy * dt * R, R * q);
  if (a < 0.98) {
    const rx = mix(r.w / 2, R * q, a), ry = mix(r.h / 2, R * q, a);
    g.fillStyle = "#e5271b"; ring(g, { x: cx - rx + red.x * R, y: cy - ry + red.y * R, w: rx * 2, h: ry * 2 }, t, 1 - a);
  } else ball(g, cx + red.x * R, cy + red.y * R, R * q, "#e5271b", "#b81a12", "#fff", red.m);
  const s = R * 0.32;
  for (const b of balls) {
    if (ptr) { const dx = b.x * c.w + c.x - ptr.x, dy = b.y * c.h + c.y - ptr.y, d = Math.hypot(dx, dy) || 1; if (d < s * 2.4) { b.vx += dx / d * 9 * dt; b.vy += dy / d * 9 * dt; } }
    const v = Math.hypot(b.vx, b.vy) || 1, keep = v < 0.7 ? 1 + dt * 0.8 : 1 - dt * 0.35;
    b.vx *= keep; b.vy *= keep;
    const x0 = c.x + b.x * c.w, y0 = c.y + b.y * c.h;
    let x = x0 + b.vx * c.h * 0.8 * dt, y = y0 + b.vy * c.h * 0.8 * dt;
    if (x < c.x + s) { x = c.x + s; b.vx = Math.abs(b.vx); } if (x > c.x + c.w - s) { x = c.x + c.w - s; b.vx = -Math.abs(b.vx); }
    if (y < c.y + s) { y = c.y + s; b.vy = Math.abs(b.vy); } if (y > c.y + c.h - s) { y = c.y + c.h - s; b.vy = -Math.abs(b.vy); }
    const dx = x - (cx + red.x * R), dy = y - (cy + red.y * R), d = Math.hypot(dx, dy) || 1, near = R * q + s;
    if (d < near) {
      const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
      if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; red.vx += vn * nx * 1.6; red.vy += vn * ny * 1.6; }
      x = cx + red.x * R + nx * near; y = cy + red.y * R + ny * near;
    }
    // 두 공끼리 겹치면 서로 튕긴다
    const o = balls[b === balls[0] ? 1 : 0], ox = c.x + o.x * c.w, oy = c.y + o.y * c.h, od = Math.hypot(x - ox, y - oy) || 1;
    if (od < s * 2) { const nx = (x - ox) / od, ny = (y - oy) / od, vn = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny; if (vn < 0) { b.vx -= vn * nx; b.vy -= vn * ny; o.vx += vn * nx; o.vy += vn * ny; } x = ox + nx * s * 2; y = oy + ny * s * 2; }
    if (Math.hypot(x - x0, y - y0) < s) roll(b.m, x - x0, y - y0, s);
    b.x = (x - c.x) / c.w; b.y = (y - c.y) / c.h;
    ball(g, x, y, s * clamp(a * 1.6), b.c, b.shade, b.dot, b.m);
  }
}

// ㅇ 술술: 말하는 입. "어…"에서 멈칫했다가 술술 나온다
function sulsul(g, c, r, t, a, now) {
  const beat = now % 4.2, talk = beat < 1.3 ? 0.16 + 0.05 * Math.sin(now * 5) : clamp(Math.abs(Math.sin(now * 8.3)) * 0.65 + Math.abs(Math.sin(now * 5.1)) * 0.45, 0.1, 1);
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, R = Math.min(r.w, r.h) / 2, N = 160;
  const rx = mix(r.w / 2, R, a), ry = mix(r.h / 2, R, a), k = Math.min(t, rx * 0.62, ry * 0.62);
  g.fillStyle = "#0b0b0c"; g.beginPath();
  for (let i = 0; i < N; i++) {
    const u = i / N * TAU, z = 1 + a * talk * 0.085 * Math.sin(u * 14 + now * 9) * Math.sin(u * 3 - now * 2);
    g.lineTo(cx + Math.cos(u) * rx * z, cy + Math.sin(u) * ry * z);
  }
  g.closePath();
  const mw = (rx - k) * mix(1, 0.86 + 0.14 * talk, a), mh = (ry - k) * mix(1, talk, a), my = cy + a * ry * 0.06;
  g.moveTo(cx + mw, my); g.ellipse(cx, my, mw, mh, 0, 0, TAU);
  g.fill("evenodd");
}

// ㅓ 데칼코마니: 곁줄기가 기둥을 축으로 접혀 ㅏ가 되고, 접힐 때마다 물감이 반대쪽에 찍힌다
const BLOTS = [["#1f9d63", .5, .13, .13], ["#d8443c", .42, .8, .17], ["#2d6be0", 1.02, .34, .1], ["#f2c14e", 1.05, .66, .08]];
function decal(g, c, r, t, a, now) {
  const w = Math.min(t, r.w * 0.52), h = Math.min(t * 0.92, r.h * 0.3), axis = mix(r.x + r.w - w / 2, r.x + r.w / 2, a);
  const cyc = now % 3.6, f = cyc < 1.8 ? clamp((cyc - 0.9) / 0.8) : 1 - clamp((cyc - 2.7) / 0.8), e = f * f * (3 - 2 * f), side = Math.cos(e * Math.PI);
  const S = Math.min(r.w, r.h), half = Math.max(r.w / 2, S * 0.3);
  for (const [col, x, y, s] of BLOTS) {
    const px = half * x, py = r.y + r.h * y, rad = S * s * a;
    g.fillStyle = col;
    g.beginPath(); g.arc(axis - px, py, rad, 0, TAU); g.fill();
    g.beginPath(); g.arc(axis + px, py, rad * clamp(e * 1.4 - 0.2), 0, TAU); g.fill();
  }
  g.fillStyle = "#0b0b0c";
  g.fillRect(axis - w / 2, r.y, w, r.h);
  const L = mix(r.w - w / 2, r.w / 2, a), end = axis - L * mix(1, side, a), lift = Math.sin(e * Math.PI) * h * 0.35 * a;
  g.beginPath(); g.moveTo(axis, r.y + r.h / 2 - h / 2); g.lineTo(end, r.y + r.h / 2 - h / 2 - lift); g.lineTo(end, r.y + r.h / 2 + h / 2 + lift); g.lineTo(axis, r.y + r.h / 2 + h / 2); g.fill();
}

// ㅂ 보드게임방: 위가 열린 상자. 입체 주사위가 구르며 떨어져 담긴다
const PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]];
// 면마다 [눈, 바깥 방향, 가로축, 세로축]
const SIDES = [[1, [0, 0, 1], [1, 0, 0], [0, 1, 0]], [6, [0, 0, -1], [-1, 0, 0], [0, 1, 0]], [2, [0, -1, 0], [1, 0, 0], [0, 0, 1]], [5, [0, 1, 0], [1, 0, 0], [0, 0, -1]], [3, [1, 0, 0], [0, 0, -1], [0, 1, 0]], [4, [-1, 0, 0], [0, 0, 1], [0, 1, 0]]];
function spin([x, y, z], rx, ry, rz) {
  let c = Math.cos(rz), s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c];
  c = Math.cos(ry); s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(rx); s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c];
  return [x, y, z];
}
function die(g, x, y, s, rot, tones, pip) {
  const h = s / 2, R = s * 0.13;
  for (const [n, out, ux, uy] of SIDES) {
    const N = spin(out, ...rot); if (N[2] <= 0.01) continue;
    const U = spin(ux, ...rot), V = spin(uy, ...rot);
    g.save(); g.transform(U[0], U[1], V[0], V[1], x + N[0] * h, y + N[1] * h);
    g.fillStyle = g.strokeStyle = N[1] < -0.35 ? tones[0] : N[2] > 0.55 ? tones[1] : tones[2];
    g.beginPath(); g.roundRect(-h, -h, s, s, R); g.fill();
    g.fillStyle = pip;
    for (const [px, py] of PIPS[n]) { g.beginPath(); g.arc(px * s * .26, py * s * .26, s * .092, 0, TAU); g.fill(); }
    g.restore();
  }
}
const REST = [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2], [0, -Math.PI / 2], [Math.PI, 0], [-Math.PI / 2, 0]];
function boardgames(g, c, r, t, a, now) {
  const w = Math.min(t, r.w * 0.3), h = Math.min(t * 0.86, r.h * 0.26), floor = r.y + (r.h - h) * 0.46, room = r.w - w * 2;
  const n = 3, s = Math.min(room / (n * 1.2), (floor - r.y) * 0.8), cyc = now % 6.4, round = Math.floor(now / 6.4);
  for (let i = 0; i < 6; i++) {
    const row = Math.floor(i / n), col = i % n, T = clamp((cyc - 0.2 - i * 0.26) / 0.8), leave = clamp((cyc - 5.7) / 0.6);
    if (T <= 0) continue;
    const drop = T < 0.55 ? (T / 0.55) ** 2 : 1 - Math.sin((T - 0.55) / 0.45 * Math.PI) * 0.13;
    const x = r.x + w + room / 2 + (col - (n - 1) / 2) * s * 1.17 + (row ? s * 0.12 * (hash(i) - .5) : 0);
    const rest = floor - s * 0.56 - row * s * 1.07, y = mix(c.y - s * 1.5, rest, drop) - leave * leave * (rest - c.y + s * 2);
    const left = (1 - T) ** 2 + leave * leave, [fx, fy] = REST[Math.floor(hash(i * 7 + round) * 6)];
    const rot = [fx + 0.3 + left * 9 * (hash(i + 3) - .3), fy + (hash(i + 9) - 0.5) * 0.7 + left * 7 * (hash(i + 5) - .5), left * 3 * (hash(i + 1) - .5)];
    die(g, x, y, s * 0.92 * a, rot, i === 4 ? ["#ff5a48", "#e5271b", "#b81a12"] : ["#ffffff", "#f1f1ee", "#cfcfca"], i === 4 ? "#fff" : "#0b0b0c");
  }
  g.fillStyle = "#0b0b0c"; DRAW[5](g, r, t);
}

// ㅅ 일필휘지: 붓 자국 두 획. 붓털마다 먹이 다르게 마른다
const HAIRS = Array.from({ length: 130 }, (_, i) => ({ u: (i + hash(i)) / 130 * 2 - 1, dry: 0.5 + hash(i + 50) * 0.75, ink: 0.55 + hash(i + 90) * 0.45, wob: hash(i + 130) * 9, thick: 0.6 + hash(i + 170) }));
function brushStroke(g, p0, p1, p2, width) {
  const SEG = 34;
  for (const b of HAIRS) {
    const end = Math.min(1, 0.62 + b.dry * 0.42 - Math.abs(b.u) * 0.08);
    g.globalAlpha = b.ink; g.lineWidth = width / 130 * 2.6 * b.thick; g.beginPath();
    for (let i = 0; i <= SEG; i++) {
      const s = i / SEG * end, q = 1 - s;
      const x = q * q * p0.x + 2 * q * s * p1.x + s * s * p2.x, y = q * q * p0.y + 2 * q * s * p1.y + s * s * p2.y;
      const dx = 2 * q * (p1.x - p0.x) + 2 * s * (p2.x - p1.x), dy = 2 * q * (p1.y - p0.y) + 2 * s * (p2.y - p1.y), n = Math.hypot(dx, dy) || 1;
      const press = Math.min(1, 0.45 + s * 5) * (1 - 0.42 * Math.sin(Math.min(1, s * 1.15) * Math.PI)) * (s > 0.74 ? 1 - ((s - 0.74) / 0.31) ** 2 * 0.72 : 1);
      const o = b.u * width / 2 * press + Math.sin(s * 9 + b.wob) * width * 0.008;
      g.lineTo(x - dy / n * o, y + dx / n * o);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
}
function ridge(g, c, base, amp, seed, shade) {
  g.fillStyle = shade; g.beginPath(); g.moveTo(c.x, c.y + c.h);
  for (let i = 0; i <= 90; i++) {
    const u = i / 90, n = Math.sin(u * 5 + seed) * .5 + Math.sin(u * 11 + seed * 2.3) * .28 + Math.sin(u * 27 + seed * 5) * .1 + Math.sin(u * 61 + seed) * .035;
    g.lineTo(c.x + u * c.w, base - amp * (0.5 + n * 0.5));
  }
  g.lineTo(c.x + c.w, c.y + c.h); g.fill();
}
const draw7 = { on: 0 };
// 붓털 260가닥은 무거워서 두 획을 미리 그림으로 그려 두고, 붓이 지나간 만큼만 드러낸다
const ink7 = { w: 0, h: 0, strokes: [] }, SPILL = 0.2;
function inkStrokes(w, h, t, scale) {
  if (ink7.w === w && ink7.h === h) return ink7.strokes;
  const wid = Math.min(t * 1.25, w * 0.42), foot = h - wid * 0.1, cx = w / 2;
  const paths = [
    [{ x: cx + wid * .2, y: 0 }, { x: cx - w * .02, y: h * .55 }, { x: wid * .2, y: foot }],
    [{ x: cx + wid * .1, y: h * .3 }, { x: cx + w * .14, y: h * .72 }, { x: w - wid * .1, y: foot }],
  ];
  ink7.w = w; ink7.h = h;
  ink7.strokes = paths.map(p => {
    const pic = document.createElement("canvas"); pic.width = w * (1 + SPILL * 2) * scale; pic.height = h * (1 + SPILL * 2) * scale;
    const q = pic.getContext("2d"); q.scale(scale, scale); q.translate(w * SPILL, h * SPILL);
    q.strokeStyle = "#0b0b0c"; q.lineCap = "round"; brushStroke(q, ...p, wid);
    return { pic, p, wid };
  });
  return ink7.strokes;
}
function reveal(g, [a, b, c], wid, prog) {
  const N = 20, sides = [[], []];
  for (let i = 0; i <= N; i++) {
    const s = i / N * prog, q = 1 - s, x = q * q * a.x + 2 * q * s * b.x + s * s * c.x, y = q * q * a.y + 2 * q * s * b.y + s * s * c.y;
    const dx = 2 * q * (b.x - a.x) + 2 * s * (c.x - b.x), dy = 2 * q * (b.y - a.y) + 2 * s * (c.y - b.y), n = Math.hypot(dx, dy) || 1, back = i ? 0 : wid * .1;
    for (const k of [0, 1]) { const o = (k ? -1 : 1) * wid * .7; sides[k].push([x - dx / n * back - dy / n * o, y - dy / n * back + dx / n * o]); }
  }
  g.beginPath(); for (const [x, y] of [...sides[0], ...sides[1].reverse()]) g.lineTo(x, y); g.clip();
}
function lossyBrush(g, cell, r, t, a, now, ptr, dt, c, spot) {
  const px = ptr ? (ptr.x - c.x) / c.w - .5 : 0;
  ridge(g, { ...c, x: c.x - 30, w: c.w + 60 }, c.y + c.h * mix(1.2, .72, a) , c.h * .34, 1.2 + px * .1, "#d3d6d6");
  ridge(g, { ...c, x: c.x - 30, w: c.w + 60 }, c.y + c.h * mix(1.3, .86, a) , c.h * .3, 4.1 + px * .25, "#bcc1c1");
  draw7.on = a > 0.15 ? Math.min(2.3, draw7.on + dt * 1.9) : 0;
  const { w, h } = spot, p = x => 1 - (1 - clamp(x)) ** 3;
  inkStrokes(w, h, spot.t, spot.scale).forEach((s, i) => {
    const prog = p(draw7.on - i * 0.9); if (prog <= 0) return;
    g.save(); g.translate(r.x, r.y); g.scale(r.w / w, r.h / h);
    if (prog < 0.999) reveal(g, s.p, s.wid, prog);
    g.drawImage(s.pic, -w * SPILL, -h * SPILL, w * (1 + SPILL * 2), h * (1 + SPILL * 2)); g.restore();
  });
}

// ㅣ 크리스마스 네 컷: 기둥이 사진 띠가 되고 칸마다 플래시가 터진다
function face(g, x, y, s, k, now) {
  g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
  g.fillStyle = g.strokeStyle = "#0b0b0c"; g.lineWidth = s * .13; g.lineCap = "round";
  for (const d of [-1, 1]) {
    g.beginPath();
    if (k === 1 || (k === 2 && d > 0)) g.arc(x + d * s * .36, y - s * .08, s * .17, Math.PI, TAU);
    else g.ellipse(x + d * s * .36, y - s * .14, s * .1, s * .13, 0, 0, TAU);
    k === 1 || (k === 2 && d > 0) ? g.stroke() : g.fill();
  }
  g.beginPath();
  if (k === 0) { g.arc(x, y + s * .16, s * .34, .15, Math.PI - .15); g.stroke(); }
  else if (k === 1) { g.arc(x, y + s * .2, s * .36, 0, Math.PI); g.fill(); }
  else if (k === 2) { g.arc(x + s * .05, y + s * .18, s * .3, .1, Math.PI - .5); g.stroke(); }
  else { g.ellipse(x, y + s * .36, s * .16, s * .2, 0, 0, TAU); g.fill(); }
  // 고깔모자
  g.fillStyle = "#d3202c"; g.beginPath(); g.moveTo(x - s * .72, y - s * .68); g.lineTo(x + s * .16, y - s * 1.75); g.lineTo(x + s * .72, y - s * .68); g.fill();
  g.fillStyle = "#fff"; g.beginPath(); g.arc(x + s * .16, y - s * 1.75, s * .2, 0, TAU); g.fill();
}
function xmas(g, c, r, t, a, now) {
  const w0 = Math.min(t, r.w * 0.62), w = mix(w0, Math.min(r.w, r.h * 0.34), a), x = r.x + r.w / 2 - w / 2;
  g.fillStyle = "#fff"; g.fillRect(x, r.y, w, r.h);
  const m = Math.min(w * 0.08, r.h * 0.05), fh = (r.h - m * 5) / 4, shot = Math.floor(now / 0.9) % 6, since = (now % 0.9) / 0.9;
  for (let i = 0; i < 4; i++) {
    const y = r.y + m + i * (fh + m);
    g.globalAlpha = a;
    g.save(); g.beginPath(); g.rect(x + m, y, w - m * 2, fh); g.clip();
    g.fillStyle = "#14513c"; g.fillRect(x + m, y, w - m * 2, fh);
    const taken = shot >= i || shot > 3;
    if (taken) face(g, x + w / 2, y + fh * .66, Math.min(fh, w) * .3, i, now);
    if (shot === i) { g.fillStyle = `rgba(255,255,255,${1 - since})`; g.fillRect(x, y, w, fh); }
    g.restore();
  }
  g.globalAlpha = 1;
}

// ㄹ 우리길: 획이 지도 위 경로가 되고 두 사람이 따라 걷는다
function urigil(g, c, r, t, a, now) {
  const U = Math.min(c.w, c.h);
  g.save(); g.beginPath(); g.rect(c.x, c.y, c.w, c.h); g.clip();
  g.fillStyle = "#cfe6bd"; g.fillRect(c.x, c.y, c.w, c.h); g.globalAlpha = a;
  g.strokeStyle = "#fff"; g.lineCap = "butt";
  for (let i = -6; i < 14; i++) {
    g.lineWidth = i % 3 ? U * .012 : U * .032;
    g.beginPath(); g.moveTo(c.x + U * .19 * i, c.y); g.lineTo(c.x + U * .19 * i + c.h * .2, c.y + c.h); g.stroke();
    g.beginPath(); g.moveTo(c.x, c.y + U * .17 * i + U * .1); g.lineTo(c.x + c.w, c.y + U * .17 * i - c.w * .06 + U * .1); g.stroke();
  }
  g.strokeStyle = "#8fc8f0"; g.lineWidth = U * .13; g.beginPath(); g.moveTo(c.x - 9, c.y + c.h * .93); g.bezierCurveTo(c.x + c.w * .3, c.y + c.h * .7, c.x + c.w * .5, c.y + c.h * 1.12, c.x + c.w + 9, c.y + c.h * .8); g.stroke();
  g.restore();
  const w = Math.min(t, r.w * 0.3), h = Math.min(t * 0.8, r.h * 0.22), k = mix(1, .62, a), L = r.x + w / 2, Rr = r.x + r.w - w / 2, y0 = r.y + h / 2, y2 = r.y + r.h - h / 2, y1 = (y0 + y2) / 2;
  if (a < 0.5) { g.fillStyle = "#1457ff"; DRAW[8](g, r, t * mix(1, .8, a)); if (a < 0.35) return; }
  const pts = [[L, y0], [Rr, y0], [Rr, y1], [L, y1], [L, y2], [Rr, y2]], lens = [];
  let total = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); total += l; }
  const path = () => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
  g.lineJoin = g.lineCap = "round"; g.strokeStyle = "#1457ff"; g.lineWidth = Math.min(w, h) * k; path(); g.stroke();
  g.strokeStyle = "#fff"; g.lineWidth = Math.min(w, h) * .09; g.setLineDash([Math.min(w, h) * .001, Math.min(w, h) * .3]); g.lineDashOffset = 0; path(); g.stroke(); g.setLineDash([]);
  for (const i of [0, 2, 3, 5]) { g.fillStyle = "#0b0b0c"; g.beginPath(); g.arc(...pts[i], Math.min(w, h) * .46, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(...pts[i], Math.min(w, h) * .19, 0, TAU); g.fill(); }
  for (const [lag, col] of [[0, "#ff4f7b"], [.028, "#ffd23f"]]) {
    let d = ((now * .11 + 1 - lag) % 1) * total, i = 0; while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
    const u = d / lens[i], hop = Math.abs(Math.sin(now * 9 + lag * 60)) * Math.min(w, h) * .12;
    g.fillStyle = col; g.beginPath(); g.arc(mix(pts[i][0], pts[i + 1][0], u), mix(pts[i][1], pts[i + 1][1], u) - hop, Math.min(w, h) * .3, 0, TAU); g.fill();
  }
}

const PLAY = [profHair, jobmap, billiards, sulsul, decal, boardgames, lossyBrush, xmas, urigil];
const GROUND = ["#1f5c47", "#11204a", "#1668d6", "#ff6a2b", "#ffffff", "#ffc91a", "#e6e8e7", "#d3202c", "#ffffff"];
const LIGHT = [1, 1, 1, 0, 0, 0, 0, 1, 0];
