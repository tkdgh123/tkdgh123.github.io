// 곳간 채우기: 일꾼으로 여러 모양 조각을 가져와 6x6 곳간을 빈칸 없이 채우는 놀이 (2~4명, 네 판)
import { esc, shuffle, SEAT, logPush, nameB, rim, jo } from "../lib.js";

const N = 6, ROUNDS = 4, WORKERS = 3;   // 다섯 판이면 봇이 곳간을 거의 다 채워서 네 판으로 줄였어요(sim)
const WINDOWS = [[1, 4], [4, 1]];            // 모든 곳간이 같은 자리에 창문 둘(행, 열)
const LINE_PTS = 3, RING_PTS = 4, EMPTY_PTS = -1;
const COLOR = ["곡식", "생선", "장작"];
const SMALL_EXTRA = 2, BIG_EXTRA = 1;      // 줄에 펼치는 조각 수는 사람 수에 이만큼을 더해요

// 조각 모양(X가 칸). 작은 조각은 2~3칸, 큰 조각은 4~5칸이에요. 1칸은 장작 패기로만 받아요
const SHAPE_TXT = {
  m1: ["X"],
  d2: ["XX"], i3: ["XXX"], l3: ["X.", "XX"],
  i4: ["XXXX"], l4: ["X.", "X.", "XX"], t4: ["XXX", ".X."], s4: [".XX", "XX."], o4: ["XX", "XX"],
  i5: ["XXXXX"], l5: ["X.", "X.", "X.", "XX"], p5: ["XX", "XX", "X."], t5: ["XXX", ".X.", ".X."], u5: ["X.X", "XXX"], z5: ["XX.", ".X.", ".XX"]
};
// 줄에 나올 확률(이름을 겹쳐 적은 만큼 자주 나와요)
const SMALL_POOL = ["d2", "d2", "d2", "i3", "i3", "l3", "l3", "l3"];
const BIG_POOL = ["i4", "l4", "l4", "t4", "s4", "o4", "i5", "l5", "p5", "t5", "u5", "z5"];

