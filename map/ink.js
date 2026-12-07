// 손그림 마인드맵 그리기: 한 일 지도(map/)와 공부 지도(map/study/)가 같이 쓴다.
// render(뿌리, 설정)에 넘기는 설정: box(그릴 곳), href(잎 → 주소), onIdea(새 가지, 그 묶음 g), onFocus(크게 보는 중인지)
const NS = "http://www.w3.org/2000/svg";
const FONT = { 0: "400 34px 'Black Han Sans'", 1: "700 23px Gaegu", 2: "700 18.5px Gaegu", 3: "400 18.5px Gaegu", c: "400 15px Gaegu" };
const ctx = document.createElement("canvas").getContext("2d");
const SIZE = { 0: 34, 1: 23, 2: 18.5, 3: 18.5, c: 15 };
const tw = (s, k) => (ctx.font = FONT[k], ctx.letterSpacing = k === 0 ? "0px" : (-.06 * SIZE[k]).toFixed(2) + "px", ctx.measureText(s).width);
const LH = { 0: 36, 1: 25, 2: 20 }, MINR = { 0: 80, 1: 52, 2: 40 };

// 이름마다 같은 흔들림이 나오게 이름에서 씨앗을 만든다
function rng(s) {
  let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ h >>> 15, h | 1); h ^= h + Math.imul(h ^ h >>> 7, h | 61); return ((h ^ h >>> 14) >>> 0) / 4294967296; };
}

function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent && parent.appendChild(e);
  return e;
}

// 두 줄로 나눌 때 더 긴 줄이 가장 짧아지는 곳에서 자른다
function wrap(name, k, limit) {
  const ws = name.split(" ");
  if (ws.length < 2 || tw(name, k) <= limit) return [name];
  let best = [name], bw = Infinity;
  for (let i = 1; i < ws.length; i++) {
    const a = ws.slice(0, i).join(" "), b = ws.slice(i).join(" "), w = Math.max(tw(a, k), tw(b, k));
    if (w < bw) { bw = w; best = [a, b]; }
  }
  return best;
}

// 마커로 그린 동그라미: 반지름이 조금씩 흔들리고 끝이 시작을 살짝 지나쳐 안 맞물린다
function circlePath(cx, cy, r, seed) {
  const R = rng(seed), a0 = R() * Math.PI * 2, over = .18 + R() * .2, p1 = R() * 6, p2 = R() * 6, grow = .03 + R() * .04;
  const pts = [], n = 56;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = a0 + t * (Math.PI * 2 + over);
    const rr = r * (1 - grow / 2 + grow * t + .022 * Math.sin(a * 2 + p1) + .014 * Math.sin(a * 3 + p2));
    pts.push((cx + Math.cos(a) * rr).toFixed(1) + " " + (cy + Math.sin(a) * rr * .97).toFixed(1));
  }
  return "M" + pts.join("L");
}

