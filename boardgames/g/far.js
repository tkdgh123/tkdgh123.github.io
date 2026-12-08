// 돌아오는 길: 카드 일곱 장을 한 장씩 놓고, 점수는 마지막 카드부터 거꾸로 되짚으며 세는 카드 놀이 (2~6명)
// 카드 60장(번호 1~60). 땅 하나, 짐 0~3개, 점수 규칙 하나와 조건이 있어요. 먼저 놓은 카드가 나중 카드의 짐과 땅을 세어요.
import { esc, shuffle, SEAT, logPush, nameB, rim, fan, jo } from "../lib.js";

export const LAND = ["숲", "들", "바위", "갯벌"];
export const LOAD = ["물", "열매", "조개"];
export const LOAD_CH = ["물", "열", "조"];
const F = 0, G = 1, R = 2, T = 3;      // 땅
const W = 0, B = 1, S = 2;             // 짐: 물, 열매, 조개
const PLAYS = 7;                       // 한 판에 놓는 카드 수
const FIRST_FLIP_MS = 1800, FLIP_MS = 1100, BONUS_MS = 1500, END_MS = 1500;

// 손으로 쓴 카드표: [번호, 땅, 짐들, 점수 규칙, 조건]
// 규칙: ["load", 짐, 점수] 짐 하나마다, ["land", 땅, 점수] 그 땅 카드 한 장마다, ["set", 점수] 네 땅 한 벌마다,
//       ["foot", 점수] 발자국 하나마다, ["flat", 점수] 그냥. 조건: [짐, 개수] 되짚은 짐이 그만큼 있어야 점수
const TABLE = [
  // 1~15: 큰 점수와 조건, 짐 없음
  [1, F, [], ["load", S, 5], [W, 2]],
  [2, R, [], ["set", 11], [B, 1]],
  [3, G, [], ["land", F, 5], [S, 2]],
  [4, T, [], ["flat", 11], [W, 2]],
  [5, T, [], ["foot", 4], [B, 2]],
  [6, G, [], ["load", B, 5], [S, 1]],
  [7, F, [], ["land", T, 5], [W, 2]],
  [8, R, [], ["load", W, 5], [B, 2]],
  [9, R, [], ["set", 10], [S, 1]],
  [10, F, [], ["flat", 9], [B, 1]],
  [11, T, [], ["land", G, 5], [W, 1]],
  [12, G, [], ["load", S, 4], null],
  [13, G, [], ["land", R, 4], null],
  [14, T, [], ["foot", 3], null],
  [15, R, [], ["flat", 7], null],
  // 16~30: 중간 규칙, 짐 0~1개
  [16, F, [W], ["load", B, 4], null],
  [17, F, [], ["load", S, 4], null],
  [18, T, [S], ["set", 7], null],
  [19, G, [], ["foot", 3], null],
  [20, R, [B], ["land", F, 4], null],
  [21, T, [W], ["flat", 6], null],
  [22, R, [], ["load", W, 4], null],
  [23, F, [B], ["land", G, 4], null],
  [24, G, [S], ["land", R, 3], null],
  [25, G, [], ["set", 6], null],
  [26, F, [W], ["foot", 3], null],
  [27, R, [S], ["load", B, 3], null],
  [28, T, [], ["flat", 5], null],
  [29, R, [B], ["land", T, 3], null],
  [30, G, [W], ["load", S, 3], null],
  // 31~45: 작은 점수, 짐 1~2개
  [31, T, [S, W], ["flat", 2], null],
  [32, F, [B], ["load", W, 1], null],
  [33, F, [W, B], ["land", F, 1], null],
  [34, G, [S, S], ["flat", 2], null],
  [35, T, [W], ["foot", 1], null],
  [36, R, [B, W], ["land", R, 1], null],
  [37, T, [S, B], ["load", S, 1], null],
  [38, F, [W, W], ["flat", 1], null],
  [39, R, [B], ["set", 3], null],
  [40, G, [S, W], ["land", G, 1], null],
  [41, G, [B, S], ["load", B, 1], null],
  [42, R, [W, B], ["flat", 2], null],
  [43, F, [S], ["foot", 1], null],
  [44, T, [W, S], ["load", W, 1], null],
  [45, R, [B, B], ["land", T, 1], null],
  // 46~60: 짐 2~3개, 점수 거의 없음
  [46, T, [W, S, B], null, null],
  [47, G, [B, B, W], ["flat", 1], null],
  [48, F, [S, W, S], null, null],
  [49, F, [W, B], ["flat", 1], null],
  [50, R, [S, S, B], null, null],
  [51, T, [W, W, S], null, null],
  [52, G, [B, S, W], ["flat", 1], null],
  [53, T, [S, B, W], null, null],
  [54, G, [W, W, B], null, null],
  [55, R, [B, S, S], ["flat", 1], null],
  [56, F, [W, S], ["foot", 1], null],
  [57, G, [S, B, B], null, null],
  [58, F, [W, S, W], null, null],
  [59, T, [B, W, S], ["flat", 1], null],
  [60, R, [S, S, W], null, null]
];
export const CARD = [null, ...TABLE.map(([n, land, loads, r, cond]) => ({
  n, land, loads,
  kind: r ? r[0] : null,
  what: r && (r[0] === "load" || r[0] === "land") ? r[1] : null,
  p: r ? r[r.length - 1] : 0,
  need: cond ? { w: cond[0], n: cond[1] } : null
}))];