const SHAPE = {};
for (const [id, rows] of Object.entries(SHAPE_TXT)) {
  SHAPE[id] = [];
  rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === "X") SHAPE[id].push([r, c]); }));
}
const norm = cs => {
  const mr = Math.min(...cs.map(c => c[0])), mc = Math.min(...cs.map(c => c[1]));
  return cs.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
// 방향 o(0~7): 4 이상이면 먼저 뒤집고, o % 4번 돌려요
export const orient = (cells, o) => {
  let cs = cells;
  if (o >= 4) cs = cs.map(([r, c]) => [r, -c]);
  for (let i = 0; i < o % 4; i++) cs = cs.map(([r, c]) => [c, -r]);
  return norm(cs);
};
// 모양마다 서로 다른 방향만 모아 둬요
const ORI = {};
for (const id of Object.keys(SHAPE)) {
  const seen = new Set(); ORI[id] = [];
  for (let o = 0; o < 8; o++) {
    const cells = orient(SHAPE[id], o), key = cells.join(";");
    if (seen.has(key)) continue;
    seen.add(key);
    ORI[id].push({ o, cells, h: Math.max(...cells.map(c => c[0])) + 1, w: Math.max(...cells.map(c => c[1])) + 1 });
  }
}
// 칠한 곳을 누른 칸에 맞추는 기준 칸(모양 가운데에 가장 가까운 칸)
export const pivot = cells => {
  const cr = cells.reduce((a, c) => a + c[0], 0) / cells.length, cc = cells.reduce((a, c) => a + c[1], 0) / cells.length;
  return cells.reduce((b, c) => (c[0] - cr) ** 2 + (c[1] - cc) ** 2 < (b[0] - cr) ** 2 + (b[1] - cc) ** 2 ? c : b, cells[0]);
};

const NB = Array.from({ length: N * N }, (_, i) => { const r = i / N | 0, c = i % N, o = []; if (r > 0) o.push(i - N); if (r < N - 1) o.push(i + N); if (c > 0) o.push(i - 1); if (c < N - 1) o.push(i + 1); return o; });
const WIN = WINDOWS.map(([r, c]) => ({ r, c, i: r * N + c, ring: [-1, 0, 1].flatMap(dr => [-1, 0, 1].map(dc => [dr, dc])).filter(([dr, dc]) => dr || dc).map(([dr, dc]) => (r + dr) * N + c + dc) }));

const fits = (g, cells, own = 0) => cells.every(([r, c]) => r >= 0 && r < N && c >= 0 && c < N && (g[r * N + c] === 0 || g[r * N + c] === own));
const abs = (id, o, r, c) => orient(SHAPE[id], o).map(([y, x]) => [y + r, x + c]);
const placeable = (g, id) => ORI[id].some(({ cells, h, w }) => { for (let r = 0; r <= N - h; r++) for (let c = 0; c <= N - w; c++) if (cells.every(([y, x]) => g[(r + y) * N + c + x] === 0)) return true; return false; });

// 끝 점수: 빈칸 하나에 -1, 꽉 찬 줄 하나에 +3, 비어 있는 창문은 둘레 여덟 칸이 다 덮였으면 -1 대신 +4
export function score(g) {
  let empty = 0, rows = [], cols = [];
  for (let i = 0; i < N * N; i++) if (!g[i]) empty++;
  for (let r = 0; r < N; r++) if ([...Array(N).keys()].every(c => g[r * N + c])) rows.push(r);
  for (let c = 0; c < N; c++) if ([...Array(N).keys()].every(r => g[r * N + c])) cols.push(c);
  const win = WIN.map(w => !g[w.i] ? (w.ring.every(j => g[j]) ? { ...w, st: "ring" } : { ...w, st: "open" }) : { ...w, st: "covered" });
  const rings = win.filter(w => w.st === "ring").length;
  const parts = { empty: (empty - rings) * EMPTY_PTS, lines: (rows.length + cols.length) * LINE_PTS, ring: rings * RING_PTS };
  return { empty, rows, cols, win, parts, total: parts.empty + parts.lines + parts.ring };
}

// 곳간이 얼마나 잘 차 가는지 보는 어림값(봇용): 덮은 칸, 꽉 찬 줄, 메울 수 없는 외톨이 빈칸, 흩어진 정도, 창문 둘레
function quality(g) {
  let cov = 0, front = 0, iso = 0, lines = 0, win = 0;
  for (let i = 0; i < N * N; i++) { if (g[i]) cov++; else for (const j of NB[i]) if (g[j]) front++; }
  for (let r = 0; r < N; r++) { let a = 1, b = 1; for (let k = 0; k < N; k++) { if (!g[r * N + k]) a = 0; if (!g[k * N + r]) b = 0; } lines += a + b; }
  const seen = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) {
    if (g[i] || seen[i]) continue;
    let size = 0; const st = [i]; seen[i] = 1;
    while (st.length) { const x = st.pop(); size++; for (const j of NB[x]) if (!g[j] && !seen[j]) { seen[j] = 1; st.push(j); } }
    if (size === 1 && !WIN.some(w => w.i === i && w.ring.every(j => g[j]))) iso++;
  }
  for (const w of WIN) if (!g[w.i]) { let k = 0; for (const j of w.ring) if (g[j]) k++; win += k === 8 ? 5 : .4 * k; }
  return cov + LINE_PTS * lines - 1.3 * iso - .13 * front + win;
}

