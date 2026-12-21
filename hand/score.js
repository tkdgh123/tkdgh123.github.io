// 잰 기록(rec)을 다섯 축 점수, 유형, 결과지 줄, 고른 갈래로 바꾼다. 화면과 떨어진 순수 함수라 node로 따로 시험한다(test/score.test.mjs).
// 점수표와 기준값은 rules.json, 글은 types.json에 있다.

export const AXES = ["rush", "read", "give", "hesit", "quit"];
export const SCENES = ["e", "c", "k", "r", "t"];

// 빈 기록. 시간은 모두 밀리초, 못 했으면 null
export const blankRec = () => ({
  e: { first: null, kind: null, open: 0, close: 0, rider: false },          // first: 사람이 보인 뒤 첫 누름까지
  c: { first: null, typed: 0, del: 0, sentAt: null, left: false, leftAt: null },          // 쓴 말의 뜻은 재지 않는다
  k: { drops: 0, ate: false, pushed: false, at: null },
  r: { runAt: null, backs: 0, home: false },
  t: { startAt: null, stops: 0, boarded: false, gap: null },                // gap: 놓쳤을 때 문이 닫힌 순간 남은 거리(밀리초)
});

// 이름 붙은 판정. rules.json points와 types.json rows가 이 이름을 쓴다
export const CONDS = {
  elevClose:     r => r.e.kind === "close",
  elevCloseMany: r => r.e.close >= 2,
  elevFast:      (r, h) => r.e.first !== null && r.e.first < h.elevFastMs,
  elevOpen:      r => r.e.kind === "open",
  elevOpenLate:  (r, h) => r.e.kind === "open" && r.e.first >= h.elevLateMs,
  elevBoth:      r => r.e.open > 0 && r.e.close > 0,
  elevNone:      r => r.e.kind === null,
  elevBeforeRunner: r => r.e.first !== null && r.e.first < 0,

  chatFast:         (r, h) => r.c.first !== null && r.c.first < h.chatFastMs,
  chatWaited:       (r, h) => r.c.first !== null && r.c.first >= h.chatWaitMs,
  chatAfterOther:   (r, h) => r.c.sentAt !== null && r.c.sentAt >= h.chatOtherMs,
  chatSent:         r => r.c.sentAt !== null,
  chatDeleted:      (r, h) => r.c.del >= h.chatDelMin,
  chatDeletedMany:  (r, h) => r.c.del >= h.chatDelMany,
  chatDeletedSent:  (r, h) => r.c.sentAt !== null && r.c.del >= h.chatDelMin,
  chatTypedNotSent: r => r.c.typed > 0 && r.c.sentAt === null,
  chatLeft:         r => r.c.left,
  chatSilent:       r => r.c.sentAt === null && !r.c.left,

  ateEarly:      (r, h) => r.k.ate && r.k.at < h.ateEarlyMs,
  ate:           r => r.k.ate,
  tookAfterHand: (r, h) => (r.k.ate || r.k.pushed) && r.k.at >= h.handMs,
  pushed:        r => r.k.pushed,
  grabDrop:      r => r.k.drops >= 1,
  grabDropMany:  r => r.k.drops >= 2,
  chickNone:     r => !r.k.ate && !r.k.pushed && r.k.drops === 0,

  rainEarly: (r, h) => r.r.runAt !== null && r.r.runAt < h.rainEarlyMs,
  rainLate:  (r, h) => r.r.runAt !== null && r.r.runAt >= h.rainLateMs && r.r.runAt < h.rainStopMs,
  rainRan:   (r, h) => r.r.runAt !== null && r.r.runAt < h.rainStopMs,
  rainBack:  r => r.r.backs >= 1,
  rainAfterStop: (r, h) => r.r.runAt !== null && r.r.runAt >= h.rainStopMs,
  rainNever: (r, h) => r.r.runAt === null || r.r.runAt >= h.rainStopMs,

  trainFast:        (r, h) => r.t.startAt !== null && r.t.startAt < h.trainFastMs,
  trainMid:         (r, h) => r.t.startAt !== null && r.t.startAt >= h.trainFastMs && r.t.startAt < h.trainMidMs,
  trainStops:       r => r.t.stops >= 1,
  trainBoarded:     r => r.t.boarded,
  trainNotBoarded:  r => !r.t.boarded,
  trainNoStart:     r => r.t.startAt === null,
  trainMissed:      r => r.t.startAt !== null && !r.t.boarded,
  trainMissedClose: (r, h) => r.t.startAt !== null && !r.t.boarded && r.t.gap !== null && r.t.gap < h.missCloseMs,
  trainMissedHair:  r => r.t.startAt !== null && !r.t.boarded && r.t.gap !== null && r.t.gap < 100,   // 0.1초로 적으면 0.0이 되는 차이
};

