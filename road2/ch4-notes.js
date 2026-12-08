/* 4장 개념 노트. 마당마다 놀이 뒤에 슬라이드 순서대로 한 쪽씩 넘겨 봐요.
   개념 이름은 강의처럼 영어, 설명은 한국어. 작업실 ai.html의 슬라이드 설명(x)을 빠짐없이 정리했어요.
   exam: 교수님이 짚은 출제 쪽(ai.html QR), example: 예시(ai.html e)
   쪽 하나 = { slide: 크게 보일 슬라이드, also: 같은 쪽에 묶인 슬라이드, cover: 안 띄우는 표지 슬라이드, h: 제목, lead: 큰 글씨 요약,
              items: [[개념, 설명], ...], table: [[머리...], [칸...], ...] } */

const NOTES = {

  /* ---------- 4-1 1~12쪽: local search의 뜻부터 hill climbing까지 ---------- */
  hill: [
    { slide: "4-1-02", cover: "4-1-01", h: "Local search",
      exam: "4-1 2쪽, 4쪽. 교수님: \"솔루션을 로컬 서치에 관련된 거\", \"패스는 상관없다\"",
      example: "미로 탈출(3장)은 어느 길로 갔는지가 답이지만, 8-queens는 마지막 배치만 답이에요. 뒤쪽이 local search가 어울리는 문제예요.",
      lead: "3장 탐색은 시작에서 goal까지의 경로를 찾았어요. local search는 경로를 버리고 좋은 state 하나만 찾아요.",
      items: [
        ["Local search", "current state 하나만 들고 neighbor state로 조금씩 옮겨 가며 더 좋은 state를 찾아요. 지나온 길은 기억하지 않아요."],
        ["왜 경로가 필요 없나", "N-queens의 답은 퀸을 어떤 순서로 옮겼는지가 아니라 마지막 배치예요. 이런 문제는 state 자체가 답이에요."],
        ["단점", "체계적이지 않아요(not systematic). 3장처럼 모든 가능성을 빠짐없이 훑지 않으니 해가 있어도 못 찾을 수 있어요."],
        ["장점", "memory를 거의 안 써요(current state 하나). state가 실수라 무한히 많은 continuous space에서도 돌아가요."],
        ["Optimization problem", "목표가 조건 만족이 아니라 objective function 값이 가장 좋은 state를 찾는 문제예요. local search가 잘 맞아요."],
        ["산 오르기 비유", "그림의 산꼭대기 사원이 objective function이 가장 높은 state예요. 이 단원 내내 산을 오르는 그림으로 설명해요."]
      ] },
    { slide: "4-1-03", h: "Iterative improvement",
      example: "TSP iterative improvement: 완성된 순회 경로에서 두 간선을 끊고 다시 잇는 작은 수정(2-opt)을 반복해 총 길이를 줄여 가요.",
      lead: "local search가 다루는 문제는 두 종류이고, 둘 다 state가 완성된 후보예요.",
      items: [
        ["Constraint satisfaction", "조건을 만족하는 배치면 아무거나 돼요. 예: N-queens는 서로 공격하지 않는 배치면 돼요."],
        ["Optimization", "가장 좋은 배치를 찾아요. 예: TSP(traveling salesperson problem)는 모든 도시를 한 번씩 들르는 가장 짧은 순회 경로예요. 오른쪽 그림의 빨간 간선처럼 순회에 쓸 간선을 골라요."],
        ["Complete-state", "3장의 8-puzzle은 아직 안 풀린 판(중간 state)을 거쳐 갔어요. 여기서는 모든 state가 퀸 8개가 다 놓인 판, 완성된 순회 경로처럼 완전한 후보예요."],
        ["Iterative improvement", "그 후보를 조금씩 고쳐 더 좋게 만드는 방식이에요. current state 하나만 유지해요."]
      ] },
    { slide: "4-1-04", h: "Local search와 tree search의 차이",
      exam: "4-1 2쪽, 4쪽. 교수님: \"패스는 상관없다\"",
      lead: "3장 tree search와 세 가지가 달라요. 그래서 memory가 상수예요.",
      items: [
        ["State마다 점수", "3장은 goal인지 아닌지만 있었어요. 여기서는 모든 state에 얼마나 좋은지(utility)가 매겨져요."],
        ["Initial state, path cost가 없어도 됨", "정해진 출발점 없이 아무 데서나 시작해도 되고, 경로와 경로 비용도 필요 없어요."],
        ["Search tree가 없음", "current state 하나만 저장하니 memory가 상수예요."],
        ["쓰이는 곳", "state가 너무 많거나 continuous인 공간, 그리고 행동하면서 동시에 탐색하는 online search에도 쓸 수 있어요."]
      ],
      table: [["알고리즘", "저장하는 것", "공간"],
        ["BFS", "frontier + reached 표", "O(b<sup>d</sup>)"],
        ["A*", "frontier + reached 표", "O(b<sup>d</sup>)"],
        ["DFS / IDS", "현재 경로 + 형제들", "O(bd)"],
        ["Local search", "current state", "상수"]] },
    { slide: "4-1-05", h: "State-space landscape",
      example: "안개 낀 산에서 발밑 경사만 보고 오르면 가장 가까운 봉우리에 서는데, 그게 최고봉인지는 몰라요. 헬기로 아무 데나 다시 내려놓고 또 오르면(random restart) 언젠가는 최고봉에 서요.",
      lead: "이 단원의 핵심 그림이에요. 가로축은 state space, 세로축은 objective function 값 u(s), 즉 높이예요.",
      items: [
        ["Global maximum", "가장 높은 봉우리예요. 우리가 찾고 싶은 곳이에요."],
        ["Local maximum", "주변보다는 높지만 global maximum은 아닌 작은 봉우리예요. 여기 서면 어느 쪽도 내리막이라 멈춰요."],
        ["Flat local maximum", "평평한 봉우리예요. 더 올라갈 곳이 없어요."],
        ["Shoulder", "평평하지만 지나가면 다시 오르막이 나오는 구간이에요."],
        ["Current state", "지금 서 있는 곳이에요."],
        ["갇히는 이유와 탈출", "오르막으로만 가면(hill climbing) 가까운 local maximum에 도착해 멈춰요. 가장 단순한 탈출법은 임의의 state에서 다시 시작하는 random restart(13쪽)예요."]
      ] },
    { slide: "4-1-06", h: "Convex, non-convex optimization",
      example: "y = x²는 convex예요. 2x = 0에서 x = 0이 유일한 최솟값이에요. y = x⁴ − 3x²는 non-convex예요. x = 0은 local maximum, x = ±√1.5가 global minimum이라 어느 쪽으로 출발하느냐에 따라 다른 골짜기에 닿아요.",
      lead: "landscape 모양에 따라 문제의 난이도가 갈려요.",
      items: [
        ["Convex", "그릇 모양이라 봉우리(또는 골짜기)가 하나뿐이에요. 어디서 출발하든 내리막을 따라가면 같은 바닥에 닿고, 미분해서 f′(x) = 0인 점을 풀면 바로 답이에요. local optimum이 곧 global optimum이에요."],
        ["Non-convex", "울퉁불퉁해서 봉우리와 골짜기가 많아요. 출발점에 따라 엉뚱한 local optimum에 갇히고, 기울기가 0인 점이 수없이 많아 미분만으로는 못 풀어요."],
        ["그래서 필요한 것", "현실 문제(신경망 학습 등)는 대부분 non-convex예요. 그래서 random restart, simulated annealing, beam search, genetic algorithm처럼 local optimum을 벗어나는 기법이 필요해요."]
      ] },
    { slide: "4-1-07", h: "Hill climbing (greedy local search)",
      exam: "4-1 7쪽, 12쪽. 교수님: \"힐 클라이밍에 대한 거\"",
      example: "안개 속에서 발밑 경사만 보고 산을 올라요. 가장 가까운 봉우리까지는 확실히 가지만, 더 높은 옆 산이 있어도 몰라요.",
      lead: "가장 단순한 local search예요. 지금 위치에서 가장 가파르게 오르는 쪽으로 한 발씩 가요.",
      items: [
        ["규칙 세 줄", "1) 아무 데서나 시작한다. 2) neighbor 중 가장 좋은 곳으로 한 발 간다. 3) 더 좋은 neighbor가 없으면 끝낸다."],
        ["Greedy", "3장 greedy best-first search와 같은 뜻이에요. 당장 눈앞의 값만 보고 두세 걸음 뒤를 내다보지 않아요."],
        ["Incomplete, not optimal", "더 오를 데가 없으면 멈추는데, 그곳이 global maximum이라는 보장이 없어요."],
        ["Frontier가 없음", "neighbor를 만들어 보고 가장 좋은 하나로 옮기면 나머지는 버려요."]
      ] },
    { slide: "4-1-08", h: "Minimization, maximization",
      example: "N-queens에서 충돌 수 h를 최소화하는 것은 −h를 최대화하는 것과 같아요. 10~11쪽은 최소화로 적혀 있어요.",
      lead: "max f(x)와 min(−f(x))는 부호만 다른 같은 문제예요.",
      items: [
        ["최소화가 더 흔함", "실제 문제는 비용, 오차, 충돌 수처럼 작을수록 좋은 값을 다룰 때가 많아요."],
        ["뒤집은 landscape", "오른쪽 그림은 05쪽 landscape를 위아래로 뒤집은 거예요. 봉우리가 골짜기가 되고 오르기가 내려가기가 돼요."],
        ["Hill climbing = gradient descent", "그래서 hill climbing과 gradient descent(25쪽)는 같은 아이디어예요."],
        ["읽는 법", "이 단원 슬라이드는 어떤 건 Maximization, 어떤 건 Minimization으로 적혀 있어요. 부등호 방향만 뒤집어 읽으면 돼요."]
      ] },
    { slide: "4-1-09", h: "Hill climbing algorithm",
      exam: "4-1 9쪽. 교수님: \"슈도 코드 낼 수도\", \"힐 클라이밍 베리언트\"",
      lead: "가장 좋은 neighbor로 옮기고, neighbor가 지금보다 좋지 않으면 바로 멈춰요.",
      items: [
        ["반환값", "의사코드의 반환값이 local maximum인 state라고 적혀 있어요. global maximum은 약속하지 않아요."],
        ["최소화 버전", "부등호를 ≥로 바꾸면 돼요."],
        ["Successor가 많을 때", "successor가 수천 개면 전부 만들어 비교하기 비싸서 first-choice가 유리해요."],
        ["Stochastic 변형의 장점", "확률적 변형들은 덜 greedy해서 local optimum에 덜 갇히기도 해요."],
        ["다음과의 연결", "15쪽 simulated annealing은 first-choice hill climbing을 바탕으로 해요."]
      ],
      table: [["변형", "successor 생성", "이동"],
        ["Steepest-ascent", "전부", "가장 가파른 오르막"],
        ["Stochastic", "전부", "오르막 중 무작위 하나"],
        ["First-choice", "한 번에 하나", "처음 만난 오르막"]] },
    { slide: "4-1-10", also: ["4-1-11"], h: "8-queens에 hill climbing 쓰기",
      example: "h 세는 법: 두 퀸이 같은 행이면 1, 같은 대각선(행 차이 = 열 차이)이면 1. 모든 쌍(28쌍)에 대해 세면 h예요.",
      lead: "충돌 h를 0으로 만드는 최소화 문제예요. 두 번 옮겨서 h = 5에서 2, 0으로 풀린 예가 나와요.",
      items: [
        ["State", "열마다 퀸 하나씩 8개예요. 열은 고정이고 행만 바뀌어요. state 수는 8<sup>8</sup>, 약 1,700만 개예요."],
        ["Action", "퀸 하나를 같은 열의 다른 행으로 옮겨요. 그래서 neighbor는 8 × 7 = 56개예요."],
        ["Heuristic h", "서로 공격하는 퀸 쌍의 수예요(같은 행, 같은 열, 같은 대각선). 해는 h = 0이에요."],
        ["10쪽 오른쪽 판", "지금 h = 17이에요. 칸마다 적힌 숫자는 그 열의 퀸을 그 칸으로 옮기면 h가 얼마가 되는지예요. 가장 작은 12가 여러 칸에 있어서 steepest-ascent는 그중 하나를 골라요."],
        ["11쪽 세 판", "h가 5, 2, 0으로 줄어요. 판 위의 선은 공격 관계예요. 두 번 옮겨서 해결했어요."]
      ] },
    { slide: "4-1-12", h: "Local maximum, ridge, plateau",
      exam: "4-1 7쪽, 12쪽. 교수님: \"힐 클라이밍에 대한 거\"",
      example: "수행 결과(교재): 8-queens에서 random state로 시작한 steepest-ascent는 약 14%만 해를 찾고 86%는 local optimum에 갇혀요. 대신 매우 빨라서 평균 3~4걸음이면 끝나요.",
      lead: "hill climbing이 멈춰 버리는 세 가지 지형이에요. 그래서 hill climbing은 complete도 optimal도 아니에요.",
      items: [
        ["Local maximum", "모든 neighbor가 더 낮으니 멈춰요. global maximum이 아닌데도요."],
        ["Ridge", "비스듬히 뻗은 산등성이예요(오른쪽 위 그림). 허용된 이동(빨간 화살표, 축 방향)이 능선과 어긋나 있어서 어느 한 걸음도 내리막처럼 보여요. 능선을 따라 오르는 길이 있지만 한 걸음씩으로는 못 찾아요."],
        ["Plateau", "평평해서 어느 neighbor도 더 좋지 않아요(아래 그림의 빨간 동그라미). 09쪽 코드는 더 좋은 neighbor가 없으면 끝내니, 조금만 더 가면 오르막인 shoulder에서도 멈춰요."],
        ["Sideways move", "옆으로 가는 이동을 몇 번 허용하면 shoulder는 건널 수 있어요. 하지만 flat local maximum에서는 무한 루프가 되니 횟수 제한이 필요해요."],
        ["다음 슬라이드", "13쪽부터 이 약점을 보완하는 기법이 나와요."]
      ] }
  ],

  /* ---------- 4-1 13쪽 ---------- */
  restart: [
    { slide: "4-1-13", h: "Local optimum 예시, random restart",
      example: "수행 결과(교재): 8-queens는 성공하는 시도가 평균 4걸음, 막히는 시도가 평균 3걸음이에요. 약 7번 가운데 6번 막히고 1번 성공하니 3 × 6 + 4 = 22걸음 안팎에 해를 찾아요. state가 1,700만 개인 것에 비하면 매우 빨라요. 300만-queens도 1분 안에 풀어요.",
      lead: "슬라이드의 체스판은 h = 1인데 어떤 퀸을 어디로 옮겨도 h가 1 이상이라 멈춘 local optimum이에요.",
      items: [
        ["체스판", "빨간 화살표의 두 퀸이 대각선으로 서로 공격해서 h = 1이에요. 해(h = 0)가 코앞인데 한 번에 퀸 하나만 옮기는 이동으로는 못 가요."],
        ["Random-restart hill climbing", "갇히면 완전히 다른 임의의 state에서 처음부터 다시 올라요. 단순하지만 강력해요."],
        ["몇 번 하면 되나", "hill climbing 한 번이 성공할 확률이 p면 평균 1/p번 시도하면 해를 찾아요. 8-queens는 p ≈ 0.14라서 약 7번이에요."],
        ["왜 언젠가는 찾나", "봉우리가 아무리 많아도 출발점을 계속 바꾸면 언젠가 global maximum 쪽 비탈에 떨어져요."],
        ["어디에나 붙임", "이 전략은 확률적 요소가 있는 어떤 알고리즘에도 붙일 수 있어요."]
      ] }
  ],

  /* ---------- 4-1 14~18쪽 ---------- */
  anneal: [
    { slide: "4-1-15", also: ["4-1-14"], h: "Simulated annealing",
      exam: "4-1 15쪽, 16쪽. 교수님: \"시뮬레이티드 어닐링\"",
      example: "ΔE = 10일 때 수용 확률: T = 100이면 e<sup>−0.1</sup> ≈ 0.90, T = 10이면 e<sup>−1</sup> ≈ 0.37, T = 1이면 e<sup>−10</sup> ≈ 0.00005. 같은 손해라도 온도가 낮으면 거의 안 받아요.",
      lead: "hill climbing은 내리막을 절대 안 가서 갇히고, random walk는 내리막을 마구 가서 비효율적이에요. 둘을 섞어 bad move도 가끔 받되 갈수록 덜 받아요.",
      items: [
        ["이름", "금속을 뜨겁게 달궜다가 천천히 식히면(annealing) 원자가 안정된 결정을 이뤄요. 뜨거울 때는 원자가 자유롭게 움직이고 식으면 자리를 잡아요."],
        ["Temperature T", "처음엔 T가 높아 bad move도 거의 다 받아 넓게 돌아다녀요. T가 낮아질수록 bad move를 거의 안 받아 봉우리에 정착해요."],
        ["알고리즘(15쪽, 최대화)", "09쪽 first-choice hill climbing에 규칙 하나를 더했어요. random successor next를 뽑아 ΔE = VALUE(current) − VALUE(next)를 계산해요."],
        ["이동 규칙", "ΔE ≤ 0이면(next가 같거나 좋음) 그냥 가요. ΔE > 0이면(next가 나쁨) 확률 e<sup>−ΔE/T</sup>로만 가요."],
        ["확률의 성질", "e<sup>−ΔE/T</sup>는 ΔE가 클수록(많이 나빠질수록) 작고, T가 클수록(초반일수록) 커요."],
        ["종료", "T는 schedule(t)가 정하고, T = 0이 되면 끝나요."],
        ["Boltzmann distribution", "오른쪽 그래프는 e<sup>x</sup> 곡선이에요. 아래 식 p<sub>i</sub> ∝ e<sup>−ε<sub>i</sub>/(kT)</sup>는 물리학에서 온도 T인 계가 에너지 ε<sub>i</sub>인 state에 있을 확률이고, 이 식을 그대로 빌려왔어요."],
        ["최소화 버전", "ΔE = VALUE(next) − VALUE(current)로 바꿔요."]
      ] },
    { slide: "4-1-16", also: ["4-1-17"], h: "Temperature, cooling schedule",
      exam: "4-1 15쪽, 16쪽. 교수님: \"시뮬레이티드 어닐링\"",
      example: "Exponential cooling, T0 = 100, a = 0.9: t = 10에서 T ≈ 35, t = 50에서 T ≈ 0.5. 50단계쯤이면 사실상 hill climbing으로 바뀌어요.",
      lead: "16쪽은 T별 수용 확률, 17쪽은 T를 시간 t에 따라 낮추는 규칙이에요.",
      items: [
        ["16쪽 그래프 축", "가로축은 −ΔE(왼쪽일수록 더 나쁜 이동), 세로축은 수용 확률 e<sup>−ΔE/T</sup>예요."],
        ["T = 100 (파랑)", "거의 평평해요. 100만큼 나빠져도 37%로 받아요. 초반, 자유롭게 돌아다니는 단계예요."],
        ["T = 10 (빨강)", "10만큼 나빠지면 37%, 40이면 2%로 받아요."],
        ["T = 1 (하늘)", "1만 나빠져도 37%, 5면 0.7%예요. 사실상 오르막만 가요. 후반, 정착 단계예요."],
        ["17쪽 그래프", "Classic(검정)은 t = 100에서도 T/T0 ≈ 0.2라 아직 뜨겁고, Exponential(α = 0.8)은 금방 0에 붙어요."],
        ["T0와 멈춤", "T0는 처음에 거의 다 받아들여질 만큼 크게 잡고, T가 작은 값 아래로 떨어지면 멈춰요."],
        ["속도 맞추기", "너무 빨리 식히면 local optimum에 갇히고, 너무 천천히 식히면 오래 걸려요. 어떤 schedule이 좋은지는 문제마다 달라 시행착오로 찾아요."]
      ],
      table: [["Cooling schedule", "식", "특징"],
        ["Classic", "T0 / log(1 + t)", "매우 느리게 식음(이론적 보장용)"],
        ["Exponential", "T0 × a<sup>t</sup> (0.8 < a < 1)", "매 단계 일정 비율로 식음, 실무에서 흔함"],
        ["Fast", "T0 / (1 + t)", "초반에 급격히 식음"]] },
    { slide: "4-1-18", h: "Simulated annealing의 성질",
      lead: "충분히 천천히 식히면 확률 1로 global optimum에 수렴한다는 정리가 있어요. 다만 그 속도는 실용적이지 않아요.",
      items: [
        ["이론", "classic schedule T0/log(1 + t)처럼 온도를 충분히 천천히 내리면 확률 1로 global optimum에 수렴해요."],
        ["고온", "거의 모든 이동을 받아요. random walk처럼 공간 전체를 둘러봐요."],
        ["중간 온도", "큰 손해는 거절하고 작은 손해는 받아요. 작은 봉우리에 갇혀도 조금 내려갔다가 옆의 더 큰 봉우리로 넘어갈 수 있어요."],
        ["저온", "손해를 거의 안 받아요. hill climbing처럼 지금 봉우리의 꼭대기로 정착해요."],
        ["현실", "충분히 천천히는 state 수에 지수적인 시간이라 너무 느려요. 그래서 적당히 빠른 schedule로 충분히 좋은 해를 노리고, cooling schedule과 local move(neighbor 만드는 방식)는 문제마다 실험으로 정해요."],
        ["쓰인 곳", "1980년대 초 VLSI 칩 배치 문제에 쓰이며 유명해졌고, 지금도 스케줄링, 배치 같은 combinatorial optimization에 널리 쓰여요."]
      ] }
  ],

  /* ---------- 4-1 19~20쪽 ---------- */
  beam: [
    { slide: "4-1-19", h: "Local beam search",
      exam: "4-1 19쪽. 교수님: \"로컬 빔 서치에 대한 것\"",
      example: "k = 1이면 hill climbing, k = ∞이면 모든 state를 다 보는 완전 탐색이에요. 그 사이의 적당한 k(예: 수십~수백)를 써요. 자연어 번역, 음성 인식의 decoding에도 beam search를 써요.",
      lead: "state 하나 대신 k개를 동시에 들고 가요(k = beam width). successor를 한데 모아 가장 좋은 k개만 남겨요.",
      items: [
        ["순서", "1) random state k개로 시작해요. 2) k개 각각의 successor를 전부 만들어요. 3) 그 전체에서 가장 좋은 k개만 남겨요. 4) 반복해요."],
        ["Random restart와 다른 점", "random restart k번은 k개의 탐색이 따로 돌아서 서로 몰라요. beam search는 3단계에서 successor를 한데 모아 비교하니, 가망 없는 state의 successor는 버려지고 유망한 state의 successor 여러 개가 살아남아요. 이것이 k개가 정보를 공유한다(소통한다)는 뜻이에요."],
        ["k가 너무 작으면", "모두 같은 봉우리로 몰려 사실상 hill climbing이 돼요(local optimum으로 붕괴)."],
        ["k가 너무 크면", "거의 모든 state를 보는 완전 탐색이 되어 비효율적이에요."],
        ["Stochastic beam search", "붕괴를 막으려고 best k 대신 값에 비례한 확률로 k개를 뽑는 방법도 있어요. 20쪽 genetic algorithm의 selection과 같은 발상이에요."]
      ] },
    { slide: "4-1-20", h: "Genetic algorithm (GA)",
      example: "fitness 24는 28쌍 중 24쌍이 서로 공격하지 않는다는 뜻이라 충돌 h = 4예요. fitness 28이면 해예요.",
      lead: "beam search처럼 여러 state(population)를 들고 가되, 새 state를 두 부모를 섞어서 만들어요. 생물 진화를 흉내 냈어요.",
      items: [
        ["State 표현", "8-queens에서 state는 각 열 퀸의 행 번호를 적은 8자리 문자열이에요."],
        ["교차 그림", "오른쪽 위 체스판은 crossover가 첫 세 열은 부모 1에서, 나머지 다섯 열은 부모 2에서 가져온다는 것을 보여 줘요."],
        ["반복", "이것을 여러 세대 반복하면 fitness 높은 개체가 늘어나요."],
        ["Crossover가 유용한 이유", "각 부모의 좋은 부분(예: 서로 충돌 없는 앞쪽 세 열)이 통째로 자식에게 전해져요."],
        ["Mutation의 역할", "population이 다 비슷해지는 것을 막아 다양성을 지켜요."]
      ],
      table: [["단계", "내용", "그림의 예"],
        ["(a) Initial population", "random state 4개", "24748552, 32752411, 24415124, 32543213"],
        ["(b) Fitness function", "서로 공격하지 않는 퀸 쌍의 수(최대 28). 슬라이드의 (1 − h)는 충돌이 적을수록 높다는 뜻", "24, 23, 20, 11, 비율 31%, 29%, 26%, 14%"],
        ["(c) Selection", "fitness에 비례한 확률로 부모를 뽑음(좋을수록 자주 뽑힘)", "32752411과 24748552 등 두 쌍"],
        ["(d) Crossover", "임의의 지점에서 잘라 앞뒤를 바꿔 자식을 만듦", "327|52411 + 247|48552 에서 32748552, 24752411"],
        ["(e) Mutation", "작은 확률로 한 자리를 무작위로 바꿈", "32748552 에서 32748152"]] }
  ],

  /* ---------- 4-1 21~27쪽 ---------- */
  slope: [
    { slide: "4-1-21", h: "Local search in continuous spaces",
      lead: "state가 실수 vector x = (x1, x2, ..., xk)면 neighbor가 무한히 많아서, neighbor를 전부 만들어 가장 좋은 것을 고를 수 없어요.",
      items: [
        ["지금까지", "neighbor가 유한 개였어요. 8-queens는 56개였어요."],
        ["Continuous state의 예", "공항의 좌표, 로봇 팔의 각도, 신경망의 weight처럼 실제 최적화 문제는 대부분 state가 실수 vector예요."],
        ["그림", "울퉁불퉁한 곡면이 continuous state space의 objective function이에요(06쪽 non-convex 예와 같은 그림)."],
        ["세 가지 방법", "격자로 쪼개기(discretization, 22~23쪽), 무작위로 흔들기(random perturbation), 미분 쓰기(gradient, 24~25쪽)."]
      ] },
    { slide: "4-1-22", also: ["4-1-23"], h: "Method 1, discretization",
      example: "100m × 100m 공간을 1m 격자로 나누면 10,000칸, 10cm 격자면 1,000,000칸이에요. 공항 3개(6차원)를 1km 격자로 루마니아(약 500km × 400km)에 놓으면 state가 약 (500 × 400)³ = 8 × 10¹⁵개예요.",
      lead: "연속 공간에 간격 δ의 격자를 씌워 칸 하나를 state 하나로 봐요. 그러면 neighbor가 유한 개가 돼요.",
      items: [
        ["Neighbor", "옆 칸이라 유한 개예요(2차원이면 4개 또는 8개). 3장 graph search나 hill climbing을 그대로 쓸 수 있어요."],
        ["22쪽", "루마니아 지도(연속)를 도시 그래프(atomic state)로 바꾼 것도 같은 생각이에요. 오른쪽 작은 지도가 격자를 씌운 모습이에요."],
        ["23쪽", "미로는 사실 어디든 설 수 있는 연속 공간이지만, 점선 격자를 씌우면 칸에서 칸으로 가는 보통의 search problem이 돼요. 해는 칸들의 나열이에요."],
        ["δ와 비용", "δ가 작을수록 정밀하지만 칸 수가 폭발해요. 2차원에서 δ를 반으로 줄이면 칸이 4배, k차원이면 2<sup>k</sup>배예요. 실제로는 훨씬 촘촘한 격자가 필요하다는 말이 곧 비용 문제예요."]
      ] },
    { slide: "4-1-24", h: "Continuous space를 다루는 세 방법",
      lead: "discretization, random perturbation, analytical method(gradient)예요.",
      items: [
        ["Discretization", "격자로 쪼개서 이산 알고리즘을 써요(22~23쪽). 단순하지만 차원이 높으면 칸이 폭발해요."],
        ["Random perturbation", "current state에 작은 난수 vector를 더해 successor를 만들고, first-choice hill climbing이나 simulated annealing으로 받을지 정해요. neighbor를 전부 만들 필요가 없으니 연속 공간에서도 돼요."],
        ["Analytical method", "objective function이 미분 가능하면 gradient를 계산해 어느 방향이 오르막인지 바로 알아요. neighbor를 만들어 볼 필요조차 없어요. 다음 쪽의 gradient descent예요."]
      ] },
    { slide: "4-1-25", h: "Gradient descent, Newton-Raphson",
      exam: "4-1 25쪽. 교수님: \"델타 f(x)\" (∇f(x))",
      example: "f(x) = x², α = 0.1, x = 10에서 시작: ∇f = 2x = 20이라 x = 10 − 2 = 8, 다음 ∇f = 16이라 x = 6.4, 그다음 5.12... 0으로 수렴해요. α = 1.1이면 x가 −12, 14.4, ... 로 발산해요.",
      lead: "gradient descent는 continuous space판 hill climbing이고, 머신러닝 학습의 핵심이에요.",
      items: [
        ["Gradient ∇f(x)", "각 좌표로 편미분한 값을 모은 vector예요. 그 점에서 f가 가장 가파르게 커지는 방향을 가리켜요. 아래 그림의 화살표가 모두 중심의 최솟값을 향하는 것은 −∇f를 그렸기 때문이에요."],
        ["Gradient descent", "최소화라서 gradient 반대 방향으로 한 발 가요. x ← x − α∇f(x)"],
        ["α (step size, learning rate)", "α가 크면 최솟값을 지나쳐 발산하고, 작으면 느려요."],
        ["Newton-Raphson", "보폭을 숫자 하나 α 대신 Hessian(2차 미분을 모은 행렬 H, 곡면이 얼마나 휘었는지)의 역행렬로 정해요. 곡률까지 보니 convex 함수에서는 훨씬 빨리 수렴해요(2차 함수면 한 번에)."],
        ["Newton-Raphson의 비용", "k차원에서 k × k 행렬을 뒤집어야 해서 k가 크면(신경망은 수백만) 비싸요."],
        ["공통 약점", "둘 다 내리막으로만 가니 non-convex 공간에서는 local minimum에 갇혀요. 그래서 simulated annealing(무작위성)이나 momentum(이전 이동 방향을 관성처럼 이어 가서 작은 골짜기를 지나침)을 더해요."]
      ] },
    { slide: "4-1-26", h: "예: 루마니아 공항 입지",
      example: "공항 1이 맡은 도시가 (0,0), (4,0), (2,6)이면 gradient가 0인 지점은 평균 (2, 2)예요. 그 배정에서는 거기가 최적 위치예요.",
      lead: "루마니아에 공항 3개를 어디에 놓을까? state는 공항 3곳의 좌표, 즉 실수 6개 x = (x1, y1, x2, y2, x3, y3)예요.",
      items: [
        ["가정", "각 도시는 가장 가까운 공항을 이용해요(초록 점선)."],
        ["Objective function", "모든 도시에서 가장 가까운 공항까지 거리의 제곱을 더해요. f(x) = Σ<sub>a</sub> Σ<sub>c∈C<sub>a</sub></sub> [(x<sub>a</sub> − x<sub>c</sub>)² + (y<sub>a</sub> − y<sub>c</sub>)²]. a는 공항 1, 2, 3이고 C<sub>a</sub>는 공항 a가 가장 가까운 도시들이에요."],
        ["미분", "도시 배정 C<sub>a</sub>를 고정하면 f는 좌표에 대한 매끄러운 2차 함수라 미분이 쉬워요. 예: ∂f/∂x1 = 2 Σ<sub>c∈C1</sub> (x1 − x<sub>c</sub>). 공항 1을 담당 도시들의 평균 쪽으로 당기라는 뜻이에요."],
        ["교대 반복", "gradient descent로 공항을 조금씩 옮기고, 어떤 도시의 가장 가까운 공항이 바뀌면 C<sub>a</sub>를 다시 계산해요. 머신러닝의 k-means clustering과 같은 구조예요."]
      ] },
    { slide: "4-1-27", h: "많은 ML 알고리즘이 local search",
      lead: "신경망 학습(gradient descent + momentum), k-means clustering, hyperparameter search 같은 기법이 결국 objective function을 current state 근처에서 조금씩 개선하는 local search예요.",
      items: [
        ["2장과의 연결", "2장에서 많은 ML이 local search라고 했던 말이 여기서 설명돼요."]
      ],
      table: [["계열", "핵심 아이디어", "local optimum 대책"],
        ["Hill climbing, gradient descent", "가장 좋은 neighbor로 한 발, gradient 반대 방향으로 한 발", "Random restart"],
        ["Simulated annealing", "bad move도 확률적으로 허용, 점점 덜", "Temperature"],
        ["Local beam search", "k개 state를 함께, 전체에서 best k", "여러 방향 동시 탐색"],
        ["Genetic algorithm", "population, selection, crossover, mutation", "재조합과 변이"]] }
  ],

  /* ---------- 4-2 1~11쪽 ---------- */
  andor: [
    { slide: "4-2-02", cover: "4-2-01", h: "복습: 확실성 아래의 search",
      lead: "3장 세계는 fully observable하고 deterministic했어요. 그래서 미리 짠 action sequence를 눈 감고 실행해도 goal에 닿았어요.",
      items: [
        ["Fully observable", "지금 어느 state인지 알아요."],
        ["Deterministic", "action a를 하면 결과 Result(s, a)가 딱 하나로 정해져요."],
        ["Action sequence", "행동하기 전에 머릿속(tree search)으로 [Suck, Right, Suck] 같은 순서를 짜 두고 그대로 실행했어요."],
        ["그림", "오른쪽은 2장 vacuum world의 state space(8개 state)와 initial state에서 goal state로 가는 경로(주황 화살표)예요."],
        ["앞으로", "4-2는 deterministic 전제를, 4-3은 fully observable 전제를 깨뜨려요."]
      ] },
    { slide: "4-2-03", h: "Uncertainty의 출처와 대가",
      example: "자동차 내비: '다음 사거리에서 좌회전'은 고정 계획이에요. 길을 놓칠 수 있으면 '좌회전에 성공하면 직진, 놓쳤으면 다음 사거리에서 유턴'처럼 조건부로 짜야 해요.",
      lead: "불확실성은 두 곳에서 와요. 어느 쪽이든 미리 짠 action sequence가 통하지 않아요.",
      items: [
        ["Nondeterministic action (4-2)", "같은 action을 해도 결과가 매번 다를 수 있어요. 바퀴가 미끄러지거나 청소기가 가끔 옆 칸까지 청소해요."],
        ["Partially observable (4-3)", "센서가 불완전해서 지금 어느 state인지 정확히 몰라요."],
        ["대가 1: conditional plan", "두 번째 action이 첫 action의 결과에 달려 있어요. 그래서 이렇게 되면 이렇게, 저렇게 되면 저렇게 하는 conditional plan(percept에서 action으로 가는 규칙, strategy 또는 policy라고도 해요)이 필요해요."],
        ["대가 2: belief state", "지금 있을 수 있는 state들을 전부 추적해야 해요. 그 집합이 belief state이고, 4장 후반의 핵심 개념이에요."]
      ] },
    { slide: "4-2-04", h: "Nondeterministic action의 정의",
      lead: "transition model이 state 하나 대신 state의 집합을 돌려줘요. RESULTS(s1, a) = {s2, s4, s5}",
      items: [
        ["RESULT vs RESULTS", "3장의 RESULT(s, a)는 state 하나를 돌려줬어요. 비결정적 세계에서는 끝에 s가 붙은 RESULTS(s, a)가 state 집합을 돌려줘요(슬라이드의 형광펜)."],
        ["읽는 법", "s1에서 a를 하면 s2, s4, s5 중 하나가 된다는 뜻이고, 어느 것이 될지는 environment가 정해요."],
        ["곧 belief state", "action 직후 agent가 아는 것은 이 셋 중 하나라는 것뿐이니, 이 집합이 곧 belief state예요."],
        ["확률은 아직 없음", "어느 결과가 더 흔한지는 따지지 않고 가능한지만 봐요. 확률을 붙이면 뒤 장의 MDP가 돼요."]
      ] },
    { slide: "4-2-05", also: ["4-2-06"], h: "예 1: erratic vacuum world",
      lead: "이동(Left, Right)은 deterministic이지만 Suck이 변덕스러워요. 그래서 해가 if-then-else가 있는 tree가 돼요.",
      items: [
        ["(a) 더러운 칸에서 Suck", "그 칸은 확실히 청소되고 가끔 옆 칸까지 청소돼요. 그래서 state 1(둘 다 더러움, 왼쪽)에서 Suck 하면 {5(왼쪽만 깨끗), 7(둘 다 깨끗)}이에요."],
        ["(b) 깨끗한 칸에서 Suck", "가끔 먼지를 떨어뜨려요. state가 나빠질 수도 있어요."],
        ["결정적 세계의 해", "[Suck, Right, Suck] (빨간 글씨)"],
        ["Erratic 세계의 해", "[Suck, if State = 5 then [Right, Suck] else []]. 일단 Suck 하고, 결과가 5(오른쪽이 아직 더러움)면 Right, Suck, 7(둘 다 깨끗)이면 끝이에요."],
        ["Plan = program의 첫 신호", "해가 list가 아니라 if-then-else가 있는 tree가 됐어요. 06쪽 그림의 주황 화살표가 Suck의 두 결과(1에서 5, 1에서 7)예요."]
      ] },
    { slide: "4-2-07", h: "AND-OR search tree",
      exam: "4-2 7쪽. 교수님: \"AND OR 누가 선택했는지\"",
      example: "주사위 게임: 내 수(OR)는 좋은 것 하나만 고르면 되지만, 주사위 결과(AND)는 1~6 모두에 대응을 준비해야 해요. 체스의 내 수와 상대 수도 같은 구조예요(5장).",
      lead: "노드가 두 종류예요. OR node에서는 내가 고르고, AND node에서는 environment가 골라요.",
      items: [
        ["OR node (네모, state)", "내가 action을 골라요. 여러 action 중 하나만 성공하면 돼서 OR예요."],
        ["AND node (동그라미, action의 결과)", "environment가 결과를 골라요. 어느 결과가 나와도 대비해야 하니 모든 가지가 성공해야 해서 AND예요. 가지들을 묶은 호(arc)가 AND 표시예요."],
        ["그림 따라가기", "state 1(OR)에서 Suck을 고르면 AND node로 가고, environment가 7(GOAL) 또는 5를 골라요. 5에서 다시 OR: Suck은 {5, 1}로 둘 다 LOOP, Right는 6으로 가고, 6에서 Suck은 8(GOAL), Left는 5(LOOP)예요."],
        ["Solution = subtree", "3장 tree는 OR node만 있었고 해가 경로 하나였어요. 여기서는 OR에서는 가지 하나, AND에서는 모든 가지를 포함하고 잎이 전부 GOAL인 subtree가 해예요."]
      ] },
    { slide: "4-2-08", h: "AND-OR tree 탐색",
      lead: "depth-first로 잎이 전부 GOAL인 subtree를 처음 찾으면 멈춰요.",
      items: [
        ["OR node", "action을 하나씩 시도해요. 하나라도 성공하면 그 action을 택하고 성공이에요."],
        ["AND node", "모든 결과에 대해 재귀해요. 하나라도 실패하면 이 AND는 실패이고, OR로 돌아가 다른 action을 시도해요."],
        ["Cycle check", "현재 경로에 이미 있는 state가 다시 나오면 failure예요. 그림의 LOOP 잎들이 이것이에요(5에서 Suck 하면 5나 1로 돌아감). 이 검사가 없으면 무한히 깊어져요."],
        ["찾은 해", "빨간 화살표: 1에서 Suck 하면 {7 GOAL, 5}, 5에서 Right 하면 6, 6에서 Suck 하면 8 GOAL."],
        ["Conditional plan으로 읽기", "[Suck, if State = 5 then [Right, Suck] else []]. OR에서는 고른 action 하나를 쓰고, AND에서는 결과마다 if로 갈라요."]
      ] },
    { slide: "4-2-09", h: "Recursive AND-OR search (DFS trace)",
      example: "goal 잎이 빈 계획 []을 돌려주는 것은 goal에 닿았으니 더 할 일이 없다는 뜻이에요. 그래서 7 쪽 가지에 else []가 나와요.",
      lead: "AND-OR-SEARCH는 서로를 부르는 두 함수예요. path는 지금까지 지나온 state들로, cycle check에 써요.",
      items: [
        ["OR-SEARCH(state, path)", "state에서 action을 하나씩 시도해요."],
        ["AND-SEARCH(states, path)", "결과 집합의 모든 state에 대해 OR-SEARCH를 불러요."],
        ["OR-SEARCH(1)", "Suck을 시도하면 {5, 7}. 둘 다 풀어야 해요."],
        ["OR-SEARCH(5, [1])", "Suck을 시도하면 {5, 1}인데 둘 다 path에 이미 있어 IS-CYCLE로 fail. Right를 시도하면 {6}."],
        ["OR-SEARCH(6, [1, 5])", "Suck 하면 {8}. 8은 GOAL이라 빈 계획 []을 돌려줘요. 그래서 6의 계획은 [Suck], 5의 계획은 [Right, Suck]이에요."],
        ["OR-SEARCH(7, [1])", "7은 GOAL이라 []을 돌려줘요."],
        ["합치기", "AND-SEARCH({5, 7})가 [if State = 5 then [Right, Suck] else []]를 만들고, 앞에 Suck을 붙여 최종 해가 돼요."],
        ["DFS: not optimal", "처음 찾은 해를 바로 돌려주니 더 짧은 conditional plan이 있어도 몰라요. 3장 DFS와 같은 성질이에요."]
      ] },
    { slide: "4-2-11", also: ["4-2-10"], h: "예 2: slippery vacuum world, cyclic solution",
      example: "엘리베이터 버튼이 가끔 안 눌릴 때 '불이 켜질 때까지 다시 누른다'가 cyclic solution이에요. '한 번 누른다'는 고정 계획, '안 켜졌으면 한 번 더'는 유한한 conditional plan인데 두 번 연속 실패하면 끝나요.",
      lead: "이번엔 Suck은 정상이고 이동이 가끔 실패해 제자리에 머물러요. Results(1, Right) = {1, 2}",
      items: [
        ["문제", "1에서 Suck 하면 5, 5에서 Right 하면 {5, 6}. 5면 또 Right 해서 {5, 6}... 어떤 유한한 tree를 그려도 계속 5에 머무는 가지가 남고, 그 가지는 현재 경로에 5가 다시 나오는 cycle이에요."],
        ["08쪽 알고리즘으로는", "cycle을 failure로 처리하니 해를 못 찾아요. 11쪽 그림의 5에서 Right 해서 5로 돌아가는 화살표가 그 cycle이에요."],
        ["Cyclic solution", "상식으로는 해가 있어요. 될 때까지 Right를 반복하면 돼요. [Suck, while State = 5 do Right, Suck]"],
        ["왜 언젠가 성공하나", "매번 실패할 확률이 1보다 작으면 영원히 실패할 확률은 0이에요."],
        ["찾으려면", "알고리즘을 바꿔 같은 state로 돌아오는 것을 failure가 아니라 그 state의 계획을 다시 쓰는 loop로 처리해야 해요."],
        ["결론", "계획에는 분기(if)뿐 아니라 반복(while)도 필요해요. 계획 = program이에요."]
      ] }
  ],

  /* ---------- 4-3 1~14쪽 ---------- */
  belief: [
    { slide: "4-3-02", cover: "4-3-01", h: "Sensorless (conformant) problem",
      exam: "4-3 2쪽, 10쪽. 교수님: \"업데이트 프레딕트\"",
      example: "어두운 방에서 스위치가 어디 있는지 몰라도 '벽을 따라 모든 스위치를 차례로 누른다'는 눈 감고도 통하는 계획이에요. 깜깜한 집에서 외워 둔 동선(현관에서 왼쪽 벽 따라 5걸음, 그다음 오른쪽)도 마찬가지예요.",
      lead: "센서가 전혀 없어서 지금 state도, action의 결과도 볼 수 없는 문제예요. 어느 state에 있든 통하는 action sequence가 있으면 풀려요.",
      items: [
        ["상황", "지금 어느 state인지 알 수 없고, 행동해도 결과를 볼 수 없어요."],
        ["의사 비유", "어떤 균인지 검사(관찰)하지 않고도 웬만한 균에 다 듣는 광범위 항생제를 처방하면, 검사 비용과 시간 없이 해결돼요."],
        ["해의 모양", "관찰이 없으니 분기(if)를 쓸 수 없어요. 해는 순수한 action sequence이고, 어느 state에서 시작해도 goal에 닿아야 해요."]
      ] },
    { slide: "4-3-03", h: "Belief state",
      lead: "agent가 지금 있을 수 있다고 믿는 state들의 집합이에요. 예: b = {s2, s4, s6}",
      items: [
        ["4-2와 같은 정의", "4-2에서는 action 결과로 있을 수 있는 state들, 여기서는 관찰이 불완전해서 있을 수 있는 state들로 나와요. 정의는 같아요."],
        ["그림", "보라 상자의 {2, 4, 6}은 청소기가 오른쪽 B칸에 있는 state 중 둘 다 깨끗한 8을 뺀 셋이에요. 오른쪽 위 작은 그림의 물음표(?)가 모르는 부분이에요."],
        ["핵심 전환", "이제부터 search는 실제 state가 아니라 belief state 위에서 해요. belief state 하나를 state로 보고, action이 belief state를 다른 belief state로 바꾼다고 봐요."]
      ] },
    { slide: "4-3-04", also: ["4-3-05", "4-3-06"], h: "Action이 belief state를 좁힌다",
      example: "처음 쓰는 전자레인지에서 '일단 취소 버튼을 두 번 누른다'도 같은 생각이에요. 어떤 state였든 초기 화면으로 돌아오게 만드는, 관찰 없는 sequence예요.",
      lead: "관찰이 없어도 action 자체가 정보를 줘요. 어디서 시작했든 [Right, Suck, Left, Suck] 뒤에는 반드시 state 7이에요.",
      items: [
        ["설정", "deterministic이지만 관찰은 못 하는 vacuum world예요. 처음엔 위치도 먼지도 모르니 belief state는 {1, ..., 8} 전부예요."],
        ["그림의 빨간 X", "사라진 가능성이에요."],
        ["해의 모양", "관찰이 없으니 if가 들어갈 자리가 없어요. 그래서 conditional plan이 아니라 단순 sequence로 충분해요."]
      ],
      table: [["Action", "Belief state", "왜"],
        ["(시작)", "{1, 2, 3, 4, 5, 6, 7, 8}", "아무것도 모름"],
        ["Right", "{2, 4, 6, 8}", "왼쪽에 있던 1, 3, 5, 7은 오른쪽으로 옮겨 2, 4, 6, 8이 되고, 오른쪽에 있던 것은 벽에 막혀 그대로. 내가 오른쪽에 있다는 것이 확정"],
        ["Suck", "{4, 8}", "오른쪽 칸이 청소되어 2는 4로, 6은 8로. 오른쪽 칸은 깨끗이 확정"],
        ["Left", "{3, 7}", "왼쪽으로 이동. 내가 왼쪽에 있다는 것이 확정"],
        ["Suck", "{7}", "왼쪽 칸 청소로 3은 7로. 둘 다 깨끗, goal"]] },
    { slide: "4-3-07", h: "Reachable belief-state space",
      lead: "교재 그림 4.14예요. 이론상 belief state는 2<sup>8</sup> = 256개지만, action으로 실제 닿는 것은 12개뿐이에요.",
      items: [
        ["그림 읽기", "네모 상자 하나가 belief state(안의 작은 그림이 가능한 실제 state들)이고, 화살표 L, R, S가 action이에요."],
        ["Initial, goal", "맨 위 가운데가 initial belief state(8개 전부), 아래 파란 상자 안의 {7}과 {8}이 goal belief state예요(둘 다 goal state만 담은 것). R, S, L, S로 따라가면 {7}에 닿아요."],
        ["크기 문제", "state가 N개면 부분집합이 2<sup>N</sup>개라서 belief-state space는 원래 공간보다 훨씬 커요."],
        ["해결", "256개를 다 만들지 않고, initial belief state에서 출발해 도달 가능한 것만 탐색해요. 3장 search가 state space를 다 만들지 않고 필요한 만큼만 만들던 것과 같아요."]
      ] },
    { slide: "4-3-08", h: "Belief-state space에서의 planning",
      example: "{1, 2, 3, 4}를 [R, S, L, S]로 풀 수 있다면 {1, 3}도 같은 sequence로 풀려요. 1과 3은 이미 그 안에 있었으니까요.",
      lead: "belief state를 state로 보면 3장 search problem과 똑같아요. 그래서 DFS, IDS, BFS, A* 어느 것이든 그대로 돌릴 수 있어요.",
      items: [
        ["작을수록 쉬움", "belief state가 작을수록 가능성이 적어 쉬워요. b1을 푸는 sequence σ는 b1의 부분집합도 전부 풀어요."],
        ["Pruning 1", "이미 푼 belief state의 부분집합이면 그 계획을 재사용해요."],
        ["Pruning 2", "못 푸는 것의 상위집합이면 포기해요."],
        ["Pruning 3", "이미 도달한 belief state의 부분집합에 왔으면(더 큰 쪽이 지배), 그 경로는 버려요."],
        ["한계", "그래도 2<sup>N</sup>의 폭발은 피할 수 없어 큰 문제에는 비현실적이에요. 그래서 다음 쪽부터 관찰(percept)을 써요."]
      ],
      table: [["요소", "Belief-state problem"],
        ["State", "belief state b (가능한 집합 2<sup>N</sup>개)"],
        ["Initial state", "보통 전체 집합"],
        ["Actions", "b 안의 어떤 state에서든 가능한 action 전부(합집합)"],
        ["Transition", "b′ = b의 각 state에 a를 적용한 결과들의 집합"],
        ["Goal", "b의 모든 원소가 goal state"]] },
    { slide: "4-3-09", h: "Percept, observability",
      example: "안개 속 운전: 바로 앞 표지판(관찰)은 보이지만 같은 표지판이 여러 곳에 있을 수 있어서, 내가 어디쯤인지는 후보 몇 개로 남아요.",
      lead: "percept function PERCEPT(s)는 state s에서 agent에게 보이는 것이에요. 관찰 가능성 세 단계를 식 하나로 묶어요.",
      items: [
        ["센서가 꼭 필요한 문제", "8-puzzle에서 타일을 하나도 못 보면 어느 state에서든 통하는 sequence가 사실상 없어요."],
        ["그림", "8-puzzle에서 왼쪽 위 타일 7만 보여요. 관찰 o = 왼쪽 위는 7인데, 나머지 타일이 어떻게 놓였든 같은 o가 나와요."],
        ["부분 관찰이 어려운 이유", "여러 state가 같은 관찰을 내요. 그래서 관찰을 받아도 belief state가 한 점으로 좁혀지지 않고 집합으로 남아요."]
      ],
      table: [["Observability", "PERCEPT(s)", "뜻"],
        ["Fully observable", "s", "state가 그대로 보임 (3장)"],
        ["Sensorless", "None", "아무것도 안 보임 (02~08쪽)"],
        ["Partially observable", "o", "state의 일부만 보임"]] },
    { slide: "4-3-10", h: "Predict, update",
      exam: "4-3 2쪽, 10쪽. 교수님: \"업데이트 프레딕트\"",
      example: "로봇 위치 추정: 한 칸 전진 명령(predict, 바퀴가 미끄러질 수 있어 위치 후보가 퍼짐) 뒤에 센서가 '왼쪽에 벽'을 알려 줘요(update, 왼쪽에 벽이 있는 위치만 남김).",
      lead: "부분 관찰에서 belief state를 유지하는 두 단계예요. b ← UPDATE(PREDICT(b, a), o)",
      items: [
        ["Predict", "action a를 하면 belief state가 어떻게 되는지예요. b의 각 state에 a를 적용한 결과를 모아요. b̂ = PREDICT(b, a) = {RESULT(s, a) : s ∈ b}"],
        ["Predict의 크기", "action이 nondeterministic이면 가능성이 늘고, deterministic이면 04쪽처럼 줄 수도 있어요."],
        ["Update", "관찰 o를 받으면 b̂ 중에서 그 관찰이 나올 수 있는 state만 남겨요. b<sub>o</sub> = UPDATE(b̂, o) = {s ∈ b̂ : PERCEPT(s) = o}. 관찰과 모순되는 가능성이 지워지니 belief state가 줄어요."],
        ["순서", "agent는 행동하고 나서 결과를 보니 늘 predict가 먼저, update가 다음이에요(그림의 보라, 파랑 화살표 순환)."],
        ["이어지는 것", "이 순환이 14쪽의 monitoring(filtering)이고, 확률을 붙이면 Kalman filter, Bayes filter가 돼요."]
      ] },
    { slide: "4-3-11", h: "예: local-sensing vacuum world",
      lead: "agent는 자기 칸의 위치(A/B)와 그 칸이 더러운지만 봐요. 옆 칸은 못 봐요.",
      items: [
        ["지금 b = {1, 3}", "왼쪽 A칸에 있고 A는 더러워요(관찰로 앎). B는 더러울 수도(1) 깨끗할 수도(3) 있어요."],
        ["Predict Right", "1은 2로, 3은 4로 가요. b̂ = {2, 4}. 둘 다 오른쪽 칸에 있지만 B가 더러운지는 아직 몰라요."],
        ["Observation [B, Dirty]", "B칸에 있고 더럽다는 관찰이에요."],
        ["Update", "{2, 4} 중 PERCEPT(s) = [B, Dirty]인 것은 2뿐이에요. 4는 B가 깨끗하니 [B, Clean]이 나왔을 거예요. 그래서 b = {2}. 그림의 빨간 X가 탈락한 4예요."],
        ["관찰마다 갈림", "관찰이 [B, Clean]이었다면 {4}가 됐을 거예요. 이렇게 관찰마다 결과가 갈리니 다음 쪽의 AND-OR tree가 필요해요."]
      ] },
    { slide: "4-3-12", also: ["4-3-13"], h: "Partially observable problem 풀기",
      lead: "4-2의 AND-OR search를 belief state 위에서 돌려요. 달라지는 것은 AND 가지의 뜻뿐이에요.",
      items: [
        ["4-2의 AND 가지", "action의 nondeterministic 결과들이에요(environment가 고름)."],
        ["4-3의 AND 가지", "action 뒤 받을 수 있는 관찰들이에요(역시 environment가 고름). 관찰마다 update된 belief state가 다르니 관찰별로 계획을 준비해요."],
        ["12쪽: Suck", "initial belief state {1, 3}에서 Suck 하면 predict {5, 7}. 가능한 관찰은 [A, Clean] 하나뿐이라(둘 다 A가 깨끗) AND 가지 하나, belief state {5, 7}이에요."],
        ["12쪽: Right", "predict {2, 4}. 관찰이 [B, Dirty]면 {2}, [B, Clean]이면 {4}라서 AND 가지가 둘이에요."],
        ["13쪽: 계획 완성", "루트에서 Suck을 택해 [Suck, ...]로 시작해요. {5, 7}에서 Right 하면 predict {6, 8}. [B, Dirty]면 {6}에서 Suck 해서 {8}(goal), [B, Clean]이면 {8}(goal)이에요."],
        ["Conditional plan", "[Suck, Right, if Bstate = Dirty then Suck else []]. 4-2 05쪽 erratic world 해와 모양이 같지만, 분기 조건이 결과 state가 아니라 관찰이에요."]
      ] },
    { slide: "4-3-14", h: "Partially observable 환경의 agent",
      example: "자율주행차: 매 순간 GPS, 카메라, 바퀴 회전수로 내 위치의 belief state를 update(filtering)하면서, 그 추정 위치에 따라 차선 유지나 우회전 같은 분기를 실행해요.",
      lead: "3장 problem-solving agent와 뼈대가 같아요. problem formulation, search(AND-OR-SEARCH), 실행이에요.",
      items: [
        ["차이 1", "해가 sequence가 아니라 conditional plan이라 실행 중에 지금 어느 분기인지 알아야 해요."],
        ["차이 2", "그러려면 action마다 b ← UPDATE(PREDICT(b, a), o)로 belief state를 계속 유지해야 해요."],
        ["Monitoring, filtering, state estimation", "셋 다 같은 뜻이에요. 지금 내가 어디 있는지를 관찰로부터 계속 추정해요."],
        ["현실의 어려움", "이 update를 실시간으로 해야 하는데, state가 많으면 정확한 belief state(집합 전체)를 계산할 시간이 없어요."],
        ["근사", "집합 대신 가장 그럴듯한 state 하나나 확률 분포의 평균과 분산만 유지해요. 로봇, 자율주행의 위치 추정(Kalman filter, particle filter)과 강화학습이 이런 근사 state estimation 위에서 돌아가요."]
      ] }
  ],

  /* ---------- 4-4 1~8쪽 ---------- */
  online: [
    { slide: "4-4-02", cover: "4-4-01", h: "복습: offline search",
      exam: "4-4 2쪽, 4쪽. 교수님: \"온라인 오프라인 서치\"",
      lead: "지금까지의 search(3장, 4-1~4-3)는 모두 offline이었어요. 움직이기 전에 머릿속에서 transition model로 계획을 다 짠 뒤 실행해요.",
      items: [
        ["Conditional plan도 offline", "계획이 sequence(3장)든 conditional plan(4-2, 4-3)이든 같아요. conditional plan도 관찰이 이렇게 나오면까지 전부 미리 계산해 둔 거예요."],
        ["전제", "transition function RESULT(s, a)를 안다는 것이에요."],
        ["깨지는 경우", "지도 없는 미로, 처음 가 보는 건물, 규칙을 모르는 장치처럼 transition function 자체를 모르면 머릿속 시뮬레이션이 안 돼요. offline search는 첫 걸음조차 계획할 수 없어요."],
        ["세 번째 전제", "3장의 세 전제(observable, deterministic, known) 중 마지막 known을 이제 깨뜨려요."]
      ] },
    { slide: "4-4-03", h: "Online search",
      example: "처음 가는 건물에서 화장실 찾기: 평면도(transition model)가 없으면 복도를 직접 걸어 보고(act), 표지판을 보고(observe), 아니면 돌아 나와야 해요.",
      lead: "머릿속으로 예측할 수 없으니 실제로 action 하나를 해 보고 결과를 눈으로 확인해요. predict와 update 순환이 act와 observe 순환으로 바뀌어요.",
      items: [
        ["비유", "모르는 지도를 직접 걸어 다니며 그리는 셈이에요."],
        ["쓸모 1: unknown environment", "RESULT(s, a)를 모르니 해 봐야 알아요. exploration problem이에요."],
        ["쓸모 2: real-time problem", "offline은 계획 전체를 계산하는 동안 아무것도 못 해요(그림의 nothing happens, and it costs you). online은 조금 생각하고 바로 움직이고 반복해요. 체스 시계가 돌아가는 상황이에요."],
        ["쓸모 3: nondeterministic domain", "offline AND-OR search는 일어날 수 있는 모든 결과에 대비해 tree를 키워요(크기가 n<sup>d</sup>로 폭발). online은 실제로 일어난 결과 하나만 처리하면 돼요."],
        ["대가", "되돌리기 어려운 action(절벽에서 떨어지기)을 해 보고서야 알 수 있고, offline처럼 optimal path를 보장하기 어려워요."]
      ] },
    { slide: "4-4-04", h: "Online DFS agent",
      exam: "4-4 2쪽, 4쪽. 교수님: \"온라인 오프라인 서치\", \"슈도 코드 낼 수도\"",
      example: "왼쪽 작은 코드는 agent가 action을 내놓으면 environment가 실행하고 새 percept를 돌려주는 루프예요. agent = OnlineDFSAgent(problem); s′ = env.initial_percept(); while True: a = agent(s′); if a == STOP: break; s′ = env.execute(a)",
      lead: "deterministic, fully observable이지만 transition function만 모르는 설정이에요. 안 해 본 action을 해 보고, 결과를 표에 적고, 막히면 되돌아가요.",
      items: [
        ["호출 방식", "함수가 매 걸음 호출되고, 현재 percept s′를 받아 다음 action을 돌려줘요."],
        ["코드 흐름 1~3", "1) goal이면 stop. 2) 처음 보는 state면 untried를 채워요. 3) 직전 transition result[s, a] ← s′를 기록하고, s′의 unbacktracked 앞에 s를 넣어요."],
        ["코드 흐름 4", "안 해 본 action이 남았으면 하나 꺼내 실행해요. 없으면(막다른 곳) unbacktracked에서 이전 state를 꺼내, result 표에서 s′에서 b를 하면 이전 state가 되는 b를 찾아 그리로 가요. 그것도 없으면 stop(다 뒤짐)이에요."],
        ["Offline DFS와 결정적 차이", "backtracking이 포인터 이동이 아니라 실제로 걸어서 돌아가는 거예요. 그래서 되돌아갈 action(reverse action)이 있어야 하고, 한 번 간 길을 두 번 걷게 돼요."]
      ],
      table: [["변수", "뜻", "역할"],
        ["s, a", "직전 state와 action", "방금 한 transition을 기록하려고"],
        ["result[s, a]", "s에서 a를 하면 s′", "학습한 transition function"],
        ["untried[s]", "s에서 아직 안 해 본 action들", "frontier 역할"],
        ["unbacktracked[s]", "s로 들어온 이전 state들", "되돌아갈 곳(stack)"]] },
    { slide: "4-4-05", h: "예: 2×2 세계 탐험",
      lead: "A(왼쪽 위, 시작), B(오른쪽 위), C(왼쪽 아래), D(오른쪽 아래, goal). agent는 지도가 없고 현재 위치만 봐요.",
      items: [
        ["모르는 것", "A에서 Down 하면 C가 된다는 것을 해 보기 전에는 몰라요."],
        ["Action", "Up, Down, Left, Right. 벽은 없지만 각 칸에서 밖으로 나가는 action은 빼서, A에서는 Right와 Down만 가능해요."],
        ["시작", "네 변수는 모두 빈 채로 시작해서 다음 쪽에서 한 걸음씩 채워져요."]
      ] },
    { slide: "4-4-06", h: "탐험, 단계별로",
      lead: "04쪽 코드를 한 걸음씩 적용했어요. 운 좋게 Down, Right로 goal D에 바로 닿았어요.",
      items: [
        ["매 걸음 순서", "1) goal인가? 2) 처음 온 state면 untried 채우기. 3) 방금 한 transition을 result에 기록(transition function 학습). 4) 돌아갈 곳을 unbacktracked에 저장. 5) 안 해 본 action 하나를 꺼내 실제로 이동."],
        ["배운 지도", "끝났을 때 agent가 배운 지도는 result 표의 두 줄뿐이에요. B는 가 보지도 않았어요."]
      ],
      table: [["단계", "현재 s′", "untried[s′]", "action", "result 기록", "unbacktracked[s′]"],
        ["1", "A", "[Right, Down]", "Down", "없음(이전 없음)", "없음"],
        ["2", "C", "[Up, Right]", "Right", "(A, Down) = C", "[A]"],
        ["3", "D", "없음", "stop", "(C, Right) = D", "[C]"]] },
    { slide: "4-4-07", h: "탐험 추적표, backtracking",
      example: "되돌릴 수 없는 action(절벽에서 뛰어내리기)이 있는 환경은 safely explorable하지 않아서 online DFS가 막다른 곳에 영원히 갇힐 수 있어요. 그래서 online search는 보통 그런 환경이 아니라고 가정해요.",
      lead: "위 표는 06쪽 세 걸음 요약이고, 아래는 goal이 없는 같은 격자에서 backtracking이 일어나는 경우예요.",
      items: [
        ["1", "A, C, D까지는 같아요. D는 goal이 아니니 untried[D] = [Up, Left]를 하나씩 해 봐요(D에서 Up 하면 B, Left 하면 C 등을 배워요). 다 해 보면 untried[D]가 비어 막다른 곳이에요."],
        ["2", "unbacktracked[D]에서 C를 꺼내요. result 표에서 D에서 C로 가는 action(Left)을 찾아 실제로 C로 돌아가요."],
        ["3", "C에 오니 untried[C]에 [Up]이 남아 있어요. Up을 해 보니 A. result[C, Up] = A를 기록해요."],
        ["4", "A에 오니 untried[A]에 [Right]가 남아요. Right 하니 B. result[A, Right] = B ..."],
        ["결과", "탐험, 막다른 곳, 되돌아가기, 새 경로 탐험을 반복하면 유한하고 safely explorable한(모든 action을 되돌릴 수 있는) 환경에서는 결국 모든 state를 방문하고 result 표에 전체 지도가 완성돼요."],
        ["그다음", "지도가 생기면 offline search로 optimal path를 찾을 수 있어요."]
      ] },
    { slide: "4-4-08", h: "4장 요약: 없앤 전제들",
      lead: "3장은 세계가 observable, deterministic, known이라는 전제 위에 있었어요. 4장은 전제를 하나씩 풀며 다른 도구를 꺼냈어요.",
      items: [
        ["공통 열쇠 1: belief state", "모르는 것을 가능한 state들의 집합으로 다뤄요."],
        ["공통 열쇠 2: plan = program", "sequence에서 분기, 반복으로 커져요."],
        ["이어지는 곳", "5장 adversarial search(상대가 environment 역할), 뒤의 확률적 추론과 강화학습(확률이 붙은 belief state, 행동하며 model 학습)으로 이어져요."]
      ],
      table: [["풀린 전제", "상황", "도구", "해의 형태"],
        ["(경로가 필요 없음)", "state만 중요한 optimization", "local search: hill climbing, annealing, beam, genetic", "좋은 state 하나"],
        ["(state가 continuous)", "실수 vector state", "discretization, gradient descent", "좋은 state 하나"],
        ["Deterministic", "action 결과가 여럿", "belief state + AND-OR search", "conditional plan (if, while)"],
        ["Observable", "지금 state를 모름", "belief state + predict, update", "conditional plan (관찰로 분기)"],
        ["Known", "transition function을 모름", "online search", "행동하며 result 표 학습"]] }
  ]
};
