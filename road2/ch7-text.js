/* 7장 슬라이드 설명(SLIDE_TEXT)과 문제(QUESTIONS). 작업실/ai.html의 SL, QB에서 글자 그대로 옮겼어요. */
const SLIDE_TEXT = {
 "7-1-04": {
  "ko": "강화학습",
  "x": "MDP가 왜 필요한지 보여 주는 사례 네 개입니다.<div class='tw'><table><tr><th>쪽</th><th>사례</th><th>MDP로 보면</th></tr><tr><td>4</td><td>아타리 게임 (Minh et al., Nature 2015)</td><td>상태 = 화면, 행동 = 조이스틱, 보상 = 점수</td></tr><tr><td>5</td><td>알파고 (Silver et al., 2015~2017)</td><td>규칙을 알아도 트리가 너무 커서 미니맥스만으로는 못 푼다</td></tr><tr><td>6</td><td>로봇 팔</td><td>같은 행동을 해도 결과는 세상이 정한다</td></tr><tr><td>7</td><td>ChatGPT의 RLHF (OpenAI, 2022)</td><td>답을 내는 것이 행동, 보상 모델 점수가 보상</td></tr></table></div>네 사례 모두 '행동을 고르면 결과가 확률적으로 나오고 점수(보상)를 받는다'는 같은 모양입니다. 이 모양을 수식으로 적은 것이 10쪽의 MDP입니다. 강화학습은 MDP의 T와 R을 모를 때 경험으로 배우는 방법이고, 이번 강의는 T와 R을 안다고 보고 풉니다."
 },
 "7-1-08": {
  "ko": "예제: 그리드 월드",
  "x": "7장 내내 쓰는 예제입니다. 4×3 격자, (2,2)는 벽, (4,3)은 +1(보석), (4,2)는 -1(불), 시작은 (1,1)입니다.<div class='tw'><table><tr><th>북쪽(N)을 골랐을 때</th><th>확률</th></tr><tr><td>북쪽으로 감</td><td>0.8</td></tr><tr><td>서쪽으로 미끄러짐</td><td>0.1</td></tr><tr><td>동쪽으로 미끄러짐</td><td>0.1</td></tr><tr><td>남쪽(반대)</td><td>0</td></tr></table></div>미끄러지는 방향은 고른 방향의 양옆 두 개뿐이고, 뒤로 가는 일은 없습니다. 미끄러진 쪽이 벽이면 그 몫만큼 제자리에 남습니다.<br>생존 보상이 음수면 한 걸음마다 손해라서 빨리 끝내고 싶어지고, 그 크기가 정책을 바꿉니다(13쪽)."
 },
 "7-1-09": {
  "ko": "그리드 월드의 행동",
  "x": "왼쪽(결정적)은 N을 고르면 다음 상태가 하나뿐이라 화살표가 하나입니다. 오른쪽(확률적)은 N을 고르면 '?' 동그라미를 거쳐 세 갈래로 나뉩니다. 이 '?'가 기대최대의 우연 노드이고, 17쪽에서 q-상태라고 부르는 자리입니다.<br>오른쪽 그림 맨 왼쪽 결과는 불 칸으로 미끄러진 경우입니다. 불 옆에서는 N을 골라도 10% 확률로 불에 들어갈 수 있으니, 같은 행동이라도 어디서 하느냐에 따라 위험도가 다릅니다."
 },
 "7-1-11": {
  "ko": "MDP의 어디가 '마르코프'인가",
  "x": "식의 뜻은 '다음 상태를 알려고 할 때 지금 상태와 지금 행동만 보면 되고, 그 전에 어디를 거쳐 왔는지는 몰라도 된다'입니다. 이름은 러시아 수학자 안드레이 마르코프(1856~1922)에서 왔습니다.<br>마지막 줄이 실제로 쓰는 요령입니다. 예를 들어 레이싱(15쪽)에서 엔진 온도가 '최근에 Fast를 몇 번 했나'에 달려 있다면, 그 기록을 따로 기억하지 않고 Cool, Warm이라는 상태 안에 넣어 버립니다. 그러면 다시 현재 상태만 보고 결정할 수 있습니다."
 },
 "7-1-13": {
  "ko": "최적 정책",
  "x": "그림 네 개에서 눈여겨볼 칸은 불(-1) 바로 왼쪽 (3,2)와 불 아래 (4,1)입니다.<div class='tw'><table><tr><th>R(s)</th><th>(3,2)</th><th>(4,1)</th><th>성격</th></tr><tr><td>-0.01</td><td>서쪽 (불에서 멀어짐)</td><td>남쪽 (벽에 박기)</td><td>한 걸음이 거의 공짜라 멀리 돌아도 안전하게</td></tr><tr><td>-0.03</td><td>북쪽</td><td>서쪽</td><td>12쪽 그림, 위험을 조금 감수</td></tr><tr><td>-0.4</td><td>북쪽</td><td>서쪽</td><td>(2,1)이 동쪽으로 바뀜, 지름길을 택함</td></tr><tr><td>-2.0</td><td>동쪽 (불로 뛰어듦)</td><td>북쪽 (불로)</td><td>사는 것 자체가 손해라 가장 가까운 출구로</td></tr></table></div>-0.01일 때 (4,1)이 남쪽(벽)을 고르는 이유: 벽에 박으면 80% 제자리, 미끄러져도 서쪽이나 동쪽(벽)이라 불에 들어갈 확률이 0입니다. 한 걸음 비용이 작으니 이렇게 버티는 쪽이 낫습니다.<br>-2.0이면 한 걸음에 -2씩 깎여서 걸음 수를 줄이는 것이 먼저입니다. 출구가 -1이라도 가장 가까운 곳으로 바로 끝냅니다."
 },
 "7-1-18": {
  "ko": "3. 보상 수열의 효용",
  "x": "6장에서는 잎에 숫자 하나가 있어서 비교가 쉬웠습니다. MDP는 걸음마다 보상이 나와서 결과가 [r₀, r₁, r₂, ...] 같은 수열입니다. 수열끼리 어느 쪽이 좋은지 정하는 규칙(효용 U)이 필요합니다.<div class='tw'><table><tr><th>질문</th><th>비교</th><th>답</th></tr><tr><td>많이냐 적게냐</td><td>[1, 2, 2] 합 5 vs [2, 3, 4] 합 9</td><td>[2, 3, 4] (이견 없음)</td></tr><tr><td>지금이냐 나중이냐</td><td>[0, 0, 1] vs [1, 0, 0], 합은 둘 다 1</td><td>[1, 0, 0] (단순 합으로는 같음)</td></tr></table></div>둘째 질문은 그냥 더하기로는 구분이 안 됩니다. 그래서 다음 쪽의 할인이 나옵니다."
 },
 "7-1-20": {
  "ko": "할인",
  "x": "할인율 γ(감마)는 0과 1 사이 숫자입니다. 한 걸음 늦게 받을수록 γ를 한 번 더 곱해서 가치를 깎습니다. 그림의 보석이 1, γ, γ²로 부서지는 것이 이 뜻입니다.<br>21쪽 예제를 γ = 0.5로 직접 계산하면:<div class='tw'><table><tr><th>수열</th><th>계산</th><th>효용</th></tr><tr><td>[1, 2, 3]</td><td>1 + 0.5×2 + 0.25×3 = 1 + 1 + 0.75</td><td>2.75</td></tr><tr><td>[3, 2, 1]</td><td>3 + 0.5×2 + 0.25×1 = 3 + 1 + 0.25</td><td><b>4.25</b></td></tr></table></div>합은 둘 다 6이지만 할인하면 큰 보상을 먼저 받는 [3, 2, 1]이 낫습니다. 19쪽 [1, 0, 0] vs [0, 0, 1]도 같은 방식으로 1 vs 0.25가 되어 구분됩니다.<br>트리 그림으로 보면 한 층(상태, q-상태, 상태) 내려갈 때마다 γ가 하나씩 붙습니다. 그래서 깊은 곳의 보상은 γ를 여러 번 곱해 거의 0이 되고, 이 성질 덕분에 33쪽에서 '깊은 곳은 무시해도 된다'는 말이 나옵니다."
 },
 "7-1-22": {
  "ko": "정상(stationary) 선호",
  "x": "18쪽에서 말한 '선택지가 거의 없다는 정리'입니다. 정상 선호는 '오늘 좋아하던 것을 내일도 좋아한다'는 조건입니다. 두 수열 앞에 같은 보상 r을 하나씩 붙여도 순위가 그대로여야 합니다.<br>이 조건 하나만 받아들이면 효용 공식은 덧셈 효용과 할인 효용 둘 중 하나로 정해집니다. 덧셈 효용은 할인 효용에서 γ = 1인 경우라서, 결국 'γ를 얼마로 할까'만 고르면 됩니다.<br>그래서 앞으로 MDP의 효용은 모두 할인된 보상의 합으로 씁니다(25쪽 Recap의 'Utility = sum of (discounted) rewards')."
 },
 "7-1-23": {
  "ko": "할인 퀴즈",
  "x": "보상은 Exit할 때만 나오고, Exit까지 걸음 수만큼 γ가 곱해집니다. n걸음 이동한 뒤 Exit하면 받는 값은 γⁿ × (나가는 보상)입니다.<div class='tw'><table><tr><th>상태</th><th>left로 a까지</th><th>right로 e까지</th><th>γ = 1</th><th>γ = 0.1</th></tr><tr><td>a</td><td>바로 Exit: 10</td><td></td><td>Exit</td><td>Exit</td></tr><tr><td>b</td><td>10γ</td><td>γ³</td><td>left (10 vs 1)</td><td>left (1 vs 0.001)</td></tr><tr><td>c</td><td>10γ²</td><td>γ²</td><td>left (10 vs 1)</td><td>left (0.1 vs 0.01)</td></tr><tr><td>d</td><td>10γ³</td><td>γ</td><td>left (10 vs 1)</td><td><b>right</b> (0.01 vs 0.1)</td></tr><tr><td>e</td><td>10γ⁴</td><td>바로 Exit: 1</td><td>left (10 vs 1)</td><td>Exit (0.001 vs 1)</td></tr></table></div>퀴즈 1: 할인이 없으니 멀어도 10이 낫습니다. 모든 칸이 left, a에서 Exit.<br>퀴즈 2: a Exit, b left, c left, d right, e Exit. 할인이 세면 가까운 1이 먼 10보다 낫습니다.<br>퀴즈 3: d에서 left = 10γ³, right = γ. 10γ³ = γ에서 γ² = 1/10, <b>γ = 1/√10 ≈ 0.316</b>. 이보다 크면 left, 작으면 right입니다."
 },
 "7-1-24": {
  "ko": "무한한 효용?!",
  "x": "레이싱에서 계속 Slow만 하면 매번 +1씩 영원히 받습니다. 합이 무한대가 되면 '무한대 vs 무한대'라서 정책끼리 비교가 안 됩니다. 해법 세 가지를 표로 정리하면:<div class='tw'><table><tr><th>해법</th><th>방법</th><th>대가</th></tr><tr><td>유한 지평</td><td>T단계에서 강제 종료</td><td>남은 시간에 따라 정책이 바뀜(비정상)</td></tr><tr><td>할인</td><td>0 < γ < 1</td><td>먼 미래를 덜 봄</td></tr><tr><td>흡수 상태</td><td>언젠가 반드시 끝나는 상태를 둠</td><td>모든 정책에서 성립해야 함</td></tr></table></div>할인의 상한은 등비급수에서 나옵니다. 매번 최대 보상 R<sub>max</sub>를 받아도 R<sub>max</sub>(1 + γ + γ² + ⋯) = R<sub>max</sub> / (1 − γ)입니다. γ = 0.9면 상한은 10 R<sub>max</sub>, 레이싱에서 R<sub>max</sub> = 2이므로 20을 넘지 않습니다.<br>유한 지평이 비정상인 이유: 남은 시간이 1단계뿐이면 뒤를 걱정할 일이 없어 당장 보상이 큰 행동을 고르면 되고, 시간이 많으면 그 행동이 데려갈 다음 상태까지 따져야 합니다. 같은 상태인데 남은 시간에 따라 답이 달라질 수 있습니다. 다만 레이싱에서는 남은 시간이 얼마든 Cool에서 Fast, Warm에서 Slow입니다(Warm의 Fast는 늘 -10을 받고 끝나고, Cool에서는 Fast가 Slow보다 늘 0.5 이상 큽니다)."
 },
 "7-1-25": {
  "ko": "정리: MDP 정의",
  "x": "1~3파트를 한 쪽으로 모은 정리입니다. 10쪽 정의에 할인율 γ가 더해져서 MDP는 (S, s₀, A, T, R, γ) 여섯 가지로 정해집니다.<br>그림의 세 층 ▲ s, ● (s, a), ▲ s'은 17쪽 그대로입니다. 다음 파트에서 이 각 층에 값을 매깁니다: 상태에는 V*, q-상태에는 Q*."
 },
 "7-2-03": {
  "ko": "복습: MDP",
  "x": "7-1 25쪽 정리에 '값'과 'Q값' 두 줄이 새로 붙었습니다. 오른쪽 그림에 맞춰 보면:<div class='tw'><table><tr><th>그림</th><th>이름</th><th>붙는 값</th></tr><tr><td>▲ s</td><td>상태 (MAX 노드)</td><td>V(s)</td></tr><tr><td>● s, a</td><td>q-상태 (우연 노드)</td><td>Q(s, a)</td></tr><tr><td>선 s, a, s'</td><td>전이</td><td>T(s, a, s'), R(s, a, s')</td></tr></table></div>그림 아래 ▲ 옆의 'ʼs'는 s'(다음 상태)를 잘못 적은 것입니다.<br>효용과 값을 헷갈리기 쉽습니다. 효용은 실제로 받은 보상 수열 하나의 합입니다. 값은 앞으로 생길 수 있는 모든 수열의 효용을 확률로 평균 낸 것입니다."
 },
 "7-2-07": {
  "ko": "벨만 방정식",
  "x": "식은 7-1 30쪽과 같고, 7쪽은 그 식을 말로 풀었습니다.<div class='tw'><table><tr><th>7쪽 말</th><th>8쪽 식에서</th></tr><tr><td>1단계: 첫 행동을 올바르게</td><td>max<sub>a</sub> (행동 중 가장 좋은 것)</td></tr><tr><td>떨어지는 곳은 확률로 정해짐</td><td>Σ<sub>s'</sub> T(s, a, s') (결과들의 확률 가중 평균)</td></tr><tr><td>이번 걸음 보상</td><td>R(s, a, s')</td></tr><tr><td>2단계: 계속 최적으로</td><td>γV*(s') (다음 상태의 최적 값, 할인)</td></tr></table></div>7쪽 셋째 줄을 놓치기 쉽습니다. 이 식은 '참값 V*라면 이 등식을 만족한다'는 <b>조건</b>입니다. 식 양쪽에 V*가 있어서, 식만 써 놓아서는 V*를 계산할 수 없습니다. 이 조건을 계산 절차로 바꾼 것이 10쪽 가치 반복입니다."
 },
 "7-2-10": {
  "ko": "가치 반복",
  "x": "두 식은 거의 같고, 기호와 오른쪽 값만 다릅니다.<div class='tw'><table><tr><th></th><th>벨만 방정식</th><th>가치 반복</th></tr><tr><td>기호</td><td>= (등식, 조건)</td><td>← (대입, 갱신)</td></tr><tr><td>왼쪽</td><td>V*(s)</td><td>V<sub>k+1</sub>(s) (새로 적을 값)</td></tr><tr><td>오른쪽</td><td>V*(s') (모르는 참값)</td><td>V<sub>k</sub>(s') (지난번에 계산해 둔 값)</td></tr></table></div>오른쪽에 이미 아는 V<sub>k</sub>를 넣으니 계산이 됩니다. 얻은 V<sub>k+1</sub>을 다시 오른쪽에 넣기를 되풀이합니다.<br><b>고정점</b>은 넣은 값과 나온 값이 같아지는 점입니다. V<sub>k+1</sub> = V<sub>k</sub>가 되면 그 값은 벨만 등식을 만족하니 V*입니다. 마지막 줄의 시간 제한 값은 11쪽에서 설명합니다."
 },
 "7-2-11": {
  "ko": "시간 제한 값",
  "x": "11쪽 그림은 Cool에서 시작한 깊이 2 트리를 V<sub>2</sub>(Cool) 세모 하나로 접습니다. k는 '남은 걸음 수'입니다.<div class='tw'><table><tr><th>값</th><th>뜻</th></tr><tr><td>V<sub>0</sub>(s)</td><td>남은 걸음 0: 아무것도 못 받으니 0</td></tr><tr><td>V<sub>1</sub>(s)</td><td>한 걸음 남음: 보상 한 번 중 가장 좋은 것</td></tr><tr><td>V<sub>2</sub>(s)</td><td>두 걸음 남음: 깊이 2 기대최대</td></tr><tr><td>V<sub>k</sub>(s)</td><td>k가 클수록 V*(s)에 가까워짐</td></tr></table></div>12쪽 오른쪽은 7-1 31~32쪽의 레이싱 트리이고, 왼쪽은 같은 계산을 상태 3개짜리 칸으로 접은 것입니다. 트리는 아래로 갈수록 노드가 지수적으로 늘지만 왼쪽 칸은 층마다 V<sub>k</sub>(Cool), V<sub>k</sub>(Warm), V<sub>k</sub>(Overheated) 셋뿐입니다. 아래(V<sub>0</sub>)부터 위로 쌓으니 V<sub>k+1</sub>을 계산할 때 필요한 V<sub>k</sub>는 이미 다 있습니다. 같은 부분 문제의 답을 저장해 두고 다시 쓰는 방법을 동적 계획법(dynamic programming)이라고 합니다."
 },
 "7-2-13": {
  "ko": "가치 반복 알고리즘",
  "x": "순서대로 쓰면:<ol><li>1. 모든 상태 s에 V<sub>0</sub>(s) = 0을 적는다</li><li>2. 모든 상태 s마다, 행동 a마다 Σ<sub>s'</sub> T(s, a, s') [R(s, a, s') + γV<sub>k</sub>(s')]를 계산하고 가장 큰 값을 V<sub>k+1</sub>(s)에 적는다</li><li>3. V<sub>k+1</sub>과 V<sub>k</sub>가 거의 같으면 멈추고, 아니면 k를 하나 늘려 2로 돌아간다</li></ol><b>O(S²A)</b>가 나오는 이유: 상태 S개마다 행동 A개를 보고, 행동마다 다음 상태 s'를 최대 S개 더합니다. 곱하면 S × A × S입니다. 트리처럼 깊이에 따라 지수적으로 늘지 않고, 반복 한 번마다 늘 같은 양입니다.<br>마지막 줄: 값은 소수점 아래에서 계속 조금씩 바뀌어도, 상태마다 '가장 큰 Q의 행동'은 일찍 정해지고 그 뒤로 안 바뀌는 경우가 많습니다. 14쪽 레이싱에서 V<sub>1</sub>부터 정책이 그대로인 것을 직접 볼 수 있습니다."
 },
 "7-2-04": {
  "ko": "최적의 양",
  "x": "정의는 7-1 27쪽과 같고 마지막 줄이 더해졌습니다. V*와 Q*를 둘 다 두는 이유가 이 줄에 있습니다.<div class='tw'><table><tr><th></th><th>V*(s)</th><th>Q*(s, a)</th></tr><tr><td>개수</td><td>상태마다 1개</td><td>상태마다 행동 수만큼</td></tr><tr><td>알려 주는 것</td><td>이 상태가 얼마나 좋은가</td><td>이 상태에서 이 행동이 얼마나 좋은가</td></tr><tr><td>정책 꺼내기</td><td>행동마다 T, R로 한 걸음 더 계산</td><td>가장 큰 Q의 a를 고르면 끝</td></tr></table></div>세 양은 V*(s) = max<sub>a</sub> Q*(s, a)로 이어지고, π*(s)는 Q*(s, a)를 가장 크게 하는 a입니다."
 },
 "7-2-05": {
  "ko": "그리드 월드의 V*와 Q*",
  "x": "두 그림 모두 100번 반복한 뒤의 값입니다(VALUES AFTER 100 ITERATIONS). 5쪽 V*를 표로 옮기면(괄호는 정책 방향):<div class='tw'><table><tr><th></th><th>1열</th><th>2열</th><th>3열</th><th>4열</th></tr><tr><td>3행</td><td>0.64 (동)</td><td>0.74 (동)</td><td>0.85 (동)</td><td>+1.00</td></tr><tr><td>2행</td><td>0.57 (북)</td><td>벽</td><td>0.57 (북)</td><td>-1.00</td></tr><tr><td>1행</td><td>0.49 (북)</td><td>0.43 (서)</td><td>0.48 (북)</td><td>0.28 (서)</td></tr></table></div>+1에서 멀어질수록 0.85, 0.74, 0.64로 작아집니다. 한 칸 멀어질 때마다 γ = 0.9가 한 번 더 곱해지고 미끄러질 위험도 쌓이기 때문입니다.<br>6쪽 Q*에서 칸 세 개를 보면:<div class='tw'><table><tr><th>칸</th><th>북</th><th>서</th><th>남</th><th>동</th><th>최적</th></tr><tr><td>(1,1) 시작</td><td><b>0.49</b></td><td>0.45</td><td>0.44</td><td>0.41</td><td>북</td></tr><tr><td>(3,2) 구덩이 왼쪽</td><td><b>0.57</b></td><td>0.53</td><td>0.30</td><td>-0.60</td><td>북</td></tr><tr><td>(4,1) 구덩이 아래</td><td>-0.65</td><td><b>0.28</b></td><td>0.27</td><td>0.13</td><td>서</td></tr></table></div>칸마다 가장 큰 Q가 5쪽 V*와 같습니다. (4,1)은 바로 위가 출구(-1)라서 북쪽이 -0.65로 가장 나쁘고, 서쪽으로 돌아갑니다."
 },
 "7-2-15": {
  "ko": "수렴*",
  "x": "그림의 두 세모가 증명의 전부입니다. 위쪽 회색 부분은 똑같고, 맨 아래 층만 V<sub>k</sub>(s)는 흰색(0), V<sub>k+1</sub>(s)는 진한 회색(실제 보상)입니다. 그래서 두 값의 차이는 맨 아래 층에서만 생기고, 그 층은 k걸음 아래라 γ<sup>k</sup>가 곱해집니다.<div class='tw'><table><tr><th>γ</th><th>k = 10</th><th>k = 50</th></tr><tr><td>0.9</td><td>0.9¹⁰ ≈ 0.35</td><td>0.9⁵⁰ ≈ 0.005</td></tr><tr><td>0.5</td><td>0.5¹⁰ ≈ 0.001</td><td>거의 0</td></tr></table></div>γ < 1이면 γ<sup>k</sup>가 0으로 가니 이웃한 V<sub>k</sub>끼리의 차이도 0으로 줄어듭니다.<br>경우 1은 할인과 상관없습니다. 트리가 깊이 M에서 끝나면 그보다 깊은 층이 없으니 V<sub>M</sub>부터는 값이 더 바뀌지 않습니다.<br>14쪽 레이싱은 γ = 1이고 과열하지 않는 한 끝나지 않아서 두 경우 어디에도 들지 않습니다. V<sub>k</sub>가 2, 3.5, 5로 계속 커진 이유입니다."
 }
};