// 규칙 글(짧게, 긴 글)
export const ruleLabel = d => !d.kind ? "" : d.kind === "load" ? LOAD[d.what] : d.kind === "land" ? LAND[d.what] : d.kind === "set" ? "한 벌" : d.kind === "foot" ? "발자국" : "";
export const ruleValue = d => !d.kind ? "" : d.kind === "flat" ? `${d.p}점` : `×${d.p}`;
export const ruleLong = d => {
  const base = !d.kind ? "점수 규칙이 없어요" : d.kind === "load" ? `${LOAD[d.what]} 하나마다 ${d.p}점` : d.kind === "land" ? `${LAND[d.what]} 카드 한 장마다 ${d.p}점`
    : d.kind === "set" ? `네 땅 한 벌마다 ${d.p}점` : d.kind === "foot" ? `발자국 하나마다 ${d.p}점` : `${d.p}점`;
  return base + (d.need ? `, ${LOAD[d.need.w]} ${d.need.n}개 이상 되짚여 있어야 해요` : "");
};

// seen = 지금까지 뒤집힌 카드 번호들(자기 포함). 돌려주는 값: [점수, 센 개수, 조건 통과 1|0]
export function score(d, seen, foot) {
  if (!d.kind) return [0, 0, 1];
  const loads = [0, 0, 0], lands = [0, 0, 0, 0];
  for (const c of seen) { CARD[c].loads.forEach(x => loads[x]++); lands[CARD[c].land]++; }
  if (d.need && loads[d.need.w] < d.need.n) return [0, 0, 0];
  const q = d.kind === "load" ? loads[d.what] : d.kind === "land" ? lands[d.what] : d.kind === "set" ? Math.min(...lands) : d.kind === "foot" ? foot : 1;
  return [q * d.p, q, 1];
}

function refill(s, rng) {
  const need = s.n + 1;
  while (s.market.length < need) {
    if (!s.deck.length) { s.deck = shuffle(s.disc, rng); s.disc = []; }
    if (!s.deck.length) break;
    s.market.push(s.deck.pop());
  }
  s.market.sort((a, b) => a - b);
}
function drawInto(s, list, rng) {
  if (!s.deck.length) { s.deck = shuffle(s.disc, rng); s.disc = []; }
  if (s.deck.length) list.push(s.deck.pop());
}
const sortNum = a => a.sort((x, y) => x - y);