const sec = ms => (ms / 1000).toFixed(1);

// 글에 채울 숫자들
export function vars(r, h) {
  const firsts = [r.e.first, r.c.first, firstChick(r), r.r.runAt, r.t.startAt];
  return {
    fast: firsts.filter(v => v !== null && v < h.fastMs).length,
    none: [CONDS.elevNone(r), r.c.first === null && !r.c.left, CONDS.chickNone(r), CONDS.rainNever(r, h), CONDS.trainNoStart(r)].filter(Boolean).length,
    give: [CONDS.elevOpen(r), r.k.pushed].filter(Boolean).length,
    back: [CONDS.elevBoth(r), r.c.del >= h.chatDelMin || CONDS.chatTypedNotSent(r), r.k.drops > 0, r.r.backs > 0, r.t.stops > 0].filter(Boolean).length,
    wait: Math.round(firsts.filter(v => v !== null).reduce((a, v) => a + v, 0) / 1000),
    del: r.c.del, typed: r.c.typed,
    closeN: r.e.close, openN: r.e.open, eKind: { open: "열림", close: "닫힘" }[r.e.kind] || "", eFirst: r.e.first === null ? "" : sec(r.e.first),
    leftAt: r.c.leftAt === null ? "" : sec(r.c.leftAt), sentAt: r.c.sentAt === null ? "" : sec(r.c.sentAt),
    drops: r.k.drops, kAt: r.k.at === null ? "" : sec(r.k.at),
    backs: r.r.backs, rRun: r.r.runAt === null ? "" : sec(r.r.runAt), before: r.r.runAt === null ? "" : sec(h.rainStopMs - r.r.runAt),
    stops: r.t.stops, tStart: r.t.startAt === null ? "" : sec(r.t.startAt), gap: r.t.gap === null ? "" : sec(r.t.gap),
  };
}
// 치킨 장면은 첫 손댄 때를 따로 재지 않으므로 옮긴 때로 본다
const firstChick = r => (r.k.ate || r.k.pushed) ? r.k.at : null;

export const fill = (text, v) => text.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
// 판정 글은 문장마다 숫자가 0이면 그 문장을 뺀다("0곳에서 움직였어요" 같은 말이 남지 않게). 다 빠지면 원래대로
export function fillVerdict(text, v) {
  const parts = text.split(/(?<=요\.)\s+/);
  const kept = parts.filter(p => !(p.match(/\{(\w+)\}/g) || []).some(m => v[m.slice(1, -1)] === 0));
  return fill((kept.length ? kept : parts).join(" "), v);
}

// 축 점수: 맞은 판정의 점수 합 / 그 축 점수 합 * 100
export function axes(r, rules) {
  const out = {};
  for (const a of AXES) {
    const table = rules.points[a];
    let got = 0, max = 0;
    for (const [name, pts] of Object.entries(table)) {
      max += pts;
      if (CONDS[name](r, rules.th)) got += pts;
    }
    out[a] = max ? Math.round(got / max * 100) : 0;
  }
  return out;
}

// 가장 높은 축과 둘째 축. 같은 점수면 AXES 순서가 앞인 쪽
export function rank(ax) {
  return [...AXES].sort((a, b) => ax[b] - ax[a] || AXES.indexOf(a) - AXES.indexOf(b));
}

// 둘째 축이 minSecond보다 낮으면 사실상 한 축뿐이라 그 축의 첫 유형으로 간다(0점끼리 동점으로 고르지 않게).
// need가 있는 유형은 이름이 가리키는 행동(예: 조각을 밀었음)을 실제로 했을 때만 준다
export function pickType(ax, types, r, h) {
  const [top, second] = rank(ax);
  const own = types.types.filter(t => t.top === top);
  const fits = own.filter(t => !t.need || CONDS[t.need](r, h));
  const pool = fits.length ? fits : own;
  if (ax[second] < types.minSecond) return pool[0];
  return pool.find(t => t.with.includes(second)) || pool[0];
}

