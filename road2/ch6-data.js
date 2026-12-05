/* 6장 대국정 자료. 땅 모양, 마당 다섯 곳의 이름과 정리 글, 문제 번호.
   강의가 영어라서 개념 이름은 영어로 두고 설명만 한국어로 써요.
   슬라이드 설명과 문제 원문은 ch6-text.js에 있어요. */

const CHAPTER = { no: 6, title: "6장 대국정" };

// 6장 소단원 이름 (화면에 쓰는 이름)
const SEC_NAMES = {
  "6-1": "Adversarial Search, games, minimax",
  "6-2": "Game Tree Pruning, alpha-beta pruning, evaluation function",
  "6-3": "Uncertainty, expectimax, expectiminimax",
  "6-4": "Utilities, rationality, human utilities"
};

/* ---------- 마당 다섯 곳과 고개 (평지 위에 나란히) ---------- */
const SPOT = { duel: 1100, prune: 1950, horizon: 2800, dice: 3650, utility: 4500, exit: 5350 };

const LAND = {
  bg: "img/bg6.webp",
  end: 5800,
  points: [
    [-600, 0], [0, 0], [600, -6], [1100, -6], [1500, -14], [1950, -14], [2400, -6],
    [2800, -6], [3300, -16], [3650, -16], [4100, -8], [4500, -8], [4950, -12], [5350, -12], [5900, -10], [7000, -10]
  ]
};

/* ---------- 놀이판에서 조절하는 값 ---------- */
const EVAL_TRUE_W = [4, 2];     // 3마당: 사부가 끝까지 읽어 알아낸 진짜 값을 만드는 weight
const EVAL_BOARDS = [[0, 1], [0, 2], [1, 0], [1, 1]];   // 네 판의 feature (queen 수 차이, rook 수 차이). 앞 두 판은 왼쪽 수 밑, 뒤 두 판은 오른쪽 수 밑
const EVAL_W_MAX = 6;           // weight 단추가 올라갈 수 있는 끝
const CE_LOTTERY = { p: 0.5, win: 1000, lose: 0 };   // 5마당: lottery [0.5, $1000; 0.5, $0] (슬라이드 15쪽)
const CE_GUEST = 400;           // 조심스러운 손님의 certainty equivalent (슬라이드 15쪽, 약 $400)
const CE_STEP = [-100, -50, 50, 100];
const PUMP_LAPS = 100;          // money pump를 돌리는 바퀴 수 (슬라이드 8쪽 설명)

/* ---------- 마당 다섯 곳 ----------
   pages: 슬라이드 쪽, notes: ch6-notes.js의 개념 노트, more: '강의 설명 원문'으로 접어 둘 슬라이드,
   quiz: 복기 문제 번호와 앞에 붙일 한 줄 */
const STATIONS = [
  { id: "duel", sec: "6-1", name: "맞수 정령", topic: "minimax", pages: "1~26",
    notes: NOTES.duel,
    more: ["6-1-06", "6-1-11", "6-1-12", "6-1-16", "6-1-17", "6-1-19", "6-1-22", "6-1-26"],
    quiz: [
      { id: "6-1-03", lead: "방금 값을 올려 보낸 것이 minimax value예요." },
      { id: "6-1-04", lead: "정령이 서툴렀다면 어땠을지 물어요." }] },

  { id: "prune", sec: "6-2", name: "가지치기 가위", topic: "alpha-beta pruning", pages: "1~9",
    notes: NOTES.prune,
    more: ["6-2-03", "6-2-04", "6-2-05", "6-2-06", "6-2-07", "6-2-08", "6-2-09"],
    quiz: [
      { id: "6-2-01", lead: "방금 가운데 정령 앞에서 prune한 것을 물어요.", img: ["6-2-04"] },
      { id: "6-2-03", lead: "pruning을 쓴 뒤에도 그대로인 것과 달라지는 것을 물어요." }] },

  { id: "horizon", sec: "6-2", name: "지평선 감정사", topic: "depth-limited search, evaluation function", pages: "10~14",
    notes: NOTES.horizon,
    more: ["6-2-10", "6-2-11", "6-2-12", "6-2-13", "6-2-14"],
    quiz: [
      { id: "6-2-a1", lead: "방금 weight를 맞춘 evaluation function과 depth limit을 물어요." },
      { id: "6-2-a2", lead: "노트의 Pac-Man 이야기를 물어요.", img: ["6-2-12"] }] },

  { id: "dice", sec: "6-3", name: "주사위 정령", topic: "expectimax", pages: "1~21",
    notes: NOTES.dice,
    more: ["6-3-03", "6-3-04", "6-3-08", "6-3-10", "6-3-12", "6-3-14", "6-3-15", "6-3-17", "6-3-18", "6-3-20", "6-3-21"],
    quiz: [
      { id: "6-3-01", lead: "방금 같은 숫자를 두 가지로 읽어 본 것을 물어요.", img: ["6-3-03"] },
      { id: "6-3-04", lead: "assumption과 reality가 어긋난 실험을 물어요.", img: ["6-3-17"] }] },

  { id: "utility", sec: "6-4", name: "효용 저울", topic: "utilities, rationality, lottery", pages: "1~18",
    notes: NOTES.utility,
    more: ["6-4-03", "6-4-04", "6-4-05", "6-4-07", "6-4-09", "6-4-10", "6-4-11", "6-4-13", "6-4-14", "6-4-15", "6-4-16"],
    quiz: [
      { id: "6-4-a1", lead: "방금 money pump를 돌린 것을 물어요." },
      { id: "6-4-05", lead: "certainty equivalent와 insurance를 물어요.", img: ["6-4-16"] }] }
];

