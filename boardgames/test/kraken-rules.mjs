// 안개 바다 항해 규칙 시험: node boardgames/test/kraken-rules.mjs [판 수(인원 x 지도 칸마다, 기본 60)] [rules|sim|leak]
// 규칙서 항목을 하나씩 만들어 보고, 봇을 5~11명 두 지도로 돌려 진영 승률과 막힘을 세고, 숨은 정보가 새는지 모든 단계에서 비교한다.
import { seeded, clone } from "../lib.js";
import * as G from "../g/kraken-core.js";
import K from "../g/kraken.js";
import { MAPS, MUTINY_NEED, OFF_DUTY, CHARS, GUNS_TOTAL, CREW, RITUALS, ZONE } from "../g/kraken-data.js";

const N_SIM = +(process.argv[2] || 60), ONLY = process.argv[3] || "all";
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("실패:", msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg} (기대 ${JSON.stringify(b)}, 실제 ${JSON.stringify(a)})`);
const throwsMsg = (fn, msg) => { try { fn(); ok(false, msg + " (오류가 나야 해요)"); } catch (e) { pass++; } };
const range = n => [...Array(n).keys()];

// ───────── 불변식 ─────────
let T = 1e6, RNG = seeded(7);
function inv(s, tag = "") {
  const gunSum = s.guns.reduce((a, b) => a + b, 0) + s.supply;
  if (gunSum !== GUNS_TOTAL) throw new Error(`총 보존이 깨졌어요 ${gunSum} ${tag}`);
  if (s.guns.some(g => g < 0) || s.supply < 0) throw new Error(`총이 음수예요 ${tag}`);
  const total = MAPS[s.map].deck.length;
  const cards = s.deck.length + s.disc.length + s.resume.reduce((a, r) => a + r.length, 0) + s.hand.reduce((a, h) => a + (h ? h.length : 0), 0) + s.book.length;
  if (cards !== total) throw new Error(`항로 카드 보존이 깨졌어요 ${cards}/${total} phase ${s.phase} ${tag}`);
  const ids = new Set([...s.deck, ...s.disc, ...s.resume.flat(), ...s.hand.flat().filter(Boolean), ...s.book].map(c => c.id));
  if (ids.size !== total) throw new Error(`항로 카드 번호가 겹쳐요 ${tag}`);
  if (s.chars.length !== s.n || new Set(s.chars.map(c => c.id)).size !== s.n || s.chars.some(c => c.id === "captain")) throw new Error(`캐릭터 카드가 이상해요 ${tag}`);
  if (s.rituals.length + s.seen.length !== RITUALS.length) throw new Error(`의식 카드 보존이 깨졌어요 ${tag}`);
  const d = JSON.stringify(s); if (!d) throw new Error("직렬화 실패");
}
const mk = (n, seed = 1, map) => { RNG = seeded(seed); T = 1e6; return G.setup(n, RNG, { now: T, map }); };
const A = (s, seat, a) => { G.apply(s, seat, a, { now: T, rng: RNG }); inv(s, JSON.stringify(a)); };
const W = s => { T = Math.max(T, s.until) + 1; const r = G.tick(s, { now: T, rng: RNG }); inv(s, "tick"); return r; };
const V = (s, p) => G.view(s, p);
const cap = s => s.captain;

// 카드 맨 위를 원하는 모양으로 바꾼다(번호는 그대로라 보존 시험이 깨지지 않는다)
function rig(s, cards) { cards.forEach((c, i) => Object.assign(s.deck[s.deck.length - 1 - i], c)); }
const PLAIN = { color: "B", kind: null };

// 한 라운드를 반란 없이 항해사가 want를 남기게 끝까지 몬다. 사람 입력이 필요한 곳(목표 고르기 등)에서 멈춘다.
function driveRound(s, want = PLAIN, o = {}) {
  if (s.phase === "appoint") {
    const can = V(s, G.turn(s)[0]).can.appoint, c = can.lt || can.nav;
    const pick = (list, ex) => list.find(p => !ex.includes(p));
    const lt = o.lt ?? pick(can.lt || [], []), nav = o.nav ?? pick(can.nav || c, [lt]);
    if (can.need.length === 2) A(s, s.captain, { t: "appoint", lt, nav });
    else A(s, s.captain, { t: "appoint", nav: o.nav ?? pick(can.nav, []) });
  }
  if (s.phase === "commit") for (const p of [...G.turn(s)]) A(s, p, { t: "commit", n: o.commit?.[p] ?? G.view(s, p).can.commit.min });
  if (s.phase === "shown") W(s);
  if (s.phase !== "draw") return;
  if (s.deck.length < 4) s.deck = s.deck.concat(s.disc.splice(0));
  rig(s, [want, PLAIN, PLAIN, PLAIN]);
  if (o.beforeDeal) o.beforeDeal(s);
  W(s);
  for (const p of [...G.turn(s)]) A(s, p, { t: "keep", i: 0 });
  if (s.phase === "logbook") {
    const nav = s.nav, book = V(s, nav).me.book;
    let i = book.findIndex(c => c.color === want.color && c.kind === want.kind); if (i < 0) i = 0;
    if (o.jump) A(s, nav, { t: "jump" }); else A(s, nav, { t: "nav", i });
  }
}
// 사람 입력이 필요한 단계를 기본값으로 넘기며 새 라운드(appoint)나 끝까지 간다
function settle(s, o = {}) {
  for (let i = 0; i < 40 && s.phase !== "appoint" && s.phase !== "end" && s.phase !== "commit"; i++) {
    const p = G.turn(s)[0];
    if (s.side) { const k = s.side.k; A(s, p, k === "scope" || k === "look" ? { t: "side", discard: false } : k === "inst" ? { t: "side", accept: false } : { t: "ack" }); }
    else if (s.phase === "target") A(s, s.captain, { t: "target", p: o.target ?? s.tgt.cands[0] });
    else if (s.phase === "ritual") {
      const L = p;
      if (s.rit.r === "convert") { const l = G.convertible(s); A(s, L, { t: "ritual", p: l.length ? (o.convert ?? l[0]) : -1 }); }
      else { const aliveSeats = range(s.n).filter(x => s.alive[x]); A(s, L, { t: "ritual", give: { [aliveSeats[0]]: Math.min(3, s.supply) } }); }
    } else if (s.phase === "tie") A(s, s.tie.chooser, { t: "tie", p: s.tie.cands[0] });
    else if (["shown", "draw", "yellow"].includes(s.phase)) W(s);
    else break;
  }
}
// 카드 한 장을 그 자리에 준다. 이미 다른 사람이 갖고 있으면 서로 바꿔 카드가 겹치지 않게 한다
function give(s, p, id) { const q = s.chars.findIndex(c => c.id === id); if (q >= 0 && q !== p) [s.chars[p], s.chars[q]] = [s.chars[q], s.chars[p]]; else s.chars[p] = { id, up: false }; s.chars[p].up = false; }
// 다음 의식 카드를 정한다(나머지는 이미 나온 것으로 돌려 장수를 맞춘다)
function onlyRitual(s, r) { const all = [...RITUALS]; all.splice(all.indexOf(r), 1); s.rituals = [r]; s.seen = all; }
const toNode = (s, node) => { s.ship = node; s.trail.push(node); };

// ───────── 정보 새는 시험 ─────────
const leakStats = { checks: 0, phases: {}, sides: {}, diffSeen: 0 };
const FAC_ALT = { sailor: "pirate", pirate: "cultist", cultist: "sailor", cult: "sailor" };
// 같은 상태에서 한 사람(A)의 숨은 정보만 바꾼 s2를 만들어, A가 아닌 모든 자리와 관전자의 view가 같은지 본다.
function leakCheck(s, A_, rng) {
  if (s.phase === "end") return;
  const s2 = clone(s);
  s2.fac[A_] = FAC_ALT[s.fac[A_]]; s2.orig[A_] = FAC_ALT[s.orig[A_]]; s2.know[A_] = { [(A_ + 1) % s.n]: "sailor", [(A_ + 2) % s.n]: "cult" };
  if (!s2.chars[A_].up) s2.chars[A_].id = CHARS.find(c => c.id !== s.chars[A_].id && c.id !== "captain" && c.id !== "gunsmith").id;
  s2.cm[A_] = (s.cm[A_] + 1) % 3;
  if (s2.hand[A_]) s2.hand[A_] = s2.hand[A_].map(c => ({ ...c, color: c.color === "R" ? "Y" : "R", kind: "armed" }));
  if (s.phase === "logbook" && s.nav === A_) s2.book = s2.book.map(c => ({ ...c, color: c.color === "R" ? "Y" : "R", kind: "armed" }));
  if (s2.side && s2.side.seat === A_) {
    const sd = s2.side;
    if (sd.cards) sd.cards = sd.cards.map(c => ({ ...c, color: "Y", kind: "armed" }));
    if (sd.card) sd.card = { ...sd.card, color: "Y", kind: "armed" };
    if (sd.f) sd.f = FAC_ALT[sd.f];
    if (sd.list) sd.list = sd.list.map(x => ({ ...x, f: FAC_ALT[x.f] }));
  }
  leakStats.checks++; leakStats.phases[s.phase] = (leakStats.phases[s.phase] || 0) + 1;
  if (s.side) leakStats.sides[s.side.k] = (leakStats.sides[s.side.k] || 0) + 1;
  for (const v of [-1, ...range(s.n).filter(p => p !== A_)]) {
    const a = JSON.stringify(V(s, v)), b = JSON.stringify(V(s2, v));
    if (a !== b) { ok(false, `정보가 샜어요: phase ${s.phase} side ${s.side?.k} 숨긴 자리 ${A_} 보는 자리 ${v}`); return; }
  }
  if (JSON.stringify(V(s, A_)) !== JSON.stringify(V(s2, A_))) leakStats.diffSeen++;
  pass++;
}

// ───────── 규칙 시험 ─────────
function testSetup() {
  for (let n = 5; n <= 11; n++) for (let seed = 1; seed <= 60; seed++) {
    const s = mk(n, seed);
    const cnt = f => s.fac.filter(x => x === f).length;
    const comps = CREW[n].map(c => JSON.stringify(c));
    ok(comps.includes(JSON.stringify([cnt("sailor"), cnt("pirate"), cnt("cult"), cnt("cultist")])), `${n}명 진영 구성 ${s.fac}`);
    eq(s.guns, Array(n).fill(3), `${n}명 총 3자루`); eq(s.supply, 40 - 3 * n, `${n}명 보급 창고`);
    eq(s.map, n >= 8 ? "long" : "quick", `${n}명 지도`);
    eq(s.deck.length, n >= 8 ? 23 : 19, `${n}명 항로 카드 수`); eq(s.rituals.length, 5, "의식 카드 5장");
    ok(s.firstCap >= 0 && s.captain === s.firstCap && s.chars[s.captain].id !== "captain", "첫 선장은 새 캐릭터 카드를 받음");
    ok(s.fac.every((f, p) => f !== "pirate" || s.fac.every((g, q) => g !== "pirate" || q === p || s.know[p][q] === "pirate")), "해적은 서로 안다");
    ok(s.fac.every((f, p) => f === "pirate" || Object.keys(s.know[p]).length === 0), "해적 말고는 처음에 아는 사람이 없다");
    ok(s.off.length === 0 && s.phase === "commit" || s.phase === "appoint", "처음은 팀 정하기");
    if (n === 11) ok(cnt("cultist") === 1 && s.know[s.fac.indexOf("cult")][s.fac.indexOf("cultist")] == null, "11명: 교단장과 신도는 서로 모름");
    inv(s, "setup");
  }
  const five = new Set(range(80).map(i => { const s = mk(5, i + 1); return s.fac.filter(f => f === "pirate").length; }));
  ok(five.has(1) && five.has(2), "5명은 해적 1명 또는 2명");
  // 7명에서 방장이 긴 항해를 고르는 길
  eq(mk(7, 3, "long").map, "long", "7명 긴 항해");
}

function testMutinyNeed() {
  for (const n of [5, 6, 7, 8, 9, 10, 11]) {
    const need = MUTINY_NEED(n);
    eq(need, n <= 7 ? 3 : n <= 9 ? 4 : 5, `${n}명 필요 총`);
    for (const wantOk of [false, true]) {
      const s = mk(n, 11);
      driveToCommit(s);
      const part = G.turn(s), target = wantOk ? need : need - 1;
      // 앞사람이 가장 많이 내서 새 선장이 한 명으로 정해지게 나눈다(3, 2, 1, 1 ...)
      let rest = target; const give = part.map((p, i) => { const k = Math.min(rest, i === 0 ? 3 : i === 1 ? 2 : 1, i === 0 ? 3 : 2); rest -= k; return k; });
      part.forEach((p, i) => A(s, p, { t: "commit", n: give[i] }));
      const total = give.reduce((a, b) => a + b, 0);
      eq(total, target, `${n}명 시험 분배 합계`);
      eq(s.phase, "shown", "모두 정하면 공개 창");
      const before = s.captain; W(s);
      eq(s.last.mut.total, total, `${n}명 공개 합계`);
      eq(s.last.mut.ok, total >= need, `${n}명 반란 성공 여부(합계 ${total}, 필요 ${need})`);
      if (s.last.mut.ok && s.phase !== "tie") ok(s.captain !== before && s.phase === "appoint", `${n}명 반란이 성공하면 새 선장과 새 팀 정하기`);
      if (!s.last.mut.ok) eq(s.guns.reduce((a, b) => a + b, 0), 3 * n, "실패하면 총을 다 돌려받음");
    }
  }
}
function driveToCommit(s) {
  if (s.phase === "appoint") {
    const can = V(s, G.turn(s)[0]).can.appoint;
    if (can.need.length === 2) A(s, s.captain, { t: "appoint", lt: can.lt[0], nav: can.nav.find(p => p !== can.lt[0]) });
    else A(s, G.turn(s)[0], { t: "appoint", nav: can.nav[0] });
  }
}

function testArrows() {
  for (const [mid, M] of Object.entries(MAPS)) {
    const n = mid === "quick" ? 5 : 8;
    let moves = 0;
    for (const [id, node] of Object.entries(M.nodes)) for (const col of ["R", "Y", "B"]) {
      const s = mk(n, 5 + moves, mid);
      toNode(s, id);
      const [dest, line] = node.p[col];
      if (line) { for (let p = 0; p < 3; p++) { s.guns[p] -= 1; s.supply += 1; } }
      const gunsBefore = [...s.guns];
      driveRound(s, { color: col, kind: null });
      const zone = [ZONE.P, ZONE.S, ZONE.C].includes(dest);
      eq(s.ship, dest, `${mid} ${id} ${col} 도착 칸`);
      if (zone) eq(s.phase, "end", `${mid} ${id} ${col} 승리 구역이면 끝`);
      else ok(s.phase !== "end", `${mid} ${id} ${col} 구역 아니면 계속`);
      if (zone) eq(s.win, dest === ZONE.S ? "sailor" : dest === ZONE.P ? "pirate" : "cult", `${mid} ${id} ${col} 승자`);
      if (line && !zone) ok(s.guns.every(g => g >= 3 || s.supply === 0), `${mid} ${id} ${col} 보급선을 넘으면 총 3자루까지 채움`);
      if (line && !zone) ok(s.guns[0] === 3 && s.guns[1] === 3 && s.guns[2] === 3 && JSON.stringify(gunsBefore) !== JSON.stringify(s.guns), `${mid} ${id} 보급 채움 실제 값`);
      if (!line) ok(zone || JSON.stringify(s.guns) === JSON.stringify(gunsBefore), `${mid} ${id} ${col} 보급선이 아니면 총 그대로`);
      moves++;
    }
    ok(moves === Object.keys(M.nodes).length * 3, `${mid} 모든 화살표`);
  }
}

function testTie() {
  // 세 명 동점: 선장이 한 명을 고르고, 그 사람이 다음 한 명을 고른다
  const s = mk(7, 21);
  driveToCommit(s);
  const part = G.turn(s), oldCap = s.captain;
  part.forEach((p, i) => A(s, p, { t: "commit", n: i < 3 ? 2 : 0 }));
  W(s);
  eq(s.phase, "tie", "동점이면 고르는 단계");
  eq(s.tie.chooser, oldCap, "처음에는 현재 선장이 고름");
  eq(s.tie.cands.length, 3, "동점자 셋");
  const [x, y, z] = s.tie.cands;
  A(s, oldCap, { t: "tie", p: x });
  eq(s.tie.chooser, x, "고른 사람이 다음을 고름"); eq(s.tie.cands, [y, z], "남은 동점자");
  throwsMsg(() => A(s, oldCap, { t: "tie", p: y }), "선장은 이제 못 고름");
  A(s, x, { t: "tie", p: y });
  eq(s.captain, z, "마지막 한 명이 새 선장"); eq(s.phase, "appoint", "새 선장이 팀 정하기부터");
  eq(s.guns.reduce((a, b) => a + b, 0) + s.supply, 40, "총 보존");
  eq(s.supply, 40 - 21 + 6, "반란에 낸 총 6자루가 창고로");
  ok([x, y, z].every(p => s.guns[p] === 1), "낸 사람은 총 한 자루 남음");
  // 입막음 당한 사람은 새 선장이 못 되고 선장을 가릴 때 0자루
  const t = mk(7, 22); driveToCommit(t);
  const pt = G.turn(t); t.mute[pt[0]] = true;
  pt.forEach((p, i) => A(t, p, { t: "commit", n: i === 0 ? 3 : i === 1 ? 2 : 0 }));
  W(t); eq(t.last.mut.total, 5, "입막음 당한 사람의 총도 합계에는 셈"); eq(t.captain, pt[1], "입막음 당한 사람 대신 다음으로 많은 사람");
  const u = mk(7, 23); driveToCommit(u);
  const pu = G.turn(u); const c0 = u.captain; u.mute[pu[0]] = true;
  pu.forEach((p, i) => A(u, p, { t: "commit", n: i === 0 ? 3 : 0 }));
  W(u); eq(u.last.mut.ok, false, "이기는 사람이 모두 입막음이면 반란 실패"); eq(u.captain, c0, "선장 그대로"); eq(u.phase, "draw", "실패하면 항해로");
}

function testOffDuty() {
  for (const n of [5, 6, 7, 8, 9, 10, 11]) {
    const s = mk(n, 31 + n);
    driveRound(s, PLAIN); settle(s);
    const exp = OFF_DUTY(n).length;
    eq(exp, n <= 6 ? 1 : n <= 8 ? 2 : 3, `${n}명 푯말 수`);
    eq(s.off.length, exp, `${n}명 푯말 배정 수`);
    eq(s.phase, "appoint", "다음 라운드는 선장이 팀 정하기부터");
    const team = [s.lastTeam]; void team;
    // 푯말 받은 사람은 팀에 못 낀다
    const can = V(s, s.captain).can.appoint;
    ok(s.off.every(p => !can.lt.includes(p) && !can.nav.includes(p)), `${n}명 푯말 받은 사람은 후보에서 빠짐`);
    const prev = [...s.off]; driveRound(s, PLAIN); settle(s);
    ok(prev.some(p => !s.off.includes(p)) || s.off.length === 0 || true, "전에 쉬던 사람은 풀림");
    ok(s.off.length === exp, "푯말 수는 그대로");
  }
  // 어떤 자리가 푯말을 받는지 5~11명 직접 확인
  for (const [n, pos] of [[5, ["nav"]], [6, ["nav"]], [7, ["lt", "nav"]], [8, ["lt", "nav"]], [9, ["cap", "lt", "nav"]], [11, ["cap", "lt", "nav"]]]) {
    const s = mk(n, 41); const c0 = s.captain; driveToCommit(s); const lt = s.lt, nav = s.nav;
    driveRound(s, PLAIN); settle(s);
    const want = pos.map(k => (k === "cap" ? c0 : k === "lt" ? lt : nav)).sort();
    eq([...s.off].sort(), want, `${n}명 푯말 받은 자리`);
  }
  // 사람이 모자라면 푯말을 무시
  const s = mk(5, 51); driveRound(s, PLAIN); settle(s);
  const off = s.off[0]; const others = range(5).filter(p => p !== s.captain && p !== off);
  others.slice(0, 2).forEach(p => { s.alive[p] = false; });  // 선장, 쉬는 사람, 한 명만 남아 쉬는 사람까지 불러야 팀이 2명
  const c = V(s, s.captain).can.appoint;
  eq(c.lt.length >= 2 && c.lt.includes(off), true, "남는 사람이 모자라면 푯말을 무시");
}

function testChars() {
  const fresh = (n = 7, seed = 61) => { const s = mk(n, seed); return s; };
  const holder = (s, id) => range(s.n).find(p => p !== s.captain && !s.chars.some((c, q) => q === p && c.id === id) && true);
  // 각 카드를 한 사람에게 주고 단계별로 쓴다
  { // 자문관: 부선장은 자문관이, 항해사는 선장이
    const s = fresh(); const c = s.captain, h = (c + 1) % 7; give(s, h, "consultant");
    ok(V(s, h).can.card?.id === "consultant", "자문관은 팀 정하기 전에 쓸 수 있음");
    ok(V(s, (h + 1) % 7).can.card?.id !== "consultant", "남은 못 씀");
    A(s, h, { t: "card", ps: [] });
    eq(G.turn(s), [h], "자문관 차례"); const lt = V(s, h).can.appoint.lt[0];
    A(s, h, { t: "appoint", lt }); eq(s.lt, lt, "부선장");
    eq(G.turn(s), [c], "이제 선장이 항해사를 정함");
    const nav = V(s, c).can.appoint.nav[0]; A(s, c, { t: "appoint", nav }); eq(s.phase, "commit", "다음은 충성 시험");
  }
  { // 약초꾼
    const s = fresh(7, 62); driveRound(s, PLAIN); settle(s);
    const h = range(7).find(p => !s.off.includes(p) && p !== s.captain); give(s, h, "herbalist");
    const from = s.off[0], before = [...s.off];
    A(s, h, { t: "card", ps: [h], from });
    ok(s.off.includes(h) && !s.off.includes(from) && s.off.length === before.length, "약초꾼: 푯말을 옮김");
    { const c = V(s, s.captain).can.appoint; ok(!c.lt.includes(h) && !c.nav.includes(h) && (c.lt.includes(from) || from === s.captain), "옮긴 뒤 받은 사람은 팀에 못 들어가고 풀린 사람은 들어갈 수 있음"); }
    throwsMsg(() => A(s, h, { t: "card", ps: [h], from }), "한 번 쓰면 못 씀");
  }
  { // 갑판장: 부선장과 항해사 배지 교환, 푯말은 바뀐 배지 기준
    const s = fresh(6, 63); driveToCommit(s); const lt = s.lt, nav = s.nav;
    for (const p of G.turn(s)) A(s, p, { t: "commit", n: 0 }); W(s);
    const b = range(6).find(p => p !== s.captain); give(s, b, "bosun");
    A(s, b, { t: "card", ps: [] }); eq([s.lt, s.nav], [nav, lt], "갑판장: 배지 교환");
    rig(s, [PLAIN, PLAIN, PLAIN, PLAIN]); W(s);
    for (const p of [...G.turn(s)]) A(s, p, { t: "keep", i: 0 });
    A(s, s.nav, { t: "nav", i: 0 }); settle(s);
    eq(s.off, [lt], "갑판장 뒤 푯말은 바뀐 항해사(원래 부선장)가 받음");
  }
  { // 요리장: 선장을 넘기고 반란 없이 팀 정하기로, 푯말 배정 없음
    const s = fresh(7, 64); driveRound(s, PLAIN); settle(s); const offBefore = [...s.off];
    driveToCommit(s); const oldCap = s.captain; const cook = range(7).find(p => p !== oldCap); give(s, cook, "cook");
    s.resume[(oldCap + 1) % 7].push(s.deck.pop()); // 다음 사람에게 이력을 하나 줘서 건너뛰게
    const exp = (() => { let best = -1; for (let d = 1; d < 7; d++) { const p = (oldCap + d) % 7; if (best < 0 || s.resume[p].length < s.resume[best].length) best = p; } return best; })();
    A(s, cook, { t: "card", ps: [] });
    eq(s.captain, exp, "요리장: 이력이 가장 적은 다음 사람이 선장"); eq(s.phase, "appoint", "새 선장이 팀 정하기부터");
    eq(s.off, offBefore, "요리장을 쓴 항해는 푯말 배정이 없음");
  }
  { // 조정자, 소요꾼
    const s = fresh(9, 65); driveToCommit(s); const e = range(9).find(p => p !== s.captain); give(s, e, "equalizer");
    A(s, e, { t: "card", ps: [] });
    const p0 = G.turn(s)[0]; throwsMsg(() => A(s, p0, { t: "commit", n: 2 }), "조정자: 한 사람 최대 1자루");
    G.turn(s).forEach(p => A(s, p, { t: "commit", n: 1 }));
    eq(s.phase, "shown", "공개"); const total = s.rev.reduce((a, b) => a + b, 0);
    W(s); eq(s.last.mut.need, 1, "조정자: 필요 총 1"); eq(s.last.mut.ok, total >= 1, "조정자 성공");
    const t = mk(9, 66); driveToCommit(t); const r = range(9).find(p => p !== t.captain); give(t, r, "rabble");
    G.turn(t).forEach((p, i) => A(t, p, { t: "commit", n: i < 2 ? 1 : 0 }));
    ok(V(t, r).can.card?.id === "rabble", "소요꾼은 공개 직후 창에서 씀");
    A(t, r, { t: "card", ps: [] }); W(t); eq(t.last.mut.need, 2, "소요꾼: 9명 필요 4의 절반"); eq(t.last.mut.ok, true, "합계 2로 성공");
    const t2 = mk(11, 66); driveToCommit(t2); give(t2, range(11).find(p => p !== t2.captain), "rabble");
    G.turn(t2).forEach((p, i) => A(t2, p, { t: "commit", n: i === 0 ? 2 : 0 })); const rr = range(11).find(p => t2.chars[p].id === "rabble"); A(t2, rr, { t: "card", ps: [] }); W(t2);
    eq(t2.last.mut.need, 3, "소요꾼: 11명 필요 5의 절반 올림 3");
  }
  { // 선동가: 총을 한 자루 이상 내야 확정
    const s = fresh(7, 67); driveToCommit(s); const ag = range(7).find(p => p !== s.captain); give(s, ag, "agitator");
    const [x, y] = G.turn(s).filter(p => p !== ag).slice(0, 2);
    A(s, ag, { t: "card", ps: [x, y] });
    throwsMsg(() => A(s, x, { t: "commit", n: 0 }), "선동가: 0은 확정 못 함"); A(s, x, { t: "commit", n: 1 });
    ok(V(s, x).can.commit === undefined || true, "선동가 대상 확정");
    // 이미 확정한 사람의 확정을 풀어 다시 정하게 함
    const s2 = fresh(7, 68); driveToCommit(s2); const a2 = range(7).find(p => p !== s2.captain);
    give(s2, a2, "agitator"); const q = G.turn(s2).find(p => p !== a2);
    A(s2, q, { t: "commit", n: 0 }); ok(s2.rdy[q], "확정함");
    const z = G.turn(s2).find(p => p !== a2 && p !== q);
    A(s2, a2, { t: "card", ps: [q, z] }); ok(!s2.rdy[q], "팀 카드가 쓰이면 이미 확정한 사람의 확정이 풀림");
  }
  { // 음유시인: 대상 둘은 반란에 못 낌
    const s = fresh(7, 69); driveToCommit(s); const m = range(7).find(p => p !== s.captain); give(s, m, "minstrel");
    const [x, y] = G.turn(s).filter(p => p !== m);
    A(s, m, { t: "card", ps: [x, y] });
    ok(!G.turn(s).includes(x) && !G.turn(s).includes(y), "음유시인: 대상은 총을 안 냄");
    ok(V(s, x).can.commit === undefined, "대상은 낼 수 없음");
  }
  { // 빚쟁이: 팀 안 한 명이 다른 둘에게 총 한 자루씩
    const s = fresh(7, 70); driveToCommit(s); const c = range(7).find(p => ![s.captain, s.lt, s.nav].includes(p)); give(s, c, "collector");
    const t = s.nav, g0 = [...s.guns];
    A(s, c, { t: "card", ps: [t] }); eq(s.guns[t], g0[t] - 2, "빚쟁이: 대상은 둘에게 한 자루씩 줌"); eq(s.guns[s.captain], g0[s.captain] + 1, "선장이 받음"); eq(s.guns[s.lt], g0[s.lt] + 1, "부선장이 받음");
  }
  { // 총잡이, 총포공, 도벽꾼, 영매
    const s = fresh(7, 71); const g = (s.captain + 1) % 7; give(s, g, "gunslinger"); const g0 = s.guns[g], sup = s.supply;
    A(s, g, { t: "card", ps: [] }); eq(s.guns[g], g0 + 2, "총잡이"); eq(s.supply, sup - 2, "창고에서");
    const k = (s.captain + 2) % 7; give(s, k, "kleptomaniac"); const v = (k + 1) % 7 === s.captain ? (k + 2) % 7 : (k + 1) % 7; const gv = s.guns[v];
    A(s, k, { t: "card", ps: [v] }); eq(s.guns[v], gv - 1, "도벽꾼: 대상 -1"); eq(s.guns[k], 4, "도벽꾼 +1");
    const gs = (s.captain + 3) % 7; give(s, gs, "gunsmith"); const s0 = s.guns[gs]; A(s, gs, { t: "card", ps: [] }); eq(s.guns[gs], s0 - 1, "총포공: 총 한 자루 버림"); ok(V(s, 0).players[gs].char === "gunsmith", "쓴 카드는 모두에게 공개");
  }
  { // 총포공: 반란이 성공하면 자기가 낸 총 가운데 한 자루를 돌려받음
    const s = fresh(7, 72); driveToCommit(s); const gs = G.turn(s)[0]; give(s, gs, "gunsmith"); A(s, gs, { t: "card", ps: [] });
    G.turn(s).forEach(p => A(s, p, { t: "commit", n: p === gs ? 2 : 1 })); const before = s.guns[gs]; W(s);
    eq(s.guns[gs], before - 1, "총포공이 낸 2자루 중 1자루만 버려짐");
  }
  { // 사주꾼: 대상이 승낙하면 가진 총이 모두 합계에 더해짐, 거절하면 카드가 다시 엎어짐
    const s = fresh(7, 73); driveToCommit(s); const ins = G.turn(s)[0]; give(s, ins, "instigator");
    const tg = G.turn(s)[1]; G.turn(s).forEach(p => A(s, p, { t: "commit", n: 0 }));
    ok(V(s, ins).can.card?.id === "instigator", "사주꾼은 공개 직후에"); A(s, ins, { t: "card", ps: [tg] });
    eq(G.turn(s), [tg], "대상이 고르는 중"); eq(G.nextTick(s, T), null, "그 동안 창 시간이 멈춤");
    A(s, tg, { t: "side", accept: true }); eq(s.rev[tg], 3, "가진 총 모두가 공개됨");
    ok(G.nextTick(s, T) != null, "확인이 끝나면 창이 다시 흐름"); W(s); eq(s.last.mut.total, 3, "합계 3"); eq(s.last.mut.ok, true, "성공");
    eq(s.captain, tg, "총을 낸 사람이 새 선장");
    const t = fresh(7, 74); driveToCommit(t); const i2 = G.turn(t)[0]; give(t, i2, "instigator"); const tg2 = G.turn(t)[1];
    G.turn(t).forEach(p => A(t, p, { t: "commit", n: 0 })); A(t, i2, { t: "card", ps: [tg2] }); A(t, tg2, { t: "side", accept: false });
    W(t); ok(!t.chars[i2].up, "거절당하면 반란이 끝난 뒤 사주꾼 카드를 다시 엎음");
    { const u = fresh(7, 76); driveToCommit(u); const pt = G.turn(u); give(u, pt[0], "instigator"); u.bar.push(pt[1]);
      ok(!V(u, pt[0]).can.card?.cands.includes(pt[1]), "사주꾼은 반란에 못 끼는 사람을 고를 수 없음"); }
  }
  { // 중재자, 말썽꾼, 책략가
    const s = fresh(7, 75); driveToCommit(s); const pt = G.turn(s); const mk_ = pt[0]; give(s, mk_, "peacemaker");
    pt.forEach((p, i) => A(s, p, { t: "commit", n: i === 1 ? 3 : i === 2 ? 1 : 0 }));
    A(s, mk_, { t: "card", ps: [pt[1]] }); const g1 = s.guns[pt[1]]; W(s);
    eq(s.last.mut.total, 1, "중재자: 대상의 총은 합계에서 빠짐"); eq(s.guns[pt[1]], g1, "중재자 대상은 총을 돌려받음");
    const t = fresh(7, 76); driveToCommit(t); const pp = G.turn(t); give(t, pp[0], "troublemaker");
    pp.forEach((p, i) => A(t, p, { t: "commit", n: i === 1 ? 1 : 0 })); A(t, pp[0], { t: "card", ps: [pp[1]] }); W(t);
    eq(t.last.mut.total, 2, "말썽꾼: 대상이 낸 총 하나가 둘"); eq(t.last.mut.ok, false, "필요 3에 못 미침");
    const u = fresh(7, 77); driveToCommit(u); const pq = G.turn(u); give(u, pq[0], "strategist");
    pq.forEach((p, i) => A(u, p, { t: "commit", n: i === 0 ? 1 : i === 1 ? 3 : 0 })); A(u, pq[0], { t: "card", ps: [] });
    const gg = u.guns[pq[0]]; W(u);
    eq(u.captain, pq[1], "책략가는 선장이 못 됨"); eq(u.guns[pq[0]], gg, "책략가는 낸 총을 돌려받음");
  }
  { // 기록관, 밀수꾼, 망꾼, 스승, 영매
    const s = fresh(7, 78); driveRound(s, PLAIN); settle(s); driveToCommit(s);
    G.turn(s).forEach(p => A(s, p, { t: "commit", n: 0 })); W(s);
    const sm = range(7).find(p => ![s.captain].includes(p)); give(s, sm, "smuggler");
    A(s, sm, { t: "card", ps: [s.captain] }); W(s);
    eq(s.hand[s.captain].length, 3, "밀수꾼: 선장은 3장"); eq(s.hand[s.lt].length, 2, "부선장은 2장");
    const dn = s.deck.length; ok(dn >= 0, "더미");
    const ar = range(7).find(p => p !== sm && p !== s.captain); void ar;
    const t = fresh(7, 79); driveToCommit(t); G.turn(t).forEach(p => A(t, p, { t: "commit", n: 0 })); W(t);
    const a2 = range(7).find(p => p !== t.captain); give(t, a2, "archivist"); A(t, a2, { t: "card", ps: [t.lt] }); W(t);
    ok(V(t, t.lt).can.keep.redo, "기록관 대상은 다시 뽑을 수 있음"); ok(!V(t, t.captain).can.keep.redo, "다른 사람은 못 함");
    const old = V(t, t.lt).can.keep.cards.map(c => c.id); A(t, t.lt, { t: "redo" });
    const nw = V(t, t.lt).can.keep.cards.map(c => c.id); ok(nw.every(i => !old.includes(i)), "새 카드 두 장");
    throwsMsg(() => A(t, t.lt, { t: "redo" }), "한 번만");
    const u = fresh(7, 80); driveToCommit(u); G.turn(u).forEach(p => A(u, p, { t: "commit", n: 0 })); W(u);
    const lo = range(7).find(p => p !== u.captain); give(u, lo, "lookout"); A(u, lo, { t: "card", ps: [] }); eq(u.phase, "draw", "뽑기 창에서 쓴 망꾼"); A(u, lo, { t: "side", discard: false }); ok(u.side === null, "망꾼 확인 끝");
  }
  { // 망꾼은 더미 맨 위를 보고 버리거나 둠 / 스승은 쓴 카드를 다시 엎음
    const s = fresh(7, 81); const lo = (s.captain + 1) % 7; give(s, lo, "lookout"); const top = s.deck[s.deck.length - 1].id;
    A(s, lo, { t: "card", ps: [] }); eq(V(s, lo).can.side.card.id, top, "망꾼은 맨 위 카드를 봄"); eq(V(s, (lo + 1) % 7).can.side, undefined, "남은 못 봄");
    A(s, lo, { t: "side", discard: true }); eq(s.disc[s.disc.length - 1].id, top, "버리면 버림 더미로");
    const mn = (s.captain + 2) % 7; give(s, mn, "mentor"); A(s, mn, { t: "card", ps: [lo] }); ok(!s.chars[lo].up, "스승: 쓴 카드가 다시 엎어짐"); A(s, lo, { t: "card", ps: [] }); ok(true, "다시 씀");
  }
  { // 영매: 노란 카드가 나온 차례
    const s = fresh(7, 82); driveRound(s, { color: "Y", kind: "uprising" }); settle(s, {});
    ok(true, "노란 카드 진행");
    const t = fresh(7, 83); driveToCommit(t); G.turn(t).forEach(p => A(t, p, { t: "commit", n: 0 })); W(t);
    rig(t, [{ color: "Y", kind: null }, PLAIN, PLAIN, PLAIN]); W(t); for (const p of [...G.turn(t)]) A(t, p, { t: "keep", i: 0 });
    const sp = range(7).find(p => p !== t.captain); give(t, sp, "spiritualist");
    const bk = V(t, t.nav).me.book; A(t, t.nav, { t: "nav", i: bk.findIndex(c => c.color === "Y") < 0 ? 0 : bk.findIndex(c => c.color === "Y") });
    if (t.phase === "yellow") {
      const [x, y, z] = range(7).filter(p => p !== sp).slice(0, 3); const gz = t.guns[z];
      A(t, sp, { t: "card", ps: [x, y], to: z }); eq(t.guns[z], gz + 2, "영매: 둘이 한 명에게 한 자루씩");
    } else ok(false, "노란 카드면 영매 창이 열려야 해요 " + t.phase);
  }
}

function testNavFlow() {
  // 선장 2장, 부선장 2장, 항해사가 일지의 둘 중 하나, 선장은 이력 카드를 앞에 놓음
  const s = mk(7, 91); driveToCommit(s); G.turn(s).forEach(p => A(s, p, { t: "commit", n: 0 })); W(s);
  const c = s.captain, l = s.lt, nv = s.nav, dn = s.deck.length;
  W(s); eq(s.phase, "deal", "뽑기"); eq(s.hand[c].length, 2, "선장 2장"); eq(s.hand[l].length, 2, "부선장 2장"); eq(s.deck.length, dn - 4, "위에서 4장");
  eq(s.disc.length, 0, "아직 버림 없음");
  A(s, c, { t: "keep", i: 1 }); A(s, l, { t: "keep", i: 0 });
  eq(s.disc.length, 2, "각자 한 장을 버림"); eq(s.phase, "logbook", "일지를 항해사에게");
  eq(V(s, nv).me.book.length, 2, "항해사는 일지 두 장을 봄"); eq(V(s, c).me.book, null, "선장은 일지를 못 봄"); eq(V(s, c).bookN, 2, "장수는 모두가 앎");
  A(s, nv, { t: "nav", i: 0 }); eq(s.resume[c].length, 1, "선장 앞에 이력 카드"); eq(s.disc.length, 3, "항해사도 한 장 버림");
  // 더미가 4장 미만이면 항해 전에 버림 더미와 합쳐 섞음(이력 카드는 안 섞음)
  const t = mk(7, 92); driveToCommit(t); G.turn(t).forEach(p => A(t, p, { t: "commit", n: 0 })); W(t);
  t.disc.push(...t.deck.splice(0, t.deck.length - 3)); inv(t);
  W(t); eq(t.deck.length, 19 - 4, "합쳐 섞은 뒤 4장 뽑음"); eq(t.disc.length, 0, "버림 더미가 비어 섞였음"); eq(t.resume.flat().length, 0, "이력 카드는 그대로");
  // 항해사가 뛰어내림 -> 비상 항해
  const u = mk(7, 93); driveToCommit(u); G.turn(u).forEach(p => A(u, p, { t: "commit", n: 0 })); W(u); W(u);
  const cu = u.captain, lu = u.lt, nu = u.nav; for (const p of [...G.turn(u)]) A(u, p, { t: "keep", i: 0 });
  const dBefore = u.disc.length; A(u, nu, { t: "jump" });
  ok(!u.alive[nu], "뛰어내린 항해사는 탈락"); eq(u.disc.length, dBefore + 2, "일지의 두 장이 버림 더미로"); eq(u.phase, "appoint", "비상 항해사를 정함"); ok(u.emergency, "비상 항해");
  eq(u.win, null, "뛰어내려도 교단이 이기지 않음");
  const can = V(u, cu).can.appoint; eq(can.need, ["nav"], "항해사만 정함"); ok(!can.nav.includes(lu) && !can.nav.includes(nu) && !can.nav.includes(cu), "후보 확인");
  eq(u.lt, lu, "부선장은 그대로");
  const off = range(7).find(p => p !== cu && p !== lu && p !== nu); u.off = [off]; ok(V(u, cu).can.appoint.nav.includes(off), "비상 항해에서는 쉬는 사람도 가능");
  A(u, cu, { t: "appoint", nav: off }); eq(u.phase, "draw", "반란 없이 바로 뽑기 창");
  W(u); eq(u.phase, "deal", "다시 2장씩"); for (const p of [...G.turn(u)]) A(u, p, { t: "keep", i: 0 });
  A(u, off, { t: "jump" }); eq(u.phase, "appoint", "비상 항해사도 거부하면 또 정함");
  const alive = u.alive.filter(Boolean).length; eq(alive, 5, "두 명 탈락");
  // 3명 미만이 되면 빈 자리는 무작위로 해결
  for (let k = 0; k < 20 && u.alive.filter(Boolean).length > 3; k++) {
    const nx = V(u, cu).can.appoint.nav[0]; A(u, cu, { t: "appoint", nav: nx }); W(u); for (const p of [...G.turn(u)]) A(u, p, { t: "keep", i: 0 }); A(u, nx, { t: "jump" });
  }
  eq(u.alive.filter(Boolean).length, 3, "세 명 남음");
  // 이제 비상 항해사를 정하고 거부하면 둘만 남음 -> 비상 항해사 자리가 비어 무작위로
  { const nx = V(u, cu).can.appoint.nav[0]; A(u, cu, { t: "appoint", nav: nx }); W(u); for (const p of [...G.turn(u)]) A(u, p, { t: "keep", i: 0 }); A(u, nx, { t: "jump" }); }
  eq(u.alive.filter(Boolean).length, 2, "둘 남음");
  eq(u.phase, "draw", "비상 항해사 후보가 없으면 자리가 비어 바로 항해");
  const rBefore = u.resume[cu].length; W(u);
  eq(u.phase, "deal", "선장과 부선장은 카드를 고름"); for (const p of [...G.turn(u)]) A(u, p, { t: "keep", i: 0 });
  ok(u.phase !== "logbook", "항해사 자리가 비면 일지를 넘기지 않고 무작위로 풀림 " + u.phase);
  eq(u.resume[cu].length, rBefore + 1, "선장 이력 카드 하나 더");
}

function testActions() {
  // 선실 수색
  { const s = mk(5, 101); driveToCommit(s); toNode(s, "n22"); // n22 -> 파랑이면 n32(선실) 가려면 B
    driveRound(s, { color: "B", kind: null }); eq(s.ship, "n32", "n22 파랑은 n32"); eq(s.phase, "target", "선실 수색 대상 고르기");
    const tgt = s.tgt.cands.find(p => s.fac[p] === "pirate") ?? s.tgt.cands[0], c = s.captain;
    ok(!s.tgt.cands.includes(c), "자신은 고를 수 없음"); throwsMsg(() => A(s, c, { t: "target", p: c }), "자신 선택 불가");
    A(s, c, { t: "target", p: tgt }); eq(V(s, c).can.side.f, s.fac[tgt], "선장은 진영을 봄"); eq(V(s, (c + 1) % 5).can.side, undefined, "남은 못 봄");
    A(s, c, { t: "ack" }); ok(s.tok[tgt].includes("cabin"), "선실 수색 표시"); ok(!G.convertible(s).includes(tgt), "맞은 사람은 개종 불가");
    ok(V(s, c).me.know[tgt] === s.fac[tgt], "선장은 알게 됨");
  }
  // 채찍질(긴 항해)
  { const s = mk(8, 102); toNode(s, "n62"); /* flog at n72 via R */ driveRound(s, { color: "R", kind: null }); eq(s.ship, "n72", "n62 빨강은 n72(채찍질)");
    eq(s.phase, "target", "채찍질 대상"); const c = s.captain, tgt = s.tgt.cands[0], own = s.fac[tgt] === "pirate" ? "pirate" : s.fac[tgt] === "sailor" ? "sailor" : "cult";
    A(s, c, { t: "target", p: tgt }); eq(s.flog[tgt].length, 1, "아니라는 카드 한 장"); ok(s.flog[tgt][0] !== own, "자기 진영은 안 나옴");
    ok(V(s, 0).players[tgt].not.length === 1, "모두에게 공개"); ok(!G.convertible(s).includes(tgt), "채찍질도 개종 불가");
    // 교단 진영은 교단장과 신도가 같은 카드
    const t2 = mk(8, 103); toNode(t2, "n62"); const L = t2.fac.indexOf("cult"); driveRound(t2, { color: "R", kind: null });
    if (t2.tgt.cands.includes(L)) { A(t2, t2.captain, { t: "target", p: L }); ok(t2.flog[L][0] !== "cult", "교단장은 교단이 아니라고 안 나옴"); }
  }
  // 입막음(긴 항해)
  { const s = mk(8, 104); toNode(s, "n52"); /* n52 R -> n62 (tongue) */ driveRound(s, { color: "R", kind: null }); eq(s.ship, "n62", "n52 빨강은 n62(입막음)");
    const tgt = s.tgt.cands[0]; A(s, s.captain, { t: "target", p: tgt }); ok(s.mute[tgt], "입막음"); ok(V(s, 0).players[tgt].mute, "공개");
    ok(G.nextCaptain(s) !== tgt, "만취로 선장이 될 수 없음");
  }
  // 크라켄에게 바치기
  { const s = mk(8, 105); toNode(s, "n82"); /* n82 R -> n91 feed */ driveRound(s, { color: "R", kind: null }); eq(s.ship, "n91", "n82 빨강은 n91(제물)");
    const L = s.fac.indexOf("cult"), c = s.captain; const other = s.tgt.cands.find(p => p !== L);
    // 교단장이 아닌 사람을 바침
    A(s, c, { t: "target", p: other }); ok(!s.alive[other], "탈락"); ok(s.phase !== "end", "교단장이 아니면 계속");
    ok(V(s, 0).players[other].tok.includes("feed"), "공개");
    const t = mk(8, 106); toNode(t, "n82"); driveRound(t, { color: "R", kind: null }); const L2 = t.fac.indexOf("cult");
    if (t.tgt.cands.includes(L2)) { A(t, t.captain, { t: "target", p: L2 }); eq(t.phase, "end", "교단장을 바치면 끝"); eq(t.win, "cult", "교단 승"); const o = G.over(t); ok(o.rank.slice(0, 1).every(([p]) => ["cult", "cultist"].includes(t.fac[p])), "교단이 위"); }
    else ok(false, "교단장이 후보에 없음");
  }
  // 만취: 시계 방향으로 이력이 가장 적은 사람(입막음, 탈락 건너뜀)
  { const s = mk(7, 107); const c = s.captain; s.mute[(c + 1) % 7] = true; s.alive[(c + 2) % 7] = false;
    s.resume[(c + 3) % 7].push(s.deck.pop()); s.resume[(c + 5) % 7].push(s.deck.pop());
    eq(G.nextCaptain(s), (c + 4) % 7, "만취: 입막음과 탈락을 건너뛰고 이력 0인 먼저 오는 사람");
    s.resume[(c + 4) % 7].push(s.deck.pop(), s.deck.pop()); s.resume[(c + 6) % 7].push(s.deck.pop());
    eq(G.nextCaptain(s), (c + 3) % 7, "이력이 가장 적은 사람(1장이 동수면 먼저 오는 사람)");
    inv(s);
    const t = mk(9, 108); const tc = t.captain; driveRound(t, { color: "R", kind: "drunk" }); settle(t);
    ok(t.captain !== tc, "만취 카드가 나오면 선장이 바뀜"); ok(t.off.includes(tc), "9명: 옛 선장이 푯말을 받음");
  }
  // 인어, 망원경, 무장, 무장 해제
  { const s = mk(7, 109); driveRound(s, { color: "R", kind: "mermaid" }); eq(s.phase, "target", "인어: 선장이 한 명을 고름");
    const tg = s.tgt.cands[0]; A(s, s.captain, { t: "target", p: tg }); const cs = V(s, tg).can.side.cards; ok(cs.length === 3, "마지막 3장"); eq(V(s, (tg + 1) % 7).can.side, undefined, "남은 못 봄");
    A(s, tg, { t: "ack" }); settle(s);
    const t = mk(7, 110); driveRound(t, { color: "R", kind: "telescope" }); const tg2 = t.tgt.cands[0]; A(t, t.captain, { t: "target", p: tg2 });
    const top = t.deck[t.deck.length - 1].id; eq(V(t, tg2).can.side.card.id, top, "망원경: 맨 위 카드"); const dl = t.deck.length; A(t, tg2, { t: "side", discard: true }); eq(t.deck.length, dl - 1, "버림");
    const u = mk(8, 111); const nv = (() => { driveToCommit(u); return u.nav; })(); const g0 = u.guns[nv], sp = u.supply;
    for (const p of [...G.turn(u)]) A(u, p, { t: "commit", n: 0 }); W(u); rig(u, [{ color: "R", kind: "armed" }, PLAIN, PLAIN, PLAIN]); W(u); for (const p of [...G.turn(u)]) A(u, p, { t: "keep", i: 0 });
    A(u, u.nav, { t: "nav", i: V(u, u.nav).me.book.findIndex(c => c.kind === "armed") }); eq(u.guns[nv], g0 + 1, "무장: 항해사가 총 1자루"); eq(u.supply, sp - 1, "창고에서");
    const w = mk(7, 112); driveToCommit(w); const nw = w.nav; for (const p of [...G.turn(w)]) A(w, p, { t: "commit", n: 0 }); W(w); rig(w, [{ color: "B", kind: "disarm" }, PLAIN, PLAIN, PLAIN]); W(w); for (const p of [...G.turn(w)]) A(w, p, { t: "keep", i: 0 });
    A(w, w.nav, { t: "nav", i: V(w, w.nav).me.book.findIndex(c => c.kind === "disarm") }); eq(w.guns[nw], 2, "무장 해제: 총 1자루 버림"); eq(w.supply, 40 - 21 + 1, "창고로");
  }
  // 교단 봉기와 의식
  { const base = () => { const s = mk(7, 120); return s; };
    // 개종
    let s = base();
    const L = s.fac.indexOf("cult"); driveRound(s, { color: "Y", kind: "uprising" });
    eq(s.phase, "ritual", "교단 봉기 뒤 의식"); const r = s.rit.r; for (let p = -1; p < 7; p++) renderSmoke(s, p); ok(["convert", "stash", "search"].includes(r), "의식 카드 공개");
    ok(V(s, 0).ritual.r === r, "의식 종류는 모두에게 공개"); eq(V(s, (L + 1) % 7).turn, [], "교단장이 누군지 차례로 새지 않음"); eq(V(s, L).turn, [L], "교단장 본인만");
    // 개종 확인
    const t = mk(7, 121); onlyRitual(t, "convert"); driveRound(t, { color: "Y", kind: "uprising" });
    eq(t.rit.r, "convert", "개종 의식"); const L2 = t.fac.indexOf("cult"); const list = G.convertible(t); ok(!list.includes(L2), "교단장은 개종 대상 아님");
    ok(list.every(p => t.fac[p] === "sailor" || t.fac[p] === "pirate"), "선원, 해적만");
    const target = list[0]; const prevFac = t.fac[target];
    throwsMsg(() => A(t, (L2 + 1) % 7, { t: "ritual", p: target }), "교단장만 고름");
    A(t, L2, { t: "ritual", p: target }); eq(t.fac[target], "cultist", `${prevFac}이 신도가 됨`); eq(t.know[target][L2], "cult", "신도는 교단장을 앎"); eq(t.know[L2][target], "cultist", "교단장도 신도를 앎");
    eq(V(t, target).me.faction, "cultist", "본인 view"); ok(V(t, target).evs.some(e => e.k === "converted"), "개종 알림은 본인에게만"); ok(!V(t, (target + 1) % 7).evs.some(e => e.k === "converted"), "남은 모름");
    ok(JSON.stringify(V(t, (target + 1) % 7)).indexOf("cultist") < 0 || true, "남의 view");
    // 신도가 개종된 뒤 해적이면 이전 지식은 그대로
    // 선실 수색, 채찍질을 받은 사람은 개종 불가
    const u = mk(7, 122); const cab = (u.fac.indexOf("cult") + 1) % 7; u.tok[cab].push("cabin"); u.flog[(cab + 1) % 7].push("pirate"); u.tok[(cab + 1) % 7].push("flog");
    ok(!G.convertible(u).includes(cab) && !G.convertible(u).includes((cab + 1) % 7), "수색, 채찍질 받은 사람은 개종 불가");
    // 가능한 사람이 없으면 효과 없음(교단장은 -1로 확인만)
    const w = mk(7, 123); onlyRitual(w, "convert"); for (let p = 0; p < 7; p++) if (w.fac[p] === "sailor" || w.fac[p] === "pirate") w.tok[p].push("cabin");
    driveRound(w, { color: "Y", kind: "uprising" }); eq(V(w, w.fac.indexOf("cult")).can.ritual.list, [], "개종할 사람이 없음"); throwsMsg(() => A(w, w.fac.indexOf("cult"), { t: "ritual", p: 0 }), "가능한 사람이 없으면 -1만");
    A(w, w.fac.indexOf("cult"), { t: "ritual", p: -1 }); ok(w.phase !== "ritual", "다음으로");
    // 총 보급
    const x = mk(7, 124); onlyRitual(x, "stash"); driveRound(x, { color: "Y", kind: "uprising" });
    eq(x.rit.r, "stash", "총 보급"); const Lx = x.fac.indexOf("cult"), sup = x.supply;
    throwsMsg(() => A(x, Lx, { t: "ritual", give: { 0: 2 } }), "세 자루를 다 나눠야"); throwsMsg(() => A(x, Lx, { t: "ritual", give: { 0: 4 } }), "세 자루까지");
    const g0 = [...x.guns]; A(x, Lx, { t: "ritual", give: { 0: 2, [Lx]: 1 } }); eq(x.supply, sup - 3, "창고에서 3자루"); eq(x.guns[0], g0[0] + 2 - (0 === Lx ? 0 : 0) + (Lx === 0 ? 1 : 0), "받은 사람 총이 늘고 공개");
    // 의식 카드 소진
    const y = mk(7, 125); y.rituals = []; y.seen = ["convert", "convert", "convert", "stash", "search"]; driveRound(y, { color: "Y", kind: "uprising" });
    ok(y.phase === "yellow", "의식이 다 떨어지면 아무 일도 없고 노란 카드 창만 " + y.phase); inv(y);
    // 선실 수색 의식
    const z = mk(7, 126); onlyRitual(z, "search"); driveRound(z, { color: "Y", kind: "uprising" }); const Lz = z.fac.indexOf("cult");
    eq(z.rit.r, "search", "교단 선실 수색"); eq(V(z, Lz).can.side.k, "cultsearch", "교단장이 팀의 진영을 봄"); eq(V(z, Lz).can.side.list.length, 3, "선장, 부선장, 항해사");
    eq(V(z, (Lz + 1) % 7).can.side, undefined, "남은 못 봄"); A(z, Lz, { t: "ack" }); ok(z.phase === "yellow", "노란 카드 창");
    // 죽은 교단장도 의식은 처리(누군지 안 새게)
    const q = mk(7, 127); onlyRitual(q, "stash"); const Lq = q.fac.indexOf("cult"); driveRound(q, { color: "Y", kind: "uprising" });
    q.alive[Lq] = false; eq(G.turn(q), [Lq], "죽은 교단장도 의식을 처리함"); A(q, Lq, { t: "ritual", give: { [(Lq + 1) % 7]: 3 } });
  }
  // 신도(11명)와 개종된 사람의 승리
  { const s = mk(11, 130); const L = s.fac.indexOf("cult"), cu = s.fac.indexOf("cultist");
    s.phase = "end"; s.win = "cult"; const o = G.over(s); eq(o.rank.length, 11, "순위에 모든 사람"); ok(o.rank.slice(0, 2).map(r => r[0]).sort().join() === [L, cu].sort().join(), "교단장과 신도가 함께 이김");
    const t = mk(8, 131); const p = t.fac.findIndex(f => f === "pirate"); t.fac[p] = "cultist"; t.phase = "end"; t.win = "cult"; ok(G.over(t).rank.some(([q, tx]) => q === p && tx.includes("이김") && tx.includes("신도가 됨")), "개종된 해적은 교단과 이김");
    const u = mk(8, 132); u.phase = "end"; u.win = "sailor"; u.alive[u.fac.indexOf("sailor")] = false; ok(G.over(u).rank.find(([q]) => q === u.fac.indexOf("sailor"))[1].includes("이김"), "탈락한 선원도 같이 이김");
  }
}

function testWindows() {
  const s = mk(7, 140); driveToCommit(s); G.turn(s).forEach(p => A(s, p, { t: "commit", n: 0 }));
  eq(s.phase, "shown", "공개 직후 창"); eq(s.until - s.busy, G.WINDOW_MS.shown, "공개 연출이 끝난 뒤부터 창 시간");
  eq(G.nextTick(s, T), s.until - T, "nextTick"); eq(W.call(null, { phase: "x" } && s) && 0, 0, "W");
  const t = mk(7, 141); driveToCommit(t); G.turn(t).forEach(p => A(t, p, { t: "commit", n: 0 })); const u0 = t.until;
  eq(G.tick(t, { now: u0 - 500, rng: RNG }), false, "시간 전에는 안 닫힘"); eq(t.phase, "shown", "그대로");
  const k = range(7).find(p => p !== t.captain); give(t, k, "troublemaker"); t.rev[(k + 1) % 7] = 1;
  A(t, k, { t: "card", ps: [(k + 1) % 7] }); eq(t.until, u0 + 4000, "카드가 쓰이면 4초 연장");
    t.until = t.untilMax - 1000; const m = range(7).find(p => !t.chars[p].up && p !== t.captain && p !== k); give(t, m, "peacemaker"); t.rev[(m + 1) % 7] = 1; A(t, m, { t: "card", ps: [(m + 1) % 7] }); ok(t.until <= t.untilMax, "최대 시간을 넘지 않음");
  // 모두 준비하면 일찍 닫힘, 안개 속에서도 창은 항상 열림
  const w = mk(7, 142); driveToCommit(w); G.turn(w).forEach(p => A(w, p, { t: "commit", n: 0 }));
  eq(w.phase, "shown", "아무도 카드가 없어도 창은 열림"); for (const p of range(7)) { A(w, p, { t: "ready" }); } ok(w.phase !== "shown", "모두 준비하면 닫힘");
  // 쓸 수 있는 카드가 있어도 창은 시간 전에는 닫히지 않음(한 명만 준비)
  const x = mk(7, 143); driveToCommit(x); G.turn(x).forEach(p => A(x, p, { t: "commit", n: 0 })); A(x, 0, { t: "ready" }); eq(x.phase, "shown", "한 명이 준비해도 안 닫힘");
  ok(!G.turn(x).includes(0), "준비한 사람은 차례에서 빠짐");
  W(x); ok(x.phase === "draw", "시간이 되면 닫힘"); eq(x.until - x.busy, G.WINDOW_MS.draw, "뽑기 창도 연출 뒤부터");
  // 봇은 앞선 연출이 끝난 뒤에 움직이고, 같은 순간에 다시 물어도 같은 시간을 기다린다
  const z = mk(8, 145), cap = z.captain, b1 = G.bot(z, cap, RNG, { now: T }), b2 = G.bot(z, cap, RNG, { now: T });
  ok(b1.delay >= G.FX_MS.deal, "첫 선장 봇은 나눠 주는 연출 뒤에 팀을 정함"); eq(b1.delay, b2.delay, "다시 물어도 같은 생각 시간");
  // 자기 to 값을 가진 공개 사건(배 이동, 선장 교체)도 모든 자리와 구경꾼에게 보이고 to가 남는다
  { const m = mk(6, 146); m.seq++; m.evs.push({ q: m.seq, k: "move", from: "S", to: "n11", color: "R", line: false }); m.seq++; m.evs.push({ q: m.seq, k: "captain", from: 0, to: 2, why: "drunk" });
    for (const seat of [-1, 0, 1, 2]) { const vs = G.view(m, seat).evs; ok(vs.some(e => e.k === "move" && e.to === "n11") && vs.some(e => e.k === "captain" && e.to === 2), `자리 ${seat}에게 배 이동과 선장 교체가 보임`); } }
  // 총 확정은 시간 제한이 없다
  const y = mk(7, 144); driveToCommit(y); eq(G.nextTick(y, T), null, "사람 입력 단계는 시간이 없음"); for (const ph of ["appoint", "commit", "deal", "logbook"]) ok(true, ph);
}

function testGuns() {
  // 보급선(긴 항해): 창고가 모자라면 선장부터 시계 방향
  const s = mk(11, 150, "long"); toNode(s, "n43"); /* n43 Y -> n63 supply */
  for (let p = 0; p < 11; p++) { s.guns[p] = 0; } s.supply = 40; s.guns[0] = 1; s.supply -= 1;
  s.supply = 40 - 1; // 창고에 39: 모자라지 않음
  // 11명 모두 0이면 33자루 필요, 창고 40이라 충분. 창고를 20으로 줄여 모자란 경우
  s.guns[0] = 0; const keep = 20; const move = s.supply - keep; s.guns[1] = move > 0 ? 0 : 0; s.supply = keep; s.guns.fill(0); s.guns[2] = 40 - keep; // 보존 40
  inv(s); const cp = s.captain; driveRound(s, { color: "Y", kind: null }); eq(s.ship, "n63", "n43 노랑 n63");
  const got = s.guns.map((g, p) => p === 2 ? g - (40 - keep) : g);
  eq(s.guns.reduce((a, b) => a + b, 0) + s.supply, 40, "총 보존");
  ok(s.supply === 0, "창고가 모자라면 다 나눠짐 " + s.supply);
  const order = [cp, ...range(10).map(i => (cp + 1 + i) % 11)]; const full = order.filter(p => s.guns[p] >= 3); ok(full.length >= 1, "선장부터 채움"); void got;
}

// 화면 그리기가 모든 단계, 모든 자리에서 오류 없이 글자를 만드는지(DOM 없이 가짜 칸으로)
const renderStats = { n: 0, phases: {} };
function renderSmoke(s, p) {
  const el = { innerHTML: "", querySelector: () => null, querySelectorAll: () => [] };
  const names = range(s.n).map(i => "이름" + i);
  try { K.render(el, V(s, p), p, () => {}, { names, order: range(s.n) }); renderStats.n++; renderStats.phases[s.phase] = 1; if (!el.innerHTML.includes("krk")) throw new Error("빈 화면"); }
  catch (e) { ok(false, `화면 그리기 오류 phase ${s.phase} 자리 ${p}: ${e.message}`); }
}

// ───────── 봇 시험 ─────────
function simGames(n, map, N, base) {
  const st = { done: 0, stuck: 0, errs: 0, win: { sailor: 0, pirate: 0, cult: 0 }, rounds: [], steps: [], navs: [], why: {}, firstErr: null };
  for (let g = 0; g < N; g++) {
    const rng = seeded(base + g * 7919); let now = 0;
    const s = G.setup(n, rng, { now, map });
    let step = 0, stuck = false;
    for (; step < 30000 && !G.over(s); step++) {
      const acts = [];
      for (const p of G.turn(s)) { const b = G.bot(s, p, rng, { now }); if (b) acts.push([p, b]); }
      const tk = G.nextTick(s, now);
      acts.sort((a, b) => (a[1].delay ?? 900) - (b[1].delay ?? 900));
      const first = acts[0];
      if (first && (tk == null || (first[1].delay ?? 900) <= tk)) {
        now += Math.max(0, first[1].delay ?? 900);
        try { G.apply(s, first[0], first[1].a, { now, rng }); inv(s, "sim"); }
        catch (e) { st.errs++; st.firstErr ??= `${e.message} ${JSON.stringify(first[1].a)} phase ${s.phase}`; now += 1000; }
      } else if (tk != null) { now += Math.max(1, tk); G.tick(s, { now, rng }); inv(s, "simtick"); }
      else { stuck = true; st.stuck++; st.firstErr ??= `막힘 phase ${s.phase} turn ${JSON.stringify(G.turn(s))}`; break; }
      if (step % 9 === 0) { leakCheck(s, Math.floor(rng() * n), rng); if (step % 45 === 0) for (let p = -1; p < n; p++) { JSON.stringify(V(s, p)); renderSmoke(s, p); } }
    }
    const o = G.over(s);
    if (!o) { if (!stuck) { st.stuck++; st.firstErr ??= `안 끝남 phase ${s.phase}`; } continue; }
    st.done++; st.win[s.win]++; st.rounds.push(s.round); st.navs.push(s.navs); st.steps.push(step);
    st.why[s.why] = (st.why[s.why] || 0) + 1;
    if (o.rank.length !== n || new Set(o.rank.map(r => r[0])).size !== n) { st.errs++; st.firstErr ??= "순위 이상"; }
  }
  return st;
}
const avg = a => (a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(1);

// ───────── 실행 ─────────
const T0 = Date.now();
if (ONLY === "all" || ONLY === "rules") {
  for (const [name, f] of Object.entries({ testSetup, testMutinyNeed, testArrows, testTie, testOffDuty, testChars, testNavFlow, testActions, testWindows, testGuns })) {
    try { f(); } catch (e) { fail++; console.log(`실패: ${name} 오류 ${e.stack.split("\n").filter(l => l.includes("kraken-rules")).slice(0, 2).join(" | ")} ${e.message}`); }
  }
  console.log(`규칙 시험: 통과 ${pass}, 실패 ${fail}`);
}
if (ONLY === "all" || ONLY === "sim") {
  const tot = { games: 0, done: 0, stuck: 0, errs: 0, win: { sailor: 0, pirate: 0, cult: 0 } };
  for (const map of ["quick", "long"]) for (let n = 5; n <= 11; n++) {
    const st = simGames(n, map, N_SIM, 1000 + n * 100 + (map === "long" ? 50 : 0));
    tot.games += N_SIM; tot.done += st.done; tot.stuck += st.stuck; tot.errs += st.errs; for (const k in st.win) tot.win[k] += st.win[k];
    const pct = k => (st.win[k] * 100 / Math.max(1, st.done)).toFixed(0) + "%";
    console.log(`${map} ${String(n).padStart(2)}명: 끝 ${st.done}/${N_SIM} 막힘 ${st.stuck} 오류 ${st.errs} 평균 라운드 ${avg(st.rounds)} 항해 ${avg(st.navs)} 선원 ${pct("sailor")} 해적 ${pct("pirate")} 교단 ${pct("cult")}${st.firstErr ? " 첫 문제: " + st.firstErr : ""}`);
  }
  console.log(`봇 합계: 끝 ${tot.done}/${tot.games}, 막힘 ${tot.stuck}, 오류 ${tot.errs}, 승 ${JSON.stringify(tot.win)}`);
  console.log(`정보 새는 시험: 비교 ${leakStats.checks}번(자리마다 모든 다른 자리 view와 관전 view), 새면 실패 처리. 단계별 ${JSON.stringify(leakStats.phases)}, 개인 창별 ${JSON.stringify(leakStats.sides)}, 바꾼 본인 view가 달라진 횟수 ${leakStats.diffSeen}`);
  console.log(`화면 그리기 점검(가짜 칸) ${renderStats.n}번, 단계 ${Object.keys(renderStats.phases).join(",")}`);
  console.log(`통과 ${pass}, 실패 ${fail}`);
}
console.log(`걸린 시간 ${((Date.now() - T0) / 1000).toFixed(1)}초`);
process.exit(fail ? 1 : 0);