function fillRows(s, rng) {
  const mk = (pool, k) => Array.from({ length: k }, () => ({ k: s.pk++, t: pool[Math.floor(rng() * pool.length)], c: Math.floor(rng() * 2) }));
  s.rows = { s: mk(SMALL_POOL, s.n + SMALL_EXTRA), b: mk(BIG_POOL, s.n + BIG_EXTRA) };
}
const canMoveAny = (s, p) => Object.keys(s.pcs[p]).some(u => altPlace(s, p, +u));
// 조각 하나를 들어낸 곳간에서 지금과 다른 자리가 있는지
function altPlace(s, p, uid, only) {
  const pc = s.pcs[p][uid], g = s.grid[p].map(x => x === uid ? 0 : x), old = pc.cells.join();
  for (const { cells, h, w, o } of ORI[pc.t]) for (let r = 0; r <= N - h; r++) for (let c = 0; c <= N - w; c++) {
    if (!cells.every(([y, x]) => g[(r + y) * N + c + x] === 0)) continue;
    const idx = cells.map(([y, x]) => (r + y) * N + c + x).sort((a, b) => a - b);
    if (idx.join() !== old) return only ? { o, r, c, g } : true;
  }
  return false;
}
function canAct(s, p) {
  const g = s.grid[p], L = s.left[p];
  if (L >= 1 && s.rows.s.some(x => placeable(g, x.t))) return true;
  if (L >= 2 && s.rows.b.some(x => placeable(g, x.t))) return true;
  if (L >= 1 && s.wood > 0 && g.includes(0)) return true;
  return L >= 1 && s.mv > 0 && canMoveAny(s, p);
}
function advance(s, rng) {
  for (let k = 1; k <= s.n; k++) {
    const p = (s.cur + k) % s.n;
    if (s.left[p] > 0 && !s.pass[p] && canAct(s, p)) { s.cur = p; return; }
  }
  endRound(s, rng);
}
// 3명이면 네 판 중 한 사람이 첫 차례를 두 번 하게 되니, 마지막 판은 지금 점수가 가장 낮은 사람이 먼저 해요
function laggard(s) {
  const sc = s.grid.map(g => score(g).total);
  return sc.indexOf(Math.min(...sc));
}
function endRound(s, rng) {
  if (s.round >= ROUNDS) { s.phase = "end"; return; }
  s.round++; s.first = s.n === 3 && s.round === ROUNDS ? laggard(s) : (s.first + 1) % s.n;
  s.left = Array(s.n).fill(WORKERS); s.pass = Array(s.n).fill(false); s.wood = 2; s.mv = 1;
  fillRows(s, rng);
  s.cur = s.first;
  logPush(s, { t: "round", r: s.round });
  if (!canAct(s, s.cur)) advance(s, rng);
}
function put(s, p, id, c, cells) {
  const uid = s.uid++;
  s.pcs[p][uid] = { t: id, c, cells: cells.map(([r, x]) => r * N + x).sort((a, b) => a - b) };
  s.pcs[p][uid].cells.forEach(i => s.grid[p][i] = uid);
  return uid;
}
const okInt = x => Number.isInteger(x);

function bestPlace(g, id, base) {
  let best = null;
  for (const { cells, h, w, o } of ORI[id]) for (let r = 0; r <= N - h; r++) for (let c = 0; c <= N - w; c++) {
    if (!cells.every(([y, x]) => g[(r + y) * N + c + x] === 0)) continue;
    const ng = g.slice(); cells.forEach(([y, x]) => ng[(r + y) * N + c + x] = 99);
    const v = quality(ng) - base;
    if (!best || v > best.v) best = { v, o, r, c };
  }
  return best;
}
function bestWood(g, base) {
  const out = [], ng = g.slice(); let q0 = base, v = 0;
  for (let k = 0; k < 2; k++) {
    let b = null;
    for (let i = 0; i < N * N; i++) if (!ng[i]) { ng[i] = 99; const d = quality(ng) - q0; ng[i] = 0; if (!b || d > b.d) b = { i, d }; }
    if (!b) break;
    ng[b.i] = 99; q0 += b.d; v += b.d; out.push([b.i / N | 0, b.i % N]);
  }
  return out.length ? { v, cells: out } : null;
}

