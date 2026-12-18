// 한밤의 치즈 도둑 — 도둑 한 명이 밤에 치즈를 훔치고, 잠꾸러기들은 낮에 말로 의논해 도둑을 가리키는 짧은 정체 추리 게임 (4~8명)
// 밤은 1번부터 6번까지 차례로 불러요. 내 주사위 눈이 불릴 때만 눈을 뜨고, 그때 본 것만 알아요.
// 숨은 정보(남의 역할, 주사위, 밤에 못 본 것)는 view에서 끝나기 전까지 내보내지 않는다.
import { esc, shuffle, pick, SEAT, jo, rim, dieHTML, spinDice } from "../lib.js";

const LOOK_MS = 25000;       // 역할 카드와 주사위를 확인하는 시간
const NIGHT_STEP_MS = 4500;  // 번호 하나를 부르는 시간. 그 번호를 가진 사람이 없어도 똑같이 걸려야 누가 깼는지 시간으로 새지 않는다
const DAY_MS = 3 * 60 * 1000; // 낮 토론 시간
const VOTE_MS = 30000;
const DIE_FACES = 6;
const PHASE_MS = { look: LOOK_MS, night: NIGHT_STEP_MS, day: DAY_MS, vote: VOTE_MS };
const ALLY_MIN_PLAYERS = 5;     // 도둑이 같이 눈 뜬 사람을 한패로 고를 수 있는 인원
const TWO_ALLY_MIN_PLAYERS = 7; // 한패를 둘까지 고를 수 있는 인원
const TROLL_MIN_PLAYERS = 6;

const ROLE_NAME = { sleeper: "잠꾸러기", thief: "도둑", troll: "트롤", ally: "도둑의 한패" };
const GOAL = {
  sleeper: "치즈를 훔친 도둑을 찾아요",
  thief: "치즈를 훔쳤어요. 들키지 않게 해요",
  ally: "도둑의 한패예요. 도둑이 걸리지 않게 도와요",
  troll: "도둑인 척해서 가장 많은 표를 받아요"
};

const seats = s => [...Array(s.n).keys()];
const maxAllies = n => n >= TWO_ALLY_MIN_PLAYERS ? 2 : n >= ALLY_MIN_PLAYERS ? 1 : 0;
const isAlly = (s, p) => s.role[p] === "sleeper" && s.allies.includes(p); // 한패로 뽑혀도 트롤은 트롤 그대로
const roleOf = (s, p) => isAlly(s, p) ? "ally" : s.role[p];
const teamOf = (s, p) => s.role[p] === "thief" || isAlly(s, p) ? "thief" : s.role[p] === "troll" ? "troll" : "sleepers";
const everyone = (s, set) => Object.keys(set).length >= s.n;
const validSeat = (s, p) => Number.isInteger(p) && p >= 0 && p < s.n;

// ───────── 밤 ─────────
function nextStep(s, now) {
  for (const k of Object.values(s.know)) if (k.rec === "wait") { k.rec = "done"; k.allies = []; } // 고르지 않고 지나가면 한패 없음
  s.pend = {};
  if (s.step >= DIE_FACES) { s.phase = "day"; s.ready = {}; s.deadline = now + DAY_MS; return; }
  s.step++; s.deadline = now + NIGHT_STEP_MS;
  const woke = seats(s).filter(p => s.die[p] === s.step);
  const thief = woke.find(p => s.role[p] === "thief") ?? null;
  const cheeseBefore = s.cheese;
  if (thief != null) s.cheese = false;
  for (const p of woke) {
    const co = woke.filter(q => q !== p);
    s.know[p] = { step: s.step, die: s.step, co, cheese: thief != null ? "taken" : cheeseBefore ? "here" : "gone", taker: thief, peek: null, rec: null, allies: [] };
    if (thief == null && co.length === 0) s.pend[p] = "peek";
  }
  if (thief != null && woke.length > 1 && maxAllies(s.n) > 0) {
    s.pend[thief] = "recruit";
    for (const p of woke) { s.know[p].rec = "wait"; s.know[p].allies = null; }
  }
}
function startNight(s, now) { s.phase = "night"; s.step = 0; s.ready = {}; nextStep(s, now); }
function startVote(s, now) { s.phase = "vote"; s.deadline = now + VOTE_MS; s.votes = {}; }

function decideRecruit(s, thief, ps) {
  s.allies = ps;
  for (const p of [thief, ...s.know[thief].co]) { s.know[p].allies = ps; s.know[p].rec = "done"; }
}

function nightAction(s, seat, a) {
  const kind = s.pend[seat];
  if (!kind) throw new Error("지금은 내가 할 일이 없어요");
  const know = s.know[seat];
  if (a.t === "skip") { if (kind === "recruit") decideRecruit(s, seat, []); delete s.pend[seat]; return; }
  if (kind === "peek" && a.t === "peek") {
    if (!validSeat(s, a.p) || a.p === seat) throw new Error("다른 사람 한 명을 골라요");
    know.peek = { p: a.p, die: s.die[a.p] }; delete s.pend[seat]; return;
  }
  if (kind === "recruit" && a.t === "recruit") {
    const ps = [...new Set(a.ps ?? [])];
    if (!ps.length || ps.length > maxAllies(s.n) || ps.some(p => !know.co.includes(p))) throw new Error(`같이 눈 뜬 사람 중 ${maxAllies(s.n)}명까지 골라요`);
    decideRecruit(s, seat, ps); delete s.pend[seat]; return;
  }
  throw new Error("지금은 할 수 없어요");
}

// ───────── 투표 결과 ─────────
function resolve(s) {
  s.tally = Array(s.n).fill(0);
  for (const p of Object.values(s.votes)) s.tally[p]++;
  const most = Math.max(...s.tally);
  s.top = most > 0 ? seats(s).filter(p => s.tally[p] === most) : [];
  // 공동 최다 득표에 도둑이 끼어 있으면 도둑을 잡은 것으로 본다. 트롤은 혼자 최다 득표일 때만 이긴다
  const soloTop = s.top.length === 1 ? s.top[0] : null;
  if (s.top.some(p => s.role[p] === "thief")) { s.win = "sleepers"; s.why = s.top.length > 1 ? "도둑이 가장 많은 표를 받은 사람 중에 있어요" : "도둑이 가장 많은 표를 받았어요"; }
  else if (soloTop != null && s.role[soloTop] === "troll") { s.win = "troll"; s.why = "트롤이 가장 많은 표를 받았어요"; }
  else { s.win = "thief"; s.why = s.top.length ? "도둑이 아닌 사람이 가장 많은 표를 받았어요" : "아무도 투표하지 않았어요"; }
  s.phase = "end"; s.deadline = null;
}

