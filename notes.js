/* 프로그래밍기초(C언어) 강의 정리 데이터
   block types: p, key, ex, warn, code, out, table
   code: { t:'code', cap?, s:R`...`, note?:'<html 설명>' }  (s는 String.raw)
*/
const R = String.raw;
window.NOTES = [

/* =========================== 2장 =========================== */
{ id:"ch2", no:2, title:"프로그램 작성 과정", color:1,
  summary:"설계부터 유지보수까지, 소스가 실행 파일이 되는 전 과정과 첫 C 프로그램",
  sections:[
  { id:"c2-1", title:"프로그램 개발 5단계", en:"development process",
    blocks:[
    {t:"p", h:"하나의 프로그램이 세상에 나오기까지는 다음 다섯 단계를 거친다. 코딩은 그중 세 번째 단계(구현)일 뿐이고, 그 앞뒤에 더 중요한 일들이 있다."},
    {t:"table", h:`<table><tr><th>단계</th><th>하는 일</th></tr>
      <tr><td><b>① 요구사항 분석</b></td><td>무엇을 만들 것인가를 결정한다.</td></tr>
      <tr><td><b>② 설계</b></td><td>문제를 푸는 <b>알고리즘</b>을 만든다. 순서도·의사코드를 도구로 쓴다.</td></tr>
      <tr><td><b>③ 구현</b></td><td>설계한 알고리즘을 프로그래밍 언어로 옮긴다(소스 코드 작성).</td></tr>
      <tr><td><b>④ 테스트</b></td><td>여러 경우에 대해 실행해 보며 오류를 찾는다.</td></tr>
      <tr><td><b>⑤ 유지보수</b></td><td>배포 후 남은 버그를 고치고 사용자의 추가 요구를 반영한다.</td></tr></table>`},
    {t:"key", h:"알고리즘은 <b>프로그래밍 언어와 무관</b>하다. '원하는 결과를 얻기 위해 밟아야 하는 단계'에만 집중하는 것이 알고리즘이고, 그것을 C로 쓰든 파이썬으로 쓰든 상관없다."},
    {t:"ex", h:"라면 끓이기 알고리즘: ① 물 550mL를 끓인다 → ② 면과 스프를 넣는다 → ③ 4분 30초 더 끓인다. 이 '순서'가 알고리즘이고, 가스불로 하든 인덕션으로 하든(=언어가 달라도) 순서는 같다."}
  ]},
  { id:"c2-2", title:"소스 → 오브젝트 → 실행 파일", en:"compile & link",
    blocks:[
    {t:"p", h:"사람이 쓴 코드(소스)는 컴퓨터가 바로 실행하지 못한다. 아래 두 번의 변환을 거쳐야 비로소 실행 파일이 된다."},
    {t:"table", h:`<table><tr><th>파일</th><th>예</th><th>설명</th></tr>
      <tr><td>소스 파일</td><td><code>test.c</code></td><td>사람이 텍스트 에디터로 작성한 C 코드</td></tr>
      <tr><td>오브젝트 파일</td><td><code>test.obj</code></td><td><b>컴파일</b>로 생성된, 기계어로 번역된 파일</td></tr>
      <tr><td>실행 파일</td><td><code>test.exe</code></td><td><b>링크</b>로 라이브러리와 연결되어 완성된 파일</td></tr></table>`},
    {t:"p", h:"<b>컴파일(compile)</b>: 소스를 오브젝트 파일로 번역. 번역을 담당하는 프로그램이 <b>컴파일러(compiler)</b>다.<br><b>링크(link)</b>: 오브젝트 파일을 라이브러리와 연결해 실행 파일을 만든다. 담당 프로그램은 <b>링커(linker)</b>."},
    {t:"key", h:"<b>라이브러리(library)</b>: 프로그래머들이 자주 쓰는 기능(입출력, 파일 처리, 수학 함수 등)을 미리 만들어 놓은 것. <code>printf</code>도 라이브러리가 제공하는 기능이라, 링크 단계에서 연결되어야 실제로 동작한다."},
    {t:"ex", h:"<code>printf(\"Hello\")</code> 한 줄을 써도, printf의 '진짜 코드'는 내가 쓰지 않았다. 그 코드는 표준 라이브러리에 있고, 링커가 내 오브젝트 파일에 그 부분을 붙여 줘야 실행 파일이 완성된다."}
  ]},
  { id:"c2-3", title:"오류의 세 종류와 디버깅", en:"errors & debugging",
    blocks:[
    {t:"table", h:`<table><tr><th>오류</th><th>발생 시점</th><th>예</th></tr>
      <tr><td><b>컴파일 오류</b><br>(문법 오류)</td><td>컴파일할 때</td><td>세미콜론 빠뜨림, 철자 오타 — 영어로 치면 <i>He go to school</i></td></tr>
      <tr><td><b>실행 시간 오류</b><br>(run time error)</td><td>실행 중</td><td>0으로 나누기, 잘못된 메모리 주소 접근</td></tr>
      <tr><td><b>논리 오류</b><br>(logical error)</td><td>실행은 되지만 결과가 틀림</td><td>문법은 맞지만 순서/계산이 잘못됨</td></tr></table>`},
    {t:"ex", h:"논리 오류 예(빵 굽기): ① 그릇1·그릇2 준비 → ② 그릇1에 재료를 넣고 섞기 → ③ <b>그릇2</b>를 오븐에 넣기. 문법(각 문장)은 멀쩡하지만 '재료가 든 그릇1'이 아니라 빈 그릇2를 구웠으니 결과가 틀렸다 — 이것이 논리 오류다."},
    {t:"p", h:"<b>에러(error)</b>는 심각한 오류라 실행 파일이 만들어지지 않고, <b>경고(warning)</b>는 경미해서 실행은 되지만 주의가 필요하다."},
    {t:"p", h:"<b>디버깅(debugging)</b>은 이런 오류(특히 논리 오류)를 찾아 고치는 작업이다. 1945년 마크 II 컴퓨터가 릴레이에 낀 나방(bug) 때문에 고장 났고, 그레이스 호퍼가 그 나방을 기록에 붙이며 '버그를 제거(debugging)했다'고 보고한 데서 유래했다."},
    {t:"warn", h:"<b>유지보수가 필요한 이유</b> ① 디버깅 후에도 버그가 남아 있을 수 있고 ② 배포 뒤 사용자의 요구가 추가되기 때문. 유지보수 비용은 전체 비용의 50% 이상을 차지한다."}
  ]},
  { id:"c2-4", title:"통합 개발 환경(IDE)", en:"IDE",
    blocks:[
    {t:"key", h:"<b>IDE</b>(Integrated Development Environment) = 에디터 + 컴파일러 + 디버거를 하나로 묶은 프로그램. 예: 비주얼 스튜디오(MS), 이클립스, Dev-C++, VS Code."},
    {t:"p", h:"용어 정리 — <b>솔루션(solution)</b>: 문제 해결에 필요한 프로젝트들을 담는 컨테이너. <b>프로젝트(project)</b>: 하나의 실행 파일을 만드는 데 필요한 항목들(소스 파일 등)을 담는 컨테이너."},
    {t:"ex", h:"VS Code에서 C를 쓰려면 한 번만: ① winlibs.com에서 MinGW-w64(GCC) 설치 → ② <code>C:\\mingw64\\bin</code>을 환경변수 Path에 추가 → ③ 터미널에서 <code>gcc --version</code>으로 확인 → ④ VS Code에 'C/C++' 확장 설치."}
  ]},
  { id:"c2-5", title:"첫 번째 프로그램 — Hello World", en:"first program",
    blocks:[
    {t:"p", h:"가장 유명한 첫 프로그램이다. 아래 전체 코드를 한 줄씩 뜯어 본다."},
    {t:"code", cap:"hello.c", s:R`#include <stdio.h>

int main(void)
{
    printf("Hello World!");
    return 0;
}`,
     note:`한 줄씩:
<ul>
<li><b>#include &lt;stdio.h&gt;</b> — printf 같은 표준 입출력 기능의 '설명서(헤더 파일)'를 가져온다. <code>#</code>으로 시작하는 전처리기 지시문이다.</li>
<li><b>int main(void)</b> — 프로그램이 시작되는 함수. 모든 C 프로그램에 <u>반드시 하나</u> 있어야 한다. <code>void</code>는 '입력(매개변수) 없음', <code>int</code>는 '정수를 돌려줌'을 뜻한다.</li>
<li><b>{ }</b> — 함수의 몸체. 이 중괄호 안의 문장들이 위에서 아래로 <b>순차적으로</b> 실행된다.</li>
<li><b>printf("Hello World!");</b> — 화면에 글자를 출력한다. 문장 끝에는 <u>반드시 세미콜론 ;</u> 이 있어야 한다.</li>
<li><b>return 0;</b> — main을 끝내며 운영체제에 0(정상 종료)을 돌려준다.</li>
</ul>`},
    {t:"out", h:"Hello World!"},
    {t:"key", h:"핵심 규칙 세 가지 — ① C 프로그램엔 <code>main()</code> 함수가 꼭 있다 ② 모든 문장은 <code>;</code> 로 끝난다 ③ 문장들은 중괄호 안에서 위→아래 순서로 실행된다."}
  ]},
  { id:"c2-6", title:"줄바꿈 문자 \\n", en:"newline",
    blocks:[
    {t:"p", h:"여러 줄을 출력하려면 어떻게 할까? 문장이 순서대로 실행된다는 점을 이용해 <code>printf</code>를 여러 번 부르면 된다. 그런데 <code>\\n</code>이 없으면 줄이 바뀌지 않는다."},
    {t:"code", cap:"줄바꿈이 없으면 (문제)", s:R`#include <stdio.h>

int main(void)
{
    printf("Hello World!");
    printf("Kim ChulSoo");
    return 0;
}`,
     note:"두 printf가 순차 실행되지만, 줄바꿈 신호가 없어서 한 줄에 이어 붙는다."},
    {t:"out", h:"Hello World!Kim ChulSoo"},
    {t:"p", h:"<b>\\n</b>(줄바꿈 문자)은 화면의 커서를 다음 줄 맨 앞으로 옮긴다. 각 출력 끝에 붙여 준다."},
    {t:"code", cap:"줄바꿈 추가 (해결)", s:R`#include <stdio.h>

int main(void)
{
    printf("Hello World!\n");
    printf("Kim ChulSoo \n");
    return 0;
}`,
     note:"이제 각 printf가 출력 뒤 줄을 바꾸므로 두 줄로 나뉜다. <code>\\n</code> 두 개를 연달아 쓰면 빈 줄 하나가 더 생긴다."},
    {t:"out", h:"Hello World!\nKim ChulSoo"},
    {t:"ex", h:"구구단 3단 출력: <code>printf(\"3 X 1 = 3\\n\");</code> 처럼 줄마다 <code>\\n</code>을 붙여 세 번 호출하면 세 줄로 깔끔히 나온다."}
  ]},
  { id:"c2-7", title:"Lab — 간단한 계산기", en:"arithmetic with %d",
    blocks:[
    {t:"p", h:"<code>printf</code> 안에 <code>%d</code>를 쓰면 그 자리에 뒤에 적은 '정수 계산 결과'가 끼워진다. 계산은 printf가 출력하기 전에 먼저 이뤄진다."},
    {t:"code", cap:"사칙연산", s:R`#include <stdio.h>

int main(void)
{
    printf("2+5=%d\n", 2 + 3);
    printf("2-3=%d\n", 2 - 3);
    printf("2*3=%d\n", 2 * 3);
    printf("2/3=%d\n", 2 / 3);
    return 0;
}`,
     note:`<code>%d</code>는 '여기에 정수를 10진수로 출력하라'는 <b>형식 지정자</b>다. 쉼표 뒤의 식이 먼저 계산되어 <code>%d</code> 자리에 들어간다.
<br><b>주의</b>: <code>2 / 3</code>은 정수끼리의 나눗셈이라 소수점이 버려져 <b>0</b>이 된다(0.666… → 0).`},
    {t:"out", h:"2+5=5\n2-3=-1\n2*3=6\n2/3=0"}
  ]},
  { id:"c2-8", title:"논리 오류와 미니 프로젝트", en:"logical error & debugging lab",
    blocks:[
    {t:"p", h:"아래는 \"Hey!\"와 \"Good Morning\"을 두 줄로 내보내려던 프로그램이다. 문법은 맞지만 결과가 의도와 다르다 — 전형적인 <b>논리 오류</b>."},
    {t:"code", cap:"논리 오류가 있는 코드", s:R`#include <stdio.h>

int main(void)
{
    printf("Hey!");
    printf("Good Morning");
    return 0;
}`,
     note:"줄바꿈을 안 넣어서 두 글자가 붙어 버렸다. 컴파일/실행은 되지만 '원하던 모습'이 아니다."},
    {t:"out", h:"Hey!Good Morning"},
    {t:"p", h:"각 문자열 끝에 <code>\\n</code>을 넣으면 논리 오류가 고쳐진다."},
    {t:"p", h:"<b>미니 프로젝트</b> — 아래처럼 오류가 가득한 코드를 고쳐 보자. 틀린 곳: <code>Main</code>→<code>main</code>(C는 대소문자 구별), 몸체 괄호 <code>( )</code>→<code>{ }</code>, 문자열 따옴표 누락, <code>print</code>→<code>printf</code>, 세미콜론 누락."},
    {t:"code", cap:"고친 코드", s:R`#include <stdio.h>

int main(void)
{
    printf("안녕하세요?\n");
    printf("이번 코드에는 많은 오류가 있다네요\n");
    printf("제가 다 고쳐보겠습니다.\n");
    return 0;
}`,
     note:"C는 <b>대소문자를 구별</b>하므로 <code>Main</code>은 <code>main</code>이 아니다. 함수 몸체는 소괄호가 아니라 <b>중괄호</b> <code>{ }</code>로 감싼다."}
  ]},
  { id:"c2-9", title:"Lab — 문자의 아스키 코드", en:"ASCII",
    blocks:[
    {t:"p", h:"문자 하나를 변수에 담고, 그 문자의 아스키 코드 값을 함께 출력한다. 문자는 내부적으로 숫자(아스키 코드)로 저장된다는 사실을 보여 준다."},
    {t:"code", cap:"문자와 아스키 값 출력", s:R`#include <stdio.h>

int main(void)
{
    char id = 'C';
    printf("%c -> %d\n", id, id);
    return 0;
}`,
     note:"같은 변수 <code>id</code>를 <code>%c</code>(문자로)와 <code>%d</code>(숫자로) 두 가지 방식으로 출력한다. 문자 <code>'C'</code>는 아스키 코드로 67이다."},
    {t:"out", h:"C -> 67"}
  ]}
]},

/* =========================== 3장 =========================== */
{ id:"ch3", no:3, title:"C프로그램 구성요소", color:2,
  summary:"주석·변수·함수·입출력 — 프로그램을 이루는 기본 부품들",
  sections:[
  { id:"c3-1", title:"프로그램의 세 단계와 주석", en:"input·process·output, comment",
    blocks:[
    {t:"p", h:"일반적인 프로그램은 <b>입력 → 처리 → 출력</b>의 흐름을 가진다. 데이터를 받고, 가공하고, 결과를 화면에 내보낸다."},
    {t:"p", h:"<b>주석(comment)</b>은 코드를 설명하는 글이다. 프로그램 동작에는 아무 영향을 주지 않지만, 나중에 보는 사람(심지어 만든 본인)이 내용을 빨리 파악하게 돕는다."},
    {t:"table", h:`<table><tr><th>방법</th><th>형태</th></tr>
      <tr><td>한 줄 주석</td><td><code>/* 한 줄로 된 주석 */</code></td></tr>
      <tr><td>여러 줄 주석</td><td><code>/*</code> … 여러 줄 … <code>*/</code></td></tr>
      <tr><td>줄 끝 주석</td><td><code>// 여기서부터 줄 끝까지</code></td></tr></table>`},
    {t:"key", h:"좋은 주석은 코드를 그대로 반복하지 않고, 코드를 작성한 <b>의도</b>를 밝힌다. (예: <code>// 두 정수의 합을 저장</code>)"},
    {t:"code", cap:"주석과 변수가 있는 덧셈 프로그램", s:R`/* 두 개의 숫자의 합을 계산하는 프로그램 */
#include <stdio.h>

int main(void)
{
    int x;    // 첫 번째 정수를 저장할 변수
    int y;    // 두 번째 정수를 저장할 변수
    int sum;  // 두 정수의 합을 저장하는 변수
    x = 100;
    y = 200;
    sum = x + y;
    printf("두수의 합 : %d", sum);
    return 0;
}`,
     note:"변수 셋을 선언하고(<code>int x;</code> …), 값을 대입한 뒤(<code>x = 100;</code>), 합을 구해(<code>sum = x + y;</code>) 출력한다. <code>%d</code> 자리에 <code>sum</code>의 값 300이 들어간다."},
    {t:"out", h:"두수의 합 : 300"},
    {t:"warn", h:"들여쓰기(indentation)는 같은 수준의 문장들을 몇 칸 안으로 들여써서 구조를 눈에 보이게 하는 것이다. 주석과 들여쓰기가 없으면 똑같이 동작하는 코드라도 읽기가 매우 어렵다."}
  ]},
  { id:"c3-2", title:"전처리기와 함수", en:"preprocessor & function",
    blocks:[
    {t:"p", h:"<b>#include &lt;stdio.h&gt;</b>는 '외부 파일을 포함시키라'는 <b>전처리기(preprocessor)</b> 지시문이다. <code>#</code>으로 시작한다. <code>stdio.h</code>에는 표준 입출력 라이브러리 함수(printf, scanf 등)의 정의가 들어 있어, 그 함수들을 쓰려면 반드시 포함해야 한다."},
    {t:"key", h:"<b>함수(function)</b> = 특정 기능을 수행하는 처리 단계(문장)들을 중괄호로 묶어 이름 붙인 것. 프로그램을 구성하는 기본 부품이다. <b>프로그램 = 함수의 집합</b>."},
    {t:"p", h:"함수 안에는 입력을 받아 처리하는 문장들이 중괄호 안에 나열되고, 위에서 아래로 순차 실행된 뒤 결과를 출력/반환한다. <b>return</b>은 함수를 끝내면서 값을 반환하는 키워드다 — <code>return 0;</code>은 main을 끝내며 0을 돌려준다."},
    {t:"ex", h:"수학의 함수 y = x + 1 처럼, 입력 x를 받아 출력 y를 내는 상자로 생각하면 된다. C의 함수도 '입력 → 처리 → 반환'을 하는 상자다."}
  ]},
  { id:"c3-3", title:"변수와 자료형", en:"variable & data type",
    blocks:[
    {t:"p", h:"<b>변수(variable)</b>는 프로그램이 쓰는 데이터를 잠시 저장하는 <b>메모리 공간</b>이다. 데이터를 담는 '상자'로 생각하면 된다."},
    {t:"p", h:"<b>자료형(data type)</b>은 그 상자에 어떤 종류의 데이터를 담을지 지정한다. 정수형, 부동소수점형(실수형), 문자형이 있다. <code>int x;</code> 라고 쓰면 '정수(int)를 담는 상자 x를 만들어라'는 뜻이다."},
    {t:"p", h:"<b>변수 선언</b>은 컴파일러에게 '어떤 타입의 변수를 쓸 것'이라고 미리 알리는 것이다. 한 줄에 여러 개도 가능하다."},
    {t:"code", cap:"변수 선언과 초기화", s:R`int x;              // 정수 변수 하나
int x, y, sum;      // 한 줄에 여러 개 선언
int a = 10;         // 선언과 동시에 초기값 주기
int width = 100, height = 200;  // 같은 타입 여러 개 초기화`,
     note:"선언만 하면 메모리에 공간이 생기고 이름이 붙는다. <code>= 값</code>으로 처음 값을 넣는 것을 <b>초기화</b>라 한다."}
  ]},
  { id:"c3-4", title:"식별자 규칙과 키워드", en:"identifier & keyword",
    blocks:[
    {t:"p", h:"<b>식별자(identifier)</b>는 변수 등에 붙이는 이름이다. 마음대로 지을 수 있지만 규칙이 있다."},
    {t:"table", h:`<table><tr><th>규칙</th><th>예</th></tr>
      <tr><td>영문자·숫자·밑줄(_)만 사용</td><td class="y">sum, _count, King3</td></tr>
      <tr><td>중간에 공백 불가</td><td class="n">my name ✗</td></tr>
      <tr><td>첫 글자는 영문자 또는 _ (숫자로 시작 불가)</td><td class="n">2nd_base ✗</td></tr>
      <tr><td># 같은 기호 불가</td><td class="n">money# ✗</td></tr>
      <tr><td>키워드는 사용 불가</td><td class="n">double ✗</td></tr></table>`},
    {t:"key", h:"C는 <b>대소문자를 구별</b>한다. <code>index</code>, <code>Index</code>, <code>INDEX</code>는 모두 서로 다른 변수다."},
    {t:"p", h:"<b>키워드(keyword, 예약어)</b>: C가 고유한 의미로 쓰려고 미리 잡아 둔 단어. 변수 이름으로 쓸 수 없다. 예: <code>int, double, char, return, if, for, while, void, const, switch, struct</code> 등."},
    {t:"ex", h:"좋은 변수 이름은 역할을 설명한다. <code>a, b, c</code>보다 <code>number, average, sum</code>이 낫다. 여러 단어는 <code>bank_account</code>(밑줄) 또는 <code>BankAccount</code>(첫 글자 대문자)로 잇는다."}
  ]},
  { id:"c3-5", title:"수식과 대입 연산", en:"expression & assignment",
    blocks:[
    {t:"p", h:"<b>수식(expression)</b>은 피연산자와 연산자로 이루어진 식이며 결과값을 가진다. <b>대입 연산(=)</b>은 오른쪽 값을 왼쪽 변수에 저장하는 것이다(배정·할당 연산이라고도 한다)."},
    {t:"code", cap:"수식 계산 예", s:R`int x, y;
x = 3;
y = x * x - 5 * x + 6;   // x가 3일 때 x^2 - 5x + 6
printf("%d\n", y);        // 9 - 15 + 6 = 0`,
     note:"오른쪽 수식을 먼저 계산한 뒤 그 결과를 왼쪽 변수 <code>y</code>에 넣는다. <code>sum = x + y;</code> 도 같은 원리다."}
  ]},
  { id:"c3-6", title:"printf — 출력과 형식 지정자", en:"printf",
    blocks:[
    {t:"p", h:"<b>printf()</b>는 모니터에 출력하는 표준 출력 함수다. <b>형식 지정자</b>로 값을 어떤 형태로 출력할지 지정한다."},
    {t:"table", h:`<table><tr><th>지정자</th><th>용도</th></tr>
      <tr><td><code>%d</code></td><td>정수(10진수)</td></tr>
      <tr><td><code>%f</code></td><td>실수(float/double)</td></tr>
      <tr><td><code>%c</code></td><td>문자 하나</td></tr>
      <tr><td><code>%s</code></td><td>문자열</td></tr></table>`},
    {t:"p", h:"아래는 20과 10으로 사칙연산을 모두 수행하는 완성 프로그램이다(원본에서 두 슬라이드로 나뉘어 있던 코드를 끊기지 않게 하나로 합쳤다)."},
    {t:"code", cap:"사칙연산 전체 코드", s:R`// 정수 간의 가감승제를 계산하는 프로그램
#include <stdio.h>

int main(void)
{
    int x;                       // 첫 번째 정수
    int y;                       // 두 번째 정수
    int sum, diff, mul, div;     // 연산 결과들

    x = 20;
    y = 10;

    sum  = x + y;
    diff = x - y;
    mul  = x * y;
    div  = x / y;

    printf("두수의 합: %d\n", sum);
    printf("두수의 차: %d\n", diff);
    printf("두수의 곱: %d\n", mul);
    printf("두수의 몫: %d\n", div);

    return 0;
}`,
     note:"변수 네 개에 각 연산 결과를 담은 뒤 하나씩 출력한다. 정수 20/10 = 2 라서 몫도 정수 2로 나온다."},
    {t:"out", h:"두수의 합: 30\n두수의 차: 10\n두수의 곱: 200\n두수의 몫: 2"}
  ]},
  { id:"c3-7", title:"scanf — 키보드 입력", en:"scanf",
    blocks:[
    {t:"p", h:"<b>scanf()</b>는 키보드로 값을 받아 변수에 저장한다. printf와 달리 <b>변수의 주소</b>가 필요하므로 변수 이름 앞에 <b>&</b>(주소 연산자)를 붙인다."},
    {t:"code", cap:"입력 기본형", s:R`int x;
scanf("%d", &x);   // 정수를 받아 x에 저장`,
     note:"<code>&x</code>는 'x가 저장된 메모리 주소'다. scanf는 그 주소로 찾아가 값을 써넣기 때문에 <code>&</code>가 꼭 필요하다. (<code>&</code>를 빠뜨리는 것이 흔한 실수다.)"},
    {t:"table", h:`<table><tr><th>타입</th><th>scanf 지정자</th></tr>
      <tr><td>int</td><td><code>%d</code></td></tr>
      <tr><td>float</td><td><code>%f</code></td></tr>
      <tr><td>double</td><td><code>%lf</code></td></tr></table>`},
    {t:"warn", h:"비주얼 스튜디오에서 scanf가 '안전하지 않다'며 컴파일 오류가 나면, 소스 맨 윗줄에 <code>#define _CRT_SECURE_NO_WARNINGS</code> 를 넣어 준다. (gcc/VS Code에서는 보통 필요 없다.)"},
    {t:"p", h:"아래는 두 정수를 입력받아 더하는 완성 프로그램이다."},
    {t:"code", cap:"입력받아 더하기", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int x;
    int y;
    int sum;

    printf("첫번째 숫자를 입력하시오:");
    scanf("%d", &x);

    printf("두번째 숫자를 입력하시오:");
    scanf("%d", &y);

    sum = x + y;
    printf("두수의 합: %d", sum);

    return 0;
}`,
     note:"안내 메시지를 printf로 보여 주고, scanf로 x·y를 받은 뒤 합을 출력한다. 입력과 출력이 번갈아 일어나는 전형적인 구조다."},
    {t:"out", h:"첫번째 숫자를 입력하시오:10\n두번째 숫자를 입력하시오:20\n두수의 합: 30"}
  ]},
  { id:"c3-8", title:"실수 입력 — 원의 면적과 환율", en:"float/double input",
    blocks:[
    {t:"p", h:"실수를 다룰 땐 <code>float</code>/<code>double</code>을 쓰고, scanf 지정자도 <code>%f</code>(float)·<code>%lf</code>(double)로 맞춰야 한다. 틀리면 엉뚱한 값이 들어간다."},
    {t:"code", cap:"원의 면적", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    float radius;   // 반지름
    float area;     // 면적

    printf("반지름을 입력하시오 : ");
    scanf("%f", &radius);
    area = 3.14 * radius * radius;   // πr^2
    printf("원의 면적 : %f\n", area);

    return 0;
}`,
     note:"C에는 거듭제곱 연산자가 없어 <code>radius * radius</code>로 제곱한다. 입력 10.0 → 3.14 × 100 = 314.0."},
    {t:"out", h:"반지름을 입력하시오 : 10.0\n원의 면적 : 314.000000"},
    {t:"code", cap:"환율 계산 (double)", s:R`/* 환율을 계산하는 프로그램 */
#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    double rate;   // 원/달러 환율
    double usd;    // 달러화
    int krw;       // 원화(정수)

    printf("환율을 입력하시오: ");
    scanf("%lf", &rate);

    printf("원화 금액을 입력하시오: ");
    scanf("%d", &krw);

    usd = krw / rate;   // 원화를 환율로 나눠 달러로
    printf("원화 %d원은 %lf달러입니다.\n", krw, usd);

    return 0;
}`,
     note:"환율·달러는 소수가 필요하니 <code>double</code>, 원화는 정수라 <code>int</code>로 선언했다. double 입력엔 <code>%lf</code>를 써야 한다. 한 printf에 <code>%d</code>와 <code>%lf</code> 두 값을 순서대로 넘길 수 있다."},
    {t:"out", h:"환율을 입력하시오: 1060\n원화 금액을 입력하시오: 10000000\n원화 10000000원은 9433.962264달러입니다."}
  ]}
]},

/* =========================== 4장 =========================== */
{ id:"ch4", no:4, title:"변수와 자료형", color:3,
  summary:"정수형·실수형·문자형, 기호 상수, 오버플로우/언더플로우",
  sections:[
  { id:"c4-1", title:"변수와 상수", en:"variable & constant",
    blocks:[
    {t:"p", h:"프로그램은 값을 저장하려고 변수를 쓴다. 변수는 <b>메인 메모리(RAM)</b>에 만들어지고, 우리는 변수 이름으로 그 메모리 공간을 사용한다."},
    {t:"table", h:`<table><tr><th>구분</th><th>뜻</th><th>예</th></tr>
      <tr><td><b>변수</b>(variable)</td><td>저장된 값을 <b>바꿀 수 있는</b> 공간</td><td><code>radius</code>, <code>area</code></td></tr>
      <tr><td><b>상수</b>(constant)</td><td>값을 <b>바꿀 수 없는</b> 고정 값</td><td><code>3.14</code>, <code>100</code>, <code>'A'</code>, <code>"Hello"</code></td></tr></table>`},
    {t:"ex", h:"<code>area = 3.141592 * radius * radius;</code> 에서 <code>radius</code>·<code>area</code>는 변수(값이 바뀜), <code>3.141592</code>는 상수(항상 그 값)다."}
  ]},
  { id:"c4-2", title:"자료형과 크기", en:"data types & size",
    blocks:[
    {t:"p", h:"<b>자료형(data type)</b>은 데이터의 종류다. 종류마다 메모리에서 차지하는 크기가 다르다."},
    {t:"table", h:`<table><tr><th>분류</th><th>자료형</th><th>크기(byte)</th></tr>
      <tr><td rowspan="3">정수형</td><td>short</td><td>2</td></tr>
      <tr><td>int</td><td>4</td></tr>
      <tr><td>long / long long</td><td>4 / 8</td></tr>
      <tr><td rowspan="2">실수형</td><td>float</td><td>4</td></tr>
      <tr><td>double</td><td>8</td></tr>
      <tr><td>문자형</td><td>char</td><td>1</td></tr></table>`},
    {t:"code", cap:"sizeof로 크기 확인", s:R`#include <stdio.h>

int main(void)
{
    printf("char형의 크기: %d\n", sizeof(char));
    printf("int형의 크기: %d\n", sizeof(int));
    printf("short형의 크기: %d\n", sizeof(short));
    printf("long형의 크기: %d\n", sizeof(long));
    printf("float형의 크기: %d\n", sizeof(float));
    printf("double형의 크기: %d\n", sizeof(double));
    return 0;
}`,
     note:"<code>sizeof(타입)</code>은 그 타입이 메모리에서 차지하는 바이트 수를 알려 준다. 변수에도 <code>sizeof(x)</code>처럼 쓸 수 있다."},
    {t:"out", h:"char형의 크기: 1\nint형의 크기: 4\nshort형의 크기: 2\nlong형의 크기: 4\nfloat형의 크기: 4\ndouble형의 크기: 8"},
    {t:"ex", h:"상자에 물건을 담듯, 담을 데이터 크기에 맞는 자료형을 고른다. 작은 수에 큰 타입을 쓰면 메모리 낭비, 큰 수에 작은 타입을 쓰면 넘침(오버플로우)이 생긴다."}
  ]},
  { id:"c4-3", title:"정수형 범위와 signed/unsigned", en:"integer range",
    blocks:[
    {t:"p", h:"<code>int</code>는 약 −21억 ~ +21억, <code>short</code>는 약 −3만2천 ~ +3만2천을 표현한다. 범위를 넘는 값을 넣으면 안 된다."},
    {t:"table", h:`<table><tr><th>수식자</th><th>의미</th></tr>
      <tr><td><b>signed</b></td><td>부호 있음(음수 가능). 보통 생략한다.</td></tr>
      <tr><td><b>unsigned</b></td><td>부호 없음(0과 양수만). 대신 양의 범위가 두 배로 넓어진다.</td></tr></table>`},
    {t:"code", cap:"unsigned 선언", s:R`unsigned int speed;       // 부호 없는 int
unsigned short players;   // 부호 없는 short
unsigned long seconds;    // 부호 없는 long`}
  ]},
  { id:"c4-4", title:"오버플로우", en:"overflow",
    blocks:[
    {t:"p", h:"<b>오버플로우(overflow)</b>: 변수가 표현할 수 있는 범위를 넘는 값을 저장하려 할 때 생긴다. 자동차 주행거리계가 최대치를 지나 0으로 돌아가는 것과 비슷하다."},
    {t:"code", cap:"오버플로우 실험", s:R`#include <stdio.h>
#include <limits.h>

int main(void)
{
    short s_money = SHRT_MAX;            // 32767 (short 최대값)
    unsigned short u_money = USHRT_MAX;  // 65535

    s_money = s_money + 1;   // 오버플로우!
    printf("s_money = %d\n", s_money);

    u_money = u_money + 1;   // 오버플로우!
    printf("u_money = %d\n", u_money);
    return 0;
}`,
     note:"<code>limits.h</code>의 <code>SHRT_MAX</code>(32767)에 1을 더하면 범위를 넘어 음수 쪽 최소값 <b>−32768</b>로 '한 바퀴' 돈다. unsigned는 최대값 65535에 1을 더하면 <b>0</b>으로 돈다."},
    {t:"out", h:"s_money = -32768\nu_money = 0"}
  ]},
  { id:"c4-5", title:"정수 상수와 진법", en:"radix",
    blocks:[
    {t:"p", h:"숫자를 그냥 적으면 10진수 <code>int</code>다. 앞에 접두어를 붙이면 진법이 달라진다 — <b>0</b>으로 시작하면 8진수, <b>0x</b>로 시작하면 16진수."},
    {t:"code", cap:"8진·16진 상수", s:R`#include <stdio.h>

int main(void)
{
    int x = 10;    // 10진수 → 10
    int y = 010;   // 8진수  → 8
    int z = 0x10;  // 16진수 → 16

    printf("x = %d\n", x);
    printf("y = %d\n", y);
    printf("z = %d\n", z);
    return 0;
}`,
     note:"<code>010</code>은 8진수 10, 즉 10진수로 1×8 = <b>8</b>. <code>0x10</code>은 16진수 10, 즉 1×16 = <b>16</b>. 출력은 모두 10진수(%d)로 변환되어 나온다."},
    {t:"out", h:"x = 10\ny = 8\nz = 16"}
  ]},
  { id:"c4-6", title:"기호 상수", en:"symbolic constant",
    blocks:[
    {t:"p", h:"<b>기호 상수(symbolic constant)</b>: 숫자 값을 직접 쓰는 대신 이름(기호)으로 표현한 것. ① 가독성이 좋아지고 ② 값을 한 곳에서 쉽게 바꿀 수 있다."},
    {t:"table", h:`<table><tr><th>방법</th><th>예</th><th>특징</th></tr>
      <tr><td><code>#define</code></td><td><code>#define TAX_RATE 0.2</code></td><td>전처리기가 코드 전체에서 글자를 치환</td></tr>
      <tr><td><code>const</code></td><td><code>const int MONTHS = 12;</code></td><td>값을 바꿀 수 없는 변수</td></tr></table>`},
    {t:"code", cap:"기호 상수로 연봉·세금 계산", s:R`#include <stdio.h>
#define TAX_RATE 0.2

int main(void)
{
    const int MONTHS = 12;
    int m_salary, y_salary;

    printf("월급을 입력하시요: ");
    scanf("%d", &m_salary);
    y_salary = MONTHS * m_salary;
    printf("연봉은 %d입니다.", y_salary);
    printf("세금은 %f입니다.", y_salary * TAX_RATE);
    return 0;
}`,
     note:"<code>MONTHS</code>, <code>TAX_RATE</code> 같은 이름을 쓰면 '12가 무슨 숫자인지' 바로 알 수 있고, 세율이 바뀌어도 <code>#define</code> 한 줄만 고치면 된다."},
    {t:"out", h:"월급을 입력하시요: 200\n연봉은 2400입니다.세금은 480.000000입니다."}
  ]},
  { id:"c4-7", title:"음수 표현 — 2의 보수", en:"two's complement",
    blocks:[
    {t:"p", h:"컴퓨터는 회로를 줄이려고 <b>덧셈 회로만</b> 가진다. 뺄셈은 '음수를 더하는 것'으로 바꿔서 처리한다 — 예: 3 − 3 = 3 + (−3)."},
    {t:"key", h:"음수는 <b>2의 보수</b>로 표현하는 것이 표준이다. 2의 보수로 음수를 나타내면, 양수와 음수를 각 비트끼리 그냥 더하기만 해도 올바른 결과가 나온다."},
    {t:"ex", h:"2의 보수 만드는 법: 모든 비트를 뒤집고(1의 보수) 1을 더한다. 이렇게 하면 뺄셈 전용 회로 없이 덧셈 회로 하나로 뺄셈까지 처리할 수 있다."}
  ]},
  { id:"c4-8", title:"부동소수점형", en:"floating point",
    blocks:[
    {t:"p", h:"실수는 <b>부동소수점(floating point)</b> 방식으로 표현한다. 소수점이 '떠서 움직인다'는 뜻으로, 과학적 표기법(1.49598 × 10⁸)과 비슷하게 <b>부호·가수·지수</b>로 나눠 저장한다. 덕분에 아주 크거나 작은 수(약 10⁻³⁸ ~ 10⁺³⁸)까지 표현 범위가 넓다."},
    {t:"table", h:`<table><tr><th>지정자</th><th>출력 형태</th></tr>
      <tr><td><code>%f</code></td><td>소수점 형태 (0.123457)</td></tr>
      <tr><td><code>%e</code></td><td>지수 형태 (1.234568e-001)</td></tr></table>`},
    {t:"code", cap:"오버플로우와 언더플로우", s:R`#include <stdio.h>

int main(void)
{
    float x = 1e39;       // 너무 커서 오버플로우 → inf
    printf("x = %e\n", x);

    float y = 1.23456e-40;  // 너무 작아서 정밀도 손실(언더플로우)
    float z = 1.23456e-46;  // 더 작으면 0이 됨
    printf("y = %e\n", y);
    printf("z = %e\n", z);
    return 0;
}`,
     note:"float가 표현할 수 있는 최대보다 크면 <code>inf</code>(무한대)로, 최소보다 작으면 정밀도를 잃다가 결국 <b>0</b>이 된다(언더플로우)."},
    {t:"out", h:"x = inf\ny = 1.234558e-040\nz = 0.000000e+000"}
  ]},
  { id:"c4-9", title:"문자형과 아스키 코드", en:"char & ASCII",
    blocks:[
    {t:"p", h:"문자는 <code>char</code>형(1바이트)에 저장하는데, 내부적으로는 <b>아스키 코드(ASCII)</b>라는 숫자로 저장된다. 그래서 char는 '8비트 정수'로도 쓸 수 있다."},
    {t:"code", cap:"문자 = 숫자", s:R`#include <stdio.h>

int main(void)
{
    char code1 = 'A';   // 문자 상수로 초기화
    char code2 = 65;    // 아스키 코드 65 = 'A'

    printf("code1 = %c\n", code1);
    printf("code2 = %c\n", code2);
    return 0;
}`,
     note:"<code>'A'</code>의 아스키 코드가 65라서 <code>code1</code>과 <code>code2</code>는 같은 값이다. <code>%c</code>로 출력하면 둘 다 'A'."},
    {t:"out", h:"code1 = A\ncode2 = A"},
    {t:"code", cap:"char에 산술 연산", s:R`#include <stdio.h>

int main(void)
{
    char code = 'A';
    printf("%d %d %d\n", code, code + 1, code + 2); // 65 66 67
    printf("%c %c %c\n", code, code + 1, code + 2); // A B C
    return 0;
}`,
     note:"char는 정수처럼 더할 수 있다. <code>'A'+1</code> = 66 = <code>'B'</code>. 같은 값을 <code>%d</code>로 보면 숫자, <code>%c</code>로 보면 문자로 나온다."},
    {t:"out", h:"65 66 67\nA B C"}
  ]},
  { id:"c4-10", title:"제어 문자와 이스케이프 시퀀스", en:"escape sequence",
    blocks:[
    {t:"p", h:"줄바꿈·탭처럼 '인쇄용'이 아니라 '제어용'인 문자가 있다. 역슬래시 <code>\\</code> 뒤에 글자를 붙여 표현하며 이를 <b>이스케이프 시퀀스</b>라 한다."},
    {t:"table", h:`<table><tr><th>표기</th><th>의미</th></tr>
      <tr><td><code>\\n</code></td><td>줄바꿈</td></tr>
      <tr><td><code>\\t</code></td><td>탭</td></tr>
      <tr><td><code>\\a</code></td><td>경고음(벨)</td></tr>
      <tr><td><code>\\b</code></td><td>백스페이스</td></tr>
      <tr><td><code>\\"</code></td><td>큰따옴표 문자</td></tr>
      <tr><td><code>\\\\</code></td><td>역슬래시 문자</td></tr></table>`},
    {t:"ex", h:"<code>printf(\" \\\"나만의 할리우드\\\" \");</code> → 화면에 <code>\"나만의 할리우드\"</code>. 따옴표 앞에 <code>\\</code>를 붙이면 '문자열의 끝'이 아니라 '따옴표 글자 자체'로 출력된다."}
  ]},
  { id:"c4-11", title:"Mini Project — 태양빛 도달 시간", en:"mini project",
    blocks:[
    {t:"p", h:"빛의 속도(30만 km/s)와 태양–지구 거리(1억 4960만 km)로, 빛이 지구에 닿는 시간을 계산한다. 아주 큰 수라서 모든 변수를 <code>double</code>(실수형)로 선언한다."},
    {t:"code", cap:"도달 시간 계산", s:R`#include <stdio.h>

int main(void)
{
    double light_speed = 300000;    // 빛의 속도(km/s)
    double distance = 149600000;    // 태양-지구 거리(km)
    double time;                    // 시간

    time = distance / light_speed;  // 거리 ÷ 속도 = 시간(초)
    time = time / 60.0;             // 초 → 분

    printf("빛의 속도는 %fkm/s \n", light_speed);
    printf("태양과 지구와의 거리 %fkm \n", distance);
    printf("도달 시간은 %f분\n", time);
    return 0;
}`,
     note:"<b>시간 = 거리 ÷ 속도</b>. 149600000 / 300000 = 약 498.67초, 이를 60으로 나누면 약 8.3분. 큰 수·소수를 다루므로 int가 아닌 double을 써야 한다."},
    {t:"out", h:"빛의 속도는 300000.000000km/s\n태양과 지구와의 거리 149600000.000000km\n도달 시간은 8.311111분"}
  ]}
]},

/* =========================== 5장 =========================== */
{ id:"ch5", no:5, title:"수식과 연산자", color:4,
  summary:"산술·관계·논리·비트·대입 연산자, 증감 연산자, 형변환, 우선순위",
  sections:[
  { id:"c5-1", title:"수식과 연산자 분류", en:"expression & operators",
    blocks:[
    {t:"p", h:"<b>수식(expression)</b> = 상수·변수·연산자의 조합. 연산자는 피연산자 개수에 따라 <b>단항</b>(1개, 예 <code>-x</code>), <b>이항</b>(2개, 예 <code>x+y</code>), <b>삼항</b>(3개, 조건 연산자)으로 나뉜다."},
    {t:"warn", h:"C에는 <b>거듭제곱 연산자가 없다</b>. <code>x²</code>은 <code>x * x</code> 로 직접 곱한다. (더 큰 지수는 math.h의 <code>pow()</code> 함수를 쓴다.)"}
  ]},
  { id:"c5-2", title:"산술 연산자", en:"arithmetic",
    blocks:[
    {t:"table", h:`<table><tr><th>연산자</th><th>뜻</th><th>7과 4일 때</th></tr>
      <tr><td><code>+</code></td><td>덧셈</td><td>11</td></tr>
      <tr><td><code>-</code></td><td>뺄셈</td><td>3</td></tr>
      <tr><td><code>*</code></td><td>곱셈</td><td>28</td></tr>
      <tr><td><code>/</code></td><td>나눗셈</td><td>1 (정수라 버림)</td></tr>
      <tr><td><code>%</code></td><td>나머지</td><td>3</td></tr></table>`},
    {t:"code", cap:"정수 사칙연산 전체 코드", s:R`#include <stdio.h>

int main(void)
{
    int x, y, result;
    printf("두개의 정수를 입력하시오: ");
    scanf("%d %d", &x, &y);

    result = x + y;
    printf("%d + %d = %d\n", x, y, result);
    result = x - y;
    printf("%d - %d = %d\n", x, y, result);
    result = x * y;
    printf("%d * %d = %d\n", x, y, result);
    result = x / y;
    printf("%d / %d = %d\n", x, y, result);
    result = x % y;
    printf("%d %% %d = %d\n", x, y, result);
    return 0;
}`,
     note:"<code>scanf(\"%d %d\", &x, &y)</code>는 숫자 두 개를 한 번에 받는다. 정수 7/4는 소수점을 버려 1, 나머지 7%4는 3. 출력에서 <b>%</b> 기호 자체를 찍으려면 <code>%%</code> 로 써야 한다."},
    {t:"out", h:"두개의 정수를 입력하시오: 7 4\n7 + 4 = 11\n7 - 4 = 3\n7 * 4 = 28\n7 / 4 = 1\n7 % 4 = 3"}
  ]},
  { id:"c5-3", title:"나머지 연산자의 활용", en:"modulus",
    blocks:[
    {t:"p", h:"나머지(<code>%</code>)는 '나누고 남은 값'이다. 아주 쓸모가 많다."},
    {t:"table", h:`<table><tr><th>용도</th><th>조건</th></tr>
      <tr><td>짝수 판별</td><td><code>x % 2 == 0</code></td></tr>
      <tr><td>3의 배수 판별</td><td><code>x % 3 == 0</code></td></tr>
      <tr><td>단위 분리(초→분·초)</td><td>몫 <code>/</code> 과 나머지 <code>%</code> 조합</td></tr></table>`},
    {t:"code", cap:"초를 분과 초로", s:R`#include <stdio.h>
#define SEC_PER_MINUTE 60

int main(void)
{
    int input, minute, second;

    printf("초를 입력하시요: ");
    scanf("%d", &input);

    minute = input / SEC_PER_MINUTE;  // 몫 = 몇 분
    second = input % SEC_PER_MINUTE;  // 나머지 = 몇 초

    printf("%d초는 %d분 %d초입니다.\n", input, minute, second);
    return 0;
}`,
     note:"1000초를 60으로 나눈 몫 16(분), 나머지 40(초). <b>몫(/)과 나머지(%)</b>를 함께 쓰면 큰 단위를 작은 단위로 깔끔히 쪼갤 수 있다."},
    {t:"out", h:"초를 입력하시요: 1000\n1000초는 16분 40초입니다."}
  ]},
  { id:"c5-4", title:"증감 연산자 ++ --", en:"increment/decrement",
    blocks:[
    {t:"p", h:"<code>++</code>, <code>--</code>는 변수를 1 늘리거나 줄인다. 변수 <b>앞</b>에 붙이냐 <b>뒤</b>에 붙이냐에 따라 '언제 증가하는지'가 다르다."},
    {t:"table", h:`<table><tr><th>형태</th><th>동작</th></tr>
      <tr><td><code>++x</code> (전위)</td><td>먼저 1 증가시킨 뒤, 그 값을 수식에 사용</td></tr>
      <tr><td><code>x++</code> (후위)</td><td>현재 값을 수식에 먼저 쓰고, 그 다음 1 증가</td></tr></table>`},
    {t:"code", cap:"전위 vs 후위", s:R`#include <stdio.h>

int main(void)
{
    int x = 10, y = 10;

    printf("x=%d\n", x);
    printf("++x의 값=%d\n", ++x);  // 먼저 11로 증가 → 11
    printf("x=%d\n\n", x);          // x는 11

    printf("y=%d\n", y);
    printf("y++의 값=%d\n", y++);  // 현재 10 사용 → 10, 그 뒤 증가
    printf("y=%d\n", y);            // y는 11
    return 0;
}`,
     note:"<code>++x</code>는 증가 후 값(11)을 쓰고, <code>y++</code>는 증가 전 값(10)을 쓴 뒤에 증가한다. 결과적으로 x와 y 둘 다 끝엔 11이 되지만 '출력된 값'이 다르다."},
    {t:"out", h:"x=10\n++x의 값=11\nx=11\n\ny=10\ny++의 값=10\ny=11"}
  ]},
  { id:"c5-5", title:"Lab — 거스름돈 계산", en:"change maker",
    blocks:[
    {t:"p", h:"거스름돈을 '큰 화폐부터' 몫(<code>/</code>)으로 장수를 구하고, 나머지(<code>%</code>)로 남은 돈을 넘기는 패턴을 반복한다."},
    {t:"code", cap:"거스름돈 전체 코드", s:R`#include <stdio.h>

int main(void)
{
    int user, change = 0;
    int price, c5000, c1000, c500, c100;

    printf("물건 값을 입력하시오: ");
    scanf("%d", &price);
    printf("사용자가 낸 돈: ");
    scanf("%d", &user);
    change = user - price;           // 거스름돈 총액

    c5000 = change / 5000;  change %= 5000;  // 오천원권
    c1000 = change / 1000;  change %= 1000;  // 천원권
    c500  = change / 500;   change %= 500;   // 오백원 동전
    c100  = change / 100;                    // 백원 동전

    printf("오천원권: %d장\n", c5000);
    printf("천원권: %d장\n", c1000);
    printf("오백원 동전: %d개\n", c500);
    printf("백원 동전: %d개\n", c100);
    return 0;
}`,
     note:"<code>change %= 5000</code>은 <code>change = change % 5000</code>과 같다(복합 대입). 큰 단위부터 '몫으로 개수, 나머지로 잔액 갱신'을 반복하는 것이 거스름돈 알고리즘의 핵심이다."},
    {t:"out", h:"물건 값을 입력하시오: 3200\n사용자가 낸 돈: 10000\n오천원권: 1장\n천원권: 1장\n오백원 동전: 1개\n백원 동전: 3개"}
  ]},
  { id:"c5-6", title:"대입·복합 대입 연산자", en:"assignment",
    blocks:[
    {t:"p", h:"<code>=</code>는 수학의 '같다'가 아니라 '오른쪽을 왼쪽에 저장'이다. 그래서 <code>x = x + 1;</code> 처럼 수학적으로 이상한 문장도 C에서는 올바르다(x를 1 늘려 다시 저장)."},
    {t:"warn", h:"왼쪽에는 값을 담을 수 있는 변수만 온다. <code>100 = x + y;</code> 는 컴파일 오류다."},
    {t:"table", h:`<table><tr><th>복합 대입</th><th>같은 뜻</th></tr>
      <tr><td><code>x += y</code></td><td><code>x = x + y</code></td></tr>
      <tr><td><code>x *= y + 1</code></td><td><code>x = x * (y + 1)</code></td></tr>
      <tr><td><code>x %= x + y</code></td><td><code>x = x % (x + y)</code></td></tr></table>`},
    {t:"ex", h:"다중 대입도 가능: <code>y = x = 3;</code> 은 먼저 <code>x = 3</code>이 실행되고 그 결과값 3이 다시 y에 대입되어 둘 다 3이 된다."}
  ]},
  { id:"c5-7", title:"관계 연산자", en:"relational",
    blocks:[
    {t:"p", h:"두 값을 비교하는 연산자다. 결과는 <b>참이면 1, 거짓이면 0</b>."},
    {t:"table", h:`<table><tr><th>연산자</th><th>의미</th></tr>
      <tr><td><code>==</code></td><td>같다</td></tr>
      <tr><td><code>!=</code></td><td>다르다</td></tr>
      <tr><td><code>&gt; &lt;</code></td><td>크다 / 작다</td></tr>
      <tr><td><code>&gt;= &lt;=</code></td><td>크거나 같다 / 작거나 같다</td></tr></table>`},
    {t:"warn", h:"<code>==</code>(비교)와 <code>=</code>(대입)를 혼동하면 안 된다. <code>(x == y)</code>는 같은지 따지지만 <code>(x = y)</code>는 y를 x에 넣어 버린다 — 아주 흔한 버그다."},
    {t:"warn", h:"수학처럼 <code>2 &lt; x &lt; 5</code> 로 쓰면 틀린 결과가 나온다. 반드시 <code>(2 &lt; x) &amp;&amp; (x &lt; 5)</code> 로 나눠 쓴다."}
  ]},
  { id:"c5-8", title:"논리 연산자", en:"logical",
    blocks:[
    {t:"p", h:"여러 조건을 묶어 참/거짓을 따진다. 결과는 1 또는 0이다."},
    {t:"table", h:`<table><tr><th>연산자</th><th>의미</th></tr>
      <tr><td><code>&amp;&amp;</code> (AND)</td><td>둘 다 참이어야 참</td></tr>
      <tr><td><code>||</code> (OR)</td><td>하나라도 참이면 참</td></tr>
      <tr><td><code>!</code> (NOT)</td><td>참↔거짓 뒤집기</td></tr></table>`},
    {t:"ex", h:"\"x가 60 이상 100 미만\" → <code>(x &gt;= 60) &amp;&amp; (x &lt; 100)</code> · \"x는 1,2,3 중 하나\" → <code>(x==1) || (x==2) || (x==3)</code> · <code>!0</code>은 1, <code>!3</code>은 0(0이 아니면 참으로 보기 때문)."},
    {t:"code", cap:"Lab — 윤년 판별", s:R`#include <stdio.h>

int main(void)
{
    int year, result;

    printf("연도를 입력하시오: ");
    scanf("%d", &year);

    result = ((year % 4 == 0) && (year % 100 != 0)) || (year % 400 == 0);
    printf("result=%d \n", result);
    return 0;
}`,
     note:"윤년 조건 두 가지를 그대로 수식으로 옮겼다 — ①4의 배수이고 100의 배수는 아니다, <b>또는</b> ②400의 배수다. 2012는 조건①을 만족하므로 result=1(윤년)."},
    {t:"out", h:"연도를 입력하시오: 2012\nresult=1"}
  ]},
  { id:"c5-9", title:"조건·콤마 연산자", en:"conditional & comma",
    blocks:[
    {t:"p", h:"<b>조건 연산자 <code>? :</code></b> 는 유일한 삼항 연산자다. <code>조건 ? A : B</code> — 조건이 참이면 A, 거짓이면 B가 수식의 값이 된다."},
    {t:"code", cap:"최대값·절대값", s:R`absolute_value = (x > 0) ? x : -x;    // 절대값
max_value = (x > y) ? x : y;          // 최대값
min_value = (x < y) ? x : y;          // 최소값`,
     note:"if-else로 쓸 것을 한 줄로 줄일 수 있다. <code>(x &gt; y) ? x : y</code> 는 'x가 크면 x, 아니면 y'라서 둘 중 큰 값이 된다."},
    {t:"p", h:"<b>콤마 연산자</b>: 콤마로 이은 식들은 왼쪽부터 순차 계산된다 — <code>x++, y++;</code>"}
  ]},
  { id:"c5-10", title:"비트 연산 — XOR 암호화", en:"bitwise",
    blocks:[
    {t:"p", h:"모든 데이터는 비트(0/1)로 되어 있어 비트 단위 연산이 가능하다 — <code>&amp;</code>(AND), <code>|</code>(OR), <code>^</code>(XOR)."},
    {t:"key", h:"<b>XOR의 성질</b>: 같은 키로 두 번 XOR하면 원래 값으로 돌아온다. <code>x = x ^ key</code>로 암호화하고, 다시 <code>x = x ^ key</code>하면 복호화된다."},
    {t:"code", cap:"Lab — XOR 암호화/복호화", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    char data = 'a';
    char key = 0xff;

    char encrypted_data = data ^ key;     // 암호화
    printf("암호화된 문자=%c \n", encrypted_data);

    char orig_data = encrypted_data ^ key; // 같은 키로 복호화
    printf("원래의 데이터=%c\n", orig_data);
    return 0;
}`,
     note:"<code>data ^ key</code>로 알아볼 수 없는 문자가 되고(암호화), 그 결과에 <b>같은 key</b>로 다시 <code>^</code>하면 원래의 <code>'a'</code>로 복원된다(복호화). XOR 암호의 기본 원리다."},
    {t:"out", h:"암호화된 문자=(깨진 문자)\n원래의 데이터=a"}
  ]},
  { id:"c5-11", title:"형변환", en:"type conversion",
    blocks:[
    {t:"p", h:"<b>형변환(type conversion)</b>은 실행 중에 데이터의 타입을 바꾸는 것이다. 변수 타입 자체가 아니라 '그 순간 저장/계산되는 데이터의 타입'이 바뀐다."},
    {t:"table", h:`<table><tr><th>종류</th><th>예</th><th>결과</th></tr>
      <tr><td><b>올림 변환</b>(작은→큰)</td><td><code>double f = 10;</code></td><td>f에 10.0 저장</td></tr>
      <tr><td><b>내림 변환</b>(큰→작은)</td><td><code>int i = 3.141592;</code></td><td>i에 3 저장(소수 버림)</td></tr></table>`},
    {t:"p", h:"서로 다른 타입을 섞어 계산하면 더 큰 타입으로 통일된다. 원하는 타입을 강제하려면 <b>명시적 형변환</b> <code>(타입)</code>을 쓴다."},
    {t:"code", cap:"명시적 형변환의 효과", s:R`f = 5 / 4;              // 정수나눗셈 1 → 1.0 저장 → 1.000000
f = (double)5 / 4;      // 5가 5.0 → 1.25
f = 5.0 / 4;            // 역시 1.25

i = 1.3 + 1.8;          // 3.1 → 내림 → 3
i = (int)1.3 + (int)1.8;// 1 + 1 → 2`,
     note:"<code>5 / 4</code>는 정수끼리라 1이 되지만, <code>(double)5 / 4</code>는 5를 5.0으로 바꿔 계산하므로 1.25가 된다. 실수 나눗셈을 원하면 피연산자 하나를 실수로 만들어야 한다."}
  ]},
  { id:"c5-12", title:"우선순위와 결합 규칙", en:"precedence",
    blocks:[
    {t:"p", h:"여러 연산자가 섞이면 '무엇을 먼저 계산할지'(우선순위)가 중요하다. 대략의 순서:"},
    {t:"key", h:"대입 &lt; 논리 &lt; 관계 &lt; 산술 &lt; 단항. 괄호 <code>( )</code>가 가장 높다. 헷갈리면 괄호로 묶어라."},
    {t:"table", h:`<table><tr><th>기억할 점</th></tr>
      <tr><td>관계 연산자가 논리 연산자보다 높다 → <code>x &gt; y && z &gt; y</code> 는 <code>(x&gt;y) && (z&gt;y)</code></td></tr>
      <tr><td><code>&&</code>가 <code>||</code>보다 높다 → <code>x&lt;5 || x&gt;10 && x&gt;0</code> 은 <code>x&lt;5 || (x&gt;10 && x&gt;0)</code></td></tr></table>`},
    {t:"p", h:"<b>결합 규칙</b>: 우선순위가 같은 연산자가 여러 개면 어느 쪽부터 계산할지의 규칙(대부분 왼→오, 대입은 오→왼)."},
    {t:"code", cap:"Mini Project — 화씨→섭씨 (버그와 수정)", s:R`// (잘못된 코드) 5/9가 정수 나눗셈이라 0이 된다
c_temp = 5 / 9 * (f_temp - 32);     // 항상 0!

// (수정) 5.0/9.0 으로 실수 나눗셈
c_temp = 5.0 / 9.0 * (f_temp - 32); // 정상`,
     note:"섭씨 = 5/9 × (화씨 − 32). <code>5 / 9</code>는 정수 나눗셈이라 0이 되어 답이 항상 0이 된다. <code>5.0 / 9.0</code>처럼 실수로 써야 0.555…가 되어 올바른 섭씨 온도가 나온다. 입력 90 → 32.222222℃."},
    {t:"out", h:"화씨온도를 입력하시오: 90\n섭씨온도는 32.222222입니다"}
  ]}
]},

/* =========================== 6장 =========================== */
{ id:"ch6", no:6, title:"조건문", color:1,
  summary:"if · if-else · 중첩 if · 연속 if-else · switch · break/continue/goto",
  sections:[
  { id:"c6-1", title:"제어 구조와 if 문", en:"if statement",
    blocks:[
    {t:"p", h:"프로그램 흐름을 제어하는 구조는 세 가지 — <b>순차</b>(위→아래), <b>선택</b>(조건문), <b>반복</b>(반복문). 이 장은 그중 '선택'을 다룬다."},
    {t:"p", h:"<b>if 문</b>: 조건이 참일 때만 문장을 실행한다. 조건은 보통 관계·논리 수식을 쓴다."},
    {t:"code", cap:"양수 판별", s:R`#include <stdio.h>

int main(void)
{
    int number;

    printf("정수를 입력하시오:");
    scanf("%d", &number);

    if (number > 0)
        printf("양수입니다.");

    printf("입력된 값은 %d입니다.", number);
    return 0;
}`,
     note:"<code>number &gt; 0</code>이 참일 때만 '양수입니다'가 출력된다. if 문이 끝나면 그 아래 문장(입력된 값 …)은 조건과 상관없이 <b>항상</b> 실행된다."},
    {t:"out", h:"정수를 입력하시오:25\n양수입니다.입력된 값은 25입니다."},
    {t:"p", h:"<b>복합문(블록)</b>: 조건이 참일 때 문장을 둘 이상 실행하려면 <code>{ }</code>로 묶는다."},
    {t:"code", cap:"절대값 구하기", s:R`#include <stdio.h>

int main(void)
{
    int number;

    printf("정수를 입력하시오:");
    scanf("%d", &number);

    if (number < 0)
        number = -number;   // 음수면 부호를 뒤집는다

    printf("절대값은 %d 입니다.\n", number);
    return 0;
}`,
     note:"입력이 음수일 때만 부호를 뒤집어 양수로 만든다. −5를 넣으면 조건이 참이 되어 5로 바뀐다."},
    {t:"out", h:"정수를 입력하시오:-5\n절대값은 5입니다."}
  ]},
  { id:"c6-2", title:"if-else 문", en:"if-else",
    blocks:[
    {t:"p", h:"<b>if-else</b>: 조건이 참이면 if 블록, 거짓이면 else 블록을 실행한다. 둘 중 하나는 반드시 실행된다."},
    {t:"code", cap:"홀수/짝수 구분", s:R`#include <stdio.h>

int main(void)
{
    int number;

    printf("정수를 입력하시오:");
    scanf("%d", &number);

    if (number % 2 == 0)
        printf("입력된 정수는 짝수입니다.\n");
    else
        printf("입력된 정수는 홀수입니다.\n");
    return 0;
}`,
     note:"2로 나눈 나머지가 0이면 짝수, 아니면 홀수. 23은 나머지가 1이라 else가 실행된다."},
    {t:"out", h:"정수를 입력하시오: 23\n입력된 정수는 홀수입니다."},
    {t:"ex", h:"0으로 나누기 방지에도 쓴다: <code>if(n2 == 0) printf(\"0으로 나눌 수 없습니다\"); else n3 = n1/n2;</code> — 분모가 0인지 먼저 검사해 실행 시간 오류를 막는다."}
  ]},
  { id:"c6-3", title:"중첩 if와 dangling else", en:"nested if",
    blocks:[
    {t:"p", h:"if 안에 또 if를 넣는 것을 <b>중첩 if</b>라 한다. 이때 <code>else</code>는 <b>가장 가까운 if</b>와 짝지어진다 — 이것이 'dangling else(매달린 else)' 문제다."},
    {t:"code", cap:"else 매칭 주의", s:R`if (score >= 80)
{
    if (score >= 90)
        printf("학점 A\n");
}
else   // 바깥 if(score>=80)의 else가 되려면 중괄호로 묶어야 한다
    printf("A나 B가 아닙니다.\n");`,
     note:"중괄호 <code>{ }</code>가 없으면 else는 안쪽 <code>if(score&gt;=90)</code>에 붙어 의도와 달라진다. 특정 if에 else를 붙이려면 그 if를 블록으로 감싼다."}
  ]},
  { id:"c6-4", title:"연속적인 if-else — 학점", en:"else-if ladder",
    blocks:[
    {t:"p", h:"여러 구간으로 나눌 땐 <code>else if</code>를 연이어 쓴다. 위에서부터 참인 조건을 만나면 그 블록만 실행하고 나머지는 건너뛴다."},
    {t:"code", cap:"학점 결정", s:R`#include <stdio.h>

int main(void)
{
    int score;
    printf("성적을 입력하시오: ");
    scanf("%d", &score);

    if (score >= 90)
        printf("합격: 학점A\n");
    else if (score >= 80)
        printf("합격: 학점B\n");
    else if (score >= 70)
        printf("합격: 학점C\n");
    else if (score >= 60)
        printf("합격: 학점D\n");
    else
        printf("불합격: 학점F\n");
    return 0;
}`,
     note:"88점은 90 미만이라 첫 조건은 거짓, 다음 <code>score &gt;= 80</code>이 참이 되어 'B'가 출력되고 아래 조건들은 검사하지 않는다. 범위를 큰 값부터 좁혀 가는 것이 요령이다."},
    {t:"out", h:"성적을 입력하시오: 88\n합격: 학점B"},
    {t:"ex", h:"문자 분류도 같은 패턴: <code>if(ch&gt;='A'&&ch&lt;='Z')</code> 대문자, <code>else if(ch&gt;='a'&&ch&lt;='z')</code> 소문자, <code>else if(ch&gt;='0'&&ch&lt;='9')</code> 숫자, <code>else</code> 기타."}
  ]},
  { id:"c6-5", title:"Lab — 이차방정식", en:"quadratic",
    blocks:[
    {t:"p", h:"계수 a, b, c를 받아 실근을 구한다. ①a가 0이면 일차방정식 ②판별식(b²−4ac)이 음수면 실근 없음 ③아니면 근의 공식. 중첩 if-else로 구현한다."},
    {t:"code", cap:"이차방정식 전체 코드", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <math.h>

int main(void)
{
    double a, b, c, dis;

    printf("계수 a, 계수 b, 계수 c를 차례대로 입력하시오: ");
    scanf("%lf %lf %lf", &a, &b, &c);

    if (a == 0)
        printf("방정식의 근은 %f입니다.", -c / b);
    else
    {
        dis = b * b - 4.0 * a * c;   // 판별식
        if (dis >= 0)
        {
            printf("방정식의 근은 %f입니다.\n", (-b + sqrt(dis)) / (2.0 * a));
            printf("방정식의 근은 %f입니다.\n", (-b - sqrt(dis)) / (2.0 * a));
        }
        else
            printf("실근이 존재하지 않습니다\n");
    }
    return 0;
}`,
     note:"<code>sqrt()</code>는 제곱근 함수라 <code>#include &lt;math.h&gt;</code>가 필요하다. 판별식이 0 이상이면 근의 공식 ( −b ± √판별식 ) / 2a 로 두 근을 구한다. a=1,b=2,c=−8이면 근은 2와 −4."},
    {t:"out", h:"계수 a, 계수 b, 계수 c를 차례대로 입력하시오: 1 2 -8\n방정식의 근은 2.000000입니다.\n방정식의 근은 -4.000000입니다."}
  ]},
  { id:"c6-6", title:"switch 문", en:"switch",
    blocks:[
    {t:"p", h:"<b>switch</b>는 하나의 정수/문자 값에 따라 여러 갈래 중 하나를 고른다. 각 <code>case</code> 끝의 <b>break</b>는 switch를 빠져나가게 한다."},
    {t:"code", cap:"switch 기본형", s:R`switch (number) {
    case 0:
        printf("없음\n");
        break;
    case 1:
        printf("하나\n");
        break;
    case 2:
        printf("둘\n");
        break;
    default:
        printf("많음\n");
        break;
}`,
     note:"number와 일치하는 case로 점프해 실행하다가 <code>break</code>를 만나면 멈춘다. 일치하는 게 없으면 <code>default</code>가 실행된다."},
    {t:"warn", h:"<b>break를 빠뜨리면</b> 다음 case로 그대로 흘러내려 간다(fall-through). 이걸 역이용해 여러 case를 묶기도 한다 — 아래 '달의 일수' 참고. case 뒤에는 <b>상수</b>만 올 수 있고 변수·수식·실수·문자열은 쓸 수 없다(문자는 가능)."},
    {t:"code", cap:"달의 일수 (fall-through 활용)", s:R`#include <stdio.h>

int main(void)
{
    int month, days;

    printf("달을 입력하시오: ");
    scanf("%d", &month);

    switch (month) {
        case 2:
            days = 28;
            break;
        case 4: case 6: case 9: case 11:   // 30일인 달들
            days = 30;
            break;
        default:                           // 나머지는 31일
            days = 31;
            break;
    }
    printf("%d월의 일수는 %d입니다.\n", month, days);
    return 0;
}`,
     note:"4·6·9·11월은 break 없이 연달아 두어 같은 처리(30일)로 모았다. 2월은 28일, 나머지는 default로 31일. 12월은 어느 case에도 없으니 default → 31."},
    {t:"out", h:"달을 입력하시오: 12\n12월의 일수는 31입니다."}
  ]},
  { id:"c6-7", title:"Lab — 산술 계산기 (switch)", en:"calculator",
    blocks:[
    {t:"p", h:"연산자 문자를 받아 switch로 분기하는 계산기다. <code>scanf(\"%d %c %d\", &x, &op, &y)</code> 로 '숫자 연산자 숫자'를 한 번에 받는다."},
    {t:"code", cap:"계산기 전체 코드", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    char op;
    int x, y, result;

    printf("수식을 입력하시오(예: 2 + 5)\n>>");
    scanf("%d %c %d", &x, &op, &y);

    switch (op) {
        case '+': result = x + y; break;
        case '-': result = x - y; break;
        case '*': result = x * y; break;
        case '/': result = x / y; break;
        case '%': result = x % y; break;
        default:
            printf("지원되지 않는 연산자입니다.\n");
    }
    printf("%d %c %d = %d \n", x, op, y, result);
    return 0;
}`,
     note:"입력한 문자 <code>op</code>('+','-'…)에 따라 알맞은 계산을 고른다. case에 <b>문자 상수</b>('+')를 쓸 수 있다는 점이 포인트. 같은 기능을 if-else로도 만들 수 있지만, 한 값에 대한 다중 분기는 switch가 깔끔하다."},
    {t:"out", h:"수식을 입력하시오(예: 2 + 5)\n>>10 * 2\n10 * 2 = 20"}
  ]},
  { id:"c6-8", title:"goto와 삼각형 판별", en:"goto, triangle",
    blocks:[
    {t:"p", h:"<b>goto</b>는 조건 없이 지정한 위치로 점프한다. 흐름을 어지럽혀 <b>되도록 쓰지 않는 것이 좋다</b>."},
    {t:"code", cap:"Lab — 올바른 삼각형", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int a, b, c;

    printf("삼각형의 3변을 입력하시오: ");
    scanf("%d%d%d", &a, &b, &c);

    if ((a + b) > c && (b + c) > a && (a + c) > b)
        printf("올바른 삼각형\n");
    else
        printf("올바르지 않은 삼각형\n");
    return 0;
}`,
     note:"삼각형이 되려면 <b>두 변의 합이 나머지 한 변보다 커야 한다</b>는 조건을 세 쌍 모두 <code>&&</code>로 검사한다. 8,10,3은 세 조건을 모두 만족해 '올바른 삼각형'."},
    {t:"out", h:"삼각형의 3변을 입력하시오: 8 10 3\n올바른 삼각형"}
  ]}
]},

/* =========================== 7장 =========================== */
{ id:"ch7", no:7, title:"반복문", color:2,
  summary:"while · do-while · for · 중첩 반복 · break/continue, 난수 활용",
  sections:[
  { id:"c7-1", title:"반복은 왜 필요한가", en:"why loops",
    blocks:[
    {t:"p", h:"같은 처리를 여러 번 되풀이할 때 반복문을 쓴다. 학생 30명의 평균을 구하려면 같은 과정을 30번 반복해야 한다."},
    {t:"code", cap:"반복이 없을 때 vs 있을 때", s:R`// 5번 복사-붙여넣기
printf("Hello World! \n");
printf("Hello World! \n");
printf("Hello World! \n");
printf("Hello World! \n");
printf("Hello World! \n");

// 반복문 한 줄로
for (i = 0; i < 5; i++)
    printf("Hello World! \n");`,
     note:"반복문을 쓰면 횟수가 100번이든 1000번이든 코드 길이는 그대로다. 반복문에는 <b>while, do-while, for</b>가 있다."}
  ]},
  { id:"c7-2", title:"while 문", en:"while",
    blocks:[
    {t:"p", h:"<b>while</b>은 조건이 참인 동안 블록을 반복한다. 보통 ①변수 초기화 → ②조건 검사 → ③본문 실행 → ④증감 의 순서로 돈다."},
    {t:"code", cap:"1부터 n까지의 합", s:R`#include <stdio.h>

int main(void)
{
    int i, n, sum;

    printf("정수를 입력하시오:");
    scanf("%d", &n);

    i = 1;
    sum = 0;
    while (i <= n)
    {
        sum += i;   // sum = sum + i
        i++;        // i = i + 1
    }
    printf("1부터 %d까지의 합은 %d입니다\n", n, sum);
    return 0;
}`,
     note:"<code>i</code>를 1부터 n까지 늘리며 <code>sum</code>에 차곡차곡 더한다. <code>i++</code>를 빠뜨리면 조건이 영원히 참이라 <b>무한 루프</b>에 빠진다 — while에서 가장 흔한 실수다."},
    {t:"out", h:"정수를 입력하시오: 3\n1부터 3까지의 합은 6입니다"},
    {t:"warn", h:"무한 루프 주의 ① 증감을 빠뜨리거나 방향이 반대(<code>i--</code>)면 끝나지 않는다. ② 중괄호를 안 쓰면 while엔 바로 다음 한 문장만 묶여, 아래 문장은 반복 밖이 된다."}
  ]},
  { id:"c7-3", title:"센티널 — 성적 평균", en:"sentinel",
    blocks:[
    {t:"p", h:"<b>센티널(sentinel, 보초값)</b>: 입력의 끝을 알리는 특수한 값. 몇 개를 입력할지 모를 때, 음수 같은 값을 '그만'의 신호로 쓴다."},
    {t:"code", cap:"음수가 나올 때까지 평균", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int grade, n = 0;
    float sum = 0, average;
    grade = 0;

    printf("성적 입력을 종료하려면 음수를 입력하시오\n");
    while (grade >= 0)
    {
        printf("성적을 입력하시오: ");
        scanf("%d", &grade);
        sum += grade;
        n++;
    }
    sum = sum - grade;  // 마지막에 더해진 음수를 빼준다
    n--;                // 센티널은 개수에서 제외
    average = sum / n;
    printf("성적의 평균은 %f입니다.\n", average);
    return 0;
}`,
     note:"음수를 넣으면 while이 끝나는데, 그 음수도 이미 sum·n에 반영됐으므로 루프 뒤에서 <code>sum - grade</code>, <code>n--</code>로 되돌린다. 센티널 패턴의 전형적인 마무리다."},
    {t:"out", h:"성적을 입력하시오: 10\n...\n성적을 입력하시오: -1\n성적의 평균은 30.000000입니다."}
  ]},
  { id:"c7-4", title:"Lab — 최대공약수(유클리드)", en:"gcd",
    blocks:[
    {t:"p", h:"유클리드 알고리즘: y가 0이 될 때까지 <code>r = x%y; x = y; y = r;</code> 를 반복하면, 마지막 x가 최대공약수다."},
    {t:"code", cap:"최대공약수", s:R`#include <stdio.h>

int main(void)
{
    int x, y, r;

    printf("두개의 정수를 입력하시오(큰수, 작은수): ");
    scanf("%d%d", &x, &y);

    while (y != 0)
    {
        r = x % y;
        x = y;
        y = r;
    }
    printf("최대 공약수는 %d입니다.\n", x);
    return 0;
}`,
     note:"큰 수를 작은 수로 나눈 나머지로 계속 교체한다. 12와 8 → (r=4,x=8,y=4) → (r=0,x=4,y=0) → 종료, 답은 4. 나머지가 0이 되는 순간의 x가 GCD다."},
    {t:"out", h:"두개의 정수를 입력하시오(큰수, 작은수): 12 8\n최대 공약수는 4입니다."}
  ]},
  { id:"c7-5", title:"do-while 문", en:"do-while",
    blocks:[
    {t:"p", h:"<b>do-while</b>은 본문을 먼저 실행하고 나중에 조건을 검사한다. 그래서 <b>최소 한 번은</b> 반드시 실행된다. 메뉴 입력처럼 '일단 한 번 보여 주고 다시 받기'에 알맞다."},
    {t:"code", cap:"0을 입력할 때까지 합", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int number, sum = 0;

    do {
        printf("정수를 입력하시오: ");
        scanf("%d", &number);
        sum += number;
    } while (number != 0);

    printf("숫자들의 합 = %d \n", sum);
    return 0;
}`,
     note:"입력을 받고 더한 뒤 조건(<code>number != 0</code>)을 검사하므로, 0을 입력하는 순간 루프가 끝난다. while과 달리 조건 검사가 <b>뒤</b>에 있다는 점이 핵심."},
    {t:"out", h:"정수를 입력하시오: 10\n정수를 입력하시오: 20\n정수를 입력하시오: 30\n정수를 입력하시오: 0\n숫자들의 합 = 60"}
  ]},
  { id:"c7-6", title:"for 문", en:"for",
    blocks:[
    {t:"p", h:"<b>for</b>는 정해진 횟수만큼 반복할 때 쓴다. <code>for(초기식; 조건식; 증감식)</code> — 세 요소를 한 줄에 모은다."},
    {t:"table", h:`<table><tr><th>요소</th><th>실행 시점</th></tr>
      <tr><td>초기식</td><td>시작 전 <b>한 번만</b></td></tr>
      <tr><td>조건식</td><td>매 반복 <b>전</b>에 검사(거짓이면 종료)</td></tr>
      <tr><td>증감식</td><td>본문 실행이 끝날 <b>때마다</b></td></tr></table>`},
    {t:"code", cap:"팩토리얼", s:R`#include <stdio.h>

int main(void)
{
    long fact = 1;
    int i, n;

    printf("정수를 입력하시요:");
    scanf("%d", &n);

    for (i = 1; i <= n; i++)
        fact = fact * i;

    printf("%d!은 %ld입니다.\n", n, fact);
    return 0;
}`,
     note:"<code>i</code>를 1부터 n까지 늘리며 <code>fact</code>에 계속 곱한다. 1×2×…×n = n!. 결과가 커서 <code>long</code>으로 받고 <code>%ld</code>로 출력한다. 10! = 3628800."},
    {t:"out", h:"정수를 입력하시요: 10\n10!은 3628800입니다."},
    {t:"ex", h:"증감식은 자유롭다: <code>i -= 1</code>(감소), <code>i += 2</code>(2씩), <code>i *= 2</code>(2배씩). <code>for(;;)</code>는 무한 루프, <code>for(i=0, k=0; …)</code>처럼 변수 두 개 초기화도 가능하다."}
  ]},
  { id:"c7-7", title:"중첩 반복문 — 별 그리기", en:"nested loop",
    blocks:[
    {t:"p", h:"반복문 안에 반복문을 넣는 것이 <b>중첩 반복</b>이다. 바깥 루프가 '줄', 안쪽 루프가 '각 줄의 칸'을 담당한다고 생각하면 쉽다."},
    {t:"code", cap:"직각삼각형 별", s:R`#include <stdio.h>

int main(void)
{
    int x, y;
    for (y = 1; y <= 5; y++)       // 줄: 1~5
    {
        for (x = 0; x < y; x++)    // 각 줄에서 y개
            printf("*");
        printf("\n");              // 한 줄 끝나면 줄바꿈
    }
    return 0;
}`,
     note:"바깥 루프가 한 번 돌 때마다 안쪽 루프가 <code>y</code>개의 별을 찍는다. y=1이면 별 1개, y=2이면 2개… 내부 루프가 끝날 때마다 <code>printf(\"\\n\")</code>으로 줄을 바꾼다."},
    {t:"out", h:"*\n**\n***\n****\n*****"},
    {t:"ex", h:"피타고라스 직각삼각형 찾기도 중첩으로: 삼중 for로 a,b,c를 돌며 <code>if(a*a+b*b==c*c)</code>면 출력. 중복을 피하려면 b를 a부터, c를 b부터 시작한다."}
  ]},
  { id:"c7-8", title:"break와 continue", en:"break & continue",
    blocks:[
    {t:"table", h:`<table><tr><th>문</th><th>동작</th></tr>
      <tr><td><b>break</b></td><td>반복문을 <b>즉시 빠져나간다</b></td></tr>
      <tr><td><b>continue</b></td><td>이번 회차의 남은 부분을 건너뛰고 <b>다음 반복으로</b></td></tr></table>`},
    {t:"code", cap:"break — 원금의 10배가 되는 해", s:R`#include <stdio.h>
#define SEED_MONEY 1000000

int main(void)
{
    int year = 0, money = SEED_MONEY;
    while (1)                        // 무한 루프
    {
        year++;
        money += money * 0.30;       // 해마다 30% 수익
        if (money > 10 * SEED_MONEY) // 10배 넘으면
            break;                   // 루프 탈출
    }
    printf("%d", year);
    return 0;
}`,
     note:"<code>while(1)</code>은 조건이 항상 참인 무한 루프다. 목표(10배)를 달성하면 <code>break</code>로 빠져나온다. '조건을 만족할 때까지 돌리기'에 쓰는 패턴이다. 100만 원이 30%씩 늘면 9년 만에 10배를 넘는다."},
    {t:"out", h:"9"},
    {t:"code", cap:"continue — 소문자만 대문자로", s:R`// 소문자를 대문자로 변경한다. Q면 종료.
#include <stdio.h>

int main(void)
{
    char letter;
    while (1)
    {
        printf("소문자를 입력하시오: ");
        scanf(" %c", &letter);
        if (letter == 'Q')
            break;                      // 종료
        if (letter < 'a' || letter > 'z')
            continue;                   // 소문자가 아니면 다시 입력
        letter -= 32;                   // 아스키상 소문자-32 = 대문자
        printf("변환된 대문자는 %c입니다.\n", letter);
    }
    return 0;
}`,
     note:"입력이 'Q'면 <code>break</code>로 끝, 소문자가 아니면 <code>continue</code>로 변환을 건너뛰고 다시 입력받는다. 소문자는 대문자보다 아스키 코드가 32 크므로 <code>-= 32</code>로 대문자가 된다('a'97 → 'A'65)."}
  ]},
  { id:"c7-9", title:"난수와 복리 이자표", en:"rand, compound",
    blocks:[
    {t:"p", h:"<code>rand()</code>는 난수를 만든다(<code>stdlib.h</code> 필요). 그냥 쓰면 실행마다 같은 수가 나오므로, <code>srand(time(NULL))</code>로 시드를 현재 시각으로 바꿔 매번 다르게 한다(<code>time.h</code> 필요)."},
    {t:"code", cap:"복리 이자표 (for)", s:R`#include <stdio.h>
#define RATE 0.07          // 연 7%
#define INVESTMENT 10000000 // 초기 투자금
#define YEARS 10

int main(void)
{
    int i;
    double total = INVESTMENT;

    printf("==============\n");
    printf("연도 원리금\n");
    printf("==============\n");
    for (i = 1; i <= YEARS; i++)
    {
        total = total * (1 + RATE);  // 매년 7% 복리
        printf("%2d%10.1f\n", i, total);
    }
    return 0;
}`,
     note:"해마다 <code>total × 1.07</code>로 갱신하면 복리가 된다. <code>%2d</code>는 '정수를 2칸 폭', <code>%10.1f</code>는 '실수를 10칸 폭·소수점 1자리'로 맞춰 표처럼 정렬한다. 기호 상수로 이율·기간을 한 곳에서 관리한다."},
    {t:"out", h:"==============\n연도 원리금\n==============\n 1 10700000.0\n 2 11449000.0\n ...\n10 19671513.6"}
  ]}
]},

/* =========================== 8장 =========================== */
{ id:"ch8", no:8, title:"함수", color:3,
  summary:"함수 정의·호출, 인수와 매개변수, 반환값, 함수 원형, 라이브러리 함수",
  sections:[
  { id:"c8-1", title:"함수의 개념과 장점", en:"function basics",
    blocks:[
    {t:"p", h:"<b>함수(function)</b>는 입력을 받아 특정 작업을 수행하고 결과를 반환하는 <b>블랙박스(상자)</b>다. 같은 코드가 여러 곳에서 반복될 때, 함수로 묶으면 한 번만 작성하면 된다."},
    {t:"table", h:`<table><tr><th>장점</th><th>설명</th></tr>
      <tr><td>중복 제거</td><td>같은 코드를 하나로 만든다</td></tr>
      <tr><td>재사용</td><td>한번 만든 함수를 다른 프로그램에서도 쓴다</td></tr>
      <tr><td>모듈화</td><td>프로그램을 작은 부품으로 나눠 개발·유지보수가 쉬워진다</td></tr></table>`},
    {t:"key", h:"함수는 ①서로 다른 이름을 가지고 ②특정 작업을 수행하며 ③입력을 받고 결과를 반환할 수 있다. 컴파일러가 미리 제공하는 함수를 <b>라이브러리 함수</b>(printf 등)라 한다."}
  ]},
  { id:"c8-2", title:"함수 정의와 호출", en:"define & call",
    blocks:[
    {t:"p", h:"함수 정의는 <b>반환형 · 함수이름 · 매개변수 · 몸체</b>로 이루어진다. 반환형은 함수가 돌려주는 데이터의 종류, 반환값이 없으면 <code>void</code>."},
    {t:"code", cap:"별 출력 함수", s:R`#include <stdio.h>

void print_stars()     // 반환값 없음(void), 매개변수 없음
{
    for (int i = 0; i < 30; i++)
        printf("*");
}

int main(void)
{
    print_stars();                 // 함수 호출
    printf("\nHello World!\n");
    print_stars();
    printf("\n");
    return 0;
}`,
     note:"<code>print_stars()</code>를 정의해 두고 main에서 <b>두 번 호출</b>했다. 같은 작업(별 30개)을 반복 코드 없이 재사용한다. 함수 이름 뒤 <code>( )</code>로 호출한다."},
    {t:"out", h:"******************************\nHello World!\n******************************"}
  ]},
  { id:"c8-3", title:"인수·매개변수·반환값", en:"argument, parameter, return",
    blocks:[
    {t:"table", h:`<table><tr><th>용어</th><th>뜻</th></tr>
      <tr><td><b>인수</b>(argument)</td><td>호출할 때 함수에 실제로 넘기는 값</td></tr>
      <tr><td><b>매개변수</b>(parameter)</td><td>그 값을 받는, 함수 쪽 변수</td></tr>
      <tr><td><b>반환값</b>(return value)</td><td>함수가 호출한 곳으로 돌려주는 결과 (하나만 가능)</td></tr></table>`},
    {t:"key", h:"인수와 매개변수의 <b>개수와 순서가 일치</b>해야 한다. 반환값은 <code>return 수식;</code> 으로 돌려주며, 여러 개가 아니라 <b>단 하나</b>만 반환할 수 있다."},
    {t:"code", cap:"max — 더 큰 값 반환", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int max(int x, int y)   // 두 정수를 받아 큰 값을 반환
{
    if (x > y)
        return x;
    else
        return y;
}

int main(void)
{
    int x, y;
    printf("정수를 입력하시오: ");
    scanf("%d", &x);
    printf("정수를 입력하시오: ");
    scanf("%d", &y);

    int larger = max(x, y);   // 반환값을 변수에 담기
    printf("더 큰값은 %d입니다. \n", larger);
    return 0;
}`,
     note:"main에서 넘긴 <code>x, y</code>(인수)가 max의 <code>x, y</code>(매개변수)로 복사된다. max는 큰 값을 <code>return</code>하고, main은 그 반환값을 <code>larger</code>에 받아 출력한다. 10과 35 → 35."},
    {t:"out", h:"정수를 입력하시오: 10\n정수를 입력하시오: 35\n더 큰값은 35입니다."}
  ]},
  { id:"c8-4", title:"여러 함수 조합 — 정수 합", en:"composing functions",
    blocks:[
    {t:"p", h:"작은 함수를 여러 개 만들어 조합하면 main이 간결해진다. '정수를 받는 함수'와 '더하는 함수'를 따로 만들어 쓴다."},
    {t:"code", cap:"get_integer + add", s:R`#include <stdio.h>

int get_integer()      // 정수를 입력받아 반환
{
    int value;
    printf("정수를 입력하시오: ");
    scanf("%d", &value);
    return value;
}

int add(int x, int y)  // 두 수의 합을 반환
{
    return x + y;
}

int main(void)
{
    int x = get_integer();
    int y = get_integer();
    int sum = add(x, y);
    printf("두수의 합은 %d입니다. \n", sum);
    return 0;
}`,
     note:"입력·계산을 각각 함수로 분리했다. main은 '무엇을 하는지'만 읽히고 '어떻게'는 각 함수가 담당한다 — 이것이 모듈화의 이점이다."},
    {t:"out", h:"정수를 입력하시오: 10\n정수를 입력하시오: 20\n두수의 합은 30입니다."}
  ]},
  { id:"c8-5", title:"Lab — 온도 변환기", en:"temperature converter",
    blocks:[
    {t:"p", h:"메뉴를 보여 주고 선택에 따라 섭씨↔화씨를 변환한다. 변환 공식을 <code>C2F</code>, <code>F2C</code> 두 함수로 분리했다."},
    {t:"code", cap:"온도 변환기 전체 코드", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

void printOptions()
{
    printf(" 'c' 섭씨온도에서 화씨온도로 변환\n");
    printf(" 'f' 화씨온도에서 섭씨온도로 변환\n");
    printf(" 'q' 종료\n");
}
double C2F(double c_temp) { return 9.0 / 5.0 * c_temp + 32; }
double F2C(double f_temp) { return (f_temp - 32.0) * 5.0 / 9.0; }

int main(void)
{
    char choice;
    double temp;
    while (1) {
        printOptions();
        printf("메뉴에서 선택하세요.");
        choice = getchar();
        if (choice == 'q') break;
        else if (choice == 'c') {
            printf("섭씨온도: ");
            scanf("%lf", &temp);
            printf("화씨온도: %lf \n", C2F(temp));
        }
        else if (choice == 'f') {
            printf("화씨온도: ");
            scanf("%lf", &temp);
            printf("섭씨온도: %lf \n", F2C(temp));
        }
        getchar();  // 엔터키(남은 \n) 제거용
    }
    return 0;
}`,
     note:"변환 공식을 함수로 빼서 main의 흐름이 단순해졌다. <code>getchar()</code>는 문자 하나를 읽는데, scanf 뒤 입력 버퍼에 남은 엔터키(<code>\\n</code>)를 치우려고 끝에 한 번 더 호출한다. 'q'를 고르면 <code>break</code>로 종료."},
    {t:"out", h:"메뉴에서 선택하세요. f\n화씨온도: 100\n섭씨온도: 37.777778"}
  ]},
  { id:"c8-6", title:"함수 원형(prototype)", en:"function prototype",
    blocks:[
    {t:"p", h:"함수는 호출되기 <b>전에</b> 컴파일러가 그 존재를 알아야 한다. 정의가 main보다 아래에 있으면 오류가 난다. 이를 막으려고 위쪽에 <b>함수 원형</b>을 선언한다."},
    {t:"code", cap:"원형 선언으로 해결", s:R`#include <stdio.h>
double c_to_f(double c_temp);   // ← 함수 원형(선언)

int main(void)
{
    printf("섭씨 %lf도는 화씨 %lf입니다. \n", 36.0, c_to_f(36.0));
    return 0;
}

double c_to_f(double c_temp)    // 실제 정의는 아래에
{
    return 9.0 / 5.0 * c_temp + 32;
}`,
     note:"함수 원형은 <b>함수 헤더 + 세미콜론</b>이다(매개변수 이름은 생략 가능, 타입만 적어도 됨). 컴파일러에게 '이런 이름·매개변수·반환형의 함수가 곧 나온다'고 미리 알려 준다. 정의가 호출보다 위에 있으면 원형이 없어도 되지만, 원형을 쓰는 것이 일반적이다."},
    {t:"out", h:"섭씨 36.000000도는 화씨 96.800000입니다."}
  ]},
  { id:"c8-7", title:"라이브러리 함수 — 난수", en:"rand / srand",
    blocks:[
    {t:"p", h:"<b>라이브러리 함수</b>는 컴파일러가 제공하는 함수다(입출력·수학·문자열·시간 등). <code>rand()</code>는 0~RAND_MAX의 난수를 만든다(<code>stdlib.h</code>)."},
    {t:"code", cap:"동전 던지기 100번", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdlib.h>
#include <stdio.h>
#include <time.h>

int coin_toss(void)       // 0 또는 1 반환
{
    return rand() % 2;
}

int main(void)
{
    int heads = 0, tails = 0;
    srand(time(NULL));     // 시드 설정(실행마다 다르게)

    for (int toss = 0; toss < 100; toss++) {
        if (coin_toss() == 1)
            heads++;
        else
            tails++;
    }
    printf("동전의 앞면: %d \n", heads);
    printf("동전의 뒷면: %d \n", tails);
    return 0;
}`,
     note:"<code>rand() % 2</code>는 0 또는 1 → 앞/뒤. <code>srand(time(NULL))</code>로 현재 시각을 시드로 주지 않으면 실행할 때마다 같은 결과가 나온다. 범위를 1~45로 바꾸면 <code>1 + rand()%45</code> 로 로또 번호도 만들 수 있다."},
    {t:"out", h:"동전의 앞면: 53 \n동전의 뒷면: 47"}
  ]},
  { id:"c8-8", title:"수학 라이브러리 함수", en:"math.h",
    blocks:[
    {t:"p", h:"<code>math.h</code>에는 유용한 수학 함수가 많다."},
    {t:"table", h:`<table><tr><th>함수</th><th>기능</th><th>예</th></tr>
      <tr><td><code>floor(x)</code></td><td>내림</td><td>floor(1.6)=1.0</td></tr>
      <tr><td><code>ceil(x)</code></td><td>올림</td><td>ceil(1.6)=2.0</td></tr>
      <tr><td><code>fabs(x)</code></td><td>실수 절대값</td><td>fabs(-12.0)=12.0</td></tr>
      <tr><td><code>pow(x,y)</code></td><td>거듭제곱 xʸ</td><td>pow(10,3)=1000</td></tr>
      <tr><td><code>sqrt(x)</code></td><td>제곱근</td><td>sqrt(64)=8</td></tr>
      <tr><td><code>sin/cos/tan</code></td><td>삼각함수(라디안)</td><td>sin(π/2)=1</td></tr></table>`},
    {t:"code", cap:"Lab — 나무 높이 측정", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <math.h>
#include <stdio.h>

int main(void)
{
    double height, distance, tree_height, degrees, radians;

    printf("나무와의 길이(단위는 미터): ");
    scanf("%lf", &distance);
    printf("측정자의 키(단위는 미터): ");
    scanf("%lf", &height);
    printf("각도(단위는 도): ");
    scanf("%lf", &degrees);

    radians = degrees * (3.141592 / 180.0);  // 도 → 라디안
    tree_height = tan(radians) * distance + height;
    printf("나무의 높이(단위는 미터): %lf \n", tree_height);
    return 0;
}`,
     note:"나무 높이 H = 측정자 키 + tan(각도) × 거리. C의 삼각함수는 <b>라디안</b>을 쓰므로 <code>도 × π/180</code>으로 변환해야 한다. 거리 4.2m, 키 1.8m, 각도 62° → 약 9.7m."},
    {t:"out", h:"나무와의 길이(단위는 미터): 4.2\n측정자의 키(단위는 미터): 1.8\n각도(단위는 도): 62\n나무의 높이(단위는 미터): 9.699047"}
  ]}
]},

/* =========================== 9장 =========================== */
{ id:"ch9", no:9, title:"함수와 변수", color:4,
  summary:"변수의 범위·생존시간, 지역/전역변수, static·extern, 재귀 호출",
  sections:[
  { id:"c9-1", title:"변수의 속성", en:"variable attributes",
    blocks:[
    {t:"p", h:"변수는 이름·타입·크기·값 외에 세 가지 속성을 더 가진다."},
    {t:"table", h:`<table><tr><th>속성</th><th>뜻</th></tr>
      <tr><td><b>범위</b>(scope)</td><td>변수를 쓸 수 있는 영역(가시성)</td></tr>
      <tr><td><b>생존 시간</b>(lifetime)</td><td>메모리에 존재하는 기간</td></tr>
      <tr><td><b>연결</b>(linkage)</td><td>다른 영역의 변수와 연결되는지</td></tr></table>`}
  ]},
  { id:"c9-2", title:"지역 변수", en:"local variable",
    blocks:[
    {t:"p", h:"<b>지역 변수(local variable)</b>는 블록 <code>{ }</code> 안에 선언되는 변수다. 그 블록 안에서만 쓸 수 있고, 블록이 끝나면 사라진다. 블록에 들어갈 때마다 새로 만들어진다."},
    {t:"code", cap:"블록마다 새로 생성", s:R`#include <stdio.h>

int main(void)
{
    int i;
    for (i = 0; i < 5; i++)
    {
        int temp = 1;   // 매 반복마다 새로 생성·초기화
        printf("temp = %d\n", temp);
        temp++;
    }
    return 0;
}`,
     note:"<code>temp</code>는 for 블록이 돌 때마다 <b>새로 만들어지고 1로 초기화</b>된다. 안에서 <code>temp++</code>를 해도 다음 반복에선 다시 1부터 시작하므로 출력은 모두 'temp = 1'."},
    {t:"out", h:"temp = 1\ntemp = 1\ntemp = 1\ntemp = 1\ntemp = 1"},
    {t:"warn", h:"지역 변수는 초기화하지 않으면 <b>쓰레기 값</b>(의미 없는 값)을 가진다. 반드시 초기화하고 써야 한다."}
  ]},
  { id:"c9-3", title:"매개변수와 call by value", en:"call by value",
    blocks:[
    {t:"p", h:"함수의 매개변수도 일종의 지역 변수다. 다른 점은 호출 시 <b>인수 값으로 초기화</b>된다는 것. C는 <b>값에 의한 호출(call by value)</b>이라, 인수의 '복사본'이 전달된다."},
    {t:"code", cap:"원본은 바뀌지 않는다", s:R`#include <stdio.h>
void inc(int counter);

int main(void)
{
    int i = 10;
    printf("함수 호출전 i=%d\n", i);
    inc(i);                 // i의 값(10)만 복사해 전달
    printf("함수 호출후 i=%d\n", i);
    return 0;
}

void inc(int counter)
{
    counter++;   // 복사본만 증가, 원본 i는 그대로
}`,
     note:"<code>inc(i)</code>는 i의 <b>값 10을 복사</b>해 counter에 넣는다. 함수 안에서 counter를 증가시켜도 main의 i는 영향이 없다 — 복사본을 바꿨을 뿐이기 때문. 이것이 call by value의 핵심이다."},
    {t:"out", h:"함수 호출전 i=10\n함수 호출후 i=10"}
  ]},
  { id:"c9-4", title:"전역 변수", en:"global variable",
    blocks:[
    {t:"p", h:"<b>전역 변수(global variable)</b>는 함수 바깥에 선언되며, 범위가 <b>소스 파일 전체</b>다. 어느 함수에서나 접근할 수 있고, 초기화하지 않아도 자동으로 <b>0</b>으로 시작한다."},
    {t:"code", cap:"전역 변수 공유", s:R`#include <stdio.h>
int A;   // 전역 변수(초기값 0)
int B;

int add()
{
    return A + B;   // 전역 변수를 함수 안에서 사용
}

int main()
{
    int answer;
    A = 5;
    B = 7;
    answer = add();
    printf("%d + %d = %d\n", A, B, answer);
    return 0;
}`,
     note:"<code>A</code>, <code>B</code>는 함수 밖에 있어 main과 add가 공유한다. add는 매개변수 없이도 전역 변수를 직접 읽는다. 전역 변수는 선언만 해도 0으로 초기화된다."},
    {t:"out", h:"5 + 7 = 12"},
    {t:"key", h:"같은 이름의 전역·지역 변수가 있으면, 블록 안에서는 <b>지역 변수가 우선</b>한다. 거의 모든 함수가 쓰는 공통 데이터만 전역으로 두고, 일부만 쓰는 값은 인수로 전달하는 것이 좋다."}
  ]},
  { id:"c9-5", title:"저장 유형 — static", en:"storage class",
    blocks:[
    {t:"p", h:"변수의 생존 기간은 <b>자동 할당</b>(블록 들어갈 때 생성·나올 때 소멸)과 <b>정적 할당</b>(프로그램 내내 유지)으로 나뉜다. 저장 유형 지정자로 조절한다 — <code>auto</code>, <code>register</code>, <code>static</code>, <code>extern</code>."},
    {t:"table", h:`<table><tr><th>지정자</th><th>의미</th></tr>
      <tr><td><code>auto</code></td><td>자동 변수(지역 변수 기본값, 생략 가능)</td></tr>
      <tr><td><code>register</code></td><td>CPU 레지스터에 저장(빠름)</td></tr>
      <tr><td><code>static</code></td><td>정적 변수 — 값이 호출 사이에 유지됨</td></tr>
      <tr><td><code>extern</code></td><td>다른 파일/영역의 전역 변수를 참조</td></tr></table>`},
    {t:"code", cap:"static 지역 변수", s:R`#include <stdio.h>

void sub() {
    static int scount = 0;   // 정적: 호출 사이에 값 유지
    int acount = 0;          // 자동: 매번 0으로 재생성
    printf("scount = %d\t", scount);
    printf("acount = %d\n", acount);
    scount++;
    acount++;
}

int main(void) {
    sub();
    sub();
    sub();
    return 0;
}`,
     note:"<code>acount</code>는 호출마다 0으로 다시 태어나 항상 0이지만, <code>static</code>이 붙은 <code>scount</code>는 <b>딱 한 번 초기화</b>되고 이전 값을 기억한다. 그래서 0 → 1 → 2로 누적된다. 호출 횟수 세기, 한 번만 초기화하기(네트워크 init) 등에 쓴다."},
    {t:"out", h:"scount = 0\tacount = 0\nscount = 1\tacount = 0\nscount = 2\tacount = 0"},
    {t:"ex", h:"은행 계좌 잔고도 static으로: <code>void save(int amount){ static long balance = 0; balance += amount; … }</code> — 함수가 여러 번 호출돼도 balance가 유지되어 누적 잔고를 기억한다."}
  ]},
  { id:"c9-6", title:"재귀 호출 — 팩토리얼", en:"recursion",
    blocks:[
    {t:"p", h:"<b>재귀(recursion)</b>는 함수가 <b>자기 자신을 호출</b>하는 것이다. n! = n × (n−1)! 처럼 '자기보다 작은 문제'로 정의되는 경우에 자연스럽다. 반드시 끝나는 조건(종료 조건)이 있어야 한다."},
    {t:"code", cap:"재귀 팩토리얼", s:R`#include <stdio.h>

long factorial(int n)
{
    printf("factorial(%d)\n", n);
    if (n <= 1) return 1;                 // 종료 조건
    else return n * factorial(n - 1);     // 자기 자신 호출
}

int main(void)
{
    int n;
    printf("정수를 입력하시오:");
    scanf("%d", &n);
    printf("%d!은 %ld입니다.\n", n, factorial(n));
    return 0;
}`,
     note:"<code>factorial(5)</code>는 5 × factorial(4), 그것은 4 × factorial(3)… 이렇게 <code>n&lt;=1</code>이 될 때까지 파고들었다가(①~⑤) 되돌아 나오며 곱을 완성한다. 종료 조건 <code>if(n&lt;=1) return 1</code>이 없으면 무한 재귀로 멈추지 않는다."},
    {t:"out", h:"정수를 입력하시오:5\nfactorial(5)\nfactorial(4)\nfactorial(3)\nfactorial(2)\nfactorial(1)\n5!은 120입니다."}
  ]},
  { id:"c9-7", title:"재귀 — 2진수 출력과 GCD", en:"binary & gcd",
    blocks:[
    {t:"p", h:"C에는 2진수 출력 기능이 없지만 재귀로 구현할 수 있다. 몫으로 먼저 재귀 호출한 뒤 나머지를 출력하면, 2진수 자릿수가 올바른 순서(상위→하위)로 나온다."},
    {t:"code", cap:"2진수 출력", s:R`#include <stdio.h>

void print_binary(int x)
{
    if (x > 0)
    {
        print_binary(x / 2);   // 먼저 상위 자리로 재귀
        printf("%d", x % 2);   // 그 다음 현재 자리 출력
    }
}

int main(void)
{
    print_binary(9);   // 1001
    return 0;
}`,
     note:"<code>print_binary(x/2)</code>를 먼저 부르므로 가장 깊은(=최상위 비트) 호출이 먼저 출력된다. 9 → 4 → 2 → 1 순으로 파고든 뒤 되돌아 나오며 1,0,0,1을 출력해 '1001'이 된다."},
    {t:"out", h:"1001"},
    {t:"code", cap:"재귀 최대공약수(유클리드)", s:R`#include <stdio.h>

int gcd(int x, int y)
{
    if (y == 0)
        return x;                // 종료 조건
    else
        return gcd(y, x % y);    // y와 (x%y)의 GCD로 축소
}

int main(void)
{
    printf("%d\n", gcd(30, 20));
    return 0;
}`,
     note:"x와 y의 GCD는 y와 (x%y)의 GCD와 같다는 성질을 그대로 재귀로 옮겼다. gcd(30,20) → gcd(20,10) → gcd(10,0) → 10. y가 0이 되는 순간의 x가 답이다. 7장의 while 버전과 같은 알고리즘을 재귀로 표현한 것."},
    {t:"out", h:"10"}
  ]},
  { id:"c9-8", title:"하노이의 탑", en:"Tower of Hanoi",
    blocks:[
    {t:"p", h:"막대 A의 원판 n개를 막대 C로 옮기는 문제. 규칙: ①한 번에 한 개 ②맨 위 원판만 ③작은 원판 위에 큰 원판 불가. 재귀로 우아하게 풀린다."},
    {t:"key", h:"핵심 아이디어: ①위쪽 n−1개를 (C를 경유해) B로 옮기고 → ②맨 아래 원판을 C로 옮긴 뒤 → ③B의 n−1개를 (A를 경유해) C로 옮긴다. 각 'n−1개 옮기기'가 다시 같은 문제라 재귀가 된다."},
    {t:"code", cap:"하노이의 탑 전체 코드", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

void hanoi_tower(int n, char from, char tmp, char to);

int main(void)
{
    hanoi_tower(3, 'A', 'B', 'C');   // 원판 3개를 A에서 C로
    return 0;
}

// from의 원판 n개를 tmp를 거쳐 to로 옮긴다
void hanoi_tower(int n, char from, char tmp, char to)
{
    if (n == 1)
        printf("원판 1을 %c에서 %c으로 옮긴다.\n", from, to);
    else
    {
        hanoi_tower(n - 1, from, to, tmp);   // ① n-1개를 B로
        printf("원판 %d을 %c에서 %c으로 옮긴다.\n", n, from, to); // ② 큰 원판
        hanoi_tower(n - 1, tmp, from, to);   // ③ n-1개를 C로
    }
}`,
     note:"<code>n==1</code>이면 그냥 옮기면 되고(종료 조건), 아니면 '위 n−1개 옮기기 → 큰 원판 옮기기 → 다시 n−1개 옮기기' 세 단계로 쪼갠다. 매개변수의 <code>from/tmp/to</code> 자리를 바꿔 호출하는 것이 묘미다. 원판 3개면 총 7번 이동한다(2ⁿ−1)."},
    {t:"out", h:"원판 1을 A에서 C으로 옮긴다.\n원판 2을 A에서 B으로 옮긴다.\n원판 1을 C에서 B으로 옮긴다.\n원판 3을 A에서 C으로 옮긴다.\n원판 1을 B에서 A으로 옮긴다.\n원판 2을 B에서 C으로 옮긴다.\n원판 1을 A에서 C으로 옮긴다."}
  ]}
]},

/* =========================== 10~14장 =========================== */
{ id:"ch10", no:10, title:"배열", color:1,
  summary:"배열 선언과 초기화, 인덱스, 배열과 함수, 정렬과 탐색, 2차원 배열, 틱택토",
  sections:[
  { id:"c10-1", title:"배열의 필요성과 선언", en:"array declaration",
    blocks:[
    {t:"p", h:`변수가 10개 필요할 때 <code>s0, s1, ... s9</code>처럼 이름을 하나씩 붙이면 다루기 어렵다. <b>배열(array)</b>은 같은 자료형의 변수 여러 개를 이름 하나로 묶어 한 번에 만드는 방법이다. 변수가 집 한 채라면 배열은 호수가 붙은 아파트 한 동이다.`},
    {t:"table", h:`<table><tr><th>구분</th><th>코드</th><th>변수 이름</th></tr>
      <tr><td>일반 변수 10개</td><td><code>int s0; int s1; ... int s9;</code></td><td>s0, s1, ..., s9 (각각 다른 이름)</td></tr>
      <tr><td>배열</td><td><code>int s[10];</code></td><td>s 하나에 번호 0~9</td></tr></table>`},
    {t:"table", h:`<table><tr><th colspan="3">배열 선언 형식</th></tr>
      <tr><td><code>int</code></td><td><code>scores</code></td><td><code>[10];</code></td></tr>
      <tr><td>자료형</td><td>배열 이름</td><td>요소의 개수</td></tr></table>`},
    {t:"p", h:`선언 예는 다음과 같다. 대괄호 안의 수만큼 같은 자료형의 칸이 이어서 만들어진다.`},
    {t:"table", h:`<table><tr><th>선언</th><th>뜻</th></tr>
      <tr><td><code>int score[60];</code></td><td>60개의 int형 값을 가지는 배열 score</td></tr>
      <tr><td><code>float cost[12];</code></td><td>12개의 float형 값을 가지는 배열 cost</td></tr>
      <tr><td><code>char name[50];</code></td><td>50개의 char형 값을 가지는 배열 name</td></tr></table>`},
    {t:"table", h:`<table><tr><th colspan="10"><code>int scores[10];</code> 의 메모리 모습</th></tr>
      <tr><td>scores[0]</td><td>scores[1]</td><td>scores[2]</td><td>scores[3]</td><td>scores[4]</td><td>scores[5]</td><td>scores[6]</td><td>scores[7]</td><td>scores[8]</td><td>scores[9]</td></tr>
      <tr><td colspan="10">각 칸에 int형 정수를 하나씩 저장할 수 있다. 칸은 메모리에 붙어서 늘어선다.</td></tr></table>`},
    {t:"key", h:`배열의 각 칸을 <b>배열 원소</b>라 하고, 원소의 번호를 <b>인덱스(index)</b>라 한다. 인덱스는 0부터 시작하므로 원소가 n개인 배열의 첫 원소는 0번, 마지막 원소는 n-1번이다.`},
    {t:"warn", h:`배열의 크기는 반드시 <b>양의 정수 상수</b>로 적는다. 변수를 크기로 쓰거나(이 강의 기준), 음수나 실수를 쓰거나, 크기를 빼면 컴파일 오류다.
      <br><code>int scores[];</code> 오류, 크기를 지정해야 함
      <br><code>int scores[size];</code> 오류, 크기를 변수로 할 수 없음
      <br><code>int scores[-2];</code> 오류, 크기가 음수
      <br><code>int scores[6.7];</code> 오류, 크기가 실수`},
    {t:"ex", h:`<b>기호 상수</b>로 크기를 적는 습관이 좋다. <code>#define SIZE 10</code> 다음에 <code>int scores[SIZE];</code> 로 선언하면, 크기를 바꿀 때 <code>#define</code> 한 줄만 고치면 된다. 프로그램의 다른 부분을 수정하지 않아도 된다.`}
  ]},
  { id:"c10-2", title:"배열 원소 접근과 인덱스", en:"element & index",
    blocks:[
    {t:"p", h:`원소는 <code>배열이름[인덱스]</code> 형태로 접근하고, 일반 변수처럼 값을 대입하거나 읽는다. 인덱스에는 정수 변수나 정수 수식, 다른 배열의 원소도 쓸 수 있다.`},
    {t:"table", h:`<table><tr><th>코드</th><th>설명</th></tr>
      <tr><td><code>scores[5] = 80;</code></td><td>6번째 칸(인덱스 5)에 80 저장</td></tr>
      <tr><td><code>scores[1] = scores[0];</code></td><td>0번 칸의 값을 1번 칸에 복사</td></tr>
      <tr><td><code>scores[i] = 100;</code></td><td>i는 정수 변수</td></tr>
      <tr><td><code>scores[i+2] = 100;</code></td><td>수식이 인덱스가 된다</td></tr>
      <tr><td><code>scores[index[3]] = 30;</code></td><td>배열 원소의 값이 인덱스가 된다</td></tr></table>`},
    {t:"code", cap:"배열 선언과 원소 대입", s:R`#include <stdio.h>

int main(void)
{
    int i;
    int scores[5];

    scores[0] = 10;
    scores[1] = 20;
    scores[2] = 30;
    scores[3] = 40;
    scores[4] = 50;

    for (i = 0; i < 5; i++)
        printf("scores[%d]=%d\n", i, scores[i]);
    return 0;
}`,
     note:`원소 5개짜리 배열에 0번부터 4번까지 값을 하나씩 넣고, for 문으로 인덱스 i를 0부터 4까지 늘리며 출력한다. 선언만 하고 값을 넣지 않은 원소는 쓰레기 값을 가진다.`},
    {t:"out", h:"scores[0]=10\nscores[1]=20\nscores[2]=30\nscores[3]=40\nscores[4]=50"},
    {t:"code", cap:"배열 원소를 인덱스로 사용", s:R`#include <stdio.h>

int main(void)
{
    int i;
    int scores[5];
    int index[4] = { 0, 1, 2, 3 };

    scores[0] = 10;
    scores[1] = 20;
    scores[2] = 30;
    scores[3] = 40;
    scores[index[3]] = 50;   // 인덱스 자리에 배열 원소
    scores[4] = 60;

    for (i = 0; i < 5; i++)
        printf("scores[%d]=%d\n", i, scores[i]);
    return 0;
}`,
     note:`<code>index[3]</code>의 값이 3이므로 <code>scores[index[3]] = 50;</code> 은 <code>scores[3] = 50;</code> 과 같다. 앞에서 넣은 40이 50으로 덮어써진 것이 출력에 나타난다.`},
    {t:"out", h:"scores[0]=10\nscores[1]=20\nscores[2]=30\nscores[3]=50\nscores[4]=60"}
  ]},
  { id:"c10-3", title:"배열과 반복문", en:"array & loop",
    blocks:[
    {t:"p", h:`배열의 가장 큰 장점은 반복문으로 원소를 한꺼번에 처리할 수 있다는 점이다. 원소 5개를 0으로 만들 때 대입문을 5번 쓰는 대신 for 문 하나로 끝낸다.`},
    {t:"table", h:`<table><tr><th>대입문 5개</th><th>for 문</th></tr>
      <tr><td><code>scores[0] = 0;<br>scores[1] = 0;<br>scores[2] = 0;<br>scores[3] = 0;<br>scores[4] = 0;</code></td>
      <td><code>#define SIZE 5<br>...<br>for (i = 0; i &lt; SIZE; i++)<br>&nbsp;&nbsp;&nbsp;&nbsp;scores[i] = 0;</code></td></tr></table>`},
    {t:"code", cap:"배열을 난수로 채우기", s:R`#include <stdio.h>
#include <stdlib.h>
#define SIZE 5

int main(void)
{
    int i;
    int scores[SIZE];

    for (i = 0; i < SIZE; i++)
        scores[i] = rand() % 100;   // 0~99 난수

    for (i = 0; i < SIZE; i++)
        printf("scores[%d]=%d\n", i, scores[i]);
    return 0;
}`,
     note:`첫 번째 for 문이 <code>rand() % 100</code> 으로 0~99 사이 난수를 원소마다 넣고, 두 번째 for 문이 출력한다. 반복 횟수와 배열 크기를 모두 <code>SIZE</code>로 맞추면 크기를 바꿀 때 한 곳만 고치면 된다. rand()의 결과는 컴파일러와 운영체제마다 다르다. 아래는 슬라이드의 실행 결과다.`},
    {t:"out", h:"scores[0]=41\nscores[1]=67\nscores[2]=34\nscores[3]=0\nscores[4]=69"},
    {t:"code", cap:"성적 평균 계산하기", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#define STUDENTS 10

int main(void)
{
    int scores[STUDENTS];
    int sum = 0;
    int i, average;

    for (i = 0; i < STUDENTS; i++)
    {
        printf("학생들의 성적을 입력하시오: ");
        scanf("%d", &scores[i]);
    }
    for (i = 0; i < STUDENTS; i++)
        sum += scores[i];   // 합계 누적

    average = sum / STUDENTS;
    printf("성적 평균 = %d\n", average);
    return 0;
}`,
     note:`입력은 <code>scanf("%d", &amp;scores[i])</code> 로 원소의 주소를 넘겨 받는다. 합계를 구한 뒤 학생 수로 나누는데 int끼리의 나눗셈이므로 소수점 아래는 버려진다. 슬라이드의 실행 화면은 5명을 입력한 모습(10, 20, 30, 40, 50, 평균 30)으로 줄여 놓았지만 코드의 STUDENTS는 10이다. 아래는 10, 20, ... 100을 입력한 실제 결과다.`},
    {t:"out", h:"학생들의 성적을 입력하시오: 10\n학생들의 성적을 입력하시오: 20\n학생들의 성적을 입력하시오: 30\n학생들의 성적을 입력하시오: 40\n학생들의 성적을 입력하시오: 50\n학생들의 성적을 입력하시오: 60\n학생들의 성적을 입력하시오: 70\n학생들의 성적을 입력하시오: 80\n학생들의 성적을 입력하시오: 90\n학생들의 성적을 입력하시오: 100\n성적 평균 = 55"},
    {t:"p", h:`<b>잘못된 인덱스</b>는 배열에서 가장 흔한 실수다. 인덱스가 배열의 크기를 벗어나면 프로그램에 치명적인 오류가 생긴다. C 컴파일러는 인덱스 범위를 검사하지 않으므로 범위를 지키는 책임은 프로그래머에게 있다.`},
    {t:"table", h:`<table><tr><th colspan="6"><code>int scores[5];</code> 에서 <code>scores[5] = 60;</code> 을 실행하면</th></tr>
      <tr><td>scores[0]<br>10</td><td>scores[1]<br>20</td><td>scores[2]<br>30</td><td>scores[3]<br>40</td><td>scores[4]<br>50</td><td>scores[5]<br>배열 밖</td></tr>
      <tr><td colspan="5">올바른 인덱스 범위는 0~4</td><td>존재하지 않는 곳에 60을 쓴다</td></tr></table>`},
    {t:"warn", h:`원소가 5개인 배열의 마지막 인덱스는 4다. <code>scores[5] = 60;</code> 은 배열 바로 뒤의 다른 변수를 망가뜨리거나 프로그램을 비정상 종료시킨다. 반복문 조건은 <code>i &lt; SIZE</code> 로 쓰고 <code>i &lt;= SIZE</code> 로 쓰지 않도록 주의한다.`},
    {t:"ex", h:`<b>중간점검</b>
      <br>① 변수 여러 개 대신 배열을 쓰는 이유는 같은 자료형의 변수를 이름 하나로 묶어 반복문으로 한꺼번에 다룰 수 있기 때문이다.
      <br>② n개짜리 배열의 첫 원소 번호는 0.
      <br>③ 마지막 원소 번호는 n-1.
      <br>④ 원소의 번호 혹은 위치를 인덱스라 한다.
      <br>⑤ 크기보다 큰 인덱스를 쓰면 존재하지 않는 곳을 읽고 쓰게 되어 치명적인 오류가 난다.
      <br>⑥ 배열의 크기를 변수로 나타낼 수 없다. 상수나 기호 상수로 적는다.`}
  ]},
  { id:"c10-4", title:"배열의 초기화", en:"initialization",
    blocks:[
    {t:"p", h:`배열을 선언하면서 중괄호 안에 초기값을 쉼표로 나열해 원소에 값을 넣을 수 있다.`},
    {t:"code", cap:"모든 원소에 초기값 주기", s:R`#include <stdio.h>

int main(void)
{
    int scores[5] = { 31, 63, 62, 87, 14 };
    int i;

    for (i = 0; i < 5; i++)
        printf("scores[%d] = %d\n", i, scores[i]);
    return 0;
}`,
     note:`중괄호 안의 값이 앞에서부터 <code>scores[0]</code>, <code>scores[1]</code>, ... 순서로 들어간다.`},
    {t:"out", h:"scores[0] = 31\nscores[1] = 63\nscores[2] = 62\nscores[3] = 87\nscores[4] = 14"},
    {t:"code", cap:"일부 원소만 초기화", s:R`#include <stdio.h>

int main(void)
{
    int scores[5] = { 31, 63 };   // 나머지는 0
    int i;

    for (i = 0; i < 5; i++)
        printf("scores[%d] = %d\n", i, scores[i]);
    return 0;
}`,
     note:`초기값을 일부만 주면 나머지 원소는 0으로 초기화된다.`},
    {t:"out", h:"scores[0] = 31\nscores[1] = 63\nscores[2] = 0\nscores[3] = 0\nscores[4] = 0"},
    {t:"code", cap:"초기값을 주지 않으면", s:R`#include <stdio.h>

void print_array(int a[], int size)
{
    int i;

    for (i = 0; i < size; i++)
        printf("scores[%d] = %d\n", i, a[i]);
}

int main(void)
{
    int scores[5];   // 초기화 없음

    print_array(scores, 5);
    return 0;
}`,
     note:`배열을 지역 변수로 선언하고 초기값을 주지 않으면 원소들이 <b>쓰레기 값</b>(이전에 메모리에 남아 있던 값)을 가진다. 실행할 때마다 값이 다를 수 있다. 아래는 슬라이드의 실행 결과다(슬라이드는 main에서 바로 출력하지만, 컴파일러가 초기화 안 된 배열 사용을 경고하므로 출력을 함수로 분리했다).`},
    {t:"out", h:"scores[0] = 4206620\nscores[1] = 0\nscores[2] = 4206636\nscores[3] = 2018779649\nscores[4] = 1"},
    {t:"key", h:`배열의 크기를 비워 두고 초기값만 적으면 <b>초기값의 개수가 배열의 크기</b>가 된다. <code>int scores[] = { 10, 20, 30, 40, 50 };</code> 은 원소 5개짜리 배열이다.`},
    {t:"warn", h:`배열 전체를 10으로 초기화하려고 <code>int scores[10] = { 10 };</code> 이라 쓰면 첫 원소만 10이고 나머지 9개는 0이 된다. 같은 값을 모두 채우려면 for 문을 쓴다. 중괄호 대입은 <b>선언할 때만</b> 가능해서, 선언 뒤에 <code>scores = { 6, 7, 8 };</code> 처럼 쓰면 컴파일 오류다. 이미 만든 배열은 원소마다 따로 대입한다.`},
    {t:"code", cap:"배열 원소의 개수 계산", s:R`#include <stdio.h>

int main(void)
{
    int scores[] = { 1, 2, 3, 4, 5, 6 };
    int i, size;

    size = sizeof(scores) / sizeof(scores[0]);   // 원소 개수 계산
    for (i = 0; i < size; i++)
        printf("%d ", scores[i]);
    printf("\n");
    return 0;
}`,
     note:`<code>sizeof(scores)</code> 는 배열 전체의 바이트 수(24바이트), <code>sizeof(scores[0])</code> 는 원소 하나의 바이트 수(4바이트)다. 24를 4로 나누면 원소 개수 6이 나온다. 초기값만 바꿔도 반복 횟수가 자동으로 맞춰진다.`},
    {t:"out", h:"1 2 3 4 5 6 "},
    {t:"table", h:`<table><tr><th>배열 전체 크기</th><th>원소 하나의 크기</th><th>원소 개수</th></tr>
      <tr><td><code>sizeof(scores)</code> = 24</td><td><code>sizeof(scores[0])</code> = 4</td><td>24 / 4 = 6</td></tr></table>`},
    {t:"ex", h:`<b>중간점검</b>
      <br>① <code>int a[6] = { 1, 2, 3, 4, 5, 6 };</code>
      <br>② 초기값이 원소 수보다 적으면 나머지가 0이 된다. 초기값이 더 많으면 컴파일러가 경고나 오류로 알려 준다.
      <br>③ 가능하다. 크기를 비우면 초기값의 개수가 크기가 된다.`}
  ]},
  { id:"c10-5", title:"배열의 복사와 비교", en:"copy & compare",
    blocks:[
    {t:"p", h:`배열 이름은 배열 첫 원소의 주소를 나타내는 상수다. 배열 전체를 한 번에 대입하거나 비교할 수 없고, 원소를 하나씩 처리해야 한다.`},
    {t:"table", h:`<table><tr><th>구분</th><th>코드</th><th>결과</th></tr>
      <tr><td>잘못된 복사</td><td><code>a = b;</code></td><td>컴파일 오류 (배열에는 대입할 수 없음)</td></tr>
      <tr><td>올바른 복사</td><td><code>for (i = 0; i &lt; SIZE; i++)<br>&nbsp;&nbsp;&nbsp;&nbsp;a[i] = b[i];</code></td><td>원소를 일일이 복사</td></tr>
      <tr><td>잘못된 비교</td><td><code>if (a == b)</code></td><td>두 배열의 <b>주소</b>를 비교하므로 내용이 같아도 거짓</td></tr>
      <tr><td>올바른 비교</td><td><code>if (a[i] != b[i])</code> 를 for 문 안에서</td><td>원소를 하나씩 비교</td></tr></table>`},
    {t:"code", cap:"배열 내용 비교", s:R`#include <stdio.h>
#define SIZE 5

int main(void)
{
    int i;
    int a[SIZE] = { 1, 2, 3, 4, 5 };
    int b[SIZE] = { 1, 2, 3, 4, 5 };

    for (i = 0; i < SIZE; i++)   // 원소별 비교
    {
        if (a[i] != b[i])
        {
            printf("a[]와 b[]는 같지 않습니다.\n");
            return 0;
        }
    }
    printf("a[]와 b[]는 같습니다.\n");
    return 0;
}`,
     note:`하나라도 다른 원소를 찾으면 바로 "같지 않다"를 출력하고 끝낸다. 끝까지 다른 원소가 없었다면 반복문 뒤로 내려와 "같다"를 출력한다. 슬라이드에는 <code>if (a == b)</code> 로 비교하는 잘못된 예도 함께 있는데, 두 배열의 내용이 같아도 else 쪽이 실행된다(컴파일러도 "comparison between two arrays" 경고를 낸다). 그래서 두 분기의 메시지가 모두 "잘못된 결과입니다."로 되어 있다.`},
    {t:"out", h:"a[]와 b[]는 같습니다."},
    {t:"warn", h:`<code>a == b</code> 는 두 배열의 시작 주소를 비교하는 식이라 항상 거짓이다. 배열 비교와 복사는 반복문으로 원소마다 하는 것이 시험에 자주 나온다.`},
    {t:"ex", h:`<b>중간점검 (비교와 대입)</b>
      <br>④ <code>if (a == b)</code> 로 배열을 비교할 수 없다. 주소 비교가 되어 의도한 결과가 나오지 않는다.
      <br>⑤ <code>a = b;</code> 로 배열을 대입할 수 없다. 컴파일 오류가 나며 반복문으로 원소를 복사한다.`}
  ]},
  { id:"c10-6", title:"Lab 주사위 던지기", en:"dice frequency",
    blocks:[
    {t:"p", h:`주사위를 10000번 던져 각 면이 나오는 횟수를 센다. 면이 6개이므로 빈도를 저장할 배열 <code>freq[6]</code> 을 만든다.`},
    {t:"code", cap:"주사위 빈도 세기", s:R`#include <stdio.h>
#include <stdlib.h>
#define SIZE 6

int main(void)
{
    int freq[SIZE] = { 0 };   // 빈도 0으로 초기화
    int i;

    for (i = 0; i < 10000; i++)   // 10000번 던지기
        ++freq[rand() % 6];       // 나온 면의 빈도 증가

    printf("====================\n");
    printf("면\t빈도\n");
    printf("====================\n");
    for (i = 0; i < SIZE; i++)
        printf("%3d     %3d \n", i + 1, freq[i]);
    return 0;
}`,
     note:`<code>{ 0 }</code> 으로 6개 원소를 모두 0으로 만든다. <code>rand() % 6</code> 은 0~5의 난수라서 이 값을 그대로 인덱스로 쓴다. 0이 나오면 <code>freq[0]</code>, 5가 나오면 <code>freq[5]</code> 가 1 늘어난다. 출력할 때는 사람이 읽기 좋게 면 번호를 <code>i + 1</code> 로 보여 준다. 여섯 값의 합은 항상 10000이다. 결과는 환경마다 달라지며, 아래는 슬라이드의 횟수다(슬라이드 화면은 면 번호를 0~5로 찍은 버전이다).`},
    {t:"table", h:`<table><tr><th>난수 rand() % 6</th><td>0</td><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td></tr>
      <tr><th>증가하는 원소</th><td>freq[0]</td><td>freq[1]</td><td>freq[2]</td><td>freq[3]</td><td>freq[4]</td><td>freq[5]</td></tr>
      <tr><th>출력하는 면</th><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td><td>6</td></tr></table>`},
    {t:"out", h:"====================\n면\t빈도\n====================\n  1     1657 \n  2     1679 \n  3     1656 \n  4     1694 \n  5     1652 \n  6     1662 "}
  ]},
  { id:"c10-7", title:"배열과 함수", en:"array & function",
    blocks:[
    {t:"p", h:`일반 변수를 함수에 넘기면 복사본이 전달된다. 배열을 넘기면 <b>원본(배열의 주소)</b>이 전달되어, 함수 안에서 원소를 바꾸면 호출한 쪽의 배열이 바뀐다.`},
    {t:"table", h:`<table><tr><th>인수 종류</th><th>전달되는 것</th><th>함수 안에서 바꾸면</th></tr>
      <tr><td>int 변수</td><td>값의 복사본</td><td>원본은 그대로</td></tr>
      <tr><td>배열</td><td>배열의 주소(원본)</td><td>원본 원소가 바뀜</td></tr></table>`},
    {t:"code", cap:"배열을 받아 평균 구하기", s:R`#include <stdio.h>
#define STUDENTS 5
int get_average(int scores[], int n);

int main(void)
{
    int scores[STUDENTS] = { 1, 2, 3, 4, 5 };
    int avg;

    avg = get_average(scores, STUDENTS);   // 배열 주소 전달
    printf("평균은 %d입니다.\n", avg);
    return 0;
}

int get_average(int scores[], int n)
{
    int i;
    int sum = 0;

    for (i = 0; i < n; i++)
        sum += scores[i];   // 합계 누적
    return sum / n;
}`,
     note:`호출할 때 <code>scores</code> 라고 이름만 쓰면 배열의 주소가 넘어가고, 받는 쪽 <code>int scores[]</code> 에는 대괄호 안에 크기를 적지 않는다. 함수 안에서는 배열의 크기를 알 수 없어서 원소 개수 <code>n</code> 을 따로 넘긴다. 1~5의 합 15를 5로 나눈 3이 반환된다.`},
    {t:"out", h:"평균은 3입니다."},
    {t:"code", cap:"함수에서 원본 배열 변경", s:R`#include <stdio.h>
#define SIZE 7
void modify_array(int a[], int size);
void print_array(int a[], int size);

int main(void)
{
    int list[SIZE] = { 1, 2, 3, 4, 5, 6, 7 };

    print_array(list, SIZE);
    modify_array(list, SIZE);   // 원본 변경
    print_array(list, SIZE);
    return 0;
}

void modify_array(int a[], int size)
{
    int i;

    for (i = 0; i < size; i++)
        ++a[i];
}

void print_array(int a[], int size)
{
    int i;

    for (i = 0; i < size; i++)
        printf("%3d ", a[i]);
    printf("\n");
}`,
     note:`<code>modify_array</code> 가 받은 <code>a</code> 는 main의 <code>list</code> 와 같은 배열을 가리킨다. 그래서 <code>++a[i]</code> 로 각 원소를 1씩 늘리면 main에서 다시 출력한 값도 바뀌어 있다. 출력 형식 <code>%3d</code> 는 폭 3칸으로 맞춰 찍는다.`},
    {t:"out", h:"  1   2   3   4   5   6   7 \n  2   3   4   5   6   7   8 "},
    {t:"ex", h:`<b>const로 원본 보호</b>. 함수가 배열을 읽기만 해야 할 때는 매개변수 앞에 <code>const</code> 를 붙인다.
      <br><code>void print_array(const int a[], int size)<br>{<br>&nbsp;&nbsp;&nbsp;&nbsp;...<br>&nbsp;&nbsp;&nbsp;&nbsp;a[0] = 100;&nbsp;&nbsp;// 컴파일 오류!<br>}</code>
      <br><code>const</code> 는 변경할 수 없다는 뜻이라서, 함수 안에서 <code>a[]</code> 의 원소를 바꾸려 하면 컴파일 오류가 난다.`},
    {t:"ex", h:`<b>중간점검</b>
      <br>① 배열을 함수로 전달하면 원본이 전달된다(복사본은 만들어지지 않는다).
      <br>② 함수가 받은 배열을 바꾸지 못하게 하려면 매개변수 선언에 <code>const</code> 를 붙인다.`}
  ]},
  { id:"c10-8", title:"선택 정렬", en:"selection sort",
    blocks:[
    {t:"p", h:`<b>정렬(sorting)</b>은 자료를 크기 순으로 오름차순이나 내림차순으로 늘어놓는 일이다. 컴퓨터 공학에서 가장 기본이 되는 알고리즘이며, 사전의 단어가 정렬되어 있지 않다면 원하는 단어를 찾기 어렵듯 자료 탐색에도 꼭 필요하다.`},
    {t:"p", h:`<b>선택 정렬(selection sort)</b>은 정렬이 안 된 숫자 중에서 최소값을 골라 맨 앞 원소와 교환하는 방법이다. 값 5, 3, 8, 1, 2, 7을 두 배열로 나누어 보면 다음과 같다.`},
    {t:"table", h:`<table><tr><th>왼쪽 배열(정렬됨)</th><th>오른쪽 배열(정렬 전)</th><th>설명</th></tr>
      <tr><td>( )</td><td>5, 3, 8, 1, 2, 7</td><td>초기 상태</td></tr>
      <tr><td>1</td><td>5, 3, 8, 2, 7</td><td>1 선택</td></tr>
      <tr><td>1, 2</td><td>5, 3, 8, 7</td><td>2 선택</td></tr>
      <tr><td>1, 2, 3</td><td>5, 8, 7</td><td>3 선택</td></tr>
      <tr><td>1, 2, 3, 5</td><td>8, 7</td><td>5 선택</td></tr>
      <tr><td>1, 2, 3, 5, 7</td><td>8</td><td>7 선택</td></tr>
      <tr><td>1, 2, 3, 5, 7, 8</td><td>( )</td><td>8 선택</td></tr></table>`},
    {t:"p", h:`한 배열 안에서 제자리로 하면 최소값을 맨 앞 칸과 맞바꾼다.`},
    {t:"table", h:`<table><tr><th>단계</th><th>배열</th><th>설명</th></tr>
      <tr><td>시작</td><td>5 3 8 1 2 7</td><td>최소값 1</td></tr>
      <tr><td>①</td><td>1 3 8 5 2 7</td><td>5와 1을 교환</td></tr>
      <tr><td>②</td><td>1 2 8 5 3 7</td><td>3과 2를 교환</td></tr>
      <tr><td>③</td><td>1 2 3 5 8 7</td><td>8과 3을 교환</td></tr>
      <tr><td>④</td><td>1 2 3 5 8 7</td><td>5는 이미 제자리에 있음</td></tr>
      <tr><td>⑤</td><td>1 2 3 5 7 8</td><td>8과 7을 교환, 정렬 완료</td></tr></table>`},
    {t:"code", cap:"선택 정렬", s:R`#include <stdio.h>
#define SIZE 10

int main(void)
{
    int list[SIZE] = { 3, 2, 9, 7, 1, 4, 8, 0, 6, 5 };
    int i, j, temp, least;

    for (i = 0; i < SIZE - 1; i++)
    {
        least = i;
        for (j = i + 1; j < SIZE; j++)   // 최소값 위치 찾기
            if (list[j] < list[least])
                least = j;
        temp = list[i];                  // list[i]와 list[least] 교환
        list[i] = list[least];
        list[least] = temp;
    }

    for (i = 0; i < SIZE; i++)
        printf("%d ", list[i]);
    printf("\n");
    return 0;
}`,
     note:`바깥 for 문의 i는 "이번에 채울 자리"다. 안쪽 for 문이 <code>i+1</code> 번째부터 마지막 원소까지 훑으며 더 작은 수가 나오면 그 인덱스를 <code>least</code> 에 저장하고, 훑기가 끝나면 <code>list[i]</code> 와 <code>list[least]</code> 를 교환한다. 앞의 세 번을 따라가면 i=0에서 최소값 0(인덱스 7)과 3을 교환해 0 2 9 7 1 4 8 3 6 5, i=1에서 1(인덱스 4)과 2를 교환해 0 1 9 7 2 4 8 3 6 5, i=2에서 2와 9를 교환해 0 1 2 7 9 4 8 3 6 5가 된다. 바깥 반복이 <code>SIZE-1</code> 까지인 이유는 마지막 원소 하나가 남으면 자동으로 제자리이기 때문이다.`},
    {t:"out", h:"0 1 2 3 4 5 6 7 8 9 "},
    {t:"warn", h:`두 값을 바꿀 때 <code>list[i] = list[least]; list[least] = list[i];</code> 로 쓰면 첫 줄에서 <code>list[i]</code> 의 기존 값이 파괴되어 두 칸이 같은 값이 된다. 우유와 주스 잔을 바꾸려면 빈 잔이 하나 더 필요하듯 <code>temp = list[i]; list[i] = list[least]; list[least] = temp;</code> 순서로 임시 변수를 거친다.`}
  ]},
  { id:"c10-9", title:"순차 탐색과 이진 탐색", en:"search",
    blocks:[
    {t:"p", h:`<b>순차 탐색</b>은 배열의 원소를 앞에서부터 하나씩 꺼내 탐색키와 비교하며 원하는 값을 찾는 방법이다. 배열이 정렬되어 있지 않아도 쓸 수 있다.`},
    {t:"table", h:`<table><tr><th colspan="5">탐색키 50 찾기</th></tr>
      <tr><td>score[0]=10</td><td>score[1]=20</td><td>score[2]=30</td><td>score[3]=40</td><td>score[4]=50</td></tr>
      <tr><td>비교, 다름</td><td>비교, 다름</td><td>비교, 다름</td><td>비교, 다름</td><td>비교, 같음 (탐색 성공)</td></tr></table>`},
    {t:"code", cap:"순차 탐색", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#define SIZE 10

int main(void)
{
    int key, i;
    int list[SIZE] = { 1, 2, 3, 4, 5, 6, 7, 8, 9 };

    printf("탐색할 값을 입력하시오:");
    scanf("%d", &key);

    for (i = 0; i < SIZE; i++)
        if (list[i] == key)
            printf("탐색 성공 인덱스 = %d\n", i);
    printf("탐색 종료\n");
    return 0;
}`,
     note:`for 문이 <code>list[i]</code> 와 <code>key</code> 를 배열 크기만큼 비교하다가 같은 원소를 만나면 그 인덱스를 출력한다. 7을 넣으면 인덱스 6이 나온다. 초기값을 9개만 줬으므로 <code>list[9]</code> 는 0이다. 그래서 0을 입력하면 인덱스 9가 나온다. 이 코드에는 break가 없어서 같은 값이 여러 개 있으면 모두 출력한다.`},
    {t:"out", h:"탐색할 값을 입력하시오:7\n탐색 성공 인덱스 = 6\n탐색 종료"},
    {t:"p", h:`<b>이진 탐색(binary search)</b>은 <b>정렬된</b> 배열의 가운데 원소와 먼저 비교하고, 탐색키가 더 크면 오른쪽 절반, 작으면 왼쪽 절반으로 범위를 좁혀 가며 되풀이하는 방법이다. 한 번 비교할 때마다 후보가 절반으로 줄어든다.`},
    {t:"table", h:`<table><tr><th colspan="6">정렬된 배열 1 3 5 6 7 9 11 20 30 50 에서 30 찾기</th></tr>
      <tr><th>단계</th><th>low</th><th>high</th><th>middle</th><th>list[middle]</th><th>비교 결과</th></tr>
      <tr><td>1</td><td>0</td><td>9</td><td>4</td><td>7</td><td>30이 더 크므로 오른쪽으로 low = 5</td></tr>
      <tr><td>2</td><td>5</td><td>9</td><td>7</td><td>20</td><td>30이 더 크므로 low = 8</td></tr>
      <tr><td>3</td><td>8</td><td>9</td><td>8</td><td>30</td><td>같음, 탐색 성공</td></tr></table>`},
    {t:"code", cap:"이진 탐색", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#define SIZE 10
int binary_search(int list[], int n, int key);

int main(void)
{
    int key;
    int grade[SIZE] = { 1, 2, 3, 4, 5, 6, 7, 8, 9 };

    printf("탐색할 값을 입력하시오:");
    scanf("%d", &key);
    printf("탐색 결과 = %d\n", binary_search(grade, SIZE, key));
    return 0;
}

int binary_search(int list[], int n, int key)
{
    int low, high, middle;

    low = 0;
    high = n - 1;
    while (low <= high)   // 아직 숫자들이 남아 있으면
    {
        printf("[%d %d]\n", low, high);   // 하한과 상한 출력
        middle = (low + high) / 2;        // 중간 위치 계산
        if (key == list[middle])          // 일치하면 탐색 성공
            return middle;
        else if (key > list[middle])      // 중간 원소보다 크다면
            low = middle + 1;             // 새로운 low
        else
            high = middle - 1;            // 새로운 high
    }
    return -1;
}`,
     note:`low와 high는 아직 찾아볼 구간의 양 끝 인덱스다. 반복할 때마다 구간을 출력하고, 가운데 <code>middle = (low + high) / 2</code> 의 원소와 key를 비교한다. 같으면 그 인덱스를 반환하고, key가 크면 <code>low = middle + 1</code>, 작으면 <code>high = middle - 1</code> 로 구간을 줄인다. 구간이 비면(<code>low &gt; high</code>) 못 찾은 것이므로 -1을 반환한다. 7을 넣으면 구간이 [0 9], [5 9], [5 6], [6 6]으로 줄어 인덱스 6을 찾는다. 슬라이드 코드의 배열은 9개 값 뒤에 0이 붙어 엄밀하게는 정렬이 깨져 있어서, 10 같은 값을 넣으면 [9 9]까지 좁혀진 뒤 -1이 나온다.`},
    {t:"out", h:"탐색할 값을 입력하시오:7\n[0 9]\n[5 9]\n[5 6]\n[6 6]\n탐색 결과 = 6"},
    {t:"p", h:`슬라이드의 실행 결과 화면(34 탐색)은 원소가 16개인 정렬된 배열에서 얻은 기록이다. 같은 함수에 SIZE를 16, 배열을 2 5 8 11 14 17 20 23 26 29 34 38 41 45 49 53 으로 바꿔 실행하면 다음처럼 나온다.`},
    {t:"out", h:"탐색할 값을 입력하시오:34\n[0 15]\n[8 15]\n[8 10]\n[10 10]\n탐색 결과 = 10"},
    {t:"key", h:`순차 탐색은 최악의 경우 원소 수만큼 비교하지만, 이진 탐색은 원소 16개를 최대 5번 안에 찾는다. 이진 탐색은 <b>정렬된 배열</b>에서만 쓸 수 있다.`}
  ]},
  { id:"c10-10", title:"2차원 배열", en:"2D array",
    blocks:[
    {t:"p", h:`인덱스를 하나만 쓰는 배열이 1차원 배열이고, 행과 열로 이루어진 표 모양의 배열이 2차원 배열이다. 같은 방식으로 3차원 이상도 만들 수 있다.`},
    {t:"table", h:`<table><tr><th>선언</th><th>종류</th></tr>
      <tr><td><code>int s[10];</code></td><td>1차원 배열</td></tr>
      <tr><td><code>int s[3][10];</code></td><td>2차원 배열 (3행 10열)</td></tr>
      <tr><td><code>int s[5][3][10];</code></td><td>3차원 배열</td></tr></table>`},
    {t:"p", h:`<code>int s[3][5];</code> 에서 앞의 3은 행의 개수, 뒤의 5는 열의 개수다. 원소는 3 x 5 = 15개이고 <code>s[행][열]</code> 로 접근한다.`},
    {t:"table", h:`<table><tr><th></th><th>0열</th><th>1열</th><th>2열</th><th>3열</th><th>4열</th></tr>
      <tr><th>0행</th><td>s[0][0]</td><td>s[0][1]</td><td>s[0][2]</td><td>s[0][3]</td><td>s[0][4]</td></tr>
      <tr><th>1행</th><td>s[1][0]</td><td>s[1][1]</td><td>s[1][2]</td><td>s[1][3]</td><td>s[1][4]</td></tr>
      <tr><th>2행</th><td>s[2][0]</td><td>s[2][1]</td><td>s[2][2]</td><td>s[2][3]</td><td>s[2][4]</td></tr></table>`},
    {t:"ex", h:`<code>s[1][2] = 0;</code> 은 1행 2열 칸(표에서 둘째 줄, 셋째 칸)에 0을 저장한다.`},
    {t:"code", cap:"2차원 배열을 난수로 채우기", s:R`#include <stdio.h>
#include <stdlib.h>
#define ROWS 3
#define COLS 5

int main(void)
{
    int s[ROWS][COLS];   // 2차원 배열 선언
    int i, j;            // 2개의 인덱스 변수

    for (i = 0; i < ROWS; i++)
        for (j = 0; j < COLS; j++)
            s[i][j] = rand() % 100;

    for (i = 0; i < ROWS; i++) {
        for (j = 0; j < COLS; j++)
            printf("%02d ", s[i][j]);
        printf("\n");
    }
    return 0;
}`,
     note:`2차원 배열은 인덱스 변수가 둘이라 중첩 for 문으로 다룬다. 바깥 루프가 행, 안쪽 루프가 열을 맡고, 한 행을 다 찍으면 <code>printf("\\n")</code> 으로 줄을 바꾼다. 슬라이드 코드의 형식은 <code>" % 02d "</code> 인데 화면의 결과(00)와 맞추려고 <code>"%02d "</code> 로 적었다(<code>% 02d</code> 는 앞에 공백이 한 칸 더 붙고 0은 " 0"으로 찍힌다). <code>%02d</code> 는 두 자리로 맞추고 빈 자리를 0으로 채운다. rand() 결과는 환경마다 다르며 아래는 슬라이드의 값이다.`},
    {t:"out", h:"41 67 34 00 69 \n24 78 58 62 64 \n25 45 81 27 61 "},
    {t:"code", cap:"2차원 배열의 초기화", s:R`#include <stdio.h>

int main(void)
{
    int s1[3][5] = {
        { 0, 1, 2, 3, 4 },        // 첫 번째 행
        { 10, 11, 12, 13, 14 },   // 두 번째 행
        { 20, 21, 22, 23, 24 }    // 세 번째 행
    };
    int s2[][5] = {               // 행의 크기 생략
        { 0, 1, 2, 3, 4 },
        { 10, 11, 12, 13, 14 },
        { 20, 21, 22, 23, 24 },
    };
    int i, j;

    for (i = 0; i < 3; i++) {
        for (j = 0; j < 5; j++)
            printf("%d/%d ", s1[i][j], s2[i][j]);
        printf("\n");
    }
    return 0;
}`,
     note:`행마다 중괄호로 묶어 초기값을 적는다. 두 번째 선언처럼 <b>행의 크기는 생략</b>할 수 있고, 컴파일러가 초기값의 행 수를 세어 3으로 정한다. 두 배열이 같은 값을 가졌다는 것을 <code>s1/s2</code> 형태로 나란히 출력했다.`},
    {t:"out", h:"0/0 1/1 2/2 3/3 4/4 \n10/10 11/11 12/12 13/13 14/14 \n20/20 21/21 22/22 23/23 24/24 "},
    {t:"ex", h:`안쪽 중괄호 없이 값을 한 줄로 나열해도 앞에서부터 행 순서대로 채워진다.
      <br><code>int s[][5] = { 0, 1, 2, 3, 4, 10, 11, 12, 13, 14, 20, 21, 22, 23, 24 };</code>
      <br>이 형태도 s[3][5]와 같은 값이 되지만, gcc는 "missing braces" 경고를 내므로 행마다 중괄호를 쓰는 편이 안전하다.`},
    {t:"warn", h:`2차원 배열에서 생략할 수 있는 것은 <b>첫 번째 크기(행)</b>뿐이다. <code>int s[][5]</code> 는 되지만 <code>int s[3][]</code> 는 "incomplete element type" 오류가 난다.`}
  ]},
  { id:"c10-11", title:"2차원 배열의 활용", en:"2D examples",
    blocks:[
    {t:"p", h:`학생들의 성적 기록표를 2차원 배열에 저장하고 최종 성적을 계산한다. 한 행이 학생 한 명이고 열은 평가 항목이다.`},
    {t:"table", h:`<table><tr><th>학번</th><th>중간고사(30%)</th><th>기말고사(40%)</th><th>기말과제(20%)</th><th>퀴즈점수(10%)</th><th>결석횟수(감점)</th></tr>
      <tr><td>1</td><td>87</td><td>98</td><td>80</td><td>76</td><td>3</td></tr>
      <tr><td>2</td><td>99</td><td>89</td><td>90</td><td>90</td><td>0</td></tr>
      <tr><td>3</td><td>65</td><td>68</td><td>50</td><td>49</td><td>0</td></tr></table>`},
    {t:"code", cap:"최종 성적 계산", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#define ROWS 3
#define COLS 5

int main(void)
{
    int a[ROWS][COLS] = { { 87, 98, 80, 76, 3 },
                          { 99, 89, 90, 90, 0 },
                          { 65, 68, 50, 49, 0 } };
    int i;

    for (i = 0; i < ROWS; i++) {
        double final_scores = a[i][0] * 0.3 + a[i][1] * 0.4 +
                              a[i][2] * 0.2 + a[i][3] * 0.1 - a[i][4];
        printf("학생 #%i의 최종성적=%10.2f \n", i + 1, final_scores);
    }
    return 0;
}`,
     note:`<code>a[i]</code> 는 i번 학생의 행이다. 열 0~3에 비율 0.3, 0.4, 0.2, 0.1을 곱해 더하고, 열 4(결석 횟수)를 그대로 뺀다. 1번 학생은 26.1 + 39.2 + 16 + 7.6 - 3 = 85.9다. <code>%10.2f</code> 는 폭 10칸에 소수점 아래 둘째 자리까지 찍는다.`},
    {t:"out", h:"학생 #1의 최종성적=     85.90 \n학생 #2의 최종성적=     92.30 \n학생 #3의 최종성적=     61.60 "},
    {t:"p", h:`행렬(matrix)은 자연과학의 여러 문제에 쓰이고, 2차원 배열로 나타낼 수 있다. 같은 크기의 두 행렬을 더하면 같은 위치의 원소끼리 더한다. 중첩 for 문으로 A와 B의 각 원소를 더해 C에 넣는다.`},
    {t:"code", cap:"행렬 덧셈", s:R`#include <stdio.h>
#define ROWS 3
#define COLS 3

int main(void)
{
    int A[ROWS][COLS] = { { 2, 3, 0 },
                          { 8, 9, 1 },
                          { 7, 0, 5 } };
    int B[ROWS][COLS] = { { 1, 0, 0 },
                          { 1, 0, 0 },
                          { 1, 0, 0 } };
    int C[ROWS][COLS];
    int r, c;

    for (r = 0; r < ROWS; r++)       // 행렬 덧셈
        for (c = 0; c < COLS; c++)
            C[r][c] = A[r][c] + B[r][c];

    for (r = 0; r < ROWS; r++)       // 행렬 출력
    {
        for (c = 0; c < COLS; c++)
            printf("%d ", C[r][c]);
        printf("\n");
    }
    return 0;
}`,
     note:`<code>C[r][c] = A[r][c] + B[r][c]</code> 를 모든 행 r과 열 c마다 반복한다. 예를 들어 C[0][0]은 2 + 1 = 3이다.`},
    {t:"out", h:"3 3 0 \n9 9 1 \n8 0 5 "},
    {t:"code", cap:"2차원 배열을 함수로 전달", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#define YEARS 3
#define PRODUCTS 5
int sum(int scores[YEARS][PRODUCTS]);

int main(void)
{
    int sales[YEARS][PRODUCTS] = { {1, 2, 3}, {4, 5, 6}, {7, 8, 9} };
    int total_sale;

    total_sale = sum(sales);
    printf("총 매출은 %d입니다.\n", total_sale);
    return 0;
}

int sum(int scores[YEARS][PRODUCTS])
{
    int y, p;
    int total = 0;

    for (y = 0; y < YEARS; y++)
        for (p = 0; p < PRODUCTS; p++)
            total += scores[y][p];   // 전체 합계
    return total;
}`,
     note:`2차원 배열도 1차원처럼 원본이 전달된다. 매개변수에는 열의 크기(<code>PRODUCTS</code>)를 적어야 하며 행 수는 생략해도 된다. 초기값이 부족한 원소는 0이므로 1부터 9까지의 합 45가 나온다.`},
    {t:"out", h:"총 매출은 45입니다."},
    {t:"warn", h:`C에서는 3차원, 4차원 등 차원의 수에 제한이 없지만 메모리가 급격히 늘어난다. 정수 100개짜리 1차원 배열은 400바이트인데 100 x 100 2차원 배열은 40000바이트, 100 x 100 x 100 3차원 배열은 4000000바이트다. 꼭 필요하지 않으면 3차원 이상은 피한다.`},
    {t:"ex", h:`<b>중간점검</b>
      <br>① <code>int a[3][2][10];</code> 의 원소는 3 x 2 x 10 = 60개.
      <br>② 모든 요소를 0으로 초기화하는 문장은 <code>int a[3][2][10] = { 0 };</code>`}
  ]},
  { id:"c10-12", title:"Mini Project 틱택토", en:"tic-tac-toe",
    blocks:[
    {t:"p", h:`틱택토(tic-tac-toe)는 두 명이 3 x 3 보드에 번갈아 O와 X를 놓는 게임이다. 같은 글자가 가로, 세로, 대각선 한 줄에 놓이면 이긴다. 보드를 <code>char board[3][3]</code> 2차원 배열로 나타낸다.`},
    {t:"table", h:`<table><tr><th>알고리즘</th></tr>
      <tr><td>1. 보드를 초기화한다.</td></tr>
      <tr><td>2. while(1)</td></tr>
      <tr><td>3. &nbsp;&nbsp;&nbsp;보드를 화면에 출력한다.</td></tr>
      <tr><td>4. &nbsp;&nbsp;&nbsp;사용자로부터 좌표 x, y를 받는다.</td></tr>
      <tr><td>5. &nbsp;&nbsp;&nbsp;if (board[x][y]가 비어 있으면)</td></tr>
      <tr><td>6. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;if (현재 경기자가 'X'이면) board[x][y] = 'X'</td></tr>
      <tr><td>7. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;else board[x][y] = 'O'</td></tr>
      <tr><td>8. &nbsp;&nbsp;&nbsp;else 오류 메시지를 출력한다.</td></tr></table>`},
    {t:"code", cap:"틱택토 소스", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    char board[3][3];
    int x, y, k, i;

    for (x = 0; x < 3; x++)          // 보드 초기화
        for (y = 0; y < 3; y++)
            board[x][y] = ' ';

    for (k = 0; k < 9; k++) {        // 최대 9수
        printf("(x, y) 좌표: ");
        scanf(" %d %d", &x, &y);
        board[x][y] = (k % 2 == 0) ? 'X' : 'O';   // 순번에 따라 X, O

        for (i = 0; i < 3; i++) {    // 보드 출력
            printf("---|---|---\n");
            printf("%c  | %c | %c \n", board[i][0], board[i][1], board[i][2]);
        }
        printf("---|---|---\n");
    }
    return 0;
}`,
     note:`먼저 9칸을 공백 문자로 채운다. 수를 둘 때마다 좌표 x, y를 입력받고 <code>k % 2 == 0</code> 이면 X, 아니면 O를 놓는다. 짝수 번째 수는 X, 홀수 번째 수는 O다. <code>scanf(" %d %d")</code> 의 맨 앞 공백은 앞에 남은 엔터 같은 공백 문자를 건너뛰게 한다. 알고리즘의 while 대신 9번 반복하는 for 문을 썼다. 아래는 (0,0)과 (1,1)을 입력한 처음 두 수까지만 옮긴 실행 결과다.`},
    {t:"out", h:"(x, y) 좌표: 0 0\n---|---|---\nX  |   |   \n---|---|---\n   |   |   \n---|---|---\n   |   |   \n---|---|---\n(x, y) 좌표: 1 1\n---|---|---\nX  |   |   \n---|---|---\n   | O |   \n---|---|---\n   |   |   \n---|---|---\n(x, y) 좌표:"},
    {t:"warn", h:`이 프로그램은 이미 둔 칸에 다시 두어도 막지 않고, 한 줄이 완성되어도 끝내지 않고, 범위 밖 좌표(예: 3 3)를 넣어도 검사하지 않는다. 범위 밖 인덱스는 앞에서 본 치명적인 오류다.`},
    {t:"ex", h:`<b>도전문제</b>
      <br>(1) 상대방이 놓은 곳에 다시 놓을 수 있다. 이를 막는 코드를 추가하라. 힌트는 <code>board[x][y] == ' '</code> 일 때만 말을 놓고, 아니면 오류 메시지를 찍고 같은 차례를 다시 진행하는 것이다.
      <br>(2) 보드를 분석해 게임이 끝났는지 검사하는 함수를 추가하라. 가로 3줄, 세로 3줄, 대각선 2줄 중 같은 글자 세 개가 한 줄에 놓였는지 확인한다.
      <br>(3) 컴퓨터가 자동으로 다음 수를 정하게 바꿔라. 가장 간단한 알고리즘으로 비어 있는 첫 번째 좌표에 놓는다.`}
  ]}
]}
,
{ id:"ch11", no:11, title:"포인터", color:2,
  summary:"주소와 포인터, 주소 연산자와 간접 참조 연산자, 포인터 연산, call by reference, 포인터와 배열",
  sections:[
  { id:"c11-1", title:"포인터란 무엇인가", en:"address & pointer",
    blocks:[
    {t:"p", h:`<b>포인터(pointer)</b>는 주소를 가지고 있는 변수다. 우편물을 받으려면 집 주소가 필요하듯, 프로그램이 변수에 접근하려면 그 변수가 메모리 어디에 있는지 알아야 하고 포인터가 그 주소를 담는다.`},
    {t:"p", h:`변수는 메모리에 저장되고, 메모리는 <b>바이트 단위</b>로 접근된다. 첫 번째 바이트의 주소는 0, 두 번째 바이트는 1, 세 번째는 2, ...로 이어진다. 변수가 차지하는 칸의 수는 자료형 크기에 따라 달라진다.`},
    {t:"table", h:`<table><tr><th>자료형</th><th>크기</th></tr>
      <tr><td>char</td><td>1바이트</td></tr>
      <tr><td>short</td><td>2바이트</td></tr>
      <tr><td>int</td><td>4바이트</td></tr>
      <tr><td>long</td><td>4바이트 (64비트 리눅스에서는 8바이트)</td></tr>
      <tr><td>float</td><td>4바이트</td></tr>
      <tr><td>double</td><td>8바이트</td></tr></table>`},
    {t:"p", h:`<code>int i = 10; char c = 69; float f = 12.3;</code> 을 선언했을 때 메모리 모습의 한 예는 다음과 같다. int는 4칸, char는 1칸, float은 4칸을 차지한다.`},
    {t:"table", h:`<table><tr><th>주소</th><td>0</td><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td><td>6</td><td>7</td><td>8</td><td>9</td><td>10</td><td>11</td><td>12</td><td>13</td><td>14</td><td>15</td></tr>
      <tr><th>변수</th><td></td><td></td><td></td><td></td><td colspan="4">i = 10</td><td>c = 69</td><td></td><td></td><td></td><td colspan="4">f = 12.3</td></tr></table>`},
    {t:"key", h:`변수의 주소를 구하는 연산자는 <b>&amp;</b>다. 변수 i의 주소는 <code>&amp;i</code> 로 쓴다. 위 그림에서 &amp;i는 4, &amp;c는 8, &amp;f는 12다.`},
    {t:"code", cap:"변수의 주소 출력", s:R`#include <stdio.h>

int main(void)
{
    int i = 10;
    char c = 69;
    float f = 12.3;

    printf("i의 주소: %p\n", (void *)&i);   // 변수 i의 주소 출력
    printf("c의 주소: %p\n", (void *)&c);   // 변수 c의 주소 출력
    printf("f의 주소: %p\n", (void *)&f);   // 변수 f의 주소 출력
    return 0;
}`,
     note:`주소를 출력하는 서식은 <code>%p</code> 이고 인수는 <code>(void *)</code> 로 형변환한다. 슬라이드는 <code>%u</code> 로 주소를 10진수로 찍지만, 주소가 8바이트인 64비트 환경에서는 컴파일러가 경고를 내기 때문에 <code>%p</code> 를 썼다. 주소 값은 실행할 때마다 달라지며, 변수끼리 얼마나 떨어져 있는지는 컴파일러가 정한다. 슬라이드 결과는 i가 1245024, c가 1245015, f가 1245000이었다. 아래는 이 코드를 실제 실행한 한 예다.`},
    {t:"out", h:"i의 주소: 0x7ffdabab2110\nc의 주소: 0x7ffdabab210f\nf의 주소: 0x7ffdabab2114"}
  ]},
  { id:"c11-2", title:"포인터 선언과 초기화", en:"pointer declaration",
    blocks:[
    {t:"table", h:`<table><tr><th colspan="3">포인터 선언 형식</th></tr>
      <tr><td><code>int</code></td><td><code>*</code></td><td><code>p;</code></td></tr>
      <tr><td>정수를</td><td>가리키는</td><td>포인터 p</td></tr></table>`},
    {t:"p", h:`포인터 변수 p를 만들고 변수 i의 주소를 대입해 둘을 연결한다. 연결된 상태에서 p는 i를 <b>가리킨다</b>고 말한다.`},
    {t:"ex", h:`<code>int i = 10;</code>&nbsp;&nbsp;// 정수형 변수 i 선언
      <br><code>int *p;</code>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;// 포인터 변수 p 선언
      <br><code>p = &amp;i;</code>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;// 변수 i의 주소가 포인터 p로 대입`},
    {t:"table", h:`<table><tr><th>변수</th><th>주소(예)</th><th>저장된 값</th></tr>
      <tr><td>i</td><td>4</td><td>10</td></tr>
      <tr><td>p</td><td>12</td><td>4 (i의 주소)</td></tr></table>`},
    {t:"warn", h:`한 줄에 포인터 변수를 여러 개 선언할 때 조심한다. <code>int *p1, p2, p3;</code> 에서 p2와 p3는 int 변수가 된다. <code>*</code> 는 이름마다 붙여야 하므로 <code>int *p1, *p2, *p3;</code> 로 써야 셋 모두 포인터가 된다.`},
    {t:"p", h:`포인터는 가리킬 대상의 자료형에 맞춰 선언한다.`},
    {t:"table", h:`<table><tr><th>변수</th><th>포인터 선언</th><th>뜻</th></tr>
      <tr><td><code>char c = 'A';</code></td><td><code>char *pc = &amp;c;</code></td><td>문자를 가리키는 포인터 pc</td></tr>
      <tr><td><code>float f = 36.5;</code></td><td><code>float *pf = &amp;f;</code></td><td>float 실수를 가리키는 포인터 pf</td></tr>
      <tr><td><code>double d = 3.141592;</code></td><td><code>double *pd = &amp;d;</code></td><td>double 실수를 가리키는 포인터 pd</td></tr></table>`},
    {t:"code", cap:"포인터 초기화와 주소 비교", s:R`#include <stdio.h>

int main(void)
{
    int i = 10;
    double f = 12.3;
    int *pi = NULL;
    double *pf = NULL;

    pi = &i;
    pf = &f;
    printf("%p %p\n", (void *)pi, (void *)&i);
    printf("%p %p\n", (void *)pf, (void *)&f);
    return 0;
}`,
     note:`처음에는 아무것도 가리키지 않으므로 <code>NULL</code> 로 초기화하고, 뒤에 변수의 주소를 대입한다. 포인터의 값(<code>pi</code>)과 변수의 주소(<code>&amp;i</code>)는 같은 값으로 찍힌다. 슬라이드 결과는 1768820 1768820, 1768804 1768804 처럼 두 값이 같은 모양이다.`},
    {t:"out", h:"0x7fffa932476c 0x7fffa932476c\n0x7fffa9324770 0x7fffa9324770"},
    {t:"key", h:`<code>NULL</code> 은 0번지를 뜻하는 포인터 상수다(<code>#define NULL ((void *)0)</code>). 0번지는 일반적으로 쓸 수 없는 주소이므로 포인터 값이 0이면 아무것도 가리키지 않는다고 판단할 수 있다.`},
    {t:"ex", h:`<b>절대 주소</b>. <code>int *p = (int *)10000;</code> 처럼 숫자 주소를 직접 대입하는 것은 아두이노 같은 임베디드 시스템에서는 가능하지만 윈도우 같은 운영체제 위에서는 허용되지 않는다. 제한된 영역 밖의 주소를 읽고 쓰면 프로그램이 종료된다.`}
  ]},
  { id:"c11-3", title:"간접 참조 연산자", en:"* operator",
    blocks:[
    {t:"p", h:`<b>간접 참조 연산자 *</b>는 포인터가 가리키는 곳의 값을 가져오는 연산자다. 포인터로 변수를 간접적으로 참조할 때 쓴다.`},
    {t:"table", h:`<table><tr><th>연산자</th><th>하는 일</th><th>쓰는 때</th></tr>
      <tr><td><code>&amp;</code></td><td>변수의 주소를 반환</td><td>변수의 주소를 구해 포인터에 대입할 때</td></tr>
      <tr><td><code>*</code></td><td>포인터가 가리키는 곳의 내용을 반환</td><td>포인터로 변수를 간접 참조할 때</td></tr></table>`},
    {t:"p", h:`<code>*p</code> 는 p가 가리키는 위치에서 <b>포인터의 자료형만큼</b> 읽어 들인다. 같은 10000번지를 가리켜도 <code>int *pi</code> 면 4바이트를 int로, <code>char *pc</code> 면 1바이트를 char로, <code>double *pd</code> 면 8바이트를 double로 해석한다.`},
    {t:"code", cap:"포인터 예제 1", s:R`#include <stdio.h>

int main(void)
{
    int i = 3000;
    int *p = NULL;

    p = &i;
    printf("i = %d\n", i);                // 변수의 값
    printf("&i = %p\n\n", (void *)&i);     // 변수의 주소

    printf("p = %p\n", (void *)p);        // 포인터의 값
    printf("*p = %d\n", *p);              // 간접 참조한 값
    return 0;
}`,
     note:`<code>p</code> 는 i의 주소를 담고 있으므로 <code>p</code> 의 값은 <code>&amp;i</code> 와 같고, <code>*p</code> 는 i의 값 3000이다.`},
    {t:"out", h:"i = 3000\n&i = 0x7ffddd93465c\n\np = 0x7ffddd93465c\n*p = 3000"},
    {t:"code", cap:"포인터 예제 2", s:R`#include <stdio.h>

int main(void)
{
    int x = 10, y = 20;
    int *p;

    p = &x;
    printf("p = %p\n", (void *)p);
    printf("*p = %d\n\n", *p);

    p = &y;                               // 가리키는 대상 변경
    printf("p = %p\n", (void *)p);
    printf("*p = %d\n", *p);
    return 0;
}`,
     note:`포인터도 변수라서 다른 주소를 대입하면 가리키는 대상이 바뀐다. 처음에는 x를 가리켜 <code>*p</code> 가 10이고, <code>p = &amp;y;</code> 뒤에는 y를 가리켜 <code>*p</code> 가 20이다.`},
    {t:"out", h:"p = 0x7ffdd38b29f8\n*p = 10\n\np = 0x7ffdd38b29fc\n*p = 20"},
    {t:"code", cap:"포인터 예제 3", s:R`#include <stdio.h>

int main(void)
{
    int i = 10;
    int *p;

    p = &i;
    printf("i = %d\n", i);
    *p = 20;                  // 포인터로 값 변경
    printf("i = %d\n", i);
    return 0;
}`,
     note:`<code>*p = 20;</code> 은 p가 가리키는 변수 i에 20을 저장한다. i를 직접 건드리지 않았는데 i의 값이 바뀐다.`},
    {t:"out", h:"i = 10\ni = 20"},
    {t:"ex", h:`<b>중간점검</b>
      <br>① 메모리는 바이트 단위로 주소를 매긴다.
      <br>② (a) char 1바이트, (b) short 2바이트, (c) int 4바이트, (d) long 4바이트(64비트 리눅스는 8), (e) float 4바이트, (f) double 8바이트.
      <br>③ 포인터도 변수다.
      <br>④ 변수의 주소를 추출하는 연산자는 <code>&amp;</code>.
      <br>⑤ <code>p = &amp;x;</code>
      <br>⑥ <code>*p = 25;</code>`}
  ]},
  { id:"c11-4", title:"포인터 사용 시 주의점", en:"pitfalls",
    blocks:[
    {t:"p", h:`포인터는 메모리 주소를 직접 다루기 때문에 잘못 쓰면 심각한 오류로 이어진다. 세 가지 규칙을 지킨다.`},
    {t:"ex", h:`<b>① 초기화가 안 된 포인터를 쓰지 않는다.</b>
      <br><code>int *p;</code>&nbsp;&nbsp;&nbsp;&nbsp;// 포인터 p는 초기화가 안 되어 있음
      <br><code>*p = 100;</code>&nbsp;&nbsp;// 위험한 코드
      <br>p에는 쓰레기 값이 들어 있어 엉뚱한 주소(남의 데이터나 운영체제 영역)에 100을 쓰게 된다.`},
    {t:"ex", h:`<b>② 아무것도 가리키지 않을 때는 NULL로 초기화한다.</b>
      <br><code>int *p = NULL;</code>
      <br>NULL 포인터로 간접 참조하면 시스템이 자동으로 오류를 감지해 프로그램을 멈춘다. 쓰레기 주소를 몰래 건드리는 것보다 훨씬 찾기 쉽다.`},
    {t:"ex", h:`<b>③ 포인터의 타입과 변수의 타입을 일치시킨다.</b>
      <br><code>int i;</code>
      <br><code>double *pd;</code>
      <br><code>pd = &amp;i;</code>&nbsp;&nbsp;// 오류!
      <br><code>*pd = 36.5;</code>
      <br>int 변수(4바이트)의 주소를 double 포인터에 넣으면 <code>*pd</code> 가 8바이트를 쓰므로 i 옆의 다른 데이터까지 덮어쓴다. gcc 13은 "incompatible pointer type" 경고를, gcc 14 이상은 오류를 낸다.`},
    {t:"warn", h:`초기화되지 않은 포인터에 간접 참조로 값을 쓰는 코드는 실행 중 비정상 종료의 대표적인 원인이다. 선언하자마자 <code>NULL</code> 이나 유효한 주소를 넣는 습관을 들인다.`},
    {t:"ex", h:`<b>중간점검</b>
      <br>① 초기값이 결정되지 않은 포인터에는 NULL을 넣어 두는 것이 안전하다.
      <br>② char 변수에 double 포인터로 값을 쓰면 8바이트가 기록되어 char 1바이트 뒤의 7바이트가 다른 변수나 데이터를 덮어쓴다.`}
  ]},
  { id:"c11-5", title:"포인터 연산", en:"pointer arithmetic",
    blocks:[
    {t:"p", h:`포인터에 쓸 수 있는 연산은 증가, 감소, 덧셈, 뺄셈이다. 증가 연산에서 늘어나는 양은 <b>포인터가 가리키는 객체의 크기</b>다. 그래서 <code>p++</code> 는 "다음 칸"을 가리키게 한다.`},
    {t:"table", h:`<table><tr><th>포인터 타입</th><th>++ 연산 후 증가되는 값</th></tr>
      <tr><td>char</td><td>1</td></tr>
      <tr><td>short</td><td>2</td></tr>
      <tr><td>int</td><td>4</td></tr>
      <tr><td>float</td><td>4</td></tr>
      <tr><td>double</td><td>8</td></tr></table>`},
    {t:"code", cap:"포인터 증가 연산", s:R`#include <stdio.h>

int main(void)
{
    char *pc;
    int *pi;
    double *pd;

    pc = (char *)10000;
    pi = (int *)10000;
    pd = (double *)10000;
    printf("증가 전 pc = %ld, pi = %ld, pd = %ld\n", (long)pc, (long)pi, (long)pd);

    pc++;
    pi++;
    pd++;
    printf("증가 후 pc = %ld, pi = %ld, pd = %ld\n", (long)pc, (long)pi, (long)pd);
    printf("pc+2 = %ld, pi+2 = %ld, pd+2 = %ld\n", (long)(pc + 2), (long)(pi + 2), (long)(pd + 2));
    return 0;
}`,
     note:`세 포인터를 모두 10000번지로 맞추고 하나씩 늘린다. <code>pc++</code> 는 1, <code>pi++</code> 는 4, <code>pd++</code> 는 8만큼 주소가 늘어난다. 증가한 뒤 다시 <code>+2</code> 하면 pc는 2칸(2바이트), pi는 2칸(8바이트), pd는 2칸(16바이트)이 더해진다. 슬라이드는 주소를 <code>%d</code> 로 찍었고, 여기서는 경고가 나지 않도록 <code>(long)</code> 으로 형변환해 <code>%ld</code> 로 찍었다.`},
    {t:"out", h:"증가 전 pc = 10000, pi = 10000, pd = 10000\n증가 후 pc = 10001, pi = 10004, pd = 10008\npc+2 = 10003, pi+2 = 10012, pd+2 = 10024"},
    {t:"table", h:`<table><tr><th>식</th><th>의미</th></tr>
      <tr><td><code>p + n</code></td><td>p에서 n칸(n x 자료형 크기 바이트) 뒤의 주소</td></tr>
      <tr><td><code>p - n</code></td><td>p에서 n칸 앞의 주소</td></tr>
      <tr><td><code>p++</code>, <code>p--</code></td><td>한 칸 뒤, 한 칸 앞으로 이동</td></tr></table>`},
    {t:"warn", h:`포인터는 마음대로 증감할 수 있어서 위험하다. 증감한 포인터가 남의 데이터나 운영체제 영역을 가리킬 수 있고, 그곳에 읽고 쓰면 심각한 오류가 난다.`},
    {t:"ex", h:`<b>중간점검</b>
      <br>① 포인터에 쓸 수 있는 연산은 증가, 감소, 덧셈, 뺄셈이다.
      <br>② int형 포인터 p가 80번지를 가리키면 (p+1)은 84번지다(int가 4바이트일 때).`}
  ]},
  { id:"c11-6", title:"간접 참조 연산자와 증감 연산자", en:"*p++ and (*p)++",
    blocks:[
    {t:"p", h:`<code>*</code> 와 <code>++</code> 를 함께 쓰면 어디에 무엇이 적용되는지 헷갈리기 쉽다. 후위 <code>++</code> 는 변수에 먼저 붙으므로 <code>*p++</code> 는 <code>*(p++)</code> 로 읽는다.`},
    {t:"table", h:`<table><tr><th>식</th><th>의미</th></tr>
      <tr><td><code>v = *p++</code></td><td>p가 가리키는 값을 v에 대입한 후에 p를 증가한다.</td></tr>
      <tr><td><code>v = (*p)++</code></td><td>p가 가리키는 값을 v에 대입한 후에 가리키는 값을 증가한다.</td></tr>
      <tr><td><code>v = *++p</code></td><td>p를 증가시킨 후에 p가 가리키는 값을 v에 대입한다.</td></tr>
      <tr><td><code>v = ++*p</code></td><td>p가 가리키는 값을 가져온 후에 그 값을 증가하여 v에 대입한다.</td></tr></table>`},
    {t:"table", h:`<table><tr><th colspan="5">a[] = { 10, 20, 30 }, p = a 에서 시작할 때</th></tr>
      <tr><th>식</th><th>v</th><th>a[0]</th><th>p가 가리키는 곳</th><th>설명</th></tr>
      <tr><td><code>v = *p++</code></td><td>10</td><td>10</td><td>a[1]</td><td>값 읽고 포인터 이동</td></tr>
      <tr><td><code>v = (*p)++</code></td><td>10</td><td>11</td><td>a[0]</td><td>값 읽고 값 증가</td></tr>
      <tr><td><code>v = *++p</code></td><td>20</td><td>10</td><td>a[1]</td><td>포인터 이동하고 값 읽기</td></tr>
      <tr><td><code>v = ++*p</code></td><td>11</td><td>11</td><td>a[0]</td><td>값 증가하고 읽기</td></tr></table>`},
    {t:"code", cap:"간접 참조와 증감 연산자", s:R`#include <stdio.h>

int main(void)
{
    int i = 10;
    int v;
    int *pi = &i;

    printf("i = %d, pi = %p\n", i, (void *)pi);
    (*pi)++;                                       // 가리키는 값 증가
    printf("i = %d, pi = %p\n", i, (void *)pi);

    printf("i = %d, pi = %p\n", i, (void *)pi);
    v = *pi++;                                     // 값을 읽은 뒤 포인터 증가
    printf("i = %d, pi = %p, v = %d\n", i, (void *)pi, v);
    return 0;
}`,
     note:`<code>(*pi)++</code> 는 i의 값을 10에서 11로 올리고 pi는 그대로다. <code>v = *pi++</code> 는 i의 값 11을 v에 읽어 두고 pi를 다음 int 칸으로 옮기므로 주소가 4 늘어난다(끝이 ...78에서 ...7c로). 슬라이드는 <code>*pi++;</code> 만 단독으로 썼는데, 컴파일러가 "value computed is not used" 경고를 내기 때문에 값을 받을 변수 v를 추가했다. 주소 값은 실행할 때마다 다르다.`},
    {t:"out", h:"i = 10, pi = 0x7ffed7dfe278\ni = 11, pi = 0x7ffed7dfe278\ni = 11, pi = 0x7ffed7dfe278\ni = 11, pi = 0x7ffed7dfe27c, v = 11"},
    {t:"warn", h:`<code>*p++</code> 에서 늘어나는 것은 p(포인터)다. 값을 늘리려면 <code>(*p)++</code> 로 괄호를 써야 한다. 헷갈리기 쉬워 시험에 자주 나온다.`},
    {t:"ex", h:`<b>중간점검</b>
      <br>③ <code>*p++</code> 는 p가 가리키는 값을 가져온 뒤 p를 증가하고, <code>(*p)++</code> 는 p가 가리키는 위치의 값을 증가한다.
      <br>④ <code>*(p+3)</code> 은 p에서 3칸 뒤 원소의 값이다. <code>p[3]</code> 과 같다.`}
  ]},
  { id:"c11-7", title:"포인터 형변환과 바이트 순서", en:"cast & endian",
    blocks:[
    {t:"p", h:`C에서는 꼭 필요한 경우에 포인터의 타입을 명시적으로 바꿀 수 있다. <code>double *pd = &amp;f;</code> 를 <code>int *pi;</code> 에 넣으려면 <code>pi = (int *)pd;</code> 로 형변환한다. 같은 메모리를 다른 자료형 시각으로 바라보는 것이다.`},
    {t:"code", cap:"int를 1바이트씩 읽기", s:R`#include <stdio.h>

int main(void)
{
    int data = 0x0A0B0C0D;
    char *pc;

    pc = (char *)&data;   // 형변환
    for (int i = 0; i < 4; i++) {
        printf("*(pc + %d) = %02X \n", i, *(pc + i));
    }
    return 0;
}`,
     note:`int 4바이트를 char 포인터로 바라보면 1바이트씩 읽을 수 있다. 0x0A0B0C0D의 바이트를 낮은 주소부터 읽으면 0D, 0C, 0B, 0A 순서로 나온다. 가장 낮은 자리 바이트가 낮은 주소에 저장되어 있다. <code>%02X</code> 는 16진수 대문자 두 자리 출력이다.`},
    {t:"out", h:"*(pc + 0) = 0D \n*(pc + 1) = 0C \n*(pc + 2) = 0B \n*(pc + 3) = 0A "},
    {t:"p", h:`여러 바이트로 된 값을 메모리에 저장하는 순서를 <b>바이트 순서(endian)</b>라 한다. 두 가지가 있다.`},
    {t:"table", h:`<table><tr><th>방식</th><th>0x0A0B0C0D 저장</th><th>설명</th></tr>
      <tr><td>리틀 엔디안(little-endian)</td><td>a: 0D, a+1: 0C, a+2: 0B, a+3: 0A</td><td>낮은 자리 바이트를 낮은 주소에 저장 (인텔 CPU)</td></tr>
      <tr><td>빅 엔디안(big-endian)</td><td>a: 0A, a+1: 0B, a+2: 0C, a+3: 0D</td><td>높은 자리 바이트를 낮은 주소에 저장</td></tr></table>`},
    {t:"code", cap:"CPU 바이트 순서 확인", s:R`#include <stdio.h>

int main(void)
{
    int x = 0x12345678;
    char *xp = (char *)&x;

    printf("바이트 순서: %x %x %x %x\n", xp[0], xp[1], xp[2], xp[3]);
    return 0;
}`,
     note:`첫 바이트 <code>xp[0]</code> 이 78이면 낮은 자리가 먼저 저장된 리틀 엔디안, 12면 빅 엔디안이다. 일반 PC의 CPU에서는 78 56 34 12가 나온다.`},
    {t:"out", h:"바이트 순서: 78 56 34 12"},
    {t:"warn", h:`포인터를 다른 타입으로 형변환해 읽을 때는 메모리 배치가 CPU 종류에 따라 달라질 수 있다. 형변환은 정말 필요한 경우에만 쓴다.`}
  ]},
  { id:"c11-8", title:"call by value와 call by reference", en:"swap & scanf",
    blocks:[
    {t:"p", h:`함수를 호출할 때 인수를 전달하는 방법은 두 가지다.`},
    {t:"table", h:`<table><tr><th>방법</th><th>전달되는 것</th><th>C에서</th></tr>
      <tr><td>값에 의한 호출(call by value)</td><td>복사본</td><td>기본적인 방법</td></tr>
      <tr><td>참조에 의한 호출(call by reference)</td><td>원본</td><td>포인터를 이용해 흉내 낸다</td></tr></table>`},
    {t:"code", cap:"swap 함수 1 (값에 의한 호출)", s:R`#include <stdio.h>
void swap(int x, int y);

int main(void)
{
    int a = 100, b = 200;

    printf("a=%d b=%d\n", a, b);
    swap(a, b);               // 값 복사
    printf("a=%d b=%d\n", a, b);
    return 0;
}

void swap(int x, int y)
{
    int tmp;

    printf("x=%d y=%d\n", x, y);
    tmp = x;
    x = y;
    y = tmp;
    printf("x=%d y=%d\n", x, y);
}`,
     note:`<code>swap(a, b)</code> 는 a, b의 <b>값 100, 200을 복사</b>해 x, y에 넣는다. 함수 안에서 x와 y는 서로 바뀌지만 main의 a와 b는 그대로다. 바뀐 것은 복사본이기 때문이다.`},
    {t:"out", h:"a=100 b=200\nx=100 y=200\nx=200 y=100\na=100 b=200"},
    {t:"code", cap:"swap 함수 2 (참조에 의한 호출)", s:R`#include <stdio.h>
void swap(int *px, int *py);

int main(void)
{
    int a = 100, b = 200;

    printf("a=%d b=%d\n", a, b);
    swap(&a, &b);             // 주소 전달
    printf("a=%d b=%d\n", a, b);
    return 0;
}

void swap(int *px, int *py)
{
    int tmp;

    tmp = *px;   // tmp = a
    *px = *py;   // a = b
    *py = tmp;   // b = tmp
}`,
     note:`<code>&amp;a</code>, <code>&amp;b</code> 로 두 변수의 <b>주소</b>를 넘기고 받는 쪽은 <code>int *</code> 포인터로 받는다. 함수 안에서 <code>*px</code> 는 a 자체, <code>*py</code> 는 b 자체이므로 값을 맞바꾸면 main의 변수가 바뀐다. 슬라이드의 원형 선언이 <code>void swap(int x, int y);</code> 로 되어 있어 정의와 맞지 않아 컴파일 오류가 나므로 <code>void swap(int *px, int *py);</code> 로 고쳤다.`},
    {t:"out", h:"a=100 b=200\na=200 b=100"},
    {t:"table", h:`<table><tr><th>단계</th><th>px, py</th><th>a, b</th><th>tmp</th></tr>
      <tr><td>호출 직후</td><td>px = &amp;a, py = &amp;b</td><td>100, 200</td><td>-</td></tr>
      <tr><td><code>tmp = *px;</code></td><td>그대로</td><td>100, 200</td><td>100</td></tr>
      <tr><td><code>*px = *py;</code></td><td>그대로</td><td>200, 200</td><td>100</td></tr>
      <tr><td><code>*py = tmp;</code></td><td>그대로</td><td>200, 100</td><td>100</td></tr></table>`},
    {t:"key", h:`scanf도 참조에 의한 호출이다. <code>scanf("%d", &amp;x);</code> 에서 변수의 <b>주소</b>를 받아 사용자가 입력한 값을 그 주소에 저장하기 때문에, 함수 안에서 바깥 변수 x의 값이 바뀐다. 함수 안에서 외부 변수를 바꿔야 할 때는 이처럼 주소를 인수로 넘긴다.`},
    {t:"ex", h:`<b>포인터로 값을 못 바꾸게 하려면</b> 매개변수 앞에 <code>const</code> 를 붙인다. 포인터가 가리키는 내용이 변경 불가능한 상수라는 뜻이 된다.
      <br><code>void sub(const int *p)<br>{<br>&nbsp;&nbsp;&nbsp;&nbsp;*p = 0;&nbsp;&nbsp;// 오류!!<br>}</code>`},
    {t:"ex", h:`<b>중간점검</b>
      <br>① 변수의 복사본이 전달되는 것을 값에 의한 호출(call by value)이라 한다.
      <br>② 변수의 원본이 전달되는 것을 참조에 의한 호출(call by reference)이라 한다.
      <br>③ 함수 안에서 외부 변수를 변경해야 하면 변수의 주소(포인터)를 인수로 전달한다.`}
  ]},
  { id:"c11-9", title:"포인터와 배열", en:"pointer & array",
    blocks:[
    {t:"p", h:`배열과 포인터는 아주 밀접하다. <b>배열 이름이 곧 첫 원소를 가리키는 포인터</b>이고, 포인터는 배열처럼 쓸 수 있다.`},
    {t:"code", cap:"배열 원소의 주소", s:R`#include <stdio.h>

int main(void)
{
    int a[] = { 10, 20, 30, 40, 50 };

    printf("&a[0] = %p\n", (void *)&a[0]);
    printf("&a[1] = %p\n", (void *)&a[1]);
    printf("&a[2] = %p\n", (void *)&a[2]);
    printf("a = %p\n", (void *)a);
    return 0;
}`,
     note:`int가 4바이트이므로 원소의 주소가 4씩 커진다(끝이 b0, b4, b8). 배열 이름 <code>a</code> 를 찍으면 <code>&amp;a[0]</code> 과 같은 주소가 나온다. 슬라이드 결과는 1245008, 1245012, 1245016, 1245008이다.`},
    {t:"out", h:"&a[0] = 0x7ffc5fdc67b0\n&a[1] = 0x7ffc5fdc67b4\n&a[2] = 0x7ffc5fdc67b8\na = 0x7ffc5fdc67b0"},
    {t:"code", cap:"배열 이름에 포인터 연산", s:R`#include <stdio.h>

int main(void)
{
    int a[] = { 10, 20, 30, 40, 50 };

    printf("a = %p\n", (void *)a);
    printf("a + 1 = %p\n", (void *)(a + 1));
    printf("*a = %d\n", *a);
    printf("*(a+1) = %d\n", *(a + 1));
    return 0;
}`,
     note:`<code>a + 1</code> 은 4바이트(int 한 칸) 뒤의 주소다. <code>*a</code> 는 첫 원소 10, <code>*(a+1)</code> 은 둘째 원소 20이다. 인덱스 표기가 사실은 포인터 연산이다.`},
    {t:"out", h:"a = 0x7ffd9a3d8bf0\na + 1 = 0x7ffd9a3d8bf4\n*a = 10\n*(a+1) = 20"},
    {t:"table", h:`<table><tr><th>배열 표기</th><th>포인터 표기</th><th>뜻</th></tr>
      <tr><td><code>a</code></td><td><code>&amp;a[0]</code></td><td>첫 원소의 주소</td></tr>
      <tr><td><code>a + i</code></td><td><code>&amp;a[i]</code></td><td>i번째 원소의 주소</td></tr>
      <tr><td><code>a[i]</code></td><td><code>*(a + i)</code></td><td>i번째 원소의 값</td></tr>
      <tr><td><code>p[i]</code></td><td><code>*(p + i)</code></td><td>포인터에도 인덱스 표기를 쓸 수 있다</td></tr></table>`},
    {t:"code", cap:"포인터를 배열처럼 사용", s:R`#include <stdio.h>

int main(void)
{
    int a[] = { 10, 20, 30, 40, 50 };
    int *p;

    p = a;   // 배열 이름 대입
    printf("a[0]=%d a[1]=%d a[2]=%d \n", a[0], a[1], a[2]);
    printf("p[0]=%d p[1]=%d p[2]=%d \n\n", p[0], p[1], p[2]);

    p[0] = 60;
    p[1] = 70;
    p[2] = 80;
    printf("a[0]=%d a[1]=%d a[2]=%d \n", a[0], a[1], a[2]);
    printf("p[0]=%d p[1]=%d p[2]=%d \n", p[0], p[1], p[2]);
    return 0;
}`,
     note:`<code>p = a;</code> 로 p가 배열 a를 가리키게 하면 <code>p[0]</code>, <code>p[1]</code> 처럼 인덱스를 붙여 배열처럼 쓸 수 있다. p로 원소를 바꾸면 같은 메모리를 보는 a의 값도 바뀐다. 배열이 결국 포인터로 구현된다는 것을 보여 준다.`},
    {t:"out", h:"a[0]=10 a[1]=20 a[2]=30 \np[0]=10 p[1]=20 p[2]=30 \n\na[0]=60 a[1]=70 a[2]=80 \np[0]=60 p[1]=70 p[2]=80 "},
    {t:"warn", h:`배열 이름은 <b>상수 포인터</b>다. <code>p = a;</code> 는 되지만 <code>a = p;</code> 나 <code>a++;</code> 는 컴파일 오류다(배열에는 대입할 수 없고, 증가시킬 lvalue도 아니다). 위치를 옮겨 가며 읽으려면 포인터 변수 p를 따로 만든다.`},
    {t:"ex", h:`<b>중간점검</b>
      <br>① 배열의 첫 원소 주소를 구하는 방법은 <code>&amp;a[0]</code> 과 배열 이름 <code>a</code> 두 가지다.
      <br>② <code>*a</code> 는 첫 번째 원소 a[0]의 값이다.
      <br>③ 배열 이름에 다른 변수의 주소를 대입할 수 없다(상수이므로).
      <br>④ 포인터로 배열 원소를 참조할 수 있다.
      <br>⑤ 포인터를 배열 이름처럼 쓸 수 있다. <code>p[i]</code>`}
  ]},
  { id:"c11-10", title:"배열 매개변수와 포인터", en:"array parameter",
    blocks:[
    {t:"p", h:`일반 매개변수 <code>void sub(int x)</code> 는 x의 기억 장소가 새로 할당되어 값이 복사된다. 배열 매개변수 <code>void sub(int b[])</code> 는 b에 기억 장소가 할당되지 않는다. 배열 전체를 함수로 복사하려면 시간이 많이 걸리기 때문이다. 배열 매개변수는 <b>포인터로 생각</b>하면 된다.`},
    {t:"table", h:`<table><tr><th>배열 매개변수</th><th>포인터 매개변수</th></tr>
      <tr><td><code>void sub(int b[], int size)</code></td><td><code>void sub(int *b, int size)</code></td></tr>
      <tr><td>b[0] = 4; b[1] = 5; b[2] = 6;</td><td>b[0] = 4; b[1] = 5; b[2] = 6;</td></tr>
      <tr><td colspan="2">두 방법은 완전히 동일하다. 배열의 이름과 포인터는 근본적으로 같다.</td></tr></table>`},
    {t:"code", cap:"배열 매개변수로 원본 변경", s:R`#include <stdio.h>
void sub(int b[], int n);

int main(void)
{
    int a[3] = { 1, 2, 3 };

    printf("%d %d %d\n", a[0], a[1], a[2]);
    sub(a, 3);
    printf("%d %d %d\n", a[0], a[1], a[2]);
    return 0;
}

void sub(int b[], int n)
{
    b[0] = 4;
    b[1] = 5;
    b[2] = 6;
}`,
     note:`<code>sub(a, 3)</code> 에서 배열의 이름 a는 포인터이므로 b는 같은 배열을 가리킨다. 그래서 함수 안의 대입이 main의 a에 그대로 반영된다. 이 코드에서 n은 쓰이지 않지만 크기를 알려 주는 습관을 보여 준다.`},
    {t:"out", h:"1 2 3\n4 5 6"},
    {t:"p", h:`포인터를 쓰면 인덱스 표기법보다 빠르다. 인덱스를 주소로 바꾸는 계산이 필요 없기 때문이다. 다만 컴파일러가 최적화를 하면 성능은 거의 비슷해진다.`},
    {t:"code", cap:"인덱스 표기법과 포인터 합계", s:R`#include <stdio.h>

int get_sum1(int a[], int n)
{
    int i;
    int sum = 0;

    for (i = 0; i < n; i++)
        sum += a[i];     // 인덱스 표기법
    return sum;
}

int get_sum2(int a[], int n)
{
    int i, sum = 0;
    int *p;

    p = a;
    for (i = 0; i < n; i++)
        sum += *p++;     // 포인터 사용
    return sum;
}

int main(void)
{
    int a[5] = { 1, 2, 3, 4, 5 };

    printf("%d %d\n", get_sum1(a, 5), get_sum2(a, 5));
    return 0;
}`,
     note:`슬라이드는 두 함수만 보여 주고, 확인용으로 main을 붙였다. <code>get_sum2</code> 의 <code>sum += *p++</code> 는 p가 가리키는 값을 sum에 더하고 p를 다음 칸으로 옮기는 한 줄이다. 두 함수는 같은 결과 15를 낸다.`},
    {t:"out", h:"15 15"}
  ]},
  { id:"c11-11", title:"Lab 영상 처리", en:"image brightness",
    blocks:[
    {t:"p", h:`디지털 이미지는 숫자들의 배열로 볼 수 있다. 각 숫자가 한 픽셀의 밝기다. 이미지 안의 모든 픽셀 값을 10씩 증가시켜 밝게 만든다.`},
    {t:"code", cap:"이미지 밝게 하기", s:R`#include <stdio.h>
#define SIZE 5

void print_image(int image[][SIZE])
{
    int r, c;

    for (r = 0; r < SIZE; r++) {
        for (c = 0; c < SIZE; c++) {
            printf("%03d ", image[r][c]);
        }
        printf("\n");
    }
    printf("\n");
}

void brighten_image(int image[][SIZE])
{
    int r, c;
    int *p;

    p = &image[0][0];        // 첫 픽셀 주소
    for (r = 0; r < SIZE; r++) {
        for (c = 0; c < SIZE; c++) {
            *p += 10;        // 밝기 10 증가
            p++;
        }
    }
}

int main(void)
{
    int image[5][5] = {
        { 10, 20, 30, 40, 50 },
        { 10, 20, 30, 40, 50 },
        { 10, 20, 30, 40, 50 },
        { 10, 20, 30, 40, 50 },
        { 10, 20, 30, 40, 50 } };

    print_image(image);
    brighten_image(image);
    print_image(image);
    return 0;
}`,
     note:`<code>print_image</code> 는 <code>%03d</code> 로 세 자리를 맞춰 찍고 한 장이 끝나면 빈 줄을 하나 더 찍는다. <code>brighten_image</code> 는 첫 픽셀 <code>&amp;image[0][0]</code> 의 주소를 포인터 p에 넣고 <code>*p += 10; p++;</code> 를 25번 반복한다. 2차원 배열도 메모리에는 행이 이어진 한 줄로 저장되므로 p를 한 칸씩 옮기면 모든 원소를 차례로 방문한다. 배열 매개변수의 열 크기(<code>[SIZE]</code>)는 꼭 적는다.`},
    {t:"out", h:"010 020 030 040 050 \n010 020 030 040 050 \n010 020 030 040 050 \n010 020 030 040 050 \n010 020 030 040 050 \n\n020 030 040 050 060 \n020 030 040 050 060 \n020 030 040 050 060 \n020 030 040 050 060 \n020 030 040 050 060 \n"}
  ]},
  { id:"c11-12", title:"Lab 평점 변환", en:"grade conversion",
    blocks:[
    {t:"p", h:`학생들의 평점은 4.3점이 만점이다. 배열 <code>grades[]</code> 에 학생 10명의 평점이 저장되어 있을 때, 이를 100점 만점으로 바꾸어 배열 <code>scores[]</code> 에 저장하는 함수를 작성하고 테스트한다. 변환은 비례식 <code>100 : 4.3 = y : x</code> 를 쓴다.`},
    {t:"code", cap:"평점을 100점 만점으로 변환", s:R`#include <stdio.h>

void convert(double *grades, double *scores, int size)
{
    int i;

    for (i = 0; i < size; i++) {
        scores[i] = grades[i] * 100.0 / 4.3;   // 4.3 만점을 100점 만점으로
    }
}

int main(void)
{
    double grades[10] = { 0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.3 };
    double scores[10];
    int i;

    convert(grades, scores, 10);
    for (i = 0; i < 10; i++)
        printf("%05.2f ", grades[i]);
    printf("\n");
    for (i = 0; i < 10; i++)
        printf("%05.2f ", scores[i]);
    printf("\n");
    return 0;
}`,
     note:`슬라이드는 함수 머리 <code>void convert(double *grades, double *scores, int size)</code> 와 for 문 틀만 주고 안을 비워 두었다. 여기서는 비례식을 그대로 옮긴 <code>grades[i] * 100.0 / 4.3</code> 으로 채웠다. 매개변수가 포인터지만 <code>grades[i]</code> 처럼 배열 표기를 쓸 수 있고, scores는 원본 배열이라 함수가 채운 값이 main에서 그대로 보인다. <code>%05.2f</code> 는 전체 폭 5칸에 소수점 아래 두 자리, 빈 앞자리는 0으로 채운다.`},
    {t:"out", h:"00.00 00.50 01.00 01.50 02.00 02.50 03.00 03.50 04.00 04.30 \n00.00 11.63 23.26 34.88 46.51 58.14 69.77 81.40 93.02 100.00 "}
  ]},
  { id:"c11-13", title:"Mini Project 자율주행 자동차", en:"sensor data",
    blocks:[
    {t:"p", h:`자율주행 자동차에서 <code>getSensorData()</code> 함수를 호출해 왼쪽, 중간, 오른쪽 센서가 측정한 장애물과의 거리 3개(double형)를 받는다. 함수는 크기 3인 배열의 주소를 받아 거기에 0~99의 난수를 채운다.`},
    {t:"ex", h:`<b>슬라이드의 틀</b>
      <br><code>void getSensorData(double* p)</code>
      <br><code>{</code>
      <br><code>&nbsp;&nbsp;&nbsp;&nbsp;// 여기를 작성한다.</code>
      <br><code>&nbsp;&nbsp;&nbsp;&nbsp;return;</code>
      <br><code>}</code>
      <br>main은 <code>double sensorData[3];</code> 을 만들어 <code>getSensorData(sensorData);</code> 로 호출하고 세 값을 출력한다.`},
    {t:"code", cap:"센서 데이터 받기", s:R`#include <stdio.h>
#include <stdlib.h>

// 0부터 99까지의 난수(실수 형태)를 발생하여 크기가 3인 배열 p에 저장한다.
void getSensorData(double* p)
{
    p[0] = rand() % 100;
    p[1] = rand() % 100;
    p[2] = rand() % 100;
    return;
}

int main(void)
{
    double sensorData[3];

    getSensorData(sensorData);
    printf("왼쪽 센서와 장애물과의 거리: %lf \n", sensorData[0]);
    printf("중간 센서와 장애물과의 거리: %lf \n", sensorData[1]);
    printf("오른쪽 센서와 장애물과의 거리: %lf \n", sensorData[2]);
    return 0;
}`,
     note:`함수 하나가 값을 3개 돌려줘야 하는데 return은 값을 하나만 반환할 수 있다. 그래서 배열의 주소를 받아 함수 안에서 그 배열을 직접 채운다. <code>rand() % 100</code> 은 정수 0~99이고 double 원소에 대입할 때 실수로 바뀐다. 난수 값은 환경마다 다르며 아래는 슬라이드의 결과다.`},
    {t:"out", h:"왼쪽 센서와 장애물과의 거리: 41.000000 \n중간 센서와 장애물과의 거리: 67.000000 \n오른쪽 센서와 장애물과의 거리: 34.000000 "},
    {t:"key", h:`<b>포인터를 쓰는 이유.</b> 연결 리스트나 이진 트리 같은 향상된 자료 구조를 만들 수 있고, 포인터를 매개변수로 받아 함수 바깥 변수의 값을 바꾸는 참조에 의한 호출이 가능하며, 동적 메모리 할당(17장)에도 쓴다.`}
  ]}
]},

{ id:"ch12", no:12, title:"문자열", color:3,
  summary:"문자열과 NULL 문자, 문자 배열과 문자열 상수, 문자와 문자열 입출력, ctype과 string.h 함수, 문자열 배열",
  sections:[
  { id:"c12-1", title:"문자열과 NULL 문자", en:"string and NULL character",
    blocks:[
    {t:"p", h:"컴퓨터가 하는 일의 상당수는 텍스트를 다루는 일이다. <b>문자열(string)</b>은 문자들이 여러 개 모인 것이고, <code>\"A\"</code>, <code>\"Hello World!\"</code>, <code>\"변수 score의 값은 %d입니다\"</code> 같은 것이 모두 문자열이다."},
    {t:"p", h:"C에는 문자열 전용 자료형이 없다. 문자 하나는 <code>char</code>형 변수에 저장하고, 변경할 수 있는 문자열은 <b>char형 배열</b>에 저장한다."},
    {t:"table", h:R`<table><tr><th>표기</th><th>의미</th><th>메모리</th></tr>
<tr><td><code>A</code></td><td>컴파일러는 변수 이름으로 본다</td><td>변수 A가 있어야 한다</td></tr>
<tr><td><code>'A'</code></td><td>문자 A 하나. 값은 아스키 코드 65</td><td>1바이트 문자</td></tr>
<tr><td><code>"A"</code></td><td>문자 A만으로 이루어진 문자열</td><td><code>'A'</code>, <code>'\0'</code> 두 칸</td></tr></table>`},
    {t:"code", cap:"'A'와 \"A\"의 차이 확인", s:R`#include <stdio.h>

int main(void)
{
    char ch = 'A';

    printf("'A'의 값=%d\n", ch);                       // 문자 하나, 아스키 코드값
    printf("sizeof(\"A\")=%d\n", (int)sizeof("A"));       // 'A'와 '\0' 두 칸
    printf("sizeof(\"Seoul\")=%d\n", (int)sizeof("Seoul"));
    return 0;
}`,
     note:"<code>'A'</code>는 문자 하나라서 값 65 하나이고, <code>\"A\"</code>는 끝에 NULL 문자가 붙어 <code>sizeof</code>가 2다. <code>\"Seoul\"</code>은 글자 5개에 NULL 문자 1개를 더해 6이다."},
    {t:"out", h:"'A'의 값=65\nsizeof(\"A\")=2\nsizeof(\"Seoul\")=6"},
    {t:"key", h:"문자열 상수의 크기는 글자 수보다 항상 1 크다. 끝 표시인 <code>'\\0'</code> 한 칸이 더 필요하기 때문이다."},
    {t:"ex", h:"중간 점검 5번의 답. <code>B</code>는 변수 이름, <code>'B'</code>는 문자 하나(아스키 66), <code>\"B\"</code>는 <code>'B'</code>와 <code>'\\0'</code>으로 이루어진 길이 1인 문자열이다."},
    {t:"p", h:"문자열은 어디서 끝나는지 알 수 없으므로 끝에 표시를 해 준다. 이 표시가 <b>NULL 문자</b>이고 <code>'\\0'</code>으로 쓴다. 아스키 코드값은 0이다. <code>NULL</code>과 <code>'\\0'</code>과 <code>0</code>은 같은 값이라 <code>while (str[i] != 0)</code>, <code>!= NULL</code>, <code>!= '\\0'</code>이 모두 같은 검사다."},
    {t:"p", h:"<code>char str[10]</code>에 <code>\"seoul\"</code>을 넣었을 때와 NULL 문자가 없을 때를 비교하면 다음과 같다."},
    {t:"table", h:R`<table><tr><th></th><th>str[0]</th><th>str[1]</th><th>str[2]</th><th>str[3]</th><th>str[4]</th><th>str[5]</th><th>str[6]</th><th>str[7]</th><th>str[8]</th><th>str[9]</th></tr>
<tr><td>올바른 문자열</td><td>s</td><td>e</td><td>o</td><td>u</td><td>l</td><td><b>\0</b></td><td>쓰레기</td><td>쓰레기</td><td>쓰레기</td><td>쓰레기</td></tr>
<tr><td>끝 표시 없음</td><td>s</td><td>e</td><td>o</td><td>u</td><td>l</td><td>#</td><td>%</td><td>?</td><td>&</td><td>$</td></tr></table>`},
    {t:"p", h:"위 칸에서 첫째 줄은 <code>printf(\"%s\", str)</code>이 <code>\\0</code>을 만나 <code>seoul</code>에서 멈춘다. 둘째 줄은 끝을 알 수 없으므로 뒤쪽 쓰레기 값까지 계속 출력한다."},
    {t:"code", cap:"문자를 하나씩 넣고 NULL 문자까지 출력", s:R`#include <stdio.h>

int main(void)
{
    int i;
    char str[4];

    str[0] = 'a';
    str[1] = 'b';
    str[2] = 'c';
    str[3] = '\0';          // 문자열의 끝 표시

    i = 0;
    while (str[i] != '\0')  // NULL 문자를 만날 때까지 출력
    {
        printf("%c", str[i]);
        i++;
    }
    return 0;
}`,
     note:"<code>str[3]</code>에 <code>'\\0'</code>을 직접 넣었기 때문에 <code>while</code>이 <code>str[i] != '\\0'</code>인 동안만 돌아 <code>abc</code>만 출력한다. 이 줄을 빼면 반복이 끝나지 않고 배열 밖의 값을 읽는다."},
    {t:"out", h:"abc"},
    {t:"warn", h:"<b>배열 크기에는 NULL 문자 자리를 더한다.</b> 문자 3개짜리 문자열 <code>\"abc\"</code>를 담으려면 <code>char str[4]</code> 이상이 필요하다. 중간 점검 7번의 답이 이것이다."},
    {t:"warn", h:"NULL 문자로 끝나지 않는 문자 배열을 <code>%s</code>로 출력하면 끝을 찾지 못해 쓰레기 값이 따라 나오고, 운이 나쁘면 프로그램이 멈춘다."},
    {t:"ex", h:"중간 점검 1~4번의 답. ① 문자열은 char형 배열에 NULL 문자로 끝을 표시한 문자들의 모임이다. ② NULL 문자는 문자열의 끝을 알린다. ③ 아스키 코드값은 0이다. ④ 끝을 못 찾아 쓰레기 값이 뒤에 붙어 출력된다."}
  ]},
  { id:"c12-2", title:"문자 배열의 초기화와 기본 예제", en:"initializing char array",
    blocks:[
    {t:"p", h:"문자 배열은 문자를 하나씩 나열하거나 문자열로 초기화할 수 있다. 배열 크기를 비우면 컴파일러가 NULL 문자까지 계산해 크기를 정한다."},
    {t:"table", h:R`<table><tr><th>선언</th><th>메모리 결과</th><th>비고</th></tr>
<tr><td><code>char str[4] = { 'a', 'b', 'c', '\0' };</code></td><td>a b c \0</td><td>문자를 하나씩 나열</td></tr>
<tr><td><code>char str[4] = "abc";</code></td><td>a b c \0</td><td>크기가 딱 맞는 문자열</td></tr>
<tr><td><code>char str[4] = "abcdef";</code></td><td>a b c d (끝 표시 없음)</td><td>배열보다 긴 문자열. 컴파일러가 경고나 오류를 낸다</td></tr>
<tr><td><code>char str[6] = "abc";</code></td><td>a b c \0 \0 \0</td><td>남는 칸은 모두 NULL 문자</td></tr>
<tr><td><code>char str[4] = "";</code></td><td>\0 \0 \0 \0</td><td>빈 문자열. 전부 NULL 문자</td></tr>
<tr><td><code>char str[] = "abc";</code></td><td>a b c \0 (크기 4)</td><td>크기를 컴파일러가 계산</td></tr></table>`},
    {t:"code", cap:"초기화 방법과 크기 확인", s:R`#include <stdio.h>

int main(void)
{
    char s1[4] = { 'a', 'b', 'c', '\0' };   // 문자를 하나씩 나열
    char s2[4] = "abc";                      // 문자열로 초기화
    char s3[6] = "abc";                      // 남는 칸은 모두 '\0'
    char s4[4] = "";                         // 모든 칸이 '\0'
    char s5[] = "abc";                       // 크기를 컴파일러가 계산

    printf("%s %s %s [%s] %s\n", s1, s2, s3, s4, s5);
    printf("s3 크기=%d, s5 크기=%d\n", (int)sizeof(s3), (int)sizeof(s5));

    for (int i = 0; i < 6; i++)              // s3의 각 칸의 아스키 코드
        printf("%d ", s3[i]);
    printf("\n");
    return 0;
}`,
     note:"<code>s3</code>는 6칸이라 <code>abc</code> 뒤에 0이 세 개 들어 있고, <code>s5</code>는 크기를 비웠는데도 NULL 문자 자리까지 포함해 4가 된다. 마지막 줄의 <code>97 98 99 0 0 0</code>이 칸마다 든 아스키 코드값이다."},
    {t:"out", h:"abc abc abc [] abc\ns3 크기=6, s5 크기=4\n97 98 99 0 0 0"},
    {t:"warn", h:"<code>char str[4] = \"abcdef\";</code>는 쓰면 안 된다. 4칸에 앞 글자만 들어가고 NULL 문자 자리가 없어 문자열이 되지 못한다."},
    {t:"ex", h:"중간 점검 8번의 답. 문자를 중괄호로 하나씩 나열하고 마지막에 <code>'\\0'</code>을 넣는 방법, <code>\"abc\"</code>처럼 문자열 상수로 초기화하는 방법, 크기를 비우고 문자열로 초기화하는 방법이 있다."},
    {t:"p", h:"문자열은 <code>printf(\"%s\", str)</code>로 출력한다. <code>printf(str)</code>처럼 문자열 자체를 서식 문자열로 넘겨도 같은 결과가 나오지만, 문자열 안에 <code>%</code>가 들어 있으면 서식으로 해석되므로 <code>\"%s\"</code>를 쓰는 편이 안전하다."},
    {t:"code", cap:"문자열 세 개 출력", s:R`#include <stdio.h>

int main(void)
{
    char str1[6] = "Seoul";
    char str2[3] = { 'i', 's', '\0' };
    char str3[] = "the capital city of Korea.";

    printf("%s %s %s\n", str1, str2, str3);
    return 0;
}`,
     note:"<code>str1</code>은 글자 5개에 NULL 문자 한 칸을 더해 <code>[6]</code>이고, <code>str2</code>는 <code>{ 'i', 's', '\\0' }</code>이라 3칸이다. <code>str3</code>은 크기를 비워 컴파일러에 맡겼다. <code>%s</code>가 각각 NULL 문자까지 읽어 세 문자열이 이어서 나온다."},
    {t:"out", h:"Seoul is the capital city of Korea."},
    {t:"code", cap:"문자열 복사", s:R`#include <stdio.h>

int main(void)
{
    char src[] = "The worst things to eat before you sleep";
    char dst[100];
    int i;

    printf("원본 문자열=%s\n", src);
    for (i = 0; src[i] != '\0'; i++)   // NULL 문자 전까지 복사
        dst[i] = src[i];
    dst[i] = '\0';                      // 끝 표시를 직접 붙임

    printf("복사된 문자열=%s\n", dst);
    return 0;
}`,
     note:"반복문이 <code>src[i] != '\\0'</code>인 동안 한 글자씩 <code>dst</code>로 옮긴다. 반복이 끝났을 때 NULL 문자는 복사되지 않았으므로 <code>dst[i] = '\\0'</code>으로 직접 붙여야 문자열이 완성된다. 라이브러리 함수 <code>strcpy</code>가 하는 일이 이것이다."},
    {t:"out", h:"원본 문자열=The worst things to eat before you sleep\n복사된 문자열=The worst things to eat before you sleep"},
    {t:"code", cap:"문자열 길이 계산", s:R`// 문자열의 길이를 구하는 프로그램
#include <stdio.h>

int main(void)
{
    char str[30] = "C language is easy";
    int i = 0;

    while (str[i] != 0)    // 또는 NULL, '\0'
        i++;

    printf("문자열 \"%s\"의 길이는 %d입니다.\n", str, i);
    return 0;
}`,
     note:"NULL 문자를 만날 때까지 <code>i</code>를 세면 문자열의 길이가 된다. 길이는 NULL 문자를 세지 않으므로 <code>\"C language is easy\"</code>는 18이다. <code>strlen</code> 함수가 같은 일을 한다."},
    {t:"out", h:"문자열 \"C language is easy\"의 길이는 18입니다."}
  ]},
  { id:"c12-3", title:"문자 배열의 변경과 문자열 상수", en:"modifying and string literal",
    blocks:[
    {t:"p", h:"문자 배열의 내용은 실행 중에 바꿀 수 있다. 방법은 두 가지다. 원소를 하나씩 대입하거나, <code>strcpy()</code>로 문자열 전체를 복사한다."},
    {t:"code", cap:"배열 내용 바꾸기", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>

int main(void)
{
    char str[10] = "Hello";

    strcpy(str, "World");       // 방법 2, 문자열 복사
    printf("%s\n", str);

    str[0] = 'H';               // 방법 1, 원소별 대입
    str[1] = 'i';
    str[2] = '\0';
    printf("%s\n", str);

    // str = "World";           // 문법 오류, 배열 이름에는 대입할 수 없음
    return 0;
}`,
     note:"<code>strcpy</code>는 NULL 문자까지 한꺼번에 복사한다. 원소별 대입은 마지막에 <code>'\\0'</code>을 직접 넣어야 한다. 주석 처리한 <code>str = \"World\"</code>는 배열 이름이 바꿀 수 없는 주소 상수라서 문법 오류다."},
    {t:"out", h:"World\nHi"},
    {t:"warn", h:"<b>문자열 대입은 strcpy로 한다.</b> 문자 배열에 <code>=</code>로 문자열을 넣으려 하면 오류다. 대입이 되는 경우는 선언할 때의 초기화뿐이다."},
    {t:"p", h:"프로그램 소스 안에 적은 <code>\"HelloWorld\"</code> 같은 문자열을 <b>문자열 상수</b>라 한다. 이 값은 메모리의 텍스트 세그먼트에 저장된다. 텍스트 세그먼트는 읽기만 하는 영역이라 바꿀 수 없다."},
    {t:"table", h:R`<table><tr><th>메모리 영역</th><th>저장되는 것</th><th>특징</th></tr>
<tr><td>Text Segment(Code Segment)</td><td>기계어로 번역된 코드, 문자열 상수 같은 rodata</td><td>읽기 전용이라 변경 불가</td></tr>
<tr><td>Data Segment</td><td>전역 변수, 정적(static) 변수</td><td>쓰기가 가능해서 실행 중 변경할 수 있다</td></tr>
<tr><td>Stack</td><td>함수의 지역 변수와 매개변수</td><td>함수가 호출되면 스택 프레임을 쌓고(Push) 반환되면 제거한다(Pop). 크기는 컴파일할 때 정해진다</td></tr>
<tr><td>Heap</td><td>malloc, realloc, free로 동적 할당한 메모리</td><td>크기가 실행할 때 정해진다</td></tr></table>`},
    {t:"p", h:"<code>char *p = \"HelloWorld\";</code>는 문자열 상수가 텍스트 세그먼트에 놓이고, 포인터 변수 <code>p</code>가 그 시작 주소를 가리키게 하는 문장이다. 포인터 <code>p</code>의 값은 바꿀 수 있다. 문자열 상수 자체는 바꿀 수 없다."},
    {t:"table", h:R`<table><tr><th></th><th><code>char p[] = "HelloWorld";</code></th><th><code>char *p = "HelloWorld";</code></th></tr>
<tr><td>문자열이 놓이는 곳</td><td>배열 안에 복사본이 생긴다</td><td>텍스트 세그먼트의 상수를 가리킨다</td></tr>
<tr><td>내용 변경</td><td>가능, <code>p[0] = 'J';</code> 또는 strcpy</td><td>불가능, 오류 발생</td></tr>
<tr><td>다른 문자열 연결</td><td>불가능, <code>p = "..."</code> 오류</td><td>가능, <code>p = "Goodbye";</code></td></tr>
<tr><td>sizeof</td><td>배열 전체 크기(글자 수 + 1)</td><td>포인터 크기(보통 8바이트)</td></tr></table>`},
    {t:"code", cap:"문자열 상수를 가리키는 포인터", s:R`#include <stdio.h>

int main(void)
{
    char* p = "HelloWorld";
    printf("%s \n", p);

    p = "Welcome to C World!";   // 가능, 포인터가 다른 문자열을 가리킴
    printf("%s \n", p);

    p = "Goodbye";               // 가능
    printf("%s \n", p);

    // p[0] = 'a';               // 오류 발생, 문자열 상수는 읽기 전용
    return 0;
}`,
     note:"<code>p</code>가 가리키는 대상을 다른 문자열 상수로 바꾸는 것은 가능해서 세 문자열이 차례로 출력된다. 반면 마지막 줄의 <code>p[0] = 'a'</code>는 읽기 전용 영역에 쓰려는 것이라 오류가 난다."},
    {t:"out", h:"HelloWorld \nWelcome to C World! \nGoodbye"},
    {t:"code", cap:"배열과 포인터 비교", s:R`#include <stdio.h>
#include <string.h>

int main(void)
{
    char arr[] = "HelloWorld";
    char* p = "HelloWorld";

    printf("sizeof(arr)=%d, sizeof(p)=%d\n", (int)sizeof(arr), (int)sizeof(p));
    printf("strlen(arr)=%d, strlen(p)=%d\n", (int)strlen(arr), (int)strlen(p));

    arr[0] = 'J';       // 배열은 내용 변경 가능
    printf("%s\n", arr);
    return 0;
}`,
     note:"<code>sizeof(arr)</code>는 글자 10개와 NULL 문자까지 11이고 <code>sizeof(p)</code>는 포인터 변수의 크기다. <code>strlen</code>은 둘 다 NULL 문자를 뺀 10을 준다. 배열은 내용을 <code>'J'</code>로 바꿀 수 있다."},
    {t:"out", h:"sizeof(arr)=11, sizeof(p)=8\nstrlen(arr)=10, strlen(p)=10\nJelloWorld"},
    {t:"warn", h:"<code>char p[] = \"HelloWorld\"; strcpy_s(p, \"Goodbye\");</code>처럼 내용을 바꾸려면 배열로 선언해야 한다. Visual Studio에서 <code>strcpy_s</code>는 크기를 가운데 인수로 받아 <code>strcpy_s(p, sizeof(p), \"Goodbye\")</code>로 쓴다."},
    {t:"ex", h:"중간 점검 6번의 답. 변경 가능한 문자열은 문자 배열에 저장된다. 문자열 상수는 읽기 전용이다."}
  ]},
  { id:"c12-4", title:"문자 입출력 라이브러리", en:"getchar, putchar, _getch",
    blocks:[
    {t:"p", h:"문자 하나를 읽고 쓰는 방법은 여러 가지다."},
    {t:"table", h:R`<table><tr><th>함수</th><th>설명</th></tr>
<tr><td><code>int getchar(void)</code></td><td>하나의 문자를 읽어서 반환한다</td></tr>
<tr><td><code>void putchar(int c)</code></td><td>변수 c에 저장된 문자를 출력한다</td></tr>
<tr><td><code>int _getch(void)</code></td><td>하나의 문자를 읽어서 반환한다(버퍼를 사용하지 않음)</td></tr>
<tr><td><code>void _putch(int c)</code></td><td>변수 c에 저장된 문자를 출력한다(버퍼를 사용하지 않음)</td></tr>
<tr><td><code>scanf("%c", &amp;c)</code></td><td>하나의 문자를 읽어서 변수 c에 저장한다</td></tr>
<tr><td><code>printf("%c", c);</code></td><td>변수 c에 저장된 문자를 출력한다</td></tr></table>`},
    {t:"code", cap:"Lab 문자의 아스키 코드값 출력", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    char ch;

    printf("문자를 입력하시오: ");
    scanf("%c", &ch);
    printf("아스키 코드값=%d\n", ch);
    return 0;
}`,
     note:"<code>%c</code>로 읽은 문자를 <code>%d</code>로 출력하면 아스키 코드값이 나온다. 대문자 A는 65다."},
    {t:"out", h:"문자를 입력하시오: A\n아스키 코드값=65"},
    {t:"p", h:"키보드로 친 문자는 먼저 <b>버퍼</b>에 모이고, 엔터키(<code>\\n</code>)가 입력되면 한꺼번에 프로그램으로 전달된다. 입력할 때 엔터키를 쳐야만 입력이 받아지는 이유가 이것이다."},
    {t:"code", cap:"getchar와 putchar로 입력을 그대로 출력", s:R`#include <stdio.h>

int main(void)
{
    int ch;     // EOF는 정수형이므로 int로 선언

    while ((ch = getchar()) != EOF)
        putchar(ch);
    return 0;
}`,
     note:"<code>getchar()</code>는 엔터키가 들어올 때까지 버퍼에 쌓인 글자를 하나씩 돌려준다. 그래서 한 줄을 입력하고 엔터를 쳐야 출력이 나온다. 반복은 파일의 끝을 뜻하는 <code>EOF</code>가 올 때 끝난다. 입력을 끝내려면 Windows에서는 Ctrl+Z를 입력한다. 아래 결과의 첫 글자 줄이 입력, 다음 줄이 출력이다."},
    {t:"out", h:"a\na\nb\nb\n^Z"},
    {t:"warn", h:"<b>EOF는 정수형</b>이라 <code>getchar()</code>의 반환값을 받는 변수는 <code>int</code>로 선언한다. <code>char</code>에 받으면 EOF를 제대로 구별하지 못한다."},
    {t:"code", cap:"_getch와 _putch", s:R`#include <stdio.h>
#include <conio.h>

int main(void)
{
    int ch;

    while ((ch = _getch()) != 'q')   // 버퍼 없이 키를 바로 읽음
        _putch(ch);                   // 에코가 없으므로 직접 출력
    return 0;
}`,
     note:"<code>_getch()</code>는 버퍼를 쓰지 않아 키를 누르는 즉시 값을 돌려주고 화면에 에코도 하지 않는다. 그래서 읽은 글자를 <code>_putch</code>로 직접 출력했다. 'q'를 누르면 끝난다. <code>conio.h</code>는 Visual Studio에서 쓰는 헤더라 gcc에는 없다. 아래 결과는 <code>_getch</code>를 <code>getchar</code>로 바꿔 abcq를 넣은 결과이고, 실제 <code>_getch</code>는 엔터 없이 abc가 바로 찍힌다."},
    {t:"out", h:"abc"},
    {t:"table", h:R`<table><tr><th></th><th>헤더파일</th><th>버퍼 사용</th><th>에코</th><th>응답성</th><th>문자 수정</th></tr>
<tr><td><code>getchar()</code></td><td><code>stdio.h</code></td><td>사용함(엔터키를 눌러야 입력됨)</td><td>에코함</td><td>줄 단위</td><td>가능</td></tr>
<tr><td><code>_getch()</code></td><td><code>conio.h</code></td><td>사용하지 않음</td><td>에코하지 않음</td><td>문자 단위</td><td>불가능</td></tr>
<tr><td><code>_getche()</code></td><td><code>conio.h</code></td><td>사용하지 않음</td><td>에코함</td><td>문자 단위</td><td>불가능</td></tr></table>`},
    {t:"key", h:"버퍼 없이 키를 바로 받으려면 <code>_getch()</code>를 쓴다. 용도에 맞는 함수를 고른다."},
    {t:"ex", h:"중간 점검의 답. getchar는 엔터키를 눌러야 입력이 전달되고 _getch는 누르는 즉시 전달된다. 문자 하나를 입력받는 방법은 getchar, _getch, scanf(\"%c\")처럼 여러 가지가 있다."}
  ]},
  { id:"c12-5", title:"문자열 입출력 라이브러리", en:"scanf, gets_s, puts",
    blocks:[
    {t:"table", h:R`<table><tr><th>함수</th><th>설명</th></tr>
<tr><td><code>scanf("%s", s)</code></td><td>문자열을 읽어서 문자 배열 s[]에 저장</td></tr>
<tr><td><code>printf("%s", s)</code></td><td>배열 s[]에 저장된 문자열을 출력한다</td></tr>
<tr><td><code>char *gets_s(char *s, int size)</code></td><td>한 줄의 문자열을 읽어서 문자 배열 s[]에 저장한다</td></tr>
<tr><td><code>int puts(const char *s)</code></td><td>배열 s[]에 저장되어 있는 한 줄의 문자열을 출력한다</td></tr></table>`},
    {t:"code", cap:"scanf로 문자열 입력", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    char name[100];
    char address[100];

    printf("이름을 입력하시오: ");
    scanf("%s", name);
    printf("현재 거주하는 주소를 입력하시오: ");
    scanf("%s", address);

    printf("\n이름: %s \n", name);
    printf("주소: %s \n", address);
    return 0;
}`,
     note:"<code>scanf(\"%s\", name)</code>은 공백이나 엔터를 만나면 거기서 읽기를 멈춘다. 그래서 주소에 \"서울시 종로구 100번지\"를 쳐도 첫 단어 \"서울시\"만 저장된다. 배열 이름이 이미 주소라서 <code>name</code> 앞에 <code>&amp;</code>를 붙이지 않는다."},
    {t:"out", h:"이름을 입력하시오: 홍길동\n현재 거주하는 주소를 입력하시오: 서울시 종로구 100번지\n\n이름: 홍길동 \n주소: 서울시"},
    {t:"warn", h:"<b>scanf(\"%s\")는 한 단어만 읽는다.</b> 공백이 들어 있는 한 줄을 입력받으려면 gets_s를 쓴다. 위 결과의 \"주소가 다 저장되지 못한다\"가 슬라이드가 지적한 문제다."},
    {t:"code", cap:"gets_s와 puts로 한 줄 입력과 출력", s:R`#include <stdio.h>

int main(void)
{
    char name[100];
    char address[100];

    printf("이름을 입력하시오: ");
    gets_s(name, 100);
    printf("현재 거주하는 주소를 입력하시오: ");
    gets_s(address, 100);

    puts(name);
    puts(address);
    return 0;
}`,
     note:"<code>gets_s(s, 100)</code>은 엔터키 전까지 공백을 포함한 한 줄을 읽고 최대 99글자까지 저장한다. 한 단어 이상을 입력받을 때 쓴다. <code>puts</code>는 출력 뒤에 줄바꿈을 자동으로 붙인다. 위 코드는 슬라이드 그대로이며 Visual Studio에서만 컴파일된다. <code>gets</code>는 크기 제한이 없어 위험해서 C11 표준에서 빠졌고 gcc에는 <code>gets_s</code>도 없다. 결과는 <code>fgets</code>로 바꾼 사본으로 확인했다."},
    {t:"out", h:"이름을 입력하시오: 홍길동\n현재 거주하는 주소를 입력하시오: 서울시 종로구 100번지\n홍길동\n서울시 종로구 100번지"},
    {t:"code", cap:"Lab 공백 문자 삭제 함수", s:R`#include <stdio.h>
#define SIZE 100

void delete_space(char s[])
{
    int i = 0, j = 0;

    while (s[i] != '\0') {
        if (s[i] != ' ') {      // (1) 공백이 아니면
            s[j] = s[i];        // (2) 앞으로 당겨 저장
            j++;
        }
        i++;                    // (3) 다음 문자로
    }
    s[j] = '\0';                // 끝 표시
}

int main(void)
{
    char str[SIZE];

    printf("공백 문자가 있는 문자열을 입력하시오: ");
    gets_s(str, SIZE);
    delete_space(str);
    printf("%s \n", str);
    return 0;
}`,
     note:"슬라이드의 빈칸 세 곳을 채운 답이다. 읽는 위치 <code>i</code>와 쓰는 위치 <code>j</code>를 따로 두고, 공백이 아닌 문자만 <code>s[j]</code>에 앞으로 당겨 저장한다. 마지막에 <code>s[j] = '\\0'</code>으로 새 끝을 표시한다. 빈칸은 (1) <code>s[i] != ' '</code>, (2) <code>s[i]</code>, (3) <code>i++</code>다."},
    {t:"out", h:"공백 문자가 있는 문자열을 입력하시오: I love you!\nIloveyou!"},
    {t:"code", cap:"Lab 문자열 안의 특정 문자 개수 세기", s:R`#include <stdio.h>
#define SIZE 100

int str_chr(char* s, int c)
{
    int i, count = 0;

    for (i = 0; s[i] != '\0'; i++)
        if (s[i] == c)
            count++;
    return count;
}

int main(void)
{
    char str[SIZE];
    char ch;

    printf("문자열을 입력하시오: ");
    gets_s(str, SIZE);
    printf("개수를 셀 문자를 입력하시오: ");
    ch = getchar();
    printf("%c의 개수: %d \n", ch, str_chr(str, ch));
    return 0;
}`,
     note:"슬라이드의 빈칸은 문자 읽기에 <code>getchar()</code>, 함수 호출에 <code>str_chr(str, ch)</code>를 넣는 것이다. 문자열을 끝까지 돌면서 <code>c</code>와 같은 문자가 나올 때마다 <code>count</code>를 늘린다. \"I love you!\"에는 o가 2개 있다."},
    {t:"out", h:"문자열을 입력하시오: I love you!\n개수를 셀 문자를 입력하시오: o\no의 개수: 2"},
    {t:"ex", h:"중간 점검의 답. 한 줄의 텍스트는 <code>gets_s(buf, 100);</code>으로 입력받고, 단어 하나는 <code>scanf(\"%s\", word);</code>로 입력받는다."}
  ]},
  { id:"c12-6", title:"문자 처리 라이브러리 함수", en:"ctype.h",
    blocks:[
    {t:"p", h:"문자를 검사하거나 변환하는 함수는 <code>ctype.h</code>에 들어 있다. 검사 함수는 조건이 참이면 0이 아닌 값을, 거짓이면 0을 반환한다."},
    {t:"table", h:R`<table><tr><th>함수</th><th>설명</th></tr>
<tr><td><code>isalpha(c)</code></td><td>c가 영문자인가(a-z, A-Z)</td></tr>
<tr><td><code>isupper(c)</code></td><td>c가 대문자인가(A-Z)</td></tr>
<tr><td><code>islower(c)</code></td><td>c가 소문자인가(a-z)</td></tr>
<tr><td><code>isdigit(c)</code></td><td>c가 숫자인가(0-9)</td></tr>
<tr><td><code>isalnum(c)</code></td><td>c가 영문자나 숫자인가(a-z, A-Z, 0-9)</td></tr>
<tr><td><code>isxdigit(c)</code></td><td>c가 16진수의 숫자인가(0-9, A-F, a-f)</td></tr>
<tr><td><code>isspace(c)</code></td><td>c가 공백문자인가(' ', '\n', '\t', '\v', '\r')</td></tr>
<tr><td><code>ispunct(c)</code></td><td>c가 구두점 문자인가</td></tr>
<tr><td><code>isprint(c)</code></td><td>c가 출력 가능한 문자인가</td></tr>
<tr><td><code>iscntrl(c)</code></td><td>c가 제어 문자인가</td></tr>
<tr><td><code>isascii(c)</code></td><td>c가 아스키 코드인가</td></tr></table>`},
    {t:"table", h:R`<table><tr><th>함수</th><th>설명</th></tr>
<tr><td><code>toupper(c)</code></td><td>c를 대문자로 바꾼다</td></tr>
<tr><td><code>tolower(c)</code></td><td>c를 소문자로 바꾼다</td></tr>
<tr><td><code>toascii(c)</code></td><td>c를 아스키 코드로 바꾼다</td></tr></table>`},
    {t:"code", cap:"소문자를 대문자로 바꿔 출력", s:R`#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int c;

    while ((c = getchar()) != EOF)
    {
        if (islower(c))         // 소문자인지 검사
            c = toupper(c);     // 대문자로 변환
        putchar(c);
    }
    return 0;
}`,
     note:"<code>islower(c)</code>로 소문자인지 검사하고 맞으면 <code>toupper(c)</code>로 바꾼 뒤 <code>putchar</code>로 출력한다. 입력은 한 줄 단위로 들어오므로 abcdef를 치고 엔터를 누르면 ABCDEF가 나온다. 반복은 EOF(Ctrl+Z)에서 끝난다."},
    {t:"out", h:"abcdef\nABCDEF\n^Z"},
    {t:"code", cap:"검사 함수와 변환 함수 호출", s:R`#include <stdio.h>
#include <ctype.h>

int main(void)
{
    printf("isalpha('a')=%d\n", isalpha('a') != 0);
    printf("isdigit('7')=%d\n", isdigit('7') != 0);
    printf("isspace(' ')=%d\n", isspace(' ') != 0);
    printf("ispunct('.')=%d\n", ispunct('.') != 0);
    printf("toupper('a')=%c, tolower('Q')=%c\n", toupper('a'), tolower('Q'));
    return 0;
}`,
     note:"검사 함수의 반환값은 참일 때 0이 아닌 값이라 <code>!= 0</code>으로 1과 0으로 바꿔 찍었다. 중간 점검 3번의 답이 <code>ispunct('.')</code>이고, 마침표는 구두점이라 참이다. 4번 <code>toupper('a')</code>의 반환값은 대문자 A다."},
    {t:"out", h:"isalpha('a')=1\nisdigit('7')=1\nisspace(' ')=1\nispunct('.')=1\ntoupper('a')=A, tolower('Q')=q"},
    {t:"code", cap:"Lab 단어 세기", s:R`#include <stdio.h>
#include <ctype.h>

int count_word(char* s);

int main(void)
{
    int wc = count_word("the c book...");
    printf("단어의 개수: %d \n", wc);
    return 0;
}

int count_word(char* s)
{
    int i, wc = 0, waiting = 1;     // waiting은 스위치 변수

    for (i = 0; s[i] != '\0'; ++i)  // s의 각 글자 조사
        if (isalpha(s[i]))          // 알파벳이면
        {
            if (waiting)            // 단어를 기다리고 있으면
            {
                wc++;               // 카운터 증가
                waiting = 0;        // 단어를 처리하는 중
            }
        }
        else                        // 알파벳이 아니면
            waiting = 1;            // 단어를 기다린다

    return wc;
}`,
     note:"스위치 변수 <code>waiting</code>으로 단어의 시작을 잡는다. 알파벳을 만났을 때 <code>waiting</code>이 1이면 새 단어가 시작된 것이므로 개수를 늘리고 0으로 바꾼다. 알파벳이 아닌 문자를 만나면 다시 1로 돌려놓는다. \"the c book...\"은 the, c, book으로 3개다. 슬라이드는 종료 조건에 <code>s[i] != NULL</code>을 썼는데 gcc는 char와 포인터 비교라는 경고를 내므로 <code>'\\0'</code>으로 고쳤다."},
    {t:"out", h:"단어의 개수: 3"},
    {t:"ex", h:"중간 점검 1번의 답. 문자 처리 라이브러리 함수를 쓰려면 <code>ctype.h</code>를 포함한다."}
  ]},
  { id:"c12-7", title:"문자열 처리 라이브러리 함수", en:"string.h",
    blocks:[
    {t:"p", h:"문자열 복사, 연결, 비교, 검색 함수는 <code>string.h</code>에 있다. 문자열은 <code>=</code>, <code>==</code>로 다룰 수 없어서 이 함수들이 꼭 필요하다."},
    {t:"table", h:R`<table><tr><th>함수</th><th>설명</th></tr>
<tr><td><code>strlen(s)</code></td><td>문자열 s의 길이를 구한다</td></tr>
<tr><td><code>strcpy(s1, s2)</code></td><td>s2를 s1에 복사한다</td></tr>
<tr><td><code>strcat(s1, s2)</code></td><td>s2를 s1의 끝에 붙여넣는다</td></tr>
<tr><td><code>strcmp(s1, s2)</code></td><td>s1과 s2를 비교한다</td></tr>
<tr><td><code>strncpy(s1, s2, n)</code></td><td>s2의 최대 n개의 문자를 s1에 복사한다</td></tr>
<tr><td><code>strncat(s1, s2, n)</code></td><td>s2의 최대 n개의 문자를 s1의 끝에 붙여넣는다</td></tr>
<tr><td><code>strncmp(s1, s2, n)</code></td><td>최대 n개의 문자까지 s1과 s2를 비교한다</td></tr>
<tr><td><code>strchr(s, c)</code></td><td>문자열 s안에서 문자 c를 찾는다</td></tr>
<tr><td><code>strstr(s1, s2)</code></td><td>문자열 s1에서 문자열 s2를 찾는다</td></tr></table>`},
    {t:"p", h:"<b>문자열 복사.</b> <code>char dst[6]; char src[6] = \"Hello\"; strcpy(dst, src);</code>를 실행하면 src의 여섯 칸(<code>H e l l o \\0</code>)이 NULL 문자까지 dst로 복사된다. <code>dst</code>는 <code>src</code>의 NULL 문자까지 담을 크기여야 한다."},
    {t:"p", h:"<b>문자열 연결.</b> <code>char dst[12] = \"Hello\"; char src[6] = \"World\"; strcat(dst, src);</code>는 dst의 NULL 문자 위치부터 src를 덮어쓰고 끝에 새 NULL 문자를 붙인다."},
    {t:"table", h:R`<table><tr><th></th><th>0</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th><th>8</th><th>9</th><th>10</th><th>11</th></tr>
<tr><td>연결 전 dst</td><td>H</td><td>e</td><td>l</td><td>l</td><td>o</td><td>\0</td><td>?</td><td>?</td><td>?</td><td>?</td><td>?</td><td>?</td></tr>
<tr><td>연결 후 dst</td><td>H</td><td>e</td><td>l</td><td>l</td><td>o</td><td>W</td><td>o</td><td>r</td><td>l</td><td>d</td><td>\0</td><td>?</td></tr></table>`},
    {t:"code", cap:"strcpy와 strcat", s:R`// strcpy와 strcat
#define _CRT_SECURE_NO_WARNINGS
#include <string.h>
#include <stdio.h>

int main(void)
{
    char string[80];

    strcpy(string, "Hello world from ");
    strcat(string, "strcpy ");
    strcat(string, "and ");
    strcat(string, "strcat!");
    printf("string = %s\n", string);
    return 0;
}`,
     note:"<code>strcpy</code>로 첫 문자열을 만들고 <code>strcat</code>을 세 번 호출해 뒤에 이어 붙인다. 이어 붙이는 쪽 배열 <code>string[80]</code>이 결과 전체를 담을 만큼 커야 한다."},
    {t:"out", h:"string = Hello world from strcpy and strcat!"},
    {t:"warn", h:"<b>복사와 연결 대상의 크기를 먼저 확인한다.</b> dst가 작으면 strcpy와 strcat은 배열 밖까지 쓴다. 위 그림에서 dst를 6칸으로 두면 World를 붙일 자리가 없다."},
    {t:"p", h:"<b>문자열 비교.</b> <code>strcmp(s1, s2)</code>는 두 문자열을 사전 순서(lexicographic order)로 비교한다."},
    {t:"table", h:R`<table><tr><th>반환값</th><th>s1과 s2의 관계</th></tr>
<tr><td>0보다 작음</td><td>s1이 s2보다 앞에 있다</td></tr>
<tr><td>0</td><td>s1과 s2가 같다</td></tr>
<tr><td>0보다 큼</td><td>s1이 s2보다 뒤에 있다</td></tr></table>`},
    {t:"warn", h:"<b>문자열이 같으면 strcmp()는 0을 반환한다.</b> 같을 때 참(1)이 나올 것으로 착각해 <code>if (strcmp(a, b))</code>를 같은지 검사로 쓰면 거꾸로 동작한다. 문자열을 <code>==</code>로 비교해서도 안 된다. 그것은 주소를 비교한다."},
    {t:"code", cap:"단어 두 개를 입력받아 사전 순서 비교", s:R`// strcmp() 함수
#define _CRT_SECURE_NO_WARNINGS
#include <string.h>
#include <stdio.h>

int main(void)
{
    char s1[80];    // 첫 번째 단어를 저장할 문자배열
    char s2[80];    // 두 번째 단어를 저장할 문자배열
    int result;

    printf("첫번째 단어를 입력하시오:");
    scanf("%s", s1);
    printf("두번째 단어를 입력하시오:");
    scanf("%s", s2);

    result = strcmp(s1, s2);
    if (result < 0)
        printf("%s가 %s보다 앞에 있습니다.\n", s1, s2);
    else if (result == 0)
        printf("%s가 %s와 같습니다.\n", s1, s2);
    else
        printf("%s가 %s보다 뒤에 있습니다.\n", s1, s2);
    return 0;
}`,
     note:"<code>cat</code>과 <code>dog</code>를 비교하면 c가 d보다 앞이라 음수가 나오고 첫 번째 분기가 실행된다. 사전에서 앞에 나오는 알파벳 순서라는 뜻이다."},
    {t:"out", h:"첫번째 단어를 입력하시오:cat\n두번째 단어를 입력하시오:dog\ncat가 dog보다 앞에 있습니다."},
    {t:"code", cap:"n개만 다루는 함수와 strlen", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>

int main(void)
{
    char dst[20] = "ab";
    char s[] = "Hello";

    printf("strlen=%d, sizeof=%d\n", (int)strlen(s), (int)sizeof(s));

    strncpy(dst, "world", 3);       // 최대 3글자만 복사
    dst[3] = '\0';                  // strncpy는 끝 표시를 붙여 주지 않을 수 있음
    printf("strncpy: %s\n", dst);

    strncat(dst, "XYZ123", 3);      // 최대 3글자만 이어 붙임
    printf("strncat: %s\n", dst);

    printf("strncmp(\"apple\", \"apricot\", 2)=%d\n", strncmp("apple", "apricot", 2));
    printf("strcmp(\"apple\", \"apricot\")<0 이면 %d\n", strcmp("apple", "apricot") < 0);
    return 0;
}`,
     note:"<code>strlen</code>은 NULL 문자를 뺀 5, <code>sizeof</code>는 NULL 문자를 포함한 6이다. <code>strncpy(dst, \"world\", 3)</code>은 앞 3글자 <code>wor</code>만 복사하며 NULL 문자를 붙이지 않을 수 있어 <code>dst[3] = '\\0'</code>을 직접 넣었다. <code>strncmp</code>는 앞 2글자 <code>ap</code>까지만 비교해서 같다(0)고 나온다."},
    {t:"out", h:"strlen=5, sizeof=6\nstrncpy: wor\nstrncat: worXYZ\nstrncmp(\"apple\", \"apricot\", 2)=0\nstrcmp(\"apple\", \"apricot\")&lt;0 이면 1"},
    {t:"ex", h:"중간 점검의 답. ① <code>strcpy(s2, s1);</code> ② \"String\"은 6글자이므로 NULL 문자 자리까지 7칸 이상이 필요하다. ③ strcmp 함수다. ④ strcpy는 전체를 복사하고 strncpy는 최대 n개까지만 복사한다. ⑤ <code>strcat(s1, s2);</code> ⑥ <code>strcmp(\"dog\", \"dog\")</code>의 반환값은 0이다."}
  ]},
  { id:"c12-8", title:"문자열 검색과 토큰 분리", en:"strchr, strstr, strtok",
    blocks:[
    {t:"p", h:"<code>strchr(s, c)</code>는 문자열 s 안에서 문자 c를 찾아 <b>그 위치의 주소</b>를 반환한다. 못 찾으면 <code>NULL</code>이다. 위치(인덱스)는 반환된 주소에서 문자열 시작 주소를 뺀 값이다."},
    {t:"code", cap:"문자 검색", s:R`#include <string.h>
#include <stdio.h>

int main(void)
{
    char s[] = "language";
    char c = 'g';       // 검색할 문자
    char* p;
    int loc;

    p = strchr(s, c);           // s 안에서 문자 c를 찾는다
    loc = (int)(p - s);         // 절대 거리(주소 차이)로 위치 계산
    if (p != NULL)
        printf("첫번째 %c가 %d에서 발견되었음\n", c, loc);
    else
        printf("%c가 발견되지 않았음\n", c);
    return 0;
}`,
     note:"<code>strchr(s, c)</code>가 'g'의 주소를 돌려주고, <code>p - s</code>가 시작 위치에서 얼마나 떨어졌는지(인덱스)를 준다. \"language\"에서 첫 g는 l, a, n 다음이라 3이다. 반환값이 <code>NULL</code>이면 찾지 못한 경우다."},
    {t:"out", h:"첫번째 g가 3에서 발견되었음"},
    {t:"p", h:"<code>strstr(s1, s2)</code>는 문자열 s1 안에서 부분 문자열(substring) s2를 찾는다. 발견하면 그 위치의 주소를, 못 찾으면 <code>NULL</code>을 반환한다."},
    {t:"code", cap:"문자열 검색", s:R`#include <string.h>
#include <stdio.h>

int main(void)
{
    char s[] = "A joy that's shared is a joy made double";
    char sub[] = "joy";
    char* p;
    int loc;

    p = strstr(s, sub);         // s 안에서 문자열 sub를 찾는다
    loc = (int)(p - s);
    if (p != NULL)
        printf("%s에서 첫번째 %s가 %d에서 발견되었음\n", s, sub, loc);
    else
        printf("%s가 발견되지 않았음\n", sub);
    return 0;
}`,
     note:"\"joy\"가 처음 나오는 곳은 \"A joy\"에서 두 칸 뒤라 2다. 문자열 안에 joy가 두 번 있어도 처음 발견한 위치만 알려 준다."},
    {t:"out", h:"A joy that's shared is a joy made double에서 첫번째 joy가 2에서 발견되었음"},
    {t:"p", h:"<code>strtok(s, delimit)</code>는 문자열을 분리자(delimiter)를 기준으로 단어(토큰)로 나눈다. 처음 호출할 때만 문자열을 넘기고, 다음 토큰을 얻을 때는 첫 인수로 <code>NULL</code>을 넘긴다."},
    {t:"table", h:R`<table><tr><th>호출</th><th>역할</th></tr>
<tr><td><code>t1 = strtok(s, " ");</code></td><td>첫 번째 토큰</td></tr>
<tr><td><code>t2 = strtok(NULL, " ");</code></td><td>두 번째 토큰</td></tr>
<tr><td><code>t3 = strtok(NULL, " ");</code></td><td>세 번째 토큰</td></tr>
<tr><td><code>t4 = strtok(NULL, " ");</code></td><td>네 번째 토큰</td></tr></table>`},
    {t:"ex", h:"<code>char s[] = \"Hello World! Hi Hey\";</code>를 공백으로 나누면 t1은 <code>Hello</code>, t2는 <code>World!</code>, t3는 <code>Hi</code>, t4는 <code>Hey</code>다."},
    {t:"code", cap:"strtok로 문자열 분해", s:R`// strtok 함수의 사용 예
#include <string.h>
#include <stdio.h>

char s[] = "Man is immortal, because he has a soul";
char seps[] = " ,\t\n";    // 분리자
char* token;

int main(void)
{
    // 문자열을 전달하고 다음 토큰을 얻는다
    token = strtok(s, seps);
    while (token != NULL)
    {
        // 문자열 s에 토큰이 있는 동안 반복한다
        printf("토큰: %s\n", token);
        // 다음 토큰을 얻는다
        token = strtok(NULL, seps);
    }
    return 0;
}`,
     note:"분리자 <code>seps</code>에 공백, 쉼표, 탭, 줄바꿈이 들어 있어 이 중 어느 것이든 경계로 쓴다. 첫 호출에서 <code>s</code>를 넘기고 반복문 안에서 <code>NULL</code>을 넘겨 다음 토큰을 받는다. 토큰이 없으면 <code>NULL</code>이 반환되어 반복이 끝난다."},
    {t:"out", h:"토큰: Man\n토큰: is\n토큰: immortal\n토큰: because\n토큰: he\n토큰: has\n토큰: a\n토큰: soul"},
    {t:"warn", h:"<b>strtok는 원본 문자열을 바꾼다.</b> 분리자 위치를 NULL 문자로 덮어쓰기 때문에 호출이 끝나면 원본이 잘려 있다. 문자열 상수(<code>char *s = \"...\"</code>)를 넘기면 쓰기 불가 영역이라 실행 오류가 난다. 위 예에서 <code>s</code>를 배열로 선언한 이유다."}
  ]},
  { id:"c12-9", title:"문자열과 수치의 변환", en:"string to number",
    blocks:[
    {t:"p", h:"문자열 <code>\"36.5\"</code>와 수치값 36.5는 컴퓨터 안에서 상당히 다르게 저장된다. 문자열은 <code>'3'</code>, <code>'6'</code>, <code>'.'</code>, <code>'5'</code>, <code>'\\0'</code> 다섯 칸의 문자 배열이고, 실수값은 하나의 변수 <code>v</code>에 숫자 그 자체로 들어 있다."},
    {t:"p", h:"<code>sscanf()</code>와 <code>sprintf()</code>의 앞에 붙은 s는 string을 뜻한다. 문자열을 키보드나 화면 대신 입출력 대상으로 쓴다."},
    {t:"table", h:R`<table><tr><th>함수</th><th>방향</th><th>예</th></tr>
<tr><td><code>sscanf</code></td><td>문자열을 수치로</td><td><code>sscanf(str, "%f", &amp;v);</code></td></tr>
<tr><td><code>sprintf</code></td><td>수치를 문자열로</td><td><code>sprintf(str, "%f", v);</code></td></tr></table>`},
    {t:"code", cap:"sscanf와 sprintf", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    char s[] = "100";
    int value;

    sscanf(s, "%d", &value);    // 문자열을 숫자로 변환
    printf("%d \n", value);
    value++;
    sprintf(s, "%d", value);    // 숫자를 문자열로 변환
    printf("%s \n", s);
    return 0;
}`,
     note:"<code>sscanf(s, \"%d\", &value)</code>가 문자열 \"100\"을 정수 100으로 바꾼다. 1을 더한 뒤 <code>sprintf(s, \"%d\", value)</code>로 다시 문자열 \"101\"로 만든다. 첫 줄의 100과 둘째 줄의 101은 출력은 같아도 앞의 것은 정수, 뒤의 것은 문자열이다."},
    {t:"out", h:"100 \n101"},
    {t:"code", cap:"Lab 영상 파일 이름 자동 생성", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>

int main(void)
{
    char filename[100];
    char s[100];
    int i;

    for (i = 0; i < 6; i++) {
        strcpy(filename, "image");
        sprintf(s, "%d", i);        // 번호를 문자열로
        strcat(filename, s);
        strcat(filename, ".jpg");
        printf("%s \n", filename);
    }
    return 0;
}`,
     note:"반복문 안에서 <code>\"image\"</code>를 <code>strcpy</code>로 복사하고, <code>sprintf</code>로 번호를 문자열로 만든 다음 <code>strcat</code>으로 번호와 <code>\".jpg\"</code>를 차례로 이어 붙인다. 순차적인 파일 이름이 만들어진다."},
    {t:"out", h:"image0.jpg \nimage1.jpg \nimage2.jpg \nimage3.jpg \nimage4.jpg \nimage5.jpg"},
    {t:"p", h:"문자열을 수치로 바꾸는 <b>전용 함수</b>도 있다. scanf 계열보다 크기가 작고 원형이 <code>stdlib.h</code>에 정의되어 있어 반드시 포함해야 한다."},
    {t:"table", h:R`<table><tr><th>함수</th><th>설명</th></tr>
<tr><td><code>int atoi(const char *str);</code></td><td>str을 int형으로 변환한다</td></tr>
<tr><td><code>long atol(const char *str);</code></td><td>str을 long형으로 변환한다</td></tr>
<tr><td><code>double atof(const char *str);</code></td><td>str을 double형으로 변환한다</td></tr></table>`},
    {t:"code", cap:"atoi와 atof로 계산", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    char s1[] = "100";
    char s2[] = "12.93";
    char buffer[100];
    int i;
    double d, result;

    i = atoi(s1);
    d = atof(s2);
    result = i + d;

    sprintf(buffer, "%f", result);
    printf("연산 결과는 %s입니다.\n", buffer);
    return 0;
}`,
     note:"<code>atoi(\"100\")</code>은 정수 100, <code>atof(\"12.93\")</code>은 실수 12.93을 돌려준다. 둘을 더한 실수 112.93을 <code>sprintf</code>로 다시 문자열 <code>buffer</code>에 담아 출력했다. 슬라이드는 atol을 <code>long atoi</code>로 적었으나 정확한 이름은 <code>atol</code>이다."},
    {t:"out", h:"연산 결과는 112.930000입니다."},
    {t:"ex", h:"중간 점검의 답. ① 실수값 3.141592는 double 한 칸(8바이트)이고, 문자열 \"3.141592\"는 글자 8개에 NULL 문자까지 9바이트로 더 많이 차지한다. ② atof가 있다. ③ printf는 화면에, sprintf는 문자열 배열에 출력한다."}
  ]},
  { id:"c12-10", title:"문자열의 배열", en:"array of strings",
    blocks:[
    {t:"p", h:"\"init\", \"open\", \"close\"처럼 문자열이 여러 개 있을 때 저장하는 구조는 두 가지다. 문자열의 2차원 배열과 문자 포인터 배열이다."},
    {t:"p", h:"<b>1. 문자열의 2차원 배열.</b> <code>char s[3][6] = { \"init\", \"open\", \"close\" };</code>는 행마다 6칸을 잡는다. <code>s[0]</code>이 첫 문자열, <code>s[0][1]</code>이 첫 문자열의 둘째 문자다."},
    {t:"table", h:R`<table><tr><th></th><th>[0]</th><th>[1]</th><th>[2]</th><th>[3]</th><th>[4]</th><th>[5]</th></tr>
<tr><td>s[0]</td><td>i</td><td>n</td><td>i</td><td>t</td><td>\0</td><td>\0(남는 칸)</td></tr>
<tr><td>s[1]</td><td>o</td><td>p</td><td>e</td><td>n</td><td>\0</td><td>\0(남는 칸)</td></tr>
<tr><td>s[2]</td><td>c</td><td>l</td><td>o</td><td>s</td><td>e</td><td>\0</td></tr></table>`},
    {t:"p", h:"<b>2. 문자 포인터 배열.</b> <code>char *s[3] = { \"init\", \"open\", \"close\" };</code>는 각 문자열 상수의 시작 주소를 포인터 3개로 가지고 있다. 문자열의 크기에 맞춰 메모리를 정확하게 쓸 수 있다."},
    {t:"code", cap:"두 방식의 크기 비교", s:R`#include <stdio.h>

int main(void)
{
    char s[3][6] = { "init", "open", "close" };   // 2차원 배열, 행마다 6칸
    char* t[3] = { "init", "open", "close" };     // 포인터 배열

    printf("2차원 배열 크기=%d, 포인터 배열 크기=%d\n", (int)sizeof(s), (int)sizeof(t));
    for (int i = 0; i < 3; i++)
        printf("%s %s\n", s[i], t[i]);
    printf("s[1][2]=%c\n", s[1][2]);
    return 0;
}`,
     note:"2차원 배열은 3행 × 6칸 = 18바이트를 차지하고, 포인터 배열은 포인터 3개(8바이트씩 24바이트)에 문자열 상수는 따로 놓인다. 출력과 인덱스 접근은 두 방식이 같다. 단 포인터 배열이 가리키는 문자열 상수는 바꿀 수 없다."},
    {t:"out", h:"2차원 배열 크기=18, 포인터 배열 크기=24\ninit init\nopen open\nclose close\ns[1][2]=e"},
    {t:"code", cap:"문자열 5개를 2차원 배열에 저장", s:R`#include <stdio.h>

int main(void)
{
    int i;
    char menu[5][10] = {
        "init",
        "open",
        "close",
        "read",
        "write"
    };

    for (i = 0; i < 5; i++)
        printf("%d 번째 메뉴: %s \n", i, menu[i]);
    return 0;
}`,
     note:"<code>menu[5][10]</code>은 문자열 5개를 담고, <code>menu[i]</code>가 i번째 문자열의 시작 주소라서 <code>%s</code>로 바로 출력한다. 가장 긴 문자열이 NULL 문자까지 10칸 안에 들어가야 한다."},
    {t:"out", h:"0 번째 메뉴: init \n1 번째 메뉴: open \n2 번째 메뉴: close \n3 번째 메뉴: read \n4 번째 메뉴: write"},
    {t:"code", cap:"2차원 배열로 입력", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int i;
    char fruits[3][20];

    for (i = 0; i < 3; i++) {
        printf("과일 이름을 입력하시오: ");
        scanf("%s", fruits[i]);        // 앞에 &을 붙이면 안 됨
    }
    for (i = 0; i < 3; i++)
        printf("%d번째 과일: %s\n", i, fruits[i]);
    return 0;
}`,
     note:"<code>fruits[i]</code>가 i번째 행(문자열)의 시작 주소이므로 <code>scanf(\"%s\", fruits[i])</code>처럼 앞에 <code>&amp;</code>를 붙이지 않는다. 슬라이드에도 \"앞에 &amp;을 붙이면 안 됨\"이라고 적혀 있다."},
    {t:"out", h:"과일 이름을 입력하시오: 사과\n과일 이름을 입력하시오: 배\n과일 이름을 입력하시오: 포도\n0번째 과일: 사과\n1번째 과일: 배\n2번째 과일: 포도"},
    {t:"code", cap:"Lab 한영 사전의 구현", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>
#define ENTRIES 5

int main(void)
{
    int i, index;
    char dic[ENTRIES][2][30] = {
        {"book", "책"},
        {"boy", "소년"},
        {"computer", "컴퓨터"},
        {"language", "언어"},
        {"rain", "비"},
    };
    char word[30];

    printf("단어를 입력하시오:");
    scanf("%s", word);

    index = 0;
    for (i = 0; i < ENTRIES; i++)
    {
        if (strcmp(dic[index][0], word) == 0)
        {
            printf("%s: %s\n", word, dic[index][1]);
            return 0;
        }
        index++;
    }
    printf("사전에서 발견되지 않았습니다.\n");
    return 0;
}`,
     note:"3차원 문자 배열 <code>dic[ENTRIES][2][30]</code>에서 <code>dic[i][0]</code>이 영어 단어, <code>dic[i][1]</code>이 한글 뜻이다. 입력한 단어를 <code>strcmp</code>로 영어 칸과 하나씩 비교해 같으면 뜻을 출력하고 끝낸다. 끝까지 없으면 \"사전에서 발견되지 않았습니다\"를 출력한다. 슬라이드의 사전에는 language 철자가 lanuguage로 잘못 적혀 있어 바로잡았다."},
    {t:"out", h:"단어를 입력하시오:book\nbook: 책"}
  ]},
  { id:"c12-11", title:"Lab 메시지 암호화", en:"Caesar cipher",
    blocks:[
    {t:"p", h:"메시지를 암호화하는 간단한 기법 중 하나가 줄리어스 시저가 쓴 암호화 기법이다. 평문의 각 알파벳을 단순히 일정 칸 더한다. 영어 알파벳을 왼쪽이나 오른쪽으로 이동하는 방식이다. 3칸 이동하면 대응이 다음과 같다."},
    {t:"table", h:R`<table><tr><th>평문</th><th>a</th><th>b</th><th>c</th><th>d</th><th>e</th><th>f</th><th>g</th><th>h</th><th>i</th><th>j</th><th>k</th><th>l</th><th>m</th><th>n</th><th>o</th><th>p</th><th>q</th><th>r</th><th>s</th><th>t</th><th>u</th><th>v</th><th>w</th><th>x</th><th>y</th><th>z</th></tr>
<tr><td>암호문</td><td>D</td><td>E</td><td>F</td><td>G</td><td>H</td><td>I</td><td>J</td><td>K</td><td>L</td><td>M</td><td>N</td><td>O</td><td>P</td><td>Q</td><td>R</td><td>S</td><td>T</td><td>U</td><td>V</td><td>W</td><td>X</td><td>Y</td><td>Z</td><td>A</td><td>B</td><td>C</td></tr></table>`},
    {t:"code", cap:"시저 암호로 암호화", s:R`#include <stdio.h>

void encrypt(char cipher[], int shift);

int main(void)
{
    char cipher[50];
    int shift = 3;

    printf("문자열을 입력하시오: ");
    gets_s(cipher, 50);     // 한 줄 전체 입력

    encrypt(cipher, shift);
    return 0;
}

void encrypt(char cipher[], int shift)
{
    int i = 0;

    while (cipher[i] != '\0') {
        if (cipher[i] >= 'a' && cipher[i] <= 'z') {
            cipher[i] += shift;         // 아스키 코드값을 이동
            if (cipher[i] > 'z')
                cipher[i] -= 26;        // z를 넘으면 a로 되돌림
        }
        i++;
    }
    printf("암호화된 문자열: %s", cipher);
}`,
     note:"문자의 아스키 코드값에 <code>shift</code>를 더한다. 더한 값이 'z'를 넘으면 알파벳이 26개이므로 26을 빼서 'a' 쪽으로 돌린다. 소문자만 바꾸므로 공백과 다른 문자는 그대로다. \"meet at midnight\"는 \"phhw dw plgqljkw\"가 된다. 슬라이드는 코드를 main과 encrypt 두 쪽으로 나눠 보여 주었고 위는 합친 것이다."},
    {t:"out", h:"문자열을 입력하시오: meet at midnight\n암호화된 문자열: phhw dw plgqljkw"},
    {t:"p", h:"<b>도전문제.</b> 복호화 함수 <code>decrypt()</code>를 만들고, 메뉴로 암호화와 복호화를 고르게 한다. 복호화는 반대로 <code>shift</code>를 빼고 'a'보다 작아지면 26을 더한다."},
    {t:"code", cap:"도전문제 암호화와 복호화 메뉴", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

void encrypt(char cipher[], int shift);
void decrypt(char cipher[], int shift);

int main(void)
{
    char cipher[50];
    int shift = 3;
    int select;

    while (1) {
        printf("1-암호화\n");
        printf("2-복호화\n");
        printf("3-종료\n");
        scanf("%d", &select);
        getchar();                  // 입력 버퍼의 엔터 제거
        if (select == 1) {
            printf("문자열을 입력하시오: ");
            gets_s(cipher, 50);     // 한 줄 전체 입력
            encrypt(cipher, shift);
        }
        else if (select == 2) {
            printf("문자열을 입력하시오: ");
            gets_s(cipher, 50);
            decrypt(cipher, shift);
        }
        else
            break;
    }
    return 0;
}

void encrypt(char cipher[], int shift)
{
    int i = 0;

    while (cipher[i] != '\0') {
        if (cipher[i] >= 'a' && cipher[i] <= 'z') {
            cipher[i] += shift;
            if (cipher[i] > 'z')
                cipher[i] -= 26;
        }
        i++;
    }
    printf("암호화된 문자열: %s\n", cipher);
}

void decrypt(char cipher[], int shift)
{
    int i = 0;

    while (cipher[i] != '\0') {
        if (cipher[i] >= 'a' && cipher[i] <= 'z') {
            cipher[i] -= shift;
            if (cipher[i] < 'a')
                cipher[i] += 26;    // a보다 작으면 z쪽으로 되돌림
        }
        i++;
    }
    printf("복호화된 문자열: %s\n", cipher);
}`,
     note:"<code>while (1)</code> 안에서 메뉴를 보여 주고 1이면 <code>encrypt</code>, 2이면 <code>decrypt</code>를 부르고 그 밖의 값이면 <code>break</code>한다. 결과에서 \"I love you!\"가 \"I oryh brx!\"가 되었다가 다시 돌아온다. 슬라이드는 <code>scanf_s</code> 뒤에 <code>fflush(stdin)</code>을 썼다. 입력 버퍼 비우기는 표준에서 정해지지 않은 동작이라 <code>scanf</code> 뒤에 <code>getchar()</code>로 엔터를 하나 읽어 없애도록 바꿨다."},
    {t:"out", h:"1-암호화\n2-복호화\n3-종료\n1\n문자열을 입력하시오: I love you!\n암호화된 문자열: I oryh brx!\n1-암호화\n2-복호화\n3-종료\n2\n문자열을 입력하시오: I oryh brx!\n복호화된 문자열: I love you!\n1-암호화\n2-복호화\n3-종료\n3"},
    {t:"warn", h:"scanf로 숫자를 읽고 바로 gets_s로 한 줄을 읽으면, 숫자 뒤에 남은 엔터키가 빈 줄로 먼저 읽힌다. 그래서 숫자를 읽은 뒤에 <code>getchar()</code>를 한 번 불러 남은 줄바꿈 문자를 없앤다."}
  ]},
  { id:"c12-12", title:"Mini Project 행맨 게임", en:"hangman",
    blocks:[
    {t:"p", h:"빈칸으로 구성된 문자열이 주어지고 사용자는 문자열에 들어갈 글자들을 하나씩 추측해서 맞히는 게임이다. 사용자가 문자열에 들어 있는 글자를 정확하게 입력했으면 화면에 그 글자를 출력한다. 일정한 횟수만 시도할 수 있게 한다."},
    {t:"p", h:"정답 문자열 <code>solution</code>과 지금까지 맞힌 상태 <code>answer</code>를 따로 둔다. 추측한 글자가 <code>solution</code>의 어디에 있든 같은 위치의 <code>answer</code>를 그 글자로 채우고, 둘이 같아지면 끝난다."},
    {t:"code", cap:"행맨 게임 기본 소스", s:R`#include <stdio.h>
#include <string.h>

int check(char s[], char a[], char ch);

int main(void)
{
    char solution[100] = "meet at midnight";
    char answer[100] = "____ __ ________";
    char ch;

    while (1) {
        printf("문자열을 입력하시오: %s \n", answer);
        printf("글자를 추측하시오: ");
        ch = getchar();
        if (check(solution, answer, ch) == 1)
            break;
        getchar();      // 줄바꿈 문자 제거
    }
    printf("문자열을 입력하시오: %s \n", answer);
    return 0;
}

int check(char s[], char a[], char ch)
{
    int i;

    for (i = 0; s[i] != '\0'; i++)
        if (s[i] == ch)
            a[i] = ch;                  // 맞힌 글자를 채움
    if (strcmp(s, a) == 0) return 1;    // 정답과 일치하는지를 검사
    else return 0;
}`,
     note:"<code>check(s, a, ch)</code>가 <code>s</code>를 돌면서 <code>ch</code>와 같은 위치의 <code>a[i]</code>를 채우고, <code>strcmp(s, a) == 0</code>이면 정답 완성이라 1을 돌려준다. 메인 반복문에서 <code>ch = getchar()</code> 뒤에 <code>getchar()</code>를 한 번 더 불러 줄바꿈 문자를 없앤다. 아래는 m, e, t, a, i, d, n, g, h를 차례로 넣은 결과다. 정답이 완성된 모습을 보여 주려고 반복문 뒤에 출력 한 줄을 더했다."},
    {t:"out", h:"문자열을 입력하시오: ____ __ ________ \n글자를 추측하시오: m\n문자열을 입력하시오: m___ __ m_______ \n글자를 추측하시오: e\n문자열을 입력하시오: mee_ __ m_______ \n글자를 추측하시오: t\n문자열을 입력하시오: meet _t m______t \n글자를 추측하시오: a\n문자열을 입력하시오: meet at m______t \n글자를 추측하시오: i\n문자열을 입력하시오: meet at mi__i__t \n글자를 추측하시오: d\n문자열을 입력하시오: meet at mid_i__t \n글자를 추측하시오: n\n문자열을 입력하시오: meet at midni__t \n글자를 추측하시오: g\n문자열을 입력하시오: meet at midnig_t \n글자를 추측하시오: h\n문자열을 입력하시오: meet at midnight"},
    {t:"p", h:"<b>도전문제.</b> ① \"meet at midnight\"에서 밑줄 문자열을 자동으로 만들 수 있는가. ② 여러 단어가 든 2차원 배열에서 무작위로 정답 하나를 고른다. ③ 일정 횟수만 시도할 수 있게 한다."},
    {t:"code", cap:"도전문제 밑줄 자동 생성과 무작위 단어", s:R`#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

int check(char s[], char a[], char ch);
void generate_underline(char input[], char output[]);

int main(void)
{
    char solution[100];
    char solution_pool[5][100] = {
        "book",
        "boy",
        "computer",
        "language",
        "rain"
    };
    char answer[100];
    char ch;
    int try_count = 0;

    srand((unsigned)time(NULL));

    strcpy(solution, solution_pool[rand() % 5]);    // 단어 하나를 무작위로 선택
    generate_underline(solution, answer);
    while (1) {
        printf("문자열을 입력하시오: %s \n", answer);
        printf("글자를 추측하시오: ");
        ch = getchar();
        if (check(solution, answer, ch) == 1)
            break;
        getchar();      // 줄바꿈 문자 제거
        try_count++;
        if (try_count > 5)
            break;      // 시도 횟수 초과
    }
    return 0;
}

int check(char s[], char a[], char ch)
{
    int i;

    for (i = 0; s[i] != '\0'; i++)
        if (s[i] == ch)
            a[i] = ch;
    if (strcmp(s, a) == 0) return 1;    // 정답과 일치하는지를 검사
    else return 0;
}

void generate_underline(char input[], char output[])
{
    int i;

    for (i = 0; input[i] != '\0'; i++) {
        if (input[i] != ' ')
            output[i] = '_';
        else
            output[i] = ' ';
    }
    output[i] = '\0';
}`,
     note:"<code>generate_underline</code>이 정답의 글자를 밑줄로, 공백은 공백으로 바꿔 <code>answer</code>를 만든다. <code>solution_pool[rand() % 5]</code>로 단어를 무작위로 고르고, <code>try_count</code>가 5를 넘으면 반복을 끝낸다. 단어는 실행할 때마다 달라진다. 아래는 book이 뽑힌 어느 실행에서 b, x, o, k를 넣은 결과다."},
    {t:"out", h:"문자열을 입력하시오: ____ \n글자를 추측하시오: b\n문자열을 입력하시오: b___ \n글자를 추측하시오: x\n문자열을 입력하시오: b___ \n글자를 추측하시오: o\n문자열을 입력하시오: boo_ \n글자를 추측하시오: k"},
    {t:"warn", h:"<code>srand(time(NULL))</code>을 호출하지 않으면 매번 같은 단어가 뽑힌다. 실제로 쓰려면 <code>stdlib.h</code>와 <code>time.h</code>를 포함해야 한다."}
  ]}
]},

{ id:"ch13", no:13, title:"구조체", color:4,
  summary:"구조체 선언과 초기화, 멤버 참조, 중첩 구조체, 구조체 배열과 포인터, 함수, 공용체, 열거형, typedef",
  sections:[
  { id:"c13-1", title:"자료형의 분류와 구조체의 필요성", en:"why structure",
    blocks:[
    {t:"table", h:R`<table><tr><th>분류</th><th>자료형</th></tr>
<tr><td>기초 자료형</td><td><code>int</code>, <code>char</code>, <code>double</code>, <code>void</code> 등</td></tr>
<tr><td>파생 자료형</td><td>배열, 포인터, 구조체, 공용체</td></tr>
<tr><td>사용자 정의 자료형</td><td><code>typedef</code>, <code>enum</code></td></tr></table>`},
    {t:"p", h:"학생 한 명의 데이터는 학번(정수), 이름(문자열), 학점(실수)처럼 <b>서로 다른 타입</b>이 한데 모인다. 변수 <code>int number; char name[10]; double grade;</code>로 따로 만들 수는 있지만 학생이 늘면 묶기가 어렵다. <b>구조체(structure)</b>는 이런 변수들을 하나로 묶어 준다."},
    {t:"table", h:R`<table><tr><th></th><th>묶는 대상</th><th>예</th></tr>
<tr><td>배열</td><td>같은 타입의 변수들</td><td>10, 20, 30</td></tr>
<tr><td>구조체</td><td>서로 다른 타입의 변수들</td><td>50, 183.7, hong</td></tr></table>`},
    {t:"key", h:"배열은 같은 타입의 변수를 묶고, 구조체는 서로 다른 타입의 변수를 묶는다. 날짜(년, 월, 일), 화면의 좌표(x, y), 사각형(왼쪽 위 점, 너비, 높이) 같은 데이터가 구조체의 대상이다."},
    {t:"ex", h:"중간 점검의 답. ① 배열은 같은 타입, 구조체는 서로 다른 타입을 묶는다. ② 날짜는 year, month, day, 좌표는 x, y, 사각형은 x, y, width, height 같은 멤버가 필요하다."}
  ]},
  { id:"c13-2", title:"구조체의 선언과 변수 생성", en:"declaring struct",
    blocks:[
    {t:"p", h:"구조체는 <code>struct</code> 키워드로 선언한다. 이름 뒤 중괄호 안에 <b>멤버(member)</b>를 나열하고, 끝에 <b>세미콜론</b>을 꼭 붙인다."},
    {t:"table", h:R`<table><tr><th>구성 요소</th><th>예</th></tr>
<tr><td>구조체를 정의할 때 쓰는 키워드</td><td><code>struct</code></td></tr>
<tr><td>구조체의 이름(태그)</td><td><code>student</code></td></tr>
<tr><td>구조체의 멤버</td><td><code>int number;</code>, <code>char name[10];</code>, <code>double grade;</code></td></tr>
<tr><td>마지막의 세미콜론</td><td><code>};</code> 반드시 필요</td></tr></table>`},
    {t:"p", h:"<code>struct student { int number; char name[10]; double grade; };</code>를 보면 student 구조체는 학번, 이름, 학점 세 칸이 붙은 한 덩어리다."},
    {t:"table", h:R`<table><tr><th></th><th>number(int)</th><th>name(char[10])</th><th>grade(double)</th></tr>
<tr><td>구조체 student</td><td>학번</td><td>이름</td><td>학점</td></tr></table>`},
    {t:"p", h:"구조체 선언의 예는 다음과 같다. 이 틀을 만드는 것일 뿐이므로 메모리는 아직 쓰지 않는다."},
    {t:"table", h:R`<table><tr><th>구조체</th><th>선언</th></tr>
<tr><td>좌표(point)</td><td><code>struct point { int x; int y; };</code></td></tr>
<tr><td>사각형(rect)</td><td><code>struct rect { int x; int y; int width; int height; };</code> (슬라이드의 마지막 멤버는 grade로 적혀 있으나 height의 오타로 보고 고쳤다)</td></tr>
<tr><td>날짜(date)</td><td><code>struct date { int month; int day; int year; };</code></td></tr>
<tr><td>직원(employee)</td><td><code>struct employee { char name[20]; int age; int gender; int salary; };</code></td></tr></table>`},
    {t:"warn", h:"<b>구조체 선언만으로는 변수가 생기지 않는다.</b> 와플 틀이나 붕어빵 틀을 만든 단계라 아직 와플은 없다. 변수는 <code>struct student s1;</code>처럼 따로 선언해야 하고 그때 메모리가 잡힌다."},
    {t:"table", h:R`<table><tr><th></th><th>구조체 정의</th><th>구조체 변수 선언</th></tr>
<tr><td>코드</td><td><code>struct student { int number; char name[10]; double grade; };</code></td><td><code>struct student s1;</code></td></tr>
<tr><td>역할</td><td>틀을 만든다</td><td>그 틀로 실제 변수를 만든다. s1에 number, name[10], grade가 차례로 놓인다</td></tr></table>`},
    {t:"code", cap:"구조체 선언, 변수, 멤버 참조", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>

struct student {        // 구조체 선언(정의)
    int number;         // 학번
    char name[10];      // 이름
    double grade;       // 학점
};

int main(void)
{
    struct student s;   // 구조체 변수 선언

    s.number = 20190001;            // 멤버 참조
    strcpy(s.name, "홍길동");        // 문자열은 strcpy로 대입
    s.grade = 4.3;

    printf("학번: %d\n", s.number);
    printf("이름: %s\n", s.name);
    printf("학점: %f\n", s.grade);
    printf("구조체 크기: %d바이트\n", (int)sizeof(struct student));
    return 0;
}`,
     note:"<code>struct student</code>가 틀이고 <code>struct student s;</code>가 변수다. <code>s.number</code>처럼 점(<code>.</code>) 뒤에 멤버 이름을 써서 접근한다. 이름은 문자 배열이라 <code>=</code>로 대입할 수 없어 <code>strcpy</code>를 썼다. 구조체 크기는 24바이트다. 멤버 크기의 합은 4 + 10 + 8 = 22인데, double을 8의 배수 위치에 놓으려고 name 뒤에 2바이트 빈틈이 들어간다."},
    {t:"out", h:"학번: 20190001\n이름: 홍길동\n학점: 4.300000\n구조체 크기: 24바이트"},
    {t:"code", cap:"멤버 순서와 구조체 크기", s:R`#include <stdio.h>

struct a {
    char c1;
    int i;
    char c2;
};

struct b {
    int i;
    char c1;
    char c2;
};

int main(void)
{
    printf("멤버 크기 합=%d\n", (int)(sizeof(char) * 2 + sizeof(int)));
    printf("struct a 크기=%d\n", (int)sizeof(struct a));
    printf("struct b 크기=%d\n", (int)sizeof(struct b));
    return 0;
}`,
     note:"컴파일러는 멤버를 자기 크기의 배수 위치에 놓으려고 빈틈(패딩)을 넣는다. <code>struct a</code>는 <code>char</code>, 3바이트 빈틈, <code>int</code>, <code>char</code>, 3바이트 빈틈으로 12바이트가 된다. 멤버 순서만 바꾼 <code>struct b</code>는 8바이트다. 구조체의 크기는 <code>sizeof(struct ...)</code>로 확인한다."},
    {t:"out", h:"멤버 크기 합=6\nstruct a 크기=12\nstruct b 크기=8"},
    {t:"ex", h:"중간 점검의 답. ① 구조체 안에 선언된 변수들을 멤버라고 한다. ② 키워드는 <code>struct</code>다. ③ 태그는 구조체 변수를 만들 때 <code>struct 태그 변수;</code>로 같은 틀을 다시 쓰려고 필요하다. 태그가 없으면 선언하는 자리에서만 변수를 만들 수 있다. ④ 선언만으로는 변수가 만들어지지 않는다. ⑤ 점(<code>.</code>) 연산자다."}
  ]},
  { id:"c13-3", title:"구조체의 초기화와 멤버 참조", en:"initialize and access",
    blocks:[
    {t:"p", h:"구조체 변수는 중괄호 안에 초기값을 멤버 순서대로 나열해 초기화한다. <code>struct student s1 = { 24, \"Kim\", 4.3 };</code>면 number는 24, name은 Kim, grade는 4.3이다."},
    {t:"code", cap:"구조체 초기화", s:R`#include <stdio.h>

struct student {
    int number;
    char name[10];
    double grade;
};

int main(void)
{
    struct student s1 = { 24, "Kim", 4.3 };     // 중괄호로 멤버 순서대로 초기화
    struct student s2 = { 25 };                 // 나머지 멤버는 0으로 초기화

    printf("%d %s %.1f\n", s1.number, s1.name, s1.grade);
    printf("%d [%s] %.1f\n", s2.number, s2.name, s2.grade);
    return 0;
}`,
     note:"값이 멤버 순서대로 들어간다. 일부만 적으면 나머지는 0이다. 문자열 멤버는 비어 있는 문자열이 되어 <code>[ ]</code> 안이 빈다."},
    {t:"out", h:"24 Kim 4.3\n25 [] 0.0"},
    {t:"p", h:"<b>멤버 참조.</b> 구조체 멤버에는 <code>구조체변수.멤버</code> 형태로 접근한다. <code>.</code> 기호는 구조체에서 멤버를 참조할 때 쓰는 연산자다. 예를 들어 <code>s1.grade = 3.8;</code>이다."},
    {t:"code", cap:"예제 키보드로 구조체 입력", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

struct student {        // 구조체 선언
    int number;
    char name[10];
    double grade;
};

int main(void)
{
    struct student s;   // 구조체 변수 선언

    printf("학번을 입력하시오: ");
    scanf("%d", &s.number);         // 구조체 멤버의 주소 전달
    printf("이름을 입력하시오: ");
    scanf("%s", s.name);            // 배열 이름 자체가 주소이므로 & 없음
    printf("학점을 입력하시오(실수): ");
    scanf("%lf", &s.grade);         // 멤버에 값 저장

    printf("\n학번: %d\n", s.number);
    printf("이름: %s\n", s.name);
    printf("학점: %f\n", s.grade);
    return 0;
}`,
     note:"<code>s.number</code>는 멤버가 변수이므로 <code>&amp;</code>로 주소를 준다. <code>s.name</code>은 배열이라 이름 자체가 주소이므로 <code>&amp;</code>가 없다. 실수는 <code>%lf</code>로 읽는다. 출력의 학점이 4.300000인 이유는 <code>%f</code>가 소수 6자리를 찍기 때문이다."},
    {t:"out", h:"학번을 입력하시오: 20190001\n이름을 입력하시오: 홍길동\n학점을 입력하시오(실수): 4.3\n\n학번: 20190001\n이름: 홍길동\n학점: 4.300000"},
    {t:"p", h:"<b>Lab 2차원 공간의 점을 구조체로 표현하기.</b> 두 점의 좌표를 입력받아 거리를 구한다. 점의 좌표를 구조체 <code>point</code>로 표현한다."},
    {t:"code", cap:"두 점 사이 거리", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <math.h>

struct point {
    int x;
    int y;
};

int main(void)
{
    struct point p1, p2;
    int xdiff, ydiff;
    double dist;

    printf("점의 좌표를 입력하시오(x y): ");
    scanf("%d %d", &p1.x, &p1.y);

    printf("점의 좌표를 입력하시오(x y): ");
    scanf("%d %d", &p2.x, &p2.y);

    xdiff = p1.x - p2.x;
    ydiff = p1.y - p2.y;

    dist = sqrt((double)(xdiff * xdiff + ydiff * ydiff));
    printf("거리는 %f입니다.\n", dist);
    return 0;
}`,
     note:"<code>x</code>, <code>y</code>를 멤버로 갖는 point 구조체 변수 두 개를 만들어 각각 입력받는다. 두 점의 x 차이와 y 차이의 제곱합에 <code>sqrt</code>를 씌우면 거리다. (10, 10)과 (20, 20)이면 루트 200으로 14.142136이다. <code>sqrt</code>를 쓰려면 <code>math.h</code>를 포함하고, gcc에서는 <code>-lm</code>도 붙인다."},
    {t:"out", h:"점의 좌표를 입력하시오(x y): 10 10\n점의 좌표를 입력하시오(x y): 20 20\n거리는 14.142136입니다."},
    {t:"warn", h:"<b>문자열 멤버는 항상 strcpy로 대입한다.</b> <code>s.name = \"홍길동\";</code>은 배열에 대입하는 것이라 오류다. 초기화할 때의 <code>{ ..., \"Kim\", ... }</code>만 가능하다."}
  ]},
  { id:"c13-4", title:"구조체를 멤버로 가지는 구조체", en:"nested struct",
    blocks:[
    {t:"p", h:"구조체 안에 다른 구조체를 멤버로 넣을 수 있다. 학생 구조체 안에 생년월일 <code>date</code> 구조체를 넣는 식이다."},
    {t:"code", cap:"구조체 안에 구조체", s:R`#include <stdio.h>

struct date {
    int year;
    int month;
    int day;
};

struct student {
    int number;
    char name[10];
    struct date dob;    // 구조체 안에 구조체 포함
    double grade;
};

int main(void)
{
    struct student s1 = { 24, "Kim", { 1983, 3, 29 }, 4.3 };

    s1.dob.year = 1990;     // 멤버의 멤버 참조
    s1.dob.month = 3;
    s1.dob.day = 20;

    printf("%s의 생년월일: %d년 %d월 %d일\n", s1.name, s1.dob.year, s1.dob.month, s1.dob.day);
    return 0;
}`,
     note:"<code>struct student</code> 안에 <code>struct date dob;</code>를 선언했다. 안쪽 멤버는 점을 두 번 써서 <code>s1.dob.year</code>처럼 참조한다. 초기화할 때는 안쪽도 중괄호 <code>{ 1983, 3, 29 }</code>로 묶는다. 이름이 Kim이면 <code>s1.name</code>은 \"Kim\"이다."},
    {t:"out", h:"Kim의 생년월일: 1990년 3월 20일"},
    {t:"p", h:"<b>Lab 사각형을 point 구조체로 나타내기.</b> 꼭지점의 좌표를 표시하는 데 앞에서 만든 point 구조체를 쓴다. 사각형은 왼쪽 상단 <code>p1</code>과 오른쪽 하단 <code>p2</code> 두 점으로 나타낸다."},
    {t:"code", cap:"Lab 사각형의 면적과 둘레", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

struct point {
    int x;
    int y;
};

struct rect {
    struct point p1;    // 왼쪽 상단
    struct point p2;    // 오른쪽 하단
};

int main(void)
{
    struct rect r;
    int w, h, area, peri;

    printf("왼쪽 상단의 좌표를 입력하시오: ");
    scanf("%d %d", &r.p1.x, &r.p1.y);

    printf("오른쪽 상단의 좌표를 입력하시오: ");
    scanf("%d %d", &r.p2.x, &r.p2.y);

    w = r.p2.x - r.p1.x;
    h = r.p2.y - r.p1.y;

    area = w * h;
    peri = 2 * w + 2 * h;
    printf("면적은 %d이고 둘레는 %d입니다.\n", area, peri);
    return 0;
}`,
     note:"<code>struct rect</code>가 <code>struct point</code> 두 개를 멤버로 가진다. 너비는 <code>r.p2.x - r.p1.x</code>, 높이는 <code>r.p2.y - r.p1.y</code>이다. 슬라이드 코드는 높이를 <code>r.p2.x - r.p1.x</code>로 써서 x를 뺐다. 입력이 (1, 1)과 (6, 6)이라 결과가 같아 드러나지 않을 뿐 오류이므로 y로 고쳤다. 면적은 5 × 5 = 25, 둘레는 2 × 5 + 2 × 5 = 20이다."},
    {t:"out", h:"왼쪽 상단의 좌표를 입력하시오: 1 1\n오른쪽 상단의 좌표를 입력하시오: 6 6\n면적은 25이고 둘레는 20입니다."},
    {t:"ex", h:"중간 점검의 답. 구조체 멤버로 구조체를 넣을 수 있다. 구조체는 배열을 멤버로 가질 수도 있다(<code>char name[10]</code>)."}
  ]},
  { id:"c13-5", title:"구조체 변수의 대입과 비교", en:"assign and compare",
    blocks:[
    {t:"p", h:"같은 구조체 변수끼리 <b>대입은 가능하지만 비교는 불가능</b>하다. <code>p2 = p1;</code>은 멤버가 모두 복사된다. <code>p1 == p2</code>는 컴파일 오류다."},
    {t:"code", cap:"대입과 비교", s:R`#include <stdio.h>

struct point {
    int x;
    int y;
};

int main(void)
{
    struct point p1 = { 10, 20 };
    struct point p2 = { 30, 40 };

    p2 = p1;                // 대입 가능, 멤버가 모두 복사됨
    printf("p2 = (%d, %d)\n", p2.x, p2.y);

    // if (p1 == p2)        // 컴파일 오류, 구조체끼리는 == 로 비교할 수 없음
    //     printf("p1과 p2가 같습니다.");

    if ((p1.x == p2.x) && (p1.y == p2.y))   // 올바른 비교, 멤버를 하나씩 비교
        printf("p1과 p2가 같습니다.\n");
    return 0;
}`,
     note:"<code>p2 = p1;</code> 한 줄로 x와 y가 모두 복사된다. 구조체끼리 <code>==</code>로 비교하는 문장은 컴파일 오류라서 주석으로 남겼다. 올바른 비교는 멤버를 하나씩 비교해 <code>&amp;&amp;</code>로 묶는 방법이다."},
    {t:"out", h:"p2 = (10, 20)\np1과 p2가 같습니다."},
    {t:"warn", h:"<b>구조체끼리는 ==로 비교할 수 없다.</b> 멤버를 하나씩 비교하는 <code>(p1.x == p2.x) &amp;&amp; (p1.y == p2.y)</code>를 직접 써야 한다. 구조체 안에 패딩이 있고 멤버 종류도 제각각이라 한 번에 비교하는 연산을 C가 주지 않는다."},
    {t:"ex", h:"중간 점검의 답. ① 구조체끼리는 대입(<code>=</code>)이 허용된다. ② 태그는 구조체의 설계도 이름이고, 구조체 변수는 그 설계도로 만든 실제 변수다. ③ 가능하다. ④ 구조체는 배열을 멤버로 가질 수 있다."}
  ]},
  { id:"c13-6", title:"구조체 배열", en:"array of struct",
    blocks:[
    {t:"p", h:"구조체를 여러 개 모은 것이 <b>구조체 배열</b>이다. 학생 100명이면 <code>struct student list[100];</code>이다. 한 요소가 number, name, grade를 모두 가진다."},
    {t:"table", h:R`<table><tr><th></th><th>number</th><th>name[10]</th><th>grade</th></tr>
<tr><td>list[0]</td><td>25</td><td>Mun</td><td>3.92</td></tr>
<tr><td>list[1]</td><td>24</td><td>Kim</td><td>4.3</td></tr>
<tr><td>list[2]</td><td>23</td><td>Tim</td><td>2.9</td></tr></table>`},
    {t:"code", cap:"구조체 배열의 선언, 초기화, 요소 수 계산", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>

struct student {
    int number;
    char name[20];
    double grade;
};

int main(void)
{
    struct student list[100];       // 구조체의 배열 선언

    list[2].number = 24;
    strcpy(list[2].name, "홍길동");   // 문자열은 항상 strcpy로 대입
    list[2].grade = 4.3;

    struct student s[3] = {         // 구조체 배열의 초기화
        { 1, "Park", 3.42 },
        { 2, "Kim", 4.31 },
        { 3, "Lee", 2.98 }
    };
    int n = sizeof(s) / sizeof(s[0]);   // 요소 개수 계산

    printf("list[2]: %d %s %.1f\n", list[2].number, list[2].name, list[2].grade);
    printf("요소 개수 n=%d, 전체 %d바이트, 요소 하나 %d바이트\n", n, (int)sizeof(s), (int)sizeof(s[0]));
    n = sizeof(s) / sizeof(struct student);
    printf("sizeof(struct student)로 계산해도 n=%d\n", n);
    return 0;
}`,
     note:"<code>list[2].number</code>처럼 <code>배열[인덱스].멤버</code>로 접근한다. 문자열은 항상 <code>strcpy()</code>로 대입한다. 초기화는 요소마다 중괄호를 쓴다. 요소 개수는 전체 바이트 수를 요소 하나의 바이트 수로 나눠서 구한다. <code>sizeof(s) / sizeof(s[0])</code>나 <code>sizeof(s) / sizeof(struct student)</code> 둘 다 된다. 여기서는 32바이트씩 3개로 96바이트다."},
    {t:"out", h:"list[2]: 24 홍길동 4.3\n요소 개수 n=3, 전체 96바이트, 요소 하나 32바이트\nsizeof(struct student)로 계산해도 n=3"},
    {t:"code", cap:"예제 구조체 배열에 입력받아 출력", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#define SIZE 3

struct student {
    int number;
    char name[20];
    double grade;
};

int main(void)
{
    struct student list[SIZE];
    int i;

    for (i = 0; i < SIZE; i++)
    {
        printf("학번을 입력하시오: ");
        scanf("%d", &list[i].number);
        printf("이름을 입력하시오: ");
        scanf("%s", list[i].name);
        printf("학점을 입력하시오(실수): ");
        scanf("%lf", &list[i].grade);
    }

    for (i = 0; i < SIZE; i++)
        printf("학번: %d, 이름: %s, 학점: %f\n", list[i].number, list[i].name, list[i].grade);
    return 0;
}`,
     note:"첫 번째 반복문이 <code>list[i]</code>의 세 멤버를 차례로 입력받고, 두 번째 반복문이 출력한다. 각 입력 앞의 <code>&amp;</code>는 숫자 멤버에만 붙고 문자열 멤버 <code>list[i].name</code>에는 붙이지 않는다."},
    {t:"out", h:"학번을 입력하시오: 20190001\n이름을 입력하시오: 홍길동\n학점을 입력하시오(실수): 4.3\n학번을 입력하시오: 20190002\n이름을 입력하시오: 김유신\n학점을 입력하시오(실수): 3.92\n학번을 입력하시오: 20190003\n이름을 입력하시오: 이성계\n학점을 입력하시오(실수): 2.87\n학번: 20190001, 이름: 홍길동, 학점: 4.300000\n학번: 20190002, 이름: 김유신, 학점: 3.920000\n학번: 20190003, 이름: 이성계, 학점: 2.870000"},
    {t:"code", cap:"Lab 책 구조체", s:R`#include <stdio.h>

struct book {
    int id;
    char title[100];
    char author[20];
};

int main(void)
{
    struct book b = { 1, "바람과 함께 사라지다", "마가렛 미첼" };

    printf("{ %d, %s, %s }\n", b.id, b.title, b.author);
    return 0;
}`,
     note:"<code>struct book</code>이 <code>id</code>, <code>title</code>, <code>author</code>를 멤버로 가진다. 초기값 <code>{ 1, \"바람과 함께 사라지다\", \"마가렛 미첼\" }</code>로 변수를 만들어 출력했다."},
    {t:"out", h:"{ 1, 바람과 함께 사라지다, 마가렛 미첼 }"},
    {t:"code", cap:"Lab 하루 칼로리 계산", s:R`#include <stdio.h>

struct food {
    char name[100];
    int calories;
};

int calc_total_calories(struct food array[], int size);

int main(void)
{
    struct food food_array[3] = { { "hamburger", 900 }, { "bulgogi", 500 }, { "sushi", 700 } };

    printf("총 칼로리=%d\n", calc_total_calories(food_array, 3));
    return 0;
}

int calc_total_calories(struct food array[], int size)
{
    int i, sum = 0;

    for (i = 0; i < size; i++)
        sum += array[i].calories;       // 먹은 음식의 칼로리를 누적
    return sum;
}`,
     note:"음식 이름과 칼로리를 <code>struct food</code>로 표현하고, 먹은 음식을 구조체 배열에 담는다. 함수는 배열과 크기를 받아 칼로리를 모두 더한다. 900 + 500 + 700으로 2100이다. 슬라이드에 적힌 함수 이름 calc_total_calroies는 철자가 틀려 <code>calc_total_calories</code>로 썼다."},
    {t:"out", h:"총 칼로리=2100"},
    {t:"ex", h:"중간 점검 1번의 답. 번호, 이름, 가격을 멤버로 가지는 구조체의 배열이다. 예를 들어 <code>struct item { int number; char name[20]; int price; }; struct item list[5];</code>로 쓴다."}
  ]},
  { id:"c13-7", title:"구조체와 포인터", en:"struct pointer",
    blocks:[
    {t:"p", h:"구조체와 포인터의 관계는 두 가지다. ① 구조체를 가리키는 포인터. ② 포인터를 멤버로 가지는 구조체."},
    {t:"p", h:"<b>① 구조체를 가리키는 포인터.</b> <code>struct student *p;</code>로 선언하고 <code>p = &amp;s;</code>로 구조체 변수의 주소를 넣는다. 그러면 <code>(*p)</code>가 구조체 <code>s</code> 자체이므로 <code>(*p).number</code>로 멤버에 접근한다."},
    {t:"warn", h:"<b>(*p).number에서 괄호를 빼면 안 된다.</b> <code>.</code>이 <code>*</code>보다 우선순위가 높아서 <code>*p.number</code>는 <code>*(p.number)</code>로 해석된다. 괄호가 번거로워 만든 연산자가 <code>-&gt;</code>다."},
    {t:"p", h:"<b>-&gt; 연산자.</b> 구조체 포인터로 구조체 멤버를 참조할 때 쓴다. <code>(*p).number</code>와 <code>p-&gt;number</code>는 같은 뜻이다."},
    {t:"table", h:R`<table><tr><th>표기</th><th>뜻</th></tr>
<tr><td><code>(*p).number</code></td><td>p가 가리키는 구조체 변수의 멤버 number</td></tr>
<tr><td><code>p-&gt;number</code></td><td>위와 같다. 간단한 표기</td></tr></table>`},
    {t:"code", cap:"포인터를 통한 구조체 참조", s:R`#include <stdio.h>

struct student {
    int number;
    char name[20];
    double grade;
};

int main(void)
{
    struct student s = { 20190001, "홍길동", 4.5 };
    struct student* p;      // 구조체를 가리키는 포인터 선언

    p = &s;                 // 구조체의 주소를 포인터에 대입

    printf("학번=%d 이름=%s 학점=%f \n", s.number, s.name, s.grade);
    printf("학번=%d 이름=%s 학점=%f \n", (*p).number, (*p).name, (*p).grade);
    printf("학번=%d 이름=%s 학점=%f \n", p->number, p->name, p->grade);
    return 0;
}`,
     note:"세 <code>printf</code>가 같은 결과를 낸다. 첫째는 변수 이름에 점, 둘째는 <code>(*p).</code>, 셋째는 <code>-&gt;</code>로 접근한다. 변수에 직접 접근하면 점을, 포인터로 접근하면 화살표를 쓴다. 슬라이드 코드의 초기값은 20070001인데 출력 화면은 20190001이라 어긋나서 코드를 20190001로 맞췄다."},
    {t:"out", h:"학번=20190001 이름=홍길동 학점=4.500000 \n학번=20190001 이름=홍길동 학점=4.500000 \n학번=20190001 이름=홍길동 학점=4.500000"},
    {t:"p", h:"<b>② 포인터를 멤버로 가지는 구조체.</b> 구조체 안에 다른 구조체를 가리키는 포인터 멤버를 둘 수 있다. 멤버에는 그 구조체의 주소만 저장한다."},
    {t:"code", cap:"포인터 멤버 dob", s:R`#include <stdio.h>

struct date {
    int month;
    int day;
    int year;
};

struct student {
    int number;
    char name[20];
    double grade;
    struct date* dob;   // 포인터가 구조체의 멤버
};

int main(void)
{
    struct date d = { 3, 20, 1990 };                // 구조체 변수 선언과 초기화
    struct student s = { 20190001, "Kim", 4.5 };

    s.dob = &d;     // 구조체 변수 s의 멤버인 포인터 dob에 구조체 d의 주소 대입

    printf("학번: %d\n", s.number);
    printf("이름: %s\n", s.name);
    printf("학점: %f\n", s.grade);
    printf("생년월일: %d년 %d월 %d일\n", s.dob->year, s.dob->month, s.dob->day);
    return 0;
}`,
     note:"<code>struct date *dob</code>는 학생 구조체 안에 있는 포인터다. <code>s.dob = &amp;d;</code>로 날짜 구조체 <code>d</code>의 주소를 넣어 두면 <code>s.dob-&gt;year</code>처럼 따라가서 읽을 수 있다. s는 d를 가리키고 있어서 d가 바뀌면 s.dob로 읽은 값도 바뀐다. 슬라이드는 d를 1980으로 초기화했으나 출력은 1990년이라 1990으로 맞췄다."},
    {t:"out", h:"학번: 20190001\n이름: Kim\n학점: 4.500000\n생년월일: 1990년 3월 20일"}
  ]},
  { id:"c13-8", title:"구조체와 함수", en:"struct and function",
    blocks:[
    {t:"p", h:"구조체를 함수의 인수로 넘기는 방법은 두 가지다."},
    {t:"table", h:R`<table><tr><th>전달 방법</th><th>무엇이 전달되나</th><th>특징</th></tr>
<tr><td>구조체를 인수로 전달</td><td>구조체의 복사본</td><td>원본은 바뀌지 않는다. 구조체가 크면 그만큼 시간과 메모리가 든다</td></tr>
<tr><td>구조체의 포인터를 인수로 전달</td><td>구조체의 주소</td><td>시간과 공간을 절약한다. 원본이 훼손될 가능성이 있다</td></tr></table>`},
    {t:"code", cap:"값으로 전달과 포인터로 전달", s:R`#include <stdio.h>

struct student {
    int number;
    char name[20];
    double grade;
};

int equal(struct student s1, struct student s2)         // 복사본이 전달됨
{
    if (s1.number == s2.number)
        return 1;
    else
        return 0;
}

int equal_p(struct student* p1, struct student* p2)     // 주소가 전달됨
{
    if (p1->number == p2->number)
        return 1;
    else
        return 0;
}

void change_copy(struct student s)
{
    s.number = 999;         // 복사본만 바뀜
}

void change_orig(struct student* p)
{
    p->number = 999;        // 원본이 바뀜
}

int main(void)
{
    struct student a = { 1, "hong", 3.8 };
    struct student b = { 2, "kim", 4.0 };

    if (equal(a, b) == 1)
        printf("같은 학생 \n");
    else
        printf("다른 학생 \n");

    if (equal_p(&a, &b) == 1)
        printf("같은 학생 \n");
    else
        printf("다른 학생 \n");

    change_copy(a);
    printf("값으로 전달 후 a.number=%d\n", a.number);
    change_orig(&a);
    printf("주소로 전달 후 a.number=%d\n", a.number);
    return 0;
}`,
     note:"<code>equal</code>은 구조체 두 개를 복사해서 받고, <code>equal_p</code>는 주소를 받아 <code>-&gt;</code>로 접근한다. 아래 두 함수가 차이를 보여 준다. <code>change_copy(a)</code>는 복사본의 <code>number</code>를 바꿀 뿐이라 원본이 그대로 1이고, <code>change_orig(&amp;a)</code>는 원본을 바꿔 999가 된다."},
    {t:"out", h:"다른 학생 \n다른 학생 \n값으로 전달 후 a.number=1\n주소로 전달 후 a.number=999"},
    {t:"key", h:"원본 구조체를 훼손하지 않게 하려면 구조체를 값으로 전달하거나, 포인터로 전달하되 매개변수를 <code>const struct student *p</code>로 선언해 함수 안에서 바꾸지 못하게 한다."},
    {t:"p", h:"<b>구조체를 반환하는 경우.</b> 함수가 구조체를 반환하면 복사본이 반환된다. 함수 안의 지역 변수 <code>s</code>는 함수가 끝나면 사라지지만, 반환될 때 값이 복사되어 호출한 쪽의 <code>a</code>에 들어간다."},
    {t:"code", cap:"구조체를 반환하는 함수", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>

struct student {
    int number;
    char name[20];
    double grade;
};

struct student create()
{
    struct student s;

    s.number = 3;
    strcpy(s.name, "park");
    s.grade = 4.0;
    return s;               // 구조체 s가 복사되어 반환됨
}

int main(void)
{
    struct student a;

    a = create();           // 반환된 복사본을 a에 대입
    printf("%d %s %.1f\n", a.number, a.name, a.grade);
    return 0;
}`,
     note:"<code>create()</code>가 만든 지역 변수 <code>s</code>가 <code>return s;</code>로 복사되어 나가고, main의 <code>a = create();</code>가 그 복사본을 받는다."},
    {t:"out", h:"3 park 4.0"},
    {t:"p", h:"<b>Lab 벡터 연산.</b> 두 벡터의 합을 구하는 함수 <code>get_vector_sum()</code>을 만든다. 두 벡터를 인수로 받아 더하고, 결과 벡터를 반환한다."},
    {t:"code", cap:"벡터의 합", s:R`#include <stdio.h>

struct vector {
    float x;
    float y;
};
struct vector get_vector_sum(struct vector a, struct vector b);

int main(void)
{
    struct vector a = { 2.0, 3.0 };
    struct vector b = { 5.0, 6.0 };
    struct vector sum;

    sum = get_vector_sum(a, b);
    printf("벡터의 합은 (%f, %f)입니다.\n", sum.x, sum.y);

    return 0;
}

struct vector get_vector_sum(struct vector a, struct vector b)
{
    struct vector result;

    result.x = a.x + b.x;
    result.y = a.y + b.y;

    return result;
}`,
     note:"<code>struct vector</code>는 x, y 두 실수를 가진다. <code>get_vector_sum</code>이 인수 두 개를 복사해서 받아 <code>result</code>를 만들고 <code>return result;</code>로 돌려준다. (2, 3)과 (5, 6)이니 합은 (7, 9)다."},
    {t:"out", h:"벡터의 합은 (7.000000, 9.000000)입니다."},
    {t:"ex", h:"중간 점검의 답. ① 복사본이 전달된다. ② 포인터로 전달하고 원본을 지키려면 매개변수에 <code>const</code>를 붙여 함수가 구조체를 바꾸지 못하게 한다."}
  ]},
  { id:"c13-9", title:"공용체", en:"union",
    blocks:[
    {t:"p", h:"<b>공용체(union)</b>는 같은 메모리 영역을 여러 개의 변수가 공유한다. 선언하고 사용하는 방법은 구조체와 아주 비슷하다. <code>union example { char c; int i; };</code>에서 <code>c</code>와 <code>i</code>는 같은 공간을 쓴다."},
    {t:"table", h:R`<table><tr><th></th><th>구조체</th><th>공용체</th></tr>
<tr><td>키워드</td><td><code>struct</code></td><td><code>union</code></td></tr>
<tr><td>멤버 저장</td><td>멤버마다 따로 칸이 있다</td><td>모든 멤버가 같은 칸을 공유한다</td></tr>
<tr><td>크기</td><td>멤버 크기의 합(+패딩)</td><td>가장 큰 멤버의 크기</td></tr>
<tr><td>동시에 쓸 수 있는 멤버</td><td>전부</td><td>한 번에 하나만</td></tr></table>`},
    {t:"code", cap:"공용체와 구조체의 크기와 주소", s:R`#include <stdio.h>

union example {
    char c;
    int i;
};

struct sample {
    char c;
    int i;
};

int main(void)
{
    union example u;
    struct sample s;

    printf("공용체 크기=%d, 구조체 크기=%d\n", (int)sizeof(u), (int)sizeof(s));
    printf("공용체 멤버 주소: %s\n", (void*)&u.c == (void*)&u.i ? "같다" : "다르다");
    printf("구조체 멤버 주소: %s\n", (void*)&s.c == (void*)&s.i ? "같다" : "다르다");

    u.i = 0x41424344;
    printf("u.i=%#x, u.c=%c\n", u.i, u.c);   // 가장 낮은 바이트가 c로 읽힘
    return 0;
}`,
     note:"공용체 <code>u</code>의 <code>c</code>와 <code>i</code>는 주소가 같고 크기는 큰 쪽인 4바이트다. 구조체는 주소가 서로 다르고 패딩까지 8바이트다. <code>u.i</code>에 0x41424344를 넣은 뒤 <code>u.c</code>를 읽으면 가장 낮은 바이트 0x44인 <code>D</code>가 나온다(바이트 순서가 낮은 쪽부터인 컴퓨터 기준)."},
    {t:"out", h:"공용체 크기=4, 구조체 크기=8\n공용체 멤버 주소: 같다\n구조체 멤버 주소: 다르다\nu.i=0x41424344, u.c=D"},
    {t:"code", cap:"예제 공용체 읽기", s:R`#include <stdio.h>

union example {
    int i;
    char c;
};

int main(void)
{
    union example v;

    v.c = 'A';
    printf("v.c:%c  v.i:%i\n", v.c, v.i);

    v.i = 10000;
    printf("v.c 코드값:%d  v.i:%i\n", v.c, v.i);   // 10000의 가장 낮은 바이트가 c로 읽힘
    return 0;
}`,
     note:"<code>v.c = 'A'</code>만 넣으면 <code>int</code>의 나머지 세 바이트는 아무 값도 안 넣은 상태라 <code>v.i</code>는 쓰레기 값이 나온다. 슬라이드 화면의 -858993599는 Visual Studio가 초기화 안 한 스택을 0xCC로 채우기 때문이고, 아래 결과의 값은 실행 환경마다 다르다. <code>v.i = 10000</code>을 넣으면 가장 낮은 바이트가 <code>c</code>로 읽힌다. 10000은 16진수로 0x2710이라 낮은 바이트가 0x10(십진수 16)이어서 문자 대신 코드값으로 출력하게 고쳤다."},
    {t:"out", h:"v.c:A  v.i:32577\nv.c 코드값:16  v.i:10000"},
    {t:"warn", h:"<b>공용체는 마지막에 넣은 멤버로만 읽어야 한다.</b> 다른 멤버로 읽으면 같은 비트를 다르게 해석한 값이 나온다. 바로 아래 예제에서 나오는 쓰레기 값이 그 예다."},
    {t:"p", h:"<b>공용체에 타입 필드 사용.</b> 공용체에 지금 어느 멤버가 들어 있는지를 구조체의 <b>타입 필드</b>에 따로 적어 두면 안전하게 쓸 수 있다. 학번이나 주민등록번호 중 하나만 필요한 경우다."},
    {t:"code", cap:"학번 또는 주민등록번호를 저장하는 학생", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>
#define STU_NUMBER 1
#define REG_NUMBER 2

struct student {
    int type;               // 공용체가 현재 어떤 변수를 사용하는지를 저장
    union {                 // 주민등록번호나 학번 중에서 하나 선택
        int stu_number;             // 학번
        char reg_number[15];        // 주민등록번호
    } id;
    char name[20];
};

void print(struct student s)
{
    switch (s.type)         // 공용체 타입에 따라 적절한 값 출력
    {
    case STU_NUMBER:
        printf("학번 %d\n", s.id.stu_number);
        printf("이름: %s\n", s.name);
        break;
    case REG_NUMBER:
        printf("주민등록번호: %s\n", s.id.reg_number);
        printf("이름: %s\n", s.name);
        break;
    default:
        printf("타입오류\n");
        break;
    }
}

int main(void)
{
    struct student s1, s2;

    s1.type = STU_NUMBER;
    s1.id.stu_number = 20190001;
    strcpy(s1.name, "홍길동");

    s2.type = REG_NUMBER;
    strcpy(s2.id.reg_number, "900101-1056076");
    strcpy(s2.name, "김철수");

    print(s1);
    print(s2);
    return 0;
}`,
     note:"<code>type</code>이 학번(<code>STU_NUMBER</code>)인지 주민등록번호(<code>REG_NUMBER</code>)인지 기억한다. 공용체 <code>id</code>는 두 값을 같은 공간에 두므로 메모리를 아낀다. 출력 함수 <code>print</code>가 <code>switch (s.type)</code>으로 현재 쓰이는 멤버를 골라 출력한다. 구조체 안에 이름 없이 선언한 공용체 <code>union { ... } id;</code>를 쓰는 점도 눈여겨 둘 만하다."},
    {t:"out", h:"학번 20190001\n이름: 홍길동\n주민등록번호: 900101-1056076\n이름: 김철수"},
    {t:"ex", h:"중간 점검의 답. ① 공용체의 키워드는 <code>union</code>이다. ② 공용체에 할당되는 메모리의 크기는 가장 큰 멤버의 크기로 정해진다."}
  ]},
  { id:"c13-10", title:"열거형", en:"enum",
    blocks:[
    {t:"p", h:"<b>열거형(enumeration)</b>은 변수가 가질 수 있는 값들을 미리 열거해 놓은 자료형이다. 요일을 저장하는 변수는 { 일요일, 월요일, 화요일, 수요일, 목요일, 금요일, 토요일 } 중의 하나의 값만 가질 수 있다."},
    {t:"p", h:"선언은 <code>enum days { SUN, MON, TUE, WED, THU, FRI, SAT };</code>다. <code>enum</code>은 열거형을 정의하는 키워드, <code>days</code>는 태그, 중괄호 안은 기호 상수들이다. 변수는 <code>enum days today;</code>로 선언하고 <code>today = SUN;</code>처럼 대입한다."},
    {t:"p", h:"열거형이 필요한 이유는 다음과 같다. <code>int today; today = 0;</code>(일요일은 0), <code>today = 1;</code>(월요일은 1)처럼 정수로 쓸 수도 있지만, 0보다 SUN이 의미를 알기 쉽고 오류를 줄이며 가독성을 높인다. today에 9처럼 의미 없는 값이 대입되는 것을 미리 막는 것도 필요하다."},
    {t:"p", h:"<b>열거형 초기화.</b> 값을 지정하지 않으면 0부터 차례로 할당한다. 값을 지정하면 그 다음부터는 1씩 늘어난다."},
    {t:"code", cap:"열거 상수의 값", s:R`#include <stdio.h>

enum days { SUN, MON, TUE, WED, THU, FRI, SAT };       // SUN=0, MON=1, ...
enum days2 { SUN2 = 1, MON2, TUE2, WED2, THU2, FRI2, SAT2 };   // SUN2=1, MON2=2, ...
enum days3 { SUN3 = 7, MON3 = 1, TUE3, WED3, THU3, FRI3, SAT3 = 6 };

int main(void)
{
    enum days today;        // 열거형 변수 선언

    today = SUN;            // OK
    printf("SUN=%d, MON=%d, SAT=%d\n", SUN, MON, SAT);
    printf("SUN2=%d, MON2=%d\n", SUN2, MON2);
    printf("SUN3=%d, MON3=%d, TUE3=%d, SAT3=%d\n", SUN3, MON3, TUE3, SAT3);
    printf("today=%d\n", today);
    return 0;
}`,
     note:"첫 줄은 <code>SUN=0</code>부터 시작한다. 둘째 열거형은 <code>SUN2 = 1</code>이라 이후 1씩 늘어 <code>MON2</code>가 2다. 셋째 열거형은 <code>SUN3 = 7</code>, <code>MON3 = 1</code>이고 값을 따로 안 적은 <code>TUE3</code>는 앞값에 1을 더해 2가 되며 <code>SAT3</code>는 6이다. 예제에서는 이름 충돌을 피하려고 세 열거형 상수 이름 뒤에 숫자를 붙였다."},
    {t:"out", h:"SUN=0, MON=1, SAT=6\nSUN2=1, MON2=2\nSUN3=7, MON3=1, TUE3=2, SAT3=6\ntoday=0"},
    {t:"p", h:"열거형의 예. <code>enum colors { white, red, blue, green, black };</code>, <code>enum boolean { false, true };</code>, <code>enum levels { low, medium, high };</code>, <code>enum car_types { sedan, suv, sports_car, van, pickup, convertible };</code>"},
    {t:"code", cap:"예제 요일 이름 출력", s:R`#include <stdio.h>

enum days { SUN, MON, TUE, WED, THU, FRI, SAT };

char* days_name[] = {
    "sunday", "monday", "tuesday", "wednesday", "thursday", "friday",
    "saturday" };

int main(void)
{
    enum days d;

    d = WED;
    printf("%d번째 요일은 %s입니다\n", d, days_name[d]);
    return 0;
}`,
     note:"열거 상수는 정수값이므로 배열의 인덱스로 쓸 수 있다. <code>WED</code>가 3이라 <code>days_name[3]</code>인 <code>\"wednesday\"</code>가 출력된다."},
    {t:"out", h:"3번째 요일은 wednesday입니다"},
    {t:"table", h:R`<table><tr><th></th><th>정수 사용</th><th>기호 상수(#define)</th><th>열거형</th></tr>
<tr><td>코드</td><td><code>case 1:</code> / <code>case 2:</code></td><td><code>#define LCD 1</code>, <code>#define OLED 2</code></td><td><code>enum tvtype { LCD, OLED };</code></td></tr>
<tr><td>특징</td><td>컴퓨터는 알기 쉬우나 사람은 기억하기 어렵다</td><td>기호 상수를 작성할 때 오류 저지를 수 있다</td><td>컴파일러가 중복이 일어나지 않도록 체크한다</td></tr></table>`},
    {t:"code", cap:"세 방식으로 같은 switch 작성", s:R`#include <stdio.h>

#define LCD_D 1
#define OLED_D 2

enum tvtype { LCD, OLED };

int main(void)
{
    int code1 = 2;              // 정수 사용
    int code2 = OLED_D;         // 기호 상수
    enum tvtype code3 = OLED;   // 열거형

    switch (code1) {
    case 1: printf("LCD TV\n"); break;
    case 2: printf("OLED TV\n"); break;
    }
    switch (code2) {
    case LCD_D: printf("LCD TV\n"); break;
    case OLED_D: printf("OLED TV\n"); break;
    }
    switch (code3) {
    case LCD: printf("LCD TV\n"); break;
    case OLED: printf("OLED TV\n"); break;
    }
    return 0;
}`,
     note:"<code>code1</code>은 숫자를 직접 쓴 정수 방식, <code>code2</code>는 <code>#define</code> 기호 상수, <code>code3</code>은 열거형이다. 셋 다 같은 OLED TV를 출력하지만 열거형은 값 중복을 컴파일러가 점검해 준다."},
    {t:"out", h:"OLED TV\nOLED TV\nOLED TV"},
    {t:"ex", h:"중간 점검의 답. ① 열거형의 키워드는 <code>enum</code>이다. ② 변수가 가질 수 있는 값이 정해진 경우에 쓴다. ③ 값을 지정하지 않으면 0부터 차례로 정수 상수값이 할당된다."}
  ]},
  { id:"c13-11", title:"typedef와 POINT", en:"typedef",
    blocks:[
    {t:"p", h:"<code>typedef</code>는 기본 자료형에 <b>새로운 이름</b>을 붙여서 새로운 자료형처럼 쓰게 한다. <code>typedef unsigned char BYTE;</code>는 기존 자료형 <code>unsigned char</code>를 새 이름 <code>BYTE</code>로 정의한다는 뜻이다."},
    {t:"code", cap:"typedef로 이름 붙이기", s:R`#include <stdio.h>

typedef unsigned char BYTE;
typedef int INT32;
typedef unsigned int UINT32;

int main(void)
{
    BYTE index = 200;       // unsigned char index; 와 같다
    INT32 i = -5;           // int i; 와 같다
    UINT32 k = 7;           // unsigned int k; 와 같다

    printf("%d %d %u\n", index, i, k);
    printf("크기: %d %d %d\n", (int)sizeof(BYTE), (int)sizeof(INT32), (int)sizeof(UINT32));
    return 0;
}`,
     note:"<code>BYTE index;</code>는 <code>unsigned char index;</code>와 같고, <code>INT32 i;</code>는 <code>int i;</code>와 같다. 기존 자료형에 이름을 하나 더 붙인 것이라 크기도 원래대로 1, 4, 4다."},
    {t:"out", h:"200 -5 7\n크기: 1 4 4"},
    {t:"p", h:"<b>구조체로 새로운 타입 정의.</b> <code>struct point { int x; int y; };</code> 뒤에 <code>typedef struct point POINT;</code>를 쓰면 <code>POINT a, b;</code>처럼 <code>struct</code> 키워드 없이 변수를 만든다. 선언과 typedef를 합쳐 <code>typedef struct point { int x; int y; } POINT;</code>로도 쓴다. 슬라이드 오른쪽 예시의 첫 글자 <code>Typedef</code>는 대문자 오타이고 C에서는 소문자 <code>typedef</code>다."},
    {t:"code", cap:"Lab POINT 타입으로 점 이동", s:R`#include <stdio.h>

typedef struct point {
    int x;
    int y;
} POINT;

POINT translate(POINT p, POINT delta);

int main(void)
{
    POINT p = { 2, 3 };
    POINT delta = { 10, 10 };
    POINT result;

    result = translate(p, delta);
    printf("새로운 점의 좌표는(%d, %d)입니다.\n", result.x, result.y);

    return 0;
}

POINT translate(POINT p, POINT delta)
{
    POINT new_p;

    new_p.x = p.x + delta.x;
    new_p.y = p.y + delta.y;

    return new_p;
}`,
     note:"<code>translate(p, delta)</code>가 점 <code>p</code>를 <code>delta</code>만큼 평행이동한 새 점을 반환한다. (2, 3)에 (10, 10)을 더해 (12, 13)이 된다. <code>POINT</code>를 쓰면 매개변수와 반환형에 <code>struct point</code>를 반복해 쓰지 않아도 된다."},
    {t:"out", h:"새로운 점의 좌표는(12, 13)입니다."},
    {t:"table", h:R`<table><tr><th></th><th>내용</th></tr>
<tr><td>이식성을 높인다</td><td>코드를 컴퓨터 하드웨어에 독립적으로 만들 수 있다. int가 2바이트이기도 하고 4바이트이기도 한데, typedef로 정의한 INT32나 INT16을 쓰면 2바이트인지 4바이트인지 확실하게 지정할 수 있다</td></tr>
<tr><td>#define과의 비교</td><td><code>#define UINT32 unsigned int</code>로도 비슷한 효과를 낼 수 있다. <code>typedef float VECTOR[2];</code>는 <code>#define</code>으로는 불가능하다</td></tr>
<tr><td>문서화 역할</td><td>typedef를 쓰면 주석을 붙이는 것과 같은 효과가 있다</td></tr></table>`},
    {t:"key", h:"typedef는 컴파일러가 처리해서 형(type)을 이해하고, <code>#define</code>은 전처리기가 글자만 바꾼다. 배열이나 구조체 같은 복잡한 형에는 typedef가 안전하다."},
    {t:"ex", h:"중간 점검의 답. ① 기존 자료형에 새 이름을 붙이는 용도다. ② 이식성이 좋아지고 문서화 효과가 있으며 복잡한 선언이 짧아진다. ③ <code>typedef struct { char name[20]; int age; int salary; } employee;</code>처럼 정의한다."}
  ]},
  { id:"c13-12", title:"Mini Project와 도전문제", en:"projects",
    blocks:[
    {t:"p", h:"<b>Mini Project 평점이 높은 학생 찾기.</b> 학과 안에서 가장 평점이 높은 학생을 찾아 이름과 학번, 평점을 출력한다. 구조체 배열을 쓴다."},
    {t:"code", cap:"평점이 높은 학생", s:R`#include <stdio.h>

struct student {
    int number;
    char name[20];
    double grade;
};

struct student list[] = {
    { 20120001, "홍길동", 4.4 },
    { 20120002, "김철수", 3.2 },
    { 20120003, "김영희", 3.9 }
};

int main(void)
{
    struct student super_stu;
    int i, size;

    size = sizeof(list) / sizeof(list[0]);
    super_stu = list[0];            // 첫 번째 학생을 최고로 가정

    for (i = 1; i < size; i++) {
        if (list[i].grade > super_stu.grade)
            super_stu = list[i];    // 더 높은 학점이면 교체
    }
    printf("평점이 가장 높은 학생은 (이름%s, 학번%d, 평점%f)입니다\n",
        super_stu.name, super_stu.number, super_stu.grade);
    return 0;
}`,
     note:"첫 학생을 <code>super_stu</code>에 넣고 두 번째부터 끝까지 돌면서 평점이 더 높은 학생이 나오면 구조체째 통째로 대입해 교체한다. 구조체끼리 대입이 되는 점을 쓴 것이다. 슬라이드의 학번이 20120002로 두 번 적혀 있어 세 번째를 20120003으로 고쳤고, 화면의 학번 20180001은 코드와 맞지 않아 코드 기준으로 실행한 결과를 적었다."},
    {t:"out", h:"평점이 가장 높은 학생은 (이름홍길동, 학번20120001, 평점4.400000)입니다"},
    {t:"p", h:"<b>도전문제.</b> ① 학생 정보를 사용자로부터 입력받도록 수정한다. ② 최대 평점의 학생을 찾는 부분을 함수 <code>get_max_stu()</code>로 독립시킨다."},
    {t:"code", cap:"입력받아 최고 평점 학생 찾기", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#define SIZE 3

struct student {
    int number;
    char name[20];
    double grade;
};

struct student get_max_stu(struct student list[], int size)
{
    struct student max_stu = list[0];
    int i;

    for (i = 1; i < size; i++)
        if (list[i].grade > max_stu.grade)
            max_stu = list[i];
    return max_stu;
}

int main(void)
{
    struct student list[SIZE];
    struct student best;
    int i;

    for (i = 0; i < SIZE; i++)
    {
        printf("학번을 입력하시오: ");
        scanf("%d", &list[i].number);
        printf("이름을 입력하시오: ");
        scanf("%s", list[i].name);
        printf("학점을 입력하시오(실수): ");
        scanf("%lf", &list[i].grade);
    }

    best = get_max_stu(list, SIZE);
    printf("평점이 가장 높은 학생은 (이름%s, 학번%d, 평점%f)입니다\n",
        best.name, best.number, best.grade);
    return 0;
}`,
     note:"배열과 크기를 받아 구조체를 돌려주는 함수 <code>get_max_stu</code>로 최대 평점 학생을 찾는다. 입력, 계산, 출력이 각각 나뉘어 main이 단순해진다. 세 명 중 4.3인 홍길동이 뽑힌다."},
    {t:"out", h:"학번을 입력하시오: 20190001\n이름을 입력하시오: 홍길동\n학점을 입력하시오(실수): 4.3\n학번을 입력하시오: 20190002\n이름을 입력하시오: 김유신\n학점을 입력하시오(실수): 3.92\n학번을 입력하시오: 20190003\n이름을 입력하시오: 이성계\n학점을 입력하시오(실수): 2.87\n평점이 가장 높은 학생은 (이름홍길동, 학번20190001, 평점4.300000)입니다"},
    {t:"p", h:"<b>Lab 은행 입출금 시스템.</b> 은행 계좌를 구조체 <code>account</code>로 만들고 PIN 번호 확인, 입금, 출금, 잔액 조회 메뉴를 구현한다. ① PIN 번호로 로그인한다(정확한 PIN을 입력할 때까지 반복해서 요청). <code>int checkPin(int enteredPin, int correctPin)</code> 함수를 쓴다. ② 계좌 정보를 구조체로 선언한다. ③ 메뉴를 만든다."},
    {t:"code", cap:"은행 입출금 시스템", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

struct account {
    char name[100];
    int id;
    int balance;
};

int checkPin(int enteredPin, int correctPin) {
    return enteredPin == correctPin;
}

// 입금 함수
void deposit(struct account* acc, int amount) {
    acc->balance += amount;
}

// 출금 함수
int withdraw(struct account* acc, int amount) {
    if (amount > acc->balance) {
        return -1;      // 잔액 부족
    }
    else {
        acc->balance -= amount;
        return 0;       // 성공적인 출금
    }
}

int main() {
    struct account myacc = { "Kim", 123456, 100000 };
    int enteredPin, choice, amount;
    const int correctPin = 1234;    // 정의된 PIN 번호

    printf("PIN 번호를 입력하세요: ");
    scanf("%d", &enteredPin);

    while (!checkPin(enteredPin, correctPin)) {
        printf("잘못된 PIN 번호입니다. 다시 시도해주세요: ");
        scanf("%d", &enteredPin);
    }

    printf("로그인 성공!\n");

    do {
        printf("1. 입금\n2. 출금\n3. 잔액 조회\n4. 종료\n선택하세요: ");
        scanf("%d", &choice);

        switch (choice) {
        case 1:     // 입금
            printf("입금할 금액을 입력하세요: ");
            scanf("%d", &amount);
            deposit(&myacc, amount);
            printf("입금이 완료되었습니다!\n");
            break;
        case 2:     // 출금
            printf("출금할 금액을 입력하세요: ");
            scanf("%d", &amount);
            if (withdraw(&myacc, amount) == -1) {
                printf("잔액이 부족합니다!\n");
            }
            else {
                printf("출금이 완료되었습니다!\n");
            }
            break;
        case 3:     // 잔액 조회
            printf("계좌 소유자: %s\n", myacc.name);
            printf("계좌 ID: %d\n", myacc.id);
            printf("계좌 잔액: %d\n", myacc.balance);
            break;
        case 4:     // 종료
            printf("종료합니다...\n");
            break;
        default:
            printf("잘못된 선택입니다!\n");
        }
    } while (choice != 4);

    return 0;
}`,
     note:"<code>deposit</code>과 <code>withdraw</code>가 계좌의 포인터를 받아 <code>acc-&gt;balance</code>를 직접 바꾼다. 출금은 잔액이 모자라면 -1, 성공하면 0을 반환한다. 반복은 <code>do ... while (choice != 4)</code>로 메뉴를 다시 보여 준다. 슬라이드는 코드가 두 쪽에 나뉘어 있고 위는 이를 이은 것이다. 입력은 PIN 1111(틀림), 1234, 입금 5000, 잔액 조회, 출금 200000(부족), 출금 30000, 잔액 조회, 종료 순서다."},
    {t:"out", h:"PIN 번호를 입력하세요: 1111\n잘못된 PIN 번호입니다. 다시 시도해주세요: 1234\n로그인 성공!\n1. 입금\n2. 출금\n3. 잔액 조회\n4. 종료\n선택하세요: 1\n입금할 금액을 입력하세요: 5000\n입금이 완료되었습니다!\n1. 입금\n2. 출금\n3. 잔액 조회\n4. 종료\n선택하세요: 3\n계좌 소유자: Kim\n계좌 ID: 123456\n계좌 잔액: 105000\n1. 입금\n2. 출금\n3. 잔액 조회\n4. 종료\n선택하세요: 2\n출금할 금액을 입력하세요: 200000\n잔액이 부족합니다!\n1. 입금\n2. 출금\n3. 잔액 조회\n4. 종료\n선택하세요: 2\n출금할 금액을 입력하세요: 30000\n출금이 완료되었습니다!\n1. 입금\n2. 출금\n3. 잔액 조회\n4. 종료\n선택하세요: 3\n계좌 소유자: Kim\n계좌 ID: 123456\n계좌 잔액: 75000\n1. 입금\n2. 출금\n3. 잔액 조회\n4. 종료\n선택하세요: 4\n종료합니다..."},
    {t:"warn", h:"<b>포인터로 넘겨야 원본이 바뀐다.</b> <code>deposit(myacc, amount)</code>처럼 값으로 넘기면 복사본의 잔액만 늘고 main의 잔액은 그대로다. <code>&amp;myacc</code>를 넘기고 함수는 <code>struct account *acc</code>로 받는다."}
  ]}
]},

{ id:"ch14", no:14, title:"스트림과 파일 입출력", color:1,
  summary:"스트림과 표준 입출력, printf와 scanf 형식, 파일 열기와 닫기, 문자와 문자열 입출력, 형식화된 입출력, 이진 파일, 버퍼링, fseek 임의 접근",
  sections:[
  { id:"c14-1", title:"스트림과 표준 입출력", en:"stream, stdin, stdout, stderr",
    blocks:[
    {t:"p", h:"<b>스트림(stream)</b>은 입력과 출력을 바이트(byte)들의 흐름으로 생각하는 것이다. 키보드, 모니터, 파일, 프린터를 모두 같은 방식으로 다루므로 C의 모든 입력과 출력은 스트림 형식으로 처리된다."},
    {t:"p", h:"프로그램 쪽에서 보면 키보드나 파일에서 프로그램으로 들어오는 흐름이 입력 스트림이고 프로그램에서 모니터, 프린터, 파일로 나가는 흐름이 출력 스트림이다. 스트림에는 기본적으로 <b>버퍼</b>가 붙어 있어서 장치와 프로그램 사이에서 바이트를 잠시 모아 둔다."},
    {t:"table", h:`<table><tr><th>이름</th><th>스트림</th><th>연결 장치</th></tr>
      <tr><td><code>stdin</code></td><td>표준 입력 스트림</td><td>키보드</td></tr>
      <tr><td><code>stdout</code></td><td>표준 출력 스트림</td><td>모니터의 화면</td></tr>
      <tr><td><code>stderr</code></td><td>표준 오류 스트림</td><td>모니터의 화면</td></tr></table>`},
    {t:"key", h:"프로그램이 시작되면 <code>stdin</code>, <code>stdout</code>, <code>stderr</code> 세 스트림이 자동으로 열린다. <code>printf()</code>는 stdout으로 내보내고 <code>scanf()</code>는 stdin에서 읽으며 <code>fprintf(stderr, ...)</code>는 stderr로 오류 메시지를 내보낸다."},
    {t:"p", h:"입출력 함수는 형식이 있는지 없는지와 어떤 스트림에 쓰는지로 나뉜다. 표준 스트림 함수는 stdin과 stdout에 고정되어 있고 일반 스트림 함수는 첫 인수로 <code>FILE *</code>를 받아 어떤 파일에든 쓸 수 있다."},
    {t:"table", h:`<table><tr><th>형식</th><th>표준 스트림</th><th>일반 스트림</th><th>설명</th></tr>
      <tr><td>형식이 없는 입출력(문자 형태)</td><td><code>getchar()</code></td><td><code>fgetc(FILE *f, ...)</code></td><td>문자 입력 함수</td></tr>
      <tr><td></td><td><code>putchar()</code></td><td><code>fputc(FILE *f, ...)</code></td><td>문자 출력 함수</td></tr>
      <tr><td></td><td><code>gets_s()</code></td><td><code>fgets(FILE *f, ...)</code></td><td>문자열 입력 함수</td></tr>
      <tr><td></td><td><code>puts()</code></td><td><code>fputs(FILE *f, ...)</code></td><td>문자열 출력 함수</td></tr>
      <tr><td>형식이 있는 입출력(정수, 실수 등)</td><td><code>printf()</code></td><td><code>fprintf(FILE *f, ...)</code></td><td>형식화된 출력 함수</td></tr>
      <tr><td></td><td><code>scanf()</code></td><td><code>fscanf(FILE *f, ...)</code></td><td>형식화된 입력 함수</td></tr></table>`},
    {t:"warn", h:"<code>stdout</code>과 <code>stderr</code>는 둘 다 화면에 나오지만 서로 다른 스트림이다. 파일 열기 실패 같은 오류 메시지는 <code>fprintf(stderr, ...)</code>로 내보내는 것이 관례다."}
  ]},
  { id:"c14-2", title:"printf 출력 형식", en:"printf format",
    blocks:[
    {t:"p", h:"<code>printf(\"%-10.3f\", value);</code> 에서 따옴표 안의 문자열이 <b>형식 문자열</b>이다. <code>%</code> 뒤에 <b>플래그, 필드폭, 정밀도, 형식</b> 순서로 놓는다. 위 예는 플래그 <code>-</code>, 필드폭 10, 정밀도 3, 형식 <code>f</code>다."},
    {t:"table", h:`<table><tr><th>출력 문장</th><th>출력 결과</th><th>설명</th></tr>
      <tr><td><code>printf("%d", 123);</code></td><td>123</td><td>정수 기본 출력</td></tr>
      <tr><td><code>printf("%010d", 123);</code></td><td>0000000123</td><td>빈칸 대신에 0을 출력</td></tr>
      <tr><td><code>printf("% d", 123);</code></td><td>&nbsp;123</td><td>양수이면 빈칸을 앞에 출력</td></tr>
      <tr><td><code>printf("%+d", 123);</code></td><td>+123</td><td>양수이면 +를 붙인다</td></tr>
      <tr><td><code>printf("%d", -123);</code></td><td>-123</td><td>음수 기본 출력</td></tr>
      <tr><td><code>printf("%#x", 0x10);</code></td><td>0x10</td><td>앞에 0x를 출력한다</td></tr></table>`},
    {t:"code", cap:"플래그 출력", s:R`#include <stdio.h>

int main(void)
{
    printf("[%d]\n", 123);       // 기본 출력
    printf("[%010d]\n", 123);    // 빈칸 대신 0
    printf("[% d]\n", 123);      // 양수면 앞에 빈칸
    printf("[%+d]\n", 123);      // 양수면 + 붙임
    printf("[%d]\n", -123);      // 음수 기본 출력
    printf("[%#x]\n", 0x10);     // 앞에 0x

    return 0;
}`,
     note:"각 줄의 <code>%</code> 바로 뒤가 플래그다. <code>0</code>은 남는 자리를 0으로 채우고 <code>+</code>는 양수에도 부호를 붙인다. <code>#</code>은 16진수 앞에 <code>0x</code>를 붙인다. 정수 123은 3자리뿐이므로 <code>%010d</code>는 폭 10에서 모자란 7자리를 0으로 채운다."},
    {t:"out", h:"[123]\n[0000000123]\n[ 123]\n[+123]\n[-123]\n[0x10]"},
    {t:"p", h:"<b>필드폭</b>은 출력에 쓰는 전체 칸 수이고 <b>정밀도</b>는 소수점 이하 자리 수다. <code>%10.3f</code>는 전체 10칸에 소수점 이하 3자리라는 뜻이다. 칸이 남으면 기본은 오른쪽 정렬이고 <code>-</code> 플래그를 붙이면 왼쪽 정렬이다."},
    {t:"table", h:`<table><tr><th>출력 문장</th><th>출력 결과</th><th>설명</th></tr>
      <tr><td><code>printf("%10d", 123);</code></td><td>[&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;123]</td><td>폭은 10, 우측 정렬</td></tr>
      <tr><td><code>printf("%-10d", 123);</code></td><td>[123&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;]</td><td>폭은 10, 좌측 정렬</td></tr>
      <tr><td><code>printf("%10d", -123);</code></td><td>[&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;-123]</td><td>폭은 10, 우측 정렬</td></tr>
      <tr><td><code>printf("%-10d", -123);</code></td><td>[-123&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;]</td><td>폭은 10, 좌측 정렬</td></tr>
      <tr><td><code>printf("%10s", "abc");</code></td><td>[&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;abc]</td><td>폭은 10, 우측 정렬</td></tr>
      <tr><td><code>printf("%-10s", "abc");</code></td><td>[abc&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;]</td><td>폭은 10, 좌측 정렬</td></tr></table>`},
    {t:"table", h:`<table><tr><th>출력 문장</th><th>출력 결과</th><th>설명</th></tr>
      <tr><td><code>printf("%f", 1.23456789);</code></td><td>1.234568</td><td>소수점 이하 6자리</td></tr>
      <tr><td><code>printf("%10.3f", 1.23456789);</code></td><td>[&nbsp;&nbsp;&nbsp;&nbsp;1.235]</td><td>소수점 이하 3자리</td></tr>
      <tr><td><code>printf("%-10.3f", 1.23456789);</code></td><td>[1.235&nbsp;&nbsp;&nbsp;&nbsp;]</td><td>좌측 정렬</td></tr>
      <tr><td><code>printf("%.3f", 1.23456789);</code></td><td>1.235</td><td>소수점 이하 3자리</td></tr></table>`},
    {t:"code", cap:"필드폭과 정밀도", s:R`#include <stdio.h>

int main(void)
{
    printf("[%10d]\n", 123);        // 폭 10, 우측 정렬
    printf("[%-10d]\n", 123);       // 폭 10, 좌측 정렬
    printf("[%10d]\n", -123);
    printf("[%-10d]\n", -123);
    printf("[%10s]\n", "abc");      // 문자열도 같다
    printf("[%-10s]\n", "abc");

    printf("[%f]\n", 1.23456789);       // 소수점 이하 6자리
    printf("[%10.3f]\n", 1.23456789);   // 폭 10, 소수점 이하 3자리
    printf("[%-10.3f]\n", 1.23456789);  // 좌측 정렬
    printf("[%.3f]\n", 1.23456789);     // 폭 생략, 정밀도만

    return 0;
}`,
     note:"대괄호로 감싸 칸의 경계를 눈으로 확인한다. 정밀도 3이면 1.23456789가 <b>반올림</b>되어 1.235가 된다. 문자열도 같은 규칙이어서 <code>%10s</code>는 오른쪽으로 붙고 <code>%-10s</code>는 왼쪽으로 붙는다."},
    {t:"out", h:"[       123]\n[123       ]\n[      -123]\n[-123      ]\n[       abc]\n[abc       ]\n[1.234568]\n[     1.235]\n[1.235     ]\n[1.235]"},
    {t:"table", h:`<table><tr><th>형식 지정자</th><th>설명</th><th>출력 예</th></tr>
      <tr><td><code>%d</code></td><td>부호 있는 10진수 형식으로 출력</td><td>255</td></tr>
      <tr><td><code>%i</code></td><td>부호 있는 10진수 형식으로 출력</td><td>255</td></tr>
      <tr><td><code>%u</code></td><td>부호 없는 10진수 형식으로 출력</td><td>255</td></tr>
      <tr><td><code>%o</code></td><td>부호 없는 8진수 형식으로 출력</td><td>377</td></tr>
      <tr><td><code>%x</code></td><td>부호 없는 16진수 형식으로 출력, 소문자로 표기</td><td>fe</td></tr>
      <tr><td><code>%X</code></td><td>부호 없는 16진수 형식으로 출력, 대문자로 표기</td><td>FE</td></tr>
      <tr><td><code>%f</code></td><td>소수점 고정 표기 형식으로 출력</td><td>123.456</td></tr>
      <tr><td><code>%e</code></td><td>지수 표기 형식으로 출력, 지수 부분을 e로 표시</td><td>1.23456e+2</td></tr>
      <tr><td><code>%E</code></td><td>지수 표기 형식으로 출력, 지수 부분을 E로 표시</td><td>1.23456E+2</td></tr>
      <tr><td><code>%g</code></td><td>%e 형식과 %f 형식 중 더 짧은 형식으로 출력</td><td>123.456</td></tr>
      <tr><td><code>%G</code></td><td>%E 형식과 %f 형식 중 더 짧은 형식으로 출력</td><td>123.456</td></tr>
      <tr><td><code>%p</code></td><td>포인터 형식으로 출력</td><td>0027FDD0</td></tr></table>`},
    {t:"code", cap:"형식 지정자와 지수 표기", s:R`#include <stdio.h>

int main(void)
{
    printf("%d %i %u %o\n", 255, 255, 255u, 255);   // 10진수, 8진수
    printf("%x %X\n", 255, 255);                    // 16진수 소문자, 대문자
    printf("%f\n", 123.456);                        // 소수점 고정
    printf("%e\n", 123.456);                        // 지수 표기
    printf("%E\n", 123.456);
    printf("%g %G\n", 123.456, 123.456);            // 더 짧은 쪽

    printf("%f\n", 1.23456789);
    printf("%e\n", 1.23456789);
    printf("%10.3e\n", 1.23456789);
    printf("%-10.3e|\n", 1.23456789);

    return 0;
}`,
     note:"255를 <code>%o</code>로 찍으면 377이고 <code>%x</code>로 찍으면 ff다. 실수는 <code>%f</code>가 고정 소수점, <code>%e</code>가 지수 표기이고 <code>%g</code>는 둘 중 짧은 쪽을 고른다. 마지막 두 줄은 <code>%10.3e</code>(폭 10, 오른쪽 정렬)와 <code>%-10.3e</code>(왼쪽 정렬)의 차이를 보인다. 지수 표기에서도 정밀도는 소수점 이하 자리 수다."},
    {t:"out", h:"255 255 255 377\nff FF\n123.456000\n1.234560e+02\n1.234560E+02\n123.456 123.456\n1.234568\n1.234568e+00\n 1.235e+00\n1.235e+00 |"},
    {t:"warn", h:"정밀도를 생략하면 실수는 소수점 이하 <b>6자리</b>로 출력된다. 값이 필드폭보다 길어도 잘리지 않고 전부 출력된다. 정렬을 지정하지 않으면 오른쪽 정렬이다."},
    {t:"key", h:"정수를 폭 6으로 출력하는 형식은 <code>%6d</code>, 실수를 폭 10에 소수점 이하 6자리로 출력하는 형식은 <code>%10.6f</code>, 왼쪽 정렬 플래그는 <code>-</code>, 부호 없는 8진수 10진수 16진수 형식은 <code>%o</code>, <code>%u</code>, <code>%x</code>다."}
  ]},
  { id:"c14-3", title:"scanf 입력 형식", en:"scanf format",
    blocks:[
    {t:"p", h:"<code>scanf()</code>는 키보드에서 들어온 <b>문자열 형태의 입력</b>을 사용자가 원하는 형식으로 변환해 변수에 저장한다. 예를 들어 키보드에서 문자 <code>'3'</code>, <code>'2'</code>, <code>'1'</code>이 들어오면 <code>scanf(\"%d\", &i);</code>가 정수 123으로 바꿔 <code>i</code>에 넣는다."},
    {t:"p", h:"<code>%d</code> 사이에 숫자를 넣으면 그 글자 수만큼만 읽는 <b>필드 지정</b>이 된다."},
    {t:"code", cap:"필드로 지정하여 읽기", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int a, b;

    printf("5개의 숫자로 이루어진 정수를 입력하시오: ");
    scanf("%3d%3d", &a, &b);        // 3글자씩 나누어 읽기
    printf("입력된 정수는 %d, %d\n", a, b);

    return 0;
}`,
     note:"<code>%3d%3d</code>는 입력에서 3글자를 읽어 a에, 이어서 3글자를 읽어 b에 넣는다. 공백 없이 붙여 입력한 123456이 123과 456으로 나뉜다."},
    {t:"out", h:"5개의 숫자로 이루어진 정수를 입력하시오: 123456\n입력된 정수는 123, 456"},
    {t:"code", cap:"8진수, 16진수 입력", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int d, o, x;

    scanf("%d %o %x", &d, &o, &x);  // 10진수, 8진수, 16진수
    printf("d=%d o=%d x=%d\n", d, o, x);

    return 0;
}`,
     note:"<code>%o</code>는 8진수로, <code>%x</code>는 16진수로 읽는다. 세 번 모두 10을 입력하면 d는 10, o는 8진수 10이므로 8, x는 16진수 10이므로 16이 된다. 여러 값을 입력할 때 scanf는 <b>공백 문자</b>(스페이스, 탭, 줄바꿈)로 각각의 입력을 분리한다."},
    {t:"out", h:"10\n10\n10\nd=10 o=8 x=16"},
    {t:"table", h:`<table><tr><th>분류</th><th>형식 지정자</th><th>설명</th></tr>
      <tr><td>문자형</td><td><code>%c</code></td><td>char형으로 입력받음</td></tr>
      <tr><td></td><td><code>%s</code></td><td>공백 문자가 아닌 문자부터 공백 문자가 나올 때까지를 문자열로 변환하여 입력받음</td></tr>
      <tr><td></td><td><code>%[abc]</code></td><td>대괄호 안에 있는 문자 a, b, c로만 이루어진 문자열을 읽어 들인다</td></tr>
      <tr><td></td><td><code>%[^abc]</code></td><td>대괄호 안에 있는 문자 a, b, c만을 제외하고 다른 문자들로 이루어진 문자열을 읽어 들인다</td></tr>
      <tr><td></td><td><code>%[0-9]</code></td><td>0에서 9까지의 범위에 있는 문자들로 이루어진 문자열을 읽어 들인다</td></tr></table>`},
    {t:"p", h:"<code>%c</code>는 공백도 하나의 문자로 읽는다. 입력이 <code>x y</code>일 때 두 형식의 결과가 다르다."},
    {t:"table", h:`<table><tr><th>scanf 형식</th><th>x와 y 사이 공백</th><th>ca, cb에 저장되는 값</th></tr>
      <tr><td><code>scanf("%c %c", &ca, &cb);</code></td><td>형식의 공백이 입력의 공백을 건너뜀</td><td>x, y</td></tr>
      <tr><td><code>scanf("%c%c", &ca, &cb);</code></td><td>공백이 그대로 다음 %c에 읽힘</td><td>x, 공백</td></tr></table>`},
    {t:"code", cap:"문자와 문자열 읽기", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    char c;
    char s[80], t[80];

    printf("스페이스로 분리된 문자열을 입력하시오:");
    scanf("%s%c%s", s, &c, t);

    printf("입력된 첫번째 문자열=%s\n", s);
    printf("입력된 문자=%c\n", c);
    printf("입력된 두번째 문자열=%s\n", t);

    return 0;
}`,
     note:"<code>%s</code>가 Hello까지 읽고 멈추면 공백이 입력에 남는다. 가운데 <code>%c</code>가 그 공백 하나를 읽으므로 c에는 공백 문자가 들어가 출력에는 아무것도 안 보이는 것처럼 나온다. 마지막 <code>%s</code>는 앞의 공백을 건너뛰고 World를 읽는다."},
    {t:"out", h:"스페이스로 분리된 문자열을 입력하시오:Hello World\n입력된 첫번째 문자열=Hello\n입력된 문자= \n입력된 두번째 문자열=World"},
    {t:"code", cap:"문자 집합으로 읽기", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    char s[80];

    printf("문자열을 입력하시오:");
    scanf("%[abc]", s);             // a, b, c만 읽기
    printf("입력된 문자열=%s\n", s);

    return 0;
}`,
     note:"<code>%[abc]</code>는 a, b, c 중 하나인 동안만 읽고 그 밖의 글자를 만나면 멈춘다. abcdef에서 d를 만나 멈추므로 abc만 저장된다."},
    {t:"out", h:"문자열을 입력하시오:abcdef\n입력된 문자열=abc"},
    {t:"code", cap:"반환값 이용", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int x, y, z;

    if (scanf("%d%d%d", &x, &y, &z) == 3)   // 반환값은 읽은 항목 수
        printf("정수들의 합은 %d\n", x + y + z);
    else
        printf("입력값이 올바르지 않습니다.\n");

    return 0;
}`,
     note:"<code>scanf()</code>는 <b>정상적으로 읽은 항목의 개수</b>를 반환한다. 정수 3개를 요구했으므로 반환값이 3이면 성공이다. 숫자가 아닌 입력이면 3보다 작은 값이 반환되어 else 쪽이 실행된다."},
    {t:"out", h:"10 20 30\n정수들의 합은 60"},
    {t:"out", h:"a b c\n입력값이 올바르지 않습니다."}
  ]},
  { id:"c14-4", title:"scanf 사용 시 주의점", en:"scanf cautions",
    blocks:[
    {t:"table", h:`<table><tr><th>자료형</th><th>scanf 형식 지정자</th></tr>
      <tr><td><code>int</code></td><td><code>%d</code></td></tr>
      <tr><td><code>float</code></td><td><code>%f</code></td></tr>
      <tr><td><code>double</code></td><td><code>%lf</code></td></tr>
      <tr><td><code>char</code></td><td><code>%c</code></td></tr>
      <tr><td>문자열(char 배열)</td><td><code>%s</code></td></tr></table>`},
    {t:"warn", h:"<code>printf()</code>에서는 float와 double 모두 <code>%f</code>를 쓰지만 <code>scanf()</code>에서 double 값을 입력받을 때는 <code>%lf</code>를 써야 한다."},
    {t:"warn", h:"<b>변수의 주소</b>를 전달해야 한다. <code>int i; scanf(\"%d\", i);</code>는 오류다. <code>scanf(\"%d\", &i);</code>처럼 <code>&</code>를 붙인다."},
    {t:"warn", h:"배열의 이름은 배열을 가리키는 포인터다. <code>char str[80];</code>이면 <code>scanf(\"%s\", str);</code>이 올바르고 <code>scanf(\"%s\", &str);</code>은 오류다."},
    {t:"warn", h:"<b>충분한 공간</b>을 확보해야 한다. <code>char str[80];</code>에 <code>scanf(\"%s\", str);</code>로 입력받을 때 입력된 문자 수가 79를 넘으면 치명적인 오류가 생긴다. 글자 수를 제한하려면 <code>scanf(\"%79s\", str);</code>처럼 필드 폭을 준다."},
    {t:"warn", h:"<code>scanf()</code>의 형식 문자열 끝에 줄바꿈 문자 <code>'\\n'</code>을 쓰면 안 된다. 형식 문자열의 공백 문자는 입력의 공백을 모두 건너뛰며 다음 문자가 입력될 때까지 기다리므로 <code>scanf(\"%d\\n\", &i);</code>는 사용자가 값을 하나 더 입력해야 끝난다."},
    {t:"key", h:"<code>scanf()</code>가 입력을 분리하는 기준은 공백 문자이고 double은 <code>%lf</code>로 읽는다. 변수에는 <code>&</code>를 붙이고 배열 이름에는 붙이지 않는다."}
  ]},
  { id:"c14-5", title:"파일의 개념", en:"file, text file, binary file",
    blocks:[
    {t:"p", h:"변수, 배열, 구조체는 모두 메모리에 만들어져서 전원이 꺼지면 사라진다. 데이터를 하드 디스크에 <b>파일</b> 형태로 저장하면 전원이 꺼져도 보존된다."},
    {t:"p", h:"C에서 파일은 <b>일련의 연속된 바이트</b>다. 파일 데이터는 결국 모두 바이트로 바뀌어 저장되고 파일에는 시작과 끝, 그리고 읽고 쓰는 현재 위치가 있다. 파일에 4개의 바이트 0x36, 0x34, 0x31, 0x00이 들어 있으면 이것을 int형 정수 하나로도, float형 실수 하나로도, 문자 4개로도 해석할 수 있다. 어떻게 해석할지는 읽는 프로그램이 정한다."},
    {t:"table", h:`<table><tr><th>구분</th><th>텍스트 파일(text file)</th><th>이진 파일(binary file)</th></tr>
      <tr><td>내용</td><td>사람이 읽을 수 있는 텍스트가 들어 있는 파일</td><td>사람이 읽을 수는 없으나 컴퓨터는 읽을 수 있는 파일</td></tr>
      <tr><td>저장 방식</td><td>아스키 코드를 이용하여 저장</td><td>이진 데이터가 직접 저장되어 있음. 문자열로 변환하지 않고 입출력</td></tr>
      <tr><td>구성</td><td>연속적인 라인들로 구성</td><td>라인들로 분리되지 않음</td></tr>
      <tr><td>판독</td><td>메모장 등 아무 편집기로 읽음</td><td>특정 프로그램에 의해서만 판독 가능</td></tr>
      <tr><td>예</td><td>C 프로그램 소스 파일, 메모장 파일</td><td>C 프로그램 실행 파일, 사운드 파일, 이미지 파일</td></tr></table>`},
    {t:"p", h:"텍스트 파일에서 한 줄이 끝났다는 표시는 운영체제마다 다르다. C 프로그램 안에서는 어디서나 <code>'\\n'</code> 하나로 쓰면 된다."},
    {t:"table", h:`<table><tr><th>운영체제</th><th>줄바꿈 표시</th><th>WORLD 한 줄이 저장될 때</th></tr>
      <tr><td>윈도우, MS-DOS</td><td><code>'\\r'</code> + <code>'\\n'</code></td><td>'W' 'O' 'R' 'L' 'D' '\\r' '\\n'</td></tr>
      <tr><td>유닉스</td><td><code>'\\n'</code></td><td>'W' 'O' 'R' 'L' 'D' '\\n'</td></tr>
      <tr><td>매킨토시</td><td><code>'\\r'</code></td><td>'W' 'O' 'R' 'L' 'D' '\\r'</td></tr></table>`},
    {t:"p", h:"파일을 다룰 때는 반드시 다음 순서를 지켜야 한다. ① <b>파일 열기</b> ② 파일 읽기와 쓰기 ③ <b>파일 닫기</b>. 디스크 파일은 <code>FILE</code> 구조체로 접근하고 이 구조체를 가리키는 포인터를 <b>파일 포인터(file pointer)</b>라 한다."},
    {t:"key", h:"파일 처리는 열기, 읽고 쓰기, 닫기 순서다. 파일을 열면 <code>FILE *</code> 파일 포인터를 얻고 이후 모든 입출력 함수에 이 포인터를 넘긴다."}
  ]},
  { id:"c14-6", title:"파일 열기와 닫기", en:"fopen, fclose, remove",
    blocks:[
    {t:"p", h:"파일 열기는 <code>FILE *fp; fp = fopen(\"test.txt\", \"w\");</code> 형태다. 첫 번째 인수가 <b>파일 이름</b>, 두 번째 인수가 <b>파일 모드</b>이고 반환값은 열린 파일을 가리키는 <code>FILE</code> 포인터다."},
    {t:"table", h:`<table><tr><th>모드</th><th>설명</th></tr>
      <tr><td><code>"r"</code></td><td>읽기 모드로 파일을 연다. 만약 파일이 존재하지 않으면 오류가 발생한다</td></tr>
      <tr><td><code>"w"</code></td><td>쓰기 모드로 새로운 파일을 생성한다. 파일이 이미 존재하면 기존의 내용이 지워진다</td></tr>
      <tr><td><code>"a"</code></td><td>추가 모드로 파일을 연다. 만약 기존의 파일이 있으면 데이터가 파일의 끝에 추가된다. 파일이 없으면 새로운 파일을 만든다</td></tr>
      <tr><td><code>"r+"</code></td><td>읽기 모드로 파일을 연다. 쓰기 모드로 전환할 수 있다. 파일이 반드시 존재하여야 한다</td></tr>
      <tr><td><code>"w+"</code></td><td>쓰기 모드로 새로운 파일을 생성한다. 읽기 모드로 전환할 수 있다. 파일이 이미 존재하면 기존의 내용이 지워진다</td></tr>
      <tr><td><code>"a+"</code></td><td>추가 모드로 파일을 연다. 읽기 모드로 전환할 수 있다. 데이터를 추가하면 EOF 마커를 추가된 데이터의 뒤로 이동한다. 파일이 없으면 새로운 파일을 만든다</td></tr>
      <tr><td><code>"t"</code></td><td>텍스트 파일 모드로 파일을 연다</td></tr>
      <tr><td><code>"b"</code></td><td>이진 파일 모드로 파일을 연다</td></tr></table>`},
    {t:"table", h:`<table><tr><th>기본 모드</th><th>동작</th></tr>
      <tr><td><code>"r"</code></td><td>파일의 처음부터 읽는다</td></tr>
      <tr><td><code>"w"</code></td><td>파일의 처음부터 쓴다. 파일이 존재하면 기존의 내용이 지워진다</td></tr>
      <tr><td><code>"a"</code></td><td>파일의 끝에 쓴다. 파일이 없으면 생성된다</td></tr></table>`},
    {t:"warn", h:"기본적인 파일 모드에 <code>\"t\"</code>나 <code>\"b\"</code>를 붙일 수 있다. <code>\"a\"</code>와 <code>\"a+\"</code>는 <b>추가 모드(append mode)</b>라 하며 모든 쓰기 동작이 파일의 끝에서 일어나므로 기존 데이터는 절대 지워지지 않는다."},
    {t:"warn", h:"<code>\"r+\"</code>, <code>\"w+\"</code>, <code>\"a+\"</code>는 읽기와 쓰기가 모두 가능한 <b>수정 모드(update mode)</b>다. 읽기에서 쓰기로, 또는 쓰기에서 읽기로 바꾸려면 반드시 <code>fflush()</code>, <code>fsetpos()</code>, <code>fseek()</code>, <code>rewind()</code> 중 하나를 호출해야 한다."},
    {t:"code", cap:"파일 열기", s:R`#include <stdio.h>

int main(void)
{
    FILE *fp = NULL;

    fp = fopen("sample.txt", "w");      // 쓰기 모드로 열기
    if (fp == NULL)
        printf("파일 열기 실패\n");
    else
        printf("파일 열기 성공\n");

    fclose(fp);                         // 파일 닫기
    return 0;
}`,
     note:"<code>fopen()</code>은 파일을 열지 못하면 <b>NULL</b>을 반환하므로 fp가 NULL인지 반드시 검사한다. 쓰기 모드 <code>\"w\"</code>는 파일이 없으면 만들어 주기 때문에 성공 메시지가 나온다. 사용이 끝난 파일은 <code>fclose(fp)</code>로 닫는다. 슬라이드 예제는 학습용이라 실패해도 fclose를 호출하지만 실제 프로그램에서는 NULL일 때 fclose를 호출하면 안 된다."},
    {t:"out", h:"파일 열기 성공"},
    {t:"warn", h:"<code>fopen()</code> 뒤에는 반드시 <code>fp == NULL</code>을 검사하고 쓴 뒤에는 <code>fclose()</code>로 닫는다. 닫지 않으면 버퍼에 남은 데이터가 디스크에 안 써지거나 파일을 더 열 수 없게 될 수 있다. <code>\"r\"</code>로 없는 파일을 열면 NULL이 반환된다."},
    {t:"p", h:"파일 닫기는 <code>fclose(fp);</code> 형태이고 인수는 닫을 파일의 <code>FILE</code> 포인터다. 파일을 지울 때는 <code>remove()</code>를 쓴다."},
    {t:"code", cap:"파일 삭제", s:R`#include <stdio.h>

int main(void)
{
    if (remove("sample.txt") == -1)     // 파일 삭제
        printf("sample.txt를 삭제할 수 없습니다.\n");
    else
        printf("sample.txt를 삭제하였습니다.\n");

    return 0;
}`,
     note:"<code>remove()</code>는 파일 이름을 받아 파일을 삭제하고 실패하면 0이 아닌 값을 반환한다. 슬라이드는 -1과 비교했다. 앞 예제가 만든 sample.txt가 있으면 삭제에 성공하고 파일이 없으면 두 번째 문장이 나온다."},
    {t:"out", h:"sample.txt를 삭제하였습니다."},
    {t:"table", h:`<table><tr><th>함수</th><th>설명</th></tr>
      <tr><td><code>int feof(FILE *stream)</code></td><td>파일의 끝이 도달되면 true를 반환한다</td></tr>
      <tr><td><code>int rename(const char *oldname, const char *newname)</code></td><td>파일의 이름을 변경한다</td></tr>
      <tr><td><code>FILE *tmpfile()</code></td><td>임시 파일을 생성하여 반환한다</td></tr>
      <tr><td><code>int ferror(FILE *stream)</code></td><td>스트림의 오류 상태를 반환한다. 오류가 발생하면 true가 반환된다</td></tr></table>`}
  ]},
  { id:"c14-7", title:"문자와 문자열 단위 입출력", en:"fgetc, fputc, fgets, fputs",
    blocks:[
    {t:"p", h:"파일 입출력 함수는 크게 <b>텍스트 입출력 함수</b>와 <b>이진 데이터 입출력 함수</b>로 나눌 수 있다."},
    {t:"table", h:`<table><tr><th>종류</th><th>입력 함수</th><th>출력 함수</th></tr>
      <tr><td>문자 단위</td><td><code>int fgetc(FILE *fp)</code></td><td><code>int fputc(int c, FILE *fp)</code></td></tr>
      <tr><td>문자열 단위</td><td><code>char *fgets(char *buf, int n, FILE *fp)</code></td><td><code>int fputs(const char *buf, FILE *fp)</code></td></tr>
      <tr><td>서식화된 입출력</td><td><code>int fscanf(FILE *fp, ...)</code></td><td><code>int fprintf(FILE *fp, ...)</code></td></tr>
      <tr><td>이진 데이터</td><td><code>size_t fread(void *buffer, size_t size, size_t count, FILE *fp)</code></td><td><code>size_t fwrite(const void *buffer, size_t size, size_t count, FILE *fp)</code></td></tr></table>`},
    {t:"code", cap:"문자 단위 출력", s:R`#include <stdio.h>

int main(void)
{
    FILE *fp = NULL;

    fp = fopen("sample.txt", "w");
    if (fp == NULL)
        printf("파일 열기 실패\n");
    else
        printf("파일 열기 성공\n");

    fputc('a', fp);                     // 문자 쓰기
    fputc('b', fp);
    fputc('c', fp);
    fclose(fp);
    return 0;
}`,
     note:"<code>fputc('a', fp)</code>는 문자 하나를 파일에 쓴다. 세 번 호출했으므로 sample.txt에는 <b>abc</b>가 저장된다. 쓰기 모드로 열었기 때문에 이전 내용이 있었다면 지워진다."},
    {t:"out", h:"파일 열기 성공"},
    {t:"ex", h:"sample.txt 내용: abc"},
    {t:"code", cap:"문자 단위 입력", s:R`#include <stdio.h>

int main(void)
{
    FILE *fp = NULL;
    int c;                              // EOF(-1)를 담으려고 int

    fp = fopen("sample.txt", "r");
    if (fp == NULL)
        printf("파일 열기 실패\n");
    else
        printf("파일 열기 성공\n");

    while ((c = fgetc(fp)) != EOF)      // 한 문자 읽기
        putchar(c);

    fclose(fp);
    return 0;
}`,
     note:"<code>fgetc()</code>는 한 문자를 읽고 파일 끝에 닿으면 <b>EOF</b>를 반환한다. EOF는 -1이라서 <code>char</code>가 아니라 <code>int</code> 변수 c에 받는다. 조건식 안에서 읽기와 비교를 한 번에 하고 읽은 문자는 <code>putchar()</code>로 화면에 출력한다."},
    {t:"out", h:"파일 열기 성공\nabc"},
    {t:"warn", h:"<code>fgetc()</code>의 반환형은 <code>int</code>다. 읽은 값을 <code>char</code>에 담으면 EOF와 실제 문자를 구별하지 못할 수 있다. 끝 판정은 <code>(c = fgetc(fp)) != EOF</code>로 한다."},
    {t:"p", h:"문자열 단위 함수는 <code>char *fgets(char *s, int n, FILE *fp);</code>와 <code>int fputs(char *s, FILE *fp);</code>다. <code>fgets()</code>의 s는 읽은 문자열을 저장할 곳이고 n은 최대 개수다. 한 줄을 읽어 s에 저장하되 줄바꿈 문자를 포함하고 끝에 널 문자를 붙이며 파일 끝이나 오류이면 NULL을 반환한다."},
    {t:"code", cap:"문자열 단위 입출력으로 파일 복사", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    FILE *fp1, *fp2;
    char file1[100], file2[100];
    char buffer[100];

    printf("원본 파일 이름: ");
    scanf("%s", file1);
    printf("복사 파일 이름: ");
    scanf("%s", file2);

    // 첫번째 파일을 읽기 모드로 연다
    if ((fp1 = fopen(file1, "r")) == NULL)
    {
        fprintf(stderr, "원본 파일 %s을 열 수 없습니다.\n", file1);
        exit(1);
    }

    // 두번째 파일을 쓰기 모드로 연다
    if ((fp2 = fopen(file2, "w")) == NULL)
    {
        fprintf(stderr, "복사 파일 %s을 열 수 없습니다.\n", file2);
        exit(1);
    }

    // 첫번째 파일을 두번째 파일로 복사한다
    while (fgets(buffer, 100, fp1) != NULL)
        fputs(buffer, fp2);

    fclose(fp1);
    fclose(fp2);
    return 0;
}`,
     note:"원본은 <code>\"r\"</code>로 열고 복사본은 <code>\"w\"</code>로 열어 <code>fgets()</code>가 한 줄씩 읽는 대로 <code>fputs()</code>가 쓴다. fgets가 NULL을 반환하면 원본의 끝이므로 반복이 끝난다. 파일을 못 열면 오류 메시지를 stderr로 내보내고 <code>exit(1)</code>로 종료한다. 그래서 <code>stdlib.h</code>가 필요하다."},
    {t:"out", h:"원본 파일 이름: a.txt\n복사 파일 이름: b.txt"},
    {t:"warn", h:"원본과 복사본에 같은 이름을 주면 복사본을 쓰기 모드로 여는 순간 원본 내용이 지워진다. 쓰기 모드 <code>\"w\"</code>는 기존 내용을 지운다는 점을 항상 기억한다."}
  ]},
  { id:"c14-8", title:"Lab 텍스트 파일 탐색과 대문자 변환", en:"strstr, toupper",
    blocks:[
    {t:"p", h:"텍스트 파일에서 특정 단어가 들어 있는 줄을 찾는 프로그램이다. 입력 파일 proverbs.txt의 7, 8, 14번째 줄에 man이 들어 있다면 그 줄 번호를 출력한다."},
    {t:"code", cap:"파일에서 단어 탐색", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void)
{
    FILE *fp;
    char fname[128];
    char buffer[256];
    char word[256];
    int line_num = 0;

    printf("입력 파일 이름을 입력하시오: ");
    scanf("%s", fname);

    printf("탐색할 단어를 입력하시오: ");
    scanf("%s", word);

    // 파일을 읽기 모드로 연다
    if ((fp = fopen(fname, "r")) == NULL)
    {
        fprintf(stderr, "파일 %s을 열 수 없습니다.\n", fname);
        exit(1);
    }

    while (fgets(buffer, 256, fp))      // 한 줄씩 읽기
    {
        line_num++;
        if (strstr(buffer, word))       // 줄 안에서 단어 찾기
        {
            printf("%s: %d 단어 %s이 발견되었습니다.\n", fname, line_num, word);
        }
    }

    fclose(fp);
    return 0;
}`,
     note:"<code>fgets()</code>로 한 줄씩 읽으면서 <code>line_num</code>을 1씩 올려 줄 번호를 센다. <code>strstr(buffer, word)</code>는 buffer 안에서 word가 처음 나타나는 위치를 반환하고 없으면 NULL이므로 if 조건으로 쓴다. <code>string.h</code>가 필요하다. 슬라이드는 <code>#pragma warning(disable : 4996)</code>로 scanf 경고를 껐는데 이 노트는 다른 장과 같이 <code>_CRT_SECURE_NO_WARNINGS</code>를 쓰고 exit를 위해 <code>stdlib.h</code>도 넣었다."},
    {t:"out", h:"입력 파일 이름을 입력하시오: proverbs.txt\n탐색할 단어를 입력하시오: man\nproverbs.txt: 7 단어 man이 발견되었습니다.\nproverbs.txt: 8 단어 man이 발견되었습니다.\nproverbs.txt: 14 단어 man이 발견되었습니다."},
    {t:"warn", h:"<code>strstr()</code>는 부분 문자열을 찾으므로 man을 찾으면 woman이나 human이 든 줄도 나온다. 대소문자도 구분한다."},
    {t:"p", h:"연습 문제는 텍스트 파일의 모든 문자를 대문자로 바꿔 새 파일에 저장하는 것이다. 파일 복사 예제에서 while 안이 비어 있는 상태로 주어졌고 아래는 그 안을 채운 완성본이다."},
    {t:"code", cap:"대문자로 바꿔 복사", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <stdlib.h>
#include <ctype.h>

int main(void)
{
    FILE *fp1, *fp2;
    char file1[100], file2[100];
    char buffer[100];
    int i;

    printf("원본 파일 이름: ");
    scanf("%s", file1);
    printf("복사 파일 이름: ");
    scanf("%s", file2);

    // 첫번째 파일을 읽기 모드로 연다
    if ((fp1 = fopen(file1, "r")) == NULL)
    {
        fprintf(stderr, "원본 파일 %s을 열 수 없습니다.\n", file1);
        exit(1);
    }

    // 두번째 파일을 쓰기 모드로 연다
    if ((fp2 = fopen(file2, "w")) == NULL)
    {
        fprintf(stderr, "복사 파일 %s을 열 수 없습니다.\n", file2);
        exit(1);
    }

    // 첫번째 파일을 두번째 파일로 복사한다 (대문자로 바꿔서)
    while (fgets(buffer, 100, fp1) != NULL)
    {
        for (i = 0; buffer[i] != 0; i++)
            buffer[i] = toupper(buffer[i]);     // 한 글자씩 대문자로
        fputs(buffer, fp2);
    }

    fclose(fp1);
    fclose(fp2);
    return 0;
}`,
     note:"한 줄을 읽은 뒤 널 문자를 만날 때까지 글자마다 <code>toupper()</code>로 대문자로 바꾸고 바꾼 줄을 <code>fputs()</code>로 쓴다. <code>toupper()</code>는 <code>ctype.h</code>에 있다. 영문자가 아닌 글자는 그대로 둔다."},
    {t:"out", h:"원본 파일 이름: src.txt\n복사 파일 이름: up.txt"},
    {t:"ex", h:"src.txt: hello World 123 / second line\nup.txt: HELLO WORLD 123 / SECOND LINE"}
  ]},
  { id:"c14-9", title:"형식화된 입출력", en:"fprintf, fscanf",
    blocks:[
    {t:"p", h:"텍스트 파일에 정수나 실수를 문자열로 바꿔 저장할 때는 <code>fprintf()</code>를, 텍스트 파일에서 정수나 실수를 읽을 때는 <code>fscanf()</code>를 쓴다. 파일 포인터를 첫 인수로 받는다는 점만 <code>printf()</code>, <code>scanf()</code>와 다르다."},
    {t:"ex", h:"int fprintf( FILE *fp, const char *format, ...);\nint fscanf( FILE *fp, const char *format, ...);"},
    {t:"code", cap:"성적 파일 저장과 평균", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    FILE *fp;
    char fname[100];
    int number, count = 0;
    char name[20];
    float score, total = 0.0;

    printf("성적 파일 이름을 입력하시오: ");
    scanf("%s", fname);

    // 성적 파일을 쓰기 모드로 연다
    if ((fp = fopen(fname, "w")) == NULL)
    {
        fprintf(stderr, "성적 파일 %s을 열 수 없습니다.\n", fname);
        exit(1);
    }

    // 사용자로부터 학번, 이름, 성적을 입력받아서 파일에 저장한다
    while (1)
    {
        printf("학번, 이름, 성적을 입력하시오: (음수이면 종료)");
        scanf("%d", &number);
        if (number < 0) break;
        scanf("%s %f", name, &score);
        fprintf(fp, " %d %s %f", number, name, score);
    }
    fclose(fp);

    // 성적 파일을 읽기 모드로 연다
    if ((fp = fopen(fname, "r")) == NULL)
    {
        fprintf(stderr, "성적 파일 %s을 열 수 없습니다.\n", fname);
        exit(1);
    }

    // 파일에서 성적을 읽어서 평균을 구한다
    while (!feof(fp))
    {
        fscanf(fp, "%d %s %f", &number, name, &score);
        total += score;
        count++;
    }
    printf("평균 = %f\n", total / count);
    fclose(fp);
    return 0;
}`,
     note:"프로그램은 ① 성적 파일을 쓰기 모드로 열어 학번, 이름, 성적을 <code>fprintf()</code>로 저장하고 ② 닫았다가 읽기 모드로 다시 열어 ③ <code>fscanf()</code>로 한 명씩 읽어 평균을 구한다. 학번이 음수면 입력을 끝낸다. 파일에는 사람이 읽을 수 있는 문자열로 저장되므로 점수 10.0은 <code>10.000000</code>이라는 문자 10개로 기록된다. 슬라이드는 <code>break</code> 뒤의 세미콜론이 빠져 있었고 이 코드에서 보충했다."},
    {t:"out", h:"성적 파일 이름을 입력하시오: scores.txt\n학번, 이름, 성적을 입력하시오: (음수이면 종료)1 KIM 10.0\n학번, 이름, 성적을 입력하시오: (음수이면 종료)2 PARK 20.0\n학번, 이름, 성적을 입력하시오: (음수이면 종료)3 LEE 30.0\n학번, 이름, 성적을 입력하시오: (음수이면 종료)-1\n평균 = 20.000000"},
    {t:"ex", h:"scores.txt 내용: \" 1 KIM 10.000000 2 PARK 20.000000 3 LEE 30.000000\""},
    {t:"warn", h:"<code>feof()</code>는 파일 끝을 <b>읽으려고 시도한 뒤에야</b> true가 된다. 위 예제는 파일 끝에 줄바꿈이 없어서 우연히 맞는다. 실험해 보니 성적 3명 뒤에 줄바꿈이 있는 파일에서는 마지막 항목을 한 번 더 처리해 개수가 4, 합이 90이 되었다. 안전한 방법은 <code>while (fscanf(fp, \"%d %s %f\", &number, name, &score) == 3)</code>처럼 반환값으로 읽은 항목 수를 확인하는 것이다."}
  ]},
  { id:"c14-10", title:"이진 파일과 버퍼링", en:"fwrite, fread, buffering",
    blocks:[
    {t:"p", h:"텍스트 파일은 모든 데이터가 아스키 코드로 변환되어 저장되고 이진 파일은 컴퓨터에서 데이터를 표현하는 방식 그대로 저장된다. 이미지 파일은 각 픽셀의 밝기를 2진수로 나타낸 이진 파일의 대표적인 예다."},
    {t:"table", h:`<table><tr><th>저장 방식</th><th>정수 123456을 저장할 때</th><th>바이트 수</th></tr>
      <tr><td>텍스트 파일</td><td>문자 '1' '2' '3' '4' '5' '6'의 아스키 코드 00110001, 00110010, 00110011, 00110100, 00110101, 00110110</td><td>6바이트</td></tr>
      <tr><td>이진 파일</td><td>int의 값 그대로 00000000, 00000001, 11100010, 01000000</td><td>4바이트</td></tr></table>`},
    {t:"table", h:`<table><tr><th>파일 모드</th><th>설명</th></tr>
      <tr><td><code>"rb"</code></td><td>읽기 모드 + 이진 파일 모드</td></tr>
      <tr><td><code>"wb"</code></td><td>쓰기 모드 + 이진 파일 모드</td></tr>
      <tr><td><code>"ab"</code></td><td>추가 모드 + 이진 파일 모드</td></tr>
      <tr><td><code>"rb+"</code></td><td>읽고 쓰기 모드 + 이진 파일 모드</td></tr>
      <tr><td><code>"wb+"</code></td><td>쓰고 읽기 모드 + 이진 파일 모드</td></tr></table>`},
    {t:"p", h:"이진 데이터는 <code>fwrite()</code>와 <code>fread()</code>로 쓰고 읽는다. 인수 네 개의 의미가 같다."},
    {t:"table", h:`<table><tr><th>위치</th><th>의미</th><th>예제의 값</th></tr>
      <tr><td>1번째</td><td>메모리 블록의 주소</td><td><code>buffer</code></td></tr>
      <tr><td>2번째</td><td>항목의 크기</td><td><code>sizeof(int)</code></td></tr>
      <tr><td>3번째</td><td>항목의 개수</td><td><code>SIZE</code></td></tr>
      <tr><td>4번째</td><td>FILE 포인터</td><td><code>fp</code></td></tr></table>`},
    {t:"code", cap:"이진 파일 쓰기", s:R`#include <stdio.h>
#define SIZE 5

int main(void)
{
    int buffer[SIZE] = { 10, 20, 30, 40, 50 };
    FILE *fp = NULL;

    fp = fopen("binary.bin", "wb");             // ① 이진 쓰기 모드
    if (fp == NULL)
    {
        fprintf(stderr, "binary.bin 파일을 열 수 없습니다.");
        return 1;
    }

    fwrite(buffer, sizeof(int), SIZE, fp);      // ② 배열 통째로 쓰기

    fclose(fp);
    return 0;
}`,
     note:"① <code>\"wb\"</code>로 이진 쓰기 모드를 연다. ② <code>fwrite(buffer, sizeof(int), SIZE, fp)</code>는 buffer가 가리키는 메모리에서 int 크기 항목 5개를 통째로 파일에 쓴다. 반복문 없이 배열 전체가 한 번에 저장된다."},
    {t:"ex", h:"binary.bin 내용(16진수 20바이트, 리틀 엔디언 환경)\n0a 00 00 00 14 00 00 00 1e 00 00 00 28 00 00 00 32 00 00 00"},
    {t:"code", cap:"이진 파일 읽기", s:R`#include <stdio.h>
#define SIZE 5

int main(void)
{
    int i;
    int buffer[SIZE];
    FILE *fp = NULL;

    fp = fopen("binary.bin", "rb");             // 이진 읽기 모드
    if (fp == NULL)
    {
        fprintf(stderr, "binary.bin 파일을 열 수 없습니다.");
        return 1;
    }

    fread(buffer, sizeof(int), SIZE, fp);       // 5개 읽기

    for (i = 0; i < SIZE; i++)
        printf("%d ", buffer[i]);

    fclose(fp);
    return 0;
}`,
     note:"<code>\"rb\"</code>로 열어 <code>fread()</code>가 같은 방식으로 int 5개를 배열에 채운다. 쓰기 때와 같은 크기와 개수로 읽어야 원래 값이 복원된다. 파일 내용은 사람이 못 읽지만 프로그램이 정수로 해석해 출력한다."},
    {t:"out", h:"10 20 30 40 50 "},
    {t:"warn", h:"이진 파일에는 반드시 <code>b</code> 모드를 붙인다. 윈도우에서 텍스트 모드 <code>\"w\"</code>로 쓰면 값 10(바이트 0x0A, 줄바꿈 문자)이 0x0D 0x0A로 바뀌어 파일이 달라진다. 이진 파일을 메모장으로 열면 글자가 깨져 보이는 것은 정상이다."},
    {t:"p", h:"<b>버퍼링</b>은 파일 입출력의 임시 저장 장소로 메모리의 블록을 쓰는 방식이다. 디스크 드라이브는 블록 단위 장치라서 블록 단위로 입출력해야 가장 효율이 좋고 1024바이트 블록이 일반적이다. 디스크와 파일 사이에 버퍼가 끼어 있다."},
    {t:"table", h:`<table><tr><th>함수</th><th>설명</th></tr>
      <tr><td><code>fflush(fp);</code></td><td>버퍼의 내용이 디스크 파일에 써진다</td></tr>
      <tr><td><code>setbuf(fp, NULL);</code></td><td>스트림의 버퍼를 직접 지정하는 함수로서 버퍼 자리에 NULL을 써 주면 버퍼를 제거한다</td></tr></table>`},
    {t:"key", h:"<code>fread()</code>와 <code>fwrite()</code>는 성공적으로 처리한 <b>항목의 개수</b>를 반환한다. 이진 파일은 <code>\"rb\"</code>, <code>\"wb\"</code> 같은 모드로 열고 쓴 뒤에는 닫아야 버퍼 내용이 파일에 반영된다."}
  ]},
  { id:"c14-11", title:"Lab 이진 파일 응용", en:"struct file, image copy",
    blocks:[
    {t:"p", h:"학생들의 정보를 이진 파일에 저장하고 다시 읽어서 화면에 출력한다. 구조체 배열을 <code>fwrite()</code> 한 번으로 저장한다."},
    {t:"code", cap:"학생 정보 저장", s:R`#include <stdio.h>
#include <stdlib.h>
#define SIZE 3

struct student {
    int number;         // 학번
    char name[20];      // 이름
    double gpa;         // 평점
};

int main(void)
{
    struct student table[SIZE] = {
        { 1, "Kim", 3.99 },
        { 2, "Min", 2.68 },
        { 3, "Lee", 4.01 }
    };
    struct student s;
    FILE *fp = NULL;
    int i;

    // 이진 파일을 쓰기 모드로 연다
    if ((fp = fopen("student.dat", "wb")) == NULL)
    {
        fprintf(stderr, "출력을 위한 파일을 열 수 없습니다.\n");
        exit(1);
    }

    // 배열을 파일에 저장한다
    fwrite(table, sizeof(struct student), SIZE, fp);
    fclose(fp);

    // 이진 파일을 읽기 모드로 연다
    if ((fp = fopen("student.dat", "rb")) == NULL)
    {
        fprintf(stderr, "입력을 위한 파일을 열 수 없습니다.\n");
        exit(1);
    }

    for (i = 0; i < SIZE; i++)
    {
        fread(&s, sizeof(struct student), 1, fp);   // 구조체 하나씩 읽기
        printf("학번 = %d, 이름 = %s, 평점 = %f\n", s.number, s.name, s.gpa);
    }
    fclose(fp);
    return 0;
}`,
     note:"<code>fwrite(table, sizeof(struct student), SIZE, fp)</code>가 구조체 3개를 한 번에 쓴다. 읽을 때는 <code>fread(&s, sizeof(struct student), 1, fp)</code>를 반복해 구조체 하나씩 읽어 출력한다. 구조체 하나는 int 4바이트, 이름 20바이트, 여백 4바이트, double 8바이트로 32바이트라서 student.dat는 3 x 32 = 96바이트다. 크기는 컴파일러가 알아서 계산하므로 <code>sizeof</code>로 구한다."},
    {t:"out", h:"학번 = 1, 이름 = Kim, 평점 = 3.990000\n학번 = 2, 이름 = Min, 평점 = 2.680000\n학번 = 3, 이름 = Lee, 평점 = 4.010000"},
    {t:"p", h:"이진 파일 복사 프로그램은 이미지 파일을 그대로 복사한다. 슬라이드 힌트는 네 가지다. 읽을 때는 <code>\"rb\"</code>, 쓸 때는 <code>\"wb\"</code>로 연다. 읽기는 <code>fread(buffer, 1, sizeof(buffer), src_file)</code>, 쓰기는 <code>fwrite(buffer, 1, sizeof(buffer), dst_file)</code>를 쓴다. <code>fread()</code>는 성공적으로 읽은 항목의 개수를 반환하므로 0이 반환되면 파일의 끝에 도달한 것이다."},
    {t:"code", cap:"이미지 파일 복사", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    FILE *src_file, *dst_file;
    char filename[100];
    char buffer[1024];
    int r_count;

    printf("이미지 파일 이름: ");
    scanf("%s", filename);

    src_file = fopen(filename, "rb");           // 원본은 이진 읽기
    dst_file = fopen("copy.jpg", "wb");         // 복사본은 이진 쓰기
    if (src_file == NULL || dst_file == NULL)
    {
        fprintf(stderr, "파일 열기 오류\n");
        return 1;
    }

    // 읽은 개수가 0이 될 때까지 1024바이트씩 복사
    while ((r_count = fread(buffer, 1, sizeof(buffer), src_file)) > 0)
    {
        int w_count = fwrite(buffer, 1, r_count, dst_file);
        if (w_count < 0)
        {
            fprintf(stderr, "파일 쓰기 오류\n");
            return 1;
        }
        if (w_count < r_count)
        {
            fprintf(stderr, "미디어 쓰기 오류\n");
            return 1;
        }
    }

    printf("copy.jpg로 이미지 파일이 복사됨\n");
    fclose(src_file);
    fclose(dst_file);
    return 0;
}`,
     note:"항목 크기를 1바이트로 주면 <code>fread()</code>의 반환값이 읽은 <b>바이트 수</b>가 된다. 1024바이트씩 읽어 <code>fwrite(buffer, 1, r_count, dst_file)</code>로 읽은 만큼만 쓴다. 마지막 블록은 1024바이트보다 짧을 수 있어서 <code>sizeof(buffer)</code>가 아니라 <code>r_count</code>를 써야 한다. 쓴 개수가 읽은 개수보다 적으면 디스크 문제로 보고 오류로 처리한다. 5000바이트 파일로 실행해 원본과 복사본이 같은지 확인했다."},
    {t:"out", h:"이미지 파일 이름: dog.jpg\ncopy.jpg로 이미지 파일이 복사됨"},
    {t:"warn", h:"이미지 같은 이진 파일을 <code>\"r\"</code>, <code>\"w\"</code>로 열면 윈도우에서 바이트가 바뀌거나 중간에 읽기가 끊겨 복사본이 깨진다. 이진 파일은 항상 <code>\"rb\"</code>, <code>\"wb\"</code>로 연다."}
  ]},
  { id:"c14-12", title:"임의 접근 파일", en:"fseek, ftell, feof",
    blocks:[
    {t:"p", h:"<b>순차 접근(sequential access)</b>은 데이터를 파일의 처음부터 순차적으로 읽거나 기록하는 방법이고 <b>임의 접근(random access)</b>은 파일의 어느 위치에서든지 읽기와 쓰기가 가능한 방법이다."},
    {t:"p", h:"<b>파일 포인터</b>는 읽기와 쓰기 동작이 현재 어떤 위치에서 이루어지는지를 나타낸다. 파일 포인터를 강제로 이동시키면 임의 접근이 가능하다. 이동에는 <code>fseek()</code>를 쓴다."},
    {t:"ex", h:"int fseek(FILE *fp, long offset, int origin);\n  fp: FILE 포인터, offset: 거리, origin: 기준 위치"},
    {t:"table", h:`<table><tr><th>상수</th><th>값</th><th>설명</th></tr>
      <tr><td><code>SEEK_SET</code></td><td>0</td><td>파일의 시작</td></tr>
      <tr><td><code>SEEK_CUR</code></td><td>1</td><td>현재 위치</td></tr>
      <tr><td><code>SEEK_END</code></td><td>2</td><td>파일의 끝</td></tr></table>`},
    {t:"p", h:"<code>fseek(fp, 2, SEEK_SET)</code>은 처음에서 2칸 뒤인 3번째 바이트로 가고 <code>fseek(fp, -1, SEEK_END)</code>는 끝(EOF)에서 1칸 앞인 마지막 바이트로 간다. 나머지 두 함수는 위치와 끝 여부를 알려 준다."},
    {t:"table", h:`<table><tr><th>함수</th><th>설명</th></tr>
      <tr><td><code>long ftell(FILE *fp);</code></td><td>파일 포인터의 현재 위치를 반환한다</td></tr>
      <tr><td><code>int feof(FILE *fp);</code></td><td>파일의 끝에 도달하였는지 여부를 반환한다</td></tr></table>`},
    {t:"code", cap:"fseek 예제", s:R`#include <stdio.h>

int main(void)
{
    FILE *fp;

    fp = fopen("sample.txt", "wt");
    fputs("ABCDEFGHIJKLMNOPQRSTUVWXYZ", fp);
    fclose(fp);

    fp = fopen("sample.txt", "rt");

    fseek(fp, 3, SEEK_SET);             // 처음에서 3바이트 뒤
    printf("fseek(fp, 3, SEEK_SET) = %c \n", fgetc(fp));

    fseek(fp, -1, SEEK_END);            // 끝에서 1바이트 앞
    printf("fseek(fp, -1, SEEK_END) = %c \n", fgetc(fp));

    fclose(fp);
    return 0;
}`,
     note:"알파벳 26자를 쓴 파일을 다시 읽기 모드로 연다. 위치 0이 A이므로 <code>fseek(fp, 3, SEEK_SET)</code> 뒤의 <code>fgetc()</code>는 D를 읽는다. <code>fseek(fp, -1, SEEK_END)</code>는 마지막 글자 Z 위치로 간다. 슬라이드의 <code>\"wt\"</code>, <code>\"rt\"</code>는 텍스트 모드 지정이다."},
    {t:"out", h:"fseek(fp, 3, SEEK_SET) = D \nfseek(fp, -1, SEEK_END) = Z "},
    {t:"code", cap:"ftell과 feof 확인", s:R`#include <stdio.h>

int main(void)
{
    FILE *fp = fopen("sample.txt", "r");
    int c;

    printf("처음 위치 = %ld\n", ftell(fp));
    fseek(fp, 0, SEEK_END);                         // 끝으로 이동
    printf("파일 크기 = %ld바이트\n", ftell(fp));

    fseek(fp, -2, SEEK_CUR);                        // 현재 위치에서 2바이트 앞
    c = fgetc(fp);
    printf("읽은 문자 = %c, 위치 = %ld\n", c, ftell(fp));

    printf("feof = %d\n", feof(fp) != 0);           // 아직 끝을 읽지 않음
    fgetc(fp);                                      // 마지막 문자
    fgetc(fp);                                      // EOF를 읽음
    printf("feof = %d\n", feof(fp) != 0);

    fclose(fp);
    return 0;
}`,
     note:"<code>fseek(fp, 0, SEEK_END)</code> 뒤의 <code>ftell()</code>이 파일 크기와 같다. 끝에서 2바이트 앞으로 가 읽으면 Y이고 위치는 25가 된다. 마지막 글자 Z를 읽은 직후에도 <code>feof()</code>는 아직 0이고 그다음에 한 번 더 읽어 EOF를 만난 뒤에 1이 된다."},
    {t:"out", h:"처음 위치 = 0\n파일 크기 = 26바이트\n읽은 문자 = Y, 위치 = 25\nfeof = 0\nfeof = 1"},
    {t:"warn", h:"<code>feof()</code>는 마지막 데이터를 읽은 직후가 아니라 파일 끝을 넘어 읽으려 한 뒤에 참이 된다. 그래서 <code>while (!feof(fp))</code> 패턴은 마지막 항목을 한 번 더 처리하기 쉽다."}
  ]},
  { id:"c14-13", title:"Mini Project 주소록", en:"address book",
    blocks:[
    {t:"p", h:"자신과 친한 사람들의 정보를 저장하고 업데이트하는 간단한 프로그램이다. 입력하거나 업데이트한 데이터는 파일로 저장되고 저장된 데이터는 검색할 수 있다. 필요한 항목을 저장하도록 확장하면 자신만의 간단한 데이터베이스 시스템이 된다."},
    {t:"table", h:`<table><tr><th>메뉴</th><th>기능</th></tr>
      <tr><td>1. 추가</td><td>새 연락처를 파일 끝에 추가</td></tr>
      <tr><td>2. 수정</td><td>연락처 수정(도전 문제)</td></tr>
      <tr><td>3. 검색</td><td>이름으로 연락처 찾기</td></tr>
      <tr><td>4. 종료</td><td>파일을 닫고 종료</td></tr></table>`},
    {t:"p", h:"슬라이드 힌트는 세 가지다. ① 적합한 파일 모드는 <code>\"a+\"</code>이다. 주로 추가와 탐색을 할 예정이기 때문이다. ② 파일에서 읽기 전에 무조건 <code>fseek()</code>를 해야 한다. ③ 수정할 때는 새로운 파일을 만들어 거기에 전체를 다시 기록하는 편이 낫다."},
    {t:"code", cap:"주소록 프로그램", s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define SIZE 100

typedef struct person {         // 연락처를 구조체로 표현한다
    char name[SIZE];            // 이름
    char address[SIZE];         // 주소
    char mobilephone[SIZE];     // 휴대폰
    char desc[SIZE];            // 특징
} PERSON;

void menu();
PERSON get_record();
void print_record(PERSON data);
void add_record(FILE *fp);
void search_record(FILE *fp);
void update_record(FILE *fp);
void read_line(char *s);

int main(void)
{
    FILE *fp;
    int select;

    // 이진 파일을 추가 모드로 오픈한다
    if ((fp = fopen("address.dat", "a+")) == NULL)
    {
        fprintf(stderr, "입력을 위한 파일을 열 수 없습니다.");
        exit(1);
    }

    while (1)
    {
        menu();                                 // 메뉴를 표시한다
        printf("정수값을 입력하시오: ");        // 사용자로부터 정수를 받는다
        scanf("%d", &select);
        switch (select)
        {
        case 1:
            add_record(fp); break;              // 데이터를 추가한다
        case 2:
            update_record(fp); break;           // 데이터를 수정한다
        case 3:
            search_record(fp); break;           // 데이터를 탐색한다
        case 4:
            fclose(fp);                         // 이진 파일을 닫는다
            return 0;
        }
    }
}

// 한 줄을 읽고 끝의 줄바꿈 문자를 지운다
void read_line(char *s)
{
    fgets(s, SIZE, stdin);
    s[strcspn(s, "\n")] = 0;
}

// 사용자로부터 데이터를 받아서 구조체로 반환한다
PERSON get_record()
{
    PERSON data;
    int ch;

    while ((ch = getchar()) != '\n' && ch != EOF)   // 입력 버퍼에 남은 줄바꿈 비우기
        ;
    printf("이름: ");
    read_line(data.name);                       // 이름을 입력받는다
    printf("주소: ");
    read_line(data.address);                    // 주소를 입력받는다
    printf("휴대폰: ");
    read_line(data.mobilephone);                // 휴대폰 번호를 입력받는다
    printf("특징: ");
    read_line(data.desc);                       // 특징을 입력받는다
    return data;
}

// 구조체 데이터를 화면에 출력한다
void print_record(PERSON data)
{
    printf("이름: %s\n", data.name);
    printf("주소: %s\n", data.address);
    printf("휴대폰: %s\n", data.mobilephone);
    printf("특징: %s\n", data.desc);
}

// 메뉴를 화면에 표시하는 함수
void menu()
{
    printf("====================\n");
    printf(" 1. 추가\n 2. 수정\n 3. 검색\n 4. 종료\n");
    printf("====================\n");
}

// 데이터를 추가한다
void add_record(FILE *fp)
{
    PERSON data;
    data = get_record();                        // 사용자로부터 데이터를 받아서 구조체에 저장
    fseek(fp, 0, SEEK_END);                     // 파일의 끝으로 간다
    fwrite(&data, sizeof(data), 1, fp);         // 구조체 데이터를 파일에 쓴다
}

// 데이터를 탐색한다
void search_record(FILE *fp)
{
    char name[SIZE];
    PERSON data;
    int ch;

    fseek(fp, 0, SEEK_SET);                     // 파일의 처음으로 간다
    while ((ch = getchar()) != '\n' && ch != EOF)
        ;
    printf("탐색하고자 하는 사람의 이름: ");
    read_line(name);                            // 이름을 입력받는다

    while (!feof(fp))                           // 파일의 끝까지 반복한다
    {
        fread(&data, sizeof(data), 1, fp);
        if (strcmp(data.name, name) == 0)       // 이름을 비교한다
        {
            print_record(data);
            break;
        }
    }
}

// 데이터를 수정한다
void update_record(FILE *fp)
{
    //...
}`,
     note:"연락처 한 명을 <code>PERSON</code> 구조체로 표현하고 <code>fwrite()</code>와 <code>fread()</code>로 한 구조체씩 이진 파일에 저장하고 읽는다. <code>\"a+\"</code>는 쓰기가 항상 파일 끝에서 일어나고 읽기도 되는 모드다. 추가할 때는 <code>fseek(fp, 0, SEEK_END)</code>, 검색할 때는 읽기 전에 <code>fseek(fp, 0, SEEK_SET)</code>으로 위치를 먼저 잡는다. 슬라이드 코드에서 세 군데를 고쳤다. ① <code>gets()</code>와 <code>fflush(stdin)</code>은 최신 C에서 쓸 수 없거나 동작이 보장되지 않아서 <code>fgets()</code>로 한 줄을 읽는 <code>read_line()</code>과 남은 줄바꿈을 비우는 반복문으로 바꿨다. ② 깨져 있던 <code>printf</code> 문구를 \"이름: %s\" 형태로 복원했다. ③ 종료 선택(4) 때 파일을 닫고 끝내도록 <code>fclose(fp)</code>를 case 4 안으로 옮겼다. <code>update_record()</code>는 슬라이드대로 비워 두었고 도전 문제로 남아 있다."},
    {t:"out", h:"====================\n 1. 추가\n 2. 수정\n 3. 검색\n 4. 종료\n====================\n정수값을 입력하시오: 1\n이름: 홍길동\n주소: 서울시 종로구 1번지\n휴대폰: 010-123-4567\n특징: 싸움을 잘함, 변신에 능함\n====================\n 1. 추가\n 2. 수정\n 3. 검색\n 4. 종료\n====================\n정수값을 입력하시오: 3\n탐색하고자 하는 사람의 이름: 홍길동\n이름: 홍길동\n주소: 서울시 종로구 1번지\n휴대폰: 010-123-4567\n특징: 싸움을 잘함, 변신에 능함\n====================\n 1. 추가\n 2. 수정\n 3. 검색\n 4. 종료\n====================\n정수값을 입력하시오: 4"},
    {t:"warn", h:"<code>scanf(\"%d\", &select)</code> 뒤에는 줄바꿈이 입력 버퍼에 남는다. 이어서 문자열을 <code>fgets()</code>로 읽으면 빈 줄이 먼저 읽히므로 문자열을 받기 전에 남은 줄바꿈을 비워야 한다. 슬라이드의 <code>fflush(stdin)</code>이 하던 역할이다."},
    {t:"warn", h:"슬라이드 검색 코드는 이름을 찾지 못해도 아무 메시지가 없다. <code>fread()</code>가 실패한 마지막 반복에서 이전 데이터를 그대로 비교하는 점도 주의한다."},
    {t:"p", h:"도전 문제는 두 가지다. ① <code>search_record()</code>에서 탐색이 실패했으면 에러 메시지를 출력하도록 코드를 추가한다. 찾았는지 기록하는 변수 하나를 두고 반복문이 끝난 뒤 확인하면 된다. ② <code>update_record()</code>를 구현한다. 수정된 부분만 파일에 덮어쓰기는 상당히 어려우므로 수정된 전체 내용을 읽어 새로운 파일에 쓰는 방식으로 한다."}
  ]}
]}

/*__END__*/
];