// 모두 낸 뒤: 길에 놓고 발자국을 받는다
function reveal(s, now) {
  const placed = [];
  for (let p = 0; p < s.n; p++) {
    const c = s.sel[p];
    s.hands[p].splice(s.hands[p].indexOf(c), 1);
    const prev = s.path[p].at(-1);
    if (prev != null && c > prev) { s.foot[p]++; logPush(s, { k: "foot", s: p }); }
    s.path[p].push(c); placed.push([p, c]);
  }
  s.sel = Array(s.n).fill(null);
  if (s.path[0].length === PLAYS) {
    s.hands.forEach(h => s.disc.push(...h.splice(0)));
    s.phase = "score"; s.flip = 0; s.next = now + FIRST_FLIP_MS;
    s.cardPts = Array.from({ length: s.n }, () => Array(PLAYS).fill(null)); s.bonus = null; s.total = Array(s.n).fill(0);
    return;
  }
  s.order = placed.sort((a, b) => a[1] - b[1]).map(x => x[0]); s.mi = 0; s.phase = "market";
}
// 되짚기 한 장: 모두 같은 자리의 카드를 뒤집고 그 카드의 점수를 센다
function flipOne(s) {
  s.flip++;
  const pos = PLAYS - s.flip;
  for (let p = 0; p < s.n; p++) {
    const seen = s.path[p].slice(pos);
    const r = score(CARD[s.path[p][pos]], seen, s.foot[p]);
    s.cardPts[p][pos] = r; s.total[p] += r[0];
  }
}

