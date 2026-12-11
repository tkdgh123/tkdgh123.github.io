/* 4장 슬라이드 설명(SLIDE_TEXT)과 문제(QUESTIONS). 작업실/ai.html의 SL, QB에서 글자 그대로 옮겼어요. */
const SLIDE_TEXT = {
 "4-1-09": {
  "ko": "언덕 오르기 알고리즘",
  "x": "교재의 언덕 오르기 의사코드(최대화 버전)에서 중요한 것은 하나입니다: 가장 좋은 이웃으로 옮기고, <b>이웃이 지금보다 좋지 않으면 바로 멈춘다</b>. 반환값이 '지역 최댓값인 상태'라고 적혀 있다는 것에 주목 — 전역 최댓값을 약속하지 않습니다. 최소화라면 부등호를 ≥로 바꿉니다.<br>세 가지 변형:<div class='tw'><table><tr><th>변형</th><th>후속 생성</th><th>이동</th></tr><tr><td><b>Steepest-ascent</b>(최급 상승)</td><td>전부</td><td>가장 가파른 오르막</td></tr><tr><td><b>Stochastic</b>(확률적)</td><td>전부</td><td>오르막 중 무작위 하나</td></tr><tr><td><b>First-choice</b>(첫 선택)</td><td>한 번에 하나</td><td>처음 만난 오르막</td></tr></table></div>후속이 수천 개일 때는 전부 만들어 비교하는 것이 비싸므로 first-choice가 유리합니다. 확률적 변형들은 덜 탐욕적이라 지역 최적에 덜 갇히기도 합니다. 15쪽의 담금질 모사는 first-choice를 바탕으로 합니다."
 },
 "4-1-12": {
  "ko": "지역 최적: 최댓값·능선·고원",
  "x": "언덕 오르기가 멈춰 버리는 세 가지 지형입니다.<ul><li><b>지역 최댓값</b>: 모든 이웃이 더 낮으니 멈춥니다. 전역 최댓값이 아닌데도.</li><li><b>능선</b>(오른쪽 위 그림): 비스듬히 뻗은 산등성이. 허용된 이동(빨간 화살표, 축 방향)은 능선과 어긋나 있어서, 어느 한 걸음을 내디뎌도 내리막처럼 보입니다. 실제로는 능선을 따라 오르는 길이 있지만 한 걸음씩으로는 못 찾습니다.</li><li><b>고원</b>(아래 그림의 빨간 동그라미): 평평해서 어느 이웃도 더 좋지 않습니다. 09쪽 코드는 '더 좋은 이웃이 없으면 종료'이므로 어깨(shoulder)처럼 조금만 더 가면 오르막인 곳에서도 멈춥니다. (옆으로 가는 이동을 몇 번 허용하면 어깨는 건널 수 있지만, 평평한 지역 최댓값에서는 무한 루프가 되므로 횟수 제한이 필요합니다.)</li></ul>결론: 언덕 오르기는 <b>완전하지도 최적이지도 않습니다</b>. 다음 슬라이드부터 이것을 보완하는 기법들이 나옵니다."
 },
 "4-1-13": {
  "ko": "지역 최적 예시와 무작위 재시작",
  "x": "슬라이드의 체스판이 지역 최적의 실제 예입니다. 빨간 화살표의 두 퀸이 대각선으로 서로 공격해 h = 1인데, 어떤 퀸을 어느 칸으로 옮겨도 h가 1 이상이라 언덕 오르기는 여기서 멈춥니다. 해(h = 0)는 바로 코앞이지만 한 번에 한 퀸만 옮기는 이동으로는 못 갑니다.<br>해결책 <b>무작위 재시작(random restart)</b>: 갇히면 완전히 다른 임의의 상태에서 처음부터 다시 오릅니다. 단순하지만 강력합니다 — 언덕 오르기 한 번이 성공할 확률이 p라면 평균 1/p번만 시도하면 해를 찾습니다. 8-퀸은 p ≈ 0.14이므로 약 7번. 봉우리가 아무리 많아도 출발점을 계속 바꾸면 언젠가는 전역 최댓값 쪽 비탈에 떨어집니다. 이 전략은 확률적 요소가 있는 어떤 알고리즘에도 붙일 수 있습니다."
 },
 "4-1-15": {
  "ko": "담금질 모사",
  "x": "<b>담금질 모사(simulated annealing)</b>: 언덕 오르기는 내리막을 절대 안 가서 갇히고, 무작위 걷기는 내리막을 마구 가서 비효율적입니다. 둘을 섞습니다 — <b>나쁜 이동도 가끔 허용하되, 갈수록 덜 허용</b>합니다.<br>이름의 유래: 금속을 뜨겁게 달궜다가 <b>천천히</b> 식히면 원자들이 안정된 결정을 이룹니다(annealing). 뜨거울 때는 원자가 자유롭게 움직이고, 식으면 자리를 잡습니다. 탐색도 처음엔 '온도' T가 높아 나쁜 이동도 거의 다 받아 넓게 돌아다니고, T가 낮아질수록 나쁜 이동을 거의 안 받아 봉우리에 정착합니다.<br>알고리즘(15쪽, 최대화 버전): 09쪽의 first-choice 언덕 오르기에 규칙 하나를 더한 것입니다. 무작위 후속 next를 하나 뽑아 ΔE = VALUE(current) − VALUE(next)를 계산하고,<ul><li>ΔE ≤ 0 (next가 같거나 더 좋음) → 그냥 이동.</li><li>ΔE &gt; 0 (next가 나쁨) → 확률 <b>e<sup>−ΔE/T</sup></b>로만 이동.</li></ul>이 확률은 ΔE가 클수록(많이 나빠질수록) 작고, T가 클수록(초반일수록) 큽니다. T는 schedule(t)가 정하며, T = 0이 되면 종료. 오른쪽 그래프는 e<sup>x</sup> 곡선이고, 아래의 '볼츠만 분포 p<sub>i</sub> ∝ e<sup>−ε<sub>i</sub>/(kT)</sup>'는 물리학에서 온도 T인 계가 에너지 ε<sub>i</sub>인 상태에 있을 확률 — 이 수식을 그대로 빌려온 것입니다. 최소화로 쓸 때는 ΔE = VALUE(next) − VALUE(current)로 바꿉니다."
 },
 "4-1-16": {
  "ko": "온도와 냉각 일정",
  "x": "16쪽 그래프: 가로축은 −ΔE(왼쪽으로 갈수록 더 나쁜 이동), 세로축은 수용 확률 e<sup>−ΔE/T</sup>. 온도별 곡선:<ul><li><b>T = 100</b>(파랑): 거의 평평 — 100만큼 나빠져도 37%로 받습니다. 초반, 자유롭게 돌아다니는 단계.</li><li><b>T = 10</b>(빨강): 10만큼 나빠지면 37%, 40이면 2%.</li><li><b>T = 1</b>(하늘): 1만 나빠져도 37%, 5면 0.7% — 사실상 오르막만 갑니다. 후반, 정착 단계.</li></ul>17쪽 냉각 일정(cooling schedule): T를 시간 t에 따라 어떻게 낮출지입니다.<div class='tw'><table><tr><th>일정</th><th>식</th><th>특징</th></tr><tr><td>고전(Classic)</td><td>T<sub>0</sub>/log(1 + t)</td><td>매우 느리게 식음(이론적 보장용)</td></tr><tr><td>지수적(Exponential)</td><td>T<sub>0</sub> · a<sup>t</sup> (0.8 &lt; a &lt; 1)</td><td>매 단계 일정 비율로 — 실무에서 흔함</td></tr><tr><td>빠른(Fast)</td><td>T<sub>0</sub>/(1 + t)</td><td>초반에 급격히 식음</td></tr></table></div>그래프에서 Classic(검정)은 t = 100에서도 T/T<sub>0</sub> ≈ 0.2로 아직 뜨겁고, Exp(α = 0.8)은 금방 0에 붙습니다. T<sub>0</sub>은 처음에 거의 다 받아들여질 만큼 크게 잡고, T가 작은 값 아래로 떨어지면 멈춥니다. 너무 빨리 식으면 지역 최적에 갇히고, 너무 천천히 식으면 오래 걸립니다 — 어떤 일정이 좋은지는 문제마다 달라 <b>시행착오</b>로 찾습니다."
 },
 "4-1-19": {
  "ko": "지역 빔 탐색",
  "x": "<b>지역 빔 탐색(local beam search)</b>: 상태 하나 대신 <b>k개</b>를 동시에 들고 갑니다(k = 빔 폭).<ol><li>무작위 상태 k개로 시작.</li><li>k개 각각의 후속을 <b>전부</b> 만든다.</li><li>그 후속 <b>전체</b>에서 가장 좋은 k개만 남긴다.</li><li>반복.</li></ol>random restart와의 차이가 핵심입니다. random restart k번은 k개의 탐색이 <b>따로따로</b> 돌아가서 서로 모릅니다. 빔 탐색은 3단계에서 k개 상태의 후속을 <b>한데 모아</b> 비교하므로, 좋은 상태 쪽에 자원이 몰립니다 — 가망 없는 상태의 후속은 버려지고 유망한 상태의 후속 여러 개가 살아남습니다. 이것이 \"k개가 정보를 공유한다(소통한다)\"는 뜻입니다.<br>k 고르기: 너무 작으면 모두 같은 봉우리로 몰려 사실상 언덕 오르기(지역 최적에 붕괴), 너무 크면 거의 모든 상태를 보는 완전 탐색이 되어 비효율. (보충: 붕괴를 막기 위해 best k 대신 값에 비례한 확률로 k개를 뽑는 확률적 빔 탐색도 있습니다 — 20쪽 유전 알고리즘의 '선택'과 같은 발상.)"
 },
 "4-1-20": {
  "ko": "유전 알고리즘",
  "x": "<b>유전 알고리즘(genetic algorithm, GA)</b>: 빔 탐색처럼 여러 상태(<b>개체군</b>)를 들고 가되, 새 상태를 '이웃으로 한 발'이 아니라 <b>두 부모를 섞어서</b> 만듭니다. 생물 진화를 흉내 낸 것입니다. 8-퀸 그림을 따라가면(상태 = 각 열 퀸의 행 번호 8자리 문자열):<div class='tw'><table><tr><th>단계</th><th>내용</th><th>그림</th></tr><tr><td>(a) 초기 개체군</td><td>무작위 상태 4개</td><td>24748552, 32752411, 24415124, 32543213</td></tr><tr><td>(b) 적합도</td><td>서로 공격하지 않는 퀸 쌍의 수(최대 28). 슬라이드의 (1 − h)는 '충돌이 적을수록 높다'는 뜻</td><td>24, 23, 20, 11 → 비율 31%, 29%, 26%, 14%</td></tr><tr><td>(c) 선택</td><td>적합도에 비례한 확률로 부모 뽑기(좋을수록 자주 뽑힘)</td><td>32752411과 24748552 등 두 쌍</td></tr><tr><td>(d) 교차</td><td>임의의 지점에서 잘라 앞·뒤를 바꿔 자식 생성</td><td>327|52411 + 247|48552 → 327<b>48552</b>, 247<b>52411</b></td></tr><tr><td>(e) 돌연변이</td><td>작은 확률로 한 자리를 무작위로 바꿈</td><td>32748552 → 32748<b>1</b>52</td></tr></table></div>오른쪽 위 체스판은 교차가 '첫 세 열은 부모 1에서, 나머지 다섯 열은 부모 2에서' 가져온다는 것을 보여 줍니다. 이것을 여러 세대 반복하면 적합도 높은 개체가 늘어납니다. 교차가 유용한 이유: 각 부모의 '좋은 부분'(예: 서로 충돌 없는 앞쪽 세 열)이 통째로 자식에게 전해집니다. 돌연변이는 개체군이 다 비슷해지는 것을 막아 다양성을 유지합니다."
 },
 "4-1-24": {
  "ko": "연속 공간을 다루는 세 가지 방법",
  "x": "연속 공간을 다루는 세 가지 방법의 요약입니다.<ol><li><b>이산화</b>: 격자로 쪼개서 이산 알고리즘을 쓴다(22~23쪽). 단순하지만 차원이 높으면 칸이 폭발.</li><li><b>무작위 섭동</b>: 현재 상태를 무작위로 조금 흔들어(x에 작은 난수 벡터를 더해) 후속을 만들고, first-choice 언덕 오르기나 담금질 모사로 받아들일지 정한다. 이웃을 전부 만들 필요가 없으니 연속 공간에서도 됩니다.</li><li><b>해석적 방법</b>: 목적 함수가 미분 가능하면 <b>기울기(gradient)</b>를 계산해 '어느 방향이 오르막인지'를 바로 알 수 있다. 이웃을 만들어 볼 필요조차 없음. 다음 쪽의 경사 하강.</li></ol>"
 },
 "4-1-25": {
  "ko": "경사 하강과 뉴턴-랩슨",
  "x": "<b>방법 3, 경사 하강(gradient descent)</b> — 연속 공간판 언덕 오르기이며, 머신러닝 학습의 핵심입니다.<ul><li><b>기울기 ∇f(x)</b>: 각 좌표로 편미분한 것을 모은 벡터. 그 점에서 f가 <b>가장 가파르게 증가하는 방향</b>을 가리킵니다(아래 그림의 화살표가 모두 중심의 최솟값을 향하는 것은 −∇f를 그린 것).</li><li><b>경사 하강</b>: 최소화이므로 기울기의 <b>반대</b> 방향으로 한 발:<div class='formula'>x ← x − α · ∇f(x)</div>α(보폭, 학습률)가 크면 최솟값을 지나쳐 발산하고, 작으면 느립니다.</li><li><b>뉴턴-랩슨</b>: 보폭을 하나의 숫자 α가 아니라 <b>헤시안</b>(2차 미분을 모은 행렬 H, 곡면이 얼마나 휘었는지)의 역행렬로 정합니다. 곡률까지 보므로 볼록 함수에서는 훨씬 빨리 수렴하지만(2차 함수면 한 번에), k차원에서 k × k 행렬을 뒤집어야 해서 k가 크면(신경망은 수백만) 비쌉니다.</li></ul>둘 다 '내리막으로만' 가므로 비볼록 공간에서는 지역 최솟값에 갇힙니다. 그래서 담금질 모사(무작위성)나 <b>모멘텀</b>(이전 이동 방향을 관성처럼 이어 가서 작은 골짜기를 지나침) 같은 장치를 더합니다."
 },
 "4-2-05": {
  "ko": "예 1: 변덕스러운 진공청소기 세계",
  "x": "예 1, <b>변덕스러운(erratic) 진공청소기 세계</b>. 이동(Left/Right)은 결정적이지만 Suck이 변덕스럽습니다:<ul><li>(a) 더러운 칸에서 Suck → 그 칸은 확실히 청소되고, <b>가끔 옆 칸까지</b> 청소됨. 그래서 상태 1(둘 다 더러움, 왼쪽)에서 Suck → {5(왼쪽만 깨끗), 7(둘 다 깨끗)}.</li><li>(b) 깨끗한 칸에서 Suck → <b>가끔 먼지를 떨어뜨림</b>(상태가 나빠질 수도).</li></ul>결정적 세계의 해는 [Suck, Right, Suck]이었습니다(빨간 글씨). 변덕스러운 세계에서는 첫 Suck 뒤에 상태가 5일 수도 7일 수도 있으므로, 다음 행동이 갈립니다:<div class='formula'>[Suck, <b>if</b> State = 5 <b>then</b> [Right, Suck] <b>else</b> []]</div>\"일단 Suck. 결과가 5(오른쪽이 아직 더러움)면 Right, Suck. 7(둘 다 깨끗)이면 끝.\" 해가 리스트가 아니라 <b>if-then-else가 있는 트리</b>가 되었습니다 — '계획은 프로그램'이 되는 첫 신호입니다. 06쪽 그림의 주황 화살표가 Suck의 두 가지 결과(1 → 5, 1 → 7)입니다."
 },
 "4-2-07": {
  "ko": "AND-OR 탐색 트리",
  "x": "비결정성을 트리로 그리는 방법, <b>AND-OR 트리</b>입니다. 노드가 두 종류입니다.<ul><li><b>OR 노드</b>(네모, 상태): <b>내가</b> 행동을 고릅니다. 여러 행동 중 <b>하나만</b> 성공하면 됩니다 — 그래서 OR.</li><li><b>AND 노드</b>(동그라미, 행동의 결과): <b>환경이</b> 결과를 고릅니다. 어느 결과가 나와도 대비해야 하므로 <b>모든</b> 가지가 성공해야 합니다 — 그래서 AND. 그림에서 가지들을 묶은 호(arc)가 AND 표시입니다.</li></ul>그림: 상태 1(OR)에서 Suck을 고르면 AND 노드로 가고, 거기서 환경이 7(GOAL) 또는 5를 고릅니다. 둘 다 처리해야 하므로 5에서 다시 OR: Suck(→ {5, 1}, 둘 다 LOOP) 또는 Right(→ 6) → Suck(→ 8 GOAL) 또는 Left(→ 5 LOOP). 3장의 트리는 OR 노드만 있었고 해가 '경로 하나'였지만, 여기서는 해가 <b>부분 트리(subtree)</b> — OR에서는 가지 하나, AND에서는 모든 가지를 포함하고 잎이 전부 GOAL인 것 — 입니다."
 },
 "4-2-08": {
  "ko": "AND-OR 트리 탐색하기",
  "x": "AND-OR 트리에서 해(부분 트리)를 찾는 방법입니다. 깊이 우선으로:<ul><li><b>OR 노드</b>: 행동을 하나씩 시도. 하나라도 성공하면 그 행동을 택하고 성공.</li><li><b>AND 노드</b>: 모든 결과에 대해 재귀. 하나라도 실패하면 이 AND는 실패(그러면 OR로 돌아가 다른 행동 시도).</li><li><b>순환 검사</b>: 현재 경로에 이미 있는 상태가 다시 나오면 failure. 그림의 LOOP 잎들이 이것입니다(5에서 Suck → 5나 1로 돌아감). 없으면 무한히 깊어집니다.</li><li>잎이 전부 GOAL인 부분 트리를 처음 찾으면 멈춤.</li></ul>그림의 빨간 화살표가 찾은 해: 1 –Suck→ {7 GOAL, 5 –Right→ 6 –Suck→ 8 GOAL}. 이것을 읽으면 조건부 계획 [Suck, if State = 5 then [Right, Suck] else []]입니다. (OR에서는 고른 행동 하나를 쓰고, AND에서는 결과마다 if로 분기.)"
 },
 "4-2-11": {
  "ko": "예 2: 미끄러운 세계와 순환 해",
  "x": "예 2, <b>미끄러운(slippery) 진공청소기 세계</b>. 이번엔 Suck은 정상인데 <b>이동이 가끔 실패</b>해 제자리에 머뭅니다: Results(1, Right) = {1, 2}.<br>문제: 상태 1에서 Suck → 5, 5에서 Right → {5, 6}. 결과가 5면 또 Right → {5, 6}, … 어떤 유한한 트리를 그려도 '계속 5에 머무는' 가지가 남고, 그 가지는 현재 경로에 5가 다시 나오는 순환입니다. 08쪽의 알고리즘은 순환을 failure로 처리하므로 <b>해를 못 찾습니다</b>. 11쪽 그림의 5 → Right → (5로 돌아가는 화살표)가 그 순환입니다.<br>하지만 상식적으로 해는 있습니다: \"<b>될 때까지 Right를 반복</b>\".<div class='formula'>[Suck, <b>while</b> State = 5 <b>do</b> Right, Suck]</div>이것이 <b>순환 해(cyclic solution)</b>입니다. 매번 실패할 확률이 1보다 작다면 영원히 실패할 확률은 0이므로 언젠가는 성공합니다. 이런 해를 찾으려면 알고리즘을 바꿔 '같은 상태로 돌아오는 것'을 failure가 아니라 '그 상태의 계획을 다시 쓴다(루프)'로 처리해야 합니다. 결론: 계획에는 분기(if)만이 아니라 <b>반복(while)</b>도 필요하다 → <b>계획 = 프로그램</b>."
 },
 "4-3-04": {
  "ko": "행동이 믿음 상태를 좁힌다",
  "x": "관찰이 없어도 <b>행동 자체가 정보를 줍니다</b>. 결정적이지만 관찰 불가능한 진공청소기 세계에서, 처음엔 위치도 먼지도 모르니 믿음 상태 = {1, …, 8} 전부. 세 슬라이드를 따라가면:<div class='tw'><table><tr><th>행동</th><th>믿음 상태</th><th>왜</th></tr><tr><td>(시작)</td><td>{1,2,3,4,5,6,7,8}</td><td>아무것도 모름</td></tr><tr><td>Right</td><td>{2,4,6,8}</td><td>왼쪽에 있던 상태(1,3,5,7)는 오른쪽으로 이동해 2,4,6,8이 됨. 오른쪽에 있던 상태는 벽에 막혀 그대로. → '내가 오른쪽에 있다'는 확정</td></tr><tr><td>Suck</td><td>{4,8}</td><td>오른쪽 칸이 청소됨 → 2→4, 6→8. '오른쪽 칸은 깨끗'이 확정</td></tr><tr><td>Left</td><td>{3,7}</td><td>왼쪽으로 이동. '내가 왼쪽에 있다' 확정</td></tr><tr><td>Suck</td><td>{7}</td><td>왼쪽 칸 청소 → 3→7. 둘 다 깨끗 = 목표!</td></tr></table></div>그림의 빨간 X가 사라진 가능성입니다. 어디서 시작했든 [Right, Suck, Left, Suck] 뒤에는 반드시 상태 7이므로, 이 <b>순열</b>이 해입니다. 관찰이 없으니 if가 들어갈 자리가 없고, 그래서 조건부 계획이 아니라 단순 순열로 충분합니다."
 },
 "4-3-07": {
  "ko": "도달 가능한 믿음 상태 공간",
  "x": "교재 그림 4.14, 무감각 진공청소기 세계의 <b>믿음 상태 공간</b>입니다. 각 네모 상자가 믿음 상태(그 안의 작은 그림들이 가능한 실제 상태들)이고, 화살표 L/R/S가 행동입니다. 맨 위 가운데가 초기 믿음 상태(8개 전부), 아래 파란 상자 안의 {7}과 {8}이 목표 믿음 상태입니다(둘 다 목표 상태만 담은 것). 초기에서 R → S → L → S로 따라가면 {7}에 도착합니다.<br>크기 문제: 8개 상태의 부분집합은 2<sup>8</sup> = <b>256</b>개라서 이론상 믿음 상태 공간은 원래 공간보다 훨씬 큽니다. 일반적으로 상태가 N개면 2<sup>N</sup>. 하지만 실제로 행동으로 <b>도달 가능한</b> 믿음 상태는 그림의 <b>12개</b>뿐입니다. 그래서 256개를 다 만들지 않고, 초기 믿음 상태에서 출발해 도달 가능한 것만 탐색합니다(3장 탐색이 상태 공간을 다 만들지 않고 필요한 만큼만 만들듯이)."
 },
 "4-3-10": {
  "ko": "관찰 활용: 예측과 갱신",
  "x": "부분 관찰에서 믿음 상태를 유지하는 두 단계입니다.<ol><li><b>예측(Predict)</b>: 행동 a를 하면 믿음 상태가 어떻게 되나. b의 각 상태에 a를 적용한 결과를 모읍니다.<div class='formula'>b̂ = PREDICT(b, a) = {RESULT(s, a) : s ∈ b}</div>행동이 비결정적이면 가능성이 <b>늘어나고</b>, 결정적이면 04쪽처럼 줄어들 수도 있습니다.</li><li><b>갱신(Update)</b>: 관찰 o를 받으면, b̂ 중에서 '그 관찰이 나올 수 있는 상태'만 남깁니다.<div class='formula'>b<sub>o</sub> = UPDATE(b̂, o) = {s ∈ b̂ : PERCEPT(s) = o}</div>관찰과 모순되는 가능성이 쳐내지므로 믿음 상태가 <b>줄어듭니다</b>.</li></ol>합치면 <b>b ← UPDATE(PREDICT(b, a), o)</b>. 에이전트는 '행동하고 → 그 결과를 본다'는 순서이므로 항상 예측이 먼저, 갱신이 다음입니다(그림의 보라·파랑 화살표 순환). 이 두 단계 순환이 14쪽의 모니터링/필터링이고, 확률을 붙이면 칼만 필터·베이즈 필터가 됩니다."
 },
 "4-3-11": {
  "ko": "예: 국소 감지 진공 세계",
  "x": "예측/갱신의 숫자 예, <b>국소 감지(local-sensing) 진공청소기 세계</b>. 에이전트는 자기가 있는 칸의 위치(A/B)와 더러운지만 봅니다. 옆 칸은 못 봅니다.<ol><li>현재 b = {1, 3}: 왼쪽 A칸에 있고 A는 더럽다(관찰로 앎). B는 더러울 수도(1) 깨끗할 수도(3) 있음.</li><li><b>예측</b> Right: 1 → 2, 3 → 4. b̂ = {2, 4}. 둘 다 '오른쪽 칸에 있음'이지만 B가 더러운지는 아직 모름.</li><li><b>관찰</b> [B, Dirty]: \"B칸에 있고, 더럽다\".</li><li><b>갱신</b>: {2, 4} 중 PERCEPT(s) = [B, Dirty]인 것은 2뿐(4는 B가 깨끗하므로 [B, Clean]이 나왔을 것). b = {2}.</li></ol>그림의 빨간 X가 탈락한 4입니다. 두 가능성이 하나로 붕괴했습니다. 만약 관찰이 [B, Clean]이었다면 {4}가 됐을 것이고 — 이렇게 관찰마다 결과가 갈리기 때문에 다음 쪽의 AND-OR 트리가 필요합니다."
 },
 "4-3-13": {
  "ko": "부분 관찰 문제 풀기",
  "x": "부분 관찰 문제의 해법 = 4-2의 AND-OR 탐색을 <b>믿음 상태 위에서</b> 돌리는 것입니다. 달라지는 점은 AND 가지의 의미뿐입니다:<ul><li>4-2: AND 가지 = 행동의 비결정적 <b>결과</b>들(환경이 고름).</li><li>4-3: AND 가지 = 행동 뒤 받을 수 있는 <b>관찰</b>들(역시 환경이 고름). 관찰마다 갱신된 믿음 상태가 다르므로, 관찰별로 계획을 준비해야 합니다.</li></ul>12쪽 그림: 초기 믿음 상태 {1, 3}(A칸, A 더러움, B는 모름). OR 노드에서 두 행동:<ul><li><b>Suck</b> → 예측 {5, 7} → 가능한 관찰은 [A, Clean] 하나뿐(두 상태 모두 A가 깨끗) → AND 가지 하나, 믿음 상태 {5, 7}.</li><li><b>Right</b> → 예측 {2, 4} → 관찰이 [B, Dirty]면 {2}, [B, Clean]이면 {4} → AND 가지 둘.</li></ul>13쪽: 루트에서 Suck을 택해 계획이 [Suck, …]으로 시작. 그다음 {5, 7}에서 Right → 예측 {6, 8} → 관찰 [B, Dirty]면 {6}에서 Suck → {8}(목표), [B, Clean]이면 {8}(목표). 완성된 계획: <b>[Suck, Right, if Bstate = Dirty then Suck else []]</b>. 4-2 05쪽의 변덕스러운 세계 해와 모양이 같은 조건부 계획인데, 이번엔 분기 조건이 '결과 상태'가 아니라 '관찰'입니다."
 },
 "4-4-03": {
  "ko": "온라인 탐색",
  "x": "<b>온라인 탐색(online search)</b>: 머릿속으로 예측할 수 없으니, <b>실제로 한 행동 해 보고 결과를 눈으로 확인</b>합니다. 4-3의 '예측 → 갱신' 순환이 '<b>행동 → 관찰</b>' 순환으로 바뀝니다(그림의 Act, Observe, Act, Observe…). 모르는 지도를 직접 걸어 다니며 그리는 셈입니다. 유용한 세 경우:<ul><li><b>모르는 환경</b>: RESULT(s, a)를 모르니 해 봐야 압니다. 탐험(exploration) 문제.</li><li><b>실시간 문제</b>: 오프라인은 계획 전체를 계산하는 동안 아무것도 못 하는데(그림: \"nothing happens, and it costs you\"), 온라인은 조금 생각하고 바로 움직이고 반복합니다. 체스 시계가 돌아가는 상황.</li><li><b>비결정적 영역</b>: 오프라인 AND-OR 탐색은 일어날 수 있는 <b>모든</b> 결과에 대비해 트리를 키우지만(크기가 n<sup>d</sup>로 폭발), 온라인은 <b>실제로 일어난</b> 결과 하나만 처리하면 됩니다.</li></ul>대가: 되돌리기 어려운 행동(절벽에서 떨어지기)을 '해 보고' 알게 될 수 있고, 오프라인처럼 최적 경로를 보장하기 어렵습니다."
 },
 "4-4-04": {
  "ko": "구현: 온라인 DFS 에이전트",
  "x": "온라인 DFS 에이전트. 설정은 결정적·완전 관찰(지금 어느 상태인지는 보임)이지만 <b>전이 함수만 모릅니다</b>. 전략은 '해 보고 배우는 DFS': 안 해 본 행동을 해 보고, 결과를 표에 적고, 막히면 되돌아갑니다. 함수는 매 걸음마다 호출되며 '현재 지각 s′'를 받아 '다음 행동'을 돌려줍니다. 기억하는 것 네 가지:<div class='tw'><table><tr><th>변수</th><th>뜻</th><th>역할</th></tr><tr><td>s, a</td><td>직전 상태와 행동</td><td>방금 한 전이를 기록하려고</td></tr><tr><td>result[s, a]</td><td>(s에서 a를 하면) → s′</td><td><b>학습한 전이 함수</b></td></tr><tr><td>untried[s]</td><td>s에서 아직 안 해 본 행동들</td><td><b>프런티어</b> 역할</td></tr><tr><td>unbacktracked[s]</td><td>s로 들어온 이전 상태들</td><td>되돌아갈 곳(스택)</td></tr></table></div>코드 흐름: ① 목표면 stop. ② 처음 보는 상태면 untried를 채움. ③ 직전 전이 result[s, a] ← s′를 기록하고, s′의 unbacktracked 앞에 s를 넣음. ④ 안 해 본 행동이 남았으면 하나 꺼내 실행. 없으면(막다른 곳) unbacktracked에서 이전 상태를 꺼내 <b>그리로 돌아가는 행동</b>을 고름(result 표에서 s′ –b→ 이전 상태인 b를 찾음). 그것도 없으면 stop(다 뒤짐).<br>오프라인 DFS와의 결정적 차이: 백트래킹이 '포인터 이동'이 아니라 <b>실제로 걸어서 돌아가는 것</b>입니다. 그래서 되돌아갈 행동(역행동)이 존재해야 하고, 한 번 간 길은 두 번 걷게 됩니다."
 },
 "4-4-07": {
  "ko": "탐험 추적표",
  "x": "위 표는 06쪽의 세 걸음 요약이고, 아래는 <b>백트래킹</b>이 일어나는 경우입니다 — 목표가 없는 같은 격자라고 하면:<ol><li>A → C → D까지는 같음. D는 목표가 아니므로 untried[D] = [Up, Left]를 하나씩 해 봄(D에서 Up → B, Left → C 등을 배움). 다 해 보면 untried[D]가 빔 = <b>막다른 곳</b>.</li><li>unbacktracked[D]에서 C를 꺼냄. result 표에서 D –?→ C인 행동(Left)을 찾아 <b>실제로 C로 돌아감</b>.</li><li>C에 오니 untried[C]에 아직 [Up]이 남아 있음 → Up을 해 봄 → A. result[C, Up] = A 기록.</li><li>A에 오니 untried[A]에 [Right]가 남음 → Right → B. result[A, Right] = B. …</li></ol>이렇게 <b>탐험 → 막다른 곳 → 되돌아가기 → 새 경로 탐험</b>을 반복하면, 유한하고 '안전하게 탐험 가능한'(모든 행동을 되돌릴 수 있는) 환경에서는 결국 모든 상태를 방문하고 result 표에 전체 지도가 완성됩니다. 그 뒤에는 오프라인 탐색으로 최적 경로를 찾을 수 있습니다."
 }
};

