/* 5장 깃발성 자료. 땅 모양, 마당 다섯 곳의 이름과 정리 글, 문제 번호.
   슬라이드 설명과 문제 원문은 ch5-text.js에 있어요. */

const CHAPTER = { no: 5, title: "5장 깃발성" };

// 5장 소단원 이름 (화면에 쓰는 이름, 개념 낱말은 강의대로 영어)
const SEC_NAMES = { "5-1": "CSP와 constraint graph", "5-2": "Solving CSPs" };

/* ---------- 성 앞 길 (다섯 마당이 평지 위에 차례로 놓여요) ---------- */
const SPOT = { map: 1400, queens: 2300, back: 3200, filter: 4100, order: 5000, exit: 5900 };

const LAND = {
  bg: "img/bg5.webp",
  end: 6300,
  points: [
    [-600, 0], [0, 0], [800, -6], [1600, 4], [2600, -8], [3600, 4], [4600, -6], [5600, 2], [6600, -4], [8000, 0]
  ]
};

/* ---------- 마당 다섯 곳 ----------
   pages: 슬라이드 쪽, notes: 개념 풀이 쪽들(ch5-notes.js, 슬라이드 순서),
   more: '강의 설명 원문'으로 접어 둘 슬라이드, quiz: 복기 문제 번호와 앞에 붙일 한 줄.
   개념 낱말은 강의가 영어라서 영어로 두고 설명만 한국어로 써요. */
const STATIONS = [
  { id: "map", sec: "5-1", name: "깃발 지도", topic: "Variable, domain, constraint graph", pages: "1~7, 13~14",
    notes: NOTES.map,
    more: ["5-1-03", "5-1-04", "5-1-05", "5-1-06", "5-1-13"],
    quiz: [
      { id: "5-1-03", lead: "방금 칠한 호주 지도가 variable, domain, constraint로 쓴 CSP예요.", img: ["5-1-06", "5-1-07"] },
      { id: "5-1-05", lead: "방금 이은 선들이 constraint graph예요.", img: ["5-1-14"] }] },

  { id: "queens", sec: "5-1", name: "퀸 네 명", topic: "N-Queens formulation과 constraint의 종류", pages: "8~12, 15~19",
    notes: NOTES.queens,
    more: ["5-1-08", "5-1-10", "5-1-12", "5-1-15", "5-1-17", "5-1-19"],
    quiz: [
      { id: "5-1-04", lead: "방금 퀸을 놓은 두 방식이 N-Queens formulation이에요. 세 formulation을 같이 물어요.", img: ["5-1-09", "5-1-11", "5-1-12"] },
      { id: "5-1-06", lead: "정리 컷에 나온 복면산과 스도쿠를 물어요.", img: ["5-1-16", "5-1-18"] }] },

  { id: "back", sec: "5-2", name: "막다른 성문", topic: "Backtracking search", pages: "1~7",
    notes: NOTES.back,
    more: ["5-2-03", "5-2-04", "5-2-05", "5-2-07"],
    quiz: [
      { id: "5-2-a1", lead: "방금 막다른 길에서 되돌아간 일을 슬라이드와 같은 색으로 물어요.", img: ["5-2-07"] },
      { id: "5-2-03", lead: "방금 한 것이 backtracking search예요.", img: ["5-2-05"] }] },

  { id: "filter", sec: "5-2", name: "깃발 거두기", topic: "Filtering: forward checking과 constraint propagation", pages: "8~10",
    notes: NOTES.filter,
    more: ["5-2-08", "5-2-09", "5-2-10"],
    quiz: [{ id: "5-2-04", lead: "방금 표에서 색을 지운 일이 filtering이에요.", img: ["5-2-09", "5-2-10"] }] },

  { id: "order", sec: "5-2", name: "문지기 순서", topic: "Ordering: MRV와 LCV", pages: "11~12",
    notes: NOTES.order,
    more: ["5-2-11", "5-2-12"],
    quiz: [
      { id: "5-2-05", lead: "방금 variable과 값을 고른 기준이 MRV와 LCV예요.", img: ["5-2-11", "5-2-12"] },
      { id: "5-2-06", lead: "방금 상태 그대로 한 번 더 물어요.", img: ["5-2-11", "5-2-12"] }] }
];
const FINAL_QUIZ = [
  { id: "5-1-02", lead: "5장 앞부분을 한 번에 정리하는 문제예요." },
  { id: "5-2-01", lead: "5장 뒷부분은 CSP를 탐색 문제로 적는 데서 시작해요.", img: ["5-2-03"] },
  { id: "5-2-02", lead: "마지막으로, 그냥 BFS나 DFS를 쓰면 어떤지 물어요.", img: ["5-2-04"] }
];

