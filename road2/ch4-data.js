/* 4장 운무봉 자료. 땅 모양, 마당 여덟 곳의 이름과 정리 글, 문제 번호.
   슬라이드 설명과 문제 원문은 ch4-text.js에 있어요. */

const CHAPTER = { no: 4, title: "4장 운무봉" };

// 4장 소단원 이름 (화면에 쓰는 이름)
const SEC_NAMES = { "4-1": "Local search", "4-2": "Nondeterministic actions", "4-3": "Partial observability", "4-4": "Online search" };

/* ---------- 능선 (4-1의 다섯 마당이 이 위에서 열려요) ---------- */
// 능선 24칸의 높이 = 목적 함수 값. 봉우리 셋: 5번 칸 45(가짜 정상), 12번 칸 62, 20번 칸 93(진짜 정상)
const RIDGE = [14,20,27,34,40,45,42,36,31,36,44,54,62,58,51,47,53,63,74,85,93,88,76,62];
const START_COL = 2;          // 안개 능선 출발 칸
const FAKE_COL = 5;           // 처음 멈추는 가짜 정상
const ANNEAL = {              // 슬라이드 17쪽 지수 냉각 T = T0 * a^t
  T0: 40, T_STOP: 1,
  slow: 0.995,                // 천천히 식히기
  fast: 0.85                  // 빨리 식히기
};
const BEAM_K = 3;             // 분신 수 = 빔 폭
const BEAM_START = [2, 8, 15];
const GRAD_START_X = 8.4;     // 칸 없는 비탈에서 출발하는 자리(칸 단위, 소수 가능)
const GRAD_ALPHA = 0.08;      // 기울기 한 발의 크기 α (걸음 = α × 기울기, 칸 단위)

const COL_W = 150;            // 능선 한 칸 너비(px)
const RIDGE_X0 = 1800;        // 능선 0번 칸이 놓이는 x
const HEIGHT_PX = 7;          // 목적 함수 1 = 7px
const colX = i => RIDGE_X0 + i * COL_W;
const colY = i => -RIDGE[i] * HEIGHT_PX;
const LAST_COL = RIDGE.length - 1;
const TOP_COL = RIDGE.indexOf(Math.max(...RIDGE));

/* ---------- 능선 너머 평지의 세 마당과 고개 ---------- */
const SPOT = { andor: 6500, belief: 7350, online: 8200, exit: 9050 };

const LAND = {
  bg: "img/bg4.webp",
  end: 9500,
  points: [
    [-600, 0], [0, 0], [500, -10], [1000, 6], [1400, -24], [RIDGE_X0 - COL_W, colY(0) + 14],
    ...RIDGE.map((_, i) => [colX(i), colY(i)]),
    [colX(LAST_COL) + 260, -190], [colX(LAST_COL) + 700, -140],
    [6900, -150], [7700, -128], [8600, -146], [9500, -140], [10700, -140]
  ]
};

/* ---------- 마당 여덟 곳 ----------
   pages: 슬라이드 쪽, notes: 개념 노트(ch4-notes.js),
   quiz: 복기 문제 번호, 앞에 붙일 한 줄, 문제에 붙일 슬라이드(img) */
