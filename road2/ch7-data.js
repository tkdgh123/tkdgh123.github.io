/* 7장 여울 나루 자료. 땅 모양, 마당 네 곳의 이름과 정리 글, 문제 번호, 격자 MDP 숫자.
   슬라이드 설명과 문제 원문은 ch7-text.js에 있어요. */

const CHAPTER = { no: 7, title: "7장 여울 나루" };

// 7장 소단원 이름 (화면에 쓰는 이름)
const SEC_NAMES = { "7-1": "MDP and discounting", "7-2": "Bellman equation and value iteration" };

/* ---------- 나루터 ---------- */
const SPOT = { ferry: 900, discount: 1900, bellman: 2900, lantern: 3900, exit: 4800 };
const LAND = {
  bg: "img/bg7.webp",
  end: 5400,
  points: [[-600, 0], [0, 0], [1000, -6], [2000, 4], [3000, -4], [4000, 0], [5400, 0], [6600, 0]]
};

/* ---------- 슬라이드 8쪽 그리드 월드 ----------
   4열 3행, 열 x와 행 y로 칸을 불러요. (1,1)이 왼쪽 아래. */
const GRID = { w: 4, h: 3, wall: "2,2", gem: "4,3", fire: "4,2", start: "1,1" };
const NOISE = 0.2;              // 뜻대로 갈 확률 0.8, 양옆으로 0.1씩 (슬라이드 8쪽)
const PLAN_LEN = 5;             // 1마당 계획 길이
const SWEEP_GAMMA = 0.9;        // 슬라이드 28쪽 데모
const SWEEP_GAMMA_FAST = 0.5;   // 할인이 세면 얼마나 빨리 굳는지 보는 두 번째 판
const SWEEP_LIVING = 0;         // 생존 보상
const CONVERGE_EPS = 0.0001;    // 한 번 쓸었을 때 가장 큰 변화가 이보다 작으면 굳었다고 봐요
const SWEEP_AUTO_MS = 260;      // 자동 쓸기 간격

/* ---------- 슬라이드 23쪽 퀴즈의 한 줄 나루 ---------- */
const PIER = { names: ["a", "b", "c", "d", "e"], exitReward: { a: 10, e: 1 } };
const PIER_GAMMA_HARD = 0.1;    // 퀴즈 2
const PIER_TIE_GAMMA = 1 / Math.sqrt(10);   // 퀴즈 3의 답 (d에서 left와 right가 같을 때)
const PIER_TIE_TOLERANCE = 0.01;

/* ---------- 슬라이드 15쪽 레이싱 MDP ---------- */
const RACE_GAMMA = 1;           // 슬라이드 14쪽: 할인 없음
const RACE_ROUNDS = 2;          // 손으로 하는 층 수 (V1, V2)
const RACE_AUTO_ROUNDS = 4;     // 그 뒤 사부가 더 쌓는 층 수

/* ---------- 마당 네 곳 ----------
   개념 용어는 강의가 영어라서 영어로 쓰고, 설명은 한국어로 써요.
   pages: 슬라이드 쪽, notes: 슬라이드 순서대로 한 쪽씩 정리한 노트(slide는 크게 보여 줄 그림, also는 같은 노트에 묶인 다른 그림),
   more: '강의 설명 원문'으로 접어 둘 슬라이드, quiz: 복기 문제 번호와 앞에 붙일 한 줄 */