const QUESTIONS = {
 "7-1-04": {
  "id": "7-1-04",
  "s": "7-1",
  "t": "mc",
  "q": "Grid World: the agent chooses North. Which statements are correct?",
  "k": "그리드 월드에서 에이전트가 북쪽을 고른다. 옳은 것을 모두 고르시오.",
  "o": [
   [
    "80% of the time it moves North (if there is no wall there).",
    "80%는 북쪽으로 간다(그쪽에 벽이 없으면).",
    1,
    "맞습니다. 슬라이드 예에서 (3,1)의 로봇이 N을 고르면 80%로 (3,2)에 갑니다. 같은 N을 골라도 결과가 확률로 갈리는 것이 MDP의 전이 T입니다."
   ],
   [
    "10% of the time it moves West and 10% of the time East.",
    "10%는 서쪽, 10%는 동쪽으로 간다.",
    1,
    "맞습니다. 미끄러지는 방향은 고른 방향의 양옆 두 개뿐입니다. (3,1)에서 N이면 (2,1)과 (4,1)에 각 0.1씩 가서, 0.8 + 0.1 + 0.1 = 1이 되어 T의 합이 1입니다."
   ],
   [
    "10% of the time it moves South.",
    "10%는 남쪽으로 간다.",
    0,
    "틀렸습니다. 뒤로 가는 일은 없고, 옆으로만 미끄러집니다."
   ],
   [
    "If there is a wall in the direction it would have been taken, it stays put.",
    "가게 될 방향에 벽이 있으면 제자리에 머문다.",
    1,
    "맞습니다. 미끄러진 쪽이 벽이면 그 몫의 확률만큼 현재 칸에 남습니다. 벽에 막힌다고 확률이 사라지지 않고 제자리에 머무는 결과가 됩니다."
   ],
   [
    "The living reward must always be positive.",
    "생존 보상은 언제나 양수여야 한다.",
    0,
    "틀렸습니다. 음수일 수도 있습니다(13쪽 -0.01, -0.03, -0.4, -2.0)."
   ]
  ],
  "e": "북쪽 80%, 서쪽 10%, 동쪽 10%, 벽이면 제자리. 행동 네 개는 그대로이고 결과만 확률이 됩니다.",
  "c": "f4"
 },
 "7-1-03": {
  "id": "7-1-03",
  "s": "7-1",
  "t": "mc",
  "q": "Which statements about policies are correct?",
  "k": "정책에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "For MDPs we want an optimal policy π*: S → A.",
    "MDP에서는 최적 정책 π*: S → A를 구한다.",
    1,
    "맞습니다. 결정적 탐색은 행동 순서인 계획을 구했습니다. MDP는 한 번 미끄러지면 계획이 쓸모없어지므로 어느 칸에 있든 그 칸에서 할 행동을 적은 정책 π*를 구합니다."
   ],
   [
    "A policy gives an action for each state.",
    "정책은 상태마다 행동을 하나씩 준다.",
    1,
    "맞습니다. 정책은 상태를 받아 행동을 돌려주는 함수라서 표로 적어 두면 그대로 반사 에이전트가 됩니다. 계획과 달리 어느 상태에 떨어져도 할 행동이 정해져 있습니다."
   ],
   [
    "An optimal policy maximizes the worst-case utility, like minimax.",
    "최적 정책은 미니맥스처럼 최악의 경우의 효용을 최대로 하는 정책이다.",
    0,
    "틀렸습니다. 최적 정책은 따랐을 때 기대 효용을 최대로 합니다. 기대 효용은 확률로 갈리는 결과의 평균이라 최악의 경우만 보는 미니맥스와 다릅니다."
   ],
   [
    "Expectimax search computed the entire policy for every state.",
    "기대최대 탐색은 모든 상태의 정책 전체를 계산했다.",
    0,
    "틀렸습니다. 기대최대는 한 상태의 행동만 계산했습니다."
   ],
   [
    "In MDPs, as in deterministic search, the answer is one fixed sequence of actions.",
    "MDP에서도 결정적 탐색처럼 답은 고정된 행동 순서 하나다.",
    0,
    "틀렸습니다. 결과가 확률로 갈리니 어디에 떨어져도 할 행동, 즉 정책이 필요합니다."
   ]
  ],
  "e": "결정적 탐색의 답 = 계획(행동 순서), MDP의 답 = 정책(상태마다 행동). 명시적 정책은 반사 에이전트를 정의합니다.",
  "c": "f3"
 },
 "7-1-17": {
  "id": "7-1-17",
  "s": "7-1",
  "t": "sa",
  "q": "States a, b, c, d, e lie in a row. Exiting at a gives 32 and exiting at e gives 2; every other reward is 0. Actions are left, right and Exit (Exit only in a and e), transitions are deterministic, and each move or Exit takes one time step, so a reward received at time t is worth γᵗ. For which γ are left and right equally good in state d?",
  "k": "상태 a, b, c, d, e가 한 줄로 있습니다. a에서 Exit하면 32, e에서 Exit하면 2를 받고 나머지 보상은 0입니다. 행동은 left, right, Exit(a와 e에서만)이고 전이는 결정적이며 이동과 Exit가 각각 한 시간 단계이므로 시간 t에 받는 보상은 γᵗ의 가치입니다. 상태 d에서 left와 right가 똑같이 좋은 γ는?",
  "a": [
   "0.25",
   ".25",
   "1/4"
  ],
  "show": "0.25",
  "e": "왼쪽: d에서 a까지 3번 이동한 뒤 Exit하므로 32 × γ³. 오른쪽: e로 1번 이동한 뒤 Exit하므로 2 × γ. 32 γ³ = 2 γ에서 γ² = 1/16이므로 γ = 0.25입니다(7-1-23 퀴즈 3과 같은 풀이).",
  "c": "f30",
  "fig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 520 120\" width=\"100%\" style=\"max-width:520px;height:auto\" role=\"img\" aria-label=\"한 줄로 된 다섯 칸 a부터 e\" font-family=\"sans-serif\" fill=\"currentColor\"><rect x=\"20\" y=\"14\" width=\"96\" height=\"64\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><text x=\"68\" y=\"56\" font-size=\"20\" text-anchor=\"middle\">32</text><text x=\"68\" y=\"108\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">a</text><rect x=\"116\" y=\"14\" width=\"96\" height=\"64\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><text x=\"164\" y=\"56\" font-size=\"20\" text-anchor=\"middle\"></text><text x=\"164\" y=\"108\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">b</text><rect x=\"212\" y=\"14\" width=\"96\" height=\"64\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><text x=\"260\" y=\"56\" font-size=\"20\" text-anchor=\"middle\"></text><text x=\"260\" y=\"108\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">c</text><rect x=\"308\" y=\"14\" width=\"96\" height=\"64\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><text x=\"356\" y=\"56\" font-size=\"20\" text-anchor=\"middle\"></text><text x=\"356\" y=\"108\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">d</text><rect x=\"404\" y=\"14\" width=\"96\" height=\"64\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><text x=\"452\" y=\"56\" font-size=\"20\" text-anchor=\"middle\">2</text><text x=\"452\" y=\"108\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">e</text></svg>",
  "ref": [
   "7-1-23",
   "7-1-20"
  ]
 },
 "7-1-16": {
  "id": "7-1-16",
  "s": "7-1",
  "t": "mc",
  "q": "Let A = [0, 2, 4] and B = [4, 2, 0] be two reward sequences [r₀, r₁, r₂] and U([r₀, r₁, r₂]) = r₀ + γ × r₁ + γ² × r₂. Which statements are correct?",
  "k": "보상 수열 A = [0, 2, 4], B = [4, 2, 0]가 있고 U([r₀, r₁, r₂]) = r₀ + γ × r₁ + γ² × r₂입니다. 옳은 설명을 모두 고르시오.",
  "o": [
   [
    "With γ = 0.1, the discounted utility of the sequence A = [0, 2, 4] is 0.24.",
    "γ = 0.1일 때 수열 A = [0, 2, 4]의 할인 효용은 0.24이다.",
    1,
    "맞습니다. U = r₀ + γ × r₁ + γ² × r₂ = 0 + 0.1 × 2 + 0.01 × 4 = 0.24."
   ],
   [
    "With γ = 1 (plain additive utility) the two sequences have the same utility.",
    "γ = 1(단순 합)이면 두 수열의 효용이 같다.",
    1,
    "맞습니다. 합이 둘 다 6으로 같습니다. 순서만 다르므로 γ = 1에서는 구별되지 않습니다."
   ],
   [
    "With γ = 0.1, the discounted utility of the sequence B = [4, 2, 0] is 4.7.",
    "γ = 0.1일 때 수열 B = [4, 2, 0]의 할인 효용은 4.7이다.",
    0,
    "틀렸습니다. U = r₀ + γ × r₁ + γ² × r₂ = 4 + 0.1 × 2 + 0.01 × 0 = 4.2."
   ],
   [
    "With γ = 0.1, an agent that maximizes discounted utility prefers sequence A.",
    "γ = 0.1일 때 할인 효용을 최대화하는 에이전트는 수열 A를 선호한다.",
    0,
    "틀렸습니다. U(A) = 0.24, U(B) = 4.2이므로 B를 선호합니다. γ가 작으면 큰 보상이 앞에 있는 수열이 유리합니다."
   ],
   [
    "With γ = 0.1, the discounted utility of the sequence A = [0, 2, 4] is 0.74.",
    "γ = 0.1일 때 수열 A = [0, 2, 4]의 할인 효용은 0.74이다.",
    0,
    "틀렸습니다. U = r₀ + γ × r₁ + γ² × r₂ = 0 + 0.1 × 2 + 0.01 × 4 = 0.24."
   ]
  ],
  "e": "U(A) = 0.24, U(B) = 4.2 (γ = 0.1).",
  "c": "f29",
  "ref": [
   "7-1-20",
   "7-1-21"
  ]
 },
 "7-2-10": {
  "id": "7-2-10",
  "s": "7-2",
  "t": "sa",
  "q": "Racing, no discount: run one more iteration. What is V₃(Cool)? (number)",
  "k": "할인 없는 레이싱에서 한 번 더 반복합니다. V₃(Cool)은? (숫자)",
  "a": [
   "5",
   "5.0"
  ],
  "show": "5",
  "e": "Fast: 2 + ½ V₂(Cool) + ½ V₂(Warm) = 2 + 1.75 + 1.25 = 5. Slow: 1 + 3.5 = 4.5.",
  "c": "f25",
  "im": [
   "7-1-15"
  ],
  "ref": [
   "7-2-14"
  ]
 },
 "7-2-01": {
  "id": "7-2-01",
  "s": "7-2",
  "t": "mc",
  "q": "Which statements about the Bellman equations are correct?",
  "k": "벨만 방정식에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "They are a recursive decomposition: one good action now, then optimal behavior from wherever you land.",
    "재귀적 분해다: 지금 좋은 행동 하나, 그다음은 떨어진 곳에서부터 최적 행동.",
    1,
    "맞습니다. 강의안 7쪽의 두 단계입니다. 1단계는 지금 올바른 첫 행동을 하는 것이고, 2단계는 그 뒤 떨어진 상태에서 계속 최적으로 행동하는 것입니다. 2단계가 다시 같은 문제라서 재귀가 됩니다."
   ],
   [
    "V*(s) is the average of Q*(s, a) over all actions.",
    "V*(s)는 모든 행동의 Q*(s, a)를 평균한 값이다.",
    0,
    "틀렸습니다. 상태 노드는 기대최대 트리의 MAX 노드라서 행동마다 Q*를 구해 그중 가장 큰 값을 고릅니다. 평균은 행동 뒤의 우연 노드에서 냅니다."
   ],
   [
    "Q*(s, a) = max over s' of [R(s, a, s') + γV*(s')].",
    "Q*(s, a) = max<sub>s'</sub> [R(s, a, s') + γV*(s')]이다.",
    0,
    "틀렸습니다. 행동 a 뒤에 어느 s'에 떨어질지는 에이전트가 고르지 못하는 우연 노드라서 T(s, a, s')로 가중 평균합니다. Q*(s, a) = Σ<sub>s'</sub> T(s, a, s') [R(s, a, s') + γV*(s')]입니다."
   ],
   [
    "Written as equations, they are an algorithm that directly computes V*.",
    "식으로 쓰면 V*를 바로 계산하는 알고리즘이다.",
    0,
    "틀렸습니다. 강의안: 식으로 쓰면 조건이고, 알고리즘은 그다음(가치 반복)에 나옵니다."
   ],
   [
    "At a state node, they take the minimum over actions.",
    "상태 노드에서는 행동들 중 최솟값을 고른다.",
    0,
    "틀렸습니다. 보상을 최대로 하므로 max입니다."
   ]
  ],
  "e": "벨만 방정식 = 한 걸음 앞보기 관계. V*(s) = max<sub>a</sub> Q*(s, a), Q*(s, a) = Σ T [R + γV*(s')]. 조건이지 알고리즘은 아닙니다.",
  "c": "f16"
 },
 "7-2-14": {
  "id": "7-2-14",
  "s": "7-2",
  "t": "sa",
  "q": "A grid world. With noise n, an action goes the intended way with probability 1 - n and to each of its two sides with probability n/2 (the slide's 80%, 10%, 10% is n = 0.2). If a wall or the edge is in that direction, the agent stays put. Cell (x, y) is column x and row y, with (1,1) at the bottom left. The +1 and -1 cells are terminal: their only action is Exit, which gives that reward. Parameters: noise 0.2, γ = 0.5, living reward -0.1. Run value iteration from V_0 = 0 for every cell (the +1 and -1 cells keep V_k = their exit reward for every k ≥ 1). What is V_2((3,3))? (Round to 2 decimals.)",
  "k": "그리드 월드입니다. noise가 n이면 행동은 확률 1 - n으로 의도한 방향, 양옆으로 각각 n/2씩 갑니다(슬라이드의 80%, 10%, 10%는 n = 0.2). 그 방향에 벽이나 가장자리가 있으면 제자리에 있습니다. 칸 (x, y)는 x열 y행이고 (1,1)이 왼쪽 아래입니다. +1과 -1 칸은 종료 칸이고 Exit 행동만 있으며 그 보상을 줍니다. 값: noise 0.2, γ = 0.5, living reward -0.1. 모든 칸에서 V_0 = 0으로 시작해 가치 반복을 합니다(+1과 -1 칸은 k ≥ 1에서 V_k가 늘 그 보상입니다). V_2((3,3))는? (소수 둘째 자리까지)",
  "a": [
   "0.29"
  ],
  "show": "0.29",
  "e": "V_{k+1}(s) = max_a Σ T [R + γ V_k(s')]를 K번 되풀이합니다. 종료 칸을 뺀 값은 V_1: (1,3) = -0.10, (2,3) = -0.10, (3,3) = -0.10, (1,2) = -0.10, (3,2) = -0.10, (1,1) = -0.10, (2,1) = -0.10, (3,1) = -0.10, (4,1) = -0.10 / V_2: (1,3) = -0.15, (2,3) = -0.15, (3,3) = 0.29, (1,2) = -0.15, (3,2) = -0.15, (1,1) = -0.15, (2,1) = -0.15, (3,1) = -0.15, (4,1) = -0.15입니다(슬라이드 7-2-13).",
  "c": "f34",
  "fig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 454 356\" width=\"100%\" style=\"max-width:454px;height:auto\" role=\"img\" aria-label=\"가치 반복을 할 그리드 월드\" font-family=\"sans-serif\" fill=\"currentColor\"><rect x=\"44\" y=\"212\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"44\" y=\"112\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"44\" y=\"12\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"144\" y=\"212\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"144\" y=\"112\" width=\"100\" height=\"100\" fill=\"currentColor\" fill-opacity=\".28\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"144\" y=\"12\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"244\" y=\"212\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"244\" y=\"112\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"244\" y=\"12\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"250\" y=\"18\" width=\"88\" height=\"88\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-dasharray=\"7 5\"/><text x=\"294\" y=\"70\" font-size=\"22\" font-weight=\"bold\" text-anchor=\"middle\">?</text><rect x=\"344\" y=\"212\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"344\" y=\"112\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"352\" y=\"120\" width=\"84\" height=\"84\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"/><text x=\"394\" y=\"169\" font-size=\"20\" font-weight=\"bold\" text-anchor=\"middle\">-1</text><rect x=\"344\" y=\"12\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><rect x=\"352\" y=\"20\" width=\"84\" height=\"84\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"/><text x=\"394\" y=\"69\" font-size=\"20\" font-weight=\"bold\" text-anchor=\"middle\">+1</text><text x=\"94\" y=\"336\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">1</text><text x=\"194\" y=\"336\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">2</text><text x=\"294\" y=\"336\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">3</text><text x=\"394\" y=\"336\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">4</text><text x=\"26\" y=\"268\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">1</text><text x=\"26\" y=\"168\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">2</text><text x=\"26\" y=\"68\" font-size=\"18\" text-anchor=\"middle\" opacity=\".8\">3</text></svg>",
  "ref": [
   "7-2-10",
   "7-2-11",
   "7-2-13"
  ]
 },
 "7-2-04": {
  "id": "7-2-04",
  "s": "7-2",
  "t": "mc",
  "q": "Which statements about the convergence of value iteration are correct?",
  "k": "가치 반복의 수렴에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "With maximum depth M, V<sub>M</sub> holds the actual values if γ < 1, but not if γ = 1.",
    "트리의 최대 깊이가 M이면 γ < 1일 때는 V<sub>M</sub>이 실제 값을 담지만 γ = 1이면 그렇지 않다.",
    0,
    "틀렸습니다. 강의안 15쪽의 경우 1은 할인과 상관없습니다. 깊이 M 아래로는 더 갈 곳이 없으니 γ = 1이어도 M번 반복하면 트리 전체를 다 본 셈입니다. γ < 1은 따로 떨어진 경우 2입니다."
   ],
   [
    "With no discount (γ = 1), the values converge even if the tree has no maximum depth.",
    "할인이 없으면(γ = 1) 트리에 최대 깊이가 없어도 값이 수렴한다.",
    0,
    "틀렸습니다. γ = 1이고 트리가 끝없이 깊으면 보상이 계속 쌓여 값이 수렴하지 않을 수 있습니다. 강의안 15쪽은 최대 깊이가 있거나 할인율이 1보다 작을 때 수렴한다고 적었습니다."
   ],
   [
    "V<sub>k</sub> and V<sub>k+1</sub> can differ by up to k × max|R|, which grows with k.",
    "V<sub>k</sub>와 V<sub>k+1</sub>의 차이는 k × max|R|까지 날 수 있고 k가 클수록 커진다.",
    0,
    "틀렸습니다. 둘은 트리 맨 아래 층에서만 다르고 그 층의 보상은 γ<sup>k</sup>로 할인됩니다. 차이는 많아야 γ<sup>k</sup> max|R|이라 k가 커지면 0으로 갑니다."
   ],
   [
    "V<sub>k</sub> and V<sub>k+1</sub> differ only in the top layer of the tree.",
    "V<sub>k</sub>와 V<sub>k+1</sub>은 트리 맨 위 층에서만 다르다.",
    0,
    "틀렸습니다. 맨 아래 층에서 다릅니다(V<sub>k+1</sub>은 실제 보상, V<sub>k</sub>는 0)."
   ],
   [
    "Convergence requires a discount greater than 1.",
    "수렴하려면 할인율이 1보다 커야 한다.",
    0,
    "틀렸습니다. 1보다 작아야 γ<sup>k</sup>가 0으로 갑니다."
   ]
  ],
  "e": "수렴: 최대 깊이 M이 있거나 γ < 1. 차이는 맨 아래 층뿐이고 γ<sup>k</sup> max|R| 이하라서 k가 커지면 0으로.",
  "c": "f19"
 },
 "7-2-02": {
  "id": "7-2-02",
  "s": "7-2",
  "t": "mc",
  "q": "Which statements about value iteration are correct?",
  "k": "가치 반복에 대한 설명으로 옳은 것을 모두 고르시오.",
  "o": [
   [
    "Start with V₀(s) = 0 for every state.",
    "모든 상태에서 V₀(s) = 0으로 시작한다.",
    1,
    "맞습니다. 남은 시간이 없으면 기대 보상 합은 0입니다."
   ],
   [
    "The update is V<sub>k+1</sub>(s) ← max over a of Σ over s' of T(s, a, s') [R(s, a, s') + γV<sub>k</sub>(s')].",
    "갱신은 V<sub>k+1</sub>(s) ← max<sub>a</sub> Σ<sub>s'</sub> T(s, a, s') [R(s, a, s') + γV<sub>k</sub>(s')]이다.",
    1,
    "맞습니다. 상태마다 모든 행동의 기대값을 한 층 아래의 V_k로 계산하고 그중 최댓값을 V_{k+1}로 삼습니다. 벨만 방정식의 등호를 대입 갱신으로 바꾼 것이 가치 반복입니다."
   ],
   [
    "Each iteration costs O(S²A).",
    "반복 한 번의 복잡도는 O(S²A)다.",
    1,
    "맞습니다. 상태 S개 × 행동 A개 × 다음 상태 S개."
   ],
   [
    "The policy always converges at exactly the same time as the values.",
    "정책은 언제나 값과 정확히 같은 때에 수렴한다.",
    0,
    "틀렸습니다. 정책은 값보다 훨씬 먼저 수렴할 수 있습니다."
   ],
   [
    "Each iteration updates every state, not only the start state.",
    "반복 한 번에 시작 상태만이 아니라 모든 상태를 갱신한다.",
    1,
    "맞습니다. 모든 상태에서 기대최대를 한 층씩 계산해 V<sub>k+1</sub>을 채웁니다."
   ]
  ],
  "e": "가치 반복: V₀ = 0, 모든 상태에 벨만 갱신 한 번씩, 수렴할 때까지 반복. 한 번에 O(S²A), 유일한 최적 값으로 수렴.",
  "c": "f17"
 }
};