export default {
  id: "cheese", name: "한밤의 치즈 도둑", color: "#8b5cf0", min: 4, max: 8, time: "10분", solo: 5,
  sub: "밤새 치즈가 사라졌어요. 눈 뜬 때 본 것만 믿고 말로 도둑을 가려내요",

  setup(n, rng, ctx) {
    const role = Array(n).fill("sleeper");
    const thief = Math.floor(rng() * n);
    role[thief] = "thief";
    if (n >= TROLL_MIN_PLAYERS) role[pick(seats({ n }).filter(p => p !== thief), rng)] = "troll";
    return {
      n, phase: "look", role, die: Array.from({ length: n }, () => 1 + Math.floor(rng() * DIE_FACES)),
      ready: {}, step: 0, cheese: true, know: {}, pend: {}, allies: [], votes: {}, tally: [], top: [],
      deadline: ctx.now + LOOK_MS, gid: Math.floor(rng() * 1e9), win: null, why: "", scapegoat: Math.floor(rng() * n)
    };
  },

  view(s, seat) {
    const mine = seat >= 0 && seat < s.n, end = s.phase === "end";
    return {
      n: s.n, gid: s.gid, phase: s.phase, step: s.step, deadline: s.deadline, span: PHASE_MS[s.phase] ?? 0, troll: s.n >= TROLL_MIN_PLAYERS, maxAllies: maxAllies(s.n),
      ready: Object.keys(s.ready).map(Number), voted: Object.keys(s.votes).map(Number),
      me: mine ? { role: roleOf(s, seat), die: s.die[seat] } : null,
      know: mine && s.know[seat] ? JSON.parse(JSON.stringify(s.know[seat])) : null,
      act: mine ? s.pend[seat] ?? null : null,
      // 밤에는 내가 할 일이 있을 때 나만 차례. 남의 차례를 보이면 누가 혼자 깼는지 새 버린다
      turn: s.phase === "night" ? (mine && s.pend[seat] ? [seat] : []) : this.turn(s),
      reveal: end ? { role: seats(s).map(p => roleOf(s, p)), die: s.die, votes: s.votes, tally: s.tally, top: s.top, win: s.win, why: s.why, thief: s.role.indexOf("thief") } : null
    };
  },

  turn(s) {
    switch (s.phase) {
      case "look": case "day": return seats(s).filter(p => !(p in s.ready));
      case "night": return Object.keys(s.pend).map(Number);
      case "vote": return seats(s).filter(p => !(p in s.votes));
    }
    return [];
  },

  apply(s, seat, a, ctx) {
    if (s.phase === "end") throw new Error("판이 끝났어요");
    if (!validSeat(s, seat)) throw new Error("구경하는 중이라 할 수 없어요");
    switch (s.phase) {
      case "look":
        if (a.t !== "ready") throw new Error("역할과 주사위를 확인하고 '봤어요'를 눌러요");
        s.ready[seat] = true;
        if (everyone(s, s.ready)) startNight(s, ctx.now);
        return;
      case "night": return nightAction(s, seat, a);
      case "day":
        if (a.t !== "ready") throw new Error("말로 의논하는 중이에요");
        s.ready[seat] = true;
        if (everyone(s, s.ready)) startVote(s, ctx.now);
        return;
      case "vote":
        if (a.t !== "vote") throw new Error("도둑이라고 생각하는 사람을 골라요");
        if (seat in s.votes) throw new Error("이미 투표했어요");
        if (!validSeat(s, a.p) || a.p === seat) throw new Error("나 말고 다른 사람을 골라요");
        s.votes[seat] = a.p;
        if (everyone(s, s.votes)) resolve(s);
        return;
    }
  },

  nextTick(s, now) { return s.phase === "end" || s.deadline == null ? null : s.deadline - now; },

  tick(s, ctx) {
    if (s.phase === "end" || ctx.now < s.deadline) return false;
    switch (s.phase) {
      case "look": startNight(s, ctx.now); break;
      case "night": nextStep(s, ctx.now); break;
      case "day": startVote(s, ctx.now); break;
      case "vote": resolve(s); break;
    }
    return true;
  },

  over(s) {
    if (s.phase !== "end") return null;
    const won = p => teamOf(s, p) === s.win;
    const order = seats(s).sort((a, b) => won(b) - won(a));
    const winner = { sleepers: "잠꾸러기", thief: "도둑", troll: "트롤" }[s.win];
    return {
      text: `${winner} 승리 (${s.why})`,
      rank: order.map(p => [p, `${ROLE_NAME[roleOf(s, p)]}, ${won(p) ? "이김" : "짐"}${s.tally[p] ? `, ${s.tally[p]}표` : ""}`])
    };
  },

  // 봇은 말을 못 하니 토론은 금방 끝내고, 밤에 얻은 정보로만 추리한다
  bot(s, seat, rng) {
    switch (s.phase) {
      case "look": return { delay: 500 + rng() * 900, a: { t: "ready" } };
      case "day": return { delay: 1500 + rng() * 3500, a: { t: "ready" } };
      case "night": {
        const kind = s.pend[seat];
        if (kind === "peek") return { delay: 900 + rng() * 1500, a: { t: "peek", p: pick(seats(s).filter(p => p !== seat), rng) } };
        if (kind === "recruit") {
          const co = shuffle([...s.know[seat].co], rng).slice(0, maxAllies(s.n));
          return { delay: 900 + rng() * 1500, a: rng() < .75 ? { t: "recruit", ps: co } : { t: "skip" } };
        }
        return null;
      }
      case "vote": return { delay: 800 + rng() * 1500, a: { t: "vote", p: botVote(s, seat, rng) } };
    }
    return null;
  },

  css: true,
  render(el, v, me, send, ui) { render(el, v, me, send, ui, this); }
};