// 장면마다 결과지 한 줄과 그 줄의 두드러짐
export function rows(r, rules, types) {
  const v = vars(r, rules.th), out = {};
  for (const k of SCENES) {
    const hit = types.rows[k].find(x => CONDS[x.if](r, rules.th));
    out[k] = hit ? { say: fill(hit.say, v), sal: hit.sal } : { say: "", sal: 0 };
  }
  return out;
}

// 모두의 비율과 친구 맞히기에 쓰는 장면별 갈래 1~3. 단톡방은 1 보냄, 2 쓰다가 안 보냄, 3 안 씀(예전 1 '하겠다고 함'도 보낸 것이라 1에 그대로 쌓인다)
export function choices(r, h) {
  return {
    e: r.e.kind === "open" ? 1 : r.e.kind === "close" ? 2 : 3,
    c: r.c.sentAt !== null ? 1 : r.c.typed > 0 ? 2 : 3,
    k: r.k.ate ? 1 : r.k.pushed ? 2 : 3,
    r: CONDS.rainEarly(r, h) ? 1 : CONDS.rainRan(r, h) ? 2 : 3,
    t: r.t.boarded ? 1 : r.t.startAt !== null ? 2 : 3,
  };
}

export function score(r, rules, types) {
  const ax = axes(r, rules), type = pickType(ax, types, r, rules.th), rw = rows(r, rules, types);
  const v = vars(r, rules.th);
  const best = SCENES.reduce((b, k) => rw[k].sal > rw[b].sal ? k : b, SCENES[0]);
  return { axes: ax, type: { name: type.name, text: fillVerdict(type.text, v) }, rows: rw, best, choices: choices(r, rules.th) };
}

// 친구 맞히기 링크에 담는 짧은 글. 쓴 글은 넣지 않는다
// 숫자만 36진수로 점(.)으로 잇는다. 시간은 100밀리초 단위
const T = v => v === null ? "-" : Math.round(v / 100).toString(36);
const N = v => (v | 0).toString(36);
const B = v => v ? "1" : "0";
const back = s => s === "-" ? null : parseInt(s, 36) * 100;
export function pack(r) {
  const kind = { open: "o", close: "c" }[r.e.kind] || "n";
  return [
    kind, T(r.e.first), N(r.e.open), N(r.e.close),
    T(r.c.first), N(r.c.typed), N(r.c.del), T(r.c.sentAt), "0", B(r.c.left), T(r.c.leftAt),   // "0"은 옛 링크와 칸 수를 맞추는 빈 칸(예전 '하겠다고 함')
    N(r.k.drops), B(r.k.ate), B(r.k.pushed), T(r.k.at),
    T(r.r.runAt), N(r.r.backs), B(r.r.home),
    T(r.t.startAt), N(r.t.stops), B(r.t.boarded), T(r.t.gap),
  ].join(".");
}
export function unpack(s) {
  const p = String(s || "").split(".");
  // 칸 수가 다르거나 36진수 숫자(또는 빈 시각 "-")가 아닌 칸이 있으면 망가진 링크로 본다
  if (p.length !== 22 || !p.every(x => /^(-|-?[0-9a-z]+)$/.test(x))) return null;
  const i = x => parseInt(x, 36) || 0, b = x => x === "1";
  const r = blankRec();
  r.e = { kind: { o: "open", c: "close" }[p[0]] || null, first: back(p[1]), open: i(p[2]), close: i(p[3]), rider: false };
  r.c = { first: back(p[4]), typed: i(p[5]), del: i(p[6]), sentAt: back(p[7]), left: b(p[9]), leftAt: back(p[10]) };
  r.k = { drops: i(p[11]), ate: b(p[12]), pushed: b(p[13]), at: back(p[14]) };
  r.r = { runAt: back(p[15]), backs: i(p[16]), home: b(p[17]) };
  r.t = { startAt: back(p[18]), stops: i(p[19]), boarded: b(p[20]), gap: back(p[21]) };
  return r;
}
