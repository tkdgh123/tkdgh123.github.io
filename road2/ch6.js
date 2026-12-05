/* 6장 대국정의 다섯 마당. 알고리즘 규칙이 곧 놀이 규칙이에요.
   맞수 정령(6-1 minimax), 가지치기 가위(6-2 alpha-beta pruning), 지평선 감정사(6-2 evaluation function),
   주사위 정령(6-3 expectimax), 효용 저울(6-4 utilities)
   마당마다 play(놀이)는 정리에 쓸 자료를 돌려주고, stand(건너뛰었을 때)는 규칙대로 대신 해 본 자료를 돌려줘요.
   평지 위에서 표지판까지 걸어가면 놀이판이 열리는 방식은 4장의 4-2 이후 마당과 같아요. */

/* ================= 게임 트리 ================= */
// T(종류, 이름, ...자식): 자식이 숫자면 잎. 종류는 max, min, chance
const T = (kind, name, ...kids) => ({ kind, name, kids: kids.map(k => typeof k === "number" ? { kind: "leaf", v: k } : k) });
// 번호표(id), 깊이, 가로 자리(x)를 붙여요. 잎은 왼쪽부터 0, 1, 2 ...
function prep(root) {
  let i = 0, leafN = 0; const all = [];
  (function go(n, d, parent) {
    n.id = "n" + i++; n.depth = d; n.parent = parent; all.push(n);
    if (n.kids) { n.kids.forEach(k => go(k, d + 1, n)); n.x = (n.kids[0].x + n.kids[n.kids.length - 1].x) / 2; } else n.x = leafN++;
  })(root, 0, null);
  root.all = all; root.maxDepth = Math.max(...all.map(n => n.depth));
  root.byId = Object.fromEntries(all.map(n => [n.id, n]));
  return root;
}
const isLeaf = n => !n.kids;
const leavesOf = n => isLeaf(n) ? [n] : n.kids.flatMap(leavesOf);
const subtreeOf = n => [n, ...(n.kids || []).flatMap(subtreeOf)];
// 정답 값: MAX는 max, MIN은 min, chance는 확률 가중 평균(p가 없으면 균등)
function solve(n) {
  if (isLeaf(n)) return n.v;
  const vs = n.kids.map(solve);
  if (n.kind === "max") return Math.max(...vs);
  if (n.kind === "min") return Math.min(...vs);
  return vs.reduce((s, v, i) => s + v * (n.p ? n.p[i] : 1 / vs.length), 0);
}
const fm = x => x === Infinity ? "+∞" : x === -Infinity ? "−∞" : String(x);
const KIND_NAME = { max: "나(MAX)", min: "정령(MIN)", chance: "주사위(chance)" };

const TR = { dx: 46, dy: 62, pad: 26 };
/* 나무 그림(SVG). view의 칸마다 노드별로 바꿔요.
   view.leaf[id] 잎 글자, view.val[id] 안쪽 노드 옆 알약 글자, view.cls[id] 노드 모양 상태, view.edge[id] 부모와 잇는 선 상태, view.sub[id] 잎 아래 이름 */