// 도둑 편은 모두 같은 사람에게 몰아서 표를 던진다(봇끼리 표가 흩어지면 도둑이 너무 쉽게 이겨서)
function scapegoat(s, seat) {
  for (let i = 0; i < s.n; i++) {
    const p = (s.scapegoat + i) % s.n;
    if (p !== seat && s.role[p] !== "thief" && !isAlly(s, p)) return p;
  }
}
function botVote(s, seat, rng) {
  const others = seats(s).filter(p => p !== seat), role = roleOf(s, seat), k = s.know[seat];
  if (role === "thief" || role === "ally") return scapegoat(s, seat);
  if (role === "troll") return pick(others, rng);
  if (k?.taker != null) return k.taker; // 치즈 집는 걸 눈앞에서 봤다
  let cand = others;
  if (k) {
    cand = cand.filter(p => !k.co.includes(p)); // 같이 깬 사람은 치즈를 안 집었으니 도둑이 아니다
    if (k.peek) { // 내가 깼을 때 치즈가 있었다면 도둑 눈은 내 눈보다 크다. 없었다면 작다
      const { p, die } = k.peek;
      if (k.cheese === "here" ? die < k.die : die > k.die) cand = cand.filter(q => q !== p);
    }
  }
  return pick(cand.length ? cand : others, rng);
}

// ───────── 화면 ─────────
const UI = { key: "", sel: [], clock: 0, heart: 0, seenVoters: null };
const nameChip = (n, p) => `<b class="chn" style="--s:${SEAT[p]}">${esc(n[p])}</b>`;
const nameList = (n, ps) => ps.map(p => nameChip(n, p)).join(" ");
const HEART_BEFORE_END_MS = { day: 15000, vote: 8000 }; // 끝이 가까우면 타이머가 두근거린다
const RING_LENGTH = 2 * Math.PI * 10;

function knowLines(v, k, me, n) {
  const lines = [];
  lines.push(k.co.length ? `같이 눈 뜬 사람 ${nameList(n, k.co)}` : "혼자 눈을 떴어요");
  if (k.cheese === "here") lines.push("그때 치즈가 가운데 그대로 있었어요");
  else if (k.cheese === "gone") lines.push("그때 치즈는 이미 없었어요");
  else if (k.taker === me) lines.push("내가 치즈를 집었어요");
  else lines.push(`${nameChip(n, k.taker)}${jo(n[k.taker], "이/가")} 치즈를 집는 걸 봤어요`);
  if (k.peek) lines.push(`${nameChip(n, k.peek.p)}의 주사위 ${dieHTML(k.peek.die, "mini")}`);
  if (k.rec === "wait" && k.taker !== me) lines.push("도둑이 한패를 고르는 중이에요");
  if (k.rec === "done") {
    if (k.taker === me) lines.push(k.allies.length ? `내 한패 ${nameList(n, k.allies)}` : "한패를 고르지 않았어요");
    else if (k.allies.includes(me)) lines.push(v.me.role === "troll" ? "도둑이 나를 한패로 골랐지만 나는 트롤이에요" : "도둑이 나를 한패로 골랐어요");
    else lines.push(k.allies.length ? `도둑이 ${nameList(n, k.allies)}${jo(n[k.allies.at(-1)], "을/를")} 한패로 골랐어요` : "도둑이 한패를 고르지 않았어요");
  }
  return lines;
}

// ───────── 움직임 ─────────
// 연출은 transform과 opacity만 움직인다(타이머 링의 stroke-dashoffset만 예외).
// render가 자주 다시 불려 DOM이 새로 만들어지므로, 사건마다 처음 본 시각을 적어 두고 다시 그릴 때 그만큼 지난 자리에서 이어 재생한다.
// 그래야 같은 연출이 두 번 처음부터 돌지 않고, 끝난 연출은 CSS가 그리는 마지막 모습 그대로 둔다.
const EASE = { out: "cubic-bezier(.2,.8,.2,1)", in: "cubic-bezier(.55,0,.9,.45)", pop: "cubic-bezier(.3,1.6,.5,1)", soft: "cubic-bezier(.4,0,.2,1)" };
const FX = new Map();
const FX_KEEP = 400;
const REDUCED_MS = 140;
const seenAt = ev => { if (!FX.has(ev)) { if (FX.size > FX_KEEP) FX.clear(); FX.set(ev, performance.now()); } return FX.get(ev); };
const isReduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const sinceMs = ev => performance.now() - seenAt(ev);

// target: 선택자 또는 요소 목록. frames에는 keyframe마다 offset, easing을 직접 넣는다
function fx(root, target, ev, frames, { dur, delay = 0, stagger = 0, fill = "backwards", iterations = 1 }) {
  const els = typeof target === "string" ? [...root.querySelectorAll(target)] : [].concat(target || []).filter(Boolean);
  const t = sinceMs(ev), reduced = isReduced();
  els.forEach((e, i) => {
    const d = delay + i * stagger;
    if (!reduced && t >= d + dur && iterations === 1) return;
    const a = reduced ? e.animate([frames[0], frames.at(-1)], { duration: REDUCED_MS, easing: EASE.out, fill }) : e.animate(frames, { duration: dur, delay: d, fill, iterations });
    if (!reduced) a.currentTime = t;
  });
}
const centerIn = (e, root) => { const r = e.getBoundingClientRect(), o = root.getBoundingClientRect(); return [r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top]; };
const cupOf = (root, p, me) => p === me ? root.querySelector(".chmycupw") : root.querySelector(`.rim .tseat[data-p="${p}"] .chcupw`);

