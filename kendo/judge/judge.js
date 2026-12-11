// 치기 한 번을 심판 셋이 어떻게 보는지 셈해요.
// 값의 뜻과 근거는 kendo/judge/index.html에 있어요. 게임 판정 코어도 이 식으로 시작해요.

export const PARTS = {
  men:   { name: "머리", halfWidth: 9,  side: 0 },
  kote:  { name: "손목", halfWidth: 6,  side: 1 },
  do:    { name: "허리", halfWidth: 10, side: 1 },
  tsuki: { name: "찌름", halfWidth: 4,  side: 0 },
};

// 대회마다 한판으로 치는 문턱
export const LEVELS = {
  kids:    { name: "초등부", pass: 0.60 },
  school:  { name: "중고등부", pass: 0.70 },
  adult:   { name: "일반부", pass: 0.78 },
  major:   { name: "큰 대회", pass: 0.84 },
  master:  { name: "8단 대회", pass: 0.90 },
};

// 치기 좋은 기회. 값은 점수에 더하는 양
export const CHANCES = {
  none:    { name: "기회 아님", bonus: 0 },
  still:   { name: "멈춘 순간", bonus: 0.04 },
  retreat: { name: "물러나는 순간", bonus: 0.04 },
  ended:   { name: "기술이 끝난 순간", bonus: 0.06 },
  rising:  { name: "나오려는 순간", bonus: 0.10 },
  countered: { name: "받아낸 뒤", bonus: 0.10 },
};

const FLOOR = 0.3;            // 여섯 조건 가운데 하나라도 이 아래면 한판이 될 수 없음
const BLIND = 0.3;            // 보이는 정도가 이 아래면 심판은 기권
const VIEW_PENALTY = 0.22;    // 잘 안 보일수록 깎는 양
const COURT = 10;             // 경기장 한 변(m)
const INSIDE = 1;             // 심판은 선에서 1m 안쪽

// x는 오른쪽, y는 아래쪽이 +. 위가 정면(본부석), 주심은 아래
export const REFEREES = [
  { name: "주심", x: 0,    y: COURT / 2 - INSIDE },
  { name: "부심", x: -2.4, y: -COURT / 2 + INSIDE },
  { name: "부심", x: 2.4,  y: -COURT / 2 + INSIDE },
];

// x가 xs를 지날 때 ys로 이어 주는 꺾은선
export function line(x, xs, ys) {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) {
    if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  }
  return ys.at(-1);
}

// 타격이 발구름보다 몇 ms 앞섰나. 숙련자 126명 평균이 42.7ms(2016)
export const footScore = (leadMs) => line(leadMs, [-120, -40, 10, 80, 150, 240], [0, 0.55, 1, 1, 0.6, 0]);
export const leanScore = (deg) => line(deg, [12, 25, 45], [1, 0.7, 0]);
// 죽도 끝에서 잰 거리(cm). 120cm 죽도의 중혁이 30cm 자리
export const tipScore = (cm) => line(cm, [4, 14, 22, 38, 48, 62], [0, 0.6, 1, 1, 0.6, 0]);
export const edgeScore = (deg) => line(deg, [8, 20, 40], [1, 0.65, 0]);
export const zanshinScore = (sec) => line(sec, [0.1, 0.5, 1.0], [0, 0.7, 1]);
export const placeScore = (offCm, part) => line(offCm / PARTS[part].halfWidth, [0.35, 1, 1.01], [1, 0.45, 0]);

// 찌름은 죽도 끝으로 하니 격자부 대신 끝이 곧게 들어갔는지만 봄
const bladeScore = (s) => s.part === "tsuki" ? line(s.tipCm, [0, 6, 16], [1, 1, 0]) : tipScore(s.tipCm);

export function elements(s) {
  // 응수 기술은 잔심이 짧아도 됨(FIK 심판 안내서)
  const zanshin = s.counter ? zanshinScore(s.zanshinSec * 2) : zanshinScore(s.zanshinSec);
  return {
    spirit:  { name: "기세", value: s.shout ? s.spirit : s.spirit * 0.3 },
    posture: { name: "자세", value: Math.min(footScore(s.leadMs), leanScore(s.leanDeg)) },
    blade:   { name: "격자부", value: bladeScore(s) },
    place:   { name: "부위", value: placeScore(s.offCm, s.part) },
    edge:    { name: "칼날", value: edgeScore(s.edgeDeg) },
    zanshin: { name: "잔심", value: zanshin },
  };
}

// 규칙에 적힌 "유효로 하지 않는다"와 "취소"
export function denied(s) {
  if (s.accidental) return "머리를 노린 죽도가 막는 손목에 맞음";
  if (s.pinned) return "상대 칼끝이 가슴 앞에 살아 있음";
  if (s.guardAfter) return "치자마자 막는 자세";
  if (s.celebrate) return "손을 들어 기뻐함";
  return null;
}

export function quality(s) {
  const parts = Object.values(elements(s));
  const low = parts.reduce((a, b) => (b.value < a.value ? b : a));
  const mean = parts.reduce((a, b) => a + b.value, 0) / parts.length;
  const bonus = CHANCES[s.chance].bonus;
  const deny = denied(s);
  return {
    score: Math.min(1, 0.5 * mean + 0.5 * low.value + bonus),
    low,
    reason: deny ?? (low.value < FLOOR ? `${low.name} 모자람` : null),
  };
}

// 심판이 옆에서 볼수록 잘 보임. 손목과 허리는 맞은 쪽이 몸에 가리면 안 보임
export function visibility(ref, s) {
  const axis = (s.axisDeg * Math.PI) / 180;        // 치는 쪽이 나아가는 방향
  const look = Math.atan2(ref.y, ref.x);           // 가운데에서 심판을 보는 방향
  const turn = look - axis;
  const side = Math.abs(Math.sin(turn));
  if (!PARTS[s.part].side) return line(side, [0, 0.35, 0.8], [0.2, 0.55, 1]);
  const open = -Math.sin(turn);                    // 상대 오른손목과 오른허리는 치는 쪽 왼편에 있음
  return line(open, [-0.9, -0.2, 0.2, 0.7], [0.15, 0.3, 0.65, 1]);
}

export function judge(s, level = "adult") {
  const q = quality(s);
  const pass = LEVELS[level].pass;
  const flags = REFEREES.map((ref) => {
    const seen = visibility(ref, s);
    const score = q.score - (1 - seen) * VIEW_PENALTY;
    if (seen < BLIND) return { ref: ref.name, seen, score, call: "abstain" };
    const up = !q.reason && score >= pass;
    return { ref: ref.name, seen, score, call: up ? "up" : "down" };
  });
  return { ...q, pass, flags, ippon: isIppon(flags.map((f) => f.call)) };
}

// 둘 이상이 들거나, 하나가 들고 나머지 둘이 기권하면 한판
export function isIppon(calls) {
  const up = calls.filter((c) => c === "up").length;
  const abstain = calls.filter((c) => c === "abstain").length;
  return up >= 2 || (up === 1 && abstain === 2);
}