export default {
  id: "feast", name: "곳간 채우기", color: "#b9852a", min: 2, max: 4, time: "20분", solo: 3,
  sub: "일꾼으로 조각을 가져와 내 곳간을 빈칸 없이 채워요",
  rules: [
    "각자 6x6 곳간이 있고 창문 두 칸이 있어요. 일꾼 3개로 네 판을 해요. 판마다 첫 사람이 한 자리씩 넘어가요.",
    "판이 시작하면 작은 조각(2~3칸)과 큰 조각(4~5칸)이 줄로 펼쳐져요. 내 차례에 일꾼을 써서 하나를 하고 조각은 바로 곳간에 놓아요. 돌리고 뒤집을 수 있어요.",
    "작은 조각 가져오기는 일꾼 1, 큰 조각은 일꾼 2예요. 장작 패기(일꾼 1, 판마다 자리 둘)는 1칸 조각 둘을 받아요. 다시 쌓기(일꾼 1, 판마다 자리 하나)는 곳간의 조각 하나를 다른 자리로 옮겨요.",
    "놓을 자리가 없는 조각은 가져올 수 없어요. 일꾼이 남아도 넘기기로 이번 판을 마칠 수 있어요. 남은 조각은 판이 끝나면 버려요.",
    "네 판 뒤 빈칸은 하나에 -1점이고 꽉 찬 가로줄과 세로줄은 하나에 +3점이에요. 창문이 비어 있고 둘레 여덟 칸이 모두 덮였으면 -1 대신 +4점이에요. 점수가 높은 사람이 이기고 같으면 빈칸이 적은 사람이 이겨요."
  ],
  css: true,
  setup(n, rng) {
    const s = {
      n, round: 1, first: 0, cur: 0, left: Array(n).fill(WORKERS), pass: Array(n).fill(false), wood: 2, mv: 1, phase: "play",
      grid: Array.from({ length: n }, () => Array(N * N).fill(0)), pcs: Array.from({ length: n }, () => ({})), uid: 1, pk: 1, log: [], rows: null
    };
    fillRows(s, rng);
    logPush(s, { t: "round", r: 1 });
    return s;
  },
  view(s) {
    return { n: s.n, turn: this.turn(s), round: s.round, cur: s.cur, left: s.left, pass: s.pass, wood: s.wood, mv: s.mv, phase: s.phase, rows: s.rows, grid: s.grid, pcs: s.pcs, log: s.log };
  },
  turn(s) { return s.phase === "end" ? [] : [s.cur]; },
  apply(s, seat, a, { rng }) {
    if (s.phase === "end") throw new Error("판이 끝났어요");
    if (seat !== s.cur) throw new Error("내 차례가 아니에요");
    const g = s.grid[seat];
    if (a.t === "pass") { s.pass[seat] = true; logPush(s, { t: "pass", p: seat }); return advance(s, rng); }
    if (a.t === "take") {
      const cost = a.row === "b" ? 2 : 1, row = s.rows[a.row];
      if (!row) throw new Error("조각 줄을 골라요");
      if (s.left[seat] < cost) throw new Error("일꾼이 모자라요");
      const pc = row[a.i];
      if (!pc) throw new Error("그 조각은 없어요");
      if (!(okInt(a.o) && a.o >= 0 && a.o < 8 && okInt(a.r) && okInt(a.c))) throw new Error("놓을 자리를 골라요");
      const cells = abs(pc.t, a.o, a.r, a.c);
      if (!fits(g, cells)) throw new Error("그 자리에는 놓을 수 없어요");
      put(s, seat, pc.t, pc.c, cells);
      row.splice(a.i, 1); s.left[seat] -= cost;
      logPush(s, { t: "take", p: seat, big: a.row === "b", n: cells.length });
      return advance(s, rng);
    }
    if (a.t === "wood") {
      if (s.wood <= 0) throw new Error("장작 자리가 없어요");
      if (s.left[seat] < 1) throw new Error("일꾼이 모자라요");
      const cs = a.cells;
      if (!Array.isArray(cs) || cs.length < 1 || cs.length > 2 || !cs.every(x => Array.isArray(x) && okInt(x[0]) && okInt(x[1]))) throw new Error("놓을 칸을 하나나 둘 골라요");
      if (!fits(g, cs) || (cs.length === 2 && cs[0][0] === cs[1][0] && cs[0][1] === cs[1][1])) throw new Error("그 칸에는 놓을 수 없어요");
      cs.forEach(x => put(s, seat, "m1", 2, [x]));
      s.wood--; s.left[seat]--;
      logPush(s, { t: "wood", p: seat, n: cs.length });
      return advance(s, rng);
    }
    if (a.t === "move") {
      if (s.mv <= 0) throw new Error("다시 쌓기 자리가 없어요");
      if (s.left[seat] < 1) throw new Error("일꾼이 모자라요");
      const pc = s.pcs[seat][a.uid];
      if (!pc) throw new Error("옮길 조각을 골라요");
      if (!(okInt(a.o) && a.o >= 0 && a.o < 8 && okInt(a.r) && okInt(a.c))) throw new Error("놓을 자리를 골라요");
      const cells = abs(pc.t, a.o, a.r, a.c);
      if (!fits(g, cells, a.uid)) throw new Error("그 자리에는 놓을 수 없어요");
      if (cells.map(([r, c]) => r * N + c).sort((x, y) => x - y).join() === pc.cells.join()) throw new Error("다른 자리에 놓아요");
      pc.cells.forEach(i => g[i] = 0); delete s.pcs[seat][a.uid];
      const uid = put(s, seat, pc.t, pc.c, cells);
      s.pcs[seat][uid].c = pc.c;
      s.mv--; s.left[seat]--;
      logPush(s, { t: "move", p: seat });
      return advance(s, rng);
    }
    throw new Error("지금은 할 수 없어요");
  },
  over(s) {
    if (s.phase !== "end") return null;
    const sc = s.grid.map(g => score(g));
    const o = [...Array(s.n).keys()].sort((a, b) => sc[b].total - sc[a].total || sc[a].empty - sc[b].empty || a - b);
    return { text: "곳간을 가장 알차게 채운 사람", rank: o.map((p, i) => [p, `${i + 1}등, ${sc[p].total}점 (빈칸 ${sc[p].empty})`]) };
  },
  bot(s, seat, rng, ctx = {}) {
    const d = { delay: 700 + rng() * 900 }, g = s.grid[seat], L = s.left[seat], mode = ctx.mode || "smart";
    const base = quality(g), cand = [];
    const take = row => {
      const done = new Set();
      s.rows[row].forEach((pc, i) => {
        if (done.has(pc.t)) return; done.add(pc.t);
        const b = bestPlace(g, pc.t, base);
        if (b) cand.push({ v: b.v, cost: row === "b" ? 2 : 1, a: { t: "take", row, i, o: b.o, r: b.r, c: b.c } });
      });
    };
    if (mode === "big") { if (L >= 2) take("b"); if (!cand.length && L >= 1) take("s"); }
    else if (mode === "small") { if (L >= 1) take("s"); }
    else {
      if (L >= 1) take("s");
      if (L >= 2) take("b");
      if (L >= 1 && s.wood > 0) { const w = bestWood(g, base); if (w) cand.push({ v: w.v * .85, cost: 1, a: { t: "wood", cells: w.cells } }); }
      if (L >= 1 && s.mv > 0 && Math.max(0, ...cand.map(x => x.v)) < 2) {
        for (const u of Object.keys(s.pcs[seat])) {
          const pc = s.pcs[seat][u], gg = g.map(x => x === +u ? 0 : x), q0 = quality(gg);
          const b = bestPlace(gg, pc.t, q0), cur = quality(g) - q0;
          if (b && b.v - cur > 1.2) cand.push({ v: b.v - cur, cost: 1, a: { t: "move", uid: +u, o: b.o, r: b.r, c: b.c } });
        }
      }
    }
    if (!cand.length) return { ...d, a: { t: "pass" } };
    for (const c of cand) c.s = c.v / c.cost + rng() * .15;
    cand.sort((x, y) => y.s - x.s);
    return cand[0].v < .2 ? { ...d, a: { t: "pass" } } : { ...d, a: cand[0].a };
  },
  badge(v, i) { return `${score(v.grid[i]).total}점`; },

  // ───────── 화면 ─────────
  render(el, v, me, send, ui) {
    const self = this, n = ui.names, mine = me >= 0 && v.turn.includes(me);
    const sig = JSON.stringify([v.round, v.cur, v.left, v.wood, v.mv, v.rows.s.length, v.rows.b.length, v.phase]);
    if (UI.sig !== sig) Object.assign(UI, { sig, mode: null, row: null, idx: null, o: 0, at: [2, 2], wood: [], uid: null });
    const mi = me >= 0 ? me : (ui.order ? ui.order[0] : 0);
    const g = v.grid[mi], pcs = v.pcs[mi], L = v.left[mi];
    const end = v.phase === "end";

    // 놓을 모양 미리 보기
    let pv = null, ok = false;
    const shapeId = UI.mode === "take" ? v.rows[UI.row][UI.idx]?.t : UI.mode === "move" && UI.uid != null ? pcs[UI.uid]?.t : null;
    if (mine && shapeId) {
      const cells = orient(SHAPE[shapeId], UI.o), pv0 = pivot(cells);
      const h = Math.max(...cells.map(c => c[0])) + 1, w = Math.max(...cells.map(c => c[1])) + 1;
      const top = Math.max(0, Math.min(N - h, UI.at[0] - pv0[0])), left = Math.max(0, Math.min(N - w, UI.at[1] - pv0[1]));
      pv = { cells: cells.map(([y, x]) => (top + y) * N + left + x), top, left };
      const own = UI.mode === "move" ? UI.uid : 0;
      ok = pv.cells.every(i => g[i] === 0 || g[i] === own);
      if (ok && UI.mode === "move" && [...pv.cells].sort((a, b) => a - b).join() === pcs[UI.uid].cells.join()) ok = false;
    }
    const woodSel = mine && UI.mode === "wood" ? UI.wood.map(([r, c]) => r * N + c) : [];
    const sc = score(g);
    const can = {
      s: mine && L >= 1, b: mine && L >= 2, wood: mine && L >= 1 && v.wood > 0 && g.includes(0), move: mine && L >= 1 && v.mv > 0 && Object.keys(pcs).length > 0
    };

    const say = end ? "네 판이 끝났어요"
      : !mine ? `${esc(n[v.cur])}${jo(esc(n[v.cur]), "이/가")} 고르는 중`
      : UI.mode === "wood" ? "1칸 조각을 놓을 칸을 하나나 둘 눌러요"
      : UI.mode === "move" ? (UI.uid == null ? "옮길 조각을 곳간에서 눌러요" : "새 자리를 눌러 맞추고 놓기를 눌러요")
      : UI.mode === "take" ? "곳간 칸을 눌러 자리를 맞추고 놓기를 눌러요"
      : "가져올 조각을 고르거나 아래 일을 골라요";
    const sub = end ? `빈칸 ${sc.parts.empty}점, 줄 +${sc.parts.lines}점, 창문 +${sc.parts.ring}점`
      : `${v.round}/${ROUNDS}판, 일꾼 ${L}, 장작 자리 ${v.wood}, 다시 쌓기 자리 ${v.mv}`;

    // 조각 줄
    const pieceBtn = (pc, row, i) => {
      const cells = SHAPE[pc.t], h = Math.max(...cells.map(c => c[0])) + 1, w = Math.max(...cells.map(c => c[1])) + 1;
      const on = new Set(cells.map(([r, c]) => r * w + c));
      const dis = !can[row] || !placeable(g, pc.t);
      const tag = mine ? "button" : "span";
      return `<${tag} class="bnpc c${pc.c}${UI.mode === "take" && UI.row === row && UI.idx === i ? " sel" : ""}" data-row="${row}" data-i="${i}" data-k="pc${pc.k}" ${mine && dis ? "disabled" : ""}><span class="pm" style="--w:${w};--h:${h}">${Array.from({ length: w * h }, (_, k) => `<i${on.has(k) ? ' class="on"' : ""}></i>`).join("")}</span></${tag}>`;
    };
    const rowH = (row, label, cost) => `<div class="bnrow"><span class="bnlb">${label}<small>일꾼 ${cost}</small></span><div class="bnpcs">${v.rows[row].map((pc, i) => pieceBtn(pc, row, i)).join("") || '<em class="bnnone">없어요</em>'}</div></div>`;

    // 곳간
    const pvSet = new Set(pv ? pv.cells : []);
    const cellsH = [...Array(N * N).keys()].map(i => {
      const r = i / N | 0, c = i % N, u = g[i], pc = u ? pcs[u] : null;
      const same = j => j >= 0 && j < N * N && g[j] === u;
      const cls = ["bncell"];
      if (pc) cls.push("cv", "c" + pc.c);
      if (pc && c < N - 1 && same(i + 1)) cls.push("jr");
      if (pc && r < N - 1 && same(i + N)) cls.push("jb");
      if (pc && c > 0 && same(i - 1)) cls.push("jl");
      if (pc && r > 0 && same(i - N)) cls.push("jt");
      const w = WIN.find(x => x.i === i);
      if (w) cls.push("win");
      if (!u && WIN.some(x => x.ring.includes(i))) cls.push("rg");
      if (pvSet.has(i)) cls.push("pv", ok ? "okp" : "badp");
      if (woodSel.includes(i)) cls.push("pv", "okp");
      if (mine && UI.mode === "move" && u && u === UI.uid && !pv) cls.push("lift");
      if (end && sc.rows.includes(r)) cls.push("ln");
      if (end && sc.cols.includes(c)) cls.push("ln");
      let tag = "";
      if (w && end) { const st = sc.win.find(x => x.i === i).st; tag = `<b class="wt">${st === "ring" ? "+4" : st === "open" ? "-1" : "0"}</b>`; }
      const key = u ? ` data-k="b${mi}-${u}-${i}"` : "";
      const act = mine && ((UI.mode === "take") || (UI.mode === "wood" && !u) || (UI.mode === "move"));
      return `<${act ? "button" : "span"} class="${cls.join(" ")}" data-i="${i}"${key}>${tag}</${act ? "button" : "span"}>`;
    }).join("");
    const strips = [...Array(N).keys()].map(r => `<span class="bnstrip" style="grid-area:${r + 1}/${N + 1}">${sc.rows.includes(r) ? "+3" : ""}</span>`).join("") + [...Array(N).keys()].map(c => `<span class="bnstrip" style="grid-area:${N + 1}/${c + 1}">${sc.cols.includes(c) ? "+3" : ""}</span>`).join("");

    const mini = p => `<span class="bnmini">${v.grid[p].map((u, i) => `<i class="${u ? "c" + v.pcs[p][u].c : WIN.some(w => w.i === i) ? "w" : ""}"></i>`).join("")}</span><small>빈칸 ${score(v.grid[p]).empty}</small>`;

    const lines = v.log.map(x => x.t === "round" ? `<li>${x.r}번째 판</li>`
      : x.t === "take" ? `<li>${nameB(n, x.p)}${jo(nameB(n, x.p), "이/가")} ${x.big ? "큰" : "작은"} 조각(${x.n}칸)을 놓았어요</li>`
      : x.t === "wood" ? `<li>${nameB(n, x.p)}${jo(nameB(n, x.p), "이/가")} 장작 ${x.n}개를 놓았어요</li>`
      : x.t === "move" ? `<li>${nameB(n, x.p)}${jo(nameB(n, x.p), "이/가")} 조각을 다시 쌓았어요</li>`
      : `<li>${nameB(n, x.p)}${jo(nameB(n, x.p), "이/가")} 이번 판을 넘겼어요</li>`).join("");

    const modeBtn = (m, label, en) => `<button class="${UI.mode === m ? "on" : ""}" data-mode="${m}" ${en ? "" : "disabled"}>${label}</button>`;
    el.innerHTML = `<div class="bnt">
      <p class="say">${say}<small>${sub}</small></p>
      ${rim(v, me, ui, mini)}
      <div class="bnrows">${rowH("s", "작은 조각", 1)}${rowH("b", "큰 조각", 2)}</div>
      <div class="mid bnmid"><div class="bnbarn">${cellsH}${strips}</div></div>
      ${mine ? `<div class="acts bnact">
        <button class="bnrot" ${pv ? "" : "disabled"}>돌리기</button><button class="bnflip" ${pv ? "" : "disabled"}>뒤집기</button><button class="bngo" ${(pv && ok) || woodSel.length ? "" : "disabled"}>놓기</button>
        ${modeBtn("wood", "장작 패기", can.wood)}${modeBtn("move", "다시 쌓기", can.move)}<button class="ghost bnpass">넘기기</button></div>` : ""}
      <ol class="log">${lines}</ol>
    </div>`;

    const re = () => self.render(el, v, me, send, ui);
    el.querySelectorAll(".bnpc:not([disabled])").forEach(b => b.onclick = () => {
      UI.mode = "take"; UI.row = b.dataset.row; UI.idx = +b.dataset.i; UI.o = 0; UI.at = UI.at || [2, 2]; UI.wood = []; UI.uid = null; re();
    });
    el.querySelectorAll("[data-mode]:not([disabled])").forEach(b => b.onclick = () => {
      const m = b.dataset.mode;
      UI.mode = UI.mode === m ? null : m; UI.wood = []; UI.uid = null; UI.row = null; UI.idx = null; UI.o = 0; re();
    });
    el.querySelectorAll("button.bncell").forEach(b => b.onclick = () => {
      const i = +b.dataset.i, r = i / N | 0, c = i % N;
      if (UI.mode === "wood") { const k = UI.wood.findIndex(x => x[0] === r && x[1] === c); if (k >= 0) UI.wood.splice(k, 1); else if (UI.wood.length < 2) UI.wood.push([r, c]); else UI.wood = [UI.wood[1], [r, c]]; }
      else if (UI.mode === "move" && UI.uid == null) { if (g[i]) { UI.uid = g[i]; UI.o = 0; UI.at = [r, c]; } }
      else UI.at = [r, c];
      re();
    });
    el.querySelector(".bnrot")?.addEventListener("click", () => { UI.o = (UI.o & 4) | ((UI.o + 1) & 3); re(); });
    el.querySelector(".bnflip")?.addEventListener("click", () => { UI.o = UI.o ^ 4; re(); });
    el.querySelector(".bnpass")?.addEventListener("click", () => send({ t: "pass" }));
    el.querySelector(".bngo")?.addEventListener("click", () => {
      if (UI.mode === "wood") return send({ t: "wood", cells: UI.wood });
      const a = UI.mode === "take" ? { t: "take", row: UI.row, i: UI.idx, o: UI.o, r: pv.top, c: pv.left } : { t: "move", uid: UI.uid, o: UI.o, r: pv.top, c: pv.left };
      send(a);
    });
  }
};

const UI = { sig: "", mode: null, row: null, idx: null, o: 0, at: [2, 2], wood: [], uid: null };