const STATIONS = [
  { id: "hill", sec: "4-1", name: "안개 능선", topic: "Local search, hill climbing", pages: "1~12",
    notes: NOTES.hill,
    quiz: [{ id: "4-1-04", lead: "방금 안개 능선에서 지킨 규칙이 hill climbing이에요." }] },

  { id: "restart", sec: "4-1", name: "재시작 부적", topic: "Random-restart hill climbing", pages: "13",
    notes: NOTES.restart,
    quiz: [{ id: "4-1-03", lead: "부적을 쓰기 전에 갇혔던 봉우리를 state-space landscape의 말로 물어요.", img: ["4-1-05"] }] },

  { id: "anneal", sec: "4-1", name: "온도 화로", topic: "Simulated annealing", pages: "14~18",
    notes: NOTES.anneal,
    quiz: [
      { id: "4-1-a1", lead: "방금 화로에서 식혀 본 결과를 설명해 봐요.", img: ["4-1-16", "4-1-17"] },
      { id: "4-1-06", lead: "화로의 규칙을 simulated annealing 슬라이드의 말로 정리해요.", img: ["4-1-16"] }] },

  { id: "beam", sec: "4-1", name: "분신 셋", topic: "Local beam search, Genetic algorithm", pages: "19~20",
    notes: NOTES.beam,
    quiz: [{ id: "4-1-07", lead: "분신 셋이 한 일이 local beam search예요. genetic algorithm도 같이 물어요.", img: ["4-1-20"] }] },

  { id: "slope", sec: "4-1", name: "칸 없는 비탈", topic: "Local search in continuous spaces", pages: "21~27",
    notes: NOTES.slope,
    quiz: [{ id: "4-1-08", lead: "칸이 없는 비탈에서 한 일을 continuous space 슬라이드의 말로 물어요." }] },

  { id: "andor", sec: "4-2", name: "변덕 청소 사당", topic: "Nondeterministic action, AND-OR search", pages: "1~11",
    notes: NOTES.andor,
    quiz: [
      { id: "4-2-03", lead: "방금 짠 계획 나무가 AND-OR search tree예요.", img: ["4-2-07"] },
      { id: "4-2-04", lead: "erratic vacuum world와 slippery vacuum world를 같이 물어요.", img: ["4-2-06", "4-2-10"] }] },

  { id: "belief", sec: "4-3", name: "눈 감은 청소기", topic: "Belief state, predict, update", pages: "1~14",
    notes: NOTES.belief,
    quiz: [
      { id: "4-3-02", lead: "방금 여덟 칸이 줄어든 것이 belief state가 좁아지는 과정이에요.", img: ["4-3-04", "4-3-07"] },
      { id: "4-3-03", lead: "두 번째 판에서 한 predict와 update를 물어요." }] },

  { id: "online", sec: "4-4", name: "지도 없는 동굴", topic: "Online search, online DFS agent", pages: "1~8",
    notes: NOTES.online,
    quiz: [
      { id: "4-4-02", lead: "방금 동굴에서 쓴 세 표가 online DFS agent예요.", img: ["4-4-06"] },
      { id: "4-4-01", lead: "offline search와 online search를 비교해요." }] }
];
const FINAL_QUIZ = [{ id: "4-4-03", lead: "4장 전체를 한 번에 정리하는 문제예요." }];

/* ---------- 슬라이드에 없는 장면 문제 (슬라이드 16~17쪽 내용으로 만듦) ---------- */
const OWN_QUESTIONS = {
  "4-1-a1": {
    id: "4-1-a1", s: "4-1", t: "mc",
    q: "In the furnace, fast cooling (T = 40 × 0.85^t) got stuck on a low peak, while slow cooling (T = 40 × 0.995^t) usually reached the highest one. Which statements explain this?",
    k: "화로에서 빨리 식히기(T = 40 × 0.85^t)는 낮은 봉우리에 갇히고, 천천히 식히기(T = 40 × 0.995^t)는 대개 가장 높은 봉우리에 닿았어요. 이 차이를 설명하는 것을 모두 고르세요.",
    o: [
      ["With fast cooling, T becomes small within a few steps, so exp(−ΔE/T) for a downhill move is almost 0 before the walker can cross the valley.",
       "빨리 식히면 몇 걸음 만에 T가 작아져, 골짜기를 건너기도 전에 내리막을 받을 확률 e^(−ΔE/T)가 거의 0이 된다.", 1,
       "맞아요. 40 × 0.85^t는 23걸음째에 1보다 작아져요. 그 뒤로는 내리막을 거의 받지 않으니 언덕 오르기처럼 가까운 봉우리에 멈춰요."],
      ["Fast cooling accepts more bad moves, so it wanders off the high peak.",
       "빨리 식히면 나쁜 이동을 더 많이 받아 높은 봉우리에서 벗어난다.", 0,
       "반대예요. T가 빨리 내려가니 나쁜 이동을 받는 횟수가 줄어요. 화로 아래 '받아 준 내리막' 숫자로도 확인할 수 있어요."],
      ["Slow cooling spends many steps at a high or medium temperature, so it has many chances to accept the downhill moves needed to leave a local maximum.",
       "천천히 식히면 높거나 중간인 온도에서 오래 머물러, 지역 최댓값을 벗어나는 데 필요한 내리막을 받을 기회가 많다.", 1,
       "맞아요. 40 × 0.995^t가 1보다 작아지려면 700걸음 넘게 걸려요. 슬라이드 16쪽처럼 T가 높을 때는 나쁜 이동도 자주 받아 골짜기를 건너요."],
      ["As T falls, exp(−ΔE/T) gets larger, so bad moves become more likely near the end.",
       "T가 낮아질수록 e^(−ΔE/T)가 커져 끝으로 갈수록 나쁜 이동을 더 잘 받는다.", 0,
       "틀려요. T가 작을수록 −ΔE/T가 더 큰 음수가 되어 확률이 0에 가까워져요. 끝으로 갈수록 나쁜 이동은 거의 받지 않아요."]
    ],
    e: "차이는 나쁜 이동을 받아 줄 수 있는 시간이에요. 그 시간을 냉각 일정 T(t) = T0 × a^t가 정해요(슬라이드 17쪽)."
  }
};