export default {
  id: "far", name: "돌아오는 길", min: 2, max: 6, time: "15분", solo: 4,
  sub: "카드 일곱 장을 차례로 놓고, 점수는 마지막 카드부터 거꾸로 되짚으며 세요",
  rules: [
    "카드는 60장이에요. 카드마다 땅(숲, 들, 바위, 갯벌) 하나, 짐(물, 열매, 조개) 0~3개, 점수 규칙이 있어요. 번호가 낮을수록 규칙이 크고 조건이 붙으며 짐이 없어요. 번호가 높을수록 짐이 많고 점수가 작아요.",
    "각자 3장을 받고 장터에 사람 수보다 한 장 많게 펼쳐요. 모두 동시에 손에서 한 장을 엎어 내고, 다 내면 뒤집어 내 길의 오른쪽 끝에 놓아요. 앞 카드보다 번호가 크면 발자국을 하나 받아요.",
    "낸 번호가 작은 사람부터 장터에서 한 장을 골라 손에 넣어요. 남은 한 장은 버리고 장터를 새로 채워요. 이렇게 일곱 번 하면 길에 카드 일곱 장이 놓여요.",
    "점수는 일곱 번째 카드부터 첫 카드 쪽으로 거꾸로 한 장씩 뒤집으며 세요. 뒤집힌 카드의 규칙은 그때까지 뒤집힌 카드(자기 포함)의 짐과 땅만 세요. 그래서 먼저 놓은 카드가 나중 카드의 도움을 받아요.",
    "조건이 있는 카드는 되짚은 짐이 모자라면 0점이에요. 발자국은 조건과 발자국 규칙에 늘 세고, 끝에 하나마다 1점을 더해요.",
    "점수가 가장 높은 사람이 이겨요. 같으면 발자국이 많은 사람, 그다음 일곱 번째 카드 번호가 작은 사람이에요."
  ],
  css: true,
  setup(n, rng, { now = 0 } = {}) {
    const deck = shuffle(Array.from({ length: 60 }, (_, i) => i + 1), rng);
    const hands = Array.from({ length: n }, () => sortNum(deck.splice(0, 3)));
    const s = {
      n, deck, disc: [], market: [], hands, path: Array.from({ length: n }, () => []), foot: Array(n).fill(0),
      sel: Array(n).fill(null), round: 1, phase: "pick", order: [], mi: 0, flip: 0, next: 0,
      cardPts: null, bonus: null, total: Array(n).fill(0), log: []
    };
    refill(s, rng);
    return s;
  },
  view(s, seat) {
    return {
      n: s.n, phase: s.phase, round: s.round, path: s.path, foot: s.foot, market: s.market, order: s.order, mi: s.mi,
      flip: s.flip, cardPts: s.cardPts, bonus: s.bonus, total: s.total, log: s.log, turn: this.turn(s),
      picked: s.sel.map(x => x != null), hand: seat >= 0 ? s.hands[seat] : null, mine: seat >= 0 ? s.sel[seat] : null
    };
  },
  turn(s) {
    return s.phase === "pick" ? [...Array(s.n).keys()].filter(p => s.sel[p] == null) : s.phase === "market" ? [s.order[s.mi]] : [];
  },
  apply(s, seat, a, { now = 0, rng = Math.random } = {}) {
    if (s.phase === "pick" && a.t === "play") {
      if (s.sel[seat] != null) throw new Error("이미 냈어요");
      if (!s.hands[seat].includes(a.c)) throw new Error("그 카드가 손에 없어요");
      s.sel[seat] = a.c;
      if (s.sel.every(x => x != null)) reveal(s, now);
      return;
    }
    if (s.phase === "market" && a.t === "take") {
      if (seat !== s.order[s.mi]) throw new Error("가져올 차례가 아니에요");
      const i = s.market.indexOf(a.c);
      if (i < 0) throw new Error("장터에 없는 카드예요");
      s.market.splice(i, 1); s.hands[seat].push(a.c); sortNum(s.hands[seat]);
      logPush(s, { k: "take", s: seat, c: a.c });
      s.mi++;
      if (s.mi >= s.n) { s.disc.push(...s.market.splice(0)); s.round++; if (s.round < PLAYS) refill(s, rng); s.phase = "pick"; s.order = []; s.mi = 0; }
      return;
    }
    throw new Error("지금은 할 수 없어요");
  },
  nextTick(s, now) { return s.phase === "score" ? Math.max(0, s.next - now) : null; },
  tick(s, { now = 0 } = {}) {
    if (s.phase !== "score" || now < s.next - 30) return false;
    if (s.flip < PLAYS) { flipOne(s); s.next = now + (s.flip === PLAYS ? BONUS_MS : FLIP_MS); }
    else if (!s.bonus) { s.bonus = s.foot.slice(); s.total = s.total.map((x, p) => x + s.foot[p]); s.next = now + END_MS; }
    else s.phase = "end";
    return true;
  },
  over(s) {
    if (s.phase !== "end") return null;
    const o = [...Array(s.n).keys()].sort((a, b) => s.total[b] - s.total[a] || s.foot[b] - s.foot[a] || s.path[a][PLAYS - 1] - s.path[b][PLAYS - 1]);
    return { text: "점수가 가장 높은 사람", rank: o.map((p, i) => [p, `${i + 1}등, ${s.total[p]}점, 발자국 ${s.foot[p]}`]) };
  },
  bot(s, seat, rng) {
    const d = { delay: 700 + rng() * 900 };
    return { ...d, a: s.phase === "market" ? { t: "take", c: botTake(s, seat, rng) } : { t: "play", c: botPlay(s, seat, rng) } };
  },
  badge(v, i) { return v.phase === "score" || v.phase === "end" ? `${v.total[i]}점` : `발 ${v.foot[i]}`; },

  render(el, v, me, send, ui) {
    if (UI.key !== `${v.round}-${v.phase}`) UI = { key: `${v.round}-${v.phase}`, sel: null, focus: null, view: UI.view };
    const redo = () => this.render(el, v, me, send, ui);
    const names = ui.names, scoring = v.phase === "score" || v.phase === "end";
    const myPick = me >= 0 && v.phase === "pick" && v.mine == null;
    const myTake = me >= 0 && v.phase === "market" && v.turn[0] === me;
    const mid = scoring ? scoreTable(v, me, names) : fieldRows(v, me, myTake);
    const focus = UI.focus ?? UI.sel;
    const say = v.phase === "end" ? "판이 끝났어요"
      : v.phase === "score" ? (v.flip === 0 ? "길을 모두 엎었어요. 일곱 번째 카드부터 되짚어요" : v.bonus ? "발자국 하나마다 1점을 더해요" : v.flip < PLAYS ? `${PLAYS + 1 - v.flip}번째 카드를 뒤집었어요` : "첫 번째 카드까지 되짚었어요")
      : v.phase === "market" ? (myTake ? "장터에서 한 장을 골라요" : `${esc(names[v.turn[0]])}${jo(esc(names[v.turn[0]]), "이/가")} 장터에서 고르는 중`)
      : me < 0 ? "모두 한 장씩 골라 엎어 내는 중" : v.mine != null ? "냈어요. 다른 사람을 기다려요" : "손에서 낼 카드를 눌러요";
    const small = scoring ? "" : `${v.round}번째 카드${v.phase === "market" ? ", 낸 번호가 작은 사람부터 가져가요" : ""}`;

    const legend = `<span class="fleg"><u class="ld l0">물</u>물 <u class="ld l1">열</u>열매 <u class="ld l2">조</u>조개</span>`;
    const fc = focus != null ? CARD[focus] : null;
    const desc = fc ? `<b>${focus}번 ${LAND[fc.land]}</b> ${ruleLong(fc)}` : legend;
    const act = myPick && UI.sel != null ? `<button class="fgo" data-a="play">이 카드 내기</button>`
      : myTake && UI.sel != null ? `<button class="fgo" data-a="take">이 카드 가져오기</button>` : "";

    const hand = v.hand && !scoring ? fan(v.hand.map(c => cardHTML(c, {
      tag: "button", cls: `${c === (v.mine ?? UI.sel) ? " sel" : ""}${v.mine != null && c !== v.mine ? " dim" : ""}`
    }))) : "";

    const logText = x => x.k === "foot" ? `${nameB(names, x.s)}${jo(nameB(names, x.s), "이/가")} 발자국을 받았어요` : `${nameB(names, x.s)}${jo(nameB(names, x.s), "이/가")} ${x.c}번을 가져갔어요`;
    el.innerHTML = `<div class="fart">
      <p class="say">${say}${small ? `<small>${small}</small>` : ""}</p>
      ${scoring ? "" : rim(v, me, ui, p => `<span class="fstrip">${Array.from({ length: PLAYS }, (_, i) => v.path[p][i] != null ? `<i class="L${CARD[v.path[p][i]].land}"></i>` : "<i></i>").join("")}</span><small>발자국 ${v.foot[p]}</small>`)}
      ${mid}
      ${scoring ? nowPanel(v, me, names) : `<div class="fbar"><span class="fdesc">${desc}</span>${act}</div>`}
      ${hand}
      <ol class="log">${v.log.map(x => `<li>${logText(x)}</li>`).join("")}</ol>
      ${UI.view != null ? viewer(v, UI.view, names, UI.focus) : ""}
    </div>`;

    // 누르기: 손패와 장터는 고르고, 길과 남의 자리는 크게 보기
    el.querySelectorAll(".fmk .fc, .fart > .fan .fc").forEach(b => b.onclick = () => {
      const c = +b.dataset.pick;
      if ((myPick && b.closest(".fan")) || (myTake && b.closest(".fmk"))) { UI.sel = UI.sel === c ? null : c; UI.focus = null; }
      else UI.focus = UI.focus === c ? null : c;
      redo();
    });
    el.querySelectorAll(".fpath .fc, .fpath h4").forEach(b => b.onclick = () => { UI.view = me >= 0 ? me : 0; redo(); });
    el.querySelectorAll(".tseat").forEach(b => b.onclick = () => { UI.view = +b.dataset.p; redo(); });
    el.querySelectorAll(".fview .fc").forEach(b => b.onclick = e => { e.stopPropagation(); UI.focus = UI.focus === +b.dataset.pick ? null : +b.dataset.pick; redo(); });
    el.querySelector(".fview")?.addEventListener("click", () => { UI.view = null; UI.focus = null; redo(); });
    el.querySelector(".fgo")?.addEventListener("click", () => send({ t: el.querySelector(".fgo").dataset.a, c: UI.sel }));
  }
};