const LIFT = "translate(-12px, -13px) rotate(-26deg)"; // 들린 컵(.lifted)의 CSS와 같은 값
const tf = (x = 0, y = 0, r = 0, sx = 1, sy = sx) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${sx}, ${sy})`;

// 컵 굴리기: 높이 든 채 예비 동작으로 살짝 내려앉았다가 좌우로 크게 흔들고, 탁 엎어 찌그러졌다 튀고, 틈을 벌려 내 주사위만 잠깐 보여 준다
const BIG_CUP_ROLL = [
  { transform: tf(0, -58), offset: 0 },
  { transform: tf(0, -47), offset: .07, easing: EASE.out },
  { transform: tf(-16, -64, -15), offset: .15 }, { transform: tf(16, -60, 13), offset: .23 }, { transform: tf(-13, -63, -10), offset: .31 },
  { transform: tf(11, -58, 8), offset: .39 }, { transform: tf(-5, -62, -3), offset: .46 }, { transform: tf(0, -60), offset: .52, easing: EASE.in },
  { transform: tf(0, 0, 0, 1.05, .93), offset: .60, easing: EASE.out },
  { transform: tf(0, -5, 0, .98, 1.03), offset: .65 }, { transform: tf(0, 0), offset: .70, easing: EASE.out },
  { transform: tf(-27, -15, -22), offset: .78 }, { transform: tf(-27, -15, -22), offset: .90, easing: EASE.in },
  { transform: tf(0, 2, 0, 1.02, .97), offset: .96 }, { transform: tf(0, 0), offset: 1 }
];
const SMALL_CUP_ROLL = [
  { transform: tf(0, -12), offset: 0 }, { transform: tf(0, -7), offset: .12, easing: EASE.out },
  { transform: tf(-4, -14, -14), offset: .25 }, { transform: tf(4, -12, 12), offset: .4 }, { transform: tf(-3, -13, -8), offset: .55 },
  { transform: tf(0, -12), offset: .68, easing: EASE.in }, { transform: tf(0, 0, 0, 1.07, .9), offset: .8, easing: EASE.out },
  { transform: tf(0, -2), offset: .9 }, { transform: tf(0, 0), offset: 1 }
];
const WOBBLE = [ // 내 번호가 불릴 때 컵이 깨우는 신호
  { transform: tf(0, 0), offset: 0 }, { transform: tf(0, -5, -2), offset: .12, easing: EASE.out },
  { transform: tf(0, -3, -17), offset: .3 }, { transform: tf(0, -2, 14), offset: .48 }, { transform: tf(0, -1, -9), offset: .64 }, { transform: tf(0, 0, 5), offset: .8 }, { transform: tf(0, 0), offset: 1 }
];

function playMotion(el, root, v, me, ctx) {
  const { P, K, rv, g, awake, sawCheese } = ctx;

  if (P === "look") {
    const ev = `${g}:roll`;
    fx(root, ".chbigcup", ev, BIG_CUP_ROLL, { dur: 1600 });
    fx(root, ".chbigsh", ev, [{ transform: "scale(.55)", opacity: .25, offset: 0 }, { transform: "scale(.5)", opacity: .2, offset: .52 }, { transform: "scale(1.1, 1)", opacity: .6, offset: .6 }, { transform: "scale(1)", opacity: .5, offset: .7 }, { transform: "scale(.7)", opacity: .3, offset: .78 }, { transform: "scale(.7)", opacity: .3, offset: .9 }, { transform: "scale(1)", opacity: .5, offset: 1 }], { dur: 1600 });
    fx(root, ".chbigdie", ev, [{ transform: tf(0, 0, 0), offset: 0 }, { transform: tf(-3, -9, 80), offset: .15, easing: EASE.out }, { transform: tf(5, -2, 210), offset: .3 }, { transform: tf(-4, -6, 300), offset: .42 }, { transform: tf(0, 0, 360), offset: .52 }, { transform: tf(0, 0, 360), offset: 1 }], { dur: 1600 });
    fx(root, ".chmydie", ev, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: .74 }, { opacity: 1, offset: .9 }, { opacity: 1, offset: 1 }], { dur: 1600 });
    fx(root, ".rim .chcup", ev, SMALL_CUP_ROLL, { dur: 1000, stagger: 60 });
    fx(root, ".rim .chsh", ev, [{ transform: "scale(.6)", opacity: .2, offset: 0 }, { transform: "scale(.6)", opacity: .2, offset: .68 }, { transform: "scale(1.1,1)", opacity: .55, offset: .8 }, { transform: "scale(1)", opacity: .45, offset: 1 }], { dur: 1000, stagger: 60 });
  }

  if (P === "night") {
    fx(root, ".chdark", `${g}:dark`, [{ opacity: 0 }, { opacity: 1 }], { dur: 450 });
    const ev = `${g}:n${v.step}`;
    fx(root, ".chfold.old", ev, [{ transform: "rotateX(0deg)", opacity: 1, offset: 0 }, { transform: "rotateX(-88deg)", opacity: 1, offset: .99, easing: EASE.in }, { transform: "rotateX(-90deg)", opacity: 0, offset: 1 }], { dur: 200 });
    fx(root, ".chfold.new", ev, [{ transform: "rotateX(90deg)", offset: 0 }, { transform: "rotateX(-9deg)", offset: .55, easing: EASE.out }, { transform: "rotateX(3deg)", offset: .8 }, { transform: "rotateX(0deg)", offset: 1 }], { dur: 380, delay: 200 });
    fx(root, ".chpip.now", ev, [{ transform: "scale(0)", offset: 0 }, { transform: "scale(1.5)", offset: .6, easing: EASE.out }, { transform: "scale(1)", offset: 1 }], { dur: 360, delay: 380 });
    if (awake) {
      const wake = `${ev}:wake`;
      fx(root, ".chspot", wake, [{ transform: "scale(.7)", opacity: 0, offset: 0 }, { transform: "scale(1.1)", opacity: 1, offset: .6, easing: EASE.out }, { transform: "scale(1)", opacity: 1, offset: 1 }], { dur: 480, delay: 250 });
      fx(root, ".chmycupw", wake, WOBBLE, { dur: 900, delay: 350 });
      fx(root, ".lit .cheyes u, .chmycupw .cheyes u", wake, [{ transform: "scaleY(0)", offset: 0 }, { transform: "scaleY(1.3)", offset: .55, easing: EASE.out }, { transform: "scaleY(.85)", offset: .8 }, { transform: "scaleY(1)", offset: 1 }], { dur: 380, delay: 450, stagger: 40 });
    }
    if (awake && K.cheese === "taken") stealMotion(root, K, me, `${ev}:steal`);
  }

  if (P === "day") {
    fx(root, ".chdark", `${g}:dawn`, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: .15 }, { opacity: 0, offset: 1, easing: EASE.soft }], { dur: 900 });
    fx(root, ".chsun", `${g}:dawn`, [{ transform: "translateX(-130%)", opacity: 0, offset: 0 }, { transform: "translateX(-20%)", opacity: 1, offset: .45, easing: EASE.out }, { transform: "translateX(110%)", opacity: 0, offset: 1 }], { dur: 1200, delay: 120, stagger: 90 });
    if (sawCheese) fx(root, ".chcheese", `${g}:vanish`, [{ opacity: 1, transform: tf(0, 0, 0, 1), offset: 0 }, { opacity: 1, transform: tf(0, -8, -4, 1.06), offset: .3, easing: EASE.in }, { opacity: 0, transform: tf(0, -14, -10, .7), offset: 1 }], { dur: 480, delay: 350 });
  }

  if (K?.peek) {
    const pk = `${g}:pk${K.peek.p}:${v.step}`, seat = cupOf(root, K.peek.p, me);
    fx(root, seat?.querySelector(".chcup"), pk, [{ transform: tf(), offset: 0 }, { transform: tf(-13, -15, -30), offset: .2, easing: EASE.out }, { transform: tf(-12, -13, -26), offset: .26 }, { transform: tf(-12, -13, -26), offset: .72, easing: EASE.in }, { transform: tf(0, 2, 0, 1.02, .96), offset: .92 }, { transform: tf(), offset: 1 }], { dur: 1300 });
    fx(root, seat?.querySelector(".chpeekdie"), pk, [{ opacity: 0, transform: tf(0, 2, 0, .8), offset: 0 }, { opacity: 1, transform: tf(0, 0, 0, 1.08), offset: .24, easing: EASE.out }, { opacity: 1, transform: tf(), offset: .32 }, { opacity: 1, offset: .72 }, { opacity: 0, offset: .88 }, { opacity: 0, offset: 1 }], { dur: 1300 });
  }

  if (P === "vote") {
    root.querySelectorAll(".chfinger.cast").forEach(f => {
      const ev = `${g}:vt${f.dataset.from}`, [dx, dy] = [+f.dataset.dx, +f.dataset.dy];
      fx(root, f, ev, [{ transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: 1, offset: 0 }, { transform: `translate(${dx * .5}px, ${dy * .5 - 34}px) scale(1.15)`, opacity: 1, offset: .4, easing: EASE.in }, { transform: "translate(0, 0) scale(.9)", opacity: 1, offset: .82 }, { transform: "translate(0, 0) scale(.3)", opacity: 0, offset: 1 }], { dur: 720 });
      fx(root, ".chballot", ev, [{ transform: "scale(1)", offset: 0 }, { transform: "scale(1.14, .9)", offset: .3, easing: EASE.out }, { transform: "scale(.97, 1.04)", offset: .65 }, { transform: "scale(1)", offset: 1 }], { dur: 340, delay: 560 });
    });
  }

  if (rv) revealMotion(root, v, me, rv, `${g}:reveal`);
}

// 도둑의 손: 치즈가 흔들리다가 쥐 손이 자리에서 뻗어 나와 움켜쥐고, 도둑의 컵 아래로 끌고 간다
function stealMotion(root, K, me, ev) {
  const plate = root.querySelector(".chplate"), cup = cupOf(root, K.taker, me), paw = root.querySelector(".chpaw");
  if (!plate || !cup || !paw) return;
  const [px, py] = centerIn(plate, root), [tx, ty] = centerIn(cup, root), dx = tx - px, dy = ty - py;
  const rot = Math.atan2(-dy, -dx) * 180 / Math.PI + 90, at = (k, s = 1) => `translate(${dx * k}px, ${dy * k}px) rotate(${rot}deg) scale(${s})`;
  fx(root, ".chcheese", ev, [
    { transform: tf(), opacity: 1, offset: 0 }, { transform: tf(0, -6, -7), offset: .1, easing: EASE.out }, { transform: tf(0, 0, 7), offset: .2 }, { transform: tf(0, -3, -5), offset: .3 }, { transform: tf(), offset: .38 },
    { transform: tf(0, 0, 0, .95), opacity: 1, offset: .5, easing: EASE.in },
    { transform: `${tf(dx * .9, dy * .9, 0, .55)}`, opacity: 1, offset: .92 }, { transform: tf(dx, dy, 0, .3), opacity: 0, offset: 1 }], { dur: 1300 });
  fx(root, paw, ev, [
    { transform: at(1, .8), opacity: 0, offset: 0 }, { transform: at(.85, .9), opacity: 1, offset: .14, easing: EASE.out },
    { transform: at(-.05, 1.05), opacity: 1, offset: .4, easing: EASE.out }, { transform: at(0, .92), opacity: 1, offset: .5 },
    { transform: at(.9, .8), opacity: 1, offset: .92, easing: EASE.in }, { transform: at(1, .7), opacity: 0, offset: 1 }], { dur: 1300 });
  fx(root, cup.querySelector(".chcup"), ev, [{ transform: tf(), offset: 0 }, { transform: tf(0, 0, 0, 1.08, .88), offset: .35, easing: EASE.out }, { transform: tf(0, -6, 0, .96, 1.06), offset: .65 }, { transform: tf(), offset: 1 }], { dur: 420, delay: 1100 });
}

// 개표: 손가락이 한꺼번에 뻗어 가리키고, 표가 칩으로 쌓이고, 가장 많이 받은 컵이 들려 역할이 뒤집히고, 도둑의 치즈가 굴러 나온다
const REVEAL_MS = { finger: 900, fingerStagger: 40, chip: 700, role: 1350, lift: 1250, loose: 1450, ending: 1800 };
function revealMotion(root, v, me, rv, ev) {
  const top = rv.top, thiefTop = top.includes(rv.thief);
  root.querySelectorAll(".chfinger.point").forEach((f, i) => fx(root, f, ev, [
    { transform: `translate(${f.dataset.fx}px, ${f.dataset.fy}px) scale(.4)`, opacity: 0, offset: 0 }, { opacity: 1, offset: .15 },
    { transform: "translate(0, 0) scale(1.18)", opacity: 1, offset: .58, easing: EASE.out }, { transform: "scale(.96)", opacity: 1, offset: .75 }, { transform: "scale(1)", opacity: 1, offset: .86 }, { transform: "scale(1)", opacity: 0, offset: 1 }],
    { dur: REVEAL_MS.finger, delay: i * REVEAL_MS.fingerStagger }));
  fx(root, ".chchip", ev, [{ transform: "scale(0)", offset: 0 }, { transform: "scale(1.45)", offset: .6, easing: EASE.out }, { transform: "scale(1)", offset: 1 }], { dur: 360, delay: REVEAL_MS.chip, stagger: 50 });
  const lifted = top.map(p => cupOf(root, p, me)?.querySelector(".chcup")).filter(Boolean);
  fx(root, lifted, ev, [{ transform: tf(), offset: 0 }, { transform: tf(-3, 3, 4, 1.04, .94), offset: .18, easing: EASE.out }, { transform: tf(-16, -18, -34), offset: .62 }, { transform: LIFT, offset: 1 }], { dur: 560, delay: REVEAL_MS.lift });
  top.forEach(p => fx(root, root.querySelector(`.rim .tseat[data-p="${p}"] .chrole`), ev, [{ transform: "perspective(240px) rotateY(90deg)", opacity: 0, offset: 0 }, { transform: "perspective(240px) rotateY(-14deg)", opacity: 1, offset: .65, easing: EASE.out }, { transform: "perspective(240px) rotateY(0deg)", opacity: 1, offset: 1 }], { dur: 460, delay: REVEAL_MS.role }));
  const others = [...root.querySelectorAll(".rim .tseat")].filter(t => !top.includes(+t.dataset.p)).map(t => t.querySelector(".chrole"));
  fx(root, others, ev, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }], { dur: 340, delay: REVEAL_MS.ending, stagger: 40 });
  const loose = root.querySelector(".chloose");
  if (loose) {
    const rollAt = thiefTop ? REVEAL_MS.loose : REVEAL_MS.loose - 100;
    fx(root, loose, ev, [{ transform: "translate(-22px, 0) rotate(-220deg) scale(.5)", opacity: 0, offset: 0 }, { opacity: 1, offset: .25 }, { transform: "translate(5px, 1px) rotate(30deg) scale(1.08)", offset: .7, easing: EASE.out }, { transform: "translate(-1px, 0) rotate(-6deg)", offset: .88 }, { transform: "none", offset: 1 }], { dur: 560, delay: rollAt });
    if (!thiefTop) fx(root, loose, `${ev}:nibble`, [{ transform: "none", offset: 0 }, { transform: "scale(.78, 1) rotate(-6deg)", offset: .16 }, { transform: "none", offset: .3 }, { transform: "scale(.66, 1) rotate(5deg)", offset: .5 }, { transform: "none", offset: .64 }, { transform: "scale(.52, .95) rotate(-5deg)", offset: .85 }, { transform: "scale(.6, 1)", offset: 1 }], { dur: 800, delay: REVEAL_MS.ending, fill: "none" });
  }
  if (!thiefTop) return;
  fx(root, root.querySelector(`.rim .tseat[data-p="${rv.thief}"] .chcatch, .chmy .chcatch`), ev, [{ transform: "scale(1.6)", opacity: 0, offset: 0 }, { transform: "scale(.95)", opacity: 1, offset: .6, easing: EASE.out }, { transform: "scale(1)", opacity: 1, offset: 1 }], { dur: 460, delay: REVEAL_MS.ending - 100 });
}

const HAND = `<svg viewBox="0 0 24 28" aria-hidden="true"><rect x="9" y="1" width="6" height="15" rx="3"/><rect x="3" y="12" width="18" height="15" rx="6"/></svg>`;
const PAW = `<svg class="chpaw" viewBox="0 0 32 38" aria-hidden="true"><rect x="3" y="4" width="6" height="17" rx="3" fill="#8f8f9c"/><rect x="10" y="1" width="6" height="19" rx="3" fill="#8f8f9c"/><rect x="17" y="1" width="6" height="19" rx="3" fill="#8f8f9c"/><rect x="24" y="5" width="6" height="16" rx="3" fill="#8f8f9c"/><ellipse cx="16.500" cy="27" rx="13" ry="10" fill="#a4a4b2"/><ellipse cx="16.500" cy="28" rx="6" ry="4.500" fill="#e9a3ae"/><circle cx="6" cy="8" r="1.800" fill="#e9a3ae"/><circle cx="13" cy="5" r="1.800" fill="#e9a3ae"/><circle cx="20" cy="5" r="1.800" fill="#e9a3ae"/><circle cx="27" cy="9" r="1.800" fill="#e9a3ae"/></svg>`;
const cupw = (cls = "", below = "", above = "") => `<span class="chcupw ${cls}"><i class="chsh"></i>${below}<span class="chcup"></span>${above}</span>`;
const EYES = `<i class="cheyes"><u></u><u></u></i>`;

function render(el, v, me, send, ui, G) {
  const n = ui.names, P = v.phase, K = v.know, my = v.me, rv = v.reveal, g = v.gid;
  const key = `${v.n}:${P}:${v.step}:${v.act}`;
  if (UI.key !== key) { UI.key = key; UI.sel = []; }
  const voted = me >= 0 && v.voted.includes(me), isReady = me >= 0 && v.ready.includes(me);
  const awake = !!(my && K && my.die === v.step && P === "night");

  // 눌러서 고르는 모드: 혼자 깬 사람의 엿보기, 도둑의 한패 고르기, 투표
  let pickMode = null;
  if (me >= 0 && P === "night" && v.act === "peek") pickMode = { max: 1, ok: p => p !== me };
  else if (me >= 0 && P === "night" && v.act === "recruit") pickMode = { max: v.maxAllies, ok: p => K.co.includes(p) };
  else if (me >= 0 && P === "vote" && !voted) pickMode = { max: 1, ok: p => p !== me };
  if (!pickMode) UI.sel = [];

  const clock = (dl, ms) => dl ? `<span class="chtimer" data-dl="${dl}" data-ms="${ms}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle class="chtr0" cx="12" cy="12" r="10"/><circle class="chtr" cx="12" cy="12" r="10"/></svg><b></b></span>` : "";
  const T = clock(v.deadline, v.span);
  let say;
  if (P === "end") say = "판이 끝났어요";
  else if (me < 0) say = { look: "역할과 주사위를 나눠 받는 중이에요", night: `${v.step}번을 불러요`, day: "모두 말로 의논하는 중이에요", vote: "도둑을 가리키는 중이에요" }[P];
  else if (P === "look") say = `역할 카드와 내 주사위를 확인해요. 남에게 보이면 안 돼요${T}`;
  else if (P === "night") {
    if (v.act === "peek") say = `혼자 깼어요. 주사위 하나를 몰래 봐요${T}`;
    else if (v.act === "recruit") say = `같이 깬 사람 중 한패를 ${v.maxAllies}명까지 고를 수 있어요${T}`;
    else say = awake ? `${v.step}번이에요. 눈을 뜨고 있어요` : `${v.step}번을 불러요. 눈을 감고 기다려요`;
  }
  else if (P === "day") say = isReady ? `다른 사람을 기다려요${T}` : `치즈가 사라졌어요. 말로 의논해요${T}`;
  else say = voted ? `투표했어요. 모두 끝나면 열어요${T}` : `도둑이라고 생각하는 사람을 눌러요${T}`;

  const [sayText, ...sayRest] = say.split('<span class="chtimer"'), sayTimer = sayRest.length ? `<span class="chtimer"${sayRest.join('')}` : "";
  const litSet = new Set(awake ? K.co : []);
  const chips = p => Object.entries(rv.votes).filter(([, t]) => t === p).map(([voter]) => `<i class="chchip" style="--s:${SEAT[voter]}"></i>`).join("");
  const inner = p => {
    if (rv) {
      const top = rv.top.includes(p), thief = p === rv.thief;
      return `${cupw(top ? "lifted" : "", `<i class="chrevdie">${dieHTML(rv.die[p], "mini")}</i>${thief ? `<i class="chloose"></i>` : ""}`, thief && rv.win === "sleepers" ? `<i class="chcatch"></i>` : "")}<span class="chrole r-${rv.role[p]}">${ROLE_NAME[rv.role[p]]} ${rv.die[p]}</span><span class="chchips">${chips(p)}</span>`;
    }
    const peekDie = K?.peek?.p === p ? `<i class="chpeekdie">${dieHTML(K.peek.die, "mini")}</i>` : "";
    const tag = P === "vote" ? (v.voted.includes(p) ? "투표함" : "") : (P === "look" || P === "day") && v.ready.includes(p) ? "확인함" : "";
    return `${cupw("", peekDie, litSet.has(p) ? EYES : "")}<i class="chtag">${tag}</i>`;
  };
  const rimHTML = rim({ ...v, turn: [] }, me, ui, inner).replace('class="rim"', `class="rim${v.n > 6 ? " many" : ""}"`);

  // 가운데: 접시는 내가 본 것만 보여 준다. 눈 감은 동안은 처음 그대로 있는 걸로 보인다
  const plateState = P === "look" ? "here" : P === "night" ? (K && K.cheese !== "here" ? "gone" : "here") : "gone";
  let cap = "눈을 감고 있어요";
  if (P === "look") cap = "치즈가 가운데 놓여 있어요";
  else if (awake) cap = { here: "치즈가 그대로 있어요", gone: "치즈가 없어요", taken: K.taker === me ? "내가 치즈를 집어요" : "치즈를 집어 가요" }[K.cheese];
  else if (P === "day" || P === "vote") cap = "치즈가 사라졌어요";
  else if (P === "end") cap = `치즈는 ${esc(n[rv.thief])}${jo(n[rv.thief], "이/가")} 가져갔어요`;
  const stealing = awake && K.cheese === "taken";
  const plate = `<div class="chplate ${plateState}${awake ? " lit" : ""}"><i class="chcheese"></i>${stealing ? PAW : ""}</div><p class="chcap">${P === "vote" ? `투표함 ${v.voted.length} / ${v.n}` : cap}</p>`;
  let midHTML = plate;
  if (P === "look" && my) midHTML += `<div class="chtray"><i class="chbigsh"></i><span class="chbigdie">${dieHTML(my.die, sinceMs(`${g}:roll`) < 450 ? "rolling" : "")}</span><span class="chbigcup"></span></div>`;
  if (P === "night") midHTML = `<div class="chflip"><span class="chfold old">${v.step > 1 ? v.step - 1 : ""}</span><span class="chfold new">${v.step}</span></div><div class="chpips">${Array.from({ length: DIE_FACES }, (_, i) => `<i class="chpip${i + 1 === v.step ? " now" : i + 1 < v.step ? " past" : ""}"></i>`).join("")}</div>${plate}`;
  if (P === "vote") midHTML = `<div class="chballot"><i></i></div><p class="chcap">투표함 ${v.voted.length} / ${v.n}</p>`;
  const info = K && P !== "look" ? `<ul class="chinfo">${knowLines(v, K, me, n).map(x => `<li>${x}</li>`).join("")}</ul>` : "";

  const selName = UI.sel.map(p => esc(n[p])).join(", ");
  let acts = "";
  const wait = `<button disabled>다른 사람을 기다려요</button>`;
  if (me >= 0) {
    if (P === "look") acts = isReady ? wait : `<button class="chgo" data-a="ready">봤어요</button>`;
    else if (P === "night" && v.act === "peek") acts = `<button class="chgo" data-a="peek" ${UI.sel.length ? "" : "disabled"}>${UI.sel.length ? `${selName}의 주사위 볼래요` : "볼 사람을 눌러요"}</button><button class="chghost" data-a="skip">안 볼래요</button>`;
    else if (P === "night" && v.act === "recruit") acts = `<button class="chgo" data-a="recruit" ${UI.sel.length ? "" : "disabled"}>${UI.sel.length ? `${selName}${jo(n[UI.sel.at(-1)], "을/를")} 한패로` : "한패로 삼을 사람을 눌러요"}</button><button class="chghost" data-a="skip">혼자 할래요</button>`;
    else if (P === "day") acts = isReady ? wait : `<button class="chgo" data-a="ready">투표하러 가요</button>`;
    else if (P === "vote") acts = voted ? wait : `<button class="chgo" data-a="vote" ${UI.sel.length ? "" : "disabled"}>${UI.sel.length ? `${selName}${jo(n[UI.sel[0]], "이/가")} 도둑이에요` : "도둑이라고 생각하는 사람을 눌러요"}</button>`;
  }

  const rolling = P === "look" && sinceMs(`${g}:roll`) < 450;
  const mySeat = my ? `<div class="myseat chmy${awake ? " lit" : ""}" style="--s:${SEAT[me]}"><i class="chspot"></i>
      <span class="chrolec r-${my.role}"><i></i><b>${ROLE_NAME[my.role]}</b></span>
      ${cupw(`chmycupw${rv?.top.includes(me) ? " lifted" : ""}`, "", awake ? EYES : "")}
      <span class="chmydie">${dieHTML(my.die, "chme")}<small>내 눈</small></span>
      <div class="chmt"><b>${esc(n[me])}</b>${rv ? `<span class="chchips">${chips(me)}</span>` : ""}<span>${GOAL[my.role]}</span></div></div>` : "";

  el.innerHTML = `<div class="cheeset">
    <p class="say"><span>${sayText}</span>${sayTimer}</p>
    ${rimHTML}
    <div class="chmid mid">${midHTML}</div>
    ${info}
    ${acts ? `<div class="acts">${acts}</div>` : ""}
    ${mySeat}
    ${P === "night" ? `<div class="chdark"></div>` : P === "day" ? `<div class="chdark out"></div><div class="chsun a"></div><div class="chsun b"></div>` : ""}
    <div class="chfly"></div>
  </div>`;
  const root = el.firstElementChild, fly = root.querySelector(".chfly");
  if (rolling) spinDice(el);
  for (const p of litSet) root.querySelector(`.rim .tseat[data-p="${p}"]`)?.classList.add("lit");

  // 손가락 표식은 자리 위치를 잰 뒤에 놓는다
  const seatEl = p => p === me ? root.querySelector(".chmy") : root.querySelector(`.rim .tseat[data-p="${p}"]`);
  const finger = (at, from, rot, color) => `<i class="chfinger point" data-fx="${from[0] - at[0]}" data-fy="${from[1] - at[1]}" style="left:${at[0]}px;top:${at[1]}px;rotate:${rot}deg;color:${color}">${HAND}</i>`;
  if (P === "vote") {
    if (UI.seenVoters !== g) { UI.seenVoters = g; v.voted.forEach(p => FX.set(`${g}:vt${p}`, -1e9)); } // 처음 들어와 보는 판에서는 이미 던진 표를 다시 날리지 않는다
    const ballot = root.querySelector(".chballot");
    if (ballot) for (const p of v.voted) {
      if (sinceMs(`${g}:vt${p}`) >= 800) continue;
      const [bx, by] = centerIn(ballot, root), s = seatEl(p), [sx, sy] = s ? centerIn(s, root) : [bx, by];
      fly.insertAdjacentHTML("beforeend", `<i class="chfinger cast" data-from="${p}" data-dx="${sx - bx}" data-dy="${sy - by}" style="left:${bx}px;top:${by}px;color:${SEAT[p]}">${HAND}</i>`);
    }
  }
  if (rv) {
    for (const [voter, target] of Object.entries(rv.votes)) {
      const a = seatEl(+voter), b = seatEl(target);
      if (!a || !b) continue;
      const [ax, ay] = centerIn(a, root), [bx, by] = centerIn(b, root), len = Math.hypot(ax - bx, ay - by) || 1, near = 22;
      const at = [bx + (ax - bx) / len * near, by + (ay - by) / len * near], rot = Math.atan2(bx - at[0], -(by - at[1])) * 180 / Math.PI;
      fly.insertAdjacentHTML("beforeend", finger(at, [ax, ay], rot, SEAT[voter]));
    }
  }
  playMotion(el, root, v, me, { P, K, rv, g, awake, sawCheese: P === "day" && (!K || K.cheese === "here") });

  const redraw = () => G.render(el, v, me, send, ui);
  el.querySelectorAll(".rim .tseat").forEach(t => {
    const p = +t.dataset.p;
    if (UI.sel.includes(p)) t.classList.add("in");
    if (pickMode?.ok(p)) {
      t.classList.add("tgt");
      t.onclick = () => {
        UI.sel = UI.sel.includes(p) ? UI.sel.filter(x => x !== p) : pickMode.max === 1 ? [p] : UI.sel.length < pickMode.max ? [...UI.sel, p] : UI.sel;
        redraw();
      };
    }
  });
  el.querySelectorAll("[data-a]").forEach(b => b.onclick = () => {
    const a = b.dataset.a, sel = UI.sel;
    if (a === "ready") send({ t: "ready" });
    else if (a === "skip") send({ t: "skip" });
    else if (a === "peek") send({ t: "peek", p: sel[0] });
    else if (a === "recruit") send({ t: "recruit", ps: sel });
    else if (a === "vote") send({ t: "vote", p: sel[0] });
  });

  runTimer(root, v);
}