const STATIONS = [
  { id: "ferry", sec: "7-1", name: "미끄러운 나룻배", topic: "MDP, transition model, policy", pages: "1~17",
    notes: [
      { slide: "7-1-02", inclass: "6장 실습(lab)에서 두 가지를 이미 만들었다고 짚으셨어요. 상대가 완벽한 경우(minimax)와 유령이 무작위로 움직이는 경우(expectimax)예요. 7장은 하나가 더 붙어요. 행동 자체가 실패할 수 있다는 점이에요. 그래서 최악(minimax)보다 평균적인 경우를 봐야 하고, MAX node는 minimax와 같고 chance node는 자식들의 weighted average를 내요.", cover: "7-1-01", h: "Chapter 7 Part I: Markov Decision Process (MDP)",
        lead: "6-4 끝에서 예고한 대로, expectimax로 풀던 '결과가 운에 달린 문제'를 MDP라는 틀로 정리해요.",
        items: [
          ["이번 강의의 네 덩어리", "1. nondeterministic search: reinforcement learning, Grid World, MDP 정의, policy(3~13쪽). 2. Racing 예제: state 3개짜리 MDP, search tree, q-state(14~17쪽). 3. reward 수열의 utility: discounting, stationary preference, infinite utility(18~25쪽). 4. MDP 풀기: V*, Q*, π*, Bellman equation, value iteration 예고(26~33쪽)."],
          ["Review: expectimax", "불확실한 결과는 적이 아니라 우연이 정해요. 결과를 모르는 까닭은 세 가지예요. 명시적 무작위(주사위), 예측 못 하는 상대(무작위 유령), action 실패(바퀴 미끄러짐). value는 worst case(minimax)가 아니라 average case(expectimax)를 반영해야 해요. MAX node는 minimax와 같고 chance node는 자식들의 weighted average를 내요."],
          ["2쪽 tree 예", "잎이 10, 10, 9, 100인 6-3의 그 tree예요. chance node 평균으로 왼쪽은 10, 오른쪽은 (9 + 100) / 2 = 54.5라서 오른쪽을 골라요."],
          ["이번 장이 넓히는 것", "오늘은 결과가 불확실한 문제를 Markov Decision Process로 formalize해요. 위 계산을 한 번의 선택이 아니라 여러 단계에 걸쳐 계속 반복되는 문제로 넓혀요."]] },
      { slide: "7-1-03", inclass: "MDP가 무엇인지는 아직 몰라도 푸는 방법 하나는 이미 안다고 하셨어요. 바로 6장의 expectimax search예요. 이 문제 설정을 다시 보는 이유는 행동은 했는데 실제로는 그렇게 안 되는 상황이 헷갈리기 쉬워서예요.", h: "1. Nondeterministic search",
        lead: "search인데 내 action이 어떤 결과를 낼지 확실하지 않아요.",
        items: [
          ["3장 search와의 차이", "3장 search는 action의 결과가 정해져 있었어요(deterministic). '북쪽으로 가면 북쪽 칸'이었죠. 이번에는 같은 search인데 북쪽으로 가려 해도 옆으로 미끄러질 수 있어요."],
          ["이 파트의 순서", "어디에 쓰이나(reinforcement learning), 계속 쓰는 예제 Grid World와 무엇이 noise를 만드나, MDP의 state, action, T, R, 해가 plan이 아니라 policy인 이유예요."],
          ["목차 마지막 줄을 기억해요", "결과가 흔들리면 미리 짜 둔 action 순서(plan)는 한 번 미끄러지는 순간 쓸모가 없어져요. 그래서 MDP의 답은 어느 칸에 있든 그 칸에서 할 action을 적은 표, 곧 policy예요."]] },
      { slide: "7-1-04", n: {"7-1-04": ["7-1n-04"]}, exam: "7-1 4쪽. 교수님: \"중요해\". RLHF 학습법은 \"되게 중요하다\"고 하셨고, 시험에 나올 것 같다는 취지로 말씀하셨어요(녹음 64분, 정확한 문장은 흐려서 확인 못 함).", inclass: "입력은 화면 픽셀, 행동은 조이스틱이나 방향키 버튼, 보상은 실제 게임 점수예요. 초록 상자를 피하라는 식의 규칙은 아무도 알려 주지 않았어요. 교수님이 \"이거는 기억했으면 좋겠는 게\"라고 짚은 점이 있어요. 보통 이미지는 딥러닝이 뽑은 high-level feature map(이 자리에 하늘이 있다 같은 의미 정보)을 쓰는데, 여기서는 raw pixel을 그대로 넣었어요. feature map은 요약이라 픽셀 하나하나의 자세한 값이 빠지는데, 보상이 점수판 하나뿐이니 자세한 화면이 필요했던 거예요.", h: "Reinforcement learning 사례 1: Atari",
        lead: "MDP가 왜 필요한지 보여 주는 사례 네 개 중 첫째예요.",
        items: [
          ["Atari (Minh et al., Nature 2015)", "agent는 화면 픽셀과 reward 신호만 봐요. 규칙은 하나도 주지 않았고 reward 신호만으로 학습했어요."],
          ["MDP로 보면", "state는 화면, action은 조이스틱, reward는 점수예요."],
          ["왜 규칙 없이 배우나(필기)", "행동의 결과를 미리 알려 주지 않으니 agent가 직접 해 보고 받은 보상으로 좋은 행동을 찾아야 해요. 이 문제를 수식으로 적은 틀이 오늘 배우는 MDP(10쪽)예요."],
          ["대조(필기)", "체스, 바둑(5쪽)은 규칙과 수의 결과를 알고 탐색해요. reinforcement learning은 규칙 없이 보상만 받아요."]] },
      { slide: "7-1-05", n: {"7-1-05": ["7-1n-05"]}, inclass: "바둑은 규칙을 다 아는 deterministic 게임이라 시간이 무한하면 minimax로 풀리지만 실제로는 안 돼요. rollout은 BFS처럼 모든 수를 넓게 보는 대신 DFS처럼 한 수를 끝까지 깊게 가 보는 방법이에요.", h: "Reinforcement learning 사례 2: AlphaGo",
        lead: "규칙을 알아도 tree가 너무 커서 minimax만으로는 못 풀어요.",
        items: [
          ["AlphaGo (Silver et al., 2015~2017)", "바둑은 조합 문제이고 규칙도 알기 때문에 이론상 minimax로 풀려요. 하지만 실제로는 안 돼요."],
          ["실제로 돌아가는 시스템", "tree search, rollout, 학습한 evaluation function을 합쳐서 써요."],
          ["Rollout(필기)", "rollout은 DFS(깊이 우선 탐색)처럼 수행해요. 지금 state에서 한 갈래만 골라 게임이 끝날 때까지 내려가 보고, 그 결과(승패)로 이 state가 얼마나 좋은지 어림해요. 바둑은 tree가 너무 커서 모든 갈래를 다 볼 수 없기 때문이에요."],
          ["minimax와 대조(필기)", "minimax는 모든 갈래를 다 펼치고, rollout은 한 갈래만 끝까지 내려가요. 여러 번 해서 평균을 내요."],
          ["실제 바둑 프로그램(필기)", "tree search와 rollout, 학습한 evaluation function(learned evaluation functions)을 섞어 써요."]] },
      { slide: "7-1-06", inclass: "빨래 개는 로봇이 예예요. 집게를 닫는 행동은 내가 고르지만 잡힐지 말지는 세상이 정해요. nondeterminism이 행동이 아니라 세상에서 와요. 바둑도 누가 판을 엎으면 환경에서 오겠지만 그런 일은 없다고 치는 거예요.", h: "Reinforcement learning 사례 3: Robot",
        lead: "action은 내가 고르고 결과는 세상이 정해요.",
        items: [
          ["Robot arm", "체스나 바둑과 달리 효과를 아는 수가 주어지지 않아요. 같은 action을 해도 결과는 세상이 정해요."]] },
      { slide: "7-1-07", n: {"7-1-07": ["7-1n-07"]}, inclass: "RLHF 3단계예요. 1) 학습 중인 모델 4개쯤에게 같은 질문을 던져 답을 받고, 사람이 어느 답이 더 좋은지 순위를 매겨요. 2) 그 순위로 reward model을 학습해요. reward model은 답을 보고 점수 하나를 딱 내요. 3) policy model(지금 쓰는 LLM이라고 생각하면 돼요)이 답을 만들면 이미 학습된 reward model이 점수를 매기고, 그 점수로 policy를 학습해요. 교수님이 이 학습법은 \"되게 중요하다, 시험에 나올 것 같다\"는 취지로 말씀하셨어요(녹음이 흐려 정확한 문장은 확인 못 함).", h: "Reinforcement learning 사례 4: RLHF",
        lead: "네 사례 모두 같은 모양이에요. action을 고르면 결과가 확률적으로 나오고 점수(reward)를 받아요.",
        items: [
          ["RLHF (OpenAI, 2022), ChatGPT", "reward model을 학습하고, 그 reward model에 맞춰 policy를 optimize해요. 답을 내는 것이 action이고 reward model 점수가 reward예요."],
          ["네 사례의 같은 모양", "이 모양을 수식으로 적은 것이 10쪽의 MDP예요."],
          ["Reinforcement learning과 이번 강의", "reinforcement learning은 MDP의 T와 R을 모를 때 경험으로 배우는 방법이에요. 이번 강의는 T와 R을 안다고 보고 풀어요."],
          ["Step 3에서 고정되는 것(필기)", "reward model(RM)은 고정(freeze)해요. RM을 더 학습시키지 않고 대신 policy model을 학습시켜요."],
          ["이유(필기)", "Step 2에서 사람 순위로 다 배운 RM은 점수 매기는 심판 역할만 해요. 심판이 같이 바뀌면 policy가 무엇을 목표로 배울지 흔들려요."],
          ["Step 2와 3의 대조(필기)", "Step 2는 RM을 학습하고 policy는 안 써요. Step 3은 RM을 고정하고 policy만 PPO로 학습해요."],
          ["예(필기)", "새 프롬프트 \"Write a story about frogs\"에 policy가 \"Once upon a time...\"을 쓰면 RM이 보상 r<sub>k</sub>를 매기고, 이 r<sub>k</sub>로 policy(PPO)만 고쳐요(그림의 파란 화살표)."]] },
      { slide: "7-1-08", example: "그림의 로봇은 (3,1)에 있어요. 여기서 N을 고르면 0.8 확률로 (3,2), 0.1로 (2,1), 0.1로 (4,1)에 가요. 세 칸 모두 벽이 아니라서 제자리에 남을 확률은 0이에요.", inclass: "로봇이 격자 안에 살고 벽에 막혀요. 잡음이 있는 이동의 예로, 서쪽으로 가겠다고 하면 80%는 서쪽, 10%는 위, 10%는 아래예요. 원하는 방향이 80%, 양옆이 10%씩이에요. 보상은 두 가지예요. 한 걸음마다 작은 보상(보통 벌점)과 게임 끝의 큰 보상(좋으면 +, 나쁘면 −)이에요. 탐색에서는 비용을 최소화했지만 MDP에서는 부호를 뒤집어 보상의 합을 최대화해요.", h: "Example: Grid World",
        lead: "7장 내내 쓰는 예제예요. 4×3 격자 안에서 noisy movement로 움직여요.",
        items: [
          ["생김새", "미로 같은 문제예요. agent는 격자 안에 살고 벽이 길을 막아요. (2,2)는 벽, (4,3)은 +1(보석), (4,2)는 −1(불), 시작은 (1,1)이에요."],
          ["Noisy movement", "action이 늘 계획대로 되지는 않아요. 북쪽(N)을 고르면 벽이 없을 때 80%는 북쪽으로 가요. 10%는 서쪽, 10%는 동쪽으로 가요. 가려던 방향에 벽이 있으면 그 몫만큼 제자리에 머물러요. 미끄러지는 방향은 고른 방향의 양옆 둘뿐이고 뒤로 가는 일은 없어요."],
          ["Living reward", "agent는 매 시간 단계마다 reward를 받아요. 한 걸음마다 작은 living reward(음수일 수도 있음)가 들어오고 큰 reward는 끝에 와요(좋든 나쁘든). living reward가 음수면 한 걸음마다 손해라서 빨리 끝내고 싶어지고, 그 크기가 policy를 바꿔요(13쪽)."],
          ["목표", "reward의 합을 최대로 하는 거예요."]],
        table: [["N을 골랐을 때", "확률"], ["북쪽으로 감", "0.8"], ["서쪽으로 미끄러짐", "0.1"], ["동쪽으로 미끄러짐", "0.1"], ["남쪽(반대)", "0"]] },
      { slide: "7-1-09", inclass: "deterministic한 세계라면 agent는 고른 칸으로 그대로 가요. 여기서는 같은 버튼을 눌러도 결과가 확률에 따라 갈려요. 행동 목록(N, S, E, W)은 그대로예요.", h: "Grid World의 action",
        lead: "action이 바뀐 것은 아니에요. 바뀐 것은 action의 결과가 더 이상 deterministic하지 않다는 점이에요.",
        items: [
          ["Action은 그대로", "action은 똑같이 네 방향(N, S, E, W)이에요."],
          ["Deterministic과 stochastic", "왼쪽(deterministic)은 N을 고르면 다음 state가 하나뿐이라 화살표가 하나예요. 오른쪽(stochastic)은 N을 고르면 '?' 동그라미를 거쳐 세 갈래로 나뉘어요. 이 '?'가 expectimax의 chance node이고, 17쪽에서 q-state라고 부르는 자리예요."],
          ["위험은 자리마다 달라요", "오른쪽 그림 맨 왼쪽 결과는 불 칸으로 미끄러진 경우예요. 불 옆에서는 N을 골라도 10% 확률로 불에 들어갈 수 있어서, 같은 action이어도 어디서 하느냐에 따라 위험도가 달라요."]] },
      { slide: "7-1-10", inclass: "T(s, a, s')에서 s는 지금 state, s'은 넘어갈 state, a는 그때 한 action이에요. s에서 a를 했을 때 s'에 갈 확률 P(s' | s, a)이고 model이나 dynamics라고도 불러요. R(s, a, s')은 때에 따라 R(s)나 R(s')로 줄여 써도 뜻은 같아요. start state와 terminal state도 있을 수 있어요. MDP는 nondeterministic search 문제이고 6장에서 배운 expectimax search로도 풀 수 있어요. 이제 새 도구를 배워요.", h: "Markov Decision Process",
        lead: "이 강의에서 가장 먼저 외울 쪽이에요. 3장 search 문제와 나란히 놓으면 바뀐 곳이 보여요.",
        items: [
          ["MDP의 정의", "state 집합 s ∈ S, action 집합 a ∈ A, transition function T(s, a, s'), reward function R(s, a, s'), start state, 있다면 terminal state로 정해요. T는 model 또는 dynamics라고도 불러요. R은 간단히 R(s)나 R(s')로 쓰기도 해요."],
          ["T는 확률이에요", "T(s, a, s') = P(s' | s, a)는 s에서 a를 했을 때 s'에 갈 확률이에요. 그래서 같은 s, a에서 모든 s'의 T를 더하면 1이에요. 8쪽 예로 T((3,1), N, (3,2)) = 0.8, T((3,1), N, (2,1)) = 0.1, T((3,1), N, (4,1)) = 0.1이고 합은 1이에요."],
          ["MDP는 nondeterministic search 문제", "푸는 방법 하나는 expectimax search예요. 곧 새로운 도구가 나오는데, 33쪽에서 예고하는 value iteration이에요."]],
        table: [["3장 search 문제", "MDP"], ["state, action", "state S, action A (같음)"], ["transition model RESULT(s, a) = s' 하나", "T(s, a, s') = P(s' | s, a), s'마다 확률"], ["action cost c(s, a, s')", "reward R(s, a, s') (최소화 대신 최대화)"], ["initial state, goal state", "start state, terminal state(있을 수도)"]] },
      { slide: "7-1-11", star: "마르코프 성질은 지금 state가 다음을 예측하는 데 필요한 것을 다 담는다는 거예요. 기록이 필요하면 state 안에 넣어야 해요. 교수님: \"중요한 가정입니다.\"", example: "체스 판 사진 한 장만 보고 다음 수를 정할 수 있으면 Markov예요. 그런데 '캐슬링을 했는지'처럼 판만 봐서는 모르는 기록이 규칙에 쓰이면, 그 정보를 state에 붙여 넣어야 다시 Markov가 돼요.", h: "MDP의 어디가 'Markov'인가",
        lead: "MDP에서 Markov는 action의 결과가 현재 state에만 달려 있다는 뜻이에요.",
        items: [
          ["Markov의 보통 뜻", "보통은 현재 state가 주어지면 미래와 과거가 서로 독립이라는 뜻이에요. 이름은 러시아 수학자 안드레이 마르코프(1856~1922)에서 왔어요."],
          ["MDP에서의 뜻", "과거 전체를 조건으로 넣은 확률과 현재 state와 현재 action만 넣은 확률이 같아요. 다음 state를 알려면 지금 state와 지금 action만 보면 되고, 그 전에 어디를 거쳐 왔는지는 몰라도 돼요. search에서 successor function이 지나온 기록이 아니라 현재 state에만 의존했던 것과 같아요."],
          ["실제로 쓰는 요령", "기록 속 무언가가 중요하면 그것을 state에 넣어요. 예를 들어 Racing(15쪽)에서 엔진 온도가 '최근에 Fast를 몇 번 했나'에 달려 있다면, 그 기록을 따로 기억하지 않고 Cool, Warm이라는 state 안에 넣어요. 그러면 다시 현재 state만 보고 결정할 수 있어요."]] },
      { slide: "7-1-12", star: "optimal policy와 optimal 보상의 정의가 서로를 가리키는 순환이라는 점을 짚고 넘어가라고 하셨어요.", h: "Policy",
        lead: "deterministic search의 답은 plan이었고, MDP의 답은 policy예요. 시험에 나오기 좋은 대목이에요.",
        items: [
          ["Policy π", "state를 받아 action을 돌려주는 함수예요. state마다 action 하나를 줘요. optimal policy π*는 따랐을 때 expected utility가 가장 큰 policy예요."],
          ["Policy 표는 reflex agent", "2장의 reflex agent는 '지금 state만 보고 action'했어요. optimal policy를 표로 만들어 두면 reflex agent가 최적으로 움직여요."],
          ["Expectimax와의 차이", "expectimax는 policy 전체를 계산하지 않았어요. 지금 서 있는 칸 하나에서 tree를 펼쳐 '여기서 할 action 하나'만 내요. policy는 모든 칸의 답을 한꺼번에 가진 표예요."],
          ["그림의 policy", "슬라이드 그림은 종료가 아닌 모든 s에서 R(s, a, s') = −0.03일 때의 optimal policy예요."]],
        table: [["", "plan (3장)", "policy (MDP)"], ["모양", "action 순서 [N, N, E, E, E]", "state마다 action 하나, π(s)"], ["미끄러지면", "남은 순서가 틀어짐", "도착한 칸의 action을 다시 보면 됨"], ["실행하는 agent", "plan을 따라가는 goal-based agent", "표만 보는 reflex agent"]] },
      { slide: "7-1-13", star: "reward가 policy를 만들어요. 교수님: \"The very important things\", \"I really want to important this slide\".", inclass: "수업 끝에 라이브 데모를 보여 주셨어요. noise 0.2(원하는 방향 80%), 한 걸음 보상 −0.01, 동쪽 불 칸은 −1이에요. 북쪽을 눌렀는데 옆으로 미끄러지기도 했어요. 확률대로 움직이니까요. 한 걸음 −0.01이면 거의 공짜라 불을 멀리 돌아가요. −0.4쯤이면 일곱 걸음만 가도 손해가 커서 불 옆으로 질러갈 수 있고, 극단적으로 −2면 걷는 것이 불에 빠지는 것보다 비싸서 어떻게든 빨리 끝내려 해요. 교수님: \"리워드 값을 어떻게 정하느냐에 따라 policy가 바뀐다, 이걸 알게 해 주고 싶어요.\" 11-25 수업은 여기서 끝났어요.", h: "Optimal policy",
        lead: "living reward만 네 가지로 바꾼 같은 격자예요. reward가 policy를 만들어요.",
        items: [
          ["눈여겨볼 두 칸", "불(−1) 바로 왼쪽 (3,2)와 불 아래 (4,1)이에요."],
          ["R(s) = −0.01일 때 (4,1)이 남쪽(벽)을 고르는 이유", "벽에 박으면 80% 제자리이고, 미끄러져도 서쪽이나 동쪽(벽)이라 불에 들어갈 확률이 0이에요. 한 걸음 비용이 작으니 이렇게 버티는 쪽이 나아요."],
          ["R(s) = −2.0", "한 걸음에 −2씩 깎여서 걸음 수를 줄이는 것이 먼저예요. 경로 길이만 중요해서 episode를 지금 끝내라는 뜻이에요. 출구가 −1이라도 가장 가까운 곳으로 바로 끝내요."]],
        table: [["R(s)", "(3,2)", "(4,1)", "성격"], ["−0.01", "서쪽 (불에서 멀어짐)", "남쪽 (벽에 박기)", "한 걸음이 거의 공짜라 멀리 돌아도 안전하게"], ["−0.03", "북쪽", "서쪽", "12쪽 그림, 위험을 조금 감수"], ["−0.4", "북쪽", "서쪽", "(2,1)이 동쪽으로 바뀜, 지름길을 택함"], ["−2.0", "동쪽 (불로 뛰어듦)", "북쪽 (불로)", "사는 것 자체가 손해라 가장 가까운 출구로"]] },
      { slide: "7-1-15", example: "Cool에서 Fast를 한 번 하면 받는 보상은 +2로 확정이고 다음 state만 반반이에요. Cool에서 Slow는 +1에 다음도 Cool로 확정이에요. 한 번만 보면 Fast가 1 더 받지만, Warm이 된 뒤 생길 손해(Slow밖에 못 하는 것)까지 따져야 진짜 비교가 돼요.", also: ["7-1-14"], h: "2. Example: Racing",
        lead: "Grid World가 MDP의 정의처럼 굳지 않도록 두 번째 MDP를 봐요. state 셋, action 둘이 문제 전부예요.",
        items: [
          ["Racing MDP", "로봇 자동차가 빠르게 멀리 가고 싶어요. state는 Cool, Warm, Overheated 셋이고 action은 Slow, Fast 둘이에요. 빨리 가면 reward가 두 배예요. 하지만 Fast는 엔진을 과열시킬 수 있어요. −10이고 game이 끝나요."],
          ["이 파트에서 볼 것", "plan으로는 분명히 표현할 수 없는 policy, 이 문제가 펼치는 search tree와 그 tree가 무한한 이유, 필요한 용어인 transition과 q-state예요."],
          ["감으로 보이는 policy", "Cool에서 Fast는 손해가 없어요(최악이어도 Warm). Warm에서 Fast는 무조건 과열이에요. 그래서 Cool이면 Fast, Warm이면 Slow예요."],
          ["왜 plan으로 안 되나", "Cool에서 Fast를 하면 Cool이 될지 Warm이 될지 동전 던지기라서 '다음 action'을 미리 정해 둘 수가 없어요. state를 보고 정하는 policy여야 해요."]],
        table: [["state", "action", "다음 state (확률)", "reward"], ["Cool", "Slow", "Cool (1.0)", "+1"], ["Cool", "Fast", "Cool (0.5), Warm (0.5)", "+2"], ["Warm", "Slow", "Cool (0.5), Warm (0.5)", "+1"], ["Warm", "Fast", "Overheated (1.0)", "−10, 끝"]] },
      { slide: "7-1-16", h: "Racing search tree",
        lead: "이제 reward는 가는 도중에 한 단계씩 들어와요.",
        items: [
          ["Racing의 expectimax tree", "Cool(파란 차)에서 시작해 두 단계 펼친 tree예요. 차 그림이 state(MAX 자리), 초록 동그라미가 chance node예요. 파란 선은 Slow, 빨간 선은 Fast예요."],
          ["6장 game tree와 다른 점 둘", "첫째, 6장은 점수가 잎에만 있었는데 여기서는 선을 하나 지날 때마다 +1, +2 같은 reward가 붙어요. 둘째, 과열되지 않는 한 terminal state가 없어서 tree가 무한히 내려가요."],
          ["State 공간은 작은데 tree는 커요", "그림 속 차는 결국 Cool, Warm, Overheated 세 종류뿐이에요. 같은 state 셋이 계속 반복돼요. 같은 state를 몇 번이고 다시 계산하는 낭비가 31~33쪽에서 다시 나와요."]] },
      { slide: "7-1-17", star: "q-state는 \"이 강의에서 가장 헷갈리는 개념\"이라고 하셨고, 외우는 방법 두 가지를 주셨어요.", example: "Grid World로 말하면 (3,1)에 서 있는 것이 state, '(3,1)에서 N을 누르고 바퀴가 아직 굴러가는 중'이 q-state, '(3,1)에서 N을 눌렀는데 (4,1)로 미끄러짐'이 transition 하나예요.", h: "MDP search tree",
        lead: "MDP의 각 state는 expectimax 비슷한 search tree를 펼쳐요. 이름 세 개를 위에서 아래로 짝지어 외우면 돼요.",
        items: [
          ["q-state", "action a를 하기로 정했지만 결과가 아직 정해지지 않은 (s, a)예요."],
          ["T와 R은 transition에 붙어요", "T(s, a, s') = P(s' | s, a)는 transition function, R(s, a, s')는 reward function이에요. transition 하나마다 '이 가지로 갈 확률 T'와 '이 가지를 지나며 받는 reward R'이 있어요."],
          ["q는 Q와 같아요", "q-state의 q는 27쪽 Q*(s, a)의 Q와 같은 것이에요. state에 매기는 값이 V, q-state에 매기는 값이 Q예요."]],
        table: [["그림", "이름", "뜻", "expectimax에서"], ["▲ s", "state", "지금 있는 곳", "MAX node"], ["● (s, a)", "q-state", "a를 골랐고 결과를 기다리는 중", "chance node"], ["선 (s, a, s')", "transition", "실제로 s'에 떨어진 한 경우", "chance node의 가지"]] }
    ],
    more: ["7-1-04", "7-1-08", "7-1-09", "7-1-11", "7-1-13"],
    quiz: [
      { id: "7-1-04", lead: "방금 나룻배가 미끄러진 transition model을 슬라이드의 말로 물어요." },
      { id: "7-1-03", lead: "plan과 policy를 비교해 봤으니 policy를 물어요." }] },

  { id: "discount", sec: "7-1", name: "할인 등불길", topic: "Utility, discount factor γ, V*, Q*, Bellman equation", pages: "18~33",
    notes: [
      { slide: "7-1-19", also: ["7-1-18"], h: "3. Utilities of reward sequences",
        lead: "reward가 이제 하나씩 들어오니 무엇을 더 좋아해야 할까요? 숫자 하나가 아니라 reward 수열에 대한 선호예요.",
        items: [
          ["이 파트의 순서", "많이냐 적게냐, 그리고 지금이냐 나중이냐, discounting과 선택지가 거의 없다는 정리, 게임이 끝나지 않을 때 어떻게 할까예요."],
          ["왜 utility가 필요한가", "6장에서는 잎에 숫자 하나가 있어서 비교가 쉬웠어요. MDP는 걸음마다 reward가 나와서 결과가 [r₀, r₁, r₂, ...] 같은 수열이에요. 수열끼리 어느 쪽이 좋은지 정하는 규칙(utility U)이 필요해요."],
          ["둘째 질문", "[0, 0, 1]과 [1, 0, 0]은 그냥 더하기로는 구분이 안 돼요. 그래서 다음 쪽의 discounting이 나와요."]],
        table: [["질문", "비교", "답"], ["많이냐 적게냐", "[1, 2, 2] 합 5 vs [2, 3, 4] 합 9", "[2, 3, 4] (이견 없음)"], ["지금이냐 나중이냐", "[0, 0, 1] vs [1, 0, 0], 합은 둘 다 1", "[1, 0, 0] (단순 합으로는 같음)"]] },
      { slide: "7-1-21", example: "오늘 10만 원과 1년 뒤 10만 원 중 고르라면 대부분 오늘을 골라요. 1년 뒤 10만 원을 오늘 기준 9만 원쯤으로 치는 셈이니 이 사람의 γ는 1년 단위로 약 0.9예요.", also: ["7-1-20"], h: "Discounting",
        lead: "나중 reward보다 지금 reward를 좋아하는 것도 합리적이에요. 그래서 reward의 가치를 지수적으로 줄여요.",
        items: [
          ["Discount factor γ", "γ(gamma)는 0과 1 사이 숫자예요. 지금 받으면 1, 한 걸음 뒤는 γ, 두 걸음 뒤는 γ²예요. 한 걸음 늦게 받을수록 γ를 한 번 더 곱해서 가치를 깎아요. 그림의 보석이 1, γ, γ²로 부서지는 것이 이 뜻이에요."],
          ["어떻게 discount하나", "tree를 한 층(state, q-state, state) 내려갈 때마다 discount를 한 번, 곧 γ를 하나씩 곱해요. 그래서 깊은 곳의 reward는 γ를 여러 번 곱해 거의 0이 돼요."],
          ["왜 discount하나", "빨리 받는 reward가 나중 reward보다 utility가 클 가능성이 높아요. 또 algorithm이 converge하는 데도 도움이 돼요. 이 성질 덕분에 33쪽에서 '깊은 곳은 무시해도 된다'는 말이 나와요."],
          ["예: γ = 0.5", "U([r₀, r₁, r₂]) = r₀ + γr₁ + γ²r₂로 [1, 2, 3]과 [3, 2, 1]을 비교해요."],
          ["결론", "합은 둘 다 6이지만 discount하면 큰 reward를 먼저 받는 [3, 2, 1]이 나아요. 19쪽의 [1, 0, 0] vs [0, 0, 1]도 같은 방식으로 1 vs 0.25가 되어 구분돼요."]],
        table: [["수열", "계산", "utility"], ["[1, 2, 3]", "1 + 0.5×2 + 0.25×3 = 1 + 1 + 0.75", "2.75"], ["[3, 2, 1]", "3 + 0.5×2 + 0.25×1 = 3 + 1 + 0.25", "4.25"]] },
      { slide: "7-1-22", h: "Stationary preferences",
        lead: "stationary preference를 가정하면 utility를 정의하는 방법은 둘뿐이에요.",
        items: [
          ["Stationary preference", "'오늘 좋아하던 것을 내일도 좋아한다'는 조건이에요. [a₁, a₂, ...]를 [b₁, b₂, ...]보다 좋아한다는 것과, 두 수열 앞에 같은 reward r을 붙여도 여전히 앞쪽을 좋아한다는 것이 서로 같아야 해요. 18쪽에서 말한 '선택지가 거의 없다는 정리'예요."],
          ["두 가지뿐", "additive utility U = r₀ + r₁ + r₂ + ⋯, discounted utility U = r₀ + γr₁ + γ²r₂ + ⋯예요."],
          ["γ만 고르면 돼요", "additive utility는 discounted utility에서 γ = 1인 경우예요. 결국 'γ를 얼마로 할까'만 고르면 돼요. 그래서 앞으로 MDP의 utility는 모두 discounted reward의 합으로 써요(25쪽 Recap의 'Utility = sum of (discounted) rewards')."]] },
      { slide: "7-1-23", star: "discount 퀴즈는 교수님 말로 \"very easy, but very important, also for the final exam\"이에요. γ를 0.3처럼 바꿔 주고 state마다 policy를 계산하게 낼 수 있고, 세 문제 모두 \"물어보기 쉽겠죠\"라고 하셨어요.", h: "Quiz: Discounting",
        lead: "일렬로 놓인 state a, b, c, d, e 퀴즈예요. 이 마당에서 직접 풀어 본 문제예요.",
        items: [
          ["설정", "a에서 나가면 10, e에서 나가면 1이에요. action은 left, right, 그리고 Exit(나가는 칸 a, e에서만 가능)예요. transition은 deterministic이고, reward는 나갈 때 말고는 0이에요."],
          ["핵심 식", "reward는 Exit할 때만 나오고 Exit까지 걸음 수만큼 γ가 곱해져요. n걸음 이동한 뒤 Exit하면 받는 값은 γⁿ × (나가는 reward)예요."],
          ["Quiz 1: γ = 1", "discount가 없으니 멀어도 10이 나아요. 모든 칸이 left, a에서 Exit예요."],
          ["Quiz 2: γ = 0.1", "a Exit, b left, c left, d right, e Exit예요. discount가 세면 가까운 1이 먼 10보다 나아요."],
          ["Quiz 3: d에서 left와 right가 같으려면", "d에서 left = 10γ³, right = γ예요. 10γ³ = γ에서 γ² = 1/10, γ = 1/√10 ≈ 0.316이에요. 이보다 크면 left, 작으면 right예요."]],
        table: [["state", "left로 a까지", "right로 e까지", "γ = 1", "γ = 0.1"], ["a", "바로 Exit: 10", "", "Exit", "Exit"], ["b", "10γ", "γ³", "left (10 vs 1)", "left (1 vs 0.001)"], ["c", "10γ²", "γ²", "left (10 vs 1)", "left (0.1 vs 0.01)"], ["d", "10γ³", "γ", "left (10 vs 1)", "right (0.01 vs 0.1)"], ["e", "10γ⁴", "바로 Exit: 1", "left (10 vs 1)", "Exit (0.001 vs 1)"]] },
      { slide: "7-1-24", star: "무한 utility를 피하는 세 가지 방법(finite horizon, discounting, absorbing state)을 두고 \"please remember those three solutions\"라고 하셨어요.", h: "Infinite utilities?!",
        lead: "game이 영원히 계속되면 reward가 무한히 쌓일까요? Racing이 그런 예예요.",
        items: [
          ["문제", "Racing에서 계속 Slow만 하면 매번 +1씩 영원히 받아요. 합이 무한대가 되면 '무한대 vs 무한대'라서 policy끼리 비교가 안 돼요."],
          ["Finite horizon이 nonstationary인 이유", "depth-limited search와 비슷하게 T단계가 지나면 episode를 끝내요(예: 수명). 남은 시간이 1단계뿐이면 뒤를 걱정할 일이 없어 당장 reward가 큰 action을 고르면 되고, 시간이 많으면 그 action이 데려갈 다음 state까지 따져야 해요. 같은 state인데 남은 시간에 따라 답이 달라질 수 있어요. 다만 racing에서는 남은 시간이 얼마든 Cool에서 Fast, Warm에서 Slow예요. π가 남은 시간에 달려 있어요."],
          ["Discounting의 상한", "0 < γ < 1을 쓰면 무한히 더해도 R<sub>max</sub>/(1 − γ)를 넘지 않아요. 등비급수에서 나와요. 매번 최대 reward R<sub>max</sub>를 받아도 R<sub>max</sub>(1 + γ + γ² + ⋯) = R<sub>max</sub> / (1 − γ)예요. γ = 0.9면 상한은 10 R<sub>max</sub>, Racing에서 R<sub>max</sub> = 2이므로 20을 넘지 않아요. γ가 작을수록 horizon이 짧아요. 더 가까운 미래만 봐요."],
          ["Absorbing state", "어떤 policy를 따르든 결국 terminal state에 닿도록 보장하는 거예요(Racing의 Overheated처럼)."]],
        table: [["해법", "방법", "대가"], ["finite horizon", "T단계에서 강제 종료", "남은 시간에 따라 policy가 바뀜 (nonstationary)"], ["discounting", "0 < γ < 1", "먼 미래를 덜 봄"], ["absorbing state", "언젠가 반드시 끝나는 state를 둠", "모든 policy에서 성립해야 함"]] },
      { slide: "7-1-25", h: "Recap: MDP 정의",
        lead: "1~3파트를 한 쪽으로 모은 정리예요.",
        items: [
          ["MDP를 정하는 여섯 가지", "10쪽 정의에 discount factor γ가 더해져서 MDP는 (S, s₀, A, T, R, γ)로 정해져요. state 집합 S, start state s₀, action 집합 A, transition P(s'|s,a) 또는 T(s,a,s'), reward R(s,a,s'), 그리고 γ예요."],
          ["지금까지 나온 양", "policy는 state마다 고른 action이고, utility는 discounted reward의 합이에요."],
          ["그림의 세 층", "▲ s, ● (s, a), ▲ s'은 17쪽 그대로예요. 다음 파트에서 이 각 층에 값을 매겨요. state에는 V*, q-state에는 Q*예요."]] },
      { slide: "7-1-27", also: ["7-1-26"], h: "4. Solving MDPs: optimal quantities",
        lead: "'돌고 도는' 말을 연립 방정식으로 풀어요.",
        items: [
          ["돌고 도는 말", "V*는 최적으로 행동할 때의 값인데, 최적 action은 V*가 큰 쪽으로 가는 것이에요. 정의가 서로를 가리켜요. 이것을 식으로 적은 것이 30쪽 Bellman equation이에요."],
          ["이 파트의 순서", "optimal quantity 세 가지 V*, Q*, π*, 격자에서 읽어 보기와 Q value가 action을 알려 주는 이유, state의 값(재귀적 정의, Bellman equation), value iteration과 converge하는 이유예요."],
          ["정의", "V*(s)는 s에서 시작해 최적으로 행동할 때의 expected utility예요. Q*(s, a)는 s에서 a를 먼저 하고 그 뒤로는 최적으로 행동할 때의 expected utility예요. π*(s)는 s에서의 optimal action이에요."],
          ["Q*의 '주의' 줄", "a가 좋은 action일 필요는 없어요. Q*(s, a)는 a가 나쁜 action이어도 정의돼요. 첫 action만 a로 강제하고 그다음부터 최적으로 갈 때의 값이라서 action마다 하나씩 있어요."],
          ["세 양의 관계", "V*(s) = max<sub>a</sub> Q*(s, a)이고, π*(s)는 Q*(s, a)를 가장 크게 하는 a예요."]],
        table: [["양", "붙는 곳", "뜻"], ["V*(s)", "▲ state", "여기서부터 잘하면 평균 몇 점"], ["Q*(s, a)", "● q-state", "여기서 a를 하고, 그 뒤 잘하면 평균 몇 점"], ["π*(s)", "state", "여기서 할 가장 좋은 action"]] },
      { slide: "7-1-28", h: "Demo: Grid World의 V value",
        lead: "noise 0.2, discount 0.9, living reward 0일 때 V value예요.",
        items: [
          ["Noise 0.2", "8쪽의 80% / 10% / 10% 설정이에요."],
          ["출구에서 멀수록 떨어져요", "reward가 늦게 오고 미끄러질 기회도 많아지기 때문이에요. 숫자 하나에 길이 얼마나 멀고 얼마나 위험한지가 다 녹아 있어요."]],
        table: [["", "1열", "2열", "3열", "4열"], ["3행", "0.64", "0.74", "0.85", "+1.00"], ["2행", "0.57", "벽", "0.57", "−1.00"], ["1행", "0.49", "0.43", "0.48", "0.28"]] },
      { slide: "7-1-29", star: "\"Q-values tell you which action to take. Values do not.\" 이 쪽을 기억하라고 하셨고, 다음 두 장의 내용이 모두 이것의 변형이라고 하셨어요.", h: "Demo: Q value",
        lead: "이제 칸마다 action별로 하나씩, Q*(s, a)가 네 개 있어요. Q value는 어떤 action을 할지 알려 줘요. V value는 알려 주지 않아요.",
        items: [
          ["핵심", "V value 0.57만 봐서는 어느 쪽으로 가야 하는지 모르고, Q value를 봐야 알아요."],
          ["(3,2) 칸(불 왼쪽)의 북쪽 Q 확인", "Bellman 식으로 확인해 볼 수 있어요. 0.8 × 0.9 × 0.85 (북쪽 (3,3)) + 0.1 × 0.9 × 0.57 (서쪽은 벽, 제자리) + 0.1 × 0.9 × (−1.00) (동쪽 불) = 0.612 + 0.051 − 0.090 = 0.573이에요. 그림의 0.57과 같아요."],
          ["같은 칸 동쪽 Q", "0.8 × 0.9 × (−1) + 0.1 × 0.9 × 0.85 + 0.1 × 0.9 × 0.48 = −0.600이에요. 그림의 −0.60과 같아요."],
          ["Policy는 가장 큰 Q", "네 Q value(0.57, 0.53, −0.60, 0.30) 중 가장 큰 북쪽이 이 칸의 policy이고, 그 값 0.57이 V value예요."]] },
      { slide: "7-1-30", example: "Racing(15쪽), γ = 1에서 Warm이 Fast를 하는 Q예요. 과열(확률 1.0, 보상 −10) 뒤에는 아무것도 없으니 Q*(Warm, Fast) = 1.0 × (−10 + 0) = −10이에요. Slow는 매번 +1 이상을 받으니 Warm에서는 Slow가 optimal이에요.", h: "Values of states",
        lead: "state의 expectimax 값을 계산하는 것이 기본 연산이에요. 7-1에서 꼭 외울 식이에요.",
        items: [
          ["기본 연산", "최적 action을 할 때의 expected utility, 곧 discounted reward 합의 평균이에요. expectimax가 계산하던 것과 똑같아요."],
          ["재귀적 정의", "V*(s)는 Q*(s, a) 중 가장 큰 값이고, Q*(s, a)는 s'마다 (확률 T) × (reward R + γ × 다음 state 값 V*(s'))를 더한 것이에요. 두 식을 합치면 V*(s) = max<sub>a</sub> Σ<sub>s'</sub> T(s, a, s') [R(s, a, s') + γV*(s')]이고, 이것이 Bellman equation이에요. tree 한 층씩 읽으면 돼요."],
          ["대괄호 안", "R(s, a, s') + γV*(s')는 '이번 걸음 reward + discount된 남은 미래 값'이에요. 6장 expectimax와 다른 점은 reward R이 매 걸음 더해지고 γ가 곱해진다는 것뿐이에요."],
          ["연립 방정식", "식 양쪽에 V*가 있어서 '돌고 도는' 정의예요. state마다 이런 식이 하나씩 있으니 연립 방정식이 되고, 이것을 푸는 방법이 33쪽의 value iteration이에요."]],
        table: [["식", "tree에서", "하는 일"], ["V*(s) = max<sub>a</sub> Q*(s, a)", "▲ state (MAX)", "action들 중 가장 좋은 것"], ["Q*(s, a) = Σ T [R + γV*(s')]", "● q-state (chance)", "결과들의 확률 가중 평균"]] },
      { slide: "7-1-31", h: "Racing search tree: 일이 너무 많다",
        lead: "expectimax는 이 tree를 다 돌아서 정확히 V*를 얻어요. 맞아요. 그런데 현명한가요?",
        items: [
          ["서로 다른 state는 셋뿐", "Cool, Warm, Overheated예요. 일은 지수적으로 늘지만 문제 자체는 그대로예요."],
          ["Expectimax의 낭비", "expectimax로는 일을 너무 많이 해요. 문제는 state가 반복된다는 점이에요. 같은 state(Cool, Warm)를 tree 곳곳에서 다시 계산해요."],
          ["아이디어", "필요한 양은 한 번만 계산하자. state마다 값을 한 번만 계산해 저장(cache)해요."]] },
      { slide: "7-1-32", h: "Racing search tree: 끝없는 tree",
        lead: "또 하나의 문제는 tree가 끝없이 이어진다는 거예요.",
        items: [
          ["문제", "tree가 무한히 깊어요."],
          ["아이디어", "깊이 제한 계산을 하되, 값의 변화가 작아질 때까지 깊이를 1, 2, 3, ...으로 늘려 가요. 값이 거의 안 변하면 멈춰요."],
          ["참고", "γ < 1이면 tree 깊은 곳은 결국 상관이 없어져요."]] },
      { slide: "7-1-33", star: "마지막 말로, 값을 저장하고 깊은 곳을 무시하는 두 아이디어를 합친 것이 value iteration이라고 하셨어요. 교수님: \"value iteration이 어떤 두 가지 아이디어를 함축하고 있는지를 물어볼 수도 있습니다.\"", h: "Value iteration의 아이디어",
        lead: "값을 저장해 두고 깊은 곳은 무시하자. 이것이 value iteration이에요.",
        items: [
          ["두 아이디어를 합치면", "tree를 그리는 대신 state 3개짜리 표에 값을 적어 두고, Bellman 식으로 표를 한 번씩 고쳐 쓰기를 되풀이해요. Racing이면 한 번에 계산할 칸이 3개뿐이라 tree처럼 지수적으로 커지지 않아요. 다음 강의의 주제예요."],
          ["깊은 곳을 무시해도 되는 이유", "21쪽 discounting이에요. k층 아래 reward에는 γᵏ가 곱해져서, γ = 0.9이고 k = 50이면 0.9⁵⁰ ≈ 0.005배밖에 반영되지 않아요."]] }
    ],
    more: ["7-1-18", "7-1-20", "7-1-22", "7-1-23", "7-1-24", "7-1-25"],
    quiz: [
      { id: "7-1-17", lead: "방금 다이얼로 맞춘 일을 숫자만 바꿔 풀어요." },
      { id: "7-1-16", lead: "첫 판에서 한 utility 계산을 한 번 더 해요." }] },

  { id: "bellman", sec: "7-2", name: "레이싱 수레", topic: "Bellman equation, value iteration", pages: "1~3, 7~14",
    notes: [
      { slide: "7-2-02", example: "그림의 로봇은 (3,1)에서 북쪽을 골라요. 80%는 (3,2)로 올라가고, 10%는 서쪽 (2,1), 10%는 동쪽 (4,1)로 미끄러져요. 북쪽을 눌러도 남쪽으로 가는 일은 없어요.", inclass: "12-02 녹음은 2쪽 복습 중간부터 잡혔어요. living reward는 칸마다 받는 작은 음수 보상이라 칸을 지날 때마다 내는 벌금 같다고 하셨어요. MDP도 state와 action은 예전 탐색과 같아요. 새로 생긴 건 행동 결과가 확률로 정해지는 transition function T와 reward R이에요.", cover: "7-2-01", h: "Chapter 7 Part II: Solving MDPs (복습: Grid World)",
        lead: "7-1은 MDP를 정의하고 33쪽에서 '값을 저장하고 깊은 곳은 무시하자 = value iteration'으로 끝났어요. 7-2는 그 value iteration을 실제 algorithm으로 만들어요.",
        items: [
          ["이번 강의 순서", "1. 복습: Grid World, MDP, optimal quantity, V*와 Q* 그림(2~6쪽). 2. Bellman equation(7~8쪽). 3. value iteration: update rule, time-limited value, Racing 계산, convergence(9~15쪽)."],
          ["Grid World 복습", "미로 같은 문제예요. agent는 격자 안에 살고 벽이 길을 막아요. noisy movement로 북쪽 action은 80% 확률로 북쪽, 10%는 서쪽, 10%는 동쪽으로 가요. 가려던 방향에 벽이 있으면 제자리에 머물러요. 매 시간 단계마다 reward를 받아요. 작은 living reward(음수일 수도 있음)와 끝에 오는 큰 reward(좋든 나쁘든)예요."],
          ["7-1 8쪽과 다른 점", "마지막 줄 목표에 (discounted)가 붙었어요. 목표는 (discounted) reward의 합을 최대로 하는 거예요. 7-1 21쪽에서 배운 γ가 이제 목표 식에 들어가요."]] },
      { slide: "7-2-03", example: "Racing(7-1 15쪽)이면 S = {Cool, Warm, Overheated}, A = {Slow, Fast}예요. policy 하나를 적으면 {Cool: Fast, Warm: Slow}처럼 state마다 action이 하나씩 붙어요.", inclass: "기본 탐색의 답은 action 순서였고, MDP의 답은 state마다 action을 정해 둔 policy예요. 교수님: \"expectimax를 꼭 생각해 주세요. MDP를 보는 기본 시선이에요.\" MAX node에서는 value, chance node에서는 Q-value를 떠올리면 된다고 하셨어요.", h: "Recap: MDP",
        lead: "7-1 25쪽 정리에 'value'와 'Q value' 두 줄이 새로 붙었어요.",
        items: [
          ["MDP 복습", "state S, action A, transition P(s'|s,a) 또는 T(s,a,s'), reward R(s,a,s') (그리고 discount γ), start state s₀예요."],
          ["양", "policy는 state마다 action을 짝지은 것, utility는 discounted reward의 합, value는 state에서 본 미래 utility의 기댓값(MAX node), Q value는 q-state에서 본 미래 utility의 기댓값(chance node)이에요."],
          ["Utility와 value", "헷갈리기 쉬워요. utility는 실제로 받은 reward 수열 하나의 합이에요. value는 앞으로 생길 수 있는 모든 수열의 utility를 확률로 평균 낸 것이에요."],
          ["그림의 오타", "그림 아래 ▲ 옆의 's는 s'(다음 state)를 잘못 적은 거예요."]],
        table: [["그림", "이름", "붙는 값"], ["▲ s", "state (MAX node)", "V(s)"], ["● s, a", "q-state (chance node)", "Q(s, a)"], ["선 s, a, s'", "transition", "T(s, a, s'), R(s, a, s')"]] },
      { slide: "7-2-08", n: {"7-2-08": ["7-2n-08"]}, exam: "7-2 8쪽, 10쪽. 교수님: \"중요함\"(8쪽 필기), \"이거 중요해, 방정식이 중요해\"(10쪽 필기), \"이 틀만 외우시면 이 식을 쓸 수 있습니다\"(녹음 21분). 녹음 31분(흐림)에서는 \"미끄러지는 80%, 10% 숫자가 바뀔 수도 있다\"고 하셨어요.", example: "5쪽 시작 칸 (1,1)에 대 보면(γ = 0.9, living reward 0) 북쪽 action은 80% (1,2)로, 10%는 서쪽 벽에 막혀 제자리, 10%는 동쪽 (2,1)로 가요. Q*((1,1), 북) = 0.8 × 0.9 × 0.57 + 0.1 × 0.9 × 0.49 + 0.1 × 0.9 × 0.43 = 0.410 + 0.044 + 0.039 = 0.493이에요. 그림의 V*(1,1) = 0.49와 맞으니 이 값들은 Bellman 조건을 만족해요.", inclass: "최적 action은 두 부분으로 나뉘어요. 지금 고르는 최선의 첫 action 하나, 그리고 어디에 떨어지든 그 뒤로 최적으로 행동하기예요. 이게 recursive decomposition이에요. 교수님: \"식으로 쓰면 조건일 뿐이고 알고리즘이나 레시피가 아니에요.\" Bellman equation만으로는 V*를 풀지 못하고 Q-value와 value가 지켜야 할 조건만 알 수 있어요. 푸는 법은 뒤의 value iteration에서 나와요. 이 교과서는 처음에 추상적으로 두고 점점 자세히 들어간다고 하셨어요. 8쪽에서 V*(s) = max<sub>a</sub> Q*(s, a)는 MAX node, Q*(s, a) = Σ<sub>s'</sub> T(s, a, s') [R(s, a, s') + γV*(s')]는 s'마다 T를 가중치로 평균 낸 chance node예요. Grid World로 보면 T는 왼쪽으로 가려다 위아래로 미끄러지는 확률, R은 움직일 때 받는 small living reward예요. 교수님: \"expectimax만 머릿속에 두면 순식간에 쓸 수 있어요.\" 합친 식 V*(s) = max<sub>a</sub> Σ<sub>s'</sub> T [R + γV*(s')]는 외워 두기를 권하셨어요.", also: ["7-2-07"], h: "Bellman equation",
        lead: "최적이 되는 법은 두 단계예요. 1단계는 첫 action을 올바르게 하기, 2단계는 그 뒤로도 계속 최적으로 행동하기예요.",
        items: [
          ["Recursive decomposition", "지금 좋은 action 하나, 그다음은 어디에 떨어지든 거기서부터 optimal action이에요."],
          ["식으로 쓰면 조건이에요", "알고리즘이 아니라 조건이에요. algorithm은 그다음에 나와요."],
          ["One-step lookahead", "'최적 utility'를 expectimax 점화식으로 정의하면 최적 utility 값들 사이에 간단한 한 걸음 앞보기 관계가 생겨요."],
          ["식", "V*(s) = max<sub>a</sub> Q*(s, a), Q*(s, a) = Σ<sub>s'</sub> T(s, a, s') [R(s, a, s') + γV*(s')], 둘을 합치면 V*(s) = max<sub>a</sub> Σ<sub>s'</sub> T(s, a, s') [R(s, a, s') + γV*(s')]예요. 이것이 Bellman equation이고, 앞으로 계속 쓸 방식으로 optimal value를 규정해요."],
          ["놓치기 쉬운 점", "7쪽 셋째 줄이에요. 이 식은 '참값 V*라면 이 등식을 만족한다'는 조건이에요. 식 양쪽에 V*가 있어서 식만 써 놓아서는 V*를 계산할 수 없어요. 이 조건을 계산 절차로 바꾼 것이 10쪽 value iteration이에요."],
          ["tree 읽기(필기)", "세모 s(MAX node)는 max, 동그라미 (s, a)(chance node, q-state)는 확률 가중 평균 Σ T예요."],
          ["예(필기)", "Racing(7-2 14쪽) Cool에서 Fast = 2 + ½(2) + ½(1) = 3.5예요(γ = 1, V₁ = Cool 2, Warm 1)."]],
        table: [["7쪽 말", "8쪽 식에서"], ["1단계: 첫 action을 올바르게", "max<sub>a</sub> (action 중 가장 좋은 것)"], ["떨어지는 곳은 확률로 정해짐", "Σ<sub>s'</sub> T(s, a, s') (결과들의 확률 가중 평균)"], ["이번 걸음 reward", "R(s, a, s')"], ["2단계: 계속 최적으로", "γV*(s') (다음 state의 optimal value, discount)"]] },
      { slide: "7-2-09", h: "1. Value iteration",
        lead: "7쪽에서 '조건이지 알고리즘이 아니다'라고 한 것을 이 절에서 algorithm으로 만들어요.",
        items: [
          ["이 절에서 하는 일", "update rule과 그 뒤의 층 그림, Racing MDP로 직접 돌려 보기, 왜 converge하는지 증명 개요, 그리고 더 나은 방법을 찾게 만드는 두 가지가 나와요. 마지막 '두 가지'는 이 파일(15쪽까지)에는 아직 나오지 않아요."],
          ["케이크 그림", "n−2층, n−1층을 먼저 쌓아야 n층을 올릴 수 있다는 그림이에요. value iteration이 V₀, V₁, V₂를 차례로 쌓는 순서와 같아요."]],
        table: [["이 쪽의 줄", "다루는 쪽"], ["update rule", "10, 13쪽"], ["층 그림 (time-limited value)", "11~12쪽"], ["Racing으로 돌려 보기", "14쪽"], ["convergence 증명 개요", "15쪽"]] },
      { slide: "7-2-10", exam: "7-2 8쪽, 10쪽. 교수님: \"이거 중요해, 방정식이 중요해\"(10쪽 필기). 식은 그대로 쓰고 확률(80%, 10%)만 바꿔 계산하는 문제에 대비해 두세요(녹음 31분, 흐림).", n: {"7-2-10": ["7-2n-10"]}, example: "계산기를 라디안 모드로 두고 cos 버튼을 계속 누르면 어떤 숫자에서 시작해도 0.739...에서 멈춰요. cos(x) = x를 만족하는 fixed point예요. value iteration도 V<sub>0</sub> = 0에서 시작해 Bellman 갱신 버튼을 계속 누르는 셈이에요.", inclass: "Bellman equation은 양쪽에 V*가 있어서 그대로는 못 풀어요. value iteration은 오른쪽을 이미 계산한 V<sub>k</sub>로 바꿔 왼쪽 V<sub>k+1</sub>에 넣는 대입(:=)이라 바로 돌릴 수 있어요. 그래서 value iteration을 fixed point solution method라고 불러요. fixed point가 있고 거기로 다가가는 방법이에요. 변화가 충분히 작아질 때까지 계속 고치면 V*에 다가가요. V<sub>k</sub>는 time-limited value로도 읽혀요. k걸음만 할 수 있을 때의 값이에요. 녹음 31분(흐림)에서는 학생이 이 수식이 시험에 나오는지 물은 듯하고, 교수님이 \"미끄러지는 80%, 10% 숫자가 바뀔 수도 있다\"고 하셨어요. 식은 그대로 쓰고 확률만 바꿔 계산하는 문제에 대비해 두세요.", h: "Value iteration",
        lead: "Bellman equation은 optimal value를 규정하고, value iteration은 그 value를 계산해요.",
        items: [
          ["두 식", "Bellman equation은 V*(s) = max<sub>a</sub> Σ<sub>s'</sub> T(s, a, s') [R(s, a, s') + γV*(s')]이고, value iteration은 V<sub>k+1</sub>(s)를 max<sub>a</sub> Σ<sub>s'</sub> T(s, a, s') [R(s, a, s') + γV<sub>k</sub>(s')]로 새로 적어요. 두 식은 거의 같고 기호와 오른쪽 값만 달라요."],
          ["계산이 되는 까닭", "오른쪽에 이미 아는 V<sub>k</sub>를 넣으니 계산이 돼요. 얻은 V<sub>k+1</sub>을 다시 오른쪽에 넣기를 되풀이해요."],
          ["Fixed point", "value iteration은 그저 fixed-point 풀이법이에요. fixed point는 넣은 값과 나온 값이 같아지는 점이에요. V<sub>k+1</sub> = V<sub>k</sub>가 되면 그 값은 Bellman 등식을 만족하니 V*예요."],
          ["Time-limited value", "V<sub>k</sub> 벡터는 time-limited value로도 읽을 수 있어요. 11쪽에서 설명해요."],
          ["읽는 법(필기)", "action a마다 [보상 R + 할인 γ × 다음 state 값 V*(s')]을 전이 확률 T로 평균 내고, 그중 가장 큰 값(max)이 V*(s)예요."],
          ["이유(필기)", "Bellman equation은 최적 값이 만족해야 하는 조건(characterize)을 적은 것이라 이것만으로는 값을 계산하지 못해요(7쪽 'conditions, not an algorithm')."],
          ["대조(필기)", "value iteration은 같은 식을 계산(computes)으로 바꾼 것이에요. 양쪽 V*를 V<sub>k+1</sub> := ... V<sub>k</sub>(s')로 바꿔 반복해요."],
          ["예(필기)", "Racing(14쪽) V₂(Cool) = max(Slow 3, Fast 3.5) = 3.5예요."]],
        table: [["", "Bellman equation", "value iteration"], ["기호", "= (등식, 조건)", ":= (대입, 갱신)"], ["왼쪽", "V*(s)", "V<sub>k+1</sub>(s) (새로 적을 값)"], ["오른쪽", "V*(s') (모르는 참값)", "V<sub>k</sub>(s') (지난번에 계산해 둔 값)"]] },
      { slide: "7-2-11", inclass: "V<sub>k</sub>는 depth-k expectimax와 같아요. Grid World 데모로 k를 하나씩 늘려 보여 주셨어요(living reward 0). k = 1이면 출구 칸에서 Exit 한 번만 할 수 있어 출구 칸만 값이 생겨요. 멀리 있는 칸은 두 걸음으로도 보상을 못 받으니 값이 0이에요. k = 3이 되면 이미 값이 있던 칸의 값도 올라요. 미끄러져 제자리에 있다가 다시 가는 길이 더해지기 때문이에요. 걸음이 늘수록 이런 길이 계속 더해지지만 걸음마다 γ가 곱해져 0에 가까워지니 값이 수렴하리라 짐작할 수 있다고 하셨어요. 12-02 수업은 이 데모까지 하고 끝났어요. 14~15쪽은 12-04 수업에서 했어요(녹음은 14쪽 예제부터 잡힘).", h: "Time-limited values",
        lead: "핵심 아이디어예요. V<sub>k</sub>(s)는 game이 k걸음 뒤에 끝난다면 s의 optimal value예요.",
        items: [
          ["같은 말로", "s에서 depth-k expectimax를 하면 나오는 값이에요."],
          ["그림 읽기", "11쪽 그림은 Cool에서 시작한 깊이 2 tree를 V₂(Cool) 세모 하나로 접어요. k는 '남은 걸음 수'예요."]],
        table: [["값", "뜻"], ["V₀(s)", "남은 걸음 0: 아무것도 못 받으니 0"], ["V₁(s)", "한 걸음 남음: reward 한 번 중 가장 좋은 것"], ["V₂(s)", "두 걸음 남음: 깊이 2 expectimax"], ["V<sub>k</sub>(s)", "k가 클수록 V*(s)에 가까워짐"]] },
      { slide: "7-2-12", example: "12쪽 tree의 V₂ 층에는 차가 9대 있고, V₁, V₀ 층으로 내려가면 더 많아져요. 칸 방식은 층마다 서로 다른 state 3개만 계산하면 돼요. 14쪽 그림의 V 값 표는 할인 없이 Cool, Warm, Overheated 순으로 V₀ = 0, 0, 0, V₁ = 2, 1, 0, V₂ = 3.5, 2.5, 0이에요. 같은 갱신을 두 번 더 계산하면 V₃ = 5, 4, 0, V₄ = 6.5, 5.5, 0이고(이 둘은 슬라이드에 없는 계산값), policy는 V₁부터 줄곧 Cool이면 Fast, Warm이면 Slow예요.", h: "Computing time-limited values",
        lead: "층 하나에 모든 state의 V<sub>k</sub>를 한꺼번에 담아요.",
        items: [
          ["다음 층 만들기", "다음 층을 만들려면 state마다 expectimax를 한 층씩, 바로 아래 층 값을 읽어서 해요. 아래(V₀)부터 위로 쌓으니 V<sub>k+1</sub>을 계산할 때 필요한 V<sub>k</sub>는 이미 다 있어요."],
          ["Dynamic programming", "같은 부분 문제의 답을 저장해 두고 다시 쓰는 방법이에요. tree에서는 한 state가 수백 번 나왔지만 여기서는 층마다 한 번이에요."],
          ["Tree와 표", "12쪽 오른쪽은 7-1 31~32쪽의 Racing tree이고, 왼쪽은 같은 계산을 state 3개짜리 칸으로 접은 거예요. tree는 아래로 갈수록 node가 지수적으로 늘지만 왼쪽 칸은 층마다 V<sub>k</sub>(Cool), V<sub>k</sub>(Warm), V<sub>k</sub>(Overheated) 셋뿐이에요."]] },
      { slide: "7-2-13", example: "Grid World는 벽을 빼면 state 11개, action 4개예요. 반복 한 번에 많아야 11 × 11 × 4 = 484번 곱하고 더해요. 5쪽 그림은 이것을 100번 반복한 결과예요. Racing MDP는 할인 없이(γ = 1) V₀ = (0, 0, 0)에서 시작해 V₁ = (2, 1, 0), V₂ = (3.5, 2.5, 0)으로 한 층씩 올라가요(Cool, Warm, Overheated 순, 14쪽).", h: "Value iteration algorithm",
        lead: "V₀(s) = 0에서 시작해요. 남은 시간이 없으면 기대 reward 합은 0이에요.",
        items: [
          ["순서대로", "1. 모든 state s에 V₀(s) = 0을 적는다. 2. 모든 state s마다, action a마다 Σ<sub>s'</sub> T(s, a, s') [R(s, a, s') + γV<sub>k</sub>(s')]를 계산하고 가장 큰 값을 V<sub>k+1</sub>(s)에 적는다. 3. V<sub>k+1</sub>과 V<sub>k</sub>가 거의 같으면 멈추고, 아니면 k를 하나 늘려 2로 돌아간다. converge할 때까지 반복해요."],
          ["반복 한 번의 복잡도 O(S²A)", "state S개마다 action A개를 보고, action마다 다음 state s'를 최대 S개 더해요. 곱하면 S × A × S예요. tree처럼 깊이에 따라 지수적으로 늘지 않고 반복 한 번마다 늘 같은 양이에요."],
          ["Theorem", "유일한 optimal value로 converge해요. 기본 아이디어는 근삿값이 optimal value 쪽으로 다듬어진다는 거예요."],
          ["Policy may converge long before values do", "값은 소수점 아래에서 계속 조금씩 바뀌어도 state마다 '가장 큰 Q의 action'은 일찍 정해지고 그 뒤로 안 바뀌는 경우가 많아요. 14쪽 Racing에서 V₁부터 policy가 그대로인 것을 직접 볼 수 있어요."]] },
      { slide: "7-2-14", exam: "7-2 14쪽. 12-04 수업에서 칠판에 직접 풀었어요. 교수님: \"이 규칙을 기억해 주세요\"(녹음 7분 30초, 흐림).", example: "한 번 더 돌린 V₃예요. Cool은 Slow 1 + 3.5 = 4.5, Fast 2 + ½(3.5) + ½(2.5) = 5라서 5예요. Warm은 Slow ½(1 + 3.5) + ½(1 + 2.5) = 4, Fast는 −10이라서 4예요. V₃ = 5, 4, 0이고, policy는 V₁부터 줄곧 'Cool이면 Fast, Warm이면 Slow'예요. 13쪽 'policy는 값보다 먼저 수렴한다'가 이 모습이에요.", inclass: "12-04 수업은 칠판에 갱신식 V<sub>k+1</sub>(s) := max<sub>a</sub> Σ<sub>s'</sub> T(s, a, s') [R(s, a, s') + γV<sub>k</sub>(s')]를 쓰고 Racing 예제를 손으로 풀며 시작했어요(할인 없음, γ = 1). V₁은 V₀이 모두 0이라 한 걸음 보상만 봐요. Cool은 Slow 1 × 1 = 1, Fast ½ × 2 + ½ × 2 = 2라서 2예요. Warm은 Slow ½ × 1 + ½ × 1 = 1이고, Fast는 확실히 −10이라 expectimax의 max에서 고를 일이 없어 계산하지 않았어요. 그래서 1이에요. V₂는 이번엔 V₁을 미래 값으로 넣어요. Cool의 Slow는 1 + V₁(Cool) = 1 + 2 = 3, Fast는 2 + ½ × 2 + ½ × 1 = 3.5라서 3.5예요. Warm의 Slow는 ½(1 + 2) + ½(1 + 1) = 2.5예요. Overheated는 그냥 0이에요. 답은 Cool 3.5, Warm 2.5, Overheated 0이에요. 풀고 나서 \"이 규칙을 기억해 주세요\"라고 하셨어요(녹음 7분 30초, 흐림).", h: "Example: Value iteration (Racing)",
        lead: "discount 없음(γ = 1)으로 가정해요. (Cool, Warm, Overheated) 순으로 V₀ = (0, 0, 0), V₁ = (2, 1, 0), V₂ = (3.5, 2.5, 0)이에요.",
        items: [
          ["슬라이드의 계산", "V₂에서 Cool이 Fast를 하면 2 + ½(2) + ½(1) = 3.5로 Slow의 3보다 커요. V₂에서 Warm이 Slow를 하면 ½(1 + 2) + ½(1 + 1) = 2.5예요. Warm에서 Fast는 −10으로 가니 이길 수 없어서 계산하지 않아요."],
          ["Cool에서 Fast의 reward", "다음 state와 상관없이 +2라서 슬라이드는 2를 앞으로 빼서 2 + ½(2) + ½(1)로 적었어요. ½(2 + 2) + ½(2 + 1)과 같은 값이에요."],
          ["Overheated", "끝난 state라 action이 없어서 언제나 0이에요. transition과 reward는 7-1 15쪽 표 그대로이고, γ = 1이라 γV<sub>k</sub>는 그냥 V<sub>k</sub>예요."],
          ["끝없이 커져요", "discount가 없고 과열하지 않는 한 끝나지 않는 문제라서 이대로 반복하면 V<sub>k</sub>는 끝없이 커져요. 15쪽 convergence 조건과 이어서 보세요."]],
        table: [["", "state", "Slow", "Fast", "새 값"], ["V₁", "Cool", "1.0 × (1 + 0) = 1", "½(2 + 0) + ½(2 + 0) = 2", "2 (Fast)"], ["V₁", "Warm", "½(1 + 0) + ½(1 + 0) = 1", "1.0 × (−10 + 0) = −10", "1 (Slow)"], ["V₂", "Cool", "1 + V₁(Cool) = 1 + 2 = 3", "½(2 + 2) + ½(2 + 1) = 3.5", "3.5 (Fast)"], ["V₂", "Warm", "½(1 + 2) + ½(1 + 1) = 2.5", "−10 + 0 = −10", "2.5 (Slow)"]] }
    ],
    more: ["7-2-03", "7-2-07", "7-2-10", "7-2-11", "7-2-13"],
    quiz: [
      { id: "7-2-10", img: ["7-1-15", "7-2-14"], lead: "방금 쌓은 표에 한 층을 더 쌓아요. 그림은 Racing의 transition 표와 V₁, V₂ 계산이에요." },
      { id: "7-2-01", lead: "Bellman equation이 무엇인지 슬라이드의 말로 물어요." }] },

  { id: "lantern", sec: "7-2", name: "등불 격자", topic: "V*, Q*, π*, convergence of value iteration", pages: "4~6, 15",
    notes: [
      { slide: "7-2-04", exam: "7-2 4쪽. 교수님: \"state랑 Q-state의 차이를 알고 있어야 합니다\"(녹음 7분).", example: "6쪽 시작 칸 (1,1)의 Q*는 북 0.49, 서 0.45, 남 0.44, 동 0.41이에요. 가장 큰 북 0.49가 5쪽 V*(1,1) = 0.49와 같고, 그래서 π*(1,1) = 북이에요(5쪽 그림의 위쪽 세모).", inclass: "\"state랑 Q-state의 차이를 알고 있어야 합니다.\" 결정적 탐색에서는 action을 고르는 순간 다음 state가 정해져요. 비결정적 탐색에서는 action a는 골랐는데 어느 s'로 갈지 아직 모르는 순간이 있고, 그 자리가 q-state (s, a)예요. state(MAX node)는 Q-value 가운데 가장 큰 값을 갖고, q-state(chance node)는 갈 수 있는 s' 전체의 확률 분포로 평균을 내요. value는 그 state가 좋은지만 알려 줘요. 어느 action이 좋은지는 Q-value를 봐야 알아요.", h: "Optimal quantities",
        lead: "별표(*)는 언제나 '최적'이라는 뜻이에요.",
        items: [
          ["정의", "V*(s)는 s에서 시작해 최적으로 행동할 때의 expected utility, Q*(s, a)는 s에서 a를 먼저 하고 그 뒤로 최적으로 행동할 때의 expected utility, π*(s)는 s에서의 optimal action이에요. s는 state, (s, a)는 q-state, (s, a, s')는 transition이에요."],
          ["핵심", "value는 어떤 state가 좋은지, Q value는 어떤 action이 좋은지 알려 줘요. V*와 Q*를 둘 다 두는 이유가 이 줄에 있어요."],
          ["세 양의 관계", "V*(s) = max<sub>a</sub> Q*(s, a)이고, π*(s)는 Q*(s, a)를 가장 크게 하는 a예요."],
          ["state와 q-state의 차이(출제 쪽 설명)", "state s(MAX node)는 action을 고르기 전이에요. 값 V*(s)는 Q*(s, a) 가운데 가장 큰 값이에요. q-state (s, a)(chance node)는 action a는 골랐지만 어느 s'로 갈지 아직 모르는 자리예요. 값 Q*(s, a)는 s' 전체를 T로 평균 낸 값이에요."],
          ["결정적 탐색과의 차이", "결정적 탐색에서는 action을 고르면 다음 state가 바로 정해져서 q-state가 필요 없었어요."]],
        table: [["", "V*(s)", "Q*(s, a)"], ["개수", "state마다 1개", "state마다 action 수만큼"], ["알려 주는 것", "이 state가 얼마나 좋은가", "이 state에서 이 action이 얼마나 좋은가"], ["policy 꺼내기", "action마다 T, R로 한 걸음 더 계산", "가장 큰 Q의 a를 고르면 끝"]] },
      { slide: "7-2-05", inclass: "오른쪽 위 0.85 칸에서는 동쪽이 가장 좋은 action이에요. 0.85가 어떻게 나오는지 짚으셨어요. 80%는 +1 칸으로 가고, 10%는 위쪽 벽에 막혀 제자리, 10%는 아래로 미끄러져요. 직접 넣어 보면(γ = 0.9, living reward 0) 0.8 × 0.9 × 1.00 + 0.1 × 0.9 × 0.85 + 0.1 × 0.9 × 0.57 = 0.72 + 0.077 + 0.051 ≈ 0.85예요. 교수님: \"이 숫자는 길이 얼마나 길고 위험한지를 한 숫자에 담은 거예요.\" value는 곧 받을 보상 하나가 아니고 불 칸에 빠질 확률까지 넣은 모든 경우의 평균이에요. Q-value를 봐야 방향까지 알 수 있고, Q-value 가운데 가장 큰 값이 그 state의 value예요.", h: "Grid World의 V*",
        lead: "시작 state의 value는 약 0.5예요. discount된 +1에 구덩이(−1)에 빠질 작은 확률이 섞인 값이에요.",
        items: [
          ["설정", "discount 0.9, noise 0.2, living reward 0이에요. 그림은 100번 iteration한 뒤의 값이에요(VALUES AFTER 100 ITERATIONS). 표의 괄호는 policy 방향이에요."],
          ["Value는 평균이에요", "value는 실제로 받을 reward가 아니라 일어날 수 있는 모든 일의 평균이에요."],
          ["멀어질수록 작아져요", "+1에서 멀어질수록 0.85, 0.74, 0.64로 작아져요. 한 칸 멀어질 때마다 γ = 0.9가 한 번 더 곱해지고 미끄러질 위험도 쌓이기 때문이에요."]],
        table: [["", "1열", "2열", "3열", "4열"], ["3행", "0.64 (동)", "0.74 (동)", "0.85 (동)", "+1.00"], ["2행", "0.57 (북)", "벽", "0.57 (북)", "−1.00"], ["1행", "0.49 (북)", "0.43 (서)", "0.48 (북)", "0.28 (서)"]] },
      { slide: "7-2-06", example: "(3,2)에서 동쪽의 Q가 −1이 아니라 −0.60인 이유를 계산해 봐요. 80%는 구덩이(−1), 10%는 북쪽 (3,3)으로, 10%는 남쪽 (3,1)로 미끄러져요. Q*((3,2), 동) = 0.8 × 0.9 × (−1) + 0.1 × 0.9 × 0.85 + 0.1 × 0.9 × 0.48 = −0.720 + 0.077 + 0.043 = −0.60이에요.", h: "Grid World의 Q*",
        lead: "칸 하나를 넷으로 나눠 action마다 Q value 하나를 적었어요.",
        items: [
          ["V와 Q의 관계", "모든 state에서 Q value 하나는 그 state의 value와 같아요. 그 action이 optimal action이에요. 칸마다 가장 큰 Q가 5쪽 V*와 같아요."],
          ["지도 위에 그릴 수 있는 까닭", "Q value를 지도 위에 그릴 수 있는 건 action이 방향이기 때문일 뿐이에요."],
          ["(4,1)", "바로 위가 출구(−1)라서 북쪽이 −0.65로 가장 나쁘고 서쪽으로 돌아가요."]],
        table: [["칸", "북", "서", "남", "동", "최적"], ["(1,1) 시작", "0.49", "0.45", "0.44", "0.41", "북"], ["(3,2) 구덩이 왼쪽", "0.57", "0.53", "0.30", "−0.60", "북"], ["(4,1) 구덩이 아래", "−0.65", "0.28", "0.27", "0.13", "서"]] },
      { slide: "7-2-15", exam: "7-2 15쪽. 교수님: \"case 2, this very important thing\"(녹음 9분). 경우 1은 \"그냥 무시하셔도 돼요\"라고 하셨어요.", example: "5쪽 Grid World(γ = 0.9, 보상 크기 최대 1)를 100번 반복했으면 V<sub>100</sub>과 V<sub>101</sub>의 차이는 많아야 0.9<sup>100</sup> × 1 ≈ 0.00003이에요. 그림 숫자를 소수 둘째 자리까지 적으면 더 돌려도 바뀌지 않아요.", inclass: "녹음 8분에서 학생이 지난 수업 뒤에 \"V<sub>k</sub>가 어떻게 수렴하느냐\"고 물어서 이 쪽을 설명하셨어요. 경우 1(tree 최대 깊이 M이 있으면 V<sub>M</sub>이 실제 값)은 \"이거는 그냥 무시하셔도 돼요. 당연히 있을 거고.\"라고 하셨어요. 경우 2(γ가 1보다 작을 때)는 \"this very important thing\"이에요. V<sub>k</sub>와 V<sub>k+1</sub>을 깊이 k+1 tree 둘로 보면 맨 아래 층만 달라요. V<sub>k+1</sub>은 그 층에 실제 보상이 있고 V<sub>k</sub>는 0이에요. 맨 아래 층은 잘해야 R<sub>MAX</sub>, 못해야 R<sub>MIN</sub>이에요. 그 층은 k걸음 밖이라 γ<sup>k</sup>가 곱해져서 차이는 많아야 γ<sup>k</sup> max|R|이에요. k를 백만처럼 키우면 γ가 1보다 작으니 γ<sup>k</sup>가 0에 가까워져 값이 수렴해요. 예로 γ = 0.9, max|R| = 1이면 k = 10에서 차이가 0.35 이하예요. 녹음 끝(흐림)에서는 \"오늘 강의는 여기까지\", \"마지막 수업이 될 겁니다\"라고 하셨고, 남은 일정은 LMS 공지로 확인하라고 하셨어요.", h: "Convergence",
        lead: "V<sub>k</sub> 벡터가 converge한다는 걸 어떻게 알까요?",
        items: [
          ["Case 1", "tree의 최대 깊이가 M이면 V<sub>M</sub>이 잘리지 않은 실제 값을 담아요. discount와 상관없어요. 그보다 깊은 층이 없으니 V<sub>M</sub>부터는 값이 더 바뀌지 않아요."],
          ["Case 2: discount가 1보다 작으면", "어떤 state든 V<sub>k</sub>와 V<sub>k+1</sub>은 거의 똑같은 search tree에서 깊이 k + 1 expectimax를 한 결과로 볼 수 있어요. 그림의 두 세모가 증명의 전부예요. 위쪽 회색 부분은 똑같고, 맨 아래 층만 V<sub>k</sub>(s)는 흰색(0), V<sub>k+1</sub>(s)는 진한 회색(실제 reward)이에요."],
          ["차이는 맨 아래 층에만", "그 마지막 층은 좋아 봐야 모두 R<sub>MAX</sub>, 나빠 봐야 모두 R<sub>MIN</sub>이에요. 그런데 그렇게 먼 곳은 전부 γ<sup>k</sup>로 discount돼요. 그러니 V<sub>k</sub>와 V<sub>k+1</sub>의 차이는 많아야 γ<sup>k</sup> max|R|이에요. k가 커지면 값이 converge해요."],
          ["γ<sup>k</sup>가 0으로 가니", "이웃한 V<sub>k</sub>끼리의 차이도 0으로 줄어들어요. 방금 γ를 0.9에서 0.5로 낮췄더니 더 일찍 굳은 까닭이에요."],
          ["14쪽 Racing은 어디에도 안 들어요", "γ = 1이고 과열하지 않는 한 끝나지 않아서 두 case 어디에도 들지 않아요. V<sub>k</sub>가 2, 3.5, 5로 계속 커진 이유예요."]],
        table: [["γ", "k = 10", "k = 50"], ["0.9", "0.9¹⁰ ≈ 0.35", "0.9⁵⁰ ≈ 0.005"], ["0.5", "0.5¹⁰ ≈ 0.001", "거의 0"]] }
    ],
    more: ["7-2-04", "7-2-05", "7-2-15"],
    quiz: [
      { id: "7-2-14", img: ["7-1-08"], lead: "방금 한 iteration을 숫자만 바꿔 풀어요. 그림은 격자의 벽과 +1, −1 칸 위치예요." },
      { id: "7-2-04", lead: "등불이 굳은 까닭을 슬라이드의 말로 물어요." }] }
];
const FINAL_QUIZ = [{ id: "7-2-02", lead: "7장 전체를 value iteration으로 정리하는 문제예요." }];

/* 슬라이드에 없는 장면 문제는 쓰지 않았어요. 문제는 모두 ai.html의 QB 원문이에요. */
const OWN_QUESTIONS = {};