let UI = { key: "", sel: null, focus: null, view: null };

// ───────── 그리기 ─────────
// 카드 한 장. 크기는 --cw(카드 폭)로 정해지고 안의 글자는 카드 폭에 맞춰 줄어들어요
function cardHTML(n, o = {}) {
  const d = CARD[n], tag = o.tag || "span";
  const label = ruleLabel(d), val = ruleValue(d);
  const rule = d.kind ? `<span class="fr"><i>${label}</i><strong>${val}</strong></span>` : `<span class="fr none"></span>`;
  const need = d.need ? `<span class="fq">필요 <u class="ld l${d.need.w}">${LOAD_CH[d.need.w]}</u>${d.need.n}</span>` : "";
  const loads = `<span class="fld">${d.loads.map(l => `<u class="ld l${l}">${LOAD_CH[l]}</u>`).join("")}</span>`;
  const attrs = `data-pick="${n}"${o.key === false ? "" : ` data-k="c${n}"`}`;
  return `<${tag} class="fc L${d.land}${o.big ? " big" : ""}${o.cls || ""}" ${attrs}><b class="fn">${n}</b><em class="fl">${LAND[d.land]}</em>${loads}${rule}${need}</${tag}>`;
}
function fieldRows(v, me, myTake) {
  const mkt = v.market.map(c => cardHTML(c, { tag: "button", cls: UI.sel === c ? " sel" : "" })).join("");
  const mine = me >= 0 ? v.path[me] : v.path[0];
  const slots = Array.from({ length: PLAYS }, (_, i) => mine[i] != null ? cardHTML(mine[i], { tag: "span" }) : `<span class="fslot">${i + 1}</span>`).join("");
  return `<div class="fmid mid">
    ${v.market.length ? `<div class="frow fmk" style="--k:${v.market.length}"><h4>장터</h4><div class="fcards">${mkt}</div></div>` : ""}
    <div class="frow fpath"><h4>${me >= 0 ? "내 길" : "첫 자리 길"}<span>발자국 ${v.foot[me >= 0 ? me : 0]}</span></h4><div class="fcards slots">${slots}</div></div>
  </div>`;
}
// 되짚기 표: 사람마다 한 줄, 카드 일곱 칸, 합계
function scoreTable(v, me, names) {
  const hot = PLAYS - v.flip;       // 방금 뒤집힌 자리(0부터)
  const head = `<div class="fhead"><span></span>${Array.from({ length: PLAYS }, (_, i) => `<i class="${i === hot ? "hot" : ""}">${i + 1}</i>`).join("")}<span></span></div>`;
  const rows = names.map((nm, p) => {
    const cells = Array.from({ length: PLAYS }, (_, i) => {
      const c = v.path[p][i];
      if (i < PLAYS - v.flip) return `<span class="fsc back" data-k="sb${p}-${i}"></span>`;
      const pts = v.cardPts[p][i][0];
      return `<span class="fsc L${CARD[c].land}${i === hot ? " hot" : ""}" data-k="sf${p}-${i}" data-anim="flip"><b>${c}</b><strong>${pts}</strong></span>`;
    }).join("");
    return `<div class="fsr${p === me ? " me" : ""}" style="--s:${SEAT[p]}"><b class="fname">${esc(nm)}</b>${cells}<span class="ftot${v.bonus ? " bonus" : ""}"><strong>${v.total[p]}</strong><small>발 ${v.foot[p]}</small></span></div>`;
  }).join("");
  return `<div class="fscore mid" style="--n:${names.length}">${head}${rows}</div>`;
}
// 내가 방금 뒤집은 카드가 어떻게 점수가 됐는지
function nowPanel(v, me, names) {
  const p = me >= 0 ? me : 0;
  if (v.flip === 0) return `<div class="fnow"><span class="fnt">7번째 카드부터 한 장씩 뒤집어요. 카드의 규칙은 그때까지 뒤집힌 카드의 짐과 땅만 세요</span></div>`;
  if (v.bonus) return `<div class="fnow"><span class="fnt">발자국 ${v.foot[p]}개 = ${v.foot[p]}점을 더했어요</span></div>`;
  const pos = PLAYS - v.flip, c = v.path[p][pos], d = CARD[c], r = v.cardPts[p][pos];
  const seen = v.path[p].slice(pos), loads = [0, 0, 0];
  seen.forEach(x => CARD[x].loads.forEach(l => loads[l]++));
  const how = !d.kind ? "점수 규칙이 없어요" : !r[2] ? `${LOAD[d.need.w]}가 ${d.need.n}개 모자라 0점` : d.kind === "flat" ? `${d.p}점` : `${ruleLabel(d)} ${r[1]} x ${d.p} = ${r[0]}점`;
  return `<div class="fnow">${cardHTML(c, { key: false })}<span class="fnt"><b>${pos + 1}번째 카드, ${how}</b>${ruleLong(d)}<span class="ftally">되짚은 짐 ${LOAD.map((n, i) => `<u class="ld l${i}">${LOAD_CH[i]}</u>${loads[i]}`).join(" ")}</span></span></div>`;
}
function viewer(v, p, names, focus) {
  const cards = Array.from({ length: PLAYS }, (_, i) => v.path[p][i] != null ? cardHTML(v.path[p][i], { key: false, big: true, cls: focus === v.path[p][i] ? " sel" : "" }) : `<span class="fslot">${i + 1}</span>`).join("");
  const fc = focus != null ? CARD[focus] : null;
  return `<div class="fview sheet"><div class="fvbox" style="--s:${SEAT[p]}"><h4>${esc(names[p])}의 길<span>발자국 ${v.foot[p]}</span></h4><div class="fcards">${cards}</div>
    <p class="fdesc">${fc ? `<b>${focus}번 ${LAND[fc.land]}</b> ${ruleLong(fc)}` : "카드를 누르면 규칙이 보여요"}</p><button class="fclose">닫기</button></div></div>`;
}