const FINAL_QUIZ = [
  { id: "6-1-02", lead: "6장 전체 정리예요. 먼저 zero-sum이 무엇을 주는지 다시 확인해요." },
  { id: "6-2-02", lead: "alpha와 beta를 다시 확인해요." },
  { id: "6-3-03", lead: "chance node를 왜 못 자르는지 확인해요." },
  { id: "6-4-01", lead: "마지막으로 utility의 크기가 왜 중요한지 확인해요.", img: ["6-4-03"] }
];

/* ---------- 슬라이드에 없는 장면 문제 (근거 슬라이드는 문제마다 주석) ---------- */
const OWN_QUESTIONS = {
  // 근거: 6-2-11(depth-limited search, 최적 보장 없음), 6-2-14(evaluation function, weighted linear sum)
  "6-2-a1": {
    id: "6-2-a1", s: "6-2", t: "mc",
    q: "In depth-limited search, which statements about the evaluation function are correct?",
    k: "depth-limited search에서 evaluation function에 대한 설명으로 옳은 것을 모두 고르세요.",
    o: [
      ["At the depth limit the search stops at a non-terminal position, and the evaluation function value is used where the terminal utility would be.",
       "depth limit에서는 끝나지 않은 판에서 멈추고, terminal utility 자리에 evaluation function 값을 쓴다.", 1,
       "맞아요. 강의에서는 terminal utility를 non-terminal 위치의 evaluation function으로 바꾼다고 해요. 방금 지평선 아래 상자의 숫자가 그 값이에요."],
      ["An ideal evaluation function would return the true minimax value of the position, but in practice it is approximated, for example by a weighted linear sum of features.",
       "이상적인 evaluation function은 그 판의 진짜 minimax value를 돌려주지만, 실제로는 feature의 weighted linear sum 같은 근사를 쓴다.", 1,
       "맞아요. 강의의 Eval(s) = w1 f1(s) + w2 f2(s) + ... 가 근사의 예예요. 방금 사부의 진짜 값이 이상, weighted sum이 근사였어요."],
      ["If the weights are tuned well, depth-limited search is guaranteed to play optimally.",
       "weight를 잘 맞추면 depth-limited search가 최적으로 둔다는 보장이 있다.", 0,
       "틀려요. 강의에서 depth-limited search는 최적 플레이를 보장하지 않는다고 나와요. evaluation function이 근사이기 때문이에요."],
      ["The evaluation function is called only on terminal states, where it returns the game's utility.",
       "evaluation function은 terminal state에서만 불리고, 거기서 게임의 utility를 돌려준다.", 0,
       "틀려요. terminal state의 값은 게임이 줘요. evaluation function은 끝나지 않은 판에 점수를 매길 때 써요."],
      ["In Eval(s) = w1 f1(s) + ..., the weights w_i are counted from the position, such as the queen difference, and the features f_i say how much each one counts.",
       "Eval(s) = w1 f1(s) + ... 에서 weight w_i는 queen 수 차이처럼 판에서 세어 낸 값이고, feature f_i가 그 값이 얼마나 중요한지 나타낸다.", 0,
       "반대예요. f_i가 판에서 뽑은 feature(예: 백 queen 수에서 흑 queen 수를 뺀 값)이고, w_i가 그 feature에 주는 weight예요."]
    ],
    e: "끝나지 않은 판에는 evaluation function이 점수를 줘요. 이상은 진짜 minimax value이고, 실제로는 weighted sum으로 근사하니 최적 보장이 없어요."
  },

  // 근거: 6-2-12(Pac-Man이 굶는 이유: replanning, 지평선 안의 동점)
  "6-2-a2": {
    id: "6-2-a2", s: "6-2", t: "mc",
    q: "A depth-limited Pac-Man replans after every step. A dot is nearby, and inside his horizon he scores the same whether he eats it now or later. Which statements are correct?",
    k: "depth를 제한하고 매 걸음 replanning하는 Pac-Man이 있어요. 점이 가까이 있고, horizon 안에서는 지금 먹든 나중에 먹든 점수가 같아요. 옳은 설명을 모두 고르세요.",
    o: [
      ["Inside his horizon there is no other scoring chance after the dot, so waiting looks just as good as eating now.",
       "horizon 안에는 점을 먹은 뒤의 다른 득점 기회가 없어서, 기다리는 것이 지금 먹는 것만큼 좋아 보인다.", 1,
       "맞아요. 강의가 든 이유예요. 먹는 시점이 늦어도 horizon 안의 점수는 똑같아요."],
      ["Because he replans from scratch at every step, the 'later' he planned never has to arrive, so he can keep stepping east and west beside the dot.",
       "매 걸음 처음부터 replanning하므로 계획 속의 '나중'이 영영 오지 않아서, 점 옆에서 동쪽 서쪽으로 왔다 갔다 할 수 있다.", 1,
       "맞아요. 동쪽으로 한 걸음 간 뒤 다시 계획해도 같은 상황이 되풀이돼요."],
      ["He starves because the evaluation function gives the dot a negative value.",
       "evaluation function이 점에 음수 값을 주기 때문에 굶는다.", 0,
       "틀려요. 이 장면의 전제는 점을 먹으면 점수가 오른다는 거예요. 문제는 값의 부호가 아니라 지금 먹기와 나중에 먹기가 동점으로 보이는 데 있어요."],
      ["He starves because minimax assumes the ghost always plays the best move, so he stays away from the dot.",
       "minimax가 유령이 늘 최선을 둔다고 가정해서 점을 피하기 때문에 굶는다.", 0,
       "틀려요. 이 장면에는 유령이 나오지 않아요. 원인은 depth limit과 replanning이 만든 동점이에요."],
      ["Inside his horizon, eating now scores strictly higher than eating later, so he always eats immediately and cannot starve.",
       "horizon 안에서는 지금 먹는 쪽이 나중에 먹는 쪽보다 확실히 높게 매겨져서 늘 바로 먹으니 굶지 않는다.", 0,
       "반대예요. 강의 예에서는 지금 먹기와 나중에 먹기가 똑같은 양만큼 점수가 올라요. 그래서 문제가 생겨요."]
    ],
    e: "depth를 제한하면 horizon 밖은 보이지 않고, replanning하면 계획 속 '나중'이 오지 않아요. 두 가지가 겹쳐 점 옆에서 굶을 수 있어요."
  },

  // 근거: 6-4-07, 6-4-08(rationality는 모순 없음, transitivity, money pump)
  "6-4-a1": {
    id: "6-4-a1", s: "6-4", t: "mc",
    q: "An agent holds C and has the preferences B ≻ C, A ≻ B and C ≻ A. A trader swaps B for C, then A for B, then C for A, charging one cent each time. Which statements are correct?",
    k: "C를 쥔 에이전트의 preference가 B ≻ C, A ≻ B, C ≻ A예요. 장사꾼이 C를 B로, B를 A로, A를 C로 바꿔 주며 매번 1센트를 받아요. 옳은 설명을 모두 고르세요.",
    o: [
      ["After one loop the agent holds C again but is three cents poorer, and the trader can run the loop as often as he likes.",
       "한 바퀴를 돌면 처음과 같은 C를 쥐고 3센트를 잃으며, 장사꾼은 이 바퀴를 얼마든지 되풀이할 수 있다.", 1,
       "맞아요. money pump는 고리가 있는 preference에서 돈이 계속 빠져나가는 모습이에요."],
      ["Preferences that form a cycle break the transitivity axiom: A ≻ B and B ≻ C should imply A ≻ C.",
       "preference가 고리를 이루면 transitivity axiom이 깨진다. A ≻ B이고 B ≻ C이면 A ≻ C여야 한다.", 1,
       "맞아요. 여기서는 A ≻ B ≻ C인데 C ≻ A라서 transitivity가 깨졌어요."],
      ["Being rational here means having preferences without internal contradiction, whatever the agent happens to like.",
       "여기서 rational하다는 것은 무엇을 좋아하든 preference에 내부 모순이 없다는 뜻이다.", 1,
       "맞아요. 강의 6-4의 제목처럼 취향이 좋은 것을 묻는 게 아니고 모순이 없는지를 봐요."],
      ["Each single swap is a trade the agent likes, so after the loop the agent ends up better off.",
       "바꿀 때마다 에이전트가 원하는 거래이므로 한 바퀴 뒤에는 에이전트가 더 좋아진다.", 0,
       "틀려요. 한 번씩은 더 좋아 보여도 한 바퀴 뒤에는 처음 물건에 돈만 잃어요."],
      ["The agent is drained only because it likes expensive things, so a rational agent must always prefer the cheapest item.",
       "에이전트가 비싼 것을 좋아해서 돈이 빠지는 것이므로, rational한 에이전트는 늘 가장 싼 것을 선호해야 한다.", 0,
       "틀려요. 돈이 빠지는 원인은 취향이 아니라 preference의 고리예요. 무엇을 좋아하든 고리만 없으면 돼요."]
    ],
    e: "rational한 preference는 모순이 없어야 하고, 그 첫 조건이 transitivity예요. preference가 고리를 이루면 money pump가 돈을 뽑아 가요."
  }
};