/* ---------- 슬라이드에 없는 장면 문제 ----------
   5-2-a1은 슬라이드 5-2-05(백트래킹 두 idea, 막히면 바로 이전 변수로 되돌아감)와
   5-2-07(WA = red, NT = green, Q = blue 가지가 SA 차례에서 막혀 Q = red 가지로 감)에서만 만들었어요.
   SA가 WA, NT, Q와 모두 이웃이라는 것은 슬라이드 5-1-13 constraint graph에서 읽어요. */
const OWN_QUESTIONS = {
  "5-2-a1": {
    id: "5-2-a1", s: "5-2", t: "mc",
    q: "In the backtracking run with the variable order WA, NT, Q, NSW, V, SA, T, the branch WA = red, NT = green, Q = blue got stuck at SA. The search had to go back through V and NSW before it reached Q. Which statements are correct?",
    k: "변수 순서 WA, NT, Q, NSW, V, SA, T로 돌린 backtracking에서 WA = 빨강, NT = 초록, Q = 파랑인 가지가 SA에서 막혔어요. 탐색은 V와 NSW를 거쳐 되돌아간 뒤에야 Q에 닿았어요. 옳은 것을 모두 고르세요.",
    o: [
      ["SA is adjacent to WA, NT, and Q, and those three already use all three colors, so no color is left for SA.",
       "SA는 WA, NT, Q와 모두 이웃이고 이 셋이 세 색을 이미 다 쓰고 있어서, SA에 남는 색이 없다.", 1,
       "맞아요. 슬라이드 7쪽 설명대로 SA는 WA(빨강), NT(초록), Q(파랑) 모두와 이웃이라 넣을 색이 없어요."],
      ["If NSW and V are given different colors, a color will eventually be left for SA.",
       "NSW와 V에 다른 색을 넣어 보면 결국 SA에 남는 색이 생긴다.", 0,
       "틀려요. SA를 막은 것은 이미 칠한 WA, NT, Q예요. NSW와 V의 색을 바꿔도 이 셋의 색은 그대로라서 SA는 계속 막혀요."],
      ["When SA has no value left, backtracking jumps straight back to Q, the variable that caused the problem.",
       "SA에 넣을 값이 없으면 backtracking은 문제를 만든 variable Q로 곧바로 돌아간다.", 0,
       "틀려요. 슬라이드의 backtracking은 넣을 값이 하나도 없으면 바로 이전 variable로 되돌아가 다음 값을 시도해요. 그래서 V, NSW를 차례로 거쳐요."],
      ["Basic backtracking only compares a new value with the values already assigned, so it notices this failure only when SA's turn comes.",
       "기본 backtracking은 새 값을 이미 배정한 값들과만 대조하므로, SA 차례가 되어서야 이 실패를 알아챈다.", 1,
       "맞아요. idea 2는 이전 assignment와 충돌하는지만 보는 검사예요. 이 실패를 SA 차례 전에 알아채는 방법이 뒤에 나오는 forward checking이에요."],
      ["Three colors are not enough for this map, so every branch of the search fails.",
       "이 지도는 세 색으로 칠할 수 없어서 어느 가지도 성공하지 못한다.", 0,
       "틀려요. 슬라이드에 세 색으로 칠한 해가 있어요. 되돌아가 Q = 빨강으로 바꾼 가지에서 풀려요."]
    ],
    e: "막힌 원인은 Q를 칠할 때 이미 정해져 있었어요. 기본 backtracking은 그것을 SA 차례까지 모르고, 막히면 바로 앞 variable부터 하나씩 되돌아가요."
  }
};