// 살짝 휜 선과 열린 화살촉
function arrowPath(x1, y1, x2, y2, seed, k = .16) {
  const R = rng(seed), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  const bend = (R() - .5) * k * L, mx = (x1 + x2) / 2 - dy / L * bend, my = (y1 + y2) / 2 + dx / L * bend;
  const ex = x2 - mx, ey = y2 - my, el2 = Math.hypot(ex, ey) || 1, ux = ex / el2, uy = ey / el2, h = 9, s = .5;
  const hx = (c, sn) => (x2 - h * (ux * c - uy * sn)).toFixed(1) + " " + (y2 - h * (uy * c + ux * sn)).toFixed(1);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}M${hx(Math.cos(s), Math.sin(s))}L${x2.toFixed(1)} ${y2.toFixed(1)}L${hx(Math.cos(s), -Math.sin(s))}`;
}

const leafWidth = c => tw(c.name, 3) + (c.pre ? tw(c.pre, 3) + 6 : 0);
const leafCount = n => n.kids ? n.kids.reduce((k, c) => k + leafCount(c), 0) : 1;
// 동그라미 크기와 줄바꿈
function measure(n) {
  n.lines = wrap(n.name, n.k, n.k === 0 ? 90 : n.k === 1 ? 100 : 68);
  const w = Math.max(...n.lines.map(l => tw(l, n.k)), n.cnt ? tw(n.cnt, "c") : 0);
  const h = n.lines.length * LH[n.k] + (n.cnt ? 14 : 0);
  n.rad = Math.max(Math.hypot(w / 2, h / 2) + 15, MINR[n.k]);
}

// 묶음 아래 잎들은 한 덩어리(세로로 쌓은 이름들)로 만든다
function prep(root) {
  const all = [], byDepth = [];
  (function walk(n, d, parent) {
    n.d = d; n.parent = parent; n.box = null; all.push(n); (byDepth[d] = byDepth[d] || []).push(n);
    if (n.kids) { measure(n); n.kids.forEach(c => walk(c, d + 1, n)); }
  })(root, 0, null);
  all.filter(n => n.kids && n.kids.length && !n.kids[0].kids).forEach(n => {
    const blk = { blk: true, parent: n, d: n.d + 1, items: n.kids, w: Math.max(...n.kids.map(leafWidth)), h: n.kids.length * 25 - 3, box: null };
    n.blk = blk; all.push(blk); (byDepth[blk.d] = byDepth[blk.d] || []).push(blk);
  });
  return { all, byDepth };
}

const circleBox = n => [n.x - n.rad, n.y - n.rad, n.x + n.rad, n.y + n.rad];
const bounds = (all, boxes) => {
  const m = 24;
  return { all, minX: Math.min(...boxes.map(b => b[0])) - m, minY: Math.min(...boxes.map(b => b[1])) - m, maxX: Math.max(...boxes.map(b => b[2])) + m, maxY: Math.max(...boxes.map(b => b[3])) + m };
};

// 좁은 화면: 갈래 동그라미 왼쪽, 묶음은 가운데 한 줄, 이름 덩어리는 오른쪽. 새 가지는 뻗어 나온 묶음 바로 아래 줄, 이름 덩어리 쪽에
function colLayout(root, ideas) {
  const { all } = prep(root), subs = root.kids;
  const sr = Math.max(...subs.map(c => c.rad)), x2 = root.rad * 2 + 40 + sr, x3 = x2 + sr + 24;
  let y = 0;
  subs.forEach(c => {
    const h = Math.max(c.rad * 2, c.blk.h);
    c.x = x2; c.y = y + h / 2; c.box = circleBox(c);
    c.blk.anchor = "start"; c.blk.box = [x3, c.y - c.blk.h / 2, x3 + c.blk.w, c.y + c.blk.h / 2];
    y += h + 16;
    ideas.filter(n => n.srcs[0] === c).forEach(n => { measure(n); n.x = x3 + n.rad; n.y = y + n.rad; n.box = circleBox(n); y += n.rad * 2 + 16; });
  });
  root.x = root.rad + 4; root.y = (subs[0].y + subs[subs.length - 1].y) / 2; root.box = circleBox(root);
  return { ...bounds(all, [root.box, ...subs.flatMap(c => [c.box, c.blk.box]), ...ideas.map(n => n.box)]), ideas, from: n => n.srcs };
}

// 뿌리를 가운데 두고 아이들을 잎 수만큼의 부채꼴로 나눠 바깥으로 놓는다. 겹치면 바깥으로 민다.
// 새 가지는 원래 지도를 다 놓은 뒤 남은 자리에만 얹어서, 새 가지를 숨겨도 원래 지도는 한 칸도 안 움직인다
function layout(root, opt) {
  const { all, byDepth } = prep(root);
  root.x = 0; root.y = 0; root.rr = 0;

  (function sector(n, a0, a1) {
    if (n.blk) { n.blk.ang = n.ang; return; }
    if (!n.kids) return;
    const wt = c => leafCount(c) + (c.kids ? opt.pad : 0), sum = n.kids.reduce((k, c) => k + wt(c), 0);
    let a = a0;
    n.kids.forEach(c => { const s = (a1 - a0) * wt(c) / sum; c.ang = a + s / 2; sector(c, a, a + s); a += s; });
  })(root, opt.start, opt.start + Math.PI * 2);

  const rect = n => {
    if (!n.items) return circleBox(n);
    const c = Math.cos(n.ang), s = Math.sin(n.ang);
    n.anchor = c >= 0 ? "start" : "end";
    // 위아래로 뻗은 덩어리는 글씨가 묶음 동그라미 가운데보다 바깥에서 시작해야 화살표가 글씨를 안 지난다
    const up = Math.abs(s) > .55, px = n.parent.x;
    const x0 = c >= 0 ? (up ? Math.max(n.x, px + 30) : n.x) : (up ? Math.min(n.x, px - 30) : n.x) - n.w;
    const y0 = s < -.55 ? n.y - n.h : s > .55 ? n.y : n.y - n.h / 2;
    return [x0, y0, x0 + n.w, y0 + n.h];
  };
  const hit = (a, b, m) => a[0] < b[2] + m && b[0] < a[2] + m && a[1] < b[3] + m && b[1] < a[3] + m;
  root.box = rect(root);
  const placed = [root.box], nodes = [root], segs = [];
  // 점 (cx, cy)에서 선분까지의 거리, 선분이 상자를 지나는지(상자를 m만큼 키워서)
  const segDist = (cx, cy, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(cx - ax - t * dx, cy - ay - t * dy);
  };
  const segBox = (ax, ay, bx, by, r, m) => {
    let t0 = 0, t1 = 1; const dx = bx - ax, dy = by - ay;
    for (const [p, q] of [[-dx, ax - r[0] + m], [dx, r[2] + m - ax], [-dy, ay - r[1] + m], [dy, r[3] + m - ay]]) {
      if (p === 0) { if (q < 0) return false; continue; }
      const t = q / p;
      if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return true;
  };
  // 두 선분이 서로 가로지르는지(끝점을 나눠 가진 형제 화살표는 빼고)
  const side = (ax, ay, bx, by, cx, cy) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
  const cut = (s1, s2) => side(...s1, s2[0], s2[1]) * side(...s1, s2[2], s2[3]) < 0 && side(...s2, s1[0], s1[1]) * side(...s2, s1[2], s1[3]) < 0;
  const crosses = (q, ax, ay, bx, by) => q.items ? segBox(ax, ay, bx, by, q.box, 5) : segDist(q.x, q.y, ax, ay, bx, by) < q.rad + 8;
  const targets = (n, b) => n.items ? [[n.anchor === "start" ? b[0] : b[2], b[1] + 11], [n.anchor === "start" ? b[0] : b[2], b[3] - 11]] : [[n.x, n.y]];

  // 같은 반지름에서 각도를 조금씩 비틀어 보고, 안 되면 바깥으로 민다. 겹치지 않는 자리 가운데
  // 화살표가 남의 동그라미나 글씨를 지나거나 남의 화살표와 엇갈리거나 내 글씨가 남의 화살표 위에 앉는 일이 없는 자리를 고르고,
  // 540px 안에 그런 자리가 없으면 그런 일이 가장 적은 자리를 쓴다
  const TURN = [0, .035, -.035, .07, -.07, .11, -.11, .16, -.16, .22, -.22, .3, -.3];
  function place(n, src, a, r, gapM, turns = TURN) {
    let best = null;
    for (let i = 0; i < 90 && !n.box; i++, r += 6)
      for (const off of turns) {
        n.ang = a + off; n.rr = r; n.x = Math.cos(n.ang) * r * opt.sx; n.y = Math.sin(n.ang) * r;
        const b = rect(n);
        if (placed.some(p => hit(b, p, gapM))) continue;
        const mine = src.flatMap(f => targets(n, b).map(([tx, ty]) => [f.x, f.y, tx, ty]));
        // 글씨나 동그라미를 뚫는 화살표가 화살표끼리 엇갈리는 것보다 훨씬 거슬려서 무겁게 센다
        const v = mine.reduce((k, m) => k + 5 * nodes.filter(q => !src.includes(q) && crosses(q, ...m)).length + segs.filter(sg => cut(m, sg)).length, 0)
          + 5 * segs.filter(sg => segBox(sg[0], sg[1], sg[2], sg[3], b, 4)).length;
        if (!v) { n.box = b; break; }
        if (!best || v < best.v) best = { v, ang: n.ang, r };
      }
    if (!n.box && best) { n.ang = best.ang; n.rr = best.r; n.x = Math.cos(n.ang) * best.r * opt.sx; n.y = Math.sin(n.ang) * best.r; n.box = rect(n); }
    n.box = n.box || rect(n);
    placed.push(n.box); nodes.push(n);
    src.forEach(f => targets(n, n.box).forEach(([tx, ty]) => segs.push([f.x, f.y, tx, ty])));
  }

  for (let d = 1; d < byDepth.length; d++)
    byDepth[d].filter(n => n.items || n.kids).slice().sort((p, q) => p.ang - q.ang).forEach(n => {
      const par = n.parent, gap = n.items ? opt.leafGap : opt.gap;
      place(n, [par], n.ang, Math.max(opt.R[d - 1] || 0, par.rr + par.rad + gap + (n.items ? 0 : n.rad)), n.items ? 28 : 18);
    });

  // 화살표가 남의 동그라미나 글씨를 지나는 곳(무겁게)과 화살표끼리 엇갈리는 곳을 센다. 새 가지는 넣지 않고 원래 지도만 센다
  const bad = 5 * nodes.reduce((k, n) => k + segs.filter(sg => !(sg[2] === n.x && sg[3] === n.y) && !(sg[0] === n.x && sg[1] === n.y) && !(n.items && sg[0] === n.parent.x && sg[1] === n.parent.y) && crosses(n, ...sg)).length, 0)
    + segs.reduce((k, a, i) => k + segs.slice(i + 1).filter(b => cut(a, b)).length, 0);

  // 새 가지: 뻗어 나온 묶음의 방향에서 시작해 원래 지도 바깥쪽 빈자리를 찾는다
  const ideas = opt.ideas || [];
  ideas.forEach(n => {
    measure(n); n.box = null;
    const s = n.srcs[0];
    // 새 가지는 묶음 둘레를 더 넓게 돌아봐서 가까운 빈자리를 먼저 찾는다
    place(n, n.srcs, Math.atan2(s.y, s.x / opt.sx), s.rr + s.rad + opt.gap + n.rad, 18, TURN.concat([.4, -.4, .5, -.5, .6, -.6]));
  });
  return { ...bounds(all, placed), bad, ideas, from: n => n.srcs };
}

function render(root, opt) {
  const L = opt.col ? colLayout(root, opt.ideas) : layout(root, opt), W = L.maxX - L.minX, H = L.maxY - L.minY;
  const full = [L.minX, L.minY, W, H];
  const svg = el("svg", { viewBox: full.map(v => v.toFixed(0)).join(" "), width: W.toFixed(0), height: H.toFixed(0), role: "img", "aria-label": root.name }, opt.box);
  svg.style.width = `min(100%, ${(W * opt.scale).toFixed(0)}px)`;
  const groups = new Map();
  const arrow = (p, tx, ty, back, g, seed, k) => {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    el("path", { class: "ink", d: arrowPath(p.x + ux * (p.rad + 5), p.y + uy * (p.rad + 5), tx - ux * back, ty - uy * back, seed, k) }, g);
  };
  const circle = (n, g, cls) => {
    el("path", { class: "ink circ" + cls, d: circlePath(n.x, n.y, n.rad, n.name) }, g);
    const lh = LH[n.k], top = n.y - ((n.lines.length - 1) * lh + (n.cnt ? 14 : 0)) / 2;
    n.lines.forEach((l, i) => el("text", { class: "k" + n.k, x: n.x.toFixed(1), y: (top + i * lh + lh * .34).toFixed(1), "text-anchor": "middle" }, g).textContent = l);
    if (n.cnt) el("text", { class: "cnt", x: n.x.toFixed(1), y: (top + (n.lines.length - 1) * lh + lh * .34 + 19).toFixed(1), "text-anchor": "middle" }, g).textContent = n.cnt;
  };
  // 이 가지에 속한 것: 가운데까지 이어진 줄기, 그 아래 가지, 새 가지면 뻗어 나온 묶음까지
  const branch = n => {
    const s = new Set();
    for (let q = n; q; q = q.parent) s.add(q);
    (n.srcs ? L.from(n) : []).forEach(f => { for (let q = f; q; q = q.parent) s.add(q); });
    (function down(q) { s.add(q); (q.kids || []).forEach(down); })(n);
    return s;
  };
  const mark = (set, cls) => set.forEach(q => groups.get(q)?.classList.add(cls));
  const clear = cls => svg.querySelectorAll("." + cls).forEach(e => e.classList.remove(cls));
  // 마우스를 올리면 그 가지만 진하게, 줄기는 빨간 펜, 올린 것에는 형광펜
  const hover = (target, n, g) => {
    target.addEventListener("pointerenter", () => { clear("on"); svg.classList.add("hl"); mark(branch(n), "on"); g.classList.add("me"); });
    target.addEventListener("pointerleave", () => { svg.classList.remove("hl"); clear("on"); g.classList.remove("me"); });
  };
  // 넓은 화면에서 갈래나 묶음 동그라미를 누르면 그 가지만 크게 본다. 다시 누르거나 Esc, '전체 보기'면 돌아온다
  let focused = null, anim = 0;
  const zoomTo = vb => {
    const from = svg.getAttribute("viewBox").split(" ").map(Number), t0 = performance.now(), id = ++anim;
    (function step(t) {
      if (id !== anim) return;
      const p = Math.min(1, (t - t0) / 380), e = 1 - Math.pow(1 - p, 3);
      svg.setAttribute("viewBox", from.map((v, i) => (v + (vb[i] - v) * e).toFixed(1)).join(" "));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  };
  const focus = n => {
    clear("f");
    if (!n || n === focused || !n.parent) { focused = null; svg.classList.remove("fx"); zoomTo(full); opt.onFocus && opt.onFocus(false); return; }
    focused = n; svg.classList.add("fx"); mark(branch(n), "f");
    const boxes = []; (function down(q) { if (q.box) boxes.push(q.box); if (q.blk) boxes.push(q.blk.box); (q.kids || []).forEach(down); })(n);
    const m = 40, x0 = Math.min(...boxes.map(b => b[0])) - m, y0 = Math.min(...boxes.map(b => b[1])) - m;
    let w = Math.max(...boxes.map(b => b[2])) + m - x0, h = Math.max(...boxes.map(b => b[3])) + m - y0;
    // 지도가 화면보다 길면 보이는 위쪽 부분에 가지가 꽉 차게 맞추고, 지도 윗변을 화면 위로 올린다
    const r = svg.getBoundingClientRect(), vis = Math.min(1, (innerHeight - 24) / r.height), aspect = r.width / (r.height * vis);
    const cx = x0 + w / 2, cy = y0 + h / 2;
    if (w / h < aspect) w = h * aspect; else h = w / aspect;
    zoomTo([cx - w / 2, cy - h / 2, w, h / vis]);
    scrollTo({ top: scrollY + r.top - 12, behavior: "smooth" });
    opt.onFocus && opt.onFocus(true);
  };

  L.all.forEach(n => {
    if (n.items) {
      const b = n.box, x = n.anchor === "start" ? b[0] : b[2], p = n.parent;
      // 화살표들이 거의 나란히 겹치면(위아래로 뻗은 덩어리) 덩어리 전체에 화살표 하나만
      const ang = y => Math.atan2(y - p.y, x - p.x);
      let spread = Math.abs(ang(b[1] + 11) - ang(b[3] - 11)); if (spread > Math.PI) spread = 2 * Math.PI - spread;
      const one = n.items.length > 1 && spread < .4;
      if (one) arrow(p, x + (n.anchor === "start" ? -4 : 4), p.y > b[3] ? b[3] + 2 : p.y < b[1] ? b[1] - 2 : (b[1] + b[3]) / 2, 5, groups.get(p), p.name + "b", .06);
      n.items.forEach((c, i) => {
        const y = b[1] + i * 25 + 11, w = leafWidth(c), nw = tw(c.name, 3), x0 = n.anchor === "start" ? x : x - w;
        const holder = c.href ? el("a", { href: opt.href(c) }, svg) : svg;
        const g = el("g", { class: "n" + (c.p ? " p" : "") + (c.cls ? " " + c.cls : "") }, holder);
        groups.set(c, g);
        if (!one) arrow(p, x, y, 10, g, c.name + "a", .06);
        el("path", { class: "mark", d: `M${(x0 - 4).toFixed(1)} ${(y + 3).toFixed(1)}L${(x0 + w + 4).toFixed(1)} ${(y + 1).toFixed(1)}` }, g);
        if (c.pre) el("text", { class: "k3 pre", x: x0.toFixed(1), y: (y + 6).toFixed(1) }, g).textContent = c.pre;
        el("text", { class: "k3", x: (n.anchor === "start" ? x + w - nw : x).toFixed(1), y: (y + 6).toFixed(1), "text-anchor": n.anchor }, g).textContent = c.name;
        hover(c.href ? holder : g, c, g);
      });
      return;
    }
    if (!n.kids) return;
    const g = el("g", { class: "n" }, svg);
    groups.set(n, g);
    if (n.parent) arrow(n.parent, n.x, n.y, n.rad + 6, g, n.name + "a");
    circle(n, g, "");
    hover(g, n, g);
    if (!opt.col) g.addEventListener("click", () => focus(n));
  });

  L.ideas.forEach(n => {
    const g = el("g", { class: "n i", tabindex: 0 }, svg);
    groups.set(n, g);
    L.from(n).forEach((f, i) => arrow(f, n.x, n.y, n.rad + 6, g, n.name + "a" + i));
    circle(n, g, " ring");
    hover(g, n, g);
    opt.onIdea && opt.onIdea(n, g);
  });
  return { svg, unfocus: () => focused && focus(null) };
}

// 넓은 화면 배치 후보: 바퀴 반지름(갈래, 묶음), 첫 갈래의 각도, 갈래 사이 여백. 앞의 것일수록 지도가 좁다
const WIDE = [
  { R: [240, 420], start: -1.82, pad: 1.4 },
  { R: [240, 420], start: -2.1, pad: 1.4 },
  { R: [260, 460], start: -2.1, pad: 2 },
  { R: [280, 500], start: -1.3, pad: 1 },
  { R: [280, 500], start: -2.1, pad: 1 },
  { R: [280, 500], start: -1.57, pad: 1 }
];

// 지도를 다시 그린다. 넓은 화면이면 '크게 보기 풀기' 함수를 돌려준다
function drawMap(tree, page, ideas = []) {
  page.box.replaceChildren();
  if (document.documentElement.clientWidth >= 1100) {
    // 원래 지도만으로 배치 후보를 차례로 그려 보고, 엉킨 곳이 없는 첫 배치(없으면 가장 적은 배치)에 새 가지를 얹는다
    let best = null;
    for (const c of WIDE) {
      const opt = { ...c, sx: 1.4, gap: 34, leafGap: 40, scale: 1 }, bad = layout(tree, opt).bad;
      if (!best || bad < best.bad) best = { bad, opt };
      if (!bad) break;
    }
    return render(tree, { ...page, ...best.opt, ideas }).unfocus;
  }
  // 좁은 화면: 가운데 동그라미 하나와, 갈래마다 따로 그린 작은 지도. 새 가지는 그 갈래 지도 끝에
  render({ name: tree.name, k: 0, kids: [] }, { ...page, R: [], sx: 1, pad: 0, gap: 0, leafGap: 0, start: 0, scale: .8 });
  tree.kids.forEach(m => render({ ...m }, { ...page, col: true, scale: 1, ideas: ideas.filter(n => n.main === m) }));
  return null;
}