// ───────── 봇 ─────────
const LOAD_AVG = 1.15 / 3, LAND_AVG = .25;
const SET_PROB = [0, 0, 0, 0, .09, .32, .5, .65];
const clamp01 = x => Math.max(0, Math.min(1, x));
// 이 카드를 놓을 때 앞으로 놓일 카드가 later장이면 이 카드의 규칙이 줄 점수 어림값
function ownValue(c, later, footHave) {
  const d = CARD[c];
  if (!d.kind) return 0;
  const has = w => d.loads.filter(x => x === w).length;
  let q;
  if (d.kind === "load") q = has(d.what) + later * LOAD_AVG;
  else if (d.kind === "land") q = (d.land === d.what ? 1 : 0) + later * LAND_AVG;
  else if (d.kind === "set") q = SET_PROB[Math.min(PLAYS, 1 + later)];
  else if (d.kind === "foot") q = footHave + later * .4;
  else q = 1;
  let ok = 1;
  if (d.need) ok = clamp01((has(d.need.w) + later * LOAD_AVG - d.need.n + 1) / 1.4);
  return q * d.p * ok;
}
// c가 먼저 놓인 카드들의 점수에 보태 주는 어림값
function supply(c, before) {
  const x = CARD[c];
  let v = 0;
  before.forEach((e, q) => {
    const d = CARD[e];
    if (!d.kind) return;
    const scope = before.slice(q);
    const loads = [0, 0, 0], lands = [0, 0, 0, 0];
    scope.forEach(k => { CARD[k].loads.forEach(l => loads[l]++); lands[CARD[k].land]++; });
    if (d.kind === "load") v += d.p * x.loads.filter(l => l === d.what).length;
    else if (d.kind === "land" && x.land === d.what) v += d.p;
    else if (d.kind === "set" && lands[x.land] === 0) v += d.p * .3;
    if (d.need && x.loads.includes(d.need.w) && loads[d.need.w] < d.need.n) v += (d.p || 1) * 1.2;
  });
  return v;
}
function botPlay(s, seat, rng) {
  const path = s.path[seat], last = path.at(-1) ?? 0, later = PLAYS - 1 - path.length;
  let best = null, bv = -1e9;
  for (const c of s.hands[seat]) {
    const up = c > last && path.length ? 1 : 0;
    const v = ownValue(c, later, s.foot[seat] + up) + supply(c, path) + up * 1.5 + rng() * .8;
    if (v > bv) { bv = v; best = c; }
  }
  return best;
}
function botTake(s, seat, rng) {
  const path = s.path[seat], last = path.at(-1) ?? 0, later = Math.max(0, PLAYS - 1 - path.length - 1);
  let best = null, bv = -1e9;
  for (const c of s.market) {
    const v = supply(c, path) * .9 + ownValue(c, later, s.foot[seat]) * .7 + (c > last ? .5 : 0) + rng() * .6;
    if (v > bv) { bv = v; best = c; }
  }
  return best;
}
export { botPlay, botTake };