// 남은 시간 글자와 줄어드는 링. 끝이 가까우면 심장처럼 두근거린다
function runTimer(root, v) {
  clearInterval(UI.clock); clearTimeout(UI.heart);
  const tm = root.querySelector(".chtimer");
  if (!tm) return;
  const total = +tm.dataset.ms, end = +tm.dataset.dl, left = () => Math.max(0, end - Date.now());
  const text = tm.querySelector("b"), ring = tm.querySelector(".chtr");
  const paint = () => { const sec = Math.ceil(left() / 1000); text.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; };
  paint();
  UI.clock = setInterval(() => root.isConnected ? paint() : clearInterval(UI.clock), 500);
  ring.animate([{ strokeDashoffset: RING_LENGTH * (1 - Math.min(1, left() / total)) }, { strokeDashoffset: RING_LENGTH }], { duration: left(), easing: "linear", fill: "forwards" });
  const lead = HEART_BEFORE_END_MS[v.phase];
  if (!lead) return;
  const beat = () => {
    tm.classList.add("hot");
    if (isReduced()) return;
    tm.animate([{ transform: "scale(1)", offset: 0 }, { transform: "scale(1.2)", offset: .12, easing: EASE.out }, { transform: "scale(1)", offset: .26 }, { transform: "scale(1.12)", offset: .4, easing: EASE.out }, { transform: "scale(1)", offset: .56 }, { transform: "scale(1)", offset: 1 }], { duration: 900, iterations: Infinity });
  };
  if (left() <= lead) beat(); else UI.heart = setTimeout(beat, left() - lead);
}