const QUESTIONS = {
 "4-1-03": {
  "id": "4-1-03",
  "s": "4-1",
  "t": "mc",
  "q": "On the state-space landscape, which statements are correct?",
  "k": "상태 공간 지형에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "The objective function is treated as elevation (height).",
    "목적 함수를 높이(고도)로 본다.",
    1,
    "맞습니다. 상태 공간 지형에서 가로축은 상태들을 한 줄로 늘어놓은 것이고 세로축이 목적 함수 값입니다. 값이 클수록 높은 곳이어서 오르막이 곧 개선입니다."
   ],
   [
    "The goal of local search is the global maximum.",
    "지역 탐색의 목표는 전역 최댓값이다.",
    1,
    "맞습니다. 가장 높은 봉우리가 전역 최댓값이고 언덕 오르기는 그쪽으로 오르는 탐색입니다. 가까운 지역 최댓값에서 멈추면 이 목표를 이루지 못한 것입니다."
   ],
   [
    "A local maximum is higher than its neighbors but lower than the global maximum.",
    "지역 최댓값은 이웃보다 높지만 전역 최댓값보다는 낮다.",
    1,
    "맞습니다. 지역 최댓값에서는 모든 이웃이 더 낮아서 오르막만 따라가는 탐색이 멈춥니다. 슬라이드 그림에서 주변보다는 높지만 가장 높은 봉우리에는 못 미치는 작은 봉우리가 이것입니다."
   ],
   [
    "A plateau is not always a dead end: on a shoulder, further progress is still possible.",
    "고원이 언제나 막다른 곳인 것은 아니다. 어깨(shoulder)에서는 아직 나아갈 수 있다.",
    1,
    "맞습니다. 고원 중 출구 없는 평평한 지역 최댓값은 막다른 곳이지만, 어깨는 더 갈 수 있는 평평한 구역입니다."
   ],
   [
    "One way to escape a local maximum is to restart hill climbing from a random state.",
    "지역 최댓값을 벗어나는 한 방법은 임의 상태에서 다시 오르는 것이다.",
    1,
    "맞습니다(random restart)."
   ]
  ],
  "e": "지형 비유에서 global maximum이 목표이고, local maximum·ridge·plateau는 갇히기 쉬운 함정입니다. plateau 중 shoulder는 빠져나갈 수 있습니다.",
  "c": "c3"
 },
 "4-1-04": {
  "id": "4-1-04",
  "s": "4-1",
  "t": "mc",
  "q": "Which statements about hill-climbing search are correct?",
  "k": "언덕 오르기 탐색에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "It repeatedly moves to the best neighboring state and quits when no neighbor is better.",
    "가장 좋은 이웃으로 반복 이동하고, 더 나은 이웃이 없으면 멈춘다.",
    1,
    "맞습니다. 슬라이드의 규칙은 아무 데서나 시작하고, 가장 좋은 이웃으로 한 발 옮기고, 더 좋은 이웃이 없으면 끝내는 세 줄입니다. 멈춘 자리가 전역 최댓값이라는 보장은 없습니다."
   ],
   [
    "It looks several moves ahead before choosing a neighbor.",
    "이웃을 고르기 전에 몇 수 앞을 내다본다.",
    0,
    "틀렸습니다. 탐욕적입니다 — 목적 함수만 보고 앞을 내다보지 않습니다."
   ],
   [
    "It keeps a frontier of unexpanded nodes like best-first search.",
    "최선 우선처럼 미확장 노드의 프런티어를 유지한다.",
    0,
    "틀렸습니다. 프런티어가 없고 현재 상태만 유지합니다."
   ],
   [
    "It is complete and optimal.",
    "완전하고 최적이다.",
    0,
    "틀렸습니다. 지역 최댓값·능선·고원에 갇힐 수 있어 둘 다 아닙니다."
   ],
   [
    "It can get stuck at a local maximum, a ridge, or a plateau.",
    "지역 최댓값·능선·고원에 갇힐 수 있다.",
    1,
    "맞습니다. 모든 이웃이 더 낮은 지역 최댓값, 지역 최댓값이 줄지어 선 능선, 평평해서 오르막 출구가 없는 고원에서 멈춥니다. 슬라이드는 언덕 오르기가 완전하지도 최적이지도 않다고 정리합니다."
   ]
  ],
  "e": "언덕 오르기는 앞을 안 보는 탐욕적 지역 탐색이라 가까운 봉우리까지만 갑니다. 완전하지도 최적이지도 않습니다.",
  "c": "c4"
 },
 "4-1-06": {
  "id": "4-1-06",
  "s": "4-1",
  "t": "mc",
  "q": "Which statements about simulated annealing are correct?",
  "k": "담금질 모사에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "A bad move is accepted with probability exp(-ΔE / T).",
    "나쁜 이동은 확률 exp(-ΔE / T)로 수용된다.",
    1,
    "맞습니다. ΔE가 클수록, 곧 많이 나빠질수록 확률이 작아지고 T가 클수록 커집니다. ΔE = 10일 때 T = 100이면 약 0.90, T = 10이면 약 0.37, T = 1이면 약 0.00005입니다."
   ],
   [
    "The temperature T is raised over time, so bad moves are accepted more often as the search goes on.",
    "온도 T를 시간에 따라 높여, 진행될수록 나쁜 이동을 더 자주 받아들인다.",
    0,
    "틀렸습니다. 온도는 지수적 냉각 T(t) = T0 × a^t처럼 일정에 따라 낮춥니다. T가 작아지면 같은 손해도 받아들일 확률이 낮아져 후반에는 사실상 오르막만 갑니다."
   ],
   [
    "Accepting some bad moves lets the search climb out of a local optimum.",
    "나쁜 이동을 일부 받아들이면 지역 최적을 벗어날 수 있다.",
    1,
    "맞습니다. 언덕 오르기는 내리막을 절대 가지 않아서 지역 최댓값에 갇힙니다. 담금질 모사는 나쁜 이동을 가끔 받아 작은 봉우리에서 내려왔다가 옆의 더 큰 봉우리로 넘어갈 수 있습니다."
   ],
   [
    "At a high temperature almost every bad move is rejected, so the search behaves like hill climbing.",
    "높은 온도에서는 나쁜 이동을 거의 다 거절해서 언덕 오르기처럼 움직인다.",
    0,
    "틀렸습니다. T가 크면 exp(-ΔE / T)가 1에 가까워 나쁜 이동도 거의 다 받아들입니다. 언덕 오르기처럼 되는 것은 T가 0에 가까워진 후반입니다."
   ],
   [
    "If the temperature falls slowly enough, it finds the global optimum (though usually too slowly in practice).",
    "온도가 충분히 천천히 내려가면 전역 최적을 찾는다(실무에선 보통 너무 느림).",
    1,
    "맞습니다. 고전 일정 T0/log(1 + t)처럼 충분히 느리게 식히면 전역 최적에 수렴한다는 이론이 있습니다. 다만 그 충분히 느린 속도가 실용적이지 않을 만큼 오래 걸려서, 냉각 일정은 보통 실험으로 정합니다."
   ]
  ],
  "e": "담금질 모사는 '나쁜 이동도 가끔 허용'해 봉우리를 넘고, 온도를 낮춰 점점 보수적으로 만듭니다. 이론적 전역 최적 보장은 실용적이지 않을 만큼 느립니다.",
  "c": "c6"
 },
 "4-1-07": {
  "id": "4-1-07",
  "s": "4-1",
  "t": "mc",
  "q": "Which statements about local beam search and genetic algorithms are correct?",
  "k": "지역 빔 탐색과 유전 알고리즘에 대해 옳은 것을 모두 고르시오.",
  "o": [
   [
    "Local beam search keeps k states in parallel and keeps the best k of all their successors each step.",
    "지역 빔 탐색은 k개 상태를 병렬로 유지하고, 매 단계 모든 후속 중 best k를 남긴다.",
    1,
    "맞습니다. k를 빔 폭이라 부르고, 무작위로 고른 k개 상태 각각의 후속을 전부 만들어 한데 모읍니다. 그중 값이 가장 좋은 k개만 다음 단계로 넘깁니다."
   ],
   [
    "Local beam search shares information across the k states, unlike k independent random restarts.",
    "k개의 독립 재시작과 달리 지역 빔 탐색은 k개 상태가 정보를 공유한다.",
    1,
    "맞습니다. 독립 재시작 k번은 탐색들이 서로 모르고 따로 돌아갑니다. 빔 탐색은 k개 상태의 후속을 한데 모아 비교하므로 가망 없는 상태의 후속은 버려지고 유망한 상태의 후속이 여러 개 살아남습니다."
   ],
   [
    "A genetic algorithm uses reproduction, crossover, and mutation over a population.",
    "유전 알고리즘은 개체군에 재생산·교차·돌연변이를 쓴다.",
    1,
    "맞습니다. 8-퀸 예에서 개체는 각 열 퀸의 행 번호를 적은 8자리 문자열입니다. 적합도에 비례한 확률로 부모를 뽑아 재생산하고, 교차로 자식을 만든 뒤 작은 확률로 한 자리를 바꾸는 돌연변이를 더합니다."
   ],
   [
    "If the beam width k is too small, local beam search approaches exhaustive search.",
    "빔 폭 k가 너무 작으면 완전 탐색에 가까워진다.",
    0,
    "틀렸습니다. k가 너무 작으면 지역 최적으로 붕괴하고, 너무 크면 완전 탐색에 가까워집니다."
   ],
   [
    "In a genetic algorithm, crossover recombines two parents at a random point.",
    "유전 알고리즘에서 교차는 두 부모를 임의 지점에서 재조합한다.",
    1,
    "맞습니다. 슬라이드 예에서 327|52411과 247|48552를 세 번째 자리 뒤에서 잘라 앞뒤를 바꾸면 32748552와 24752411이 나옵니다. 각 부모의 좋은 부분이 통째로 자식에게 전해집니다."
   ]
  ],
  "e": "지역 빔 탐색은 k개를 '함께' 돌리며 정보를 공유합니다. 유전 알고리즘은 상태를 쪼개 재조합(crossover)하고 변이(mutation)를 줍니다.",
  "c": "c7"
 },
 "4-1-08": {
  "id": "4-1-08",
  "s": "4-1",
  "t": "mc",
  "q": "Which statements about local search in continuous spaces are correct?",
  "k": "연속 공간에서의 지역 탐색에 대해 옳은 것을 모두 고르시오.",
  "o": [
   [
    "In a continuous space the state is a vector of real numbers, so there is no finite list of successors.",
    "연속 공간에서 상태는 실수 벡터라 유한한 후속 목록이 없다.",
    1,
    "맞습니다. 공항 입지 예에서 상태는 공항 3곳의 좌표인 실수 6개입니다. 실수는 아무리 조금 움직여도 이웃이 무한히 많아서, 이웃을 전부 만들어 가장 좋은 것을 고르는 언덕 오르기를 그대로 쓸 수 없습니다."
   ],
   [
    "Discretization with a smaller grid spacing δ makes the search both more precise and cheaper.",
    "이산화에서 격자 간격 δ를 줄이면 더 정밀해지고 비용도 줄어든다.",
    0,
    "틀렸습니다. δ를 줄이면 정밀해지는 대신 칸이 폭발합니다. 2차원에서 δ를 절반으로 줄이면 칸이 4배가 됩니다."
   ],
   [
    "To minimize f, gradient descent updates the state by x ← x + α∇f(x).",
    "f를 최소화할 때 경사 하강은 x ← x + α∇f(x)로 상태를 갱신한다.",
    0,
    "틀렸습니다. ∇f(x)는 f가 가장 가파르게 증가하는 방향이라 최소화에서는 반대로 x ← x − α∇f(x)로 갑니다. f(x) = x², α = 0.1, x = 10에서 시작하면 10, 8, 6.4로 줄어듭니다."
   ],
   [
    "In a non-convex space, gradient descent and Newton-Raphson can get trapped in a local optimum.",
    "비볼록 공간에서 경사 하강과 뉴턴-랩슨은 지역 최적에 갇힐 수 있다.",
    1,
    "맞습니다. 담금질·모멘텀 같은 장치로 탈출합니다."
   ],
   [
    "Newton-Raphson uses the same fixed step size α as gradient descent and ignores curvature.",
    "뉴턴-랩슨은 경사 하강과 같은 고정 보폭 α를 쓰고 곡률은 보지 않는다.",
    0,
    "틀렸습니다. 뉴턴-랩슨은 헤시안 역행렬을 보폭으로 써서 곡면이 얼마나 휘었는지까지 봅니다. 그래서 k차원이면 k × k 행렬을 뒤집어야 하고 k가 크면 비쌉니다."
   ]
  ],
  "e": "연속 공간은 이웃이 무한하므로 '이산화' 또는 '기울기(경사)'로 다룹니다. 비볼록이면 경사법도 지역 최적에 갇힙니다.",
  "c": "c8"
 },
 "4-2-03": {
  "id": "4-2-03",
  "s": "4-2",
  "t": "mc",
  "q": "Which statements about AND-OR search trees are correct?",
  "k": "AND-OR 탐색 트리에 대해 옳은 것을 모두 고르시오.",
  "o": [
   [
    "At an OR node the agent chooses one action among several.",
    "OR 노드에서 agent는 여러 행동 중 하나를 고른다.",
    1,
    "맞습니다. OR 노드는 상태이고 여러 행동 중 하나만 성공하면 되기 때문에 OR입니다. 3장의 트리는 OR 노드만 있었고 해가 경로 하나였습니다."
   ],
   [
    "At an AND node the environment chooses, and every possible outcome must be handled.",
    "AND 노드에서는 환경이 고르며, 가능한 모든 결과를 처리해야 한다.",
    1,
    "맞습니다. 어느 결과가 나와도 대비해야 하므로 모든 가지가 성공해야 해서 AND입니다. 상태 1에서 Suck을 고르면 환경이 5나 7을 고르므로 두 상태 모두의 계획이 필요합니다."
   ],
   [
    "A solution is not a single path but a subtree (a conditional plan).",
    "해는 단일 경로가 아니라 부분 트리(조건부 계획)다.",
    1,
    "맞습니다. 3장의 해(경로)와 다른 점입니다."
   ],
   [
    "A solution chooses one action at every OR node and covers every outcome at every AND node, ending with leaves that are all goals.",
    "해는 모든 OR에서 행동 하나를 고르고 모든 AND에서 모든 결과를 포괄하며, 잎이 전부 목표다.",
    1,
    "맞습니다. 해는 3장처럼 경로 하나가 아니라 부분 트리입니다. 예로 1에서 Suck 뒤 7은 목표이고, 5는 Right, Suck으로 8에 가는 분기를 담은 트리가 해입니다."
   ],
   [
    "IS-CYCLE returns failure when a state repeats on the current path.",
    "현재 경로에 상태가 재등장하면 IS-CYCLE이 실패를 반환한다.",
    1,
    "맞습니다. 5에서 Suck하면 {5, 1}이 되는데 둘 다 현재 경로에 이미 있어서 순환으로 보고 fail을 반환합니다. 이 검사가 없으면 트리가 무한히 깊어집니다."
   ]
  ],
  "e": "OR=내가 선택(하나면 충분), AND=환경이 선택(모두 대비). 해는 경로가 아니라 부분 트리이고, 순환은 IS-CYCLE로 막습니다.",
  "c": "c18"
 },
 "4-2-04": {
  "id": "4-2-04",
  "s": "4-2",
  "t": "mc",
  "q": "Which statements about the erratic and slippery vacuum worlds are correct?",
  "k": "변덕스러운/미끄러운 진공 세계에 대해 옳은 것을 모두 고르시오.",
  "o": [
   [
    "In the erratic world, Suck from state 1 can lead to two states, so a conditional plan is needed.",
    "변덕스러운 세계에서 상태 1의 Suck은 두 상태로 갈 수 있어 조건부 계획이 필요하다.",
    1,
    "맞습니다. Suck이 가끔 옆 칸까지 청소해서 Results(1, Suck) = {5, 7}입니다. 그래서 해는 [Suck, State = 5이면 [Right, Suck], 아니면 []]처럼 if-then-else가 들어간 트리가 됩니다."
   ],
   [
    "In the slippery world, a movement action sometimes fails and the agent stays put.",
    "미끄러운 세계에서 이동 행동은 가끔 실패해 제자리에 머문다.",
    1,
    "맞습니다. 이때 Results(1, Right) = {1, 2}라서 Right를 해도 상태 1에 남을 수 있습니다. 순환을 failure로 보는 AND-OR 탐색은 이 세계에서 비순환 해를 찾지 못합니다."
   ],
   [
    "In the slippery world, basic AND-OR search finds an acyclic solution from state 1.",
    "미끄러운 세계에서 기본 AND-OR 탐색은 상태 1에서 출발하는 비순환 해를 찾는다.",
    0,
    "틀렸습니다. 이동이 실패하면 같은 상태로 돌아오는데 기본 AND-OR 탐색은 IS-CYCLE 검사로 순환을 실패로 봅니다. 그래서 비순환 해를 찾지 못하고 실패를 반환합니다."
   ],
   [
    "A cyclic solution like [Suck, while State=5 do Right, Suck] can solve the slippery world.",
    "[Suck, State=5인 동안 Right, Suck] 같은 순환 해가 미끄러운 세계를 풀 수 있다.",
    1,
    "맞습니다. 이동이 성공할 때까지 Right를 반복하면 됩니다. 매번 실패할 확률이 1보다 작다면 영원히 실패할 확률은 0이어서 언젠가 성공합니다. 그래서 계획에 분기뿐 아니라 반복이 들어가고 계획은 리스트보다 프로그램에 가깝습니다."
   ],
   [
    "Because of this, a plan is better thought of as a fixed list of actions than as a program.",
    "그래서 계획은 프로그램보다 고정된 행동 리스트로 보는 것이 낫다.",
    0,
    "틀렸습니다. 변덕스러운 세계에는 분기(if), 미끄러운 세계에는 반복(while)이 들어가야 해서 계획은 리스트보다 프로그램에 가깝습니다."
   ]
  ],
  "e": "변덕스러운 세계는 분기(if)가, 미끄러운 세계는 반복(while)이 필요합니다. 그래서 '계획 = 프로그램'입니다.",
  "c": "c19",
  "ref": [
   "4-2-05",
   "4-2-10"
  ]
 },
 "4-3-02": {
  "id": "4-3-02",
  "s": "4-3",
  "t": "mc",
  "q": "Which statements about belief states and narrowing them are correct?",
  "k": "믿음 상태와 그 좁히기에 대해 옳은 것을 모두 고르시오.",
  "o": [
   [
    "Without observations, actions cannot reduce the number of possible states in the belief state.",
    "관찰이 없으면 행동으로는 믿음 상태의 가능한 상태 수를 줄일 수 없다.",
    0,
    "틀렸습니다. 관찰이 없어도 행동이 가능성을 줄입니다. 관찰 불가 진공 세계에서 처음 상태 8개가 Right 뒤 {2, 4, 6, 8}, Suck 뒤 {4, 8}로 줄어듭니다."
   ],
   [
    "In the unobservable vacuum world, after Right the belief state still contains all 8 states.",
    "관찰 불가 진공 세계에서 Right 뒤에도 믿음 상태에는 상태 8개가 모두 남는다.",
    0,
    "틀렸습니다. 왼쪽에 있던 상태 1, 3, 5, 7은 오른쪽으로 옮겨 2, 4, 6, 8이 되고 오른쪽에 있던 상태는 벽에 막혀 그대로입니다. 그래서 {2, 4, 6, 8} 네 개만 남습니다."
   ],
   [
    "The belief-state space of N states has size N², one belief state per pair of states.",
    "N개 상태의 믿음 상태 공간은 상태 쌍마다 하나씩이라 크기가 N²이다.",
    0,
    "틀렸습니다. 믿음 상태는 상태들의 부분집합이라 믿음 상태 공간은 멱집합이고 크기는 2^N입니다. 상태가 8개이면 2^8 = 256개입니다."
   ],
   [
    "All 2^N belief states are typically reachable by acting.",
    "2^N개의 믿음 상태가 보통 모두 행동으로 도달 가능하다.",
    0,
    "틀렸습니다. 실제 도달 가능한 것은 훨씬 적습니다(예: 256 중 12개)."
   ],
   [
    "The sequence [Right, Suck, Left, Suck] forces the vacuum world into a goal state whatever it started in.",
    "[Right, Suck, Left, Suck]는 어디서 시작하든 진공 세계를 목표로 몰아넣는다.",
    1,
    "맞습니다. Right 뒤 {2, 4, 6, 8}, Suck 뒤 {4, 8}, Left 뒤 {3, 7}, Suck 뒤 {7}로 줄어 모든 시작 상태가 상태 7에 모입니다. 상태 7은 두 칸이 모두 깨끗한 목표입니다."
   ]
  ],
  "e": "관찰이 없어도 행동 자체가 가능성을 좁혀, 믿음 상태를 목표 한 점으로 몰아넣는 순열이 해가 됩니다. 믿음 상태 공간은 2^N이지만 도달 가능한 것은 일부입니다.",
  "c": "c25",
  "ref": [
   "4-3-03",
   "4-3-05"
  ]
 },
 "4-3-03": {
  "id": "4-3-03",
  "s": "4-3",
  "t": "mc",
  "q": "Which statements about percepts and the predict/update cycle are correct?",
  "k": "지각과 예측/갱신 주기에 대해 옳은 것을 모두 고르시오.",
  "o": [
   [
    "Fully observable means Percept(s) = None; sensorless means Percept(s) = s.",
    "완전 관찰은 Percept(s)=None, 무감각은 Percept(s)=s이다.",
    0,
    "틀렸습니다. 반대입니다. 완전 관찰은 상태가 그대로 보이니 Percept(s) = s이고, 무감각은 아무것도 안 보이니 Percept(s) = None입니다."
   ],
   [
    "Predict removes the states that do not match the observation; update applies the action to get the next belief state.",
    "예측은 관찰과 맞지 않는 상태를 지우고, 갱신은 행동을 적용해 다음 믿음 상태를 얻는다.",
    0,
    "틀렸습니다. 둘이 바뀌었습니다. 예측은 b̂ = RESULT(b, a)로 행동의 결과 믿음 상태를 만들고, 갱신은 PERCEPT(s) = o인 상태만 남깁니다."
   ],
   [
    "Update always comes before predict.",
    "갱신이 항상 예측보다 먼저다.",
    0,
    "틀렸습니다. agent는 행동하고 나서 관찰하므로 predict가 먼저입니다."
   ],
   [
    "Keeping the belief state up to date while acting is called monitoring, filtering, or state estimation.",
    "행동하며 믿음 상태를 갱신하는 것을 monitoring/filtering/state estimation이라 한다.",
    1,
    "맞습니다. b ← Update(Predict(b, a), o)를 행동할 때마다 반복하며 지금 어디 있는지를 추정합니다. 상태가 많으면 정확한 집합을 계산할 시간이 없어서 근사로 대신하는 일이 많습니다."
   ],
   [
    "In partial observability, one observation does not always identify the state, because several states can produce the same observation.",
    "부분 관찰에서는 같은 관찰을 내는 상태가 여럿일 수 있어서, 관찰 하나가 언제나 상태를 특정하지는 않는다.",
    1,
    "맞습니다. 갱신은 PERCEPT(s)가 관찰과 같은 상태를 모두 남기므로, 믿음 상태에 여러 상태가 남을 수 있습니다."
   ]
  ],
  "e": "부분 관찰의 핵심 루프는 predict(전이 모델로 행동의 결과를 구함, 비결정적 행동이면 후보가 늘고 결정적이면 그대로이거나 줄어듦) 다음 update(관찰과 맞지 않는 상태를 쳐냄)이고, predict가 먼저입니다. 이 추적을 monitoring/filtering이라 합니다.",
  "c": "c26"
 },
 "4-4-01": {
  "id": "4-4-01",
  "s": "4-4",
  "t": "mc",
  "q": "Which statements contrasting offline and online search are correct?",
  "k": "오프라인 탐색과 온라인 탐색을 비교한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "Offline search builds its plan while acting, one step at a time.",
    "오프라인 탐색은 한 걸음씩 행동하면서 계획을 세운다.",
    0,
    "틀렸습니다. 오프라인 탐색은 행동하기 전에 상태 공간과 전이 모델로 계획을 세웁니다."
   ],
   [
    "In an unknown environment, offline search can still build a complete plan in advance.",
    "모르는 환경에서도 오프라인 탐색은 완전한 계획을 미리 세울 수 있다.",
    0,
    "틀렸습니다. 전이 함수를 모르면 결과를 예측할 수 없어 오프라인 탐색은 계획을 세울 수 없습니다."
   ],
   [
    "Online search plans the whole route before taking the first action.",
    "온라인 탐색은 첫 행동 전에 경로 전체를 계획한다.",
    0,
    "틀렸습니다. 온라인 탐색은 계획하지 않고 실제 세계를 한 번에 한 행동씩 탐색합니다."
   ],
   [
    "In online search, offline's predict and update become plan and replan.",
    "온라인 탐색에서 오프라인의 예측·갱신은 '계획·재계획'이 된다.",
    0,
    "틀렸습니다. 예측·갱신이 '행동(act)·관찰(observe)'로 바뀝니다."
   ],
   [
    "Online search is mainly useful when the environment is fully known in advance.",
    "온라인 탐색은 환경을 미리 완전히 알 때 주로 유용하다.",
    0,
    "틀렸습니다. 모르는 환경·실시간·비결정적 영역에서 유용합니다."
   ]
  ],
  "e": "전이 함수를 모르면 머릿속 예측이 불가능하므로, 온라인 탐색은 실제로 행동하고 관찰하며 진행합니다.",
  "c": "c34"
 },
 "4-4-02": {
  "id": "4-4-02",
  "s": "4-4",
  "t": "mc",
  "q": "Which statements about the online DFS agent are correct?",
  "k": "온라인 DFS 에이전트에 대해 옳은 것을 모두 고르시오.",
  "o": [
   [
    "Its setting is deterministic and fully observable, but result(s,a) is unknown.",
    "설정은 결정적·완전 관찰이지만 result(s,a)를 모른다.",
    1,
    "맞습니다. 지각이 곧 상태여서 지금 어디에 있는지는 보입니다. 모르는 것은 전이 함수뿐이라 지도 없는 미로나 처음 가는 건물처럼 행동해 봐야 결과를 압니다."
   ],
   [
    "It tries actions and records result(s,a) → s′, effectively learning the transition function.",
    "행동을 시도하고 result(s,a)→s′를 기록해 사실상 전이 함수를 학습한다.",
    1,
    "맞습니다. 에이전트는 s에서 a를 한 직후 새 지각 s′를 받아 result[s, a] ← s′로 표에 적습니다. 슬라이드의 2×2 예에서는 이 표의 두 줄이 에이전트가 배운 지도의 전부였습니다."
   ],
   [
    "untried[s] plays the role of the frontier.",
    "untried[s]가 프런티어 역할을 한다.",
    1,
    "맞습니다. untried[s]는 상태 s에서 아직 안 해 본 행동의 목록입니다. 처음 보는 상태에서 채워지고 하나씩 꺼내 쓰다 비면 막다른 곳이라 되돌아갑니다. 오프라인 탐색에서 프런티어가 하던 일입니다."
   ],
   [
    "When it reaches a dead end, it jumps straight back to an earlier state, as an offline search would.",
    "막다른 곳에 이르면 오프라인 탐색처럼 앞의 상태로 바로 건너간다.",
    0,
    "틀렸습니다. 온라인 에이전트는 순간이동을 못 해서 왔던 길을 따라 실제로 걸어서 되돌아갑니다. 오프라인 탐색은 머릿속 계산이라 프런티어의 어느 노드로든 바로 갈 수 있었습니다."
   ],
   [
    "It does not record where it came from, since backtracking is not part of the algorithm.",
    "되돌아가기가 알고리즘에 없으므로 어디서 왔는지 적어 두지 않는다.",
    0,
    "틀렸습니다. 되돌아가기(백트래킹)는 이 알고리즘의 한 부분입니다. 막다른 곳에서 되돌아가려면 어디서 왔는지 알아야 해서 unbacktracked에 앞 상태를 적어 둡니다."
   ]
  ],
  "e": "온라인 DFS는 전이를 모르니 직접 해 보며 result 표를 채웁니다. 막히면 순간이동 대신 왔던 길로 실제로 되돌아갑니다.",
  "c": "c35"
 },
 "4-4-03": {
  "id": "4-4-03",
  "s": "4-4",
  "t": "mc",
  "q": "Which statements about Chapter 4's overall picture are correct?",
  "k": "4장 전체 그림에 대해 옳은 것을 모두 고르시오.",
  "o": [
   [
    "Chapter 3 assumed the world is observable, deterministic, and known.",
    "3장은 세상이 관찰 가능·결정적·알려짐이라 가정했다.",
    1,
    "맞습니다. 3장의 세 전제는 관찰 가능, 결정적, 알려짐이었습니다. 4장은 이 전제를 하나씩 풀면서 경우마다 다른 도구를 꺼냈습니다."
   ],
   [
    "When the path doesn't matter, only the state, use local search.",
    "경로가 무의미하고 상태만 중요하면 지역 탐색을 쓴다.",
    1,
    "맞습니다. N-퀸처럼 최종 배치가 답이고 어떤 순서로 옮겼는지는 의미가 없으면, 경로를 저장하지 않는 언덕 오르기, 담금질 모사, 지역 빔 탐색, 유전 알고리즘으로 좋은 상태 하나를 찾습니다."
   ],
   [
    "When the action outcome is not unique, use belief states and AND-OR search with a conditional plan.",
    "행동 결과가 유일하지 않으면 믿음 상태와 AND-OR 탐색, 조건부 계획을 쓴다.",
    1,
    "맞습니다. 결과가 여럿이면 가능한 상태의 집합이 믿음 상태가 되고 해는 if와 while이 들어간 조건부 계획입니다. 변덕스러운 진공 세계의 해 [Suck, State = 5이면 [Right, Suck], 아니면 []]가 그 예입니다."
   ],
   [
    "When the model itself is unknown, offline search still builds a full plan in advance.",
    "모델 자체를 모를 때도 오프라인 탐색이 미리 완전한 계획을 세운다.",
    0,
    "틀렸습니다. 모델을 모르면 온라인 탐색으로 행동하며 result(s,a)를 배웁니다."
   ],
   [
    "When the state is not observable, the same belief states are narrowed by predict and update.",
    "상태가 관찰 불가하면 같은 믿음 상태를 predict/update로 좁힌다.",
    1,
    "맞습니다. 예측에서 행동의 결과 믿음 상태를 만들고 갱신에서 관찰과 모순되는 상태를 쳐냅니다. 슬라이드 예에서 {1, 3}에 Right를 하고 [B, Dirty]를 관찰하면 {2, 4}가 {2}로 줄어듭니다."
   ]
  ],
  "e": "4장은 3장의 세 전제를 하나씩 없애며 각각 다른 도구(지역 탐색·belief state·AND-OR·predict/update·온라인 탐색)를 꺼냈습니다.",
  "c": "c36"
 }
};