function treeSvg(root, view = {}) {
  const get = (k, id) => (view[k] || {})[id];
  const leaves = root.all.filter(isLeaf).length;
  const W = TR.pad * 2 + (leaves - 1) * TR.dx + 40, top = 30, H = top + root.maxDepth * TR.dy + 44;
  const X = n => TR.pad + n.x * TR.dx, Y = n => top + n.depth * TR.dy;
  let edges = "", nodes = "";
  for (const n of root.all) {
    if (n.parent) {
      const p = n.parent, x1 = X(p), y1 = Y(p) + 15, x2 = X(n), y2 = Y(n) - 14, e = get("edge", n.id) || "";
      edges += `<line class="g-edge ${e}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      if (e === "cut") edges += `<path class="g-x" d="M${mx - 6} ${my - 6} l12 12 M${mx + 6} ${my - 6} l-12 12"/>`;
      if (p.pl && p.kind === "chance") edges += `<text class="g-p" x="${mx + (x2 < x1 ? -12 : 12)}" y="${my - 2}">${p.pl[p.kids.indexOf(n)]}</text>`;
    }
  }
  for (const n of root.all) {
    const x = X(n), y = Y(n), cls = get("cls", n.id) || "";
    if (isLeaf(n)) {
      const t = String(get("leaf", n.id) ?? n.v), small = t.length > 3 ? " sm" : "", q = t === "?" ? " q" : "";
      const sub = get("sub", n.id);
      nodes += `<g class="g-n leaf ${n.fog ? "fog " : ""}${cls}"><rect x="${x - 18}" y="${y - 13}" width="36" height="26" rx="3"/>
        <text class="g-v${small}${q}" x="${x}" y="${y + 1}">${t}</text>${sub ? `<text class="g-sub" x="${x}" y="${y + 28}">${sub}</text>` : ""}</g>`;
      continue;
    }
    const shape = n.kind === "max" ? `<polygon points="${x},${y - 17} ${x - 19},${y + 13} ${x + 19},${y + 13}"/>`
      : n.kind === "min" ? `<polygon points="${x - 19},${y - 13} ${x + 19},${y - 13} ${x},${y + 17}"/>`
      : `<circle cx="${x}" cy="${y}" r="15"/>`;
    const v = get("val", n.id);
    let pill = "";
    if (v !== undefined) {
      const w = 12 + 8 * String(v).length, bound = /^[≤≥]/.test(v);
      pill = `<g class="g-pill${bound ? " bound" : ""}"><rect x="${x + 22}" y="${y - 11}" width="${w}" height="22" rx="11"/><text x="${x + 22 + w / 2}" y="${y + 1}">${v}</text></g>`;
    }
    nodes += `<g class="g-n ${n.kind} ${cls}">${shape}${pill}</g>`;
  }
  return `<svg class="gt" viewBox="0 0 ${W} ${H}" role="img" aria-label="게임 트리 그림">${edges}${nodes}</svg>`;
}
const newView = () => ({ val: {}, leaf: {}, cls: {}, edge: {}, sub: {} });
const treeBox = (root, view) => `<div class="gt-wrap">${treeSvg(root, view)}</div>`;
const SKIPPED = "놀이를 건너뛰어서 규칙대로 대신 해 본 결과예요. ";

/* ================= 무대 (4장과 같은 놀이판 덮개) ================= */
function openStage(st, body) {
  openSheet("stage", `<p class="cuts-src">${srcLine(st)}</p>
    <div class="stage-main">${body}</div>
    <div class="qz-foot"><button class="btn btn-3" id="stage-pass">건너뛰기</button></div>`);
  $("#stage-pass").onclick = () => skipPhase();
}
const stageSay = html => { $("#ssay").innerHTML = html; };
const STAGE_BODY = `<div class="stage-left" id="gview"></div>
  <div class="stage-right"><p class="stage-say" id="ssay"></p><div id="sctl" class="sctl"></div></div>`;
const ctl = html => { $("#sctl").innerHTML = html; };
const btn = (v, text, cls = "btn-2") => `<button class="btn ${cls}" data-v="${v}">${text}</button>`;
const acts = (...b) => `<div class="sctl-acts">${b.join("")}</div>`;
const choose = () => pick("#sctl [data-v]");
const draw = html => { $("#gview").innerHTML = html; };
const station = id => STATIONS.find(s => s.id === id);

/* ================= 마당 1. 맞수 정령 = minimax ================= */
const minimaxTree = () => prep(T("max", "루트",
  T("min", "왼쪽 정령", 3, 12, 8), T("min", "가운데 정령", 2, 4, 6), T("min", "오른쪽 정령", 14, 5, 2)));
const WAYS = ["왼쪽", "가운데", "오른쪽"];

// 값을 다 올린 최종 그림. 가장 좋은 길과 그 밑에서 정령이 고른 잎에 빨간 선
function duelFinalView(root) {
  const v = newView(), best = solve(root);
  for (const k of root.kids) {
    v.val[k.id] = String(solve(k));
    if (solve(k) === best) {
      v.edge[k.id] = "hot";
      const leaf = k.kids.find(l => l.v === best); v.edge[leaf.id] = "hot"; v.cls[leaf.id] = "hit";
    }
  }
  v.val[root.id] = String(best);
  return v;
}
function duelData(skipped) {
  const root = minimaxTree(), mins = root.kids.map(solve), best = solve(root);
  return {
    scene: treeBox(root, duelFinalView(root)),
    line: (skipped ? SKIPPED : "") + `세 길의 값은 ${mins.join(", ")} 순서고, root의 minimax value는 ${best} 하나예요. 가장 큰 잎 ${Math.max(...root.all.filter(isLeaf).map(l => l.v))} 위로는 정령이 고를 잎이 아니라서 올라오지 못했어요. root value는 잎 중 하나의 값 그대로이고 평균은 나오지 않았어요.`
  };
}
async function duelPlay() {
  await arrive(SPOT.duel, "대국정 첫 자리까지 걸어가요");
  goal("대국정, 맞수 정령과 한 판");
  openStage(station("duel"), STAGE_BODY);
  const root = minimaxTree(), view = newView(), best = solve(root);
  draw(treeBox(root, view));
  stageSay("<b>사부</b> 맞수 정령과 한 판이다. 내가 길을 하나 고르면 정령이 그 아래에서 잎 하나를 고르고 판이 끝난다. 잎의 숫자가 내 점수(terminal utility)다. zero-sum이라 정령은 내 점수를 가장 낮게 만들려 한다. 어느 길로 가겠는가.");
  ctl(acts(...root.kids.map((_, i) => btn(i, WAYS[i] + " 길"))));
  const way = root.kids[+await choose()];
  view.edge[way.id] = "hot"; draw(treeBox(root, view)); await wait(600);
  const low = Math.min(...way.kids.map(l => l.v)), leaf = way.kids.find(l => l.v === low);
  view.edge[leaf.id] = "hot"; view.cls[leaf.id] = "hit"; draw(treeBox(root, view));
  const allMax = Math.max(...root.all.filter(isLeaf).map(l => l.v));
  stageSay(low === best
    ? `<b>사부</b> 정령이 고른 잎은 ${low}. 처음부터 잘 골랐다. 왜 그 길이 가장 좋은지 값을 올려 보며 확인해 보자.`
    : `<b>사부</b> 정령이 고른 잎은 ${low}. 이 길 아래 가장 큰 잎은 ${Math.max(...way.kids.map(l => l.v))}. 하지만 그 잎은 정령이 고를 잎이 아니다. 혼자 하는 판이라면 모든 갈래를 내가 고르니 가장 큰 잎 ${allMax}에 갈 수 있었을 것이다. 이제 값을 올려 보며 제대로 골라 보자.`);
  ctl(acts(btn("go", "값 올려 보내 보기", "btn")));
  await choose();

  // 아래에서 위로 값 올리기: 각 노드는 자식 값 중 하나를 위로 올린다
  Object.assign(view, newView());
  stageSay("<b>사부</b> 각 노드는 자식 값 중 하나를 위로 올려 보낸다. 먼저 정령(MIN) 노드부터. 어떤 값이 올라오는가.");
  const askValue = async node => {
    view.cls[node.id] = "cur"; draw(treeBox(root, view));
    const vals = [...new Set(node.kids.map(k => solve(k)))];
    ctl(`<p class="sctl-now">${KIND_NAME[node.kind]} 노드, 올라올 값은</p>` + acts(...vals.map(v => btn(v, v))));
    for (;;) {
      const v = +await choose();
      if (v === solve(node)) return v;
      stageSay(node.kind === "min"
        ? "<b>사부</b> MIN은 내 점수를 가장 낮게 만들려 한다. 자식 값 중 가장 작은 것이 올라온다."
        : "<b>사부</b> root는 MAX, 내 차례다. 내가 고를 수 있으니 가장 큰 값이 올라온다.");
    }
  };
  for (const k of root.kids) {
    const v = await askValue(k);
    delete view.cls[k.id]; view.val[k.id] = String(v);
    view.edge[k.kids.find(l => l.v === v).id] = "hot";
  }
  stageSay("<b>사부</b> 이제 root, 내 차례(MAX)다. 정령이 올려 보낸 세 값 중 무엇을 고르겠는가.");
  const rv = await askValue(root);
  delete view.cls[root.id]; view.val[root.id] = String(rv);
  view.edge[root.kids.find(k => solve(k) === rv).id] = "hot";
  draw(treeBox(root, view));
  stageSay(`<b>사부</b> root의 minimax value는 ${rv}. 잎 중 하나의 값 그대로다. 평균은 어디에도 나오지 않았다. 그 길로 가면 정령이 최선을 다해도 이 값은 지킨다.`);
  ctl(acts(btn("go", "정리 보기", "btn")));
  await choose();
  return duelData(false);
}

/* ================= 마당 2. 가지치기 가위 = alpha-beta pruning ================= */
// 슬라이드 24쪽 나무(6-1)를 6-2 3~4쪽에서 그대로 다시 쓰고, 둘째 나무는 6-2 9쪽 퀴즈 2의 나무
const ABTREES = [
  () => prep(T("max", "루트",
    T("min", "왼쪽 정령", 3, 12, 8), T("min", "가운데 정령", 2, 4, 6), T("min", "오른쪽 정령", 14, 5, 2))),
  () => prep(T("max", "루트",
    T("min", "왼쪽 정령", T("max", "나", 10, 6), T("max", "나", 100, 8)),
    T("min", "오른쪽 정령", T("max", "나", 1, 2), T("max", "나", 20, 4))))
];

/* 강의 코드(max-value, min-value)를 그대로 돌려 사건 목록을 만들어요.
   놀이도 건너뛰기도 이 목록 하나를 써요. 사건: enter, leaf, v, ask, cut, done. 모두 그때의 v, alpha, beta를 달고 있어요.
   ask는 '남은 가지를 볼까, 자를까'를 묻는 자리이고, cut 값이 정답이에요(한쪽 경계가 무한대면 자를 수 없으니 묻지 않아요). */
function abTrace(root) {
  const ev = []; let visited = 0;
  const push = (t, n, v, a, b, extra) => ev.push({ t, id: n.id, v, a, b, ...extra });
  function value(n, a, b) {
    if (isLeaf(n)) { push("leaf", n, n.v, a, b); visited++; return n.v; }
    const isMax = n.kind === "max", last = n.kids.length - 1;
    let v = isMax ? -Infinity : Infinity;
    push("enter", n, v, a, b);
    for (let i = 0; i <= last; i++) {
      const c = value(n.kids[i], a, b);
      v = isMax ? Math.max(v, c) : Math.min(v, c);
      const hit = isMax ? v >= b : v <= a, more = i < last;
      if (more && isFinite(isMax ? b : a)) push("ask", n, v, a, b, { cut: hit });
      if (hit) {
        if (more) push("cut", n, v, a, b, { skip: n.kids.slice(i + 1).flatMap(subtreeOf).map(s => s.id), top: n.kids.slice(i + 1).map(s => s.id) });
        push("done", n, v, a, b, { exact: !more });
        return v;
      }
      if (isMax) a = Math.max(a, v); else b = Math.min(b, v);
      push("v", n, v, a, b);
    }
    push("done", n, v, a, b, { exact: true });
    return v;
  }
  const rootValue = value(root, -Infinity, Infinity);
  return { ev, visited, total: root.all.filter(isLeaf).length, value: rootValue };
}
const boundText = (n, v) => (n.kind === "min" ? "≤" : "≥") + v;

// 사건 하나를 그림 상태에 반영. 화면 글(panel)은 enter, v, ask, cut, done에서 바뀌어요
function applyAb(e, c) {
  const n = c.root.byId[e.id], v = c.view;
  const setCur = node => { for (const k in v.cls) if (v.cls[k] === "cur") delete v.cls[k]; v.cls[node.id] = "cur"; };
  if (e.t === "enter" || e.t === "v" || e.t === "ask") setCur(n);
  if (e.t === "leaf") { v.leaf[n.id] = String(e.v); setCur(n); }
  if (e.t === "v") v.val[n.id] = boundText(n, e.v);
  if (e.t === "cut") {
    e.skip.forEach(id => { const s = c.root.byId[id]; v.cls[id] = "dim" + (isLeaf(s) ? " hid" : ""); v.edge[id] = e.top.includes(id) ? "cut" : "cutd"; });
  }
  if (e.t === "done") { v.val[n.id] = e.exact ? String(e.v) : boundText(n, e.v); delete v.cls[n.id]; }
  if (["enter", "v", "ask", "cut", "done"].includes(e.t)) c.panel = e;
}
function abContext(root) {
  const view = newView();
  root.all.filter(isLeaf).forEach(l => { view.leaf[l.id] = "?"; view.cls[l.id] = "hid"; });
  return { root, view, panel: null };
}
function abPanel(e, root) {
  if (!e) return "";
  const n = root.byId[e.id];
  return `<div class="ab-panel"><p class="ab-who">지금 보는 곳 ${n.name === "나" || n.name === "루트" ? KIND_NAME[n.kind] : n.name + "(MIN)"}</p>
    <div class="ab-nums"><span>v<b>${fm(e.v)}</b></span><span>alpha<b>${fm(e.a)}</b></span><span>beta<b>${fm(e.b)}</b></span></div>
    <p class="ab-note">alpha는 위의 MAX가 이미 확보한 최선, beta는 위의 MIN이 이미 확보한 최선이에요</p></div>`;
}
// 놀이 없이 끝까지 돌린 그림(정리와 건너뛰기에서 씀)
function abFinal(root) {
  const t = abTrace(root), c = abContext(root);
  t.ev.forEach(e => applyAb(e, c));
  return { ...t, view: c.view };
}
function pruneData(skipped) {
  const rs = ABTREES.map(f => { const root = f(); return { root, ...abFinal(root) }; });
  const [a, b] = rs;
  return {
    scene: treeBox(a.root, a.view),
    line: (skipped ? SKIPPED : "") + `첫 나무에서는 잎 ${a.total}개 중 ${a.visited}개만 봤고 root value는 ${a.value} 하나였어요. 둘째 나무에서는 잎 ${b.total}개 중 ${b.visited}개만 봤고 root value는 ${b.value} 하나였어요. 둘 다 minimax와 같은 값이에요. 잘린 노드에는 정확한 값 대신 ≤ 같은 bound만 남았어요.`
  };
}
async function pruneRound(root, round) {
  const { ev, visited, total, value } = abTrace(root), c = abContext(root);
  const redraw = extra => { draw(treeBox(root, c.view)); ctl(abPanel(c.panel, root) + (extra || "")); };
  redraw();
  let seenAlpha = false;
  for (const e of ev) {
    applyAb(e, c);
    redraw();
    if (e.t === "ask") { await askCut(e, root, redraw); continue; }
    if (e.t === "cut") {
      const n = root.byId[e.id];
      stageSay(n.kind === "min"
        ? `<b>사부</b> 남은 가지는 보지 않는다. 이 정령의 진짜 값은 모른다. '많아야 ${e.v}'라는 bound만 안다. 위의 MAX가 고를 일이 없다는 것만 알면 충분하다.`
        : `<b>사부</b> 남은 가지는 보지 않는다. 이 노드의 진짜 값은 모른다. '적어도 ${e.v}'라는 bound만 안다. 위의 MIN이 고를 일이 없다는 것만 알면 충분하다.`);
      await wait(1100); continue;
    }
    if (e.t === "v" && e.id === root.id && !seenAlpha) {
      seenAlpha = true;
      stageSay(`<b>사부</b> root가 지금까지 확보한 값은 ${e.v} 이상이다. MAX의 값은 올라가기만 하니 이 값은 내려가지 않는다. 이것이 alpha다.`);
      await wait(1300); continue;
    }
    await wait(e.t === "leaf" ? 620 : e.t === "enter" ? 250 : 380);
  }
  stageSay(`<b>사부</b> root value는 ${value} 하나다. 잎 ${total}개 중 ${visited}개만 봤다. minimax로 전부 봤을 때와 같은 값이다.`);
  return { root, view: c.view, visited, total, value };
}
// 남은 가지를 볼까, 자를까. 틀리면 이유를 말해 주고 다시 묻는다
async function askCut(e, root, redraw) {
  const n = root.byId[e.id], isMin = n.kind === "min";
  stageSay(isMin
    ? `<b>사부</b> 이 정령(MIN)의 v = ${fm(e.v)}. 자식을 볼수록 내려가기만 한다. 위의 MAX가 이미 확보한 값 alpha = ${fm(e.a)}. 남은 가지를 볼까, prune할까.`
    : `<b>사부</b> 이 나(MAX)의 v = ${fm(e.v)}. 볼수록 올라가기만 한다. 위의 MIN이 이미 확보한 값 beta = ${fm(e.b)}. 남은 가지를 볼까, prune할까.`);
  redraw(acts(btn("see", "남은 가지도 본다"), btn("cut", "남은 가지를 prune한다", "btn")));
  for (;;) {
    const a = await choose();
    if ((a === "cut") === e.cut) return;
    if (e.cut) stageSay(isMin
      ? `<b>사부</b> v = ${e.v}, alpha = ${fm(e.a)}. v가 alpha 이하다. 이 정령의 값은 ${e.v} 이하라서 위의 MAX는 이미 가진 alpha 쪽을 고른다. 더 볼 필요가 없다.`
      : `<b>사부</b> v = ${e.v}, beta = ${fm(e.b)}. v가 beta 이상이다. 이 노드의 값은 ${e.v} 이상이라서 위의 MIN은 이미 가진 beta 쪽을 고른다. 더 볼 필요가 없다.`);
    else stageSay(isMin
      ? `<b>사부</b> v = ${e.v}, alpha = ${fm(e.a)}. 아직 v가 alpha보다 크다. 남은 가지를 보기 전에는 이 정령이 위의 MAX에게 뽑힐 수도 있다. 더 봐야 한다.`
      : `<b>사부</b> v = ${e.v}, beta = ${fm(e.b)}. 아직 v가 beta보다 작다. 남은 가지를 보기 전에는 이 노드가 위의 MIN에게 뽑힐 수도 있다. 더 봐야 한다.`);
  }
}
async function prunePlay() {
  await arrive(SPOT.prune, "가지치기 가위까지 걸어가요");
  goal("가지치기 가위");
  openStage(station("prune"), STAGE_BODY);
  const results = [];
  for (let r = 0; r < ABTREES.length; r++) {
    const root = ABTREES[r]();
    const c0 = abContext(root);
    draw(treeBox(root, c0.view));
    stageSay(r === 0
      ? "<b>사부</b> 방금 그 나무다. 이번에는 잎이 가려져 있고 왼쪽부터 하나씩 열린다. root가 이미 확보한 값을 기억해 두었다가 볼 필요 없는 가지를 prune하면 된다."
      : "<b>사부</b> 한 층 깊은 나무다. 이번에는 MAX 노드 밑에서도 prune할 수 있다. 위의 MIN이 확보한 값 beta를 같이 봐라.");
    ctl(acts(btn("go", "잎 열기 시작", "btn")));
    await choose();
    results.push(await pruneRound(root, r));
    ctl(acts(btn("go", r < ABTREES.length - 1 ? "다음 나무" : "정리 보기", "btn")));
    await choose();
  }
  return pruneData(false);
}

/* ================= 마당 3. 지평선 감정사 = depth-limited search, evaluation function ================= */
const evalVal = (f, w) => w[0] * f[0] + w[1] * f[1];
const boardNames = ["A", "B", "C", "D"];
const evalTree = () => {
  const r = prep(T("max", "루트", T("min", "왼쪽 수", 0, 0), T("min", "오른쪽 수", 0, 0)));
  r.all.filter(isLeaf).forEach((l, i) => { l.fog = true; l.board = i; });
  return r;
};
// 가중치 w로 본 네 판의 감정 값, 두 수의 값, 고른 쪽
function evalRead(w) {
  const e = EVAL_BOARDS.map(f => evalVal(f, w)), L = Math.min(e[0], e[1]), R = Math.min(e[2], e[3]);
  return { e, L, R, side: L > R ? "왼쪽" : R > L ? "오른쪽" : "동점" };
}
const TRUE_READ = evalRead(EVAL_TRUE_W);   // 사부가 끝까지 읽어 알아낸 값
function evalView(root, w) {
  const r = evalRead(w), v = newView();
  root.all.filter(isLeaf).forEach(l => { v.leaf[l.id] = String(r.e[l.board]); v.sub[l.id] = boardNames[l.board]; });
  v.val[root.kids[0].id] = String(r.L); v.val[root.kids[1].id] = String(r.R);
  if (r.side !== "동점") { const k = root.kids[r.side === "왼쪽" ? 0 : 1]; v.edge[k.id] = "hot"; v.val[root.id] = String(Math.max(r.L, r.R)); }
  return v;
}
function evalTable(w) {
  const r = evalRead(w);
  return `<table class="ev"><tr><th>판</th><th>f1<br>queen 수 차이</th><th>f2<br>rook 수 차이</th><th>감정 값</th><th>진짜 값</th></tr>
    ${EVAL_BOARDS.map((f, i) => `<tr><th>${boardNames[i]}</th><td>${f[0]}</td><td>${f[1]}</td>
      <td class="now${r.e[i] === TRUE_READ.e[i] ? " same" : ""}"><b>${r.e[i]}</b></td><td>${TRUE_READ.e[i]}</td></tr>`).join("")}</table>`;
}
function horizonData(w, skipped) {
  const root = evalTree(), r = evalRead(w), exact = r.e.every((x, i) => x === TRUE_READ.e[i]);
  return {
    scene: treeBox(root, evalView(root, w)),
    line: (skipped ? SKIPPED : "") + `Eval(s) = w1 f1(s) + w2 f2(s)에서 weight w1 = ${w[0]}, w2 = ${w[1]}일 때 네 판의 평가는 ${r.e.join(", ")} 순서고, 사부가 끝까지 읽은 진짜 값은 ${TRUE_READ.e.join(", ")} 순서예요. ` +
      (exact ? "딱 맞았지만 실제 게임에서는 진짜 값을 몰라서 이렇게 못 맞춰요." : "그래도 같은 수를 골랐지만 값이 다르니 다른 판에서는 틀릴 수 있어요. evaluation function은 근사라서 최적 보장이 없어요.")
  };
}
async function horizonPlay() {
  await arrive(SPOT.horizon, "지평선 감정사에게 걸어가요");
  goal("지평선 감정사");
  openStage(station("horizon"), STAGE_BODY);
  const root = evalTree(), w = [1, 1];
  stageSay(`<b>사부</b> 이 판은 끝까지 읽기엔 너무 크다. 그래서 두 수 앞까지만 보는 depth-limited search를 쓴다. 멈춘 자리 A부터 D는 끝나지 않은 판이라 evaluation function이 점수를 준다. Eval(s) = w1 f1(s) + w2 f2(s). 사부는 끝까지 읽어서 진짜 값을 알고 있다. weight를 바꿔 감정 값을 진짜 값에 맞춰 보아라.`);
  let judged = false;
  for (;;) {
    const r = evalRead(w);
    draw(treeBox(root, evalView(root, w)) + evalTable(w));
    ctl(`<p class="ev-pick">이 weight로 고른 수 <b>${r.side}</b> ${r.side === "동점" ? "(두 수의 값이 같아요)" : `(왼쪽 ${r.L}, 오른쪽 ${r.R})`}</p>
      ${[0, 1].map(i => `<div class="w-row"><span>w${i + 1}<small>${["f1 queen 수 차이에", "f2 rook 수 차이에"][i]} 주는 weight</small></span>
        <button class="btn btn-2" data-v="d${i}" ${w[i] <= 0 ? "disabled" : ""}>−</button><b>${w[i]}</b><button class="btn btn-2" data-v="u${i}" ${w[i] >= EVAL_W_MAX ? "disabled" : ""}>+</button></div>`).join("")}
      ${acts(btn("go", judged ? "이 weight로 다시 둔다" : "이 weight로 둔다", "btn"))}`);
    const v = await choose();
    if (v[0] === "d") w[+v[1]]--; else if (v[0] === "u") w[+v[1]]++;
    if (v !== "go") continue;
    const rr = evalRead(w), exact = rr.e.every((x, i) => x === TRUE_READ.e[i]);
    judged = true;
    if (rr.side === "동점") { stageSay("<b>사부</b> 두 수의 값이 같아서 evaluation function만으로는 수를 고를 수 없다. weight를 바꿔 보아라."); continue; }
    if (rr.side !== TRUE_READ.side) {
      stageSay(`<b>사부</b> 이 weight로는 ${rr.side} 수를 고른다. 사부가 끝까지 읽어 보니 진짜로 좋은 수는 ${TRUE_READ.side} 수다. evaluation function이 엉성하면 틀린 수를 둔다. queen을 앞선 판 C와 D가 더 좋게 보이도록 맞춰 보아라.`);
      continue;
    }
    if (exact) { stageSay("<b>사부</b> 네 판의 감정 값이 진짜 값과 모두 같다. 진짜 minimax value를 돌려주는 ideal evaluation function에 닿았다. 실제 게임에서는 진짜 값을 모르니 이렇게 딱 맞추기 어렵다."); break; }
    stageSay(`<b>사부</b> ${rr.side} 수를 골랐다. 사부의 진짜 값과 같은 수다. 그래도 감정 값이 진짜 값과 다르다. evaluation function은 근사라서 다른 판에서는 틀릴 수 있다. 더 맞춰 보거나 이대로 마쳐도 된다.`);
    ctl(acts(btn("more", "더 맞춰 보기"), btn("done", "이대로 마치기", "btn")));
    if (await choose() === "done") break;
  }
  ctl(acts(btn("go", "정리 보기", "btn")));
  await choose();
  return horizonData(w, false);
}

/* ================= 마당 4. 주사위 정령 = expectimax ================= */
// 슬라이드 3쪽: 잎 10, 10 | 9, 100을 MIN으로 읽을 때와 chance node로 읽을 때
const diceTree = bigLeaf => {
  const r = prep(T("max", "루트", T("min", "왼쪽", 10, 10), T("min", "오른쪽", 9, 100)));
  r.kids.forEach(k => { k.p = [0.5, 0.5]; k.pl = ["1/2", "1/2"]; });
  if (bigLeaf) r.kids[1].kids[1].v = 1e9;
  return r;
};
const asKind = (root, kind) => { root.kids.forEach(k => { k.kind = kind; }); return root; };
const numText = x => Number.isInteger(x) ? String(x) : x >= 1e6 ? "약 " + Math.round(x / 1e8) + "억" : String(Math.round(x * 100) / 100);
function diceView(root, showVals, leafBig) {
  const v = newView();
  if (leafBig) v.leaf[root.kids[1].kids[1].id] = "10억";
  if (showVals) root.kids.forEach(k => { v.val[k.id] = numText(solve(k)); });
  return v;
}
// 5판 실험 결과(슬라이드 17쪽 그대로). pips는 판마다 이겼는지
const EXPERIMENT = [
  [{ win: 5, avg: 483 }, { win: 5, avg: 493 }],
  [{ win: 1, avg: -303 }, { win: 5, avg: 503 }]
];
const ROW_NAMES = ["minimax Pac-Man<small>유령이 적이라고 가정</small>", "expectimax Pac-Man<small>유령이 chance라고 가정</small>"];
const COL_NAMES = ["adversarial ghost", "random ghost"];
const WIN_PATTERN = n => [0, 1, 2, 3, 4].map(i => n === 5 || i === 2 ? "w" : "l");   // 5승이면 전부 승, 1승이면 가운데 판만 승
function expTable(done) {
  const cell = (r, c) => {
    const x = EXPERIMENT[r][c], on = done.has(`${r}${c}`);
    if (!on) return `<td>${btn(`${r}${c}`, "5판 돌리기")}</td>`;
    const wrong = (r === 0 && c === 1) || (r === 1 && c === 0);
    return `<td class="${wrong ? "bad" : "ok"}"><div class="pips">${WIN_PATTERN(x.win).map(k => `<i class="${k}"></i>`).join("")}</div><b>승 ${x.win}/5, 평균 ${x.avg}</b></td>`;
  };
  return `<table class="tb"><tr><th></th>${COL_NAMES.map(c => `<th>${c}</th>`).join("")}</tr>
    ${[0, 1].map(r => `<tr><th>${ROW_NAMES[r]}</th>${cell(r, 0)}${cell(r, 1)}</tr>`).join("")}</table>
    <p class="gt-key">Pac-Man은 depth 4 탐색, 유령은 depth 2 탐색(슬라이드 17쪽)</p>`;
}
function diceData(skipped) {
  const root = asKind(diceTree(false), "chance");
  return {
    scene: `<div class="gt-wrap">${treeSvg(asKind(diceTree(false), "min"), diceView(root, true))}</div><div class="gt-wrap">${treeSvg(root, diceView(root, true))}</div>`,
    line: (skipped ? SKIPPED : "") + "같은 잎 10, 10 | 9, 100을 위는 MIN(왼쪽 10, 오른쪽 9), 아래는 chance node(왼쪽 10, 오른쪽 54.5)로 읽으면 선택이 반대가 돼요. 바뀐 것은 가정뿐이에요. 5판 실험에서 낙관(chance라 가정)이 틀리면 1승 4패, 비관이 틀리면 5승이었어요."
  };
}
async function dicePlay() {
  await arrive(SPOT.dice, "주사위 정령에게 걸어가요");
  goal("주사위 정령");
  openStage(station("dice"), STAGE_BODY);

  // 라운드 A: 같은 숫자를 MIN으로 읽기, chance node로 읽기
  const root = diceTree(false);
  draw(treeBox(root, newView()));
  stageSay("<b>사부</b> 같은 나무를 두 가지로 읽어 본다. 먼저 가운데 층이 맞수 고수(MIN)다. 고수는 내가 어느 길로 가든 가장 낮은 잎을 고른다. 어느 길로 가겠는가.");
  const readRound = async (kind, good) => {
    for (;;) {
      ctl(acts(btn("0", "왼쪽 길"), btn("1", "오른쪽 길")));
      const i = +await choose(), shown = diceView(root, true);
      draw(treeBox(root, shown));
      if (i === good) return;
      stageSay(kind === "min"
        ? "<b>사부</b> 고수는 오른쪽에서 9를 골랐다. 100은 내 몫이 아니다. 왼쪽은 어느 잎이든 10이다. 다시 골라 보자."
        : "<b>사부</b> 왼쪽은 10. 오른쪽 평균은 54.5. 100을 받을 길이 절반이나 있다. 다시 골라 보자.");
    }
  };
  await readRound("min", 0);
  stageSay("<b>사부</b> 고수를 상대로는 왼쪽이다. 100이 있어도 고수가 9를 줄 테니 쓸모가 없다.");
  ctl(acts(btn("go", "가운데 층을 주사위로 바꾸기", "btn")));
  await choose();
  asKind(root, "chance"); draw(treeBox(root, newView()));
  stageSay("<b>사부</b> 이번엔 가운데 층이 주사위(chance node)다. 내 점수를 깎으려는 마음이 없고 반반으로 갈린다. 값은 확률 가중 평균이다. 어느 길로 가겠는가.");
  await readRound("chance", 1);
  stageSay("<b>사부</b> 숫자는 하나도 안 바뀌었는데 답이 반대다. 바뀐 것은 가운데 층이 누구냐는 가정(model)뿐이다.");
  ctl(acts(btn("go", "잎 100을 10억으로 바꿔 보기", "btn")));
  await choose();
  const big = diceTree(true);
  let kind = "chance";
  for (;;) {
    asKind(big, kind); draw(treeBox(big, diceView(big, true, true)));
    stageSay(kind === "min"
      ? "<b>사부</b> MIN으로 읽으면 오른쪽은 min(9, 10억) = 9. 선택이 그대로다. MAX와 MIN은 값의 순서만 본다."
      : "<b>사부</b> chance node로 읽으면 오른쪽 평균이 약 5억으로 확 뛴다. 평균은 값의 크기까지 본다. 그래서 expectimax에서는 evaluation function의 숫자 크기를 신중하게 정해야 한다.");
    ctl(acts(btn(kind === "min" ? "chance" : "min", kind === "min" ? "주사위로 읽기" : "고수(MIN)로 읽기"), btn("go", "다음", "btn")));
    const v = await choose();
    if (v === "go") break;
    kind = v;
  }

  // 라운드 B: 가정과 실제 2 x 2
  const done = new Set();
  const comment = k => ({
    "00": "minimax Pac-Man이 adversarial ghost를 만났다. 가정이 맞았다. 483점.",
    "01": "random ghost인데 minimax로 겁을 먹었다. 493점으로 괜찮지만 expectimax의 503점보다 낮다. pessimism이 틀린 대가는 작다.",
    "10": "adversarial ghost인데 chance라고 가정했다. 5판 중 4판을 졌고 평균은 -303점이다. 적은 내가 낮게 본 상황을 일부러 만든다. optimism이 틀린 대가는 크다.",
    "11": "가정이 맞았다. 겁먹지 않고 점수를 챙겨 503점으로 가장 높다."
  })[k];
  draw(expTable(done));
  stageSay("<b>사부</b> 이번엔 Pac-Man이 유령을 어떻게 가정했는지와 유령의 실제를 맞춰 5판씩 둬 본 실험이다. 칸을 눌러 돌려 보아라.");
  for (;;) {
    ctl(done.size === 4 ? acts(btn("go", "다음", "btn")) : `<p class="sctl-now">칸을 눌러 돌려 봐요 (${done.size}/4)</p>`);
    const v = await pick("#gview [data-v], #sctl [data-v]");
    if (v === "go") break;
    done.add(v); draw(expTable(done));
    stageSay(`<b>사부</b> ${comment(v)}${done.size === 4 ? " 가정이 틀린 두 칸의 손해가 확연히 다르다." : ""}`);
  }

  // 라운드 C: chance node는 왜 못 자르나
  const t = prep(T("max", "루트", T("chance", "왼쪽", 3, 12, 9), T("chance", "오른쪽", 2, 0, 0)));
  t.kids.forEach(k => { k.p = [1 / 3, 1 / 3, 1 / 3]; k.pl = ["1/3", "1/3", "1/3"]; });
  const hid = t.kids[1].kids.slice(1);
  const v3 = newView();
  hid.forEach(l => { v3.leaf[l.id] = "?"; v3.cls[l.id] = "hid"; });
  v3.val[t.kids[0].id] = "8";
  draw(treeBox(t, v3));
  stageSay("<b>사부</b> alpha-beta를 chance node에도 써 보자. 왼쪽 chance node의 값은 8이다. 오른쪽 chance node는 첫 잎이 2다. MIN이었다면 많아야 2라서 바로 prune했을 것이다. 남은 가지를 prune할 수 있을까.");
  ctl(acts(btn("cut", "남은 가지를 prune한다", "btn"), btn("see", "다음 잎을 연다")));
  await choose();
  hid.forEach(l => { v3.leaf[l.id] = "1000"; v3.cls[l.id] = "hypo"; });
  v3.val[t.kids[1].id] = "약 667";
  draw(treeBox(t, v3));
  stageSay("<b>사부</b> prune할 수 없다. 평균은 값이 내려가기만 하는 노드가 아니다. 남은 두 잎이 만약 1000이라면 (2 + 1000 + 1000) / 3 = 약 667로 8을 훨씬 넘는다. 첫 잎 2를 봤어도 평균이 낮다는 보장은 없다.");
  ctl(acts(btn("go", "값의 범위를 알고 있다면?", "btn")));
  await choose();
  hid.forEach(l => { v3.leaf[l.id] = "≤10"; v3.cls[l.id] = "hypo"; });
  v3.val[t.kids[1].id] = "≤7.33";
  draw(treeBox(t, v3));
  stageSay("<b>사부</b> 모든 값이 0에서 10 사이라고 알면 남은 두 잎이 아무리 커도 10이다. (2 + 10 + 10) / 3 = 약 7.33으로 8보다 작다. 이제 prune할 수 있다.");
  ctl(acts(btn("cut", "남은 가지를 prune한다", "btn")));
  await choose();
  hid.forEach(l => { v3.edge[l.id] = "cut"; v3.cls[l.id] = "dim hid"; v3.leaf[l.id] = "?"; });
  draw(treeBox(t, v3));
  stageSay("<b>사부</b> 값의 범위를 알거나 남은 확률이 아주 작을 때만 chance node도 prune할 수 있다.");
  ctl(acts(btn("go", "정리 보기", "btn")));
  await choose();
  return diceData(false);
}

/* ================= 마당 5. 효용 저울 = utilities, rationality ================= */
// money pump: 정령의 선호 B > C, A > B, C > A (슬라이드 8쪽 설명), 처음에 C를 쥐고 있어요
const PUMP_PREFS = [["B", "C"], ["A", "B"], ["C", "A"]];   // [좋아하는 것, 덜 좋아하는 것]
const likes = (x, y) => PUMP_PREFS.some(([a, b]) => a === x && b === y);
function pumpView(hold, cents, log) {
  return `<div class="pump"><div class="pump-hold">정령이 쥔 것 <span class="chip">${hold}</span></div>
    <p class="pump-pref">정령의 preference<br>B ≻ C, A ≻ B, C ≻ A</p>
    <p class="pump-coin">정령이 낸 돈 ${cents}센트</p>
    <ol class="pump-log">${log.map(l => `<li>${l}</li>`).join("")}</ol></div>`;
}
// 확실성 등가: 조심스러운 손님이 확실한 돈과 lottery 중 무엇을 고르는지
const emv = () => CE_LOTTERY.p * CE_LOTTERY.win + (1 - CE_LOTTERY.p) * CE_LOTTERY.lose;
const guestPrefers = s => s > CE_GUEST ? "sure" : s < CE_GUEST ? "lottery" : "same";
function ceView(s, found) {
  const pct = x => (x / CE_LOTTERY.win * 100).toFixed(1);
  const rep = { sure: `손님은 확실한 $${s} 쪽을 고른다`, lottery: "손님은 lottery 쪽을 고른다", same: "손님은 어느 쪽이든 똑같다고 한다" }[guestPrefers(s)];
  return `<div class="ce"><p class="ce-l">lottery [${CE_LOTTERY.p}, $${CE_LOTTERY.win}; ${1 - CE_LOTTERY.p}, $${CE_LOTTERY.lose}]<br>또는 확실한 돈</p>
    <div class="ce-s">$${s}</div>
    <div class="ce-bar"><em style="left:${pct(emv())}%"></em><b style="left:${pct(emv())}%">EMV $${emv()}</b><i style="left:${pct(s)}%"></i>${found ? `<span style="left:${pct(CE_GUEST)}%">CE $${CE_GUEST}</span>` : ""}</div>
    <div class="ce-axis"><span>$0</span><span>$${CE_LOTTERY.win}</span></div>
    <p class="ce-reply${guestPrefers(s) === "same" ? " same" : ""}">${rep}</p></div>`;
}
function utilityData(skipped) {
  return {
    scene: pumpView("C", 3, ["C를 B로", "B를 A로", "A를 C로"]) + ceView(CE_GUEST, true),
    line: (skipped ? SKIPPED : "") + `선호에 고리가 있으면 C를 쥔 채 한 바퀴에 3센트를 잃고 제자리예요. ${PUMP_LAPS}바퀴면 3달러예요. lottery의 EMV는 $${emv()}, 조심스러운 손님의 certainty equivalent는 $${CE_GUEST}예요. 둘의 차이 $${emv() - CE_GUEST}, 이 차이가 insurance premium이에요.`
  };
}
async function utilityPlay() {
  await arrive(SPOT.utility, "효용 저울까지 걸어가요");
  goal("효용 저울");
  openStage(station("utility"), STAGE_BODY);

  // 라운드 A: money pump
  let hold = "C", cents = 0; const log = [];
  draw(pumpView(hold, cents, log));
  stageSay("<b>사부</b> 이 정령은 B를 C보다, A를 B보다, C를 A보다 좋아한다. 지금 C를 쥐고 있다. 너는 장사꾼이다. 정령이 지금 것보다 좋아하는 물건을 내밀면 정령은 1센트를 내고 바꾼다. 내밀 물건을 골라라.");
  const offer = async () => {
    ctl(`<p class="sctl-now">내밀 물건</p>` + acts(...["A", "B", "C"].filter(x => x !== hold).map(x => btn(x, x + " 내밀기"))));
    for (;;) {
      const x = await choose();
      if (likes(x, hold)) return x;
      stageSay(`<b>사부</b> 정령은 ${hold}보다 ${x}를 좋아하지 않는다. 정령이 지금 것보다 좋아하는 물건을 내밀어야 바꾼다.`);
    }
  };
  for (let k = 0; k < 3; k++) {
    const x = await offer();
    log.push(`${hold}를 ${x}로 바꾸고 1센트`); hold = x; cents++;
    draw(pumpView(hold, cents, log));
    stageSay(k < 2 ? `<b>사부</b> 정령이 ${x}로 바꾸고 1센트를 냈다. 지금 것보다 좋아하는 물건을 또 내밀어 보아라.`
      : "<b>사부</b> 정령이 처음과 같은 C를 쥐고 3센트를 잃었다. 장사꾼은 이 바퀴를 얼마든지 되풀이할 수 있다. preference가 A ≻ B ≻ C인데 C ≻ A로 고리를 이뤘기 때문이다. transitivity가 깨진 것이다.");
  }
  ctl(acts(btn("laps", `${PUMP_LAPS}바퀴 돌리기`)));
  await choose();
  draw(pumpView("C", PUMP_LAPS * 3, [`${PUMP_LAPS}바퀴를 돌아 ${PUMP_LAPS * 3}센트(3달러)를 잃고 손에는 처음과 같은 C뿐`]));
  stageSay("<b>사부</b> rationality는 취향이 좋으냐를 묻지 않는다. preference에 고리가 없으면 된다. 고리가 있으면 돈이 계속 빠져나간다.");
  ctl(acts(btn("go", "다음 손님", "btn")));
  await choose();

  // 라운드 B: certainty equivalent
  let s = emv(), found = false;
  const guestRound = async () => {
    for (;;) {
      draw(ceView(s, found));
      if (guestPrefers(s) === "same") return;
      ctl(acts(...CE_STEP.map(d => btn(d, (d > 0 ? "+" : "−") + Math.abs(d)))));
      const d = +await choose();
      s = Math.max(0, Math.min(CE_LOTTERY.win, s + d));
    }
  };
  stageSay(`<b>사부</b> 조심스러운 손님이 왔다. lottery [0.5, $1000; 0.5, $0]의 EMV는 $${emv()}. 확실한 돈을 얼마까지 낮추면 손님이 lottery와 똑같다고 할까. 단추로 확실한 돈을 바꿔 가며 찾아보아라.`);
  await guestRound();
  found = true; draw(ceView(s, true));
  stageSay(`<b>사부</b> 손님은 lottery 하나와 확실한 돈 $${CE_GUEST} 중 어느 쪽이든 똑같이 여긴다. 이것이 certainty equivalent(CE)다. EMV $${emv()}보다 낮다. 그 차이 $${emv() - CE_GUEST}, 이것이 insurance premium이다. 손님은 $${CE_GUEST}만 받아도 만족한다. 수천 장을 모으는 보험사는 평균이 $${emv()}에 가까워져서 이득이다. 둘 다 만족하는 거래다.`);
  ctl(acts(btn("neutral", "risk-neutral 손님이라면?"), btn("go", "정리 보기", "btn")));
  if (await choose() === "neutral") {
    stageSay(`<b>사부</b> risk-neutral은 utility가 금액에 비례해서 CE가 EMV와 같다. premium을 낼 이유가 없어서 보험을 들지 않는다. 보통 U(L) < U(EMV(L))이라 사람은 risk-averse다.`);
    ctl(acts(btn("go", "정리 보기", "btn")));
    await choose();
  }
  return utilityData(false);
}

/* ================= 장 손잡이 ================= */
CHAPTER.reset = () => {};
CHAPTER.outro = async () => {
  await arrive(SPOT.exit, "고개 너머 7장 쪽으로 걸어가요");
  say("대국정을 지났다.");
};

// 길가 표지판 (마당 이름)
function drawSigns() {
  const sign = (x, text) => { const m = document.createElement("div"); m.className = "mark sign"; m.style.left = x + "px"; m.style.top = groundY(x) + "px"; m.innerHTML = `<span>${text}</span>`; $("#signs").appendChild(m); };
  sign(SPOT.duel + 60, "6-1 맞수 정령");
  sign(SPOT.prune + 60, "6-2 가지치기 가위");
  sign(SPOT.horizon + 60, "6-2 지평선 감정사");
  sign(SPOT.dice + 60, "6-3 주사위 정령");
  sign(SPOT.utility + 60, "6-4 효용 저울");
  sign(SPOT.exit + 160, "7장 쪽 고개");
}

drawSigns();
runChapter(STATIONS, {
  duel: { play: duelPlay, stand: () => duelData(true) },
  prune: { play: prunePlay, stand: () => pruneData(true) },
  horizon: { play: horizonPlay, stand: () => horizonData(EVAL_TRUE_W, true) },
  dice: { play: dicePlay, stand: () => diceData(true) },
  utility: { play: utilityPlay, stand: () => utilityData(true) }
});
