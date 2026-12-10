/* 5장 슬라이드 설명(SLIDE_TEXT)과 문제(QUESTIONS). 작업실/ai.html의 SL, QB에서 글자 그대로 옮겼어요. */
const SLIDE_TEXT = {
 "5-1-01": {
  "ko": "5장 파트 I: 탐색은 무엇을 위한 것인가?",
  "x": "5장 <b>제약 충족 문제(CSP, Constraint Satisfaction Problem)</b>의 시작입니다. 1쪽은 표지(출처: UC Berkeley CS188)이고, 2쪽은 \"탐색으로 푸는 문제가 사실 두 종류\"라는 정리입니다.<div class='tw'><table><tr><th></th><th>계획(Planning) 문제</th><th>식별(Identification) 문제</th></tr><tr><td>답</td><td>행동의 <b>순열</b> (경로)</td><td>변수에 대한 <b>값 배정</b> (상태)</td></tr><tr><td>중요한 것</td><td>경로 — 비용과 깊이가 있음</td><td>목표 상태 자체 — 어떻게 왔는지는 무관</td></tr><tr><td>예</td><td>루마니아 길 찾기, 8-퍼즐 (3장)</td><td>지도 색칠, N-퀸, 스도쿠 (5장)</td></tr><tr><td>그림</td><td>보석까지 가는 길을 구상하는 로봇</td><td>천 밑에 숨은 보석을 찾아내는 탐정 로봇</td></tr></table></div>3장의 탐색은 대부분 계획 문제였습니다. 5장의 CSP는 <b>식별 문제의 특수한 한 종류</b>입니다. '모든 경로가 같은 깊이'라는 말은, 변수가 n개면 어떤 순서로 값을 정하든 정확히 n번 배정하면 끝나므로 해가 항상 깊이 n에 있다는 뜻입니다. 맨 위의 '가정(ASSUMPTIONS)'은 3장과 같습니다: 단일 에이전트, 결정적, 완전 관찰, 이산 — 4장에서 풀었던 전제를 다시 3장 상태로 되돌려 놓고 시작합니다."
 },
 "5-1-03": {
  "ko": "1. 제약 충족 문제",
  "x": "CSP와 보통 탐색의 차이를 한 줄로: <b>상태 안을 읽을 수 있느냐</b>.<ul><li><b>표준 탐색</b>(3장): 알고리즘이 가진 것은 시작 상태와 함수 세 개(ACTIONS, RESULT, IS-GOAL)뿐. \"이 상태에서 뭘 할 수 있지? 하면 어디로 가지? 목표인가?\"를 물어보며 바깥으로 넓혀 갈 뿐, 상태가 어떻게 생겼는지는 모릅니다.</li><li><b>CSP</b>: 상태가 <b>변수(variables)</b>와 각 변수가 가질 수 있는 값의 집합 <b>도메인(domains)</b>으로 이루어져 있고, 목표 검사도 '읽을 수 있는' 제약 목록입니다. 즉 알고리즘이 <b>상태의 구조(structure of the state)</b>를 압니다(굵게 강조된 부분).</li></ul>그림: 로봇이 'MAP COLORING CONSTRAINTS'(지도 색칠 제약) 책을 읽으며 호주 지도를 칠합니다 — 규칙을 읽고 그에 맞게 칠하는 것이 CSP입니다."
 },
 "5-1-04": {
  "ko": "제약 충족 문제: 블랙박스로서의 상태",
  "x": "이 장을 관통하는 질문: <b>알고리즘은 상태를 어떻게 보는가?</b> 사람이 보는 것과 알고리즘이 보는 것은 다릅니다.<ul><li>사람은 진공청소기 세계의 상태 5를 보면 \"청소기는 왼쪽, 왼쪽 칸은 깨끗, 오른쪽은 더러움\"이라고 안을 읽습니다.</li><li>하지만 3장의 BFS 코드(왼쪽)에게 상태는 그냥 <b>블랙박스</b> — 5라는 이름표일 뿐입니다. 할 수 있는 일은 ACTIONS(s), RESULT(s, a), IS_GOAL(s)를 <b>호출</b>하는 것뿐이고, 왜 그 답이 나오는지는 모릅니다. 그래서 목표 검사도 후속 함수도 '아무 함수'나 될 수 있습니다.</li></ul>오른쪽 표는 지금까지 배운 것을 이 기준으로 정리합니다.<div class='tw'><table><tr><th></th><th>알고리즘이 상태 안을 읽나</th><th>환경</th></tr><tr><td>3장</td><td>✗ 블랙박스</td><td>완전 관찰, 결정적, 모델 알려짐</td></tr><tr><td>4장 비결정성 (사이트 4-2)</td><td>✗</td><td>한 행동, 여러 결과</td></tr><tr><td>4장 부분 관찰 (사이트 4-3)</td><td>✗</td><td>어느 상태인지 모름</td></tr><tr><td>4장 온라인 탐색 (사이트 4-4)</td><td>✗</td><td>모델 자체를 모름</td></tr><tr><td><b>5장 CSP</b></td><td><b>✓ 읽는다 (factored)</b></td><td>3장과 같음</td></tr></table></div>4장은 <b>환경</b>을 어렵게 만들었고(표의 오른쪽 열), 5장은 환경은 3장으로 되돌린 채 <b>상태 표현</b>을 바꿉니다(가운데 열). <b>분해형(factored)</b> 표현 = 상태를 '변수 = 값'의 묶음으로 쪼개 놓은 것(2장의 원자적 vs 분해형 표현). 안이 보이니 알고리즘이 \"이 변수 때문에 막혔다\"를 알 수 있고, 그 덕분에 다음 시간의 범용 CSP 알고리즘이 보통 탐색보다 강해집니다. (표의 4.3/4.4/4.5는 교재 절 번호입니다.)"
 },
 "5-1-05": {
  "ko": "제약 충족 문제: 정의",
  "x": "CSP의 정의 — 이 장에서 가장 중요한 슬라이드입니다. CSP는 세 가지로 이루어집니다.<div class='formula'>CSP = ( 변수 X = {X<sub>1</sub>, …, X<sub>n</sub>},  도메인 D = {D<sub>1</sub>, …, D<sub>n</sub>},  제약 C )</div><ul><li><b>변수(variables) X<sub>i</sub></b>: 값을 정해야 하는 칸들.</li><li><b>도메인(domain) D</b>: 각 변수가 가질 수 있는 값의 집합. 변수마다 다를 수도 있음(D<sub>i</sub>).</li><li><b>제약(constraints)</b>: \"이 변수들은 이런 값 조합만 허용된다\"는 규칙들. 이것이 곧 목표 검사입니다 — <b>모든 변수에 값이 있고 모든 제약을 만족</b>하면 해.</li></ul>왜 이렇게 하나:<ul><li><b>형식적 표현 언어</b>: 정해진 문법(변수·도메인·제약)이 있으니 하나의 '언어'입니다. 지도 색칠이든 스도쿠든 일정표든 이 문법으로 쓰면 같은 모양이 됩니다.</li><li><b>범용 알고리즘</b>: 모든 문제가 같은 형식이니, 문제마다 따로 휴리스틱을 짜지 않고 <b>하나의 일반 알고리즘을 모든 CSP에 적용</b>할 수 있습니다. 게다가 상태 안(변수·제약)을 읽을 수 있으니 블랙박스 탐색보다 강력합니다.</li></ul>그림: 판사 로봇이 컨베이어 벨트 위의 색칠된 지도를 보고 규칙(제약)에 맞는지 판정합니다 — 목표 검사 = 제약 검사."
 },
 "5-1-06": {
  "ko": "예: 지도 색칠",
  "x": "CSP의 대표 예제, <b>호주 지도 색칠</b>. 6쪽은 완성된 지도이고 7쪽이 정식화입니다.<ul><li><b>변수</b>: 7개 지역 — WA(서호주), NT(노던 준주), Q(퀸즐랜드), NSW(뉴사우스웨일스), V(빅토리아), SA(남호주), T(태즈메이니아).</li><li><b>도메인</b>: 세 가지 색 {red, green, blue}.</li><li><b>제약</b>: 국경을 맞댄 두 지역은 색이 달라야 함. 인접 쌍은 WA-NT, WA-SA, NT-SA, NT-Q, SA-Q, SA-NSW, SA-V, Q-NSW, NSW-V의 9개. T는 섬이라 아무와도 붙어 있지 않습니다.</li></ul>같은 제약을 쓰는 두 방법(굵게 강조):<div class='tw'><table><tr><th></th><th>암묵적 (Implicit)</th><th>명시적 (Explicit)</th></tr><tr><td>모양</td><td>코드 한 조각: <code>WA ≠ NT</code></td><td>허용 쌍의 목록: (WA, NT) ∈ {(red, green), (red, blue), (green, red), (green, blue), (blue, red), (blue, green)}</td></tr><tr><td>장점</td><td>짧고 읽기 쉬움</td><td>어떤 제약이든 같은 형식(표 조회)으로 처리</td></tr></table></div>3색이면 가능한 쌍 9개 중 같은 색 3개를 뺀 6개가 허용 목록입니다.<br><b>해</b> = 모든 변수에 값이 있고(완전 배정) 모든 제약을 만족하는 배정. 슬라이드의 해를 확인해 보면 SA = blue이고 SA와 붙은 WA, NT, Q, NSW, V는 모두 red나 green이며, 그들끼리 붙은 쌍(WA-NT, NT-Q, Q-NSW, NSW-V)도 모두 red-green으로 다릅니다. T는 아무 색이나 됩니다."
 },
 "5-1-08": {
  "ko": "예: N-퀸 — 정식화 1",
  "x": "N-퀸(N×N 판에 서로 공격하지 않는 퀸 N개 놓기)을 CSP로 쓰는 <b>첫 번째 방법</b>입니다. 8쪽은 빈칸 버전(직접 생각해 보라는 것), 9쪽이 답입니다.<ul><li><b>변수 X<sub>ij</sub></b>: 판의 칸마다 하나 (i행 j열). N×N = N²개.</li><li><b>도메인 {0, 1}</b>: 1 = 그 칸에 퀸이 있음, 0 = 없음.</li><li><b>제약 4줄</b>: 같은 행(X<sub>ij</sub>, X<sub>ik</sub>), 같은 열(X<sub>ij</sub>, X<sub>kj</sub>), 두 대각선(i+k, j+k / i+k, j−k)에 있는 두 칸은 허용 쌍 {(0,0), (0,1), (1,0)}만 가능 — 즉 <b>(1,1), 둘 다 퀸인 경우만 금지</b>.</li><li><b>Σ X<sub>ij</sub> = N</b> (파란 상자): 퀸이 정확히 N개. 이게 없으면 <b>모든 칸이 0</b>(퀸이 하나도 없음)이 모든 쌍 제약을 만족해 버립니다. N² 칸 전체에 걸친 제약입니다.</li></ul>질문 \"어느 것이 명시적이고 어느 것이 암묵적?\": 4줄은 허용 쌍을 나열했으니 <b>명시적</b>, Σ = N은 식(코드)으로 쓴 <b>암묵적</b> 제약입니다.<br>문제점: 변수가 N²개이고 배정 가능한 경우의 수가 2<sup>N²</sup>입니다(N = 4면 65,536). 그리고 '퀸이 N개'라는 해의 성질을 따로 제약으로 붙여야 했습니다 — 다음 쪽에서 이걸 개선합니다."
 },
 "5-1-10": {
  "ko": "예: N-퀸 (2) — 정식화 2",
  "x": "<b>두 번째 방법</b>: 칸이 아니라 <b>퀸</b>을 변수로 삼습니다.<ul><li><b>변수 Q<sub>k</sub></b>: k번째 퀸 (k = 1, …, N). N개.</li><li><b>도메인 {11, 12, …, NN}</b>: 그 퀸이 놓일 칸의 좌표 '행열'. 11 = 1행 1열, 23 = 2행 3열.</li><li><b>제약</b>: 모든 퀸 쌍이 서로 위협하지 않음. <code>non-threatening(Q<sub>i</sub>, Q<sub>j</sub>)</code>는 함수로 쓴 <b>암묵적</b> 제약, {(11, 23), (11, 24), …}는 허용 좌표 쌍을 나열한 <b>명시적</b> 제약입니다. (11과 23: 행 차이 1, 열 차이 2라 대각선이 아님 → 허용)</li></ul>왜 더 좋은가: 변수가 정확히 N개이니 '퀸이 N개'가 <b>변수의 개수 자체에 들어갔습니다</b>. 그래서 정식화 1의 Σ X<sub>ij</sub> = N 제약이 필요 없어져 지워졌습니다(10쪽 빨간 X). 해의 구조(퀸 N개)를 문제의 구조(변수 N개)에 넣은 것 — 이 장의 핵심 교훈입니다. 그래도 도메인이 N²개라 경우의 수는 (N²)<sup>N</sup>(N = 4면 16<sup>4</sup> = 65,536)이고, 두 퀸이 같은 칸·같은 행에 올 수 있는 배정도 여전히 들어 있습니다. \"더 좋은 방법이 있다!\" → 다음 쪽."
 },
 "5-1-12": {
  "ko": "예: N-퀸 (3) — 정식화 3",
  "x": "<b>세 번째, 가장 좋은 방법</b>: Q<sub>k</sub> = <b>k번째 행</b>의 퀸이 놓인 <b>열 번호</b>. 오른쪽 그림처럼 행마다 퀸이 하나씩 (Q<sub>1</sub> ~ Q<sub>4</sub>).<ul><li><b>도메인 {1, …, N}</b>: 열 번호만. 행은 변수 이름에 이미 정해져 있습니다.</li><li><b>제약</b>: 암묵적 non-threatening(Q<sub>i</sub>, Q<sub>j</sub>) = 같은 열이 아니고(Q<sub>i</sub> ≠ Q<sub>j</sub>) 대각선도 아님(|Q<sub>i</sub> − Q<sub>j</sub>| ≠ |i − j|). 명시적으로는 (Q<sub>1</sub>, Q<sub>2</sub>) ∈ {(1, 3), (1, 4), …} — 1행 1열과 2행 3열은 대각선이 아니므로 허용, (1, 2)는 대각선이라 빠짐.</li></ul>'한 행에 퀸 하나'라는 해의 성질이 이제 <b>변수 정의에 들어가</b> 행 제약을 아예 쓸 필요가 없습니다. 세 정식화를 비교하면:<div class='tw'><table><tr><th></th><th>변수</th><th>도메인</th><th>경우의 수 (N = 4)</th><th>문제 구조에 넣은 해의 성질</th></tr><tr><td>정식화 1</td><td>X<sub>ij</sub> (N²개)</td><td>{0, 1}</td><td>2<sup>16</sup> = 65,536</td><td>없음 — Σ = N 제약 필요</td></tr><tr><td>정식화 2</td><td>Q<sub>k</sub> (N개)</td><td>{11, …, NN}</td><td>16<sup>4</sup> = 65,536</td><td>퀸이 N개</td></tr><tr><td>정식화 3</td><td>Q<sub>k</sub> (N개)</td><td>{1, …, N}</td><td>4<sup>4</sup> = 256</td><td>퀸이 N개 + 행마다 하나</td></tr></table></div>교훈: <b>해의 구조를 문제의 구조에 최대한 담을수록 더 좋은 CSP</b>가 됩니다 — 탐색할 공간이 작아지고 제약도 단순해집니다."
 },
 "5-1-13": {
  "ko": "3. 제약 그래프",
  "x": "<b>제약 그래프(constraint graph)</b>: 제약을 그림으로 그린 것. 13쪽이 지도 색칠의 제약 그래프입니다.<ul><li><b>노드</b> = 변수 (7개 지역), <b>간선</b> = 두 변수 사이의 제약. WA-NT 간선은 \"WA ≠ NT\"라는 뜻. 지도에서 국경을 맞댄 쌍이 그대로 간선이 됩니다(간선 9개).</li></ul>헷갈리기 쉬운 두 용어(밑줄 강조 부분):<div class='tw'><table><tr><th></th><th>이진 CSP (Binary)</th><th>불리언 CSP (Boolean)</th></tr><tr><td>무엇에 대한 말?</td><td><b>제약</b>이 연결하는 <b>변수</b>의 개수</td><td><b>도메인</b>이 가진 <b>값</b>의 개수</td></tr><tr><td>뜻</td><td>모든 제약이 최대 두 변수만 연결</td><td>모든 도메인이 {참, 거짓} 두 값</td></tr><tr><td>예</td><td>지도 색칠 (도메인은 3색)</td><td>N-퀸 정식화 1 (도메인 {0, 1})</td></tr></table></div>지도 색칠은 이진 CSP이지만 불리언은 아니고, 둘은 서로 독립적인 개념입니다.<br>그래프를 그리면 좋은 점: 범용 알고리즘이 <b>그래프 구조</b>를 보고 속도를 높입니다. 예를 들어 T(태즈메이니아)는 간선이 하나도 없으니 <b>독립적인 부분 문제</b>입니다. 나머지 6개를 푼 뒤 T에 아무 색이나 칠하면 끝 — 문제를 쪼개면 경우의 수가 3<sup>7</sup> = 2,187에서 3<sup>6</sup> + 3 = 732로 줄어듭니다."
 },
 "5-1-15": {
  "ko": "예: 복면산",
  "x": "<b>복면산(cryptarithmetic)</b>: 각 글자가 서로 다른 숫자를 나타내는 덧셈 퍼즐. TWO + TWO = FOUR에서 각 글자에 숫자를 넣어 식이 성립하게 만듭니다. 15쪽이 빈칸, 16쪽이 답입니다.<ul><li><b>변수</b>: 글자 F, T, U, W, R, O 여섯 개 + <b>받아올림(carry)</b> X<sub>1</sub>, X<sub>2</sub>, X<sub>3</sub> 세 개. 받아올림을 변수로 만들어야 자리별 덧셈을 제약으로 쓸 수 있습니다.</li><li><b>도메인</b>: 0~9. (받아올림은 실제로는 0이나 1만 가능)</li><li><b>제약</b>: 일의 자리부터 자리마다 하나씩 씁니다.</li></ul><div class='formula'>alldiff(F, T, U, W, R, O)        ← 글자는 모두 다른 숫자<br>O + O = R + 10 · X<sub>1</sub>         ← 일의 자리<br>X<sub>1</sub> + W + W = U + 10 · X<sub>2</sub>    ← 십의 자리<br>X<sub>2</sub> + T + T = O + 10 · X<sub>3</sub>    ← 백의 자리<br>X<sub>3</sub> = F                ← 천의 자리 (보통 F ≠ 0, T ≠ 0도 추가)</div>오른쪽 그림이 이 문제의 <b>제약 그래프</b>입니다. 동그라미 = 변수, <b>네모 = 제약</b>. 맨 위 네모 하나가 alldiff로 여섯 글자 모두에 연결되고, 아래 네모들이 자리별 덧셈 제약으로 그 자리의 글자와 받아올림을 연결합니다. 제약이 셋 이상의 변수를 묶으면(고차 제약) 간선 하나로는 못 그리므로 이렇게 네모 노드를 둡니다. 즉 <b>제약이 주어지면 → 그래프를 그릴 수 있어야</b> 합니다."
 },
 "5-1-17": {
  "ko": "예: 스도쿠",
  "x": "<b>스도쿠</b>를 CSP로:<ul><li><b>변수</b>: 각 빈칸.</li><li><b>도메인</b>: 1~9.</li><li><b>제약</b>: 행 9개, 열 9개, 3×3 영역 9개 = 27개의 <b>alldiff</b>(9칸이 모두 다른 숫자). 18쪽 그림의 네모 세 개가 그중 일부 — 맨 위 행, 오른쪽 열, 오른쪽 위 영역 — 를 9칸에 연결한 모습입니다.</li><li>alldiff 대신 <b>쌍별 부등식</b>(두 칸씩 X ≠ Y)으로 바꿔 쓸 수도 있습니다. 9칸 alldiff 하나 = 9 × 8 / 2 = 36개의 X ≠ Y. 이렇게 하면 이진 CSP가 됩니다.</li><li>이미 채워진 칸은 <b>단항(unary) 제약</b>: 변수 하나에만 걸린 제약(예: \"이 칸 = 8\"). 단항 / 이진 / 고차는 제약이 몇 개의 변수에 걸리느냐로 나눈 이름입니다.</li></ul>"
 },
 "5-1-19": {
  "ko": "예: 왈츠 알고리즘",
  "x": "<b>왈츠 알고리즘</b>(1970년대 David Waltz): 선으로만 그린 그림을 보고 \"이게 어떤 3D 입체인가\"를 해석하는, CSP로 푼 초기 AI 사례입니다. 왼쪽 그림처럼 사람은 선 그림을 보면 바로 자동차로 읽지만, 컴퓨터는 \"이 선이 튀어나온 모서리인지, 들어간 모서리인지\"부터 정해야 합니다. 오른쪽 위 정육면체 그림의 'Y자 교차점'(?)이 그런 고민의 예입니다.<br><b>Approach</b> (이 부분이 핵심):<ul><li><b>변수</b> = 각 <b>교차점(junction)</b> — 선들이 만나는 점.</li><li><b>도메인</b> = 그 교차점에 모인 선들이 각각 <b>볼록(convex, +)</b>인지 <b>오목(concave, −)</b>인지(그리고 물체의 경계선인지)의 조합.</li><li><b>제약</b> = 교차점 모양(L자, Y자, 화살표 모양 등)마다 물리적으로 가능한 라벨 조합의 <b>목록</b>, 그리고 <b>인접한 교차점</b>끼리는 둘을 잇는 선에 같은 라벨을 붙여야 함.</li><li><b>해</b> = 물리적으로 실제로 만들 수 있는 3D 해석.</li></ul>"
 },
 "5-2-01": {
  "ko": "5장 파트 II: CSP를 탐색으로 풀기",
  "x": "5장 두 번째 강의안입니다(출처: UC Berkeley CS188). 5-1에서 CSP를 <b>어떻게 적는지</b>(변수·도메인·제약, 제약 그래프)를 배웠다면, 5-2는 그렇게 적은 CSP를 <b>어떻게 푸는지</b>입니다. 소단원 번호도 5-1의 1~3에 이어 <b>4. Solving CSPs</b>로 시작합니다.<br>2쪽 그림: 탐정 로봇이 돋보기로 상자를 살피고, 경찰 로봇이 보석 그림을 들고 있습니다. 5-1 첫 슬라이드의 '숨은 보석 찾기'(식별 문제)를 이어받아, 이제 실제로 보석(해)을 <b>찾아내는</b> 단계라는 뜻입니다.<br>이번 강의안의 흐름:<ol><li>CSP를 3장식 탐색 문제로 적어 보기 (표준 탐색 정식화)</li><li>BFS·DFS를 그대로 쓰면 왜 아까운가</li><li><b>백트래킹 탐색</b> = DFS + 두 가지 개선</li><li>백트래킹을 더 빠르게: <b>필터링</b>(포워드 체킹, 제약 전파)과 <b>순서</b>(MRV, LCV)</li></ol>"
 },
 "5-2-03": {
  "ko": "표준 탐색 정식화",
  "x": "CSP도 결국 탐색 문제이므로 3장의 탐색 문제 틀에 그대로 넣을 수 있습니다.<div class='tw'><table><tr><th>3장 요소</th><th>CSP에서</th><th>지도 색칠 예</th></tr><tr><td>상태</td><td><b>부분 배정</b> (값이 정해진 변수들)</td><td>{WA = red, NT = green}</td></tr><tr><td>초기 상태</td><td>빈 배정 {}</td><td>아무 지역도 안 칠함</td></tr><tr><td>행동 (후속 함수)</td><td>미배정 변수 하나에 값 하나</td><td>SA = blue 칠하기</td></tr><tr><td>목표 검사</td><td><b>완전</b>(모든 변수에 값) + <b>모든 제약 만족</b></td><td>7개 지역을 다 칠했고 이웃끼리 색이 다름</td></tr><tr><td>경로 비용</td><td>???</td><td>—</td></tr></table></div>\"경로 비용: ???\"의 답은 <b>의미가 없다</b>입니다. CSP는 식별 문제(5-1)라서 어떤 순서로 칠했는지가 아니라 최종 배정만 중요합니다. 게다가 행동 하나가 변수 하나를 채우므로, 변수가 n개면 <b>모든 해가 정확히 깊이 n</b>에 있습니다. 경로마다 길이가 같으니 비교할 것이 없습니다.<br>그림: 판사 로봇이 컨베이어로 실려 오는 색칠된 지도를 하나씩 판정합니다 — 목표 검사(완전하고 모든 제약을 만족하는가)를 하는 모습입니다.<br>마지막 줄: 이 정식화를 3장 알고리즘에 그대로 넣는 <b>순진한(naïve) 방법</b>부터 보고, 다음 슬라이드들에서 개선합니다."
 },
 "5-2-04": {
  "ko": "탐색 방법",
  "x": "이제 3장 알고리즘을 그대로 돌려 봅니다. 오른쪽 위는 지도 색칠의 제약 그래프(5-1), 아래는 호주 지도입니다.<br><b>BFS</b>: 얕은 것부터 — 변수 1개 배정을 전부, 그다음 2개 배정을 전부… 그런데 해는 전부 맨 아래(깊이 n = 7)에만 있습니다. 그래서 위층을 모두 만들고 나서야 해에 닿습니다 — 사실상 트리 전체를 훑습니다. 게다가 {WA = R, NT = R}처럼 <b>이미 제약을 어긴</b> 배정도 계속 늘려 갑니다(목표 검사는 끝에서만 하니까).<br>트리가 얼마나 큰가: 변수 순서를 정하지 않으면 깊이 ℓ에서 가지가 (n − ℓ) × d개(남은 변수 아무거나 × 값 아무거나)라서 잎이 <b>n! · d<sup>n</sup></b>개입니다. 그런데 서로 다른 완전 배정은 d<sup>n</sup>개뿐 — 같은 배정을 순서만 바꿔 n!번 중복해서 만드는 셈입니다.<div class='formula'>지도 색칠 (n = 7, d = 3)<br>잎: 7! × 3<sup>7</sup> = 11,022,480개<br>서로 다른 배정: 3<sup>7</sup> = 2,187개</div><b>DFS</b>: 한 줄로 끝까지 내려가므로 곧바로 <b>완전 배정</b>을 만들어 검사합니다 → BFS보다는 낫습니다(\"Perhaps more reasonable?\").<br>\"In CSPs, it seems like IDS\"의 뜻: CSP의 탐색 트리는 깊이 n에서 반드시 끝납니다(최대 깊이 m = 해 깊이 d = n). 그래서 DFS가 무한 경로에 빠질 위험이 없고, 메모리는 O(bm)으로 작으면서 정확히 해의 깊이까지만 내려갑니다. IDS가 얻으려던 장점(완전성 + 적은 메모리)을 DFS가 그냥 갖는 것입니다.<div class='tw'><table><tr><th></th><th>BFS</th><th>DFS</th></tr><tr><td>첫 완전 배정</td><td>맨 마지막 층에 가서야</td><td>바로 (첫 경로 끝)</td></tr><tr><td>메모리</td><td>한 층 전체 (거대)</td><td>경로 하나 + 형제들, O(bm)</td></tr><tr><td>완전성</td><td>예</td><td>예 (깊이가 n으로 유한)</td></tr><tr><td>남는 문제</td><td>트리 전체를 훑음</td><td>제약 위반을 끝에 가서야 앎</td></tr></table></div>"
 },
 "5-2-05": {
  "ko": "백트래킹 탐색",
  "x": "<b>백트래킹 탐색(backtracking search)</b> = DFS + 아이디어 두 개. CSP를 푸는 가장 기본 알고리즘이고, 뒤 슬라이드의 개선(필터링·순서)은 모두 이 위에 얹습니다.<ul><li><b>아이디어 1 — 한 번에 변수 하나</b>: 배정은 교환 법칙이 성립(commutative)합니다. WA를 먼저 칠하든 NT를 먼저 칠하든 결과 {WA = red, NT = green}은 같습니다. 그러니 변수 순서를 하나로 <b>고정</b>하고, 각 층에서는 그 차례의 변수 하나만 칠합니다. 가지 수가 (n − ℓ)·d에서 d로 줄어 잎이 n!·d<sup>n</sup>에서 <b>d<sup>n</sup></b>개가 됩니다(지도 색칠: 약 1,100만 → 2,187).</li><li><b>아이디어 2 — 가면서 제약 검사</b>: 값을 하나 놓을 때마다 <b>이미 놓은 값들과 충돌하는지</b> 바로 확인하고, 충돌하는 값은 아예 시도하지 않습니다. 끝에서 한 번 하던 목표 검사를 한 칸씩 나눠서 하는 셈이라 <b>점진적 목표 검사(incremental goal test)</b>라고 부릅니다. 검사에 약간의 계산이 들지만, 틀린 가지를 통째로 잘라 내니 훨씬 이득입니다.</li></ul>어떤 변수에 넣을 값이 하나도 없으면 바로 이전 변수로 <b>되돌아가(backtrack)</b> 다음 값을 시도합니다 — 그래서 이름이 백트래킹입니다. \"(not the best name)\"은 되돌아가기는 DFS도 원래 하는 일이라, 이름만으로는 무엇이 새로운지(아이디어 1·2) 드러나지 않는다는 정도의 뜻입니다.<div class='formula'>BACKTRACK(배정):<br>&nbsp;&nbsp;완전하면 → 배정 반환<br>&nbsp;&nbsp;var ← 다음 차례 변수 ← ①<br>&nbsp;&nbsp;for 값 in var의 도메인:<br>&nbsp;&nbsp;&nbsp;&nbsp;충돌하지 않으면: ← ②<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;var = 값 추가<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;결과 ← BACKTRACK(배정)<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;실패가 아니면 → 결과 반환<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;var = 값 제거 ← 되돌아가기<br>&nbsp;&nbsp;return 실패</div>① = 아이디어 1, ② = 아이디어 2.<br><b>무정보(uninformed)</b>: 아직 '어느 변수부터, 어느 값부터'에 대한 똑똑한 기준이 없다는 뜻입니다 — 그 기준이 뒤의 MRV·LCV입니다. 기본형만으로도 n-퀸을 n ≈ 25까지 풉니다."
 },
 "5-2-07": {
  "ko": "백트래킹 예",
  "x": "지도 색칠에 백트래킹을 돌린 탐색 트리입니다. 변수 순서는 WA → NT → Q → …로 고정했습니다(아이디어 1).<ul><li><b>1층</b>: WA에 red, green, blue — 가지 3개. 아직 걸리는 제약이 없습니다.</li><li><b>2층</b> (WA = red 아래): NT는 green, blue <b>두 개뿐</b>입니다. NT = red는 WA와 이웃이라 충돌하므로 아예 만들지 않습니다(아이디어 2). 그냥 BFS·DFS였다면 이 가지도 만들었을 것입니다.</li><li><b>3층</b> (WA = red, NT = green 아래): Q는 red 또는 blue. Q = green은 NT와 충돌합니다. Q = red는 괜찮습니다 — Q는 WA와 붙어 있지 않으니까요.</li></ul>그림은 왼쪽 가지만 펼친 것이고, 같은 방식으로 깊이 7까지 내려갑니다. 어느 변수에서 넣을 값이 하나도 남지 않으면 바로 위 변수로 돌아가 다음 값을 시도합니다."
 },
 "5-2-08": {
  "ko": "백트래킹 개선하기",
  "x": "백트래킹을 빠르게 만드는 세 방향입니다.<div class='tw'><table><tr><th>방향</th><th>묻는 질문</th><th>이번 강의안</th></tr><tr><td><b>필터링</b> (filtering)</td><td>어차피 실패할 가지를 미리 알 수 있나?</td><td>포워드 체킹, 제약 전파 (9~10쪽)</td></tr><tr><td><b>순서</b> (ordering)</td><td>다음에 어느 변수? 그 변수의 값은 어떤 순서로?</td><td>MRV (11쪽), LCV (12쪽)</td></tr><tr><td><b>구조</b> (structure)</td><td>제약 그래프의 모양을 이용할 수 있나?</td><td>이 강의안에는 없음 — 5-1의 '태즈메이니아는 독립 부분 문제'가 맛보기</td></tr></table></div>핵심은 <b>범용(general-purpose)</b>이라는 점입니다. 3장 A*의 휴리스틱 h(n)(직선 거리, 맨해튼 거리)은 <b>그 문제 전용</b>이라 문제마다 새로 설계해야 했습니다. 여기 아이디어들은 CSP의 공통 형식(변수·도메인·제약)만 보므로 지도 색칠이든 스도쿠든 N-퀸이든 <b>코드 그대로</b> 적용됩니다. 5-1에서 말한 \"CSP라는 형식으로 쓰면 범용 알고리즘을 쓸 수 있다\"의 실제 보상입니다."
 },
 "5-2-09": {
  "ko": "필터링: 포워드 체킹",
  "x": "<b>필터링</b>: 아직 안 칠한 변수마다 '남은 도메인'을 들고 다니며, 어차피 안 될 값을 미리 지웁니다. 그중 가장 간단한 것이 <b>포워드 체킹(forward checking)</b>입니다. 변수 X에 값을 놓으면, <b>X와 제약으로 연결된 미배정 변수</b>의 도메인에서 그 값과 충돌하는 값을 지웁니다.<br>그림의 표는 위에서부터 한 줄 = 배정 하나를 한 뒤의 도메인입니다(넓은 막대 = 배정됨). 처음엔 모두 {R, G, B}.<div class='tw'><table><tr><th>배정</th><th>지워지는 값</th><th>바뀐 도메인</th></tr><tr><td>① WA = red</td><td>NT, SA의 red</td><td>NT {G, B}<br>SA {G, B}</td></tr><tr><td>② Q = green</td><td>NT, SA, NSW의 green</td><td>NT {B}<br>SA {B}<br>NSW {R, B}</td></tr><tr><td>③ V = blue</td><td>SA, NSW의 blue</td><td>NSW {R}<br><b>SA { } 빔!</b></td></tr></table></div>③에서 SA의 도메인이 <b>비었습니다</b>(화살표). SA는 아직 칠하지도 않았지만 넣을 색이 없다는 것이 확정이므로, 이 가지는 실패 — 바로 되돌아갑니다. 보통의 백트래킹이라면 SA 차례가 올 때까지 내려가서야 알았을 실패를 <b>미리</b> 잡은 것, 즉 \"피할 수 없는 실패를 일찍 알아채기\"입니다. (표의 V 칸은 원 그림대로 세 색이 그려져 있지만, 지도에서 보듯 V = blue로 배정된 상태입니다.)"
 },
 "5-2-10": {
  "ko": "포워드 체킹에서의 제약 전파",
  "x": "앞 슬라이드 ②(WA = red, Q = green) 직후 상태입니다. NT {B}, SA {B} — 둘 다 파랑만 남았는데 <b>NT와 SA는 이웃</b>이라 둘 다 파랑일 수 없습니다. 이 시점에 이미 실패가 확정인데, 포워드 체킹은 알아채지 못하고 V까지 내려간 뒤에야 잡았습니다.<br>왜 못 잡았나: 포워드 체킹은 <b>배정된 → 미배정</b> 방향만 봅니다(밑줄). WA를 놓으면 WA–NT, WA–SA를, Q를 놓으면 Q–NT, Q–SA, Q–NSW를 검사할 뿐, <b>미배정 변수끼리의 제약 NT–SA는 검사하지 않습니다</b>.<br><b>제약 전파(constraint propagation)</b>: 한 제약에서 알게 된 사실을 다른 제약으로 이어서 추론하는 것(\"제약에서 제약으로\"). 예: NT에는 blue뿐 → NT–SA 제약에 따라 SA에서 blue 제거 → SA 도메인이 빔 → 실패. 미배정 변수끼리도 서로 도메인을 줄여 주는 것입니다.<div class='tw'><table><tr><th></th><th>포워드 체킹</th><th>제약 전파</th></tr><tr><td>정보 흐름</td><td>배정된 → 미배정 (한 걸음)</td><td>제약 → 제약 (연쇄, 미배정끼리도)</td></tr><tr><td>이 예에서</td><td>V = blue까지 가서야 실패 발견</td><td>Q = green 직후 바로 발견</td></tr><tr><td>비용</td><td>싸다</td><td>계산은 더 들지만 더 일찍 잡는다</td></tr></table></div>"
 },
 "5-2-11": {
  "ko": "순서: (1) 최소 잔여 값",
  "x": "지금까지는 변수 순서를 아무렇게나 고정했습니다. <b>MRV</b>는 매번 <b>남은 값이 가장 적은 변수</b>를 다음으로 고릅니다(필터링으로 줄어든 도메인 기준).<br>지도 그림: WA = red, NT = green을 칠하고 나면 SA는 WA·NT 둘 다와 이웃이라 남은 값이 {blue} 하나뿐입니다. Q는 {red, blue}, NSW·V는 세 색 그대로. 그래서 MRV는 SA를 먼저 골라 blue를 칠합니다(4번째 지도).<br><b>왜 최소인가</b>(밑줄 부분): 변수는 <b>어차피 전부</b> 배정해야 하므로, 변수 순서는 \"무엇을 할지\"를 바꾸지 않습니다. 바꾸는 것은 \"<b>언제 실패를 알아내느냐</b>\"입니다. 남은 값이 적은 변수는 가장 막히기 쉬운 곳 — 어차피 거기서 막힐 거라면 트리 위쪽에서 일찍 막히는 게 낫습니다. 깊은 곳에서 막히면 그 위에서 만든 수많은 가지가 다 헛수고가 되니까요. 남은 값이 0개인 변수가 있으면 MRV는 그것을 바로 골라 즉시 실패시킵니다.<br>그림: 길이 두 갈래로 나뉘는데, 병사가 괴물이 있는 쪽으로 <b>먼저 달려가</b> 부딪혀 봅니다 — 어려운 쪽부터 확인하는 fail-fast입니다."
 },
 "5-2-12": {
  "ko": "순서: (2) 최소 제약 값",
  "x": "변수를 골랐으면, 이제 그 변수에 <b>어떤 값부터</b> 넣어 볼지입니다. <b>LCV</b>는 남은 변수들의 선택지를 <b>가장 적게 지우는 값</b>부터 시도합니다.<br>그림: WA = red, NT = green 다음 Q를 칠할 차례. Q에 넣을 수 있는 값은 red 또는 blue입니다.<div class='tw'><table><tr><th></th><th>Q = red (위)</th><th>Q = blue (아래)</th></tr><tr><td>지워지는 값</td><td>NSW에서 red</td><td>SA에서 blue, NSW에서 blue</td></tr><tr><td>결과</td><td>SA {B} 그대로 → 계속 가능</td><td><b>SA { }</b> → 바로 막힘</td></tr><tr><td>LCV</td><td>✓ 먼저 시도</td><td>나중에</td></tr></table></div><b>왜 '가장 적게'인가</b>: 변수는 전부 배정해야 하지만(VARIABLE), 값은 <b>하나만 맞으면</b> 됩니다 — 모든 값을 다 시도할 필요가 없습니다(NOT … VALUES). 그러니 성공할 가능성이 가장 높은 값, 즉 이웃에게 여지를 가장 많이 남기는 값부터 넣는 게 유리합니다. 처음 고른 값이 통하면 나머지 값은 아예 볼 필요가 없습니다.<br>계산 비용: 각 값이 이웃에서 몇 개를 지우는지 세려면 값마다 필터링을 한 번씩 돌려 봐야 합니다(\"rerunning filtering\") — 공짜는 아닙니다.<br>그림: MRV 그림과 반대로, 병사가 괴물을 피해 <b>안전한 문</b> 쪽으로 걸어갑니다.<div class='tw'><table><tr><th></th><th>MRV</th><th>LCV</th></tr><tr><td>고르는 것</td><td>다음 <b>변수</b></td><td>그 변수의 <b>값</b> 순서</td></tr><tr><td>기준</td><td>남은 값이 <b>가장 적은</b> 변수</td><td>이웃을 <b>가장 적게</b> 제약하는 값</td></tr><tr><td>전략</td><td>실패를 빨리 (fail-fast)</td><td>성공할 것부터</td></tr><tr><td>이유</td><td>변수는 모두 배정해야 하니 막힐 곳을 먼저</td><td>값은 하나만 통하면 되니 통할 것 같은 것부터</td></tr></table></div>"
 }
};
const QUESTIONS = {
 "5-1-02": {
  "id": "5-1-02",
  "s": "5-1",
  "t": "mc",
  "q": "Which statements correctly compare a standard search problem with a CSP?",
  "k": "표준 탐색 문제와 CSP의 비교로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "In a standard search problem the state is a black box: an arbitrary data structure.",
    "표준 탐색 문제에서 상태는 블랙박스, 즉 임의의 자료구조다.",
    1,
    "맞습니다. 알고리즘은 ACTIONS·RESULT·IS-GOAL을 호출할 뿐 안을 읽지 않습니다."
   ],
   [
    "In a CSP the state is defined by variables X_i with values from a domain D.",
    "CSP에서 상태는 도메인 D에서 값을 갖는 변수 X_i들로 정의된다.",
    1,
    "맞습니다. 슬라이드의 CSP 정의에서 상태는 변수 X_i와 도메인 D로 이루어집니다. 그래서 알고리즘이 상태 안을 읽을 수 있고, 3장처럼 1, 5, 7 같은 이름표로만 다루지 않습니다."
   ],
   [
    "In a CSP the goal test is a set of constraints specifying allowable combinations of values for subsets of variables.",
    "CSP에서 목표 검사는 변수 부분집합의 허용 값 조합을 지정하는 제약들의 집합이다.",
    1,
    "맞습니다. 모든 변수에 값이 있고 모든 제약을 만족하면 해이므로 제약 목록이 곧 목표 검사입니다. 3장의 IS-GOAL은 어떤 함수든 될 수 있는 블랙박스였지만 제약은 알고리즘이 읽을 수 있습니다."
   ],
   [
    "A CSP allows general-purpose algorithms with more power than standard search algorithms.",
    "CSP는 표준 탐색 알고리즘보다 강력한 범용 알고리즘을 가능하게 한다.",
    1,
    "맞습니다. 알고리즘이 상태의 구조를 읽을 수 있기 때문입니다."
   ],
   [
    "Compared with Chapter 3, a CSP changes the environment: it becomes partially observable.",
    "3장과 비교해 CSP는 환경을 바꾼다: 부분 관찰 가능해진다.",
    0,
    "틀렸습니다. 환경은 3장과 같습니다. 바뀌는 것은 알고리즘이 상태 안을 읽는다(factored)는 점입니다."
   ]
  ],
  "e": "표준 탐색: 상태는 블랙박스. CSP: 변수·도메인·제약으로 상태의 구조를 알고리즘이 읽을 수 있음(환경은 3장과 동일).",
  "c": "d2"
 },
 "5-1-03": {
  "id": "5-1-03",
  "s": "5-1",
  "t": "mc",
  "q": "In the map-coloring CSP (variables WA, NT, Q, NSW, V, SA, T; domain {red, green, blue}), which statements are correct?",
  "k": "지도 색칠 CSP(변수 WA, NT, Q, NSW, V, SA, T; 도메인 {빨강, 초록, 파랑})에 대해 옳은 것을 모두 고르시오.",
  "o": [
   [
    "The constraint 'WA ≠ NT' written as a snippet of code is an implicit constraint.",
    "코드 한 조각으로 쓴 'WA ≠ NT'는 암묵적 제약이다.",
    1,
    "맞습니다. 인접한 지역은 다른 색이라는 규칙을 허용 쌍을 늘어놓지 않고 WA ≠ NT처럼 코드 한 조각으로 적었기 때문입니다. 짧고 읽기 쉽다는 것이 이 방식의 장점입니다."
   ],
   [
    "(WA, NT) ∈ {(red, green), (red, blue), …} is an explicit constraint.",
    "(WA, NT) ∈ {(빨강, 초록), (빨강, 파랑), …}는 명시적 제약이다.",
    1,
    "맞습니다. 허용 쌍을 나열한 목록입니다."
   ],
   [
    "A solution is an assignment to every variable that satisfies every constraint.",
    "해는 모든 제약을 만족하는, 모든 변수에 대한 배정이다.",
    1,
    "맞습니다. 슬라이드의 해 {WA=빨강, NT=초록, Q=빨강, NSW=초록, V=빨강, SA=파랑, T=초록}처럼 7개 변수 모두에 색이 있고 인접 제약을 전부 지킵니다. 이 두 조건을 확인하는 것이 CSP의 목표 검사입니다."
   ],
   [
    "An assignment that satisfies every constraint but leaves some variables unassigned is a solution.",
    "모든 제약을 만족하지만 일부 변수가 배정되지 않은 배정도 해다.",
    0,
    "틀렸습니다. 모든 변수에 값이 있어야 합니다."
   ],
   [
    "The constraint is that every region must take a different color from every other region.",
    "제약은 모든 지역이 다른 모든 지역과 다른 색이어야 한다는 것이다.",
    0,
    "틀렸습니다. 인접한 지역끼리만 달라야 합니다. 3색으로 7지역을 모두 다르게 칠할 수는 없습니다."
   ]
  ],
  "e": "제약은 '인접 지역은 다른 색'. 같은 제약을 코드(WA ≠ NT, 암묵적)나 허용 쌍 목록(명시적)으로 쓸 수 있습니다.",
  "c": "d3",
  "im": [
   "5-1-06"
  ]
 },
 "5-1-04": {
  "id": "5-1-04",
  "s": "5-1",
  "t": "mc",
  "q": "Which statements about the three N-Queens formulations are correct?",
  "k": "N-퀸의 세 가지 정식화에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "In Formulation 1 the variables are the queens Q_k with domain {1, 2, …, N}.",
    "정식화 1의 변수는 퀸 Q_k이고 도메인은 {1, 2, …, N}이다.",
    0,
    "틀렸습니다. 그건 정식화 3입니다. 정식화 1의 변수는 칸마다 하나인 X_ij, 도메인 {0, 1}입니다."
   ],
   [
    "Formulation 1 does not need Σ X_ij = N, because the pairwise constraints already force N queens.",
    "정식화 1에는 Σ X_ij = N이 필요 없다. 쌍 제약이 이미 퀸 N개를 강제하기 때문이다.",
    0,
    "틀렸습니다. 쌍 제약은 (1,1)만 금지하므로 퀸을 하나도 안 놓아도 통과합니다. 그래서 Σ X_ij = N이 필요합니다."
   ],
   [
    "In Formulation 2 the variables are the squares X_ij, so Σ X_ij = N is still needed.",
    "정식화 2의 변수는 칸 X_ij라서 Σ X_ij = N이 여전히 필요하다.",
    0,
    "틀렸습니다. 정식화 2의 변수는 퀸 Q_k이고 도메인이 칸 {11, …, NN}이라, 퀸 N개가 변수 개수에 들어가 Σ 제약이 필요 없어졌습니다."
   ],
   [
    "In Formulation 3, Q_k takes values from the squares {11, 12, …, NN}.",
    "정식화 3에서 Q_k는 칸 {11, 12, …, NN} 중에서 값을 갖는다.",
    0,
    "틀렸습니다. 정식화 3의 Q_k는 k행에 있는 퀸의 열이고, 도메인은 {1, 2, …, N}입니다. 칸 도메인은 정식화 2입니다."
   ],
   [
    "Formulation 1 is the best because it uses the smallest domain, {0, 1}.",
    "정식화 1은 도메인 {0, 1}이 가장 작으므로 가장 좋다.",
    0,
    "틀렸습니다. 변수가 N²개라 경우의 수가 2^(N²)입니다. 해의 구조를 문제 구조에 가장 많이 담은 정식화 3이 가장 좋습니다."
   ]
  ],
  "e": "정식화 1(칸 X_ij, 도메인 {0,1}, Σ X_ij = N 필요) → 정식화 2(퀸 Q_k, 도메인 칸 {11,…,NN}) → 정식화 3(행마다 퀸 Q_k, 도메인 열 {1,…,N}). 슬라이드는 2에서 3으로 가며 'there's an even better way!'라고 하며, 정식화 3은 '행마다 퀸 하나'를 변수 정의에 담아 경우의 수가 가장 작습니다.",
  "c": "d4"
 },
 "5-1-05": {
  "id": "5-1-05",
  "s": "5-1",
  "t": "mc",
  "q": "Which statements about constraint graphs are correct?",
  "k": "제약 그래프에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "In a binary CSP each constraint relates at most two variables.",
    "이진 CSP에서 각 제약은 최대 두 변수를 연결한다.",
    1,
    "맞습니다. 지도 색칠의 WA ≠ NT가 변수 둘을 잇는 제약의 예입니다. Binary는 제약 하나가 잇는 변수 개수에 관한 말이라서 제약을 간선 하나로 그릴 수 있습니다."
   ],
   [
    "In a binary constraint graph, nodes are variables and edges show constraints.",
    "이진 제약 그래프에서 노드는 변수, 간선은 제약이다.",
    1,
    "맞습니다. 지도 색칠에서는 7개 지역이 노드이고 국경을 맞댄 쌍(WA-NT, WA-SA 등 9개)이 간선입니다. 간선 WA-NT는 WA ≠ NT라는 제약을 뜻합니다."
   ],
   [
    "General-purpose CSP algorithms can use the graph structure to speed up.",
    "범용 CSP 알고리즘은 그래프 구조를 이용해 속도를 높일 수 있다.",
    1,
    "맞습니다. 그래프에서 간선이 하나도 없는 T를 따로 떼어 내면 경우의 수가 3^7 = 2,187에서 3^6 + 3 = 732로 줄어듭니다. 범용 알고리즘이 그래프 모양만 보고도 이런 속도 향상을 얻습니다."
   ],
   [
    "In map coloring, Tasmania is an independent subproblem.",
    "지도 색칠에서 태즈메이니아는 독립적인 부분 문제다.",
    1,
    "맞습니다. 어느 지역과도 붙어 있지 않아 간선이 없습니다."
   ],
   [
    "A Boolean CSP is about how many values a domain holds, which is different from a binary CSP.",
    "Boolean CSP는 도메인이 갖는 값의 개수에 관한 것으로, 이진(Binary) CSP와는 다르다.",
    1,
    "맞습니다. Binary = 제약 하나가 연결하는 변수 개수(최대 2), Boolean = 도메인의 값 개수(참/거짓)."
   ]
  ],
  "e": "Binary CSP = 제약 하나가 최대 두 변수(variables 기준). Boolean CSP = 도메인의 값 개수(values 기준). 둘은 다른 개념입니다.",
  "c": "d5",
  "ref": [
   "5-1-13"
  ]
 },
 "5-1-06": {
  "id": "5-1-06",
  "s": "5-1",
  "t": "mc",
  "q": "Which statements about the cryptarithmetic (TWO + TWO = FOUR) and Sudoku formulations are correct?",
  "k": "복면산(TWO + TWO = FOUR)과 스도쿠 정식화에 대해 옳은 것을 모두 고르시오.",
  "o": [
   [
    "In TWO + TWO = FOUR, the carries X1, X2, X3 are also variables.",
    "TWO + TWO = FOUR에서 받아올림 X1, X2, X3도 변수다.",
    1,
    "맞습니다. 변수는 F T U W R O X1 X2 X3입니다."
   ],
   [
    "alldiff(F, T, U, W, R, O) says the six letters take different digits.",
    "alldiff(F, T, U, W, R, O)는 여섯 글자가 서로 다른 숫자라는 뜻이다.",
    1,
    "맞습니다. 글자 F, T, U, W, R, O 여섯 개가 한 제약에 한꺼번에 묶이는 고차 제약입니다. 제약 그래프에서는 간선 대신 이 여섯 변수에 모두 연결된 네모 노드 하나로 그립니다."
   ],
   [
    "O + O = R + 10 · X1 is the constraint for the ones column.",
    "O + O = R + 10 · X1은 일의 자리 제약이다.",
    1,
    "맞습니다. 일의 자리에서 O를 두 번 더한 값이 R이고 10이 넘는 부분은 받아올림 X1로 넘어갑니다. 해 734 + 734 = 1468에서는 4 + 4 = 8 = R이고 X1 = 0입니다."
   ],
   [
    "In Sudoku, squares that are already filled in are unary constraints.",
    "스도쿠에서 이미 채워진 칸은 단항 제약이다.",
    1,
    "맞습니다. 변수 하나에만 걸린 제약이 단항 제약이고 이 칸 = 8 같은 꼴입니다. 스도쿠의 변수는 빈칸이고 도메인은 1~9이며, 주어진 칸은 그 값으로 못 박는 단항 제약으로 들어갑니다."
   ],
   [
    "In Sudoku, each row, column and region needs a 9-way alldiff, and these cannot be written as pairwise inequality constraints.",
    "스도쿠의 행·열·영역마다 9개짜리 alldiff가 필요하고, 이것은 쌍별 부등식 제약으로 바꿔 쓸 수 없다.",
    0,
    "틀렸습니다. 슬라이드대로 쌍별 부등식 제약 여러 개로도 쓸 수 있습니다."
   ]
  ],
  "e": "복면산: 글자 + 받아올림이 변수, alldiff와 자리별 덧셈이 제약. 스도쿠: 빈칸이 변수, 도메인 1~9, 27개 alldiff(또는 쌍별 ≠), 주어진 칸은 단항 제약.",
  "c": "d6"
 },
 "5-2-01": {
  "id": "5-2-01",
  "s": "5-2",
  "t": "mc",
  "q": "Which statements about the standard search formulation of CSPs are correct?",
  "k": "CSP의 표준 탐색 정식화에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "A state is a partial assignment: the values assigned so far.",
    "상태는 지금까지 배정된 값들, 즉 부분 배정이다.",
    1,
    "맞습니다. 초기 상태는 빈 배정 {}입니다."
   ],
   [
    "The successor function assigns a value to an unassigned variable.",
    "후속 함수는 아직 배정되지 않은 변수에 값을 하나 배정한다.",
    1,
    "맞습니다. 행동 하나 = 변수 하나 채우기입니다."
   ],
   [
    "The goal test checks not only that every variable has a value but also that all constraints are satisfied.",
    "목표 검사는 모든 변수에 값이 있는지뿐 아니라 모든 제약을 만족하는지도 확인한다.",
    1,
    "맞습니다. 해는 완전한 배정이면서 모든 제약을 만족하는 배정입니다. 값을 다 채웠다는 것만으로는 해가 되지 않습니다."
   ],
   [
    "With n variables, every solution is at depth n of the search tree.",
    "변수가 n개면, 모든 해는 탐색 트리의 깊이 n에 있다.",
    1,
    "맞습니다. 행동마다 변수 하나를 채우므로 완전 배정은 정확히 n단계 뒤에 나옵니다."
   ],
   [
    "Path cost is important in a CSP, so uniform-cost search is the natural choice.",
    "CSP에서는 경로 비용이 중요하므로 균일 비용 탐색이 자연스러운 선택이다.",
    0,
    "틀렸습니다. CSP는 식별 문제라 경로 비용은 의미가 없습니다(슬라이드의 '???')."
   ]
  ],
  "e": "상태 = 부분 배정, 초기 = {}, 행동 = 미배정 변수 하나에 값, 목표 = 완전 + 모든 제약 만족, 경로 비용은 의미 없음.",
  "c": "d18"
 },
 "5-2-02": {
  "id": "5-2-02",
  "s": "5-2",
  "t": "mc",
  "q": "Which statements about running plain BFS or DFS on a CSP are correct?",
  "k": "CSP에 그냥 BFS나 DFS를 돌리는 것에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "BFS is a good fit, because the solutions sit near the top of the tree.",
    "해가 트리 위쪽에 있으므로 BFS가 잘 맞는다.",
    0,
    "틀렸습니다. 모든 해는 변수를 n개 다 배정한 트리 맨 아래 깊이 n에 있습니다. BFS는 변수 1개 배정, 2개 배정을 다 만든 뒤에야 깊이 n에 닿으므로 트리 거의 전체를 거칩니다."
   ],
   [
    "DFS first has to build every partial assignment of one variable before reaching a complete one.",
    "DFS는 완전 배정에 닿기 전에 변수 하나짜리 부분 배정을 모두 먼저 만들어야 한다.",
    0,
    "틀렸습니다. 층마다 다 만드는 쪽은 BFS입니다. DFS는 한 줄로 끝까지 내려가 곧바로 완전 배정을 만들고 그것부터 검사합니다."
   ],
   [
    "Plain DFS notices that {WA = R, NT = R} violates a constraint as soon as NT is assigned.",
    "그냥 DFS는 NT를 배정하는 순간 {WA = R, NT = R}이 제약을 어긴다는 것을 알아챈다.",
    0,
    "틀렸습니다. 목표 검사는 완전 배정에서만 하므로 끝까지 내려간 뒤에야 압니다. 이걸 고친 것이 백트래킹의 아이디어 2입니다."
   ],
   [
    "In a CSP the search tree has no depth limit, so DFS can get lost on an infinite path.",
    "CSP에서는 탐색 트리에 깊이 한계가 없어서 DFS가 무한 경로에 빠질 수 있다.",
    0,
    "틀렸습니다. 깊이는 변수 개수 n에서 끝납니다. 그래서 강의안은 'CSP에서 DFS는 IDS와 비슷해 보인다'고 합니다."
   ],
   [
    "BFS finds a cheaper solution than DFS in a CSP.",
    "CSP에서 BFS는 DFS보다 더 싼 해를 찾는다.",
    0,
    "틀렸습니다. 모든 해가 같은 깊이 n에 있어 경로 비용에 차이가 없습니다."
   ]
  ],
  "e": "BFS는 해가 모두 맨 아래라 트리 전체를 훑고, DFS는 바로 완전 배정에 닿지만 제약 위반을 끝에서야 압니다. 깊이가 n으로 유한해서 DFS는 IDS처럼 안전합니다.",
  "c": "d19"
 },
 "5-2-03": {
  "id": "5-2-03",
  "s": "5-2",
  "t": "mc",
  "q": "Which statements about backtracking search are correct?",
  "k": "백트래킹 탐색에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "It is depth-first search plus two ideas: one variable at a time, and checking constraints as you go.",
    "깊이 우선 탐색에 두 아이디어(한 번에 변수 하나, 가면서 제약 검사)를 더한 것이다.",
    1,
    "맞습니다. 변수 순서를 고정하면 잎이 n! × d^n개에서 d^n개로 줄어듭니다. 지도 색칠(n = 7, d = 3)로는 약 1,100만 개에서 2,187개입니다. 가면서 검사하면 {WA=R, NT=R}처럼 이미 어긋난 배정도 더 늘리지 않습니다."
   ],
   [
    "Fixing the variable order is safe because variable assignments are commutative.",
    "변수 배정은 교환 법칙이 성립하므로 변수 순서를 고정해도 된다.",
    1,
    "맞습니다. [WA = red 다음 NT = green]과 [NT = green 다음 WA = red]는 같은 배정입니다."
   ],
   [
    "Checking constraints as you go is called an incremental goal test.",
    "가면서 제약을 검사하는 것을 점진적 목표 검사라고 한다.",
    1,
    "맞습니다. 끝에서 한 번 하던 목표 검사를 값 하나 놓을 때마다 나눠서 합니다."
   ],
   [
    "Backtracking search is an informed algorithm that uses a problem-specific heuristic h(n).",
    "백트래킹 탐색은 문제 전용 휴리스틱 h(n)을 쓰는 정보 탐색 알고리즘이다.",
    0,
    "틀렸습니다. 강의안은 CSP를 푸는 기본적인 무정보(uninformed) 알고리즘이라고 합니다."
   ],
   [
    "Basic backtracking can solve n-queens only up to about n = 8.",
    "기본 백트래킹은 n-퀸을 n = 8 정도까지만 풀 수 있다.",
    0,
    "틀렸습니다. 강의안 기준 n ≈ 25까지 풉니다."
   ]
  ],
  "e": "백트래킹 = DFS + ① 한 번에 변수 하나(순서 고정) + ② 가면서 제약 검사(점진적 목표 검사). 무정보 알고리즘이고 n-퀸 n ≈ 25까지.",
  "c": "d20"
 },
 "5-2-04": {
  "id": "5-2-04",
  "s": "5-2",
  "t": "mc",
  "q": "Which statements about forward checking and constraint propagation are correct?",
  "k": "포워드 체킹과 제약 전파에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "Filtering keeps track of the domains of unassigned variables and removes bad options.",
    "필터링은 미배정 변수의 도메인을 추적하며 나쁜 선택지를 지운다.",
    1,
    "맞습니다. 안 칠한 변수마다 남은 도메인을 들고 다니며 어차피 안 될 값을 미리 지웁니다. 슬라이드 예에서 WA = red를 놓으면 NT와 SA의 도메인이 {G, B}로 줄어듭니다."
   ],
   [
    "Forward checking removes values that would violate a constraint when added to the existing assignment.",
    "포워드 체킹은 기존 배정에 더했을 때 제약을 어기게 되는 값을 지운다.",
    1,
    "맞습니다. 방금 놓은 변수의 이웃 도메인에서 충돌하는 값을 지웁니다."
   ],
   [
    "If an unassigned variable's domain becomes empty, the current branch can be abandoned immediately.",
    "어떤 미배정 변수의 도메인이 비면, 현재 가지는 바로 포기할 수 있다.",
    1,
    "맞습니다. 9쪽에서 V = blue 후 SA의 도메인이 비어 실패를 미리 잡았습니다."
   ],
   [
    "Forward checking also checks constraints between two unassigned variables, such as NT and SA.",
    "포워드 체킹은 NT와 SA처럼 미배정 변수 둘 사이의 제약도 검사한다.",
    0,
    "틀렸습니다. 배정된 → 미배정 방향만 봅니다. 그래서 NT와 SA가 둘 다 {blue}인 실패를 못 잡았습니다."
   ],
   [
    "Constraint propagation reasons from constraint to constraint and can detect some failures earlier than forward checking.",
    "제약 전파는 제약에서 제약으로 추론하며, 포워드 체킹보다 일찍 실패를 잡을 수 있다.",
    1,
    "맞습니다. NT {B}이면 NT–SA 제약으로 SA에서 blue를 지워 바로 실패를 압니다."
   ]
  ],
  "e": "포워드 체킹 = 배정된 → 미배정 한 걸음. 미배정끼리의 제약은 보지 않아 놓치는 실패가 있고, 제약 전파가 그것을 잡습니다.",
  "c": "d21",
  "ref": [
   "5-2-09"
  ]
 },
 "5-2-05": {
  "id": "5-2-05",
  "s": "5-2",
  "t": "mc",
  "q": "Which statements about MRV and LCV are correct?",
  "k": "MRV와 LCV에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "MRV chooses the variable with the fewest legal values left in its domain.",
    "MRV는 도메인에 남은 합법적인 값이 가장 적은 변수를 고른다.",
    1,
    "맞습니다. WA = red, NT = green을 칠한 뒤에는 SA가 두 지역 모두와 이웃이라 {blue} 하나만 남습니다. 그래서 MRV는 값이 셋씩 남은 NSW나 V보다 SA를 먼저 고릅니다."
   ],
   [
    "MRV is also called the most constrained variable or fail-fast ordering.",
    "MRV는 가장 제약된 변수(most constrained variable) 또는 빨리 실패하기(fail-fast) 순서라고도 부른다.",
    1,
    "맞습니다. 남은 값이 적은 변수는 가장 막히기 쉬운 곳입니다. 어차피 막힐 곳이라면 트리 위쪽에서 일찍 막히는 편이 낫고, 남은 값이 0개인 변수가 있으면 바로 골라 즉시 실패시킵니다."
   ],
   [
    "LCV chooses the value that rules out the most values in the remaining variables.",
    "LCV는 남은 변수들에서 값을 가장 많이 지우는 값을 고른다.",
    0,
    "틀렸습니다. 가장 적게 지우는 값입니다. 값은 하나만 통하면 되니 통할 가능성이 큰 것부터 시도합니다."
   ],
   [
    "Variable order changes when you find out that a branch fails, not what must be done, because every variable must be assigned eventually.",
    "변수는 결국 모두 배정해야 하므로, 변수 순서는 해야 할 일이 아니라 실패를 언제 알아내느냐를 바꾼다.",
    1,
    "맞습니다. 그래서 막히기 쉬운 변수(남은 값 최소)를 먼저 고릅니다."
   ],
   [
    "LCV must do extra computation, for example rerunning filtering for each candidate value.",
    "LCV는 추가 계산이 필요하다. 예를 들어 값마다 필터링을 다시 돌려 봐야 한다.",
    1,
    "맞습니다. 값을 하나씩 가정해 이웃 도메인에서 몇 개가 지워지는지 세려면 필터링을 다시 해야 하므로 공짜가 아닙니다."
   ]
  ],
  "e": "MRV: 남은 값이 가장 적은 변수부터(fail-fast). LCV: 이웃을 가장 적게 제약하는 값부터. 변수는 모두 배정해야 하지만 값은 하나만 통하면 됩니다.",
  "c": "d22"
 },
 "5-2-06": {
  "id": "5-2-06",
  "s": "5-2",
  "t": "mc",
  "q": "Map coloring with forward checking: WA = red and NT = green have been assigned. Which statements are correct?",
  "k": "포워드 체킹을 쓰는 지도 색칠에서 WA = red, NT = green이 배정되었다. 옳은 것을 모두 고르시오.",
  "o": [
   [
    "SA's remaining domain is {blue}, so MRV chooses SA next.",
    "SA의 남은 도메인은 {blue}이므로 MRV는 다음으로 SA를 고른다.",
    1,
    "맞습니다. SA는 WA, NT 둘 다와 이웃입니다."
   ],
   [
    "Q's remaining domain is {red, blue}.",
    "Q의 남은 도메인은 {red, blue}이다.",
    1,
    "맞습니다. Q는 배정된 WA, NT 중 NT하고만 이웃(WA와는 아님)이라 green만 빠집니다."
   ],
   [
    "If Q is chosen next, LCV prefers Q = blue.",
    "다음으로 Q를 고른다면, LCV는 Q = blue를 먼저 시도한다.",
    0,
    "틀렸습니다. Q = blue는 SA의 마지막 값 blue를 지워 SA를 비웁니다. LCV는 Q = red를 먼저 고릅니다."
   ],
   [
    "T's domain is still {red, green, blue}.",
    "T의 도메인은 여전히 {red, green, blue}이다.",
    1,
    "맞습니다. 태즈메이니아는 이웃이 없습니다."
   ],
   [
    "Filtering and ordering, unlike A* heuristics, must be redesigned for each new problem.",
    "필터링과 순서는 A* 휴리스틱과 달리 문제마다 새로 설계해야 한다.",
    0,
    "틀렸습니다. 반대입니다. 이것들은 범용이라 여러 문제에 그대로 적용되고, 문제 전용인 것은 A* 휴리스틱입니다."
   ]
  ],
  "e": "WA = red, NT = green 후: SA {B}, Q {R, B}, NSW·V·T {R, G, B}. MRV → SA, Q를 칠한다면 LCV → Q = red.",
  "c": "d23",
  "im": [
   "5-1-06"
  ],
  "ref": [
   "5-2-11",
   "5-2-12"
  ]
 }
};
