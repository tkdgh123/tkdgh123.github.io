/* 5장 개념 풀이 쪽. 슬라이드 순서대로 한 쪽씩, 슬라이드의 설명 글(x)에 있는 정의, 수치, 예, 표를 빠짐없이 정리했어요.
   slide: 크게 보여 줄 슬라이드, also: 같은 쪽에 묶인 다른 슬라이드, items: [낱말, 설명], table: 첫 줄이 머리.
   개념 낱말은 강의대로 영어, 설명은 한국어예요. 마당(STATIONS)의 notes가 이 목록을 가져가요. */
const NOTES = {

  /* ---------- 마당 1. 깃발 지도: 5-1 슬라이드 1~7, 13~14 ---------- */
  map: [
    { slide: "5-1-02", cover: "5-1-01", h: "CSP는 어떤 문제인가",
      noexam: "교수님이 시험에 안 낸다고 하셨어요(5-1 2쪽, 계획 문제와 식별 문제의 비교). 내용은 지우지 않고 그대로 뒀어요.",
      example: "수학 시험 비유예요. 풀이 과정이 채점되는 문제는 planning problem이고, 답만 맞으면 되는 문제(빈칸에 숫자 채우기)는 identification problem이에요.",
      lead: "5장은 constraint satisfaction problem(CSP)의 시작이에요. 탐색으로 푸는 문제는 사실 두 종류예요.",
      items: [
        ["출처", "이 강의 자료의 출처는 UC Berkeley CS188이에요."],
        ["Assumptions", "맨 위 가정은 3장과 같아요. 보통의 진공청소기 세계처럼 single agent, deterministic, fully observed, discrete예요. 4장에서 풀었던 전제를 다시 3장 상태로 되돌려 놓고 시작해요."],
        ["CSP의 자리", "3장의 탐색은 대부분 planning problem이었어요. CSP는 identification problem의 특수한 한 종류예요."],
        ["모든 경로가 같은 깊이", "일부 정식화에서는 variable이 n개면 어떤 순서로 값을 정하든 정확히 n번 배정하면 끝나요. 그래서 해가 항상 깊이 n에 있어요."]],
      table: [["", "Planning problem", "Identification problem"],
        ["답", "행동의 순열(경로)", "variable에 대한 값 배정(state)"],
        ["중요한 것", "경로. 경로에는 cost와 depth가 있고 heuristic이 문제에 특화된 길잡이를 줘요", "목표 state 자체. 어떻게 왔는지는 상관없어요"],
        ["예", "루마니아 길 찾기, 8-퍼즐(3장)", "지도 색칠, N-Queens, 스도쿠(5장)"],
        ["그림", "보석까지 가는 길을 구상하는 로봇", "천 밑에 숨은 보석을 찾아내는 탐정 로봇"]] },

    { slide: "5-1-03", h: "표준 탐색과 CSP의 차이",
      lead: "차이는 한 줄이에요. 알고리즘이 state 안을 읽을 수 있느냐예요.",
      items: [
        ["Standard search", "알고리즘이 가진 것은 시작 state와 함수 셋(ACTIONS, RESULT, IS-GOAL)뿐이에요. '이 state에서 뭘 할 수 있지? 하면 어디로 가지? 목표인가?'를 물으며 바깥으로 넓혀 가요. state가 어떻게 생겼는지는 몰라요."],
        ["CSP", "state가 variable과, 각 variable이 가질 수 있는 값의 집합인 domain으로 이루어져요. 목표 검사도 읽을 수 있는 constraint 목록이에요. 그래서 알고리즘이 state의 구조(structure of the state)를 알아요."],
        ["그림", "로봇이 'MAP COLORING CONSTRAINTS' 책을 읽으며 호주 지도를 칠해요. 규칙을 읽고 그에 맞게 칠하는 것이 CSP예요."]] },

    { slide: "5-1-04", h: "State는 black box인가",
      exam: "5-1 4쪽, 5쪽. 교수님: \"5-1 p4, p5\"",
      example: "자물쇠 비유예요. black box 탐색은 번호를 넣어 보고 '열림, 안 열림'만 듣는 거예요. CSP는 자물쇠가 '첫째 자리 ≠ 둘째 자리' 같은 규칙으로 만들어졌다는 걸 알고, 규칙을 읽어서 후보를 줄이는 거예요.",
      inclass: "교수님이 알고리즘이 보는 것과 사람이 보는 것의 차이를 알아야 한다고 강조하셨어요. 사람은 state를 보면 그 안(청소기 위치, 먼지)을 읽어요. 3~4장 알고리즘에게 state는 black box라서 ACTIONS, RESULT, IS_GOAL로만 접근해요. CSP는 알고리즘이 state 안(variable = 값)을 직접 읽는다는 점이 달라요.",
      lead: "이 장을 관통하는 질문은 '알고리즘은 state를 어떻게 보는가'예요. 사람이 보는 것과 알고리즘이 보는 것은 달라요.",
      items: [
        ["사람", "진공청소기 세계의 state 5를 보면 '청소기는 왼쪽, 왼쪽 칸은 깨끗, 오른쪽은 더러움'이라고 안을 읽어요."],
        ["3장의 BFS 코드", "BFS에게 state는 black box, 5라는 이름표일 뿐이에요. 할 수 있는 일은 ACTIONS(s), RESULT(s, a), IS_GOAL(s)를 호출하는 것뿐이고 왜 그 답이 나오는지는 몰라요. 슬라이드 위쪽에는 state가 arbitrary data structure라고 적혀 있어요."],
        ["그래서", "목표 검사도 후속 함수도 아무 함수나 될 수 있어요."],
        ["4장과 5장", "4장은 환경을 어렵게 만들었어요(표의 오른쪽 열). 5장은 환경은 3장으로 되돌린 채 state 표현을 바꿔요(가운데 열)."],
        ["표의 번호", "표의 4.3, 4.4, 4.5는 교재 절 번호예요."],
        ["Factored", "state를 'variable = 값'의 묶음으로 쪼개 놓은 표현이에요(2장의 atomic과 factored). 안이 보이니 '이 variable 때문에 막혔다'를 알 수 있어요. 그 덕분에 다음 시간의 범용 CSP 알고리즘이 보통 탐색보다 강해져요."]],
      table: [["", "알고리즘이 state 안을 읽나", "환경"],
        ["3장", "못 읽어요 (black box)", "fully observable, deterministic, 모델을 알아요"],
        ["4.3 비결정적 (사이트 4-2)", "못 읽어요", "한 행동에 결과가 여러 개"],
        ["4.4 부분 관찰 (사이트 4-3)", "못 읽어요", "어느 state인지 몰라요"],
        ["4.5 온라인 탐색 (사이트 4-4)", "못 읽어요", "모델 자체를 몰라요"],
        ["5장 CSP", "읽어요 (factored)", "3장과 같아요"]] },

    { slide: "5-1-05", h: "CSP의 정의",
      exam: "5-1 4쪽, 5쪽. 교수님: \"5-1 p4, p5\". 표준 탐색 문제와 CSP의 비교는 앞 쪽(5-1 4쪽 표)과 이 쪽(정의)을 같이 봐요.",
      example: "시간표 짜기예요. variable은 과목, domain은 가능한 시간대, constraint는 '같은 교수 과목은 겹치면 안 됨', '실험은 오후만'이에요. 이 형식으로만 쓰면 어떤 시간표 문제든 같은 알고리즘으로 풀어요.",
      inclass: "교수님 말씀이에요. 문법이 있으면 그게 language예요. variable, domain, constraint라는 정해진 문법이 있으니 CSP는 formal representation language예요(5쪽). 왜 이런 형식을 쓰냐면 일반적인 규칙(범용 알고리즘)을 모든 상황에 적용하고 싶어서예요. 문제를 같은 형식으로 써 두면 알고리즘 하나로 다 풀어요.",
      lead: "이 장에서 가장 중요한 슬라이드예요. CSP는 variable, domain, constraint 셋으로 이루어져요.",
      items: [
        ["정의", "CSP = ( variable X = {X1, ..., Xn}, domain D = {D1, ..., Dn}, constraint C )예요. 탐색 문제의 특수한 부분집합이에요."],
        ["Variable", "값을 정해야 하는 칸들이에요. state는 domain D에서 값을 갖는 variable X<sub>i</sub>들로 정의돼요."],
        ["Domain", "각 variable이 가질 수 있는 값의 집합이에요. variable마다 다를 수도 있어요(D<sub>i</sub>)."],
        ["Constraint", "'이 variable들은 이런 값 조합만 허용된다'는 규칙이에요. variable 부분집합마다 허용되는 값 조합을 지정해요. 이것이 곧 goal test예요. 모든 variable에 값이 있고 모든 constraint를 만족하면 해예요."],
        ["Formal representation language", "정해진 문법(variable, domain, constraint)이 있으니 하나의 언어예요. 지도 색칠이든 스도쿠든 일정표든 이 문법으로 쓰면 같은 모양이 돼요. 형식적 표현 언어의 간단한 예예요."],
        ["범용 알고리즘", "모든 문제가 같은 형식이니 문제마다 따로 heuristic을 짜지 않아도 돼요. 하나의 일반 알고리즘을 모든 CSP에 적용할 수 있어요. state 안을 읽을 수 있어서 표준 탐색 알고리즘보다 강력해요."],
        ["그림", "판사 로봇이 컨베이어 벨트 위의 색칠된 지도를 보고 규칙(constraint)에 맞는지 판정해요. goal test는 constraint 검사예요."]] },

    { slide: "5-1-07", also: ["5-1-06"], h: "예: 지도 색칠",
      exam: "5-1 7쪽. 교수님: \"맵 컬러링 CSP p7\", \"임플리싯 익스플리싯\". implicit과 explicit constraint의 차이까지 짚으셨어요.",
      example: "SA는 5개 지역(WA, NT, Q, NSW, V)과 붙어 있어 constraint가 가장 많은 variable이에요. SA를 먼저 칠하면 나머지가 빨리 정해져요. 다음 시간에 배울 '어떤 variable부터 정할까' 기준(5-2의 ordering)의 예고예요.",
      inclass: "교수님이 7쪽 Constraints: adjacent regions must take different colors를 읽고 두 가지로 설명하셨어요. implicit은 코드 한 조각(WA ≠ NT)이고, explicit은 허용 쌍을 나열한 목록((WA, NT) ∈ {(red, green), (red, blue), ...})이에요.",
      lead: "CSP의 대표 예제는 호주 지도 색칠이에요. 6쪽은 완성된 지도, 7쪽이 정식화예요.",
      items: [
        ["Variable", "지역 7개예요. WA(서호주), NT(노던 준주), Q(퀸즐랜드), NSW(뉴사우스웨일스), V(빅토리아), SA(남호주), T(태즈메이니아)예요."],
        ["Domain", "세 색 {red, green, blue}예요."],
        ["Constraint", "국경을 맞댄 두 지역은 색이 달라야 해요. 인접 쌍은 WA-NT, WA-SA, NT-SA, NT-Q, SA-Q, SA-NSW, SA-V, Q-NSW, NSW-V의 9개예요. T는 섬이라 아무와도 붙어 있지 않아요."],
        ["Implicit constraint", "코드 한 조각으로 쓴 거예요. 예는 WA ≠ NT예요. 짧고 읽기 쉬워요."],
        ["Explicit constraint", "허용되는 쌍을 나열한 목록이에요. 예는 (WA, NT) ∈ {(red, green), (red, blue), (green, red), (green, blue), (blue, red), (blue, green)}이에요. 어떤 constraint든 같은 형식(표 조회)으로 처리해요. 3색이면 가능한 쌍 9개 중 같은 색 3개를 뺀 6개가 허용 목록이에요."],
        ["Solution", "모든 variable에 값이 있고(complete assignment) 모든 constraint를 만족하는 assignment예요. 슬라이드의 해는 {WA = red, NT = green, Q = red, NSW = green, V = red, SA = blue, T = green}이에요. SA = blue이고 SA와 붙은 WA, NT, Q, NSW, V는 모두 red나 green이에요. 그들끼리 붙은 쌍(WA-NT, NT-Q, Q-NSW, NSW-V)도 모두 red와 green으로 달라요. T는 아무 색이나 돼요."]] },

    { slide: "5-1-14", also: ["5-1-13"], h: "Constraint graph",
      exam: "5-1 14쪽. 교수님: \"제약 그래프 p14\", \"CSP 5-1 p14\"",
      inclass: "Binary CSP는 variable 이야기예요. constraint 하나가 variable을 몇 개 묶느냐예요. Boolean CSP는 value 이야기예요. domain에 값이 몇 개냐예요. 이름이 비슷해도 기준이 달라요.",
      lead: "Constraint graph는 constraint를 그림으로 그린 거예요. 13쪽이 지도 색칠의 constraint graph예요.",
      items: [
        ["Node와 edge", "node는 variable(7개 지역), edge는 두 variable 사이의 constraint예요. WA-NT edge는 WA ≠ NT라는 뜻이에요. 지도에서 국경을 맞댄 쌍이 그대로 edge가 돼요(edge 9개)."],
        ["Binary CSP", "각 constraint가 (최대) 두 variable을 연결해요. constraint가 연결하는 variable의 개수에 대한 말이에요. 지도 색칠이 예예요(domain은 3색)."],
        ["Boolean CSP", "domain이 가진 값의 개수에 대한 말이에요. 모든 domain이 {참, 거짓} 두 값이에요. N-Queens formulation 1(domain {0, 1})이 예예요."],
        ["둘은 다르다", "지도 색칠은 binary CSP이지만 Boolean은 아니에요. 슬라이드 밑줄 'Boolean CSP는 domain이 몇 개의 값을 갖는가의 문제'가 이 구분이에요. 둘은 서로 독립적인 개념이에요."],
        ["그래프를 그리면", "범용 CSP 알고리즘이 graph 구조를 이용해 속도를 높여요."],
        ["Tasmania", "T는 edge가 하나도 없으니 independent subproblem이에요. 나머지 6개를 푼 뒤 T에 아무 색이나 칠하면 끝이에요. 문제를 쪼개면 경우의 수가 3<sup>7</sup> = 2,187에서 3<sup>6</sup> + 3 = 732로 줄어요."]],
      table: [["", "Binary CSP", "Boolean CSP"],
        ["무엇에 대한 말", "constraint가 연결하는 variable의 개수", "domain이 가진 값의 개수"],
        ["뜻", "모든 constraint가 최대 두 variable만 연결", "모든 domain이 {참, 거짓} 두 값"],
        ["예", "지도 색칠(domain은 3색)", "N-Queens formulation 1(domain {0, 1})"]] }
  ],

  /* ---------- 마당 2. 퀸 네 명: 5-1 슬라이드 8~12, 15~19 ---------- */
  queens: [
    { slide: "5-1-09", also: ["5-1-08"], h: "N-Queens formulation 1",
      noexam: "교수님이 N-Queens 문제는 시험에 안 낸다고 하셨어요. 내용은 지우지 않고 그대로 뒀어요.",
      inclass: "교수님이 핵심은 solution(해)을 문제에 얼마나 잘 인코딩하느냐라고 하셨어요. 같은 N-Queens라도 variable을 어떻게 잡느냐에 따라 CSP의 질이 달라져요.",
      lead: "N-Queens(N × N 판에 서로 공격하지 않는 퀸 N개 놓기)를 CSP로 쓰는 첫 번째 방법이에요. 8쪽은 빈칸 버전이고 9쪽이 답이에요.",
      items: [
        ["Variable", "판의 칸마다 하나(X<sub>ij</sub>, i행 j열)예요. N × N = N²개예요."],
        ["Domain", "{0, 1}이에요. 1은 그 칸에 퀸이 있음, 0은 없음이에요."],
        ["Constraint 네 줄", "같은 행(X<sub>ij</sub>, X<sub>ik</sub>), 같은 열(X<sub>ij</sub>, X<sub>kj</sub>), 두 대각선(X<sub>ij</sub>, X<sub>i+k,j+k</sub>)과 (X<sub>ij</sub>, X<sub>i+k,j</sub>−k)에 있는 두 칸은 허용 쌍 {(0,0), (0,1), (1,0)}만 가능해요. 즉 둘 다 퀸인 (1,1)만 금지해요."],
        ["Σ X<sub>ij</sub> = N", "퀸이 정확히 N개라는 constraint예요(파란 상자). 이게 없으면 모든 칸이 0(퀸이 하나도 없음)인 판이 모든 쌍 constraint를 만족해 버려요. N² 칸 전체에 걸친 constraint예요."],
        ["Explicit과 implicit", "슬라이드의 질문 '어느 것이 explicit이고 어느 것이 implicit일까?'의 답이에요. 네 줄은 허용 쌍을 나열했으니 explicit, Σ = N은 식(코드)으로 쓴 implicit constraint예요."],
        ["문제점", "variable이 N²개이고 배정 가능한 경우의 수가 2<sup>N²</sup>예요(N = 4면 65,536). '퀸이 N개'라는 해의 성질도 따로 constraint로 붙여야 했어요. 다음 쪽에서 개선해요."],
        ["예", "4 × 4에서 X<sub>12</sub> = 1이면 같은 행 X<sub>11</sub>, X<sub>13</sub>, X<sub>14</sub>, 같은 열 X<sub>22</sub>, X<sub>32</sub>, X<sub>42</sub>, 대각선 X<sub>21</sub>, X<sub>23</sub>, X<sub>34</sub>는 모두 0이어야 해요."]] },

    { slide: "5-1-11", also: ["5-1-10"], h: "N-Queens formulation 2",
      noexam: "교수님이 N-Queens 문제는 시험에 안 낸다고 하셨어요. 내용은 지우지 않고 그대로 뒀어요.",
      inclass: "9~10쪽에서 교수님이 이 문장을 짚으셨어요. As much as possible, structure of the solution is encoded in structure of the problem, getting better CSP. formulation 1에서 2로 가면서 '퀸이 N개'라는 해의 구조를 variable 개수에 넣었더니 Σ = N constraint가 필요 없어졌어요. formulation 3은 '행마다 하나'까지 넣은 거예요.",
      lead: "두 번째 방법은 칸이 아니라 퀸을 variable로 삼아요. 10쪽에서는 Σ X<sub>ij</sub> = N에 빨간 X가 쳐져요. 더 이상 필요 없다는 뜻이에요.",
      items: [
        ["Variable", "Q<sub>k</sub>는 k번째 퀸(k = 1, ..., N)이에요. N개예요."],
        ["Domain", "{11, 12, ..., NN}이에요. 그 퀸이 놓일 칸의 좌표 '행열'이에요. 11은 1행 1열, 23은 2행 3열이에요."],
        ["Constraint", "모든 퀸 쌍이 서로 위협하지 않아야 해요. non-threatening(Q<sub>i</sub>, Q<sub>j</sub>)는 함수로 쓴 implicit, {(11, 23), (11, 24), ...}는 허용 좌표 쌍을 나열한 explicit constraint예요. 11과 23은 행 차이 1, 열 차이 2라 대각선이 아니어서 허용돼요."],
        ["왜 더 좋은가", "variable이 정확히 N개이니 '퀸이 N개'가 variable의 개수 자체에 들어갔어요. 그래서 formulation 1의 Σ X<sub>ij</sub> = N constraint가 필요 없어졌어요. 해의 구조(퀸 N개)를 문제의 구조(variable N개)에 넣은 거예요. 이 장의 핵심 교훈이에요."],
        ["남은 문제", "domain이 N²개라 경우의 수는 (N²)<sup>N</sup>이에요(N = 4면 16<sup>4</sup> = 65,536). 두 퀸이 같은 칸이나 같은 행에 오는 배정도 여전히 들어 있어요. 슬라이드는 '더 좋은 방법이 있다! 그게 뭘까?'로 끝나요."]] },

    { slide: "5-1-12", h: "N-Queens formulation 3",
      noexam: "교수님이 N-Queens 문제는 시험에 안 낸다고 하셨어요. 내용은 지우지 않고 그대로 뒀어요.",
      lead: "세 번째가 가장 좋은 방법이에요. Q<sub>k</sub>는 k번째 행에 있는 퀸이 놓인 열 번호예요.",
      items: [
        ["Variable와 domain", "variable은 Q<sub>k</sub>, domain은 {1, ..., N}이에요. 열 번호만 들어가고 행은 variable 이름에 이미 정해져 있어요. 그림은 행마다 퀸이 하나씩(Q1부터 Q4)이에요."],
        ["Constraint", "implicit은 non-threatening(Q<sub>i</sub>, Q<sub>j</sub>)예요. 같은 열이 아니고(Q<sub>i</sub> ≠ Q<sub>j</sub>) 대각선도 아니에요(|Q<sub>i</sub> − Q<sub>j</sub>| ≠ |i − j|). explicit은 (Q<sub>1</sub>, Q<sub>2</sub>) ∈ {(1, 3), (1, 4), ...}예요. 1행 1열과 2행 3열은 대각선이 아니라 허용되고, (1, 2)는 대각선이라 빠져요."],
        ["핵심", "'한 행에 퀸 하나'라는 해의 성질이 variable 정의에 들어가서 행 constraint를 아예 쓸 필요가 없어요."],
        ["교훈", "해의 구조를 문제의 구조에 최대한 담을수록 더 좋은 CSP예요. 탐색할 공간이 작아지고 constraint도 단순해져요."],
        ["4-Queens의 해", "Q1 = 2, Q2 = 4, Q3 = 1, Q4 = 3이에요(그림의 배치). 열이 모두 다르고, 예를 들어 Q1, Q2는 |2 − 4| = 2 ≠ |1 − 2| = 1이라 대각선이 아니에요."]],
      table: [["", "Variable", "Domain", "경우의 수 (N = 4)", "문제 구조에 넣은 해의 성질"],
        ["Formulation 1", "X<sub>ij</sub> (N²개)", "{0, 1}", "2<sup>16</sup> = 65,536", "없음. Σ = N constraint가 필요해요"],
        ["Formulation 2", "Q<sub>k</sub> (N개)", "{11, ..., NN}", "16<sup>4</sup> = 65,536", "퀸이 N개"],
        ["Formulation 3", "Q<sub>k</sub> (N개)", "{1, ..., N}", "4<sup>4</sup> = 256", "퀸이 N개, 행마다 하나"]] },

    { slide: "5-1-16", also: ["5-1-15"], h: "예: 복면산",
      noexam: "교수님이 복면산(cryptarithmetic)은 시험에 안 나온다고 하셨어요. 내용은 지우지 않고 그대로 뒀어요.",
      inclass: "TWO + TWO = FOUR에서 각 digit(글자)에 숫자를 넣는 문제로 보고 constraint를 직접 만들 수 있어야 한다고 하셨어요. constraint가 주어지면 constraint graph도 그릴 수 있어야 해요.",
      lead: "Cryptarithmetic은 각 글자가 서로 다른 숫자를 나타내는 덧셈 퍼즐이에요. TWO + TWO = FOUR에서 식이 성립하게 숫자를 넣어요. 15쪽이 빈칸, 16쪽이 답이에요.",
      items: [
        ["Variable", "글자 F, T, U, W, R, O 여섯 개와 받아올림(carry) X1, X2, X3 세 개예요. 받아올림을 variable로 만들어야 자리별 덧셈을 constraint로 쓸 수 있어요."],
        ["Domain", "0부터 9까지예요. 받아올림은 실제로는 0이나 1만 가능해요."],
        ["Constraint", "일의 자리부터 자리마다 하나씩 써요. alldiff(F, T, U, W, R, O)는 글자가 모두 다른 숫자라는 뜻이에요. O + O = R + 10 × X1은 일의 자리, X1 + W + W = U + 10 × X2는 십의 자리, X2 + T + T = O + 10 × X3은 백의 자리, X3 = F는 천의 자리예요. 보통 F ≠ 0, T ≠ 0도 추가해요."],
        ["Constraint graph", "오른쪽 그림이 이 문제의 constraint graph예요. 동그라미는 variable, 네모는 constraint예요. 맨 위 네모 하나가 alldiff로 여섯 글자 모두에 연결되고, 아래 네모들이 자리별 덧셈 constraint로 그 자리의 글자와 carry를 연결해요."],
        ["Higher-order", "constraint가 셋 이상의 variable을 묶으면 edge 하나로는 못 그려서 네모 node를 둬요. 즉 constraint가 주어지면 그래프를 그릴 수 있어야 해요."],
        ["해 하나", "734 + 734 = 1468이에요. T = 7, W = 3, O = 4, F = 1, U = 6, R = 8이에요. 일의 자리 4 + 4 = 8 = R(X1 = 0), 십의 자리 3 + 3 = 6 = U(X2 = 0), 백의 자리 7 + 7 = 14라서 O = 4, X3 = 1 = F예요."]] },

    { slide: "5-1-18", also: ["5-1-17"], h: "예: 스도쿠",
      lead: "스도쿠도 CSP로 쓸 수 있어요. 일부 칸은 이미 채워져 있어요.",
      items: [
        ["Variable", "각 빈칸이에요."],
        ["Domain", "1부터 9까지예요."],
        ["Constraint", "행 9개, 열 9개, 3 × 3 영역 9개로 27개의 alldiff(9칸이 모두 다른 숫자)예요. 18쪽 그림의 네모 세 개가 그중 일부(맨 위 행, 오른쪽 열, 오른쪽 위 영역)를 9칸에 연결한 모습이에요."],
        ["쌍별 부등식", "alldiff 대신 쌍별 부등식(두 칸씩 X ≠ Y) 여러 개로 바꿔 쓸 수도 있어요. 9칸 alldiff 하나는 9 × 8 / 2 = 36개의 X ≠ Y예요. 이렇게 하면 binary CSP가 돼요."],
        ["Unary constraint", "이미 채워진 칸은 variable 하나에만 걸린 constraint예요(예: 이 칸 = 8)."],
        ["Constraint의 차수", "unary, binary, higher-order는 constraint가 몇 개의 variable에 걸리느냐로 나눈 이름이에요. unary는 스도쿠의 주어진 칸, binary는 지도 색칠의 WA ≠ NT, higher-order는 복면산과 스도쿠의 alldiff예요."]] },

    { slide: "5-1-19", h: "예: Waltz algorithm",
      inclass: "교수님 설명이에요. junction(교차점)에 붙는 리스트가 constraint예요. 교차점마다 가능한 라벨 조합의 목록이에요. concave인지 convex인지가 domain이에요. 각 선이 concave(−)인지 convex(+)인지예요. Approach 부분(variable, constraint, solution)을 중요하게 짚으셨어요.",
      lead: "1970년대 David Waltz의 알고리즘이에요. 선으로만 그린 그림을 3D 입체로 해석하는, CSP로 푼 초기 AI 사례예요.",
      items: [
        ["문제", "입체 다면체의 선 그림이 대상이에요. 사람은 선 그림을 보면 바로 자동차로 읽지만, 컴퓨터는 '이 선이 튀어나온 모서리인지, 들어간 모서리인지'부터 정해야 해요. 오른쪽 위 정육면체 그림의 Y자 교차점(?)이 그런 고민의 예예요."],
        ["Variable", "각 교차점(junction)이에요. 선들이 만나는 점이에요."],
        ["Domain", "그 교차점에 모인 선들이 각각 convex(+)인지 concave(−)인지, 그리고 물체의 경계선인지의 조합이에요."],
        ["Constraint", "교차점 모양(L자, Y자, 화살표 모양 등)마다 물리적으로 가능한 라벨 조합의 목록이에요. 그리고 인접한 교차점끼리는 둘을 잇는 선에 같은 라벨을 붙여야 해요. 인접한 교차점들이 서로에게 constraint를 걸어요."],
        ["Solution", "물리적으로 실제로 만들 수 있는 3D 해석이에요."],
        ["예", "정육면체 가운데 Y자 교차점에서 세 선이 모두 convex(+)면 우리 쪽으로 튀어나온 모서리(정육면체를 바깥에서 봄), 모두 concave(−)면 방 구석을 안에서 본 거예요. 같은 그림이 두 가지로 해석되고, 이웃 교차점의 constraint가 어느 쪽인지 정해 줘요."]] }
  ],

  /* ---------- 마당 3. 막다른 성문: 5-2 슬라이드 1~7 ---------- */
  back: [
    { slide: "5-2-02", cover: "5-2-01", h: "CSP 풀기",
      lead: "5-2는 적은 CSP를 어떻게 푸는지예요. 5-1에서는 어떻게 적는지(variable, domain, constraint, constraint graph)를 배웠어요.",
      items: [
        ["번호와 표지", "소단원 번호는 5-1의 1~3에 이어 '4. Solving CSPs'로 시작해요. 출처는 UC Berkeley CS188이에요."],
        ["2쪽 그림", "탐정 로봇이 돋보기로 상자를 살피고 경찰 로봇이 보석 그림을 들고 있어요. 5-1 첫 슬라이드의 '숨은 보석 찾기'(identification problem)를 이어받아, 이제 실제로 보석(해)을 찾아내는 단계라는 뜻이에요."],
        ["이번 흐름 1", "CSP를 3장식 탐색 문제로 적어 봐요(standard search formulation)."],
        ["이번 흐름 2", "BFS와 DFS를 그대로 쓰면 왜 아까운지 봐요."],
        ["이번 흐름 3", "Backtracking search는 DFS에 개선 두 가지를 더한 거예요."],
        ["이번 흐름 4", "Backtracking을 더 빠르게 해요. filtering(forward checking, constraint propagation)과 ordering(MRV, LCV)이에요."]] },

    { slide: "5-2-03", h: "Standard search formulation",
      exam: "5-2 3쪽, 4쪽. 교수님: \"CSP의 스탠다드 포뮬레이션\", \"5-2 p3, p4\"",
      lead: "CSP도 결국 탐색 문제라서 3장의 탐색 문제 틀에 그대로 넣을 수 있어요. 단순하고 순진한 방법부터 시작해서 개선해 나가요.",
      items: [
        ["Path cost는 ???", "답은 의미가 없다예요. CSP는 identification problem(5-1)이라 어떤 순서로 칠했는지가 아니라 최종 assignment만 중요해요. 행동 하나가 variable 하나를 채우니 variable이 n개면 모든 해가 정확히 깊이 n에 있어요. 경로마다 길이가 같으니 비교할 것이 없어요."],
        ["예", "지도 색칠은 variable n = 7, domain 크기 d = 3이에요. 해는 언제나 깊이 7에 있고, 서로 다른 complete assignment는 3<sup>7</sup> = 2,187가지예요."],
        ["그림", "판사 로봇이 컨베이어로 실려 오는 색칠된 지도를 하나씩 판정해요. goal test(complete하고 모든 constraint를 만족하는가)를 하는 모습이에요."],
        ["마지막 줄", "이 정식화를 3장 알고리즘에 그대로 넣는 naive한 방법부터 보고, 다음 슬라이드들에서 개선해요."]],
      table: [["3장 요소", "CSP에서", "지도 색칠 예"],
        ["State", "partial assignment (값이 정해진 variable들)", "{WA = red, NT = green}"],
        ["초기 state", "빈 assignment {}", "아무 지역도 안 칠함"],
        ["행동 (successor function)", "미배정 variable 하나에 값 하나를 배정", "SA = blue 칠하기"],
        ["Goal test", "complete(모든 variable에 값)이고 모든 constraint를 만족", "7개 지역을 다 칠했고 이웃끼리 색이 다름"],
        ["Path cost", "???", "의미 없음"]] },

    { slide: "5-2-04", h: "BFS와 DFS를 쓰면",
      exam: "5-2 3쪽, 4쪽. 교수님: \"CSP의 스탠다드 포뮬레이션\", \"5-2 p3, p4\"",
      lead: "3장 알고리즘을 그대로 돌려 봐요. 오른쪽 위는 지도 색칠의 constraint graph, 아래는 호주 지도예요. 해는 전부 맨 아래(깊이 n = 7)에만 있어요.",
      items: [
        ["BFS", "얕은 것부터 가요. 루트는 빈 assignment {}이고, 변수 1개짜리 {WA = R}, {WA = B}, {WA = G}, {NT = R}...을 쭉 훑은 뒤 변수 2개짜리 {WA = R, NT = R}, {WA = R, NT = B}...를 훑어요. 해가 맨 아래뿐이라 위층을 모두 만들고서야 해에 닿아요. 사실상 트리 전체를 훑으니 나빠요. {WA = R, NT = R}처럼 이미 constraint를 어긴 assignment도 계속 늘려 가요(goal test를 끝에서만 하니까)."],
        ["트리가 얼마나 큰가", "variable 순서를 정하지 않으면 깊이 ℓ에서 가지가 (n − ℓ) × d개(남은 variable 아무거나 × 값 아무거나)라서 잎이 n! × d<sup>n</sup>개예요. 그런데 서로 다른 complete assignment는 d<sup>n</sup>개뿐이에요. 같은 assignment를 순서만 바꿔 n!번 중복해서 만드는 셈이에요. 지도 색칠(n = 7, d = 3)은 잎이 7! × 3<sup>7</sup> = 11,022,480개, 서로 다른 assignment는 3<sup>7</sup> = 2,187개예요."],
        ["DFS", "한 줄로 끝까지 내려가서 곧바로 complete assignment를 만들어 검사해요. 슬라이드는 'Perhaps more reasonable?'이라고 물음표를 붙여요. 적어도 complete한 해를 검사하는 것부터 시작하니 BFS보다는 나아요."],
        ["'In CSPs, it seems like IDS'", "CSP의 탐색 트리는 깊이 n에서 반드시 끝나요(최대 깊이 m = 해 깊이 d = n). 그래서 DFS가 무한 경로에 빠질 위험이 없어요. 메모리는 O(bm)으로 작고 정확히 해의 깊이까지만 내려가요. IDS가 얻으려던 장점(completeness와 적은 메모리)을 DFS가 그냥 가져요."],
        ["DFS의 낭비", "DFS가 WA = R, NT = R로 시작하면 두 이웃이 이미 같은 색인데도 Q, SA, NSW, V, T를 다 칠해 본 뒤(순서를 고정해도 3<sup>5</sup> = 243가지) goal test에서 모두 탈락시켜요. 처음 두 칸에서 바로 알 수 있던 실패예요. 이걸 고치는 것이 다음 슬라이드의 backtracking이에요."]],
      table: [["", "BFS", "DFS"],
        ["첫 complete assignment", "맨 마지막 층에 가서야", "바로(첫 경로 끝)"],
        ["메모리", "한 층 전체(거대)", "경로 하나와 형제들, O(bm)"],
        ["Completeness", "예", "예(깊이가 n으로 유한)"],
        ["남는 문제", "트리 전체를 훑어요", "constraint 위반을 끝에 가서야 알아요"]] },

    { slide: "5-2-05", also: ["5-2-06"], h: "Backtracking search",
      exam: "5-2 5쪽, 7쪽. 교수님: \"백트래킹 서치 뤼스닝\", \"5-2 p5 p7\". 5쪽은 제목 그림만 있어서 backtracking의 정의는 바로 다음 6쪽 내용이에요. 이 노트가 5쪽과 6쪽을 같이 다뤄요.",
      lead: "Backtracking search는 DFS에 아이디어 두 개를 더한 거예요. CSP를 푸는 기본적인 uninformed 알고리즘이고, 뒤에 나오는 filtering과 ordering은 모두 이 위에 얹어요.",
      items: [
        ["Idea 1: 한 번에 variable 하나", "assignment는 교환 법칙이 성립해요(commutative). WA를 먼저 칠하든 NT를 먼저 칠하든 {WA = red, NT = green}은 같아요. 그러니 variable 순서를 하나로 고정하고, 각 층에서는 그 차례의 variable 하나만 칠해요. 가지 수가 (n − ℓ) × d에서 d로 줄어 잎이 n! × d<sup>n</sup>에서 d<sup>n</sup>개가 돼요(지도 색칠: 약 1,100만에서 2,187)."],
        ["Idea 2: 가면서 constraint 검사", "이전 assignment와 충돌하지 않는 값만 고려해요. 값을 하나 놓을 때마다 이미 놓은 값들과 충돌하는지 바로 확인하고, 충돌하는 값은 아예 시도하지 않아요. 끝에서 한 번 하던 goal test를 한 칸씩 나눠서 하는 셈이라 incremental goal test라고 불러요. 검사에 약간의 계산이 들지만 틀린 가지를 통째로 잘라 내니 훨씬 이득이에요."],
        ["Backtrack", "어떤 variable에 넣을 값이 하나도 없으면 바로 이전 variable로 되돌아가(backtrack) 다음 값을 시도해요. 슬라이드는 이 이름이 최고는 아니라고 해요(not the best name). 되돌아가기는 DFS도 원래 하는 일이라 이름만으로는 무엇이 새로운지(idea 1, 2) 드러나지 않기 때문이에요."],
        ["Uninformed", "아직 '어느 variable부터, 어느 값부터'에 대한 똑똑한 기준이 없다는 뜻이에요. 그 기준이 뒤의 MRV와 LCV예요. 기본형만으로도 n-Queens를 n ≈ 25까지 풀어요."],
        ["BACKTRACK(assignment)", "assignment가 complete면 반환해요. ① var = 다음 차례 variable(idea 1). var의 domain에 있는 value마다, ② 충돌하지 않으면(idea 2) var = value를 추가하고 result = BACKTRACK(assignment)를 불러요. result가 실패가 아니면 반환하고, 실패면 var = value를 제거해요(되돌아가기). 모든 value가 안 되면 failure를 반환해요."],
        ["4-Queens로 따라가기", "Q<sub>k</sub>는 k행 퀸의 열이고 순서는 Q1부터 Q4예요. Q1 = 1, Q2 = 3(1, 2는 충돌)을 놓으면 Q3은 1~4 모두 충돌해서 되돌아가요. Q2 = 4, Q3 = 2로 가도 Q4가 모두 충돌하고, Q3과 Q2에 남은 값이 없어서 Q1 = 2로 되돌아가요. 그다음 Q2 = 4, Q3 = 1, Q4 = 3이고 해는 (2, 4, 1, 3)이에요."]] },

    { slide: "5-2-07", h: "Backtracking 예",
      exam: "5-2 5쪽, 7쪽. 교수님: \"포워드 체킹 백트래킹 서치\", \"5-2 p5, p7\"(p6~7이 아니라 p7). 교수님이 backtracking search를 forward checking(9쪽)과 같이 말씀하셨어요. 다음 마당의 forward checking도 꼭 같이 봐요.",
      lead: "지도 색칠에 backtracking을 돌린 search tree예요. variable 순서는 WA, NT, Q, ...로 고정했어요(idea 1).",
      items: [
        ["1층", "WA에 red, green, blue로 가지가 3개예요. 아직 걸리는 constraint가 없어요."],
        ["2층", "WA = red 아래에서 NT는 green, blue 둘뿐이에요. NT = red는 WA와 이웃이라 충돌하므로 아예 만들지 않아요(idea 2). 그냥 BFS나 DFS였다면 이 가지도 만들었을 거예요."],
        ["3층", "WA = red, NT = green 아래에서 Q는 red 또는 blue예요. Q = green은 NT와 충돌해요. Q = red는 괜찮아요. Q는 WA와 붙어 있지 않으니까요."],
        ["그림", "왼쪽 가지만 펼친 것이고 같은 방식으로 깊이 7까지 내려가요. 어느 variable에서 넣을 값이 하나도 남지 않으면 바로 위 variable로 돌아가 다음 값을 시도해요."],
        ["막히는 가지", "WA = red, NT = green, Q = blue를 고른 가지는 나중에 SA 차례에서 막혀요. SA는 WA(red), NT(green), Q(blue) 모두와 이웃이라 넣을 색이 없기 때문이에요. 결국 되돌아와 Q = red 가지로 가요. 이 실패를 SA 차례가 오기 전에 미리 알아채는 법이 뒤의 forward checking이에요."]] }
  ],

  /* ---------- 마당 4. 깃발 거두기: 5-2 슬라이드 8~10 ---------- */
  filter: [
    { slide: "5-2-08", h: "Backtracking 개선하기",
      lead: "범용 아이디어들이 속도를 크게 높여 줘요. A*의 heuristic과 달리 이것들은 여러 문제에 두루 적용돼요.",
      items: [
        ["Filtering", "피할 수 없는 실패를 일찍 알아챌 수 있을까? 하는 방향이에요."],
        ["Ordering", "다음에 어느 variable을 배정할까, 그 variable의 값은 어떤 순서로 시도할까 하는 방향이에요."],
        ["Structure", "문제의 구조를 활용할 수 있을까? 하는 방향이에요. 이 강의안에는 없고, 5-1의 'Tasmania는 independent subproblem'이 맛보기예요."],
        ["범용(general-purpose)이라는 점", "3장 A*의 heuristic h(n)(직선 거리, 맨해튼 거리)은 그 문제 전용이라 문제마다 새로 설계해야 했어요. 여기 아이디어들은 CSP의 공통 형식(variable, domain, constraint)만 봐서 지도 색칠이든 스도쿠든 N-Queens든 코드 그대로 적용돼요. 5-1에서 말한 'CSP라는 형식으로 쓰면 범용 알고리즘을 쓸 수 있다'의 실제 보상이에요."]],
      table: [["방향", "묻는 질문", "이번 강의안"],
        ["Filtering", "어차피 실패할 가지를 미리 알 수 있나?", "forward checking, constraint propagation (9~10쪽)"],
        ["Ordering", "다음에 어느 variable? 그 variable의 값은 어떤 순서로?", "MRV (11쪽), LCV (12쪽)"],
        ["Structure", "constraint graph의 모양을 이용할 수 있나?", "이 강의안에는 없음"]] },

    { slide: "5-2-09", h: "Filtering: forward checking",
      lead: "Filtering은 안 칠한 variable마다 남은 domain을 들고 다니며, 어차피 안 될 값을 미리 지우는 거예요.",
      items: [
        ["Forward checking", "variable X에 값을 놓으면 X와 constraint로 연결된 미배정 variable의 domain에서 그 값과 충돌하는 값을 지워요. 기존 assignment에 더했을 때 constraint를 어기게 되는 값을 지우는 거예요."],
        ["표 읽는 법", "그림의 표는 위에서부터 한 줄이 assignment 하나를 한 뒤의 domain이에요(넓은 막대는 배정됨). 처음에는 모두 {R, G, B}예요."],
        ["빈 domain", "3에서 SA의 domain이 비었어요(화살표). SA는 아직 칠하지도 않았지만 넣을 색이 없다는 것이 확정이라 이 가지는 실패예요. 바로 되돌아가요. 보통의 backtracking이라면 SA 차례가 올 때까지 내려가서야 알았을 실패를 미리 잡은 거예요. '피할 수 없는 실패를 일찍 알아채기'예요."],
        ["표의 V 칸", "원 그림에는 V 칸에 세 색이 그려져 있지만, 지도에서 보듯 V = blue로 배정된 상태예요."],
        ["한계", "forward checking은 방금 놓은 variable에서 그 이웃으로만 정보를 보내요. 미배정 variable끼리는 서로 검사하지 않아요. 이 한계가 다음 슬라이드의 주제예요."]],
      table: [["배정", "지워지는 값", "바뀐 domain"],
        ["1 WA = red", "NT, SA의 red", "NT {G, B}, SA {G, B}"],
        ["2 Q = green", "NT, SA, NSW의 green", "NT {B}, SA {B}, NSW {R, B}"],
        ["3 V = blue", "SA, NSW의 blue", "NSW {R}, SA { } 비었어요"]] },

    { slide: "5-2-10", h: "Constraint propagation",
      example: "대표적인 constraint propagation 방법이 arc consistency예요. constraint graph의 edge X에서 Y마다 'X의 값마다 Y에 맞는 값이 있는가'를 검사해서 없으면 X에서 그 값을 지우고, 지운 영향을 다시 이웃에게 전파해요. 이번 강의안에는 아직 나오지 않는 교재의 다음 내용이에요.",
      lead: "Forward checking은 정보를 assigned에서 unassigned로 전파하지만, 모든 실패를 일찍 잡아내지는 못해요.",
      items: [
        ["못 잡는 실패", "앞 슬라이드의 2(WA = red, Q = green) 직후 상태예요. NT {B}, SA {B}라서 둘 다 파랑만 남았어요. NT와 SA는 이웃이라 둘 다 파랑일 수 없어요. 이 시점에 이미 실패가 확정인데 forward checking은 알아채지 못하고 V까지 내려간 뒤에야 잡았어요."],
        ["왜 못 잡았나", "forward checking은 assigned에서 unassigned 방향만 봐요(밑줄). WA를 놓으면 WA-NT, WA-SA를, Q를 놓으면 Q-NT, Q-SA, Q-NSW를 검사할 뿐이에요. 미배정 variable끼리의 constraint인 NT-SA는 검사하지 않아요."],
        ["Constraint propagation", "한 constraint에서 알게 된 사실을 다른 constraint로 이어서 추론하는 거예요('constraint에서 constraint로'). 예를 들어 NT에는 blue뿐이면 NT-SA constraint에 따라 SA에서 blue를 지우고, SA의 domain이 비어 실패를 알아요. 미배정 variable끼리도 서로 domain을 줄여 줘요."]],
      table: [["", "Forward checking", "Constraint propagation"],
        ["정보 흐름", "assigned에서 unassigned로(한 걸음)", "constraint에서 constraint로(연쇄, 미배정끼리도)"],
        ["이 예에서", "V = blue까지 가서야 실패를 찾아요", "Q = green 직후 바로 찾아요"],
        ["비용", "싸요", "계산은 더 들지만 더 일찍 잡아요"]] }
  ],

  /* ---------- 마당 5. 문지기 순서: 5-2 슬라이드 11~12 ---------- */
  order: [
    { slide: "5-2-11", h: "Ordering 1: MRV",
      lead: "지금까지는 variable 순서를 아무렇게나 고정했어요. MRV는 매번 남은 값이 가장 적은 variable을 다음으로 골라요(filtering으로 줄어든 domain 기준).",
      items: [
        ["정의", "Variable ordering 중 Minimum Remaining Values(MRV)는 domain에 남은 합법적인 값이 가장 적은 variable을 골라요."],
        ["지도 예", "WA = red, NT = green을 칠하고 나면 SA는 WA, NT 둘 다와 이웃이라 남은 값이 {blue} 하나뿐이에요. Q는 {red, blue}, NSW와 V는 세 색 그대로예요. 그래서 MRV는 SA를 먼저 골라 blue를 칠해요(4번째 지도)."],
        ["왜 최소인가", "'Why min rather than max?'의 답이에요. variable은 어차피 전부 배정해야 해요(must assign every variable eventually). 그래서 variable 순서는 '무엇을 할지(not which to do)'를 바꾸지 않아요. 바꾸는 것은 '언제 실패를 알아내느냐(when to find out it fails)'예요."],
        ["Fail-fast", "남은 값이 적은 variable은 가장 막히기 쉬운 곳이에요. 어차피 거기서 막힐 거라면 트리 위쪽에서 일찍 막히는 게 나아요. 깊은 곳에서 막히면 그 위에서 만든 수많은 가지가 다 헛수고가 돼요. 남은 값이 0개인 variable이 있으면 MRV는 그것을 바로 골라 즉시 실패시켜요."],
        ["다른 이름", "most constrained variable, 또는 fail-fast ordering이라고도 불러요. 그림은 길이 두 갈래로 나뉘는데 병사가 괴물이 있는 쪽으로 먼저 달려가 부딪혀 봐요. 어려운 쪽부터 확인하는 fail-fast예요."],
        ["Degree heuristic (강의안 밖 보충)", "처음처럼 모든 variable이 3개씩으로 동점일 때는 degree heuristic, 즉 다른 미배정 variable과 constraint가 가장 많은 variable으로 고르는 경우가 많아요. 지도 색칠에서는 이웃이 5개(WA, NT, Q, NSW, V)인 SA예요."]] },

    { slide: "5-2-12", h: "Ordering 2: LCV",
      lead: "Variable을 골랐으면 이제 그 variable에 어떤 값부터 넣어 볼지예요.",
      items: [
        ["정의", "Value ordering 중 Least Constraining Value(LCV)는 variable이 정해지면 가장 덜 제약하는 값을 골라요. 남은 variable들의 값을 가장 적게 지우는 값이에요."],
        ["계산 비용", "이를 알아내려면 계산이 좀 필요할 수 있어요(예: filtering을 다시 돌려 보기, rerunning filtering). 각 값이 이웃에서 몇 개를 지우는지 세려면 값마다 filtering을 한 번씩 돌려 봐야 해서 공짜가 아니에요."],
        ["그림의 예", "WA = red, NT = green 다음 Q를 칠할 차례예요. Q에 넣을 수 있는 값은 red 또는 blue예요. Q = red는 NSW에서 red만 지워서 SA {B}가 그대로라 계속 갈 수 있어요. Q = blue는 SA에서 blue, NSW에서 blue를 지워서 SA가 비어 바로 막혀요. 그래서 LCV는 Q = red를 먼저 시도해요."],
        ["왜 가장 적게인가", "'Why least rather than most?'의 답이에요. 변수는 전부 배정해야 하지만(must assign every VARIABLE) 값은 하나만 맞으면 돼요. 모든 값을 다 시도할 필요가 없어요(do NOT have to try all the VALUES). 그러니 성공할 가능성이 가장 높은 값, 즉 이웃에게 여지를 가장 많이 남기는 값부터 넣는 게 유리해요. 처음 고른 값이 통하면 나머지 값은 아예 볼 필요가 없어요."],
        ["그림", "MRV 그림과 반대로 병사가 괴물을 피해 안전한 문 쪽으로 걸어가요."],
        ["MRV와 LCV 비교", "MRV는 다음 variable을 골라요. 기준은 남은 값이 가장 적은 variable이고 전략은 실패를 빨리(fail-fast)예요. variable은 모두 배정해야 하니 막힐 곳을 먼저 확인해요. LCV는 그 variable의 값 순서를 정해요. 기준은 이웃을 가장 적게 제약하는 값이고 전략은 성공할 것부터예요. 값은 하나만 통하면 되니 통할 것 같은 값부터 넣어요."],
        ["외우는 법", "MRV는 가장 까다로운 variable부터, LCV는 가장 너그러운 값부터예요. 둘 다 '최소'지만 줄이는 대상이 달라요. MRV는 내 선택지가 가장 적은 것, LCV는 남의 선택지를 가장 적게 빼앗는 것이에요."]],
      table: [["", "Q = red (위)", "Q = blue (아래)"],
        ["지워지는 값", "NSW에서 red", "SA에서 blue, NSW에서 blue"],
        ["결과", "SA {B} 그대로, 계속 가능", "SA { } 바로 막힘"],
        ["LCV", "먼저 시도", "나중에"]] }
  ]
};
