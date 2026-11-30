/* 10~14장 한 줄 코드(lb)와 코드 작성(fc) 문제: 배열, 포인터, 문자열, 구조체, 파일 입출력
   fc 테스트의 files:{이름:내용} 은 실행 전에 있는 파일 (cmini.js opts.files) */
(function(){const R=String.raw;const G=window.GEN=window.GEN||{mc:[],sa:[],lb:[],fc:[]};
(function(o){G.lb.push(...o.lb);G.fc.push(...o.fc);})({lb:[
{ch:"ch10", t:"예제: 반복문으로 배열 채우기", d:"배열 squares의 i번째 원소에 i의 제곱을 저장하고 for 문으로 출력한다.\n출력 예:\nsquares[0]=0\nsquares[1]=1\nsquares[2]=4\nsquares[3]=9\nsquares[4]=16",
 s:R`#include <stdio.h>
#define SIZE 5

int main(void)
{
    int i;
    ⟦int squares[SIZE];¦int squares[5];⟧   // 정수 5개짜리 배열 선언

    for (i = 0; i < SIZE; i++)
        ⟦squares[i] = i * i;⟧   // i번째 원소에 i의 제곱 저장

    for (i = 0; i < SIZE; i++)
        printf("squares[%d]=%d\n", i, squares[i]);
    return 0;
}`,
 x:["배열 선언은 자료형 이름[크기]; 형태다. 크기는 상수나 #define 기호 상수로 쓴다.","인덱스 i가 0부터 4까지 늘어나므로 squares[i]에 i * i를 넣으면 0, 1, 4, 9, 16이 저장된다."],
 e:"원소가 5개인 배열의 인덱스는 0~4다. 반복 조건을 i < SIZE로 쓰면 범위를 벗어나지 않는다."},
{ch:"ch10", t:"예제: 배열 원소를 인덱스로 사용", d:"다른 배열의 원소 값을 인덱스 자리에 쓴다. index[3]의 값이 3이므로 scores[3]이 다시 대입된다.\n출력 예:\nscores[0]=10\nscores[1]=20\nscores[2]=30\nscores[3]=50\nscores[4]=60",
 s:R`#include <stdio.h>

int main(void)
{
    int i;
    int scores[5];
    ⟦int index[4] = { 0, 1, 2, 3 };⟧   // 인덱스로 쓸 배열 초기화

    scores[0] = 10;
    scores[1] = 20;
    scores[2] = 30;
    scores[3] = 40;
    ⟦scores[index[3]] = 50;⟧   // index[3]은 3, scores[3]을 덮어쓴다
    scores[4] = 60;

    for (i = 0; i < 5; i++)
        printf("scores[%d]=%d\n", i, scores[i]);
    return 0;
}`,
 x:["중괄호 안에 초기값을 쉼표로 나열한다. 크기를 4로 적으면 index[0]~index[3]에 차례로 들어간다.","인덱스 자리에는 수식이나 다른 배열의 원소도 쓸 수 있다. index[3]이 3이라 scores[3]에 50이 저장된다."],
 e:"scores[3]에 먼저 들어간 40은 50으로 덮어써져서 출력에 나타나지 않는다."},
{ch:"ch10", t:"예제: 성적 평균 계산", d:"학생 5명의 성적을 입력받아 평균을 구한다. int끼리 나누므로 소수점 아래는 버려진다.\n입력 예: 90 80 70 65 56\n출력 예: 성적 5개를 입력하시오: 성적 평균 = 72",
 s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#define STUDENTS 5

int main(void)
{
    int scores[STUDENTS];
    int sum = 0;
    int i, average;

    printf("성적 5개를 입력하시오: ");
    for (i = 0; i < STUDENTS; i++)
        ⟦scanf("%d", &scores[i]);¦scanf("%d", scores + i);⟧   // 원소의 주소에 입력
    for (i = 0; i < STUDENTS; i++)
        ⟦sum += scores[i];¦sum = sum + scores[i];⟧   // 합계 누적
    average = sum / STUDENTS;   // 합계를 학생 수로 나눈다
    printf("성적 평균 = %d\n", average);
    return 0;
}`,
 x:["scanf는 변수의 주소를 받는다. 배열 원소는 &scores[i]로 주소를 구한다.","반복할 때마다 i번째 성적을 sum에 더한다."],
 e:"배열의 원소도 일반 변수처럼 scanf에 &를 붙여 넘긴다. 합계 361을 5로 나누면 72.2지만 int끼리의 나눗셈이라 72가 된다. 소수까지 구하려면 sum을 double로 바꿔 나눈다."},
{ch:"ch10", t:"예제: 배열의 초기화와 원소 개수", d:"초기값을 일부만 주면 나머지 원소는 0이 된다. 크기를 비운 배열은 sizeof로 원소 개수를 구한다.\n출력 예:\n31 63 0 0 0\ndata의 원소 개수: 6",
 s:R`#include <stdio.h>

int main(void)
{
    ⟦int scores[5] = { 31, 63 };⟧   // 앞 두 칸만 초기값, 나머지는 0
    int data[] = { 1, 2, 3, 4, 5, 6 };
    int i, size;

    for (i = 0; i < 5; i++)
        printf("%d ", scores[i]);
    printf("\n");

    ⟦size = sizeof(data) / sizeof(data[0]);¦size = sizeof(data) / sizeof(int);⟧   // 전체 바이트 수 / 원소 하나의 바이트 수
    printf("data의 원소 개수: %d\n", size);
    return 0;
}`,
 x:["초기값이 원소 수보다 적으면 남은 원소는 0으로 채워진다.","sizeof(data)는 배열 전체의 바이트 수(24), sizeof(data[0])는 원소 하나의 바이트 수(4)다. 나누면 6이 나온다."],
 e:"크기를 비워 두면 초기값의 개수가 배열 크기가 된다. 이 계산은 배열 이름이 포인터로 바뀌는 함수 안에서는 쓸 수 없다."},
{ch:"ch10", t:"예제: 배열 내용 비교", d:"배열은 == 로 비교할 수 없어서 원소를 하나씩 비교한다. 처음으로 다른 원소의 인덱스를 알려 준다.\n출력 예: 인덱스 3에서 다릅니다.",
 s:R`#include <stdio.h>
#define SIZE 5

int main(void)
{
    int a[SIZE] = { 1, 2, 3, 4, 5 };
    int b[SIZE] = { 1, 2, 3, 9, 5 };
    int i;

    ⟦for (i = 0; i < SIZE; i++)⟧   // 원소별 비교
    {
        ⟦if (a[i] != b[i])¦if (b[i] != a[i])⟧   // 값이 다른 원소 발견
        {
            printf("인덱스 %d에서 다릅니다.\n", i);
            return 0;
        }
    }
    printf("a[]와 b[]는 같습니다.\n");
    return 0;
}`,
 x:["인덱스를 0부터 SIZE - 1까지 늘리며 모든 원소를 훑는다.","한 쌍이라도 값이 다르면 그 인덱스를 알리고 프로그램을 끝낸다."],
 e:"if (a == b)는 두 배열의 시작 주소를 비교하므로 내용이 같아도 거짓이다. 끝까지 다른 원소가 없을 때만 같다고 말한다."},
{ch:"ch10", t:"Lab: 주사위 눈의 빈도 세기", d:"던진 주사위 눈 12개가 들어 있는 배열에서 눈마다 몇 번 나왔는지 센다. 눈 1~6을 인덱스 0~5에 대응시킨다.\n출력 예:\n1: 2\n2: 1\n3: 4\n4: 1\n5: 1\n6: 3",
 s:R`#include <stdio.h>
#define SIZE 6
#define ROLLS 12

int main(void)
{
    int rolls[ROLLS] = { 3, 6, 1, 3, 3, 5, 2, 6, 3, 1, 4, 6 };
    ⟦int freq[SIZE] = { 0 };⟧   // 빈도를 모두 0으로 초기화
    int i;

    for (i = 0; i < ROLLS; i++)
        ⟦++freq[rolls[i] - 1];¦freq[rolls[i] - 1]++;¦freq[rolls[i] - 1] += 1;¦freq[rolls[i] - 1] = freq[rolls[i] - 1] + 1;⟧   // 나온 눈의 빈도 증가

    for (i = 0; i < SIZE; i++)
        printf("%d: %d\n", i + 1, freq[i]);
    return 0;
}`,
 x:["{ 0 }으로 초기화하면 첫 원소가 0이고 나머지도 0이 된다. 세기 전에 0이어야 한다.","눈 3이 나오면 인덱스는 3 - 1 = 2이므로 freq[2]를 1 늘린다."],
 e:"값을 그대로 인덱스로 쓰면 눈 6일 때 freq[6]이 되어 범위를 벗어난다. 1을 빼서 0~5로 맞춘다. 빈도의 합은 항상 던진 횟수 12다."},
{ch:"ch10", t:"예제: 배열을 받아 평균 구하기", d:"배열 이름을 인수로 넘기고 받는 쪽은 int scores[]로 받는다. 원소 개수는 따로 넘긴다.\n출력 예: 평균은 82입니다.",
 s:R`#include <stdio.h>
#define STUDENTS 5
int get_average(int scores[], int n);

int main(void)
{
    int scores[STUDENTS] = { 70, 85, 90, 65, 100 };
    int avg;

    ⟦avg = get_average(scores, STUDENTS);⟧   // 배열 주소와 개수 전달
    printf("평균은 %d입니다.\n", avg);
    return 0;
}

int get_average(int scores[], int n)
{
    int i;
    int sum = 0;

    for (i = 0; i < n; i++)
        ⟦sum += scores[i];¦sum = sum + scores[i];⟧   // 합계 누적
    ⟦return sum / n;⟧   // 평균 반환
}`,
 x:["호출할 때는 배열 이름만 쓴다. 이름이 배열의 시작 주소 역할을 한다.","n개의 원소를 모두 sum에 더한다.","합계 410을 5로 나눈 82를 반환한다."],
 e:"함수 안에서는 배열의 크기를 알 수 없으므로 개수 n을 따로 받는다."},
{ch:"ch10", t:"예제: 함수에서 원본 배열 변경과 const", d:"배열을 함수에 넘기면 원본이 전달되어 함수 안의 변경이 main의 배열에 남는다. 읽기만 하는 함수는 const로 보호한다.\n출력 예:\n  1   2   3   4   5\n  2   3   4   5   6",
 s:R`#include <stdio.h>
#define SIZE 5
void modify_array(int a[], int size);
void print_array(const int a[], int size);

int main(void)
{
    int list[SIZE] = { 1, 2, 3, 4, 5 };

    print_array(list, SIZE);
    ⟦modify_array(list, SIZE);⟧   // 원본 배열을 변경하는 함수 호출
    print_array(list, SIZE);
    return 0;
}

void modify_array(int a[], int size)
{
    int i;

    for (i = 0; i < size; i++)
        ⟦++a[i];¦a[i]++;¦a[i] += 1;¦a[i] = a[i] + 1;⟧   // 원소를 1씩 증가
}

⟦void print_array(const int a[], int size)¦void print_array(const int *a, int size)⟧   // 읽기 전용 배열 매개변수
{
    int i;

    for (i = 0; i < size; i++)
        printf("%3d ", a[i]);
    printf("\n");
}`,
 x:["배열 이름만 넘기면 원본이 전달된다. 복사본이 만들어지지 않는다.","a는 main의 list와 같은 배열이라서 원소를 1씩 늘리면 main에서도 바뀐 값이 보인다.","const를 붙이면 함수 안에서 a[0] = 100; 같은 변경이 컴파일 오류가 된다."],
 e:"modify_array를 호출하기 전과 후에 print_array를 부르면 1~5가 2~6으로 바뀐 것이 보인다. 프로토타입과 정의의 매개변수 형이 같아야 한다."},
{ch:"ch10", t:"예제: 선택 정렬", d:"정렬되지 않은 부분에서 최소값의 위치를 찾아 맨 앞 칸과 교환하는 일을 되풀이한다.\n출력 예: 1 2 3 5 7 8",
 s:R`#include <stdio.h>
#define SIZE 6

int main(void)
{
    int list[SIZE] = { 5, 3, 8, 1, 2, 7 };
    int i, j, temp, least;

    for (i = 0; i < SIZE - 1; i++)
    {
        ⟦least = i;⟧   // 이번 자리를 최소값 위치로 가정
        for (j = i + 1; j < SIZE; j++)
            ⟦if (list[j] < list[least])¦if (list[least] > list[j])⟧   // 더 작은 값 발견
                least = j;
        temp = list[i];
        ⟦list[i] = list[least];⟧   // 최소값을 앞 칸으로
        ⟦list[least] = temp;⟧   // 앞 칸 값을 최소값 자리로
    }

    for (i = 0; i < SIZE; i++)
        printf("%d ", list[i]);
    printf("\n");
    return 0;
}`,
 x:["안쪽 반복을 시작하기 전에 list[i]를 현재 최소값으로 보고 위치를 least에 저장한다.","list[j]가 list[least]보다 작으면 least를 j로 바꾼다.","temp에 list[i]를 보관해 둔 뒤 list[i]에 최소값을 넣는다.","보관해 둔 temp를 list[least]에 넣어 교환을 마친다."],
 e:"교환은 임시 변수를 거쳐야 한다. list[i] = list[least]; list[least] = list[i]; 순서로 쓰면 첫 줄에서 list[i]의 원래 값이 사라진다. 바깥 반복이 SIZE - 1까지인 이유는 마지막 원소 하나는 자동으로 제자리이기 때문이다."},
{ch:"ch10", t:"예제: 이진 탐색", d:"정렬된 배열에서 가운데 원소와 비교해 탐색 구간을 절반씩 줄인다. 구간의 양 끝을 출력하며 30의 위치를 찾는다.\n출력 예:\n[0 9]\n[5 9]\n[8 9]\n탐색 결과 = 8",
 s:R`#include <stdio.h>
#define SIZE 10
int binary_search(int list[], int n, int key);

int main(void)
{
    int list[SIZE] = { 1, 3, 5, 6, 7, 9, 11, 20, 30, 50 };

    printf("탐색 결과 = %d\n", binary_search(list, SIZE, 30));
    return 0;
}

int binary_search(int list[], int n, int key)
{
    int low = 0;
    int high = n - 1;
    int middle;

    while (low <= high)
    {
        printf("[%d %d]\n", low, high);
        ⟦middle = (low + high) / 2;¦middle = (high + low) / 2;⟧   // 구간의 가운데 위치
        if (key == list[middle])
            return middle;
        else if (key > list[middle])
            ⟦low = middle + 1;¦low = 1 + middle;⟧   // 오른쪽 절반만 남긴다
        else
            ⟦high = middle - 1;⟧   // 왼쪽 절반만 남긴다
    }
    return -1;
}`,
 x:["low와 high의 평균을 정수로 내려 가운데 인덱스를 구한다.","key가 가운데 값보다 크면 가운데는 이미 아니므로 low를 middle + 1로 올린다.","key가 더 작으면 high를 middle - 1로 내린다."],
 e:"구간이 [0 9], [5 9], [8 9]로 줄다가 middle이 8일 때 list[8]이 30이라 8을 반환한다. 이진 탐색은 정렬된 배열에서만 쓸 수 있다. 못 찾으면 low가 high보다 커져 반복이 끝나고 -1을 반환한다."},
{ch:"ch10", t:"예제: 행렬 덧셈", d:"같은 크기의 두 행렬 A, B를 더해 C에 저장한다. 중첩 for 문의 바깥은 행, 안쪽은 열을 맡는다.\n출력 예:\n3 3 0\n9 9 1\n8 0 5",
 s:R`#include <stdio.h>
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
    ⟦int C[ROWS][COLS];¦int C[3][3];⟧   // 결과를 담을 3행 3열 배열
    int r, c;

    for (r = 0; r < ROWS; r++)
        for (c = 0; c < COLS; c++)
            ⟦C[r][c] = A[r][c] + B[r][c];⟧   // 같은 위치끼리 더한다

    for (r = 0; r < ROWS; r++)
    {
        for (c = 0; c < COLS; c++)
            printf("%d ", C[r][c]);
        printf("\n");
    }
    return 0;
}`,
 x:["2차원 배열은 [행][열] 순서로 크기를 적는다.","C[r][c]에 A와 B의 같은 칸 값을 더해 넣는다. C[0][0]은 2 + 1 = 3이다."],
 e:"행을 고정하고 열을 바꾸며 한 줄씩 출력한 뒤 줄을 바꾼다. 인덱스 변수가 두 개라서 반복문도 두 겹이다."},
{ch:"ch10", t:"예제: 2차원 배열을 함수로 전달", d:"2차원 배열을 매개변수로 받을 때는 열의 크기를 적어야 한다. 행 수는 따로 넘긴다.\n출력 예: 총 매출은 78입니다.",
 s:R`#include <stdio.h>
#define YEARS 3
#define PRODUCTS 4
int sum(int scores[][PRODUCTS], int rows);

int main(void)
{
    int sales[YEARS][PRODUCTS] = { { 1, 2, 3, 4 },
                                   { 5, 6, 7, 8 },
                                   { 9, 10, 11, 12 } };
    int total_sale;

    ⟦total_sale = sum(sales, YEARS);⟧   // 2차원 배열 이름과 행 수 전달
    printf("총 매출은 %d입니다.\n", total_sale);
    return 0;
}

⟦int sum(int scores[][PRODUCTS], int rows)⟧   // 열 크기는 반드시 적는다
{
    int y, p;
    int total = 0;

    for (y = 0; y < rows; y++)
        for (p = 0; p < PRODUCTS; p++)
            ⟦total += scores[y][p];¦total = total + scores[y][p];⟧   // 전체 합계 누적
    return total;
}`,
 x:["배열 이름만 넘기면 원본이 전달된다. 행 수는 함수 안에서 알 수 없어서 인수로 같이 준다.","행의 크기는 생략할 수 있지만 열의 크기 PRODUCTS는 꼭 적어야 한다.","모든 행 y와 열 p를 돌며 원소를 더한다. 1부터 12까지의 합은 78이다."],
 e:"열의 크기를 알아야 컴파일러가 scores[y][p]의 위치(y * PRODUCTS + p번째 칸)를 계산할 수 있다."},
{ch:"ch11", t:"예제: 포인터 선언과 간접 참조", d:"포인터 p가 변수 i를 가리키게 하고, *p로 i의 값을 바꾼다.\n출력 예:\ni = 10\ni = 20\n*p = 20",
 s:R`#include <stdio.h>

int main(void)
{
    int i = 10;
    int *p;

    ⟦p = &i;⟧   // p가 i를 가리키게 한다
    printf("i = %d\n", i);
    ⟦*p = 20;⟧   // p가 가리키는 변수에 20 저장
    printf("i = %d\n", i);
    printf("*p = %d\n", *p);
    return 0;
}`,
 x:["& 연산자로 i의 주소를 구해 p에 대입한다.","*p는 p가 가리키는 변수 i 자체다. *p에 값을 넣으면 i가 바뀐다."],
 e:"i를 직접 건드리지 않았는데 i의 값이 20이 된다. 포인터로 변수를 간접적으로 참조하기 때문이다."},
{ch:"ch11", t:"예제: 가리키는 대상 바꾸기", d:"포인터도 변수라서 다른 주소를 대입하면 가리키는 대상이 바뀐다. 마지막 줄은 p와 &x, &y를 비교한 결과다.\n출력 예:\n*p = 10\n*p = 20\n0 1",
 s:R`#include <stdio.h>

int main(void)
{
    int x = 10, y = 20;
    int *p;

    ⟦p = &x;⟧   // x를 가리킨다
    printf("*p = %d\n", *p);
    ⟦p = &y;⟧   // 가리키는 대상을 y로 바꾼다
    printf("*p = %d\n", *p);
    printf("%d %d\n", p == &x, p == &y);
    return 0;
}`,
 x:["p에 x의 주소를 넣으면 *p는 10이다.","p에 y의 주소를 다시 넣으면 *p는 20이다."],
 e:"p == &x는 거짓(0), p == &y는 참(1)이다. 포인터의 값은 주소이므로 주소끼리 비교할 수 있다."},
{ch:"ch11", t:"예제: 포인터 연산으로 배열 순회", d:"배열 이름은 첫 원소의 주소다. p + i는 i칸 뒤 원소의 주소이므로 *(p + i)로 i번째 원소를 읽는다. 마지막 줄은 *(a + 2)와 두 주소의 차다.\n출력 예:\n10 20 30 40 50\n30 4",
 s:R`#include <stdio.h>

int main(void)
{
    int a[5] = { 10, 20, 30, 40, 50 };
    int *p;
    int i;

    ⟦p = a;¦p = &a[0];⟧   // 배열의 첫 원소를 가리킨다
    for (i = 0; i < 5; i++)
        ⟦printf("%d ", *(p + i));¦printf("%d ", p[i]);¦printf("%d ", *(a + i));¦printf("%d ", a[i]);⟧   // i번째 원소 출력
    printf("\n");
    printf("%d %d\n", *(a + 2), (int)(&a[4] - p));
    return 0;
}`,
 x:["배열 이름 a는 &a[0]과 같다. p = a;로 p가 배열의 첫 원소를 가리키게 한다.","p + i는 int 한 칸 단위로 i칸 뒤를 뜻한다. *(p + i)는 p[i]와 같다."],
 e:"포인터에 더하는 수는 바이트가 아니라 칸 수다. 마지막 줄의 &a[4] - p는 두 주소 사이의 칸 수 4다."},
{ch:"ch11", t:"예제: 간접 참조와 증감 연산자", d:"*p++, (*p)++, ++*p, *++p는 무엇이 증가하는지가 서로 다르다. 각 줄 뒤에 v와 값을 출력한다.\n출력 예:\n10 20\n20 21\n22 22\n30 30",
 s:R`#include <stdio.h>

int main(void)
{
    int a[3] = { 10, 20, 30 };
    int *p = a;
    int v;

    ⟦v = *p++;¦v = *(p++);⟧   // 값을 읽은 뒤 p를 다음 칸으로
    printf("%d %d\n", v, *p);
    ⟦v = (*p)++;⟧   // 값을 읽은 뒤 가리키는 값을 증가
    printf("%d %d\n", v, a[1]);
    ⟦v = ++*p;¦v = ++(*p);⟧   // 가리키는 값을 증가시킨 뒤 읽는다
    printf("%d %d\n", v, a[1]);
    ⟦v = *++p;¦v = *(++p);⟧   // p를 먼저 옮긴 뒤 읽는다
    printf("%d %d\n", v, *p);
    return 0;
}`,
 x:["v에는 a[0]인 10이 들어가고 p는 a[1]을 가리킨다. 그래서 *p는 20이다.","(*p)++는 p가 가리키는 a[1]의 값 20을 v에 주고 a[1]을 21로 만든다.","++*p는 a[1]을 22로 만든 다음 그 값을 v에 준다.","*++p는 p를 a[2]로 옮긴 다음 그 값 30을 v에 준다."],
 e:"*p++는 포인터가 증가하고 (*p)++는 가리키는 값이 증가한다. 후위 ++가 p에 먼저 붙기 때문이다. 값을 늘리려면 괄호가 필요하다."},
{ch:"ch11", t:"예제: swap 함수 (참조에 의한 호출)", d:"두 변수의 주소를 넘겨 함수 안에서 main의 변수를 맞바꾼다.\n출력 예:\na=100 b=200\na=200 b=100",
 s:R`#include <stdio.h>
void swap(int *px, int *py);

int main(void)
{
    int a = 100, b = 200;

    printf("a=%d b=%d\n", a, b);
    ⟦swap(&a, &b);⟧   // 주소 전달
    printf("a=%d b=%d\n", a, b);
    return 0;
}

void swap(int *px, int *py)
{
    int tmp;

    tmp = *px;   // tmp = a
    ⟦*px = *py;⟧   // a = b
    ⟦*py = tmp;⟧   // b = tmp
}`,
 x:["값이 아니라 변수의 주소를 넘겨야 swap이 main의 a와 b를 바꿀 수 있다.","*px는 a, *py는 b이므로 a에 b의 값을 넣는다.","보관해 둔 tmp(원래 a의 값)를 b에 넣는다."],
 e:"swap(a, b)처럼 값을 넘기면 복사본만 바뀐다. scanf에 &를 붙이는 이유도 같다."},
{ch:"ch11", t:"예제: 합과 곱을 한꺼번에 돌려주기", d:"return은 값을 하나만 돌려준다. 결과가 두 개일 때는 결과를 담을 변수의 주소를 받아 함수 안에서 채운다.\n출력 예: 합=13 곱=42",
 s:R`#include <stdio.h>
void calc(int a, int b, int *sum, int *prod);

int main(void)
{
    int s, m;

    calc(6, 7, &s, &m);
    printf("합=%d 곱=%d\n", s, m);
    return 0;
}

void calc(int a, int b, int *sum, int *prod)
{
    ⟦*sum = a + b;⟧   // 합을 main의 변수에 저장
    ⟦*prod = a * b;⟧   // 곱을 main의 변수에 저장
}`,
 x:["sum은 main의 s를 가리키므로 *sum에 대입하면 s가 채워진다.","같은 방법으로 *prod에 곱을 넣으면 m이 채워진다."],
 e:"sum = a + b;처럼 * 없이 쓰면 함수 안의 포인터 변수만 바뀌어 main의 s는 그대로다."},
{ch:"ch11", t:"예제: 배열 매개변수는 포인터", d:"int b[]와 int *b는 같은 뜻이다. 함수가 받은 b로 원본 배열의 원소를 채운다.\n출력 예: 0 10 20 30",
 s:R`#include <stdio.h>
void fill(int *b, int n);

int main(void)
{
    int a[4];
    int i;

    fill(a, 4);
    for (i = 0; i < 4; i++)
        printf("%d ", a[i]);
    printf("\n");
    return 0;
}

⟦void fill(int *b, int n)¦void fill(int b[], int n)⟧   // 배열을 받는 매개변수
{
    int i;

    for (i = 0; i < n; i++)
        ⟦b[i] = i * 10;¦*(b + i) = i * 10;⟧   // i번째 원소에 i * 10 저장
}`,
 x:["배열 매개변수는 포인터로 받는다. int *b와 int b[]는 완전히 같다.","포인터에도 인덱스 표기를 쓸 수 있다. b[i]는 *(b + i)와 같다."],
 e:"b는 main의 a와 같은 배열을 가리키므로 함수 안의 대입이 main에서도 보인다."},
{ch:"ch11", t:"예제: 포인터로 배열 합계", d:"포인터를 한 칸씩 옮기며 원소를 더한다. sum += *p++는 값을 더한 뒤 p를 다음 칸으로 옮긴다.\n출력 예: 합 = 66",
 s:R`#include <stdio.h>

int get_sum(int a[], int n)
{
    int i, sum = 0;
    int *p;

    ⟦p = a;¦p = &a[0];⟧   // 첫 원소를 가리킨다
    for (i = 0; i < n; i++)
        ⟦sum += *p++;¦sum += *(p++);⟧   // 값을 더하고 다음 칸으로
    return sum;
}

int main(void)
{
    int a[5] = { 4, 8, 15, 16, 23 };

    printf("합 = %d\n", get_sum(a, 5));
    return 0;
}`,
 x:["p가 a의 첫 원소를 가리키게 한다.","*p++는 *(p++)로 읽는다. 현재 가리키는 값을 쓰고 나서 p가 다음 칸으로 간다."],
 e:"인덱스 표기 sum += a[i]와 결과가 같다. 반복이 끝났을 때 p는 배열 끝 다음 칸을 가리키고 있다."},
{ch:"ch11", t:"Lab: 이미지 밝게 하기", d:"2차원 배열도 메모리에는 한 줄로 이어져 있다. 첫 픽셀의 주소를 포인터에 넣고 한 칸씩 옮기며 모든 픽셀의 밝기를 10 올린다.\n출력 예:\n 20  30  40  50\n 60  70  80  90\n100 110 120 130",
 s:R`#include <stdio.h>
#define ROWS 3
#define COLS 4

void brighten(int image[][COLS])
{
    int r, c;
    int *p;

    ⟦p = &image[0][0];¦p = image[0];⟧   // 첫 픽셀의 주소
    for (r = 0; r < ROWS; r++)
        for (c = 0; c < COLS; c++)
        {
            ⟦*p += 10;¦*p = *p + 10;⟧   // 밝기 10 증가
            ⟦p++;¦++p;⟧   // 다음 픽셀로 이동
        }
}

int main(void)
{
    int image[ROWS][COLS] = { { 10, 20, 30, 40 },
                              { 50, 60, 70, 80 },
                              { 90, 100, 110, 120 } };
    int r, c;

    brighten(image);
    for (r = 0; r < ROWS; r++)
    {
        for (c = 0; c < COLS; c++)
            printf("%3d ", image[r][c]);
        printf("\n");
    }
    return 0;
}`,
 x:["첫 행 첫 열 원소의 주소를 p에 넣는다.","p가 가리키는 픽셀 값에 10을 더한다.","p를 한 칸 옮겨 다음 픽셀로 간다. 행이 끝나면 다음 행의 첫 열로 이어진다."],
 e:"행들이 메모리에 차례로 이어져 있으므로 p를 12번 옮기면 12개 픽셀을 모두 방문한다. 매개변수 image[][COLS]에서 열 크기는 꼭 적는다."},
{ch:"ch11", t:"Lab: 평점을 100점 만점으로 변환", d:"평점 4.3 만점을 100점 만점으로 바꾸는 함수를 만든다. 비례식 100 : 4.3 = y : x를 쓴다.\n출력 예: 0.00 23.26 58.14 93.02 100.00",
 s:R`#include <stdio.h>

void convert(double *grades, double *scores, int size)
{
    int i;

    for (i = 0; i < size; i++)
        ⟦scores[i] = grades[i] * 100.0 / 4.3;¦scores[i] = grades[i] * 100 / 4.3;¦scores[i] = grades[i] / 4.3 * 100.0;¦scores[i] = grades[i] / 4.3 * 100;¦*(scores + i) = *(grades + i) * 100.0 / 4.3;⟧   // 4.3 만점을 100점 만점으로
}

int main(void)
{
    double grades[5] = { 0.0, 1.0, 2.5, 4.0, 4.3 };
    double scores[5];
    int i;

    ⟦convert(grades, scores, 5);⟧   // 변환 결과가 scores에 채워진다
    for (i = 0; i < 5; i++)
        printf("%.2f ", scores[i]);
    printf("\n");
    return 0;
}`,
 x:["평점에 100을 곱하고 4.3으로 나눈다. 100을 100.0으로 쓰면 실수 계산임이 분명해진다.","두 배열의 주소와 개수를 인수로 넘긴다. scores는 원본이라 함수가 채운 값이 main에서 보인다."],
 e:"매개변수가 포인터여도 grades[i]처럼 배열 표기를 쓸 수 있다. 출력 형식 %.2f는 소수점 아래 둘째 자리까지 찍는다."},
{ch:"ch11", t:"예제: 최댓값을 가리키는 포인터 반환", d:"함수가 원소의 주소를 돌려준다. main은 그 주소로 값과 인덱스를 알아낸다. 같은 값이 여럿이면 처음 나온 것을 고른다.\n출력 예: 최댓값 41, 인덱스 1",
 s:R`#include <stdio.h>

int *find_max(int *a, int n)
{
    int i;
    int *max = a;

    for (i = 1; i < n; i++)
        ⟦if (a[i] > *max)¦if (*max < a[i])⟧   // 지금까지의 최댓값보다 큰 원소
            ⟦max = &a[i];¦max = a + i;⟧   // 최댓값의 주소 갱신
    return max;
}

int main(void)
{
    int data[6] = { 3, 41, 7, 41, 12, 5 };
    int *p = find_max(data, 6);

    printf("최댓값 %d, 인덱스 %d\n", *p, (int)(p - data));
    return 0;
}`,
 x:["max는 주소이므로 값을 비교하려면 *max로 간접 참조한다.","값이 아니라 원소의 주소를 저장한다. 이 주소가 곧 반환값이 된다."],
 e:"같은 값 41이 두 번 나와도 > 로 비교하므로 처음 것(인덱스 1)이 남는다. p - data는 두 주소 사이의 칸 수라서 인덱스가 된다."},
{ch:"ch11", t:"예제: int를 바이트 단위로 읽기", d:"int의 주소를 char 포인터로 바꾸면 메모리를 1바이트씩 읽을 수 있다. 일반 PC의 CPU는 낮은 자리 바이트를 낮은 주소에 저장한다(리틀 엔디안).\n출력 예: 0D 0C 0B 0A",
 s:R`#include <stdio.h>

int main(void)
{
    int data = 0x0A0B0C0D;
    char *pc;
    int i;

    ⟦pc = (char *)&data;¦pc = (char *) &data;⟧   // int 주소를 char 포인터로 형변환
    for (i = 0; i < 4; i++)
        ⟦printf("%02X ", *(pc + i));¦printf("%02X ", pc[i]);⟧   // 낮은 주소부터 1바이트씩 출력
    printf("\n");
    return 0;
}`,
 x:["&data는 int의 주소이므로 char 포인터에 넣으려면 (char *)로 형변환한다.","pc + i는 1바이트씩 이동한다. %02X는 16진수 대문자 두 자리 출력이다."],
 e:"0D 0C 0B 0A 순서로 나오면 낮은 자리 바이트가 낮은 주소에 있는 리틀 엔디안이다. 형변환은 정말 필요할 때만 쓴다."}
],
fc:[
{ch:"ch10", t:"실전: 점수 합계와 평균", d:"학생 n명의 점수를 입력받아 합계와 평균을 출력하는 프로그램을 작성하시오.\n요구 사항:\n1. 점수는 크기 10의 int 배열에 저장한다 (n은 1 이상 10 이하).\n2. 합계는 정수로, 평균은 소수점 둘째 자리까지(%.2f) 출력한다.\n입력: 첫 줄에 n, 다음 줄에 점수 n개\n출력 형식:\n합계: 255\n평균: 85.00\n입력 예:\n3\n80 90 85\n출력 예:\n합계: 255\n평균: 85.00",
 tests:[{"in":"3\n80 90 85\n","out":"합계: 255\n평균: 85.00\n"},{"in":"1\n100\n","out":"합계: 100\n평균: 100.00\n"},{"in":"2\n1 2\n","out":"합계: 3\n평균: 1.50\n"},{"in":"10\n100 99 98 97 96 95 94 93 92 90\n","out":"합계: 954\n평균: 95.40\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int scores[10];
    int n, i;
    int sum = 0;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
    {
        scanf("%d", &scores[i]);
        sum += scores[i];
    }
    printf("합계: %d\n", sum);
    printf("평균: %.2f\n", (double)sum / n);
    return 0;
}`,
 h:["입력받으면서 바로 sum에 더해도 되고, 입력이 끝난 뒤 다시 반복문을 돌려도 된다.","평균은 sum / n이 int 나눗셈이 되지 않게 (double)sum / n으로 쓴다."],
 e:"int끼리 나누면 소수점 아래가 버려진다. 합계 3과 개수 2라면 1이 아니라 1.50이 나와야 하므로 한쪽을 double로 바꿔 나눈다."},
{ch:"ch10", t:"실전: 최댓값과 최솟값", d:"정수 n개를 입력받아 가장 큰 값과 가장 작은 값을 출력하시오.\n요구 사항:\n1. 값은 크기 20의 int 배열에 저장한다 (n은 1 이상 20 이하).\n2. 값은 음수일 수도 있다.\n입력: 첫 줄에 n, 다음 줄에 정수 n개\n출력 형식:\n최댓값: 9\n최솟값: -2\n입력 예:\n5\n3 9 -2 7 4\n출력 예:\n최댓값: 9\n최솟값: -2",
 tests:[{"in":"5\n3 9 -2 7 4\n","out":"최댓값: 9\n최솟값: -2\n"},{"in":"1\n-8\n","out":"최댓값: -8\n최솟값: -8\n"},{"in":"4\n-5 -3 -9 -1\n","out":"최댓값: -1\n최솟값: -9\n"},{"in":"3\n5 8 6\n","out":"최댓값: 8\n최솟값: 5\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int a[20];
    int n, i;
    int max, min;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &a[i]);

    max = min = a[0];
    for (i = 1; i < n; i++)
    {
        if (a[i] > max)
            max = a[i];
        if (a[i] < min)
            min = a[i];
    }
    printf("최댓값: %d\n", max);
    printf("최솟값: %d\n", min);
    return 0;
}`,
 h:["max와 min을 0으로 시작하면 값이 모두 음수이거나 모두 양수일 때 틀린다. 첫 원소로 시작한다.","a[1]부터 끝까지 훑으며 더 큰 값이면 max를, 더 작은 값이면 min을 바꾼다."],
 e:"초기값은 배열 안의 실제 원소로 잡아야 한다. 0이나 큰 상수로 시작하면 입력 범위에 따라 틀린 답이 나온다."},
{ch:"ch10", t:"실전: 배열 거꾸로 출력", d:"정수 n개를 입력받아 입력의 반대 순서로 출력하시오.\n요구 사항:\n1. 값은 크기 10의 int 배열에 저장한다 (n은 1 이상 10 이하).\n2. 값 사이는 공백 한 칸으로 구분하고 한 줄에 출력한다.\n입력: 첫 줄에 n, 다음 줄에 정수 n개\n출력 형식: 거꾸로 나열한 값들\n입력 예:\n5\n1 2 3 4 5\n출력 예: 5 4 3 2 1",
 tests:[{"in":"5\n1 2 3 4 5\n","out":"5 4 3 2 1\n"},{"in":"1\n7\n","out":"7\n"},{"in":"4\n0 -3 8 -3\n","out":"-3 8 -3 0\n"},{"in":"10\n10 20 30 40 50 60 70 80 90 100\n","out":"100 90 80 70 60 50 40 30 20 10\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int a[10];
    int n, i;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &a[i]);

    for (i = n - 1; i >= 0; i--)
    {
        printf("%d", a[i]);
        if (i > 0)
            printf(" ");
    }
    printf("\n");
    return 0;
}`,
 h:["출력 반복문을 인덱스 n - 1에서 0까지 줄여 가며 돌린다.","마지막 값 뒤에는 공백을 찍지 않도록 i > 0일 때만 공백을 출력한다."],
 e:"배열의 마지막 원소 인덱스는 n - 1이다. 입력을 받은 뒤 인덱스를 거꾸로 돌리면 되고, 배열을 새로 만들 필요가 없다."},
{ch:"ch10", t:"실전: 특정 값 찾기 (개수와 위치)", d:"정수 n개와 찾을 값 key를 입력받아, key가 몇 개 있는지와 그 위치(인덱스)를 출력하시오.\n요구 사항:\n1. 값은 크기 20의 int 배열에 저장한다 (n은 1 이상 20 이하). 인덱스는 0부터 센다.\n2. 위치는 앞에서부터 공백으로 구분해 한 줄에 출력한다.\n3. key가 하나도 없으면 위치 칸에 \"없음\"을 출력한다.\n입력: 첫 줄에 n, 둘째 줄에 정수 n개, 셋째 줄에 key\n출력 형식:\n개수: 2\n위치: 1 4\n입력 예:\n5\n3 7 1 9 7\n7\n출력 예:\n개수: 2\n위치: 1 4",
 tests:[{"in":"5\n3 7 1 9 7\n7\n","out":"개수: 2\n위치: 1 4\n"},{"in":"4\n5 1 2 3\n5\n","out":"개수: 1\n위치: 0\n"},{"in":"3\n1 2 3\n9\n","out":"개수: 0\n위치: 없음\n"},{"in":"4\n6 6 6 6\n6\n","out":"개수: 4\n위치: 0 1 2 3\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int a[20];
    int n, key, i;
    int count = 0;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &a[i]);
    scanf("%d", &key);

    for (i = 0; i < n; i++)
        if (a[i] == key)
            count++;
    printf("개수: %d\n", count);

    printf("위치:");
    if (count == 0)
        printf(" 없음");
    for (i = 0; i < n; i++)
        if (a[i] == key)
            printf(" %d", i);
    printf("\n");
    return 0;
}`,
 h:["개수는 처음부터 끝까지 훑으며 a[i] == key일 때 1씩 센다.","위치 출력은 개수를 센 다음 한 번 더 훑으며 같은 값의 인덱스를 찍는다. 개수가 0이면 \"없음\"을 출력한다."],
 e:"순차 탐색은 break 없이 끝까지 훑어야 같은 값이 여러 개일 때 모두 찾는다. 없는 경우를 따로 처리해 두면 빈 줄이 출력되는 일을 막는다."},
{ch:"ch10", t:"실전: 이진 탐색과 비교 횟수", d:"오름차순으로 정렬된 정수 n개와 찾을 값 key를 입력받아 이진 탐색으로 key의 인덱스와 비교 횟수를 출력하시오.\n요구 사항:\n1. 값은 크기 20의 int 배열에 저장한다 (n은 1 이상 20 이하).\n2. low = 0, high = n - 1에서 시작해 middle = (low + high) / 2로 가운데를 정하고, 반복할 때마다 list[middle]과 key를 비교한 것을 1회로 센다.\n3. key가 없으면 인덱스에 -1을 출력한다.\n입력: 첫 줄에 n, 둘째 줄에 정렬된 정수 n개, 셋째 줄에 key\n출력 형식:\n인덱스: 8\n비교 횟수: 3\n입력 예:\n10\n1 3 5 6 7 9 11 20 30 50\n30\n출력 예:\n인덱스: 8\n비교 횟수: 3",
 tests:[{"in":"10\n1 3 5 6 7 9 11 20 30 50\n30\n","out":"인덱스: 8\n비교 횟수: 3\n"},{"in":"9\n2 4 6 8 10 12 14 16 18\n10\n","out":"인덱스: 4\n비교 횟수: 1\n"},{"in":"7\n1 2 3 4 5 6 7\n7\n","out":"인덱스: 6\n비교 횟수: 3\n"},{"in":"6\n10 20 30 40 50 60\n35\n","out":"인덱스: -1\n비교 횟수: 3\n"},{"in":"1\n5\n5\n","out":"인덱스: 0\n비교 횟수: 1\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int list[20];
    int n, key, i;
    int low, high, middle;
    int count = 0;
    int found = -1;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &list[i]);
    scanf("%d", &key);

    low = 0;
    high = n - 1;
    while (low <= high)
    {
        middle = (low + high) / 2;
        count++;
        if (key == list[middle])
        {
            found = middle;
            break;
        }
        else if (key > list[middle])
            low = middle + 1;
        else
            high = middle - 1;
    }
    printf("인덱스: %d\n", found);
    printf("비교 횟수: %d\n", count);
    return 0;
}`,
 h:["while (low <= high) 안에서 middle을 구하고 비교할 때마다 count를 1 늘린다.","key가 크면 low = middle + 1, 작으면 high = middle - 1로 구간을 줄인다. 찾으면 인덱스를 저장하고 반복을 끝낸다."],
 e:"반복이 한 번 돌 때마다 후보가 절반으로 줄어서 원소 10개도 최대 4번이면 끝난다. 순차 탐색이라면 비교 횟수가 인덱스 + 1이 되어 이 출력과 달라진다."},
{ch:"ch10", t:"실전: 행과 열의 합", d:"r행 c열 표에 적힌 정수를 입력받아 각 행의 합과 각 열의 합을 출력하시오.\n요구 사항:\n1. 값은 int table[5][5]에 저장한다 (r과 c는 1 이상 5 이하).\n2. 행과 열의 번호는 1부터 센다.\n3. 행 합계를 모두 출력한 다음 열 합계를 출력한다.\n입력: 첫 줄에 r c, 다음 r줄에 정수 c개씩\n출력 형식:\n행 1: 6\n열 1: 5\n입력 예:\n2 3\n1 2 3\n4 5 6\n출력 예:\n행 1: 6\n행 2: 15\n열 1: 5\n열 2: 7\n열 3: 9",
 tests:[{"in":"2 3\n1 2 3\n4 5 6\n","out":"행 1: 6\n행 2: 15\n열 1: 5\n열 2: 7\n열 3: 9\n"},{"in":"1 1\n-4\n","out":"행 1: -4\n열 1: -4\n"},{"in":"1 4\n3 0 -2 8\n","out":"행 1: 9\n열 1: 3\n열 2: 0\n열 3: -2\n열 4: 8\n"},{"in":"4 1\n5\n-5\n7\n0\n","out":"행 1: 5\n행 2: -5\n행 3: 7\n행 4: 0\n열 1: 7\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int table[5][5];
    int r, c, i, j;
    int sum;

    scanf("%d %d", &r, &c);
    for (i = 0; i < r; i++)
        for (j = 0; j < c; j++)
            scanf("%d", &table[i][j]);

    for (i = 0; i < r; i++)
    {
        sum = 0;
        for (j = 0; j < c; j++)
            sum += table[i][j];
        printf("행 %d: %d\n", i + 1, sum);
    }
    for (j = 0; j < c; j++)
    {
        sum = 0;
        for (i = 0; i < r; i++)
            sum += table[i][j];
        printf("열 %d: %d\n", j + 1, sum);
    }
    return 0;
}`,
 h:["행 합계는 i를 고정하고 j를 0부터 c - 1까지 돌려 table[i][j]를 더한다.","열 합계는 반대로 j를 고정하고 i를 돌린다. 합계를 구할 때마다 sum을 0으로 되돌린다."],
 e:"2차원 배열에서 안쪽 반복이 어느 인덱스를 바꾸는지로 행 방향인지 열 방향인지가 정해진다. r과 c는 다를 수 있으므로 5가 아니라 입력받은 r, c로 반복한다."},
{ch:"ch10", t:"Lab: 선택 정렬과 교환 횟수", d:"정수 n개를 입력받아 선택 정렬로 오름차순 정렬한 결과와 교환 횟수를 출력하시오.\n요구 사항:\n1. 값은 크기 20의 int 배열에 저장한다 (n은 1 이상 20 이하).\n2. 바깥 반복의 i마다 i번째 이후에서 최솟값의 위치 least를 찾는다.\n3. least가 i와 다를 때만 두 값을 교환하고 교환 횟수를 1 늘린다.\n입력: 첫 줄에 n, 다음 줄에 정수 n개\n출력 형식:\n정렬: 1 2 3 5 7 8\n교환 횟수: 4\n입력 예:\n6\n5 3 8 1 2 7\n출력 예:\n정렬: 1 2 3 5 7 8\n교환 횟수: 4",
 tests:[{"in":"6\n5 3 8 1 2 7\n","out":"정렬: 1 2 3 5 7 8\n교환 횟수: 4\n"},{"in":"5\n1 2 3 4 5\n","out":"정렬: 1 2 3 4 5\n교환 횟수: 0\n"},{"in":"5\n5 4 3 2 1\n","out":"정렬: 1 2 3 4 5\n교환 횟수: 2\n"},{"in":"1\n-3\n","out":"정렬: -3\n교환 횟수: 0\n"},{"in":"6\n4 -1 4 0 -1 9\n","out":"정렬: -1 -1 0 4 4 9\n교환 횟수: 3\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int list[20];
    int n, i, j, least, temp;
    int swaps = 0;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &list[i]);

    for (i = 0; i < n - 1; i++)
    {
        least = i;
        for (j = i + 1; j < n; j++)
            if (list[j] < list[least])
                least = j;
        if (least != i)
        {
            temp = list[i];
            list[i] = list[least];
            list[least] = temp;
            swaps++;
        }
    }

    printf("정렬:");
    for (i = 0; i < n; i++)
        printf(" %d", list[i]);
    printf("\n");
    printf("교환 횟수: %d\n", swaps);
    return 0;
}`,
 h:["안쪽 반복은 j = i + 1부터 n - 1까지 돌며 더 작은 값이 나오면 least를 j로 바꾼다.","교환은 temp를 거쳐 세 줄로 한다. least와 i가 같으면 교환하지 않으니 횟수도 세지 않는다."],
 e:"이미 정렬된 입력은 교환이 0번이다. 같은 값이 있을 때 < 대신 <=를 쓰면 같은 값끼리 불필요한 교환이 생겨 횟수가 달라진다."},
{ch:"ch10", t:"도전 문제: 틱택토 승자 판정", d:"3 x 3 틱택토 보드의 최종 상태를 입력받아 결과를 출력하시오. 보드의 글자는 X, O, 빈 칸을 뜻하는 . 이다.\n요구 사항:\n1. 보드는 char board[3][3]에 저장한다. 글자는 scanf(\" %c\")로 한 글자씩 읽는다.\n2. 가로 3줄, 세로 3줄, 대각선 2줄 중 같은 글자 세 개가 한 줄에 놓이면 그 글자가 승자다.\n3. 승자가 없으면 빈 칸이 남아 있을 때 \"진행 중\", 모두 찼으면 \"무승부\"를 출력한다. 승자가 둘인 입력은 주어지지 않는다.\n입력: 3줄, 줄마다 글자 3개\n출력 형식: X 승 / O 승 / 진행 중 / 무승부\n입력 예:\nXOO\n.X.\nO.X\n출력 예: X 승",
 tests:[{"in":"XOO\n.X.\nO.X\n","out":"X 승\n"},{"in":"XO.\nXO.\n.O.\n","out":"O 승\n"},{"in":"XOX\nXOO\nOXX\n","out":"무승부\n"},{"in":"XO.\n.X.\nO..\n","out":"진행 중\n"},{"in":"OOO\nXX.\nX..\n","out":"O 승\n"},{"in":"..X\nOX.\nXOO\n","out":"X 승\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int is_win(char board[][3], char ch)
{
    int i;

    for (i = 0; i < 3; i++)
    {
        if (board[i][0] == ch && board[i][1] == ch && board[i][2] == ch)
            return 1;
        if (board[0][i] == ch && board[1][i] == ch && board[2][i] == ch)
            return 1;
    }
    if (board[0][0] == ch && board[1][1] == ch && board[2][2] == ch)
        return 1;
    if (board[0][2] == ch && board[1][1] == ch && board[2][0] == ch)
        return 1;
    return 0;
}

int main(void)
{
    char board[3][3];
    int i, j;
    int empty = 0;

    for (i = 0; i < 3; i++)
        for (j = 0; j < 3; j++)
        {
            scanf(" %c", &board[i][j]);
            if (board[i][j] == '.')
                empty++;
        }

    if (is_win(board, 'X'))
        printf("X 승\n");
    else if (is_win(board, 'O'))
        printf("O 승\n");
    else if (empty > 0)
        printf("진행 중\n");
    else
        printf("무승부\n");
    return 0;
}`,
 h:["한 글자를 검사하는 함수 is_win(board, ch)를 만들면 X와 O에 같은 코드를 쓸 수 있다.","for 문 하나로 i번째 가로줄과 i번째 세로줄을 함께 검사하고, 대각선 두 줄은 따로 검사한다."],
 e:"가로, 세로, 대각선 8줄을 모두 확인해야 한다. 가로만 검사하면 세로나 대각선으로 이긴 보드를 놓친다. 승자 검사를 먼저 하고 그다음에 빈 칸으로 진행 중과 무승부를 가른다."},
{ch:"ch11", t:"실전: 포인터로 값 바꾸기", d:"정수 x를 입력받아 포인터 p로 x의 값을 3배로 만든 뒤 1을 더하고, x와 *p를 출력하시오.\n요구 사항:\n1. int *p = &x; 로 p가 x를 가리키게 한다.\n2. 입력 이후 x의 값은 *p로만 바꾼다.\n입력: 정수 x\n출력 형식:\nx = 16\n*p = 16\n입력 예: 5\n출력 예:\nx = 16\n*p = 16",
 tests:[{"in":"5\n","out":"x = 16\n*p = 16\n"},{"in":"0\n","out":"x = 1\n*p = 1\n"},{"in":"-4\n","out":"x = -11\n*p = -11\n"},{"in":"1000000\n","out":"x = 3000001\n*p = 3000001\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int x;
    int *p = &x;

    scanf("%d", &x);
    *p = *p * 3;
    *p = *p + 1;
    printf("x = %d\n", x);
    printf("*p = %d\n", *p);
    return 0;
}`,
 h:["*p는 x 자체이므로 *p = *p * 3; 처럼 쓰면 x가 바뀐다.","두 번에 나눠 써도 되고 *p = *p * 3 + 1; 한 줄로 써도 된다."],
 e:"p가 x를 가리키는 동안 *p의 값과 x의 값은 항상 같다. 어느 쪽으로 바꿔도 다른 쪽에 반영된다."},
{ch:"ch11", t:"실전: swap 함수 만들기", d:"정수 두 개를 입력받아 함수 void swap(int *a, int *b)로 맞바꾼 뒤 출력하시오.\n요구 사항:\n1. main에서는 두 변수의 주소를 swap에 넘긴다.\n2. swap 안에서는 임시 변수를 하나 써서 *a와 *b를 맞바꾼다.\n입력: 정수 두 개\n출력 형식: a=7 b=3\n입력 예: 3 7\n출력 예: a=7 b=3",
 tests:[{"in":"3 7\n","out":"a=7 b=3\n"},{"in":"5 5\n","out":"a=5 b=5\n"},{"in":"-5 5\n","out":"a=5 b=-5\n"},{"in":"0 -1\n","out":"a=-1 b=0\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

void swap(int *a, int *b)
{
    int tmp;

    tmp = *a;
    *a = *b;
    *b = tmp;
}

int main(void)
{
    int a, b;

    scanf("%d %d", &a, &b);
    swap(&a, &b);
    printf("a=%d b=%d\n", a, b);
    return 0;
}`,
 h:["swap(&a, &b);로 호출한다. 받는 쪽 매개변수는 int *a, int *b다.","tmp = *a; *a = *b; *b = tmp; 순서로 쓴다."],
 e:"함수 안의 a와 b는 main의 a, b와 이름만 같은 별개 변수(포인터)다. 주소로 가리키는 원본을 바꾸므로 main의 값이 바뀐다."},
{ch:"ch11", t:"실전: 포인터로 배열 합계", d:"정수 n개를 입력받아 합계를 출력하시오. 합계는 함수 int sum_array(const int *p, int n)가 구한다.\n요구 사항:\n1. sum_array 안에서는 대괄호 [] 대신 포인터 연산(*p, p++ 또는 *(p + i))만 쓴다.\n2. 값은 크기 10의 int 배열에 저장한다 (n은 1 이상 10 이하).\n입력: 첫 줄에 n, 다음 줄에 정수 n개\n출력 형식: 합계: 15\n입력 예:\n5\n1 2 3 4 5\n출력 예: 합계: 15",
 tests:[{"in":"5\n1 2 3 4 5\n","out":"합계: 15\n"},{"in":"1\n-9\n","out":"합계: -9\n"},{"in":"4\n-3 3 -3 3\n","out":"합계: 0\n"},{"in":"10\n10 20 30 40 50 60 70 80 90 100\n","out":"합계: 550\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int sum_array(const int *p, int n)
{
    int i;
    int sum = 0;

    for (i = 0; i < n; i++)
        sum += *p++;
    return sum;
}

int main(void)
{
    int a[10];
    int n, i;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &a[i]);
    printf("합계: %d\n", sum_array(a, n));
    return 0;
}`,
 h:["배열 이름 a를 그대로 넘기면 함수의 p가 첫 원소를 가리킨다.","sum += *p++; 는 현재 값을 더하고 p를 다음 칸으로 옮긴다."],
 e:"const int *p는 p가 가리키는 값을 바꾸지 못하게 한다. 합계만 구하는 함수라서 원본 보호를 위해 붙였다."},
{ch:"ch11", t:"실전: 최댓값의 위치를 포인터로 반환", d:"정수 n개를 입력받아 최댓값과 그 인덱스를 출력하시오. 같은 최댓값이 여럿이면 처음 나온 위치를 출력한다.\n요구 사항:\n1. 함수 int *find_max(int *a, int n)는 최댓값 원소의 주소를 반환한다.\n2. main은 반환된 포인터 p로 값 *p를 출력하고, p - a로 인덱스를 구한다.\n3. 값은 크기 10의 int 배열에 저장한다 (n은 1 이상 10 이하).\n입력: 첫 줄에 n, 다음 줄에 정수 n개\n출력 형식:\n최댓값: 41\n위치: 1\n입력 예:\n6\n3 41 7 41 12 5\n출력 예:\n최댓값: 41\n위치: 1",
 tests:[{"in":"6\n3 41 7 41 12 5\n","out":"최댓값: 41\n위치: 1\n"},{"in":"1\n-7\n","out":"최댓값: -7\n위치: 0\n"},{"in":"4\n-5 -2 -9 -2\n","out":"최댓값: -2\n위치: 1\n"},{"in":"5\n1 2 3 4 5\n","out":"최댓값: 5\n위치: 4\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int *find_max(int *a, int n)
{
    int i;
    int *max = a;

    for (i = 1; i < n; i++)
        if (a[i] > *max)
            max = &a[i];
    return max;
}

int main(void)
{
    int a[10];
    int n, i;
    int *p;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &a[i]);

    p = find_max(a, n);
    printf("최댓값: %d\n", *p);
    printf("위치: %d\n", (int)(p - a));
    return 0;
}`,
 h:["max를 첫 원소의 주소 a로 시작해서, a[i] > *max이면 max = &a[i];로 바꾼다.","같은 값일 때 바꾸지 않으려면 >= 가 아니라 > 로 비교한다. 두 주소의 차 p - a가 인덱스다."],
 e:"포인터를 반환하면 값과 위치를 한꺼번에 알려 줄 수 있다. 지역 변수의 주소를 반환하면 안 되지만 여기서는 main의 배열 원소 주소라서 안전하다."},
{ch:"ch11", t:"실전: 몫과 나머지 한꺼번에 구하기", d:"정수 a와 0이 아닌 정수 b를 입력받아 a를 b로 나눈 몫과 나머지를 출력하시오.\n요구 사항:\n1. 함수 void divide(int a, int b, int *q, int *r)가 몫과 나머지를 q, r이 가리키는 변수에 저장한다.\n2. main은 두 결과를 담을 변수의 주소를 넘긴다.\n3. 음수가 들어와도 C의 / 와 % 연산 결과를 그대로 출력한다.\n입력: 정수 a, b\n출력 형식:\n몫: 3\n나머지: 2\n입력 예: 17 5\n출력 예:\n몫: 3\n나머지: 2",
 tests:[{"in":"17 5\n","out":"몫: 3\n나머지: 2\n"},{"in":"-17 5\n","out":"몫: -3\n나머지: -2\n"},{"in":"17 -5\n","out":"몫: -3\n나머지: 2\n"},{"in":"0 7\n","out":"몫: 0\n나머지: 0\n"},{"in":"4 9\n","out":"몫: 0\n나머지: 4\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

void divide(int a, int b, int *q, int *r)
{
    *q = a / b;
    *r = a % b;
}

int main(void)
{
    int a, b;
    int quo, rem;

    scanf("%d %d", &a, &b);
    divide(a, b, &quo, &rem);
    printf("몫: %d\n", quo);
    printf("나머지: %d\n", rem);
    return 0;
}`,
 h:["main에서 quo와 rem 변수를 만들어 &quo, &rem을 인수로 넘긴다.","함수 안에서는 *q = a / b; *r = a % b; 로 결과를 저장한다."],
 e:"return은 값 하나만 돌려주므로 결과가 둘일 때는 주소를 받는 방식이 필요하다. C에서 나눗셈은 0 쪽으로 버리므로 -17 / 5는 -3, -17 % 5는 -2다."},
{ch:"ch11", t:"실전: 포인터 두 개로 배열 뒤집기", d:"정수 n개를 입력받아 배열 안에서 순서를 뒤집은 뒤 출력하시오.\n요구 사항:\n1. 함수 void reverse(int *a, int n)가 배열 원본을 뒤집는다.\n2. 함수 안에서는 맨 앞을 가리키는 포인터 left와 맨 뒤를 가리키는 포인터 right를 만들어, 서로 마주 보며 값을 교환한다.\n3. 값은 크기 10의 int 배열에 저장한다 (n은 1 이상 10 이하). 출력은 공백으로 구분해 한 줄에 쓴다.\n입력: 첫 줄에 n, 다음 줄에 정수 n개\n출력 형식: 뒤집은 값들\n입력 예:\n5\n1 2 3 4 5\n출력 예: 5 4 3 2 1",
 tests:[{"in":"5\n1 2 3 4 5\n","out":"5 4 3 2 1\n"},{"in":"1\n9\n","out":"9\n"},{"in":"2\n-1 8\n","out":"8 -1\n"},{"in":"10\n3 1 4 1 5 9 2 6 5 3\n","out":"3 5 6 2 9 5 1 4 1 3\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

void reverse(int *a, int n)
{
    int *left = a;
    int *right = a + n - 1;
    int tmp;

    while (left < right)
    {
        tmp = *left;
        *left = *right;
        *right = tmp;
        left++;
        right--;
    }
}

int main(void)
{
    int a[10];
    int n, i;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &a[i]);

    reverse(a, n);
    for (i = 0; i < n; i++)
    {
        printf("%d", a[i]);
        if (i < n - 1)
            printf(" ");
    }
    printf("\n");
    return 0;
}`,
 h:["left는 a, right는 a + n - 1로 시작한다.","left < right인 동안 두 값을 교환하고 left++, right--로 안쪽으로 한 칸씩 좁힌다."],
 e:"left와 right가 만나거나 지나치면 끝낸다. 원소가 홀수 개일 때 가운데 원소는 자기 자신과 바꿀 필요가 없고, 짝수 개일 때는 두 포인터가 엇갈리며 끝난다."},
{ch:"ch11", t:"Lab: 이미지 밝기 조절", d:"r행 c열 이미지의 픽셀 값(0~255)과 조절값 d를 입력받아, 모든 픽셀에 d를 더한 결과를 출력하시오. 결과가 255보다 크면 255, 0보다 작으면 0으로 맞춘다.\n요구 사항:\n1. 이미지는 int image[5][5]에 저장한다 (r과 c는 1 이상 5 이하).\n2. 한 행의 픽셀을 처리할 때는 int *p = image[i]; 로 행의 시작을 가리키고 p++로 옮기며 *p를 바꾼다.\n입력: 첫 줄에 r c d, 다음 r줄에 픽셀 c개씩\n출력 형식: 행마다 픽셀을 공백으로 구분해 한 줄에 출력\n입력 예:\n2 3 50\n10 100 220\n0 255 128\n출력 예:\n60 150 255\n50 255 178",
 tests:[{"in":"2 3 50\n10 100 220\n0 255 128\n","out":"60 150 255\n50 255 178\n"},{"in":"2 2 -60\n30 100\n255 60\n","out":"0 40\n195 0\n"},{"in":"1 1 0\n77\n","out":"77\n"},{"in":"3 4 10\n250 0 5 100\n1 2 3 4\n245 246 247 255\n","out":"255 10 15 110\n11 12 13 14\n255 255 255 255\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int image[5][5];
    int r, c, d, i, j;
    int *p;

    scanf("%d %d %d", &r, &c, &d);
    for (i = 0; i < r; i++)
        for (j = 0; j < c; j++)
            scanf("%d", &image[i][j]);

    for (i = 0; i < r; i++)
    {
        p = image[i];
        for (j = 0; j < c; j++)
        {
            *p += d;
            if (*p > 255)
                *p = 255;
            if (*p < 0)
                *p = 0;
            p++;
        }
    }

    for (i = 0; i < r; i++)
    {
        for (j = 0; j < c; j++)
        {
            printf("%d", image[i][j]);
            if (j < c - 1)
                printf(" ");
        }
        printf("\n");
    }
    return 0;
}`,
 h:["행마다 p = image[i]; 로 시작 위치를 다시 잡는다. 선언은 5 x 5이므로 입력이 2 x 3이어도 행 사이에 빈 칸이 있다.","*p += d; 다음에 255보다 크면 255로, 0보다 작으면 0으로 고친다."],
 e:"2차원 배열은 행 길이(5)만큼씩 이어져 있으므로 c가 5보다 작을 때 첫 픽셀에서 r * c번 이동하면 엉뚱한 칸을 지난다. 행마다 시작 포인터를 새로 잡아야 한다."},
{ch:"ch11", t:"도전 문제: 센서 데이터 통계", d:"자율주행 자동차의 거리 센서가 측정한 값 n개를 입력받아 최솟값, 최댓값, 평균을 출력하시오. 값은 정수이고 평균은 소수점 둘째 자리까지(%.2f) 출력한다.\n요구 사항:\n1. 함수 void get_stats(const int *data, int n, int *min, int *max, double *avg)가 세 결과를 한꺼번에 계산해 min, max, avg가 가리키는 변수에 저장한다.\n2. 값은 크기 20의 int 배열에 저장한다 (n은 1 이상 20 이하).\n입력: 첫 줄에 n, 다음 줄에 정수 n개\n출력 형식:\n최소: 3\n최대: 90\n평균: 41.33\n입력 예:\n3\n3 90 31\n출력 예:\n최소: 3\n최대: 90\n평균: 41.33",
 tests:[{"in":"3\n3 90 31\n","out":"최소: 3\n최대: 90\n평균: 41.33\n"},{"in":"1\n42\n","out":"최소: 42\n최대: 42\n평균: 42.00\n"},{"in":"4\n-5 -9 -1 -3\n","out":"최소: -9\n최대: -1\n평균: -4.50\n"},{"in":"5\n10 20 30 40 51\n","out":"최소: 10\n최대: 51\n평균: 30.20\n"}],
 sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

void get_stats(const int *data, int n, int *min, int *max, double *avg)
{
    int i;
    int sum = 0;

    *min = data[0];
    *max = data[0];
    for (i = 0; i < n; i++)
    {
        if (data[i] < *min)
            *min = data[i];
        if (data[i] > *max)
            *max = data[i];
        sum += data[i];
    }
    *avg = (double)sum / n;
}

int main(void)
{
    int data[20];
    int n, i;
    int min, max;
    double avg;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &data[i]);

    get_stats(data, n, &min, &max, &avg);
    printf("최소: %d\n", min);
    printf("최대: %d\n", max);
    printf("평균: %.2f\n", avg);
    return 0;
}`,
 h:["*min과 *max를 data[0]으로 시작한다. 0으로 시작하면 음수만 있는 입력에서 최댓값이 틀린다.","평균은 합계를 double로 바꿔 n으로 나눈 값을 *avg에 저장한다."],
 e:"함수 하나가 세 값을 돌려줘야 하므로 결과를 담을 변수의 주소를 받는다. 포인터 매개변수 앞의 * 를 빠뜨리면 main의 변수가 채워지지 않는다."}
]});
(function(o){G.lb.push(...o.lb);G.fc.push(...o.fc);})({lb:[
 {ch:"ch12", t:"예제: 문자열 복사", d:"문자 배열 src의 문자열을 반복문으로 dst에 한 글자씩 복사한다. 복사가 끝난 뒤 dst에 끝 표시를 직접 붙여야 문자열이 된다.\n출력 예:\n원본: The worst things to eat\n복사본: The worst things to eat",
  s:R`#include <stdio.h>

int main(void)
{
    char src[] = "The worst things to eat";
    char dst[100];
    int i;

    ⟦for (i = 0; src[i] != '\0'; i++)¦for (i = 0; src[i] != 0; i++)¦for (i = 0; src[i]; i++)⟧   // 끝 표시 전까지 반복
        dst[i] = src[i];
    ⟦dst[i] = '\0';¦dst[i] = 0;⟧   // 복사본의 끝 표시
    printf("원본: %s\n", src);
    printf("복사본: %s\n", dst);
    return 0;
}`,
  x:["src의 끝 표시 '\\0' 앞까지만 한 글자씩 복사하도록 반복한다.","반복이 끝났을 때 i는 끝 표시가 들어갈 위치다. 이 칸에 NULL 문자를 직접 넣어야 dst가 문자열이 된다."],
  e:"for 문이 끝 표시를 만나면 멈추므로 NULL 문자는 복사되지 않는다. dst[i] = '\\0'을 빼면 %s가 끝을 찾지 못하고 쓰레기 값까지 출력한다. strcpy가 하는 일이 이것이다."},
 {ch:"ch12", t:"Lab: 공백 문자 삭제 함수", d:"문자열에서 공백을 모두 지우는 delete_space()를 완성한다. 읽는 위치 i와 쓰는 위치 j를 따로 두고, 공백이 아닌 문자만 앞으로 당겨 저장한다.\n출력 예: abcd",
  s:R`#include <stdio.h>

void delete_space(char s[])
{
    int i = 0, j = 0;

    while (s[i] != '\0') {
        if (s[i] != ' ') {
            ⟦s[j] = s[i];⟧   // 앞 빈자리로 당겨 저장
            j++;
        }
        i++;
    }
    ⟦s[j] = '\0';¦s[j] = 0;⟧   // 줄어든 문자열의 끝 표시
}

int main(void)
{
    char str[100] = "a b  c d";

    delete_space(str);
    printf("%s\n", str);
    return 0;
}`,
  x:["공백이 아닌 문자 s[i]를 쓰는 위치 s[j]에 저장한다.","새 문자열은 j글자로 끝나므로 s[j]에 NULL 문자를 넣는다. 원래 문자열의 끝 표시는 뒤쪽 칸에 그대로 남아 있다."],
  e:"i는 모든 문자를 훑고 j는 공백이 아닌 문자가 나올 때만 늘어난다. 마지막에 s[j]에 끝 표시를 넣지 않으면 앞에서 당겨 온 글자 뒤에 원래 문자열의 나머지가 이어 나온다."},
 {ch:"ch12", t:"Lab: 문자열 안의 특정 문자 개수 세기", d:"str_chr()는 문자열 s에서 문자 c가 몇 번 나오는지 센다. \"I love you!\"를 두 가지 문자로 조사한다.\n출력 예:\no의 개수: 2\n공백의 개수: 2",
  s:R`#include <stdio.h>

int str_chr(char *s, int c)
{
    int i, count = 0;

    for (i = 0; s[i] != '\0'; i++)
        ⟦if (s[i] == c)¦if (c == s[i])⟧   // 찾는 문자와 같은지 검사
            ⟦count++;¦++count;¦count += 1;¦count = count + 1;⟧   // 개수 증가
    return count;
}

int main(void)
{
    char str[] = "I love you!";

    printf("o의 개수: %d\n", str_chr(str, 'o'));
    printf("공백의 개수: %d\n", str_chr(str, ' '));
    return 0;
}`,
  x:["문자열의 i번째 문자가 c와 같은지 비교한다.","같을 때만 개수를 1 늘린다."],
  e:"문자열은 NULL 문자 전까지 한 글자씩 훑으면 된다. 'o'는 love와 you에 하나씩 있어 2이고, 공백은 단어 사이에 2개 있다."},
 {ch:"ch12", t:"Lab: 단어 세기", d:"count_word()는 스위치 변수 waiting으로 단어의 시작을 잡아 단어 수를 센다. 알파벳이 아닌 문자는 모두 단어 사이의 구분으로 본다.\n출력 예:\n단어의 개수: 3\n단어의 개수: 2",
  s:R`#include <stdio.h>
#include <ctype.h>

int count_word(char *s)
{
    int i, wc = 0, waiting = 1;

    for (i = 0; s[i] != '\0'; i++)
        ⟦if (isalpha(s[i]))¦if (isalpha(s[i]) != 0)⟧   // 알파벳인지 검사
        {
            if (waiting)
            {
                wc++;
                ⟦waiting = 0;⟧   // 단어를 읽는 중
            }
        }
        else
            waiting = 1;
    return wc;
}

int main(void)
{
    printf("단어의 개수: %d\n", count_word("the c book..."));
    printf("단어의 개수: %d\n", count_word("  Hi,  there!! "));
    return 0;
}`,
  x:["ctype.h의 isalpha()로 알파벳인지 검사한다. 알파벳이 아니면 else 쪽으로 간다.","새 단어를 센 뒤에는 waiting을 0으로 바꿔, 같은 단어의 나머지 글자에서 다시 세지 않게 한다."],
  e:"waiting이 1일 때 알파벳을 만나면 새 단어가 시작된 것이다. 단어 안에서는 0으로 두고, 알파벳이 아닌 문자를 만나면 다시 1로 돌려 다음 단어를 기다린다."},
 {ch:"ch12", t:"Lab: 영상 파일 이름 자동 생성", d:"반복문 안에서 strcpy, sprintf, strcat으로 image0.jpg부터 image3.jpg까지 파일 이름을 만든다.\n출력 예:\nimage0.jpg\nimage1.jpg\nimage2.jpg\nimage3.jpg",
  s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>

int main(void)
{
    char filename[100];
    char s[100];
    int i;

    for (i = 0; i < 4; i++) {
        ⟦strcpy(filename, "image");⟧   // 기본 이름 복사
        ⟦sprintf(s, "%d", i);⟧   // 번호를 문자열로 변환
        ⟦strcat(filename, s);⟧   // 번호 이어 붙이기
        strcat(filename, ".jpg");
        printf("%s\n", filename);
    }
    return 0;
}`,
  x:["filename에 기본 이름 \"image\"를 새로 복사한다. 이어 붙이기만 하면 반복마다 이름이 계속 길어진다.","정수 i를 문자열 s로 바꾸려면 sprintf를 쓴다.","번호 문자열 s를 filename 뒤에 이어 붙인다."],
  e:"strcpy로 이름을 초기화하고 sprintf로 번호를 문자열로 만든 뒤 strcat으로 차례로 붙인다. 첫 줄의 strcpy가 없으면 image0.jpg의 뒤에 image1.jpg가 계속 붙는다."},
 {ch:"ch12", t:"예제: 문자열 검색 strstr", d:"strstr()은 문자열 안에서 부분 문자열이 처음 나오는 곳의 주소를 돌려준다. 그 주소에서 문자열 시작 주소를 빼면 위치(인덱스)가 된다.\n출력 예:\n첫번째 joy의 위치: 2\nxyz는 발견되지 않았음",
  s:R`#include <stdio.h>
#include <string.h>

int main(void)
{
    char s[] = "A joy that's shared is a joy made double";
    char sub[] = "joy";
    char *p;
    int loc;

    ⟦p = strstr(s, sub);⟧   // 부분 문자열 검색
    if (p != NULL)
    {
        ⟦loc = (int)(p - s);¦loc = p - s;⟧   // 주소 차이로 위치 계산
        printf("첫번째 %s의 위치: %d\n", sub, loc);
    }
    p = strstr(s, "xyz");
    if (p == NULL)
        printf("xyz는 발견되지 않았음\n");
    return 0;
}`,
  x:["s 안에서 sub가 처음 나오는 곳을 찾아 포인터 p에 저장한다.","p는 찾은 곳의 주소이고 s는 시작 주소이므로 둘의 차이가 위치다."],
  e:"strstr은 찾으면 그 위치의 주소를, 없으면 NULL을 돌려준다. \"A joy\"에서 j는 앞에서 2칸 떨어져 있으므로 위치는 2다."},
 {ch:"ch12", t:"예제: 토큰 분리 strtok", d:"strtok()으로 문자열을 구분자(공백과 쉼표) 기준으로 나눈다. 첫 호출에만 문자열을 넘기고 이후에는 NULL을 넘긴다. 연속된 구분자는 하나로 본다.\n출력 예:\n토큰 1: apple\n토큰 2: banana\n토큰 3: cherry\n토큰 4: date",
  s:R`#include <stdio.h>
#include <string.h>

int main(void)
{
    char s[] = "apple,banana cherry,,date";
    char seps[] = " ,";
    char *token;
    int n = 0;

    ⟦token = strtok(s, seps);⟧   // 첫 번째 토큰
    while (token != NULL)
    {
        n++;
        printf("토큰 %d: %s\n", n, token);
        ⟦token = strtok(NULL, seps);⟧   // 다음 토큰
    }
    return 0;
}`,
  x:["처음에는 분리할 문자열 s와 구분자 seps를 넘겨 첫 토큰을 얻는다.","이어지는 호출에서는 첫 인수를 NULL로 하여 앞 호출이 멈춘 곳부터 계속한다."],
  e:"strtok은 s 안의 구분자를 NULL 문자로 바꿔 가며 토큰의 시작 주소를 돌려준다. 더 읽을 토큰이 없으면 NULL을 돌려주므로 while 조건이 거짓이 된다. 쉼표가 두 개 이어진 곳은 빈 토큰 없이 건너뛴다."},
 {ch:"ch12", t:"예제: 문자열과 수치의 변환", d:"sscanf, sprintf, atof로 문자열과 수치를 서로 바꾼다.\n출력 예:\n문자열 s: 101\n합: 113.93",
  s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    char s[20] = "100";
    char s2[] = "12.93";
    int value;
    double d;

    ⟦sscanf(s, "%d", &value);⟧   // 문자열을 정수로 변환
    value++;
    ⟦sprintf(s, "%d", value);⟧   // 정수를 문자열로 변환
    printf("문자열 s: %s\n", s);
    ⟦d = atof(s2);⟧   // 문자열을 실수로 변환
    printf("합: %.2f\n", d + value);
    return 0;
}`,
  x:["sscanf는 scanf와 같지만 키보드 대신 문자열에서 읽는다.","sprintf는 printf와 같지만 화면 대신 문자 배열에 쓴다.","stdlib.h의 atof()는 문자열을 double 값으로 바꾼다."],
  e:"s의 \"100\"을 정수 100으로 읽어 1을 더한 뒤 다시 문자열 \"101\"로 만들었다. \"12.93\"은 atof로 실수가 되어 101과 더해 113.93이 된다."},
 {ch:"ch12", t:"예제: 2차원 문자 배열과 포인터 배열", d:"문자열 세 개를 2차원 문자 배열 s와 포인터 배열 t에 각각 저장한다. 2차원 배열의 문자열은 고칠 수 있다.\n출력 예:\n0: init init\n1: open open\n2: close close\nOpen",
  s:R`#include <stdio.h>

int main(void)
{
    int i;
    ⟦char s[3][6] = { "init", "open", "close" };¦char s[3][6] = {"init", "open", "close"};⟧   // 행마다 6칸인 2차원 배열
    ⟦char *t[3] = { "init", "open", "close" };¦char* t[3] = { "init", "open", "close" };⟧   // 문자열 상수를 가리키는 포인터 배열

    for (i = 0; i < 3; i++)
        printf("%d: %s %s\n", i, s[i], t[i]);
    ⟦s[1][0] = 'O';⟧   // 두 번째 문자열의 첫 글자 변경
    printf("%s\n", s[1]);
    return 0;
}`,
  x:["문자열 3개를 담는 2차원 배열은 행이 3개, 열은 가장 긴 문자열 \"close\"와 NULL 문자를 합쳐 6칸이다.","포인터 배열은 char * 3개짜리 배열이며 각 원소가 문자열 상수를 가리킨다.","2차원 배열의 문자열은 배열의 내용이므로 s[1][0]에 대입해 첫 글자를 바꿀 수 있다. t[1][0]에 대입하는 것은 문자열 상수를 고치는 것이라 안 된다."],
  e:"s는 문자를 18개 가진 배열이어서 내용을 바꿀 수 있고, t의 문자열은 읽기 전용 상수다. 그래서 s[1][0] = 'O'는 되지만 t[1][0] = 'O'는 쓰면 안 된다."},
 {ch:"ch12", t:"Lab: 시저 암호 encrypt()", d:"소문자의 아스키 코드값에 shift를 더해 암호화한다. 'z'를 넘으면 26을 빼서 'a' 쪽으로 돌리고, 소문자가 아닌 문자는 그대로 둔다.\n출력 예: 암호화된 문자열: phhw dw abc!",
  s:R`#include <stdio.h>

void encrypt(char cipher[], int shift)
{
    int i = 0;

    while (cipher[i] != '\0') {
        if (cipher[i] >= 'a' && cipher[i] <= 'z') {
            ⟦cipher[i] += shift;¦cipher[i] = cipher[i] + shift;⟧   // 코드값 이동
            ⟦if (cipher[i] > 'z')⟧   // 알파벳 범위를 넘었는지 검사
                ⟦cipher[i] -= 26;¦cipher[i] = cipher[i] - 26;⟧   // 처음으로 되돌림
        }
        i++;
    }
}

int main(void)
{
    char text[] = "meet at xyz!";

    encrypt(text, 3);
    printf("암호화된 문자열: %s\n", text);
    return 0;
}`,
  x:["문자의 아스키 코드값에 shift를 더하면 알파벳이 shift칸 뒤로 밀린다.","더한 값이 'z'보다 크면 알파벳 범위를 벗어난 것이다.","알파벳은 26개이므로 26을 빼면 'a' 쪽으로 돌아온다."],
  e:"x, y, z는 3칸 밀면 'z'를 넘어가므로 26을 빼서 a, b, c가 된다. 'meet at xyz!'는 'phhw dw abc!'가 되고 공백과 느낌표는 그대로다."},
 {ch:"ch12", t:"Mini Project: 행맨 check()", d:"행맨 게임의 check()는 추측한 글자가 정답 solution의 어디에 있든 answer의 같은 위치를 그 글자로 채우고, 완성되었으면 1을 돌려준다. e, t, z, m, a를 차례로 추측한 결과다.\n출력 예:\ne: _ee_ __\nt: _eet _t\nz: _eet _t\nm: meet _t\na: meet at",
  s:R`#include <stdio.h>
#include <string.h>

int check(char s[], char a[], char ch)
{
    int i;

    for (i = 0; s[i] != '\0'; i++)
        ⟦if (s[i] == ch)¦if (ch == s[i])⟧   // 추측한 글자와 같은 위치 검사
            ⟦a[i] = ch;⟧   // 맞힌 글자 채우기
    if (strcmp(s, a) == 0)
        return 1;
    else
        return 0;
}

int main(void)
{
    char solution[] = "meet at";
    char answer[] = "____ __";
    char guesses[] = "etzma";
    int i, done;

    for (i = 0; guesses[i] != '\0'; i++) {
        done = check(solution, answer, guesses[i]);
        printf("%c: %s\n", guesses[i], answer);
        if (done)
            break;
    }
    return 0;
}`,
  x:["solution의 i번째 글자가 추측한 ch와 같은지 검사한다.","같은 위치의 answer[i]를 ch로 바꿔 맞힌 글자를 보여 준다."],
  e:"같은 글자가 여러 곳에 있으면 한꺼번에 채워진다. 'e'는 두 곳, 't'는 두 곳에 채워지고 마지막 'a'에서 두 문자열이 같아져 check가 1을 돌려주므로 반복을 끝낸다. 틀린 글자 z는 아무것도 바꾸지 못한다."},
 {ch:"ch13", t:"예제: 구조체 선언과 멤버 참조", d:"학번, 이름, 학점을 하나로 묶은 구조체 student를 선언하고, 변수를 만들어 멤버에 값을 넣은 뒤 출력한다.\n출력 예:\n학번: 20190001\n이름: Hong\n학점: 4.3",
  s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>

struct student {
    int number;
    char name[10];
    double grade;
};

int main(void)
{
    ⟦struct student s;⟧   // 구조체 변수 선언

    s.number = 20190001;
    ⟦strcpy(s.name, "Hong");⟧   // 이름 문자열 대입
    s.grade = 4.3;

    printf("학번: %d\n", s.number);
    printf("이름: %s\n", s.name);
    printf("학점: %.1f\n", s.grade);
    return 0;
}`,
  x:["구조체 변수는 struct 다음에 태그 이름 student를 쓰고 변수 이름을 붙여 선언한다.","name은 문자 배열 멤버라서 =로 문자열을 넣을 수 없다. strcpy로 복사한다."],
  e:"멤버는 점(.) 연산자로 참조한다. 숫자 멤버는 =로 바로 대입하지만 문자 배열 멤버는 strcpy로 복사해야 한다."},
 {ch:"ch13", t:"예제: 구조체를 멤버로 가지는 구조체", d:"student 구조체 안에 생년월일을 나타내는 date 구조체를 멤버로 둔다. 안쪽 멤버는 점 연산자를 두 번 써서 참조한다.\n출력 예: Kim의 생년월일: 1990년 3월 20일",
  s:R`#include <stdio.h>

struct date {
    int year;
    int month;
    int day;
};

struct student {
    int number;
    char name[10];
    ⟦struct date dob;⟧   // 구조체 멤버
    double grade;
};

int main(void)
{
    struct student s1 = { 24, "Kim", { 1983, 3, 29 }, 4.3 };

    ⟦s1.dob.year = 1990;⟧   // 멤버의 멤버 참조
    s1.dob.month = 3;
    s1.dob.day = 20;

    printf("%s의 생년월일: %d년 %d월 %d일\n", s1.name, s1.dob.year, s1.dob.month, s1.dob.day);
    return 0;
}`,
  x:["구조체 안에 구조체를 넣으려면 멤버로 struct date 변수 dob를 선언한다.","s1의 멤버 dob의 멤버 year에 접근하므로 점 연산자를 두 번 쓴다."],
  e:"중괄호 초기화에서도 안쪽 구조체는 중괄호를 한 겹 더 쓴다. 이후 year만 1990으로 바꿨으므로 month와 day를 대입한 값과 함께 1990년 3월 20일이 된다."},
 {ch:"ch13", t:"Lab: 사각형의 너비와 높이", d:"사각형을 왼쪽 위 점 p1과 오른쪽 아래 점 p2로 나타내는 구조체 rect에서 너비, 높이, 면적, 둘레를 구한다.\n출력 예:\n너비 5, 높이 3\n면적은 15이고 둘레는 16입니다.",
  s:R`#include <stdio.h>

struct point {
    int x;
    int y;
};

struct rect {
    struct point p1;
    struct point p2;
};

int main(void)
{
    struct rect r = { { 1, 2 }, { 6, 5 } };
    int w, h;

    ⟦w = r.p2.x - r.p1.x;⟧   // 너비는 x 좌표의 차
    ⟦h = r.p2.y - r.p1.y;⟧   // 높이는 y 좌표의 차
    printf("너비 %d, 높이 %d\n", w, h);
    printf("면적은 %d이고 둘레는 %d입니다.\n", w * h, 2 * w + 2 * h);
    return 0;
}`,
  x:["너비는 오른쪽 아래 점의 x에서 왼쪽 위 점의 x를 뺀 값이다.","높이는 두 점의 y 좌표 차이다. x를 빼면 너비와 같은 값이 나온다."],
  e:"r.p2.x처럼 점 연산자를 이어 써서 안쪽 구조체의 멤버를 읽는다. 너비 5와 높이 3은 서로 다르므로 x와 y를 잘못 쓰면 면적과 둘레가 달라진다."},
 {ch:"ch13", t:"예제: 구조체 변수의 대입과 비교", d:"구조체끼리는 =로 대입할 수 있지만 ==로 비교할 수는 없다. 비교는 멤버를 하나씩 해야 한다.\n출력 예:\n대입 전: 다르다\n대입 후: 같다",
  s:R`#include <stdio.h>

struct point {
    int x;
    int y;
};

int main(void)
{
    struct point p1 = { 10, 20 };
    struct point p2 = { 30, 40 };

    if (p1.x == p2.x && p1.y == p2.y)
        printf("대입 전: 같다\n");
    else
        printf("대입 전: 다르다\n");
    ⟦p2 = p1;⟧   // 멤버 전체 복사
    ⟦if ((p1.x == p2.x) && (p1.y == p2.y))¦if (p1.x == p2.x && p1.y == p2.y)⟧   // 멤버를 하나씩 비교
        printf("대입 후: 같다\n");
    else
        printf("대입 후: 다르다\n");
    return 0;
}`,
  x:["구조체 변수끼리 =를 쓰면 모든 멤버가 한꺼번에 복사된다.","p1 == p2는 컴파일 오류다. x와 y를 각각 비교해 둘 다 같을 때만 같다고 본다."],
  e:"대입 전에는 값이 다르므로 다르다가 출력되고, 대입 뒤에는 p2가 p1의 복사본이 되어 같다가 출력된다."},
 {ch:"ch13", t:"예제: 구조체 포인터와 -> 연산자", d:"구조체의 주소를 포인터에 저장하고, 포인터로 멤버를 참조한다.\n출력 예:\n20190001 Hong 4.5\n20190001 Hong 4.5",
  s:R`#include <stdio.h>

struct student {
    int number;
    char name[20];
    double grade;
};

int main(void)
{
    struct student s = { 20190001, "Hong", 4.5 };
    ⟦struct student *p;¦struct student* p;⟧   // 구조체 포인터 선언

    ⟦p = &s;⟧   // s의 주소 저장
    printf("%d %s %.1f\n", s.number, s.name, s.grade);
    ⟦printf("%d %s %.1f\n", p->number, p->name, p->grade);¦printf("%d %s %.1f\n", (*p).number, (*p).name, (*p).grade);⟧   // 포인터로 멤버 참조
    return 0;
}`,
  x:["구조체를 가리키는 포인터는 struct student *p처럼 선언한다.","p에 변수 s의 주소를 대입한다.","포인터가 가리키는 구조체의 멤버는 p->number처럼 화살표 연산자로 참조한다. (*p).number와 같은 뜻이다."],
  e:"p->number는 (*p).number를 줄여 쓴 것이다. 점 연산자가 *보다 우선하므로 (*p)에 괄호가 꼭 필요하다."},
 {ch:"ch13", t:"예제: 값 전달과 주소 전달", d:"구조체를 값으로 넘기면 복사본이 바뀌고, 주소로 넘기면 원본이 바뀐다.\n출력 예:\n복사본 안: 999\n값으로 전달 후: 1\n주소로 전달 후: 999",
  s:R`#include <stdio.h>

struct student {
    int number;
    char name[20];
    double grade;
};

void change_copy(struct student s)
{
    s.number = 999;
    printf("복사본 안: %d\n", s.number);
}

⟦void change_orig(struct student *p)¦void change_orig(struct student* p)⟧   // 주소를 받는 함수 머리
{
    ⟦p->number = 999;¦(*p).number = 999;⟧   // 원본 수정
}

int main(void)
{
    struct student a = { 1, "hong", 3.8 };

    change_copy(a);
    printf("값으로 전달 후: %d\n", a.number);
    ⟦change_orig(&a);⟧   // 주소 전달
    printf("주소로 전달 후: %d\n", a.number);
    return 0;
}`,
  x:["원본을 바꾸려면 구조체의 주소를 받는 포인터 매개 변수가 필요하다.","포인터가 가리키는 원본의 number를 999로 바꾼다.","함수에 a의 주소 &a를 넘긴다."],
  e:"값 전달은 구조체 전체가 복사되어 함수 안에서 바꿔도 main의 a는 그대로다. 주소를 넘기면 함수가 원본에 접근하므로 값이 바뀐다. 구조체가 크면 주소로 넘기는 편이 복사 비용도 줄인다."},
 {ch:"ch13", t:"Lab: 벡터 연산 get_vector_sum()", d:"두 벡터를 구조체로 받아 합을 구조체로 돌려주는 함수를 완성한다.\n출력 예: 벡터의 합은 (7.0, 9.0)입니다.",
  s:R`#include <stdio.h>

struct vector {
    float x;
    float y;
};

struct vector get_vector_sum(struct vector a, struct vector b)
{
    struct vector result;

    ⟦result.x = a.x + b.x;¦result.x = b.x + a.x;⟧   // x 성분의 합
    result.y = a.y + b.y;
    ⟦return result;⟧   // 구조체 반환
}

int main(void)
{
    struct vector a = { 2.0, 3.0 };
    struct vector b = { 5.0, 6.0 };
    struct vector sum;

    sum = get_vector_sum(a, b);
    printf("벡터의 합은 (%.1f, %.1f)입니다.\n", sum.x, sum.y);
    return 0;
}`,
  x:["두 벡터의 x 성분을 더해 결과 벡터의 x에 저장한다.","구조체도 함수의 반환값이 될 수 있다. result가 복사되어 호출한 곳으로 돌아간다."],
  e:"구조체는 값으로 전달되고 값으로 반환된다. 반환된 복사본을 main의 sum에 대입해 받는다."},
 {ch:"ch13", t:"예제: 공용체와 종류 표시 멤버", d:"학번과 주민등록번호 중 하나만 저장하는 공용체를 구조체 안에 넣는다. type 멤버로 지금 어느 쪽을 쓰는지 기억한다.\n출력 예:\n학번 20190001\n이름: Hong\n주민등록번호: 900101-1056076\n이름: Kim",
  s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>
#define STU_NUMBER 1
#define REG_NUMBER 2

struct student {
    int type;
    union {
        int stu_number;
        char reg_number[15];
    } id;
    char name[20];
};

void print(struct student s)
{
    ⟦switch (s.type)⟧   // 저장된 종류에 따른 분기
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
    ⟦s1.id.stu_number = 20190001;⟧   // 공용체에 학번 저장
    strcpy(s1.name, "Hong");

    s2.type = REG_NUMBER;
    ⟦strcpy(s2.id.reg_number, "900101-1056076");⟧   // 공용체에 문자열 저장
    strcpy(s2.name, "Kim");

    print(s1);
    print(s2);
    return 0;
}`,
  x:["type 값에 따라 학번을 출력할지 주민등록번호를 출력할지 갈라야 하므로 switch로 s.type을 검사한다.","id는 공용체 멤버이므로 s1.id.stu_number처럼 두 번 점을 찍는다. 이때 type이 STU_NUMBER이므로 학번 쪽을 쓴다.","문자 배열 멤버에는 strcpy로 문자열을 복사한다."],
  e:"공용체는 멤버들이 같은 메모리를 나눠 쓰므로 학번과 주민등록번호를 동시에 가질 수 없다. 지금 어느 쪽이 들어 있는지는 따로 type 멤버에 적어 두고, 출력할 때 그 값을 보고 골라야 한다."},
 {ch:"ch13", t:"예제: 열거형 변수", d:"열거형 days의 상수는 0부터 차례로 값이 정해진다. 값을 배열의 인덱스로 써서 요일 이름을 얻는다.\n출력 예:\n3번째 요일은 wednesday입니다\nmonday\ntuesday\nwednesday\nthursday\nfriday",
  s:R`#include <stdio.h>

enum days { SUN, MON, TUE, WED, THU, FRI, SAT };

char *days_name[] = {
    "sunday", "monday", "tuesday", "wednesday", "thursday", "friday",
    "saturday" };

int main(void)
{
    ⟦enum days d;⟧   // 열거형 변수 선언

    ⟦d = WED;¦d = 3;⟧   // 수요일 대입
    printf("%d번째 요일은 %s입니다\n", d, days_name[d]);
    for (d = MON; d <= FRI; d++)
        printf("%s\n", days_name[d]);
    return 0;
}`,
  x:["열거형 변수는 enum 다음에 태그 이름 days를 쓰고 변수 이름을 붙여 선언한다.","열거 상수 WED를 대입한다. SUN이 0이므로 WED의 값은 3이다."],
  e:"열거 상수는 정수 값이라 배열의 인덱스로 쓸 수 있다. days_name의 순서가 열거 순서와 같아야 이름이 맞게 나온다. MON부터 FRI까지는 1부터 5까지의 값이다."},
 {ch:"ch13", t:"Lab: typedef POINT로 점 이동", d:"typedef로 struct point에 POINT라는 이름을 붙이고, 점을 이동한 새 점을 돌려주는 함수를 완성한다.\n출력 예: 새로운 점의 좌표는(12, 13)입니다.",
  s:R`#include <stdio.h>

typedef struct point {
    int x;
    int y;
} POINT;

POINT translate(POINT p, POINT delta);

⟦POINT translate(POINT p, POINT delta)⟧   // POINT 타입의 매개 변수와 반환형
{
    POINT new_p;

    ⟦new_p.x = p.x + delta.x;⟧   // x 좌표 이동
    new_p.y = p.y + delta.y;
    return new_p;
}

int main(void)
{
    POINT p = { 2, 3 };
    POINT delta = { 10, 10 };
    POINT result;

    ⟦result = translate(p, delta);⟧   // 이동한 점 받기
    printf("새로운 점의 좌표는(%d, %d)입니다.\n", result.x, result.y);
    return 0;
}`,
  x:["typedef 덕분에 struct point 대신 POINT를 반환형과 매개 변수 형식으로 쓴다.","새 점의 x는 원래 점의 x에 이동량 delta.x를 더한 값이다.","translate에 원래 점과 이동량을 넘기고 반환된 점을 result에 대입한다."],
  e:"typedef를 쓰면 struct를 반복해 쓰지 않아도 된다. 함수가 새 구조체 new_p를 만들어 복사본으로 돌려주므로 원래 점 p는 그대로 있다. (2, 3)에 (10, 10)을 더해 (12, 13)이 된다."},
 {ch:"ch13", t:"Mini Project: 평점이 높은 학생 찾기", d:"구조체 배열에서 평점이 가장 높은 학생을 찾는다. 첫 학생을 최고로 가정하고 두 번째부터 비교하며, 더 높으면 구조체째 대입해 바꾼다.\n출력 예: 평점이 가장 높은 학생은 (이름 Park, 학번 20120003, 평점 4.7)입니다",
  s:R`#include <stdio.h>

struct student {
    int number;
    char name[20];
    double grade;
};

struct student list[] = {
    { 20120001, "Hong", 4.4 },
    { 20120002, "Kim", 3.2 },
    { 20120003, "Park", 4.7 },
    { 20120004, "Lee", 3.9 }
};

int main(void)
{
    struct student super_stu;
    int i, size;

    size = sizeof(list) / sizeof(list[0]);
    ⟦super_stu = list[0];⟧   // 첫 학생을 최고로 가정
    for (i = 1; i < size; i++) {
        ⟦if (list[i].grade > super_stu.grade)¦if (super_stu.grade < list[i].grade)⟧   // 더 높은 평점 검사
            ⟦super_stu = list[i];⟧   // 구조체째 교체
    }
    printf("평점이 가장 높은 학생은 (이름 %s, 학번 %d, 평점 %.1f)입니다\n",
        super_stu.name, super_stu.number, super_stu.grade);
    return 0;
}`,
  x:["비교의 기준이 될 최고 학생을 첫 번째 학생으로 정한다. 구조체끼리는 =로 대입할 수 있다.","i번째 학생의 평점이 지금까지의 최고 평점보다 높은지 검사한다.","더 높으면 super_stu를 list[i]로 바꾼다."],
  e:"sizeof(list) / sizeof(list[0])로 배열의 원소 개수를 구했다. 구조체 대입 한 번으로 학번, 이름, 평점이 모두 복사되므로 멤버별로 옮길 필요가 없다. Park(4.7)이 선택된다."},
 {ch:"ch14", t:"예제: printf 서식 지정자의 폭과 플래그", d:"printf의 폭, 0 플래그, 왼쪽 정렬, 정밀도를 확인한다. 대괄호를 쳐서 칸의 경계가 보이게 했다.\n출력 예:\n[123]\n[0000000123]\n[123       ]\n[     1.235]\n[ff] [FF] [377]",
  s:R`#include <stdio.h>

int main(void)
{
    printf("[%d]\n", 123);
    ⟦printf("[%010d]\n", 123);⟧   // 폭 10, 빈칸 대신 0
    ⟦printf("[%-10d]\n", 123);⟧   // 폭 10, 왼쪽 정렬
    ⟦printf("[%10.3f]\n", 1.23456789);⟧   // 폭 10, 소수점 이하 3자리
    printf("[%x] [%X] [%o]\n", 255, 255, 255);
    return 0;
}`,
  x:["0 플래그와 폭 10을 함께 쓴다. %010d는 빈 자리를 0으로 채운다.","폭 앞에 -를 붙이면 왼쪽으로 붙여 출력하고 남는 자리는 오른쪽에 빈칸이 생긴다.","%폭.정밀도f 형식이다. 소수점 이하 3자리로 반올림하고 전체 폭 10칸에 오른쪽 정렬한다."],
  e:"폭은 최소 칸 수이고, 숫자가 폭보다 짧으면 빈칸이나 0으로 채운다. %f의 정밀도는 소수점 아래 자릿수이며 1.23456789는 반올림되어 1.235가 된다."},
 {ch:"ch14", t:"예제: sscanf 서식 지정자", d:"scanf와 같은 서식을 문자열에 적용하는 sscanf로 필드 폭, 8진수와 16진수, 반환값을 확인한다.\n출력 예:\na=123 b=45\no=15 x=255\n읽은 항목 수=2",
  s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int a = 0, b = 0, d = 0, o = 0, x = 0, n;

    ⟦sscanf("12345", "%3d%3d", &a, &b);⟧   // 3글자씩 나누어 읽기
    printf("a=%d b=%d\n", a, b);
    ⟦sscanf("17 ff", "%o %x", &o, &x);⟧   // 8진수와 16진수로 읽기
    printf("o=%d x=%d\n", o, x);
    ⟦n = sscanf("10 20 abc", "%d%d%d", &a, &b, &d);⟧   // 반환값은 읽은 항목 수
    printf("읽은 항목 수=%d\n", n);
    return 0;
}`,
  x:["%3d는 최대 3글자까지만 읽는다. 12345는 123과 45로 나뉜다.","%o는 8진수, %x는 16진수로 읽는다. 17(8진수)은 15, ff(16진수)는 255다.","scanf 계열 함수는 성공적으로 읽은 항목 수를 돌려준다. 세 번째 항목 abc는 정수가 아니라 읽지 못한다."],
  e:"입력이 서식과 맞지 않으면 그 자리에서 읽기를 멈추고 지금까지 읽은 개수를 돌려준다. 반환값을 검사하면 입력이 올바른지 알 수 있다."},
 {ch:"ch14", t:"예제: fputc와 fgetc로 파일 쓰고 읽기", d:"sample.txt에 문자 a부터 e까지 한 문자씩 쓴 뒤, 파일을 다시 열어 끝까지 읽어 화면에 출력한다.\n출력 예: abcde",
  s:R`#include <stdio.h>

int main(void)
{
    FILE *fp;
    int c;

    fp = fopen("sample.txt", "w");
    if (fp == NULL)
    {
        printf("파일 열기 실패\n");
        return 1;
    }
    for (c = 'a'; c <= 'e'; c++)
        ⟦fputc(c, fp);¦putc(c, fp);⟧   // 파일에 한 문자 쓰기
    fclose(fp);

    fp = fopen("sample.txt", "r");
    ⟦while ((c = fgetc(fp)) != EOF)¦while ((c = getc(fp)) != EOF)⟧   // 파일 끝까지 한 문자씩 읽기
        putchar(c);
    putchar('\n');
    fclose(fp);
    return 0;
}`,
  x:["fputc(문자, 파일 포인터)로 문자 하나를 파일에 쓴다.","fgetc는 파일에서 한 문자를 읽고 끝에 이르면 EOF를 돌려준다. EOF가 아닌 동안 반복한다."],
  e:"EOF는 -1이라서 문자를 받는 변수 c를 char가 아닌 int로 선언해야 한다. 쓰기를 마친 뒤에는 fclose로 닫아야 내용이 파일에 확실히 저장된다."},
 {ch:"ch14", t:"예제: 줄 단위 입출력과 대문자 변환", d:"src.txt를 만들어 두 줄을 쓴 뒤, 한 줄씩 읽어 대문자로 바꿔 dst.txt에 쓰고, 마지막에 dst.txt를 읽어 화면에 출력한다.\n출력 예:\nHELLO\nC LANGUAGE",
  s:R`#include <stdio.h>
#include <ctype.h>

int main(void)
{
    FILE *fp1, *fp2;
    char buffer[100];
    int i;

    fp1 = fopen("src.txt", "w");
    fputs("hello\nc language\n", fp1);
    fclose(fp1);

    fp1 = fopen("src.txt", "r");
    fp2 = fopen("dst.txt", "w");
    ⟦while (fgets(buffer, 100, fp1) != NULL)¦while (fgets(buffer, 100, fp1))⟧   // 한 줄씩 읽기
    {
        for (i = 0; buffer[i] != '\0'; i++)
            ⟦buffer[i] = toupper(buffer[i]);¦buffer[i] = toupper((unsigned char)buffer[i]);⟧   // 대문자로 변환
        ⟦fputs(buffer, fp2);⟧   // 한 줄 쓰기
    }
    fclose(fp1);
    fclose(fp2);

    fp2 = fopen("dst.txt", "r");
    while (fgets(buffer, 100, fp2) != NULL)
        printf("%s", buffer);
    fclose(fp2);
    return 0;
}`,
  x:["fgets는 줄 하나를 읽고, 파일의 끝이면 NULL을 돌려준다.","buffer의 각 문자를 toupper로 바꿔 다시 저장한다.","fputs로 바뀐 줄을 파일에 쓴다. 줄바꿈 문자가 buffer에 들어 있으므로 따로 쓰지 않는다."],
  e:"fgets는 줄바꿈 문자까지 buffer에 넣기 때문에 fputs로 그대로 쓰면 줄 구분이 유지된다. 줄바꿈 문자와 숫자는 toupper를 거쳐도 변하지 않는다."},
 {ch:"ch14", t:"예제: fprintf와 fscanf", d:"학번, 이름, 점수를 fprintf로 파일에 쓰고, 파일을 다시 열어 fscanf로 읽어 평균을 구한다.\n출력 예:\nKim: 90\nLee: 75\nPark: 83\n평균: 82.67",
  s:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    FILE *fp;
    int ids[3] = { 1, 2, 3 };
    char *names[3] = { "Kim", "Lee", "Park" };
    int scores[3] = { 90, 75, 83 };
    int id, score, i, total = 0, count = 0;
    char name[20];

    fp = fopen("score.txt", "w");
    for (i = 0; i < 3; i++)
        ⟦fprintf(fp, "%d %s %d\n", ids[i], names[i], scores[i]);⟧   // 서식에 맞춰 파일에 쓰기
    fclose(fp);

    fp = fopen("score.txt", "r");
    ⟦while (fscanf(fp, "%d %s %d", &id, name, &score) == 3)¦while (fscanf(fp, "%d %s %d", &id, name, &score) != EOF)⟧   // 레코드를 읽는 동안 반복
    {
        printf("%s: %d\n", name, score);
        total += score;
        count++;
    }
    fclose(fp);
    printf("평균: %.2f\n", (double)total / count);
    return 0;
}`,
  x:["fprintf는 printf와 같은 서식을 쓰되 첫 인수로 파일 포인터를 받는다.","fscanf는 읽은 항목 수를 돌려준다. 세 항목을 모두 읽었을 때만 반복하면 파일 끝에서 멈춘다."],
  e:"fscanf의 반환값으로 반복을 제어하면 while (!feof(fp))를 쓸 때 생기는 문제가 없다. feof는 파일 끝을 읽으려다 실패한 뒤에야 참이 되므로, 마지막 줄을 한 번 더 처리하는 오류가 나기 쉽다."},
 {ch:"ch14", t:"예제: 이진 파일에 int 배열 쓰고 읽기", d:"int 배열을 fwrite로 이진 파일에 통째로 쓰고, 다시 열어 fread로 다른 배열에 읽어 온다.\n출력 예:\nback[0] = 10\nback[1] = 20\nback[2] = 30\nback[3] = 40\nback[4] = 50",
  s:R`#include <stdio.h>
#define SIZE 5

int main(void)
{
    int buffer[SIZE] = { 10, 20, 30, 40, 50 };
    int back[SIZE];
    FILE *fp;
    int i;

    fp = fopen("binary.bin", "wb");
    ⟦fwrite(buffer, sizeof(int), SIZE, fp);¦fwrite(buffer, sizeof(buffer[0]), SIZE, fp);¦fwrite(buffer, sizeof(buffer), 1, fp);⟧   // 배열 통째로 쓰기
    fclose(fp);

    fp = fopen("binary.bin", "rb");
    ⟦fread(back, sizeof(int), SIZE, fp);¦fread(back, sizeof(back[0]), SIZE, fp);¦fread(back, sizeof(back), 1, fp);⟧   // 5개 읽기
    fclose(fp);

    for (i = 0; i < SIZE; i++)
        printf("back[%d] = %d\n", i, back[i]);
    return 0;
}`,
  x:["fwrite(버퍼, 원소 크기, 원소 개수, 파일 포인터) 형식이다. int 5개를 한 번에 쓴다.","fread도 같은 인수 순서이며, 읽어 올 버퍼는 back이다."],
  e:"이진 파일은 메모리에 있는 바이트를 그대로 저장하므로 숫자를 문자로 바꾸는 과정이 없다. 열기 모드에 b를 붙여 \"wb\", \"rb\"로 연다."},
 {ch:"ch14", t:"예제: 구조체를 이진 파일에 저장하기", d:"구조체 배열을 fwrite로 파일에 쓰고, 다시 열어 구조체 하나씩 fread로 읽는다.\n출력 예:\n학번 = 1, 이름 = Kim, 평점 = 3.99\n학번 = 2, 이름 = Min, 평점 = 2.68\n학번 = 3, 이름 = Lee, 평점 = 4.01",
  s:R`#include <stdio.h>
#define SIZE 3

struct student {
    int number;
    char name[20];
    double gpa;
};

int main(void)
{
    struct student table[SIZE] = {
        { 1, "Kim", 3.99 },
        { 2, "Min", 2.68 },
        { 3, "Lee", 4.01 }
    };
    struct student s;
    FILE *fp;
    int i;

    fp = fopen("student.dat", "wb");
    ⟦fwrite(table, sizeof(struct student), SIZE, fp);¦fwrite(table, sizeof(table[0]), SIZE, fp);¦fwrite(table, sizeof(table), 1, fp);⟧   // 배열 전체 저장
    fclose(fp);

    fp = fopen("student.dat", "rb");
    for (i = 0; i < SIZE; i++)
    {
        ⟦fread(&s, sizeof(struct student), 1, fp);¦fread(&s, sizeof(s), 1, fp);⟧   // 구조체 하나씩 읽기
        printf("학번 = %d, 이름 = %s, 평점 = %.2f\n", s.number, s.name, s.gpa);
    }
    fclose(fp);
    return 0;
}`,
  x:["구조체 하나의 크기는 sizeof(struct student)다. 원소 SIZE개를 한 번에 쓴다.","읽을 곳은 구조체 변수 s의 주소 &s이고, 원소 하나씩 읽는다."],
  e:"구조체째 읽고 쓰므로 멤버마다 따로 처리하지 않아도 된다. 읽을 때의 구조체 크기는 쓸 때와 같아야 하므로 둘 다 sizeof(struct student)를 쓴다."},
 {ch:"ch14", t:"예제: fseek로 위치 옮기기", d:"파일에 알파벳을 쓰고, SEEK_SET, SEEK_CUR, SEEK_END 기준으로 읽을 위치를 옮겨 한 문자씩 읽는다.\n출력 예:\n처음에서 3: D\n현재에서 2: G\n끝에서 1: Z",
  s:R`#include <stdio.h>

int main(void)
{
    FILE *fp;

    fp = fopen("sample.bin", "wb");
    fputs("ABCDEFGHIJKLMNOPQRSTUVWXYZ", fp);
    fclose(fp);

    fp = fopen("sample.bin", "rb");
    ⟦fseek(fp, 3, SEEK_SET);⟧   // 처음에서 3바이트 뒤
    printf("처음에서 3: %c\n", fgetc(fp));
    ⟦fseek(fp, 2, SEEK_CUR);⟧   // 현재 위치에서 2바이트 뒤
    printf("현재에서 2: %c\n", fgetc(fp));
    ⟦fseek(fp, -1, SEEK_END);⟧   // 끝에서 1바이트 앞
    printf("끝에서 1: %c\n", fgetc(fp));
    fclose(fp);
    return 0;
}`,
  x:["처음(SEEK_SET)에서 3바이트 떨어진 곳은 네 번째 글자 D다.","D를 읽고 나면 위치가 E이므로 현재 위치(SEEK_CUR)에서 2바이트 뒤인 G로 간다.","끝(SEEK_END)에서 -1은 마지막 글자 Z다."],
  e:"fseek(파일, 이동량, 기준)에서 기준은 처음, 현재, 끝 중 하나다. 글자를 하나 읽을 때마다 현재 위치가 한 칸 뒤로 가므로 SEEK_CUR의 결과는 직전 읽기에 영향을 받는다."},
 {ch:"ch14", t:"예제: ftell로 파일 크기 구하기", d:"int 10개를 이진 파일에 쓰고, 끝으로 이동해 ftell로 크기를 구한 뒤 rewind로 처음으로 돌아가 앞의 세 개를 읽는다. int는 4바이트로 본다.\n출력 예:\n파일 크기: 40바이트\n앞 세 개: 0 1 4",
  s:R`#include <stdio.h>

int main(void)
{
    FILE *fp;
    int arr[10], first[3], i;
    long size;

    for (i = 0; i < 10; i++)
        arr[i] = i * i;
    fp = fopen("data.bin", "wb");
    fwrite(arr, sizeof(int), 10, fp);
    fclose(fp);

    fp = fopen("data.bin", "rb");
    ⟦fseek(fp, 0, SEEK_END);⟧   // 파일 끝으로 이동
    ⟦size = ftell(fp);⟧   // 현재 위치가 곧 파일 크기
    ⟦rewind(fp);¦fseek(fp, 0, SEEK_SET);⟧   // 처음으로 되돌리기
    printf("파일 크기: %ld바이트\n", size);
    fread(first, sizeof(int), 3, fp);
    printf("앞 세 개: %d %d %d\n", first[0], first[1], first[2]);
    fclose(fp);
    return 0;
}`,
  x:["끝에서 0바이트 떨어진 곳, 즉 파일의 끝으로 이동한다.","ftell은 현재 위치를 처음부터의 바이트 수로 돌려준다. 끝에 있으므로 그 값이 파일 크기다.","rewind는 위치를 파일의 처음으로 되돌린다. 이것이 없으면 끝에서 읽게 되어 아무것도 읽지 못한다."],
  e:"ftell로 구한 40은 int 10개의 바이트 수다. 이진 파일(\"rb\")에서는 ftell의 값이 정확히 바이트 위치다. 크기를 구한 뒤에는 rewind나 fseek로 처음으로 돌아가야 읽을 수 있다."},
 {ch:"ch14", t:"예제: 파일에서 단어 찾기", d:"memo.txt를 만들어 세 줄을 쓰고, 한 줄씩 읽으며 단어 apple이 들어 있는 줄의 번호와 내용을 출력한다.\n출력 예:\n1: apple pie\n3: green apple",
  s:R`#include <stdio.h>
#include <string.h>

int main(void)
{
    FILE *fp;
    char buffer[256];
    char word[] = "apple";
    int line_num = 0;

    fp = fopen("memo.txt", "w");
    fputs("apple pie\nbanana split\ngreen apple\n", fp);
    fclose(fp);

    fp = fopen("memo.txt", "r");
    while (fgets(buffer, 256, fp) != NULL)
    {
        line_num++;
        ⟦if (strstr(buffer, word))¦if (strstr(buffer, word) != NULL)⟧   // 줄 안에 단어가 있는지 검사
            ⟦printf("%d: %s", line_num, buffer);⟧   // 줄 번호와 내용 출력
    }
    fclose(fp);
    return 0;
}`,
  x:["strstr은 단어가 있으면 그 위치의 주소를, 없으면 NULL을 돌려준다. NULL이 아니면 참이다.","줄 번호, 콜론과 공백, 줄 내용 순서로 출력한다. buffer에 줄바꿈 문자가 들어 있어 \\n이 필요 없다."],
  e:"fgets가 한 줄씩 읽어 오므로 줄 번호는 반복할 때마다 1씩 늘리면 된다. 줄 안의 부분 문자열 검색은 strstr 한 번이면 된다."},
 {ch:"ch14", t:"예제: 파일 열기 실패와 remove", d:"파일을 만들어 remove로 삭제하고, 이미 지운 파일을 읽기 모드로 열어 본다. remove는 성공하면 0, fopen은 실패하면 NULL을 돌려준다.\n출력 예:\ntemp.txt를 삭제했습니다.\n파일 열기 실패\n이미 없는 파일이라 삭제할 수 없습니다.",
  s:R`#include <stdio.h>

int main(void)
{
    FILE *fp;

    fp = fopen("temp.txt", "w");
    fputs("temp", fp);
    fclose(fp);

    ⟦if (remove("temp.txt") == 0)¦if (!remove("temp.txt"))⟧   // 성공하면 0
        printf("temp.txt를 삭제했습니다.\n");
    else
        printf("temp.txt를 삭제할 수 없습니다.\n");

    fp = fopen("temp.txt", "r");
    ⟦if (fp == NULL)¦if (!fp)⟧   // 열기에 실패하면 NULL
        printf("파일 열기 실패\n");
    else
    {
        printf("파일 열기 성공\n");
        fclose(fp);
    }
    if (remove("temp.txt") != 0)
        printf("이미 없는 파일이라 삭제할 수 없습니다.\n");
    return 0;
}`,
  x:["remove는 삭제에 성공하면 0을 돌려준다. 0과 같은지 검사한다.","읽기 모드 \"r\"은 파일이 없으면 열지 못하고 fopen이 NULL을 돌려준다."],
  e:"fopen의 반환값은 항상 NULL인지 검사하는 습관을 들인다. NULL인 채로 fgetc나 fclose를 부르면 프로그램이 멈춘다."}
],
fc:[
 {ch:"ch12", t:"문자열 길이 직접 구하기", d:"한 줄을 입력받아 strlen을 쓰지 않고 길이를 구해 출력하는 프로그램을 작성하시오.\n요구 사항:\n1. fgets로 한 줄을 읽는다(공백이 들어 있을 수 있다).\n2. 줄 끝의 줄바꿈 문자는 길이에 넣지 않는다.\n3. 반복문으로 NULL 문자를 만날 때까지 세어 길이를 구한다.\n4. 출력 형식: 길이: 18\n입력 예: C language is easy\n출력 예: 길이: 18",
  tests:[{in:"C language is easy\n", out:"길이: 18\n"},
   {in:"a\n", out:"길이: 1\n"},
   {in:"\n", out:"길이: 0\n"},
   {in:"abcdefghij abcdefghij abcdefghij abcdefghij abcdefghij abcdefghij abcdefghij 12\n", out:"길이: 79\n"}],
  sol:R`#include <stdio.h>

int main(void)
{
    char str[100];
    int i = 0;

    fgets(str, sizeof(str), stdin);
    while (str[i] != '\0' && str[i] != '\n')
        i++;
    printf("길이: %d\n", i);
    return 0;
}`,
  h:["scanf(\"%s\")는 공백에서 멈추므로 fgets(str, 크기, stdin)으로 읽는다.","fgets는 줄바꿈 문자까지 배열에 넣는다. str[i]가 '\\0'이나 '\\n'이 될 때까지 i를 늘린다."],
  e:"문자열의 길이는 NULL 문자 앞까지의 글자 수다. fgets가 읽어 온 줄바꿈 문자 '\\n'도 멈추는 조건에 넣으면 입력한 글자 수만 남는다. 빈 줄만 입력하면 0이 나온다."},
 {ch:"ch12", t:"모음 개수 세기", d:"영문 한 줄을 입력받아 모음(a, e, i, o, u)의 개수를 출력하는 프로그램을 작성하시오. 대문자 모음도 센다.\n요구 사항:\n1. fgets로 한 줄을 읽는다.\n2. ctype.h의 tolower로 대소문자를 구분하지 않고 센다.\n3. 출력 형식: 모음 개수: 3\n입력 예: Hello World\n출력 예: 모음 개수: 3",
  tests:[{in:"Hello World\n", out:"모음 개수: 3\n"},
   {in:"rhythm\n", out:"모음 개수: 0\n"},
   {in:"AEIOU aeiou\n", out:"모음 개수: 10\n"},
   {in:"Programming in C\n", out:"모음 개수: 4\n"}],
  sol:R`#include <stdio.h>
#include <ctype.h>

int main(void)
{
    char str[100];
    int i, count = 0;

    fgets(str, sizeof(str), stdin);
    for (i = 0; str[i] != '\0'; i++)
    {
        switch (tolower(str[i]))
        {
        case 'a':
        case 'e':
        case 'i':
        case 'o':
        case 'u':
            count++;
            break;
        }
    }
    printf("모음 개수: %d\n", count);
    return 0;
}`,
  h:["문자를 하나씩 tolower로 소문자로 바꾼 뒤 a, e, i, o, u와 비교한다.","switch의 case를 여러 개 이어 쓰면 한꺼번에 처리할 수 있다."],
  e:"대문자를 따로 비교하는 대신 tolower로 먼저 소문자로 바꾸면 조건이 절반이 된다. rhythm처럼 모음이 없는 단어는 0이다."},
 {ch:"ch12", t:"대소문자 반전", d:"영문 한 줄을 입력받아 대문자는 소문자로, 소문자는 대문자로 바꿔 출력하는 프로그램을 작성하시오. 알파벳이 아닌 문자는 그대로 둔다.\n요구 사항:\n1. fgets로 한 줄을 읽는다.\n2. isupper, islower, toupper, tolower를 사용한다.\n3. 바뀐 문자열만 한 줄로 출력한다.\n입력 예: Hello World 123\n출력 예: hELLO wORLD 123",
  tests:[{in:"Hello World 123\n", out:"hELLO wORLD 123\n"},
   {in:"abcXYZ\n", out:"ABCxyz\n"},
   {in:"2026 !? ok\n", out:"2026 !? OK\n"},
   {in:"a\n", out:"A\n"}],
  sol:R`#include <stdio.h>
#include <ctype.h>

int main(void)
{
    char str[100];
    int i;

    fgets(str, sizeof(str), stdin);
    for (i = 0; str[i] != '\0'; i++)
    {
        if (isupper(str[i]))
            str[i] = tolower(str[i]);
        else if (islower(str[i]))
            str[i] = toupper(str[i]);
    }
    printf("%s", str);
    return 0;
}`,
  h:["대문자이면 소문자로, 소문자이면 대문자로 바꾸는 if ~ else if를 쓴다.","fgets가 줄바꿈 문자까지 읽으므로 printf(\"%s\", str)만 해도 줄이 바뀐다."],
  e:"isupper와 islower는 서로 겹치지 않으므로 if 다음에 else if로 이어 쓰면 한 글자에 한 번만 바뀐다. 두 if를 따로 쓰면 방금 바뀐 글자가 다시 바뀐다."},
 {ch:"ch12", t:"회문 판별", d:"영문 단어 하나를 입력받아 앞에서 읽으나 뒤에서 읽으나 같은 문자열(회문)인지 판별하는 프로그램을 작성하시오. 대소문자는 구분한다.\n요구 사항:\n1. scanf(\"%s\")로 단어를 읽는다(최대 50글자).\n2. 앞쪽 인덱스와 뒤쪽 인덱스를 함께 움직이며 비교한다.\n3. 출력 형식: 회문입니다 또는 회문이 아닙니다\n입력 예: level\n출력 예: 회문입니다",
  tests:[{in:"level\n", out:"회문입니다\n"},
   {in:"abca\n", out:"회문이 아닙니다\n"},
   {in:"a\n", out:"회문입니다\n"},
   {in:"Abba\n", out:"회문이 아닙니다\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>

int main(void)
{
    char str[100];
    int i, j, ok = 1;

    scanf("%s", str);
    i = 0;
    j = (int)strlen(str) - 1;
    while (i < j)
    {
        if (str[i] != str[j])
        {
            ok = 0;
            break;
        }
        i++;
        j--;
    }
    if (ok)
        printf("회문입니다\n");
    else
        printf("회문이 아닙니다\n");
    return 0;
}`,
  h:["i는 0에서 시작해 늘리고 j는 strlen(str) - 1에서 시작해 줄인다.","i < j인 동안 str[i]와 str[j]가 다르면 회문이 아니다."],
  e:"양 끝에서 가운데로 모이며 비교하면 절반만 확인해도 된다. 글자 하나짜리는 비교할 쌍이 없으므로 회문이다. abca는 처음과 끝이 같아도 안쪽의 b와 c가 달라 회문이 아니다."},
 {ch:"ch12", t:"단어 수와 가장 긴 단어", d:"영문 한 줄을 입력받아 단어의 수와 가장 긴 단어를 출력하는 프로그램을 작성하시오. 단어는 공백, 쉼표, 탭으로 구분한다.\n요구 사항:\n1. fgets로 한 줄을 읽고 strtok으로 단어를 나눈다.\n2. 가장 긴 단어가 여러 개이면 먼저 나온 것을 출력한다.\n3. 출력 형식:\n단어 수: 3\n가장 긴 단어: book\n입력 예: the c book\n출력 예:\n단어 수: 3\n가장 긴 단어: book",
  tests:[{in:"the c book\n", out:"단어 수: 3\n가장 긴 단어: book\n"},
   {in:"  hello   world  \n", out:"단어 수: 2\n가장 긴 단어: hello\n"},
   {in:"Man is immortal, because he has a soul\n", out:"단어 수: 8\n가장 긴 단어: immortal\n"},
   {in:"x\n", out:"단어 수: 1\n가장 긴 단어: x\n"}],
  sol:R`#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[200];
    char longest[200] = "";
    char *tok;
    int n = 0;

    fgets(line, sizeof(line), stdin);
    tok = strtok(line, " ,\t\n");
    while (tok != NULL)
    {
        n++;
        if (strlen(tok) > strlen(longest))
            strcpy(longest, tok);
        tok = strtok(NULL, " ,\t\n");
    }
    printf("단어 수: %d\n", n);
    printf("가장 긴 단어: %s\n", longest);
    return 0;
}`,
  h:["구분자 문자열 \" ,\\t\\n\"을 strtok에 넘긴다. 줄바꿈 문자도 구분자에 넣어야 마지막 단어에 붙지 않는다.","더 긴 단어일 때만(>) strcpy로 longest를 바꾸면 길이가 같을 때 먼저 나온 단어가 남는다."],
  e:"strtok은 연속된 구분자를 하나로 보므로 앞뒤나 중간의 여러 공백이 있어도 단어 수가 맞는다. 길이 비교에 >=를 쓰면 같은 길이에서 나중 단어로 바뀌므로 >를 쓴다."},
 {ch:"ch12", t:"이름 사전순 정렬", d:"문자열 n개를 입력받아 사전순으로 정렬해 한 줄에 하나씩 출력하는 프로그램을 작성하시오.\n요구 사항:\n1. 첫 줄에 개수 n(1 이상 10 이하), 다음에 공백으로 구분된 영단어 n개(각 19글자 이하)가 주어진다.\n2. 2차원 문자 배열 char names[10][20]에 저장한다.\n3. strcmp로 비교하고 strcpy로 자리를 바꾸는 정렬을 직접 작성한다. 아스키 코드 순서이므로 대문자가 소문자보다 앞선다.\n입력 예:\n5\nbanana apple cherry date Apple\n출력 예:\nApple\napple\nbanana\ncherry\ndate",
  tests:[{in:"5\nbanana apple cherry date Apple\n", out:"Apple\napple\nbanana\ncherry\ndate\n"},
   {in:"1\nzoo\n", out:"zoo\n"},
   {in:"3\nb a a\n", out:"a\na\nb\n"},
   {in:"4\nabc ab abcd a\n", out:"a\nab\nabc\nabcd\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>

int main(void)
{
    char names[10][20];
    char tmp[20];
    int n, i, j;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%s", names[i]);

    for (i = 0; i < n - 1; i++)
        for (j = 0; j < n - 1 - i; j++)
            if (strcmp(names[j], names[j + 1]) > 0)
            {
                strcpy(tmp, names[j]);
                strcpy(names[j], names[j + 1]);
                strcpy(names[j + 1], tmp);
            }

    for (i = 0; i < n; i++)
        printf("%s\n", names[i]);
    return 0;
}`,
  h:["scanf(\"%s\", names[i])에는 &를 붙이지 않는다. names[i]가 이미 주소다.","문자열은 =로 대입할 수 없다. 버블 정렬의 자리 바꾸기를 strcpy 세 번으로 한다."],
  e:"정수 정렬에서 비교를 strcmp로, 대입을 strcpy로 바꾼 것이다. strcmp는 첫 번째가 앞서면 음수, 같으면 0, 뒤서면 양수를 돌려준다. 짧은 문자열이 긴 문자열의 앞부분이면 짧은 쪽이 앞선다(a, ab, abc, abcd)."},
 {ch:"ch12", t:"Lab: 시저 암호 암호화와 복호화 메뉴", d:"알파벳을 3칸씩 밀어 암호화하고 복호화하는 메뉴 프로그램을 작성하시오.\n요구 사항:\n1. 입력은 두 줄이 한 쌍이다. 첫 줄이 메뉴 번호(1 암호화, 2 복호화, 3 종료), 둘째 줄이 문자열이다. 3이 나오면 문자열 없이 끝낸다.\n2. 소문자와 대문자를 모두 이동하고 알파벳 범위를 벗어나면 되돌린다(z 다음은 a, Z 다음은 A). 그 밖의 문자는 그대로 둔다.\n3. 암호화는 \"암호문: 결과\", 복호화는 \"평문: 결과\" 형식으로 한 줄에 출력한다.\n4. 이동 칸 수는 3이며 이동 함수를 따로 만든다.\n입력 예:\n1\nmeet at midnight\n3\n출력 예: 암호문: phhw dw plgqljkw",
  tests:[{in:"1\nmeet at midnight\n3\n", out:"암호문: phhw dw plgqljkw\n"},
   {in:"1\nxyz XYZ!\n2\nabc ABC!\n3\n", out:"암호문: abc ABC!\n평문: xyz XYZ!\n"},
   {in:"2\nPhhw dw plgqljkw\n1\nI love you!\n3\n", out:"평문: Meet at midnight\n암호문: L oryh brx!\n"},
   {in:"2\nkhoor zruog\n3\n", out:"평문: hello world\n"}],
  sol:R`#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>

void shift_text(char s[], int shift)
{
    int i;

    for (i = 0; s[i] != '\0'; i++)
    {
        if (islower(s[i]))
            s[i] = 'a' + (s[i] - 'a' + shift + 26) % 26;
        else if (isupper(s[i]))
            s[i] = 'A' + (s[i] - 'A' + shift + 26) % 26;
    }
}

int main(void)
{
    char line[100], text[100];
    char *nl;
    int select;

    while (fgets(line, sizeof(line), stdin) != NULL)
    {
        select = atoi(line);
        if (select != 1 && select != 2)
            break;
        if (fgets(text, sizeof(text), stdin) == NULL)
            break;
        nl = strchr(text, '\n');
        if (nl != NULL)
            *nl = '\0';
        if (select == 1)
        {
            shift_text(text, 3);
            printf("암호문: %s\n", text);
        }
        else
        {
            shift_text(text, -3);
            printf("평문: %s\n", text);
        }
    }
    return 0;
}`,
  h:["암호화는 shift = 3, 복호화는 shift = -3으로 같은 함수를 부른다. 음수가 되지 않도록 26을 더한 뒤 % 26을 한다.","메뉴 번호도 fgets로 읽어 atoi로 바꾸면 scanf 뒤에 남는 줄바꿈 문제가 없다."],
  e:"'a' + (c - 'a' + shift + 26) % 26은 알파벳을 0~25 번호로 바꿔 shift칸 이동한 뒤 나머지 연산으로 한 바퀴 돌려 다시 문자로 만든 식이다. +26 덕분에 복호화의 음수 이동에서도 나머지가 음수가 되지 않는다."},
 {ch:"ch12", t:"Mini Project: 행맨 게임 진행", d:"행맨 게임의 한 판을 진행하는 프로그램을 작성하시오.\n요구 사항:\n1. 첫 줄에 정답 문자열 solution(영문 소문자와 공백, 30글자 이하), 둘째 줄에 추측할 글자들(공백 없는 문자열)이 주어진다.\n2. 처음 answer는 solution의 글자를 _로, 공백은 공백으로 바꾼 문자열이다.\n3. 추측 글자를 차례로 처리한다. solution에 있으면 같은 위치를 모두 채우고, 없으면 틀린 횟수를 1 늘린다.\n4. 한 글자를 처리할 때마다 \"추측글자: answer\" 형식으로 출력한다.\n5. answer가 solution과 같아지면 \"정답: solution\"을 출력하고 끝낸다. 틀린 횟수가 6이 되거나 추측 글자가 떨어지면 \"실패: solution\"을 출력하고 끝낸다.\n입력 예:\nbook\nobk\n출력 예:\no: _oo_\nb: boo_\nk: book\n정답: book",
  tests:[{in:"book\nobk\n", out:"o: _oo_\nb: boo_\nk: book\n정답: book\n"},
   {in:"rain\nxyzqwer\n", out:"x: ____\ny: ____\nz: ____\nq: ____\nw: ____\ne: ____\n실패: rain\n"},
   {in:"meet at\netzma\n", out:"e: _ee_ __\nt: _eet _t\nz: _eet _t\nm: meet _t\na: meet at\n정답: meet at\n"},
   {in:"computer\ncot\n", out:"c: c_______\no: co______\nt: co___t__\n실패: computer\n"}],
  sol:R`#include <stdio.h>
#include <string.h>

void read_line(char s[], int size)
{
    char *nl;

    fgets(s, size, stdin);
    nl = strchr(s, '\n');
    if (nl != NULL)
        *nl = '\0';
}

int main(void)
{
    char solution[100], guesses[100], answer[100];
    int i, j, len, found, miss = 0, done = 0;

    read_line(solution, sizeof(solution));
    read_line(guesses, sizeof(guesses));

    len = (int)strlen(solution);
    for (i = 0; i < len; i++)
        answer[i] = (solution[i] == ' ') ? ' ' : '_';
    answer[len] = '\0';

    for (i = 0; guesses[i] != '\0'; i++)
    {
        found = 0;
        for (j = 0; j < len; j++)
            if (solution[j] == guesses[i])
            {
                answer[j] = guesses[i];
                found = 1;
            }
        if (!found)
            miss++;
        printf("%c: %s\n", guesses[i], answer);
        if (strcmp(solution, answer) == 0)
        {
            done = 1;
            break;
        }
        if (miss == 6)
            break;
    }
    if (done)
        printf("정답: %s\n", solution);
    else
        printf("실패: %s\n", solution);
    return 0;
}`,
  h:["answer는 solution과 길이가 같은 문자 배열이다. 만든 뒤 끝 표시를 붙이는 것을 잊지 않는다.","한 글자를 추측할 때 solution 전체를 훑으며 같은 글자를 모두 채운다. 한 번도 못 찾았으면 틀린 횟수를 늘린다.","정답 확인(strcmp)과 틀린 횟수 확인은 글자를 처리하고 출력한 뒤에 한다."],
  e:"강의의 check()를 반복문 안에 넣고 틀린 횟수와 종료 조건을 더한 문제다. 마지막 글자로 정답이 완성되는 경우와 6번째 틀린 글자에서 끝나는 경우가 모두 맞아야 한다. 정답이 나온 뒤에 남은 추측 글자는 처리하지 않는다."},
 {ch:"ch13", t:"학생 정보 입력과 장학 대상", d:"학번, 이름, 학점을 입력받아 구조체에 저장하고 출력하는 프로그램을 작성하시오.\n요구 사항:\n1. struct student에 int number, char name[20], double grade를 둔다.\n2. 한 줄에 \"학번 이름 학점\" 순서로 입력된다. 이름에는 공백이 없다.\n3. 학번, 이름, 학점(소수점 아래 2자리)을 한 줄씩 출력한다.\n4. 학점이 4.0 이상이면 \"장학 대상: 예\", 아니면 \"장학 대상: 아니오\"를 출력한다.\n입력 예: 20190001 Kim 4.3\n출력 예:\n학번: 20190001\n이름: Kim\n학점: 4.30\n장학 대상: 예",
  tests:[{in:"20190001 Kim 4.3\n", out:"학번: 20190001\n이름: Kim\n학점: 4.30\n장학 대상: 예\n"},
   {in:"20201234 Lee 3.99\n", out:"학번: 20201234\n이름: Lee\n학점: 3.99\n장학 대상: 아니오\n"},
   {in:"1 Park 4.0\n", out:"학번: 1\n이름: Park\n학점: 4.00\n장학 대상: 예\n"},
   {in:"7 Choi 0.0\n", out:"학번: 7\n이름: Choi\n학점: 0.00\n장학 대상: 아니오\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

struct student {
    int number;
    char name[20];
    double grade;
};

int main(void)
{
    struct student s;

    scanf("%d %s %lf", &s.number, s.name, &s.grade);
    printf("학번: %d\n", s.number);
    printf("이름: %s\n", s.name);
    printf("학점: %.2f\n", s.grade);
    if (s.grade >= 4.0)
        printf("장학 대상: 예\n");
    else
        printf("장학 대상: 아니오\n");
    return 0;
}`,
  h:["scanf에서 정수 멤버와 실수 멤버는 &를 붙이고, 문자 배열 멤버 s.name에는 붙이지 않는다.","double은 scanf에서 %lf로 읽는다."],
  e:"구조체 멤버는 일반 변수처럼 scanf에 넘기며, 문자 배열은 이름 자체가 주소이므로 &가 필요 없다. 4.0은 이상(>=)에 포함되므로 경계값에서 예가 된다."},
 {ch:"ch13", t:"두 점 사이의 거리", d:"2차원 평면의 두 점의 좌표를 입력받아 거리를 구하는 프로그램을 작성하시오.\n요구 사항:\n1. 점을 struct point(int x, int y)로 표현한다.\n2. 입력은 \"x1 y1 x2 y2\" 순서로 한 줄에 주어진다.\n3. math.h의 sqrt를 사용하고, 거리를 소수점 아래 2자리까지 출력한다.\n4. 출력 형식: 거리: 5.00\n입력 예: 0 0 3 4\n출력 예: 거리: 5.00",
  tests:[{in:"0 0 3 4\n", out:"거리: 5.00\n"},
   {in:"1 1 1 1\n", out:"거리: 0.00\n"},
   {in:"-2 5 4 -3\n", out:"거리: 10.00\n"},
   {in:"0 0 1 1\n", out:"거리: 1.41\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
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

    scanf("%d %d %d %d", &p1.x, &p1.y, &p2.x, &p2.y);
    xdiff = p1.x - p2.x;
    ydiff = p1.y - p2.y;
    dist = sqrt((double)(xdiff * xdiff + ydiff * ydiff));
    printf("거리: %.2f\n", dist);
    return 0;
}`,
  h:["거리 = sqrt((x1 - x2)^2 + (y1 - y2)^2). 제곱은 같은 수를 곱해서 구한다.","정수 xdiff * xdiff는 int이므로 sqrt에 넘길 때 double로 바꿔 준다."],
  e:"좌표 차이가 음수여도 제곱하면 양수가 되므로 점의 순서와 상관없다. 같은 점이면 거리가 0.00이다."},
 {ch:"ch13", t:"사각형의 면적과 둘레", d:"사각형을 왼쪽 위 점과 오른쪽 아래 점으로 나타내고 면적과 둘레를 구하는 프로그램을 작성하시오.\n요구 사항:\n1. struct point(int x, int y)와, 이를 두 개 멤버로 가지는 struct rect를 만든다.\n2. 입력은 \"x1 y1 x2 y2\"(왼쪽 위, 오른쪽 아래) 순서이며 x2 >= x1, y2 >= y1이다.\n3. 출력 형식:\n면적: 15\n둘레: 16\n입력 예: 1 2 6 5\n출력 예:\n면적: 15\n둘레: 16",
  tests:[{in:"1 2 6 5\n", out:"면적: 15\n둘레: 16\n"},
   {in:"0 0 4 4\n", out:"면적: 16\n둘레: 16\n"},
   {in:"2 1 3 9\n", out:"면적: 8\n둘레: 18\n"},
   {in:"5 5 5 5\n", out:"면적: 0\n둘레: 0\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

struct point {
    int x;
    int y;
};

struct rect {
    struct point p1;
    struct point p2;
};

int main(void)
{
    struct rect r;
    int w, h;

    scanf("%d %d %d %d", &r.p1.x, &r.p1.y, &r.p2.x, &r.p2.y);
    w = r.p2.x - r.p1.x;
    h = r.p2.y - r.p1.y;
    printf("면적: %d\n", w * h);
    printf("둘레: %d\n", 2 * w + 2 * h);
    return 0;
}`,
  h:["입력은 r.p1.x, r.p1.y, r.p2.x, r.p2.y 순서로 받는다.","너비 w는 x 좌표 차이, 높이 h는 y 좌표 차이다."],
  e:"안쪽 구조체의 멤버는 r.p1.x처럼 점 연산자를 이어서 참조한다. 너비와 높이가 서로 다른 경우(5와 3)를 시험해 x와 y를 바꿔 쓴 실수를 잡는다. 크기가 0인 사각형은 면적과 둘레가 모두 0이다."},
 {ch:"ch13", t:"최고 평점 학생 찾기", d:"학생 n명의 정보를 입력받아 평점이 가장 높은 학생을 찾는 프로그램을 작성하시오.\n요구 사항:\n1. 첫 줄에 학생 수 n(1 이상 10 이하), 다음 n줄에 \"학번 이름 평점\"이 주어진다.\n2. 구조체 배열을 사용하고, 배열과 크기를 받아 최고 평점 학생을 돌려주는 함수 struct student get_max_stu(struct student list[], int size)를 만든다.\n3. 평점이 같으면 먼저 입력된 학생을 고른다.\n4. 출력 형식: 최고 평점: Lee (학번 20190002) 4.20\n입력 예:\n3\n20190001 Kim 3.5\n20190002 Lee 4.2\n20190003 Park 3.9\n출력 예: 최고 평점: Lee (학번 20190002) 4.20",
  tests:[{in:"3\n20190001 Kim 3.5\n20190002 Lee 4.2\n20190003 Park 3.9\n", out:"최고 평점: Lee (학번 20190002) 4.20\n"},
   {in:"2\n1 A 4.0\n2 B 4.0\n", out:"최고 평점: A (학번 1) 4.00\n"},
   {in:"1\n77 Solo 2.5\n", out:"최고 평점: Solo (학번 77) 2.50\n"},
   {in:"4\n10 Aa 1.5\n11 Bb 2.5\n12 Cc 3.5\n13 Dd 4.5\n", out:"최고 평점: Dd (학번 13) 4.50\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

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
    struct student list[10];
    struct student best;
    int n, i;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d %s %lf", &list[i].number, list[i].name, &list[i].grade);
    best = get_max_stu(list, n);
    printf("최고 평점: %s (학번 %d) %.2f\n", best.name, best.number, best.grade);
    return 0;
}`,
  h:["첫 학생을 최고로 가정하고 두 번째부터 비교한다.","평점이 같을 때 바꾸지 않으려면 > 로 비교한다. 구조체는 =로 통째로 대입할 수 있다."],
  e:"strict 비교(>)를 쓰면 같은 평점에서 나중 학생으로 바뀌지 않아 먼저 입력된 학생이 남는다. 배열을 함수에 넘기면 주소가 넘어가고, 반환값은 구조체 복사본이다."},
 {ch:"ch13", t:"분수 덧셈", d:"두 분수를 더해 기약분수로 출력하는 프로그램을 작성하시오.\n요구 사항:\n1. struct fraction(int num, int den)을 만든다.\n2. 두 분수를 받아 합을 구조체로 돌려주는 함수 struct fraction add(struct fraction a, struct fraction b)를 만든다. 반환 전에 최대공약수로 약분한다.\n3. 입력은 \"a/b c/d\" 형식이며 모든 수는 1 이상 20 이하의 정수다.\n4. 출력 형식: 5/6 (자연수가 되어도 2/1처럼 분모 1을 쓴다)\n입력 예: 1/2 1/3\n출력 예: 5/6",
  tests:[{in:"1/2 1/3\n", out:"5/6\n"},
   {in:"1/2 1/2\n", out:"1/1\n"},
   {in:"1/6 1/3\n", out:"1/2\n"},
   {in:"7/12 5/18\n", out:"31/36\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

struct fraction {
    int num;
    int den;
};

int gcd(int a, int b)
{
    int t;

    while (b != 0)
    {
        t = a % b;
        a = b;
        b = t;
    }
    return a;
}

struct fraction add(struct fraction a, struct fraction b)
{
    struct fraction r;
    int g;

    r.num = a.num * b.den + b.num * a.den;
    r.den = a.den * b.den;
    g = gcd(r.num, r.den);
    r.num /= g;
    r.den /= g;
    return r;
}

int main(void)
{
    struct fraction a, b, sum;

    scanf("%d/%d %d/%d", &a.num, &a.den, &b.num, &b.den);
    sum = add(a, b);
    printf("%d/%d\n", sum.num, sum.den);
    return 0;
}`,
  h:["a/b + c/d = (a*d + c*b) / (b*d). 통분한 뒤에 약분한다.","최대공약수는 유클리드 호제법 gcd(a, b) = gcd(b, a % b)로 구한다. 분자와 분모를 gcd로 나눈다."],
  e:"구조체를 값으로 받아 새 구조체를 만들어 돌려주는 전형적인 함수다. 1/2 + 1/2는 통분하면 4/4이고 약분해서 1/1이 된다. 약분하지 않으면 1/6 + 1/3이 9/18로 남는다."},
 {ch:"ch13", t:"평점 내림차순 정렬", d:"학생 n명의 이름과 평점을 입력받아 평점이 높은 순서로 정렬해 출력하는 프로그램을 작성하시오.\n요구 사항:\n1. 첫 줄에 n(1 이상 10 이하), 다음 n줄에 \"이름 평점\"이 주어진다.\n2. struct student(char name[20], double grade)의 배열을 정렬한다. 자리를 바꿀 때는 구조체째 대입한다.\n3. 평점이 같으면 입력된 순서를 유지한다.\n4. \"순위. 이름 평점(소수점 아래 2자리)\" 형식으로 한 줄씩 출력한다.\n입력 예:\n4\nKim 3.5\nLee 4.2\nPark 3.9\nChoi 2.8\n출력 예:\n1. Lee 4.20\n2. Park 3.90\n3. Kim 3.50\n4. Choi 2.80",
  tests:[{in:"4\nKim 3.5\nLee 4.2\nPark 3.9\nChoi 2.8\n", out:"1. Lee 4.20\n2. Park 3.90\n3. Kim 3.50\n4. Choi 2.80\n"},
   {in:"3\nA 3.5\nB 4.0\nC 3.5\n", out:"1. B 4.00\n2. A 3.50\n3. C 3.50\n"},
   {in:"1\nSolo 4.5\n", out:"1. Solo 4.50\n"},
   {in:"5\nA 1.0\nB 2.0\nC 3.0\nD 4.0\nE 4.5\n", out:"1. E 4.50\n2. D 4.00\n3. C 3.00\n4. B 2.00\n5. A 1.00\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

struct student {
    char name[20];
    double grade;
};

int main(void)
{
    struct student list[10];
    struct student tmp;
    int n, i, j;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%s %lf", list[i].name, &list[i].grade);

    for (i = 0; i < n - 1; i++)
        for (j = 0; j < n - 1 - i; j++)
            if (list[j].grade < list[j + 1].grade)
            {
                tmp = list[j];
                list[j] = list[j + 1];
                list[j + 1] = tmp;
            }

    for (i = 0; i < n; i++)
        printf("%d. %s %.2f\n", i + 1, list[i].name, list[i].grade);
    return 0;
}`,
  h:["정수 배열의 버블 정렬과 같다. 비교는 list[j].grade로, 자리 바꾸기는 구조체 tmp를 써서 한다.","평점이 같을 때 바꾸지 않으면(< 로 비교) 입력 순서가 유지된다."],
  e:"구조체는 =로 통째로 대입되므로 멤버별로 옮기지 않고 tmp를 거쳐 세 번의 대입으로 자리를 바꾼다. 같은 평점끼리 바꾸지 않는 버블 정렬은 순서를 유지한다."},
 {ch:"ch13", t:"Lab: 은행 입출금 시스템", d:"PIN 번호를 확인하고 입금, 출금, 잔액 조회를 하는 메뉴 프로그램을 작성하시오.\n요구 사항:\n1. struct account(char name[20], int balance)를 만들고 처음 잔액은 100000으로 한다. 올바른 PIN은 1234이며 int checkPin(int enteredPin, int correctPin) 함수로 검사한다.\n2. 먼저 PIN을 한 줄에 하나씩 입력받는다. 틀리면 \"PIN 오류\"를 출력하고 다시 입력받으며, 맞으면 \"로그인 성공\"을 출력한다.\n3. 이어서 메뉴 번호를 입력받는다. 1은 금액을 입력받아 입금하고 \"입금 완료\"를 출력한다. 2는 금액을 입력받아 출금하는데, 금액이 잔액보다 크면 \"잔액 부족\", 아니면 \"출금 완료\"를 출력한다. 3은 \"잔액: 금액\"을 출력한다. 4는 \"종료\"를 출력하고 끝낸다. 그 밖의 번호는 \"잘못된 선택입니다.\"를 출력한다.\n4. 입금과 출금은 계좌의 포인터를 받는 함수 deposit, withdraw로 만든다(withdraw는 부족하면 -1, 성공하면 0을 반환).\n입력 예:\n1111\n1234\n1\n5000\n3\n2\n200000\n2\n30000\n3\n4\n출력 예:\nPIN 오류\n로그인 성공\n입금 완료\n잔액: 105000\n잔액 부족\n출금 완료\n잔액: 75000\n종료",
  tests:[{in:"1111\n1234\n1\n5000\n3\n2\n200000\n2\n30000\n3\n4\n", out:"PIN 오류\n로그인 성공\n입금 완료\n잔액: 105000\n잔액 부족\n출금 완료\n잔액: 75000\n종료\n"},
   {in:"1234\n3\n4\n", out:"로그인 성공\n잔액: 100000\n종료\n"},
   {in:"1234\n2\n100000\n3\n4\n", out:"로그인 성공\n출금 완료\n잔액: 0\n종료\n"},
   {in:"0\n9999\n1234\n5\n1\n1\n3\n4\n", out:"PIN 오류\nPIN 오류\n로그인 성공\n잘못된 선택입니다.\n입금 완료\n잔액: 100001\n종료\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

struct account {
    char name[20];
    int balance;
};

int checkPin(int enteredPin, int correctPin)
{
    return enteredPin == correctPin;
}

void deposit(struct account *acc, int amount)
{
    acc->balance += amount;
}

int withdraw(struct account *acc, int amount)
{
    if (amount > acc->balance)
        return -1;
    acc->balance -= amount;
    return 0;
}

int main(void)
{
    struct account myacc = { "Kim", 100000 };
    const int correctPin = 1234;
    int enteredPin, choice, amount;

    scanf("%d", &enteredPin);
    while (!checkPin(enteredPin, correctPin))
    {
        printf("PIN 오류\n");
        scanf("%d", &enteredPin);
    }
    printf("로그인 성공\n");

    while (scanf("%d", &choice) == 1)
    {
        if (choice == 4)
        {
            printf("종료\n");
            break;
        }
        switch (choice)
        {
        case 1:
            scanf("%d", &amount);
            deposit(&myacc, amount);
            printf("입금 완료\n");
            break;
        case 2:
            scanf("%d", &amount);
            if (withdraw(&myacc, amount) == -1)
                printf("잔액 부족\n");
            else
                printf("출금 완료\n");
            break;
        case 3:
            printf("잔액: %d\n", myacc.balance);
            break;
        default:
            printf("잘못된 선택입니다.\n");
        }
    }
    return 0;
}`,
  h:["PIN 확인은 while (!checkPin(...))로 맞을 때까지 다시 입력받는다.","deposit과 withdraw에는 &myacc를 넘기고, 함수 안에서는 acc->balance로 잔액을 바꾼다.","출금 금액이 잔액과 같으면 부족하지 않다. 비교는 amount > acc->balance로 한다."],
  e:"계좌를 포인터로 넘겨야 함수 안에서 바꾼 잔액이 main의 myacc에 반영된다. 잔액과 똑같은 금액의 출금은 성공해야 하므로 부족 조건에 >=를 쓰면 안 된다."},
 {ch:"ch13", t:"도형 넓이 (공용체, 열거형, typedef)", d:"원, 직사각형, 삼각형의 넓이를 구하는 프로그램을 작성하시오.\n요구 사항:\n1. typedef로 열거형 ShapeType(CIRCLE, RECTANGLE, TRIANGLE)과 구조체 Size(double w, double h), Shape를 만든다. Shape는 type 멤버와, 반지름(double radius) 또는 Size 중 하나를 담는 공용체 멤버 u를 가진다.\n2. 첫 줄에 도형 수 n(1 이상 10 이하), 다음 n줄에 도형이 주어진다. \"C 반지름\"은 원, \"R 가로 세로\"는 직사각형, \"T 밑변 높이\"는 삼각형이다.\n3. 넓이를 구하는 함수 double area(Shape s)를 만든다. 원주율은 3.14로 한다.\n4. \"번호: 이름 넓이(소수점 아래 2자리)\"를 한 줄씩 출력한다. 이름은 원, 직사각형, 삼각형이다.\n5. 마지막 줄에 \"합계: 넓이\"를 출력한다.\n입력 예:\n3\nC 2\nR 3 4\nT 5 6\n출력 예:\n1: 원 12.56\n2: 직사각형 12.00\n3: 삼각형 15.00\n합계: 39.56",
  tests:[{in:"3\nC 2\nR 3 4\nT 5 6\n", out:"1: 원 12.56\n2: 직사각형 12.00\n3: 삼각형 15.00\n합계: 39.56\n"},
   {in:"1\nR 0.5 4\n", out:"1: 직사각형 2.00\n합계: 2.00\n"},
   {in:"2\nT 3 3\nC 1\n", out:"1: 삼각형 4.50\n2: 원 3.14\n합계: 7.64\n"},
   {in:"4\nC 10\nR 1.5 2\nT 8 0.5\nC 3\n", out:"1: 원 314.00\n2: 직사각형 3.00\n3: 삼각형 2.00\n4: 원 28.26\n합계: 347.26\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

typedef enum { CIRCLE, RECTANGLE, TRIANGLE } ShapeType;

typedef struct {
    double w;
    double h;
} Size;

typedef struct {
    ShapeType type;
    union {
        double radius;
        Size size;
    } u;
} Shape;

double area(Shape s)
{
    switch (s.type)
    {
    case CIRCLE:
        return 3.14 * s.u.radius * s.u.radius;
    case RECTANGLE:
        return s.u.size.w * s.u.size.h;
    case TRIANGLE:
        return s.u.size.w * s.u.size.h / 2;
    }
    return 0;
}

int main(void)
{
    Shape list[10];
    char *names[] = { "원", "직사각형", "삼각형" };
    char c;
    int n, i;
    double total = 0, a;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
    {
        scanf(" %c", &c);
        if (c == 'C')
        {
            list[i].type = CIRCLE;
            scanf("%lf", &list[i].u.radius);
        }
        else
        {
            list[i].type = (c == 'R') ? RECTANGLE : TRIANGLE;
            scanf("%lf %lf", &list[i].u.size.w, &list[i].u.size.h);
        }
    }
    for (i = 0; i < n; i++)
    {
        a = area(list[i]);
        total += a;
        printf("%d: %s %.2f\n", i + 1, names[list[i].type], a);
    }
    printf("합계: %.2f\n", total);
    return 0;
}`,
  h:["공용체는 한 번에 한 멤버만 쓴다. type을 보고 어느 멤버를 읽을지 정한다.","scanf(\" %c\", &c)에서 %c 앞의 공백은 앞 줄의 줄바꿈 문자를 건너뛴다.","열거 상수는 0, 1, 2이므로 이름 배열의 인덱스로 쓸 수 있다."],
  e:"type 멤버가 공용체의 해석 방법을 알려 준다. 원은 radius를, 직사각형과 삼각형은 Size 구조체를 쓰므로 같은 메모리를 서로 다른 용도로 나눠 쓴다. typedef 덕분에 struct와 enum 키워드를 반복하지 않는다."},
 {ch:"ch14", t:"날짜 문자열 해석", d:"한 줄로 입력된 날짜를 해석해 출력하는 프로그램을 작성하시오.\n요구 사항:\n1. fgets로 한 줄을 읽고, 그 문자열에 sscanf(line, \"%d-%d-%d\", ...)를 적용한다.\n2. 세 숫자를 모두 읽었으면 \"연도년 월월 일일\" 형식으로 출력한다. 0이 붙은 숫자(01)는 1로 출력한다.\n3. 세 개를 다 읽지 못했으면(sscanf의 반환값이 3이 아니면) \"형식 오류\"를 출력한다.\n입력 예: 2026-11-30\n출력 예: 2026년 11월 30일",
  tests:[{in:"2026-11-30\n", out:"2026년 11월 30일\n"},
   {in:"1999-01-05\n", out:"1999년 1월 5일\n"},
   {in:"2026/11/30\n", out:"형식 오류\n"},
   {in:"2026-11\n", out:"형식 오류\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    char line[100];
    int y, m, d;

    fgets(line, sizeof(line), stdin);
    if (sscanf(line, "%d-%d-%d", &y, &m, &d) == 3)
        printf("%d년 %d월 %d일\n", y, m, d);
    else
        printf("형식 오류\n");
    return 0;
}`,
  h:["sscanf는 scanf와 같지만 첫 인수로 읽을 문자열을 받는다. 서식 안의 -는 입력에도 그대로 있어야 하는 글자다.","반환값은 성공적으로 읽은 항목 수다. 2026-11은 두 개만 읽는다."],
  e:"%d는 앞의 0을 읽어 숫자로 만들므로 01은 1이 된다. 서식과 맞지 않는 글자(/)를 만나면 거기서 읽기를 멈추므로 반환값이 1에 그친다."},
 {ch:"ch14", t:"fputc로 글자 밀어 저장하기", d:"영문 단어 하나를 입력받아 각 알파벳을 다음 글자로 바꿔 파일에 한 글자씩 저장한 뒤, 파일을 다시 열어 읽어 출력하는 프로그램을 작성하시오.\n요구 사항:\n1. 단어는 scanf(\"%s\")로 읽는다(최대 50글자). 알파벳이 아닌 문자는 바꾸지 않는다.\n2. a는 b로, z는 a로, A는 B로, Z는 A로 바꾼다.\n3. 바꾼 글자를 fputc로 enc.txt에 쓰고, 닫은 뒤 \"r\"로 다시 열어 fgetc로 읽어 화면에 출력한다.\n4. 출력 형식: 저장된 내용: bcd\n입력 예: abc\n출력 예: 저장된 내용: bcd",
  tests:[{in:"abc\n", out:"저장된 내용: bcd\n"},
   {in:"xyz\n", out:"저장된 내용: yza\n"},
   {in:"Zebra9\n", out:"저장된 내용: Afcsb9\n"},
   {in:"a\n", out:"저장된 내용: b\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <ctype.h>

int main(void)
{
    char word[100];
    FILE *fp;
    int i, c;

    scanf("%s", word);
    fp = fopen("enc.txt", "w");
    for (i = 0; word[i] != '\0'; i++)
    {
        c = word[i];
        if (c == 'z')
            c = 'a';
        else if (c == 'Z')
            c = 'A';
        else if (isalpha(c))
            c++;
        fputc(c, fp);
    }
    fclose(fp);

    fp = fopen("enc.txt", "r");
    printf("저장된 내용: ");
    while ((c = fgetc(fp)) != EOF)
        putchar(c);
    putchar('\n');
    fclose(fp);
    return 0;
}`,
  h:["z와 Z는 바로 다음 문자가 알파벳이 아니므로 따로 처리한다.","파일에 쓴 뒤에는 fclose로 닫아야 읽을 수 있다. 읽을 때 EOF를 담으려면 변수를 int로 선언한다."],
  e:"파일 입출력의 기본 순서인 열기, 쓰기, 닫기, 다시 열기, 읽기, 닫기를 연습한다. Zebra9에서 숫자 9는 알파벳이 아니므로 그대로 저장된다."},
 {ch:"ch14", t:"파일의 줄 수와 문자 수", d:"data.txt를 읽어 줄 수와 문자 수를 출력하는 프로그램을 작성하시오.\n요구 사항:\n1. fgetc로 한 문자씩 끝까지 읽는다. 파일은 이미 있다.\n2. 문자 수에는 줄바꿈 문자를 넣지 않는다.\n3. 줄 수는 줄바꿈 문자의 개수에, 마지막 줄이 줄바꿈 없이 끝났으면 1을 더한 값이다. 빈 파일은 0줄이다.\n4. 출력 형식:\n줄 수: 3\n문자 수: 18\ndata.txt 내용:\nhello\nc language\nbye\n출력 예:\n줄 수: 3\n문자 수: 18",
  tests:[{in:"", out:"줄 수: 3\n문자 수: 18\n", files:{"data.txt":"hello\nc language\nbye\n"}},
   {in:"", out:"줄 수: 2\n문자 수: 6\n", files:{"data.txt":"abc\ndef"}},
   {in:"", out:"줄 수: 0\n문자 수: 0\n", files:{"data.txt":""}},
   {in:"", out:"줄 수: 3\n문자 수: 1\n", files:{"data.txt":"\n\nx\n"}}],
  sol:R`#include <stdio.h>

int main(void)
{
    FILE *fp;
    int c, last = '\n';
    int lines = 0, chars = 0;

    fp = fopen("data.txt", "r");
    if (fp == NULL)
    {
        printf("파일 열기 실패\n");
        return 1;
    }
    while ((c = fgetc(fp)) != EOF)
    {
        if (c == '\n')
            lines++;
        else
            chars++;
        last = c;
    }
    if (last != '\n')
        lines++;
    fclose(fp);
    printf("줄 수: %d\n", lines);
    printf("문자 수: %d\n", chars);
    return 0;
}`,
  h:["마지막으로 읽은 문자를 변수 last에 기억해 두면 마지막 줄이 줄바꿈으로 끝났는지 알 수 있다.","빈 파일에서는 한 글자도 읽지 않으므로 last의 처음 값을 '\\n'으로 두면 줄 수가 늘지 않는다."],
  e:"마지막 줄에 줄바꿈이 없어도 한 줄로 세야 하므로 마지막 문자를 기억한다. 빈 줄도 줄바꿈 문자가 있으면 한 줄이다."},
 {ch:"ch14", t:"파일을 대문자로 바꿔 복사", d:"input.txt를 한 줄씩 읽어 대문자로 바꿔 output.txt에 쓰고, output.txt를 다시 열어 내용을 화면에 출력하는 프로그램을 작성하시오.\n요구 사항:\n1. fgets와 fputs로 줄 단위로 처리한다(한 줄은 100글자 이하).\n2. toupper를 사용한다. 알파벳이 아닌 문자는 그대로 둔다.\n3. 쓰기를 마친 파일은 fclose로 닫은 뒤 \"r\"로 열어 읽는다.\ninput.txt 내용:\nhello world\nC language 101\n출력 예:\nHELLO WORLD\nC LANGUAGE 101",
  tests:[{in:"", out:"HELLO WORLD\nC LANGUAGE 101\n", files:{"input.txt":"hello world\nC language 101\n"}},
   {in:"", out:"ALREADY UPPER\n", files:{"input.txt":"Already UPPER\n"}},
   {in:"", out:"X\nY\nZ\n", files:{"input.txt":"x\ny\nz\n"}},
   {in:"", out:"A1 B2\nC3 D4\n", files:{"input.txt":"a1 b2\nc3 d4\n"}}],
  sol:R`#include <stdio.h>
#include <ctype.h>

int main(void)
{
    FILE *in, *out;
    char buffer[100];
    int i;

    in = fopen("input.txt", "r");
    out = fopen("output.txt", "w");
    if (in == NULL || out == NULL)
    {
        printf("파일 열기 실패\n");
        return 1;
    }
    while (fgets(buffer, sizeof(buffer), in) != NULL)
    {
        for (i = 0; buffer[i] != '\0'; i++)
            buffer[i] = toupper(buffer[i]);
        fputs(buffer, out);
    }
    fclose(in);
    fclose(out);

    out = fopen("output.txt", "r");
    while (fgets(buffer, sizeof(buffer), out) != NULL)
        printf("%s", buffer);
    fclose(out);
    return 0;
}`,
  h:["입력 파일은 \"r\", 출력 파일은 \"w\"로 연다. 둘 다 NULL인지 확인한다.","output.txt를 읽기 전에 반드시 fclose(out)로 닫아야 내용이 저장된다."],
  e:"강의의 파일 복사 프로그램에서 fputs 앞에 toupper 반복을 끼운 것이다. 쓰는 파일을 닫지 않고 바로 읽으면 내용이 아직 파일에 없을 수 있다."},
 {ch:"ch14", t:"파일에서 단어 찾기", d:"memo.txt에서 단어가 들어 있는 줄을 찾는 프로그램을 작성하시오.\n요구 사항:\n1. 찾을 단어를 scanf(\"%s\")로 입력받는다. 대소문자를 구분한다.\n2. memo.txt를 fgets로 한 줄씩(한 줄은 255글자 이하) 읽고, strstr로 단어가 들어 있는 줄을 찾는다.\n3. 찾은 줄은 \"줄번호: 줄내용\" 형식으로 출력한다(줄 끝의 줄바꿈 문자는 출력 때 한 번만 나오게 한다). 줄 번호는 1부터다.\n4. 한 줄도 찾지 못하면 \"발견되지 않았습니다.\"를 출력한다.\nmemo.txt 내용:\napple pie\nbanana split\ngreen apple\nGrape\n입력 예: apple\n출력 예:\n1: apple pie\n3: green apple",
  tests:[{in:"apple\n", out:"1: apple pie\n3: green apple\n", files:{"memo.txt":"apple pie\nbanana split\ngreen apple\nGrape\n"}},
   {in:"kiwi\n", out:"발견되지 않았습니다.\n", files:{"memo.txt":"apple pie\nbanana split\ngreen apple\nGrape\n"}},
   {in:"an\n", out:"2: banana split\n", files:{"memo.txt":"apple pie\nbanana split\ngreen apple\nGrape\n"}},
   {in:"Grape\n", out:"4: Grape\n", files:{"memo.txt":"apple pie\nbanana split\ngreen apple\nGrape\n"}}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>
#include <string.h>

int main(void)
{
    FILE *fp;
    char word[100], buffer[256];
    char *nl;
    int line_num = 0, found = 0;

    scanf("%s", word);
    fp = fopen("memo.txt", "r");
    if (fp == NULL)
    {
        printf("파일 열기 실패\n");
        return 1;
    }
    while (fgets(buffer, sizeof(buffer), fp) != NULL)
    {
        line_num++;
        nl = strchr(buffer, '\n');
        if (nl != NULL)
            *nl = '\0';
        if (strstr(buffer, word) != NULL)
        {
            printf("%d: %s\n", line_num, buffer);
            found++;
        }
    }
    fclose(fp);
    if (found == 0)
        printf("발견되지 않았습니다.\n");
    return 0;
}`,
  h:["줄 번호는 줄을 읽을 때마다 1씩 늘린다. 찾았는지는 개수 변수로 기억해 두었다가 반복이 끝난 뒤 확인한다.","strstr(buffer, word)가 NULL이 아니면 줄 안에 단어가 있는 것이다. 부분 문자열도 찾는다."],
  e:"an은 banana 안에서 찾아지므로 단어 전체가 아니어도 된다. 한 줄도 찾지 못한 경우는 반복문이 끝난 뒤에야 알 수 있으므로 개수 변수가 필요하다."},
 {ch:"ch14", t:"성적 파일 쓰고 읽어 평균 구하기", d:"학생의 성적을 파일에 쓰고 다시 읽어 평균과 최고 점수를 구하는 프로그램을 작성하시오.\n요구 사항:\n1. 첫 줄에 학생 수 n(1 이상 20 이하), 다음 n줄에 \"학번 이름 점수\"(정수, 이름은 영문)가 주어진다.\n2. 입력받은 n명을 fprintf로 score.txt에 한 줄씩 쓰고 닫는다.\n3. score.txt를 다시 열어 fscanf로 끝까지 읽는다. 읽은 학생 수가 n과 같아야 한다.\n4. 평균은 소수점 아래 2자리, 최고 점수 학생이 여럿이면 먼저 나온 학생을 출력한다.\n5. 출력 형식:\n학생 수: 3\n평균: 82.67\n최고: Kim 90\n입력 예:\n3\n1 Kim 90\n2 Lee 75\n3 Park 83\n출력 예:\n학생 수: 3\n평균: 82.67\n최고: Kim 90",
  tests:[{in:"3\n1 Kim 90\n2 Lee 75\n3 Park 83\n", out:"학생 수: 3\n평균: 82.67\n최고: Kim 90\n"},
   {in:"1\n5 Solo 100\n", out:"학생 수: 1\n평균: 100.00\n최고: Solo 100\n"},
   {in:"2\n1 A 70\n2 B 70\n", out:"학생 수: 2\n평균: 70.00\n최고: A 70\n"},
   {in:"2\n1 Kim 100\n2 Lee 0\n", out:"학생 수: 2\n평균: 50.00\n최고: Kim 100\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    FILE *fp;
    int n, i, id, score;
    int count = 0, total = 0, best = -1;
    char name[20], best_name[20] = "";

    scanf("%d", &n);
    fp = fopen("score.txt", "w");
    for (i = 0; i < n; i++)
    {
        scanf("%d %s %d", &id, name, &score);
        fprintf(fp, "%d %s %d\n", id, name, score);
    }
    fclose(fp);

    fp = fopen("score.txt", "r");
    while (fscanf(fp, "%d %s %d", &id, name, &score) == 3)
    {
        count++;
        total += score;
        if (score > best)
        {
            best = score;
            sprintf(best_name, "%s", name);
        }
    }
    fclose(fp);

    printf("학생 수: %d\n", count);
    printf("평균: %.2f\n", (double)total / count);
    printf("최고: %s %d\n", best_name, best);
    return 0;
}`,
  h:["fscanf가 3을 돌려주는 동안만 반복하면 마지막 줄을 두 번 읽지 않는다.","최고 점수의 처음 값은 -1로 두고, 더 클 때만(>) 이름과 점수를 갱신하면 같은 점수에서 먼저 나온 학생이 남는다."],
  e:"while (!feof(fp))로 읽으면 마지막 줄 뒤의 줄바꿈 때문에 파일 끝에 도달하기 전에 한 번 더 반복해 학생 수가 하나 늘고 값이 중복된다. fscanf의 반환값으로 검사하면 이를 피한다. 점수가 0인 학생도 평균에 들어가야 한다."},
 {ch:"ch14", t:"이진 파일에 정수 저장하기", d:"정수 n개를 이진 파일에 저장하고, 파일 크기를 확인한 뒤 읽어 거꾸로 출력하는 프로그램을 작성하시오.\n요구 사항:\n1. 첫 줄에 n(1 이상 20 이하), 둘째 줄에 정수 n개가 주어진다.\n2. num.bin을 \"wb\"로 열어 fwrite로 한 번에 쓰고 닫는다.\n3. \"rb\"로 다시 열어 fseek(fp, 0, SEEK_END)와 ftell로 크기를 구해 출력하고, rewind로 처음으로 돌아가 fread로 읽는다. int는 4바이트로 본다.\n4. 읽은 값을 뒤에서부터 \"거꾸로:\" 다음에 공백으로 구분해 출력한다.\n5. 출력 형식:\n파일 크기: 12바이트\n거꾸로: 30 20 10\n입력 예:\n3\n10 20 30\n출력 예:\n파일 크기: 12바이트\n거꾸로: 30 20 10",
  tests:[{in:"3\n10 20 30\n", out:"파일 크기: 12바이트\n거꾸로: 30 20 10\n"},
   {in:"1\n7\n", out:"파일 크기: 4바이트\n거꾸로: 7\n"},
   {in:"5\n-1 0 1 2 3\n", out:"파일 크기: 20바이트\n거꾸로: 3 2 1 0 -1\n"},
   {in:"4\n100000 -100000 1 2\n", out:"파일 크기: 16바이트\n거꾸로: 2 1 -100000 100000\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

int main(void)
{
    int arr[20], back[20];
    int n, i, count;
    long size;
    FILE *fp;

    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &arr[i]);

    fp = fopen("num.bin", "wb");
    fwrite(arr, sizeof(int), n, fp);
    fclose(fp);

    fp = fopen("num.bin", "rb");
    fseek(fp, 0, SEEK_END);
    size = ftell(fp);
    rewind(fp);
    printf("파일 크기: %ld바이트\n", size);
    count = (int)fread(back, sizeof(int), n, fp);
    fclose(fp);

    printf("거꾸로:");
    for (i = count - 1; i >= 0; i--)
        printf(" %d", back[i]);
    printf("\n");
    return 0;
}`,
  h:["fwrite(arr, sizeof(int), n, fp)로 n개를 한 번에 쓴다. 이진 파일은 \"wb\", \"rb\"로 연다.","크기를 구한 뒤 rewind(fp)로 처음으로 돌아가야 fread가 처음부터 읽는다."],
  e:"이진 모드에서 ftell은 바이트 위치를 정확히 알려 주므로 끝에서 구한 값이 파일 크기다. int가 4바이트이면 크기는 4n이다. 음수도 이진 그대로 저장되어 같은 값으로 읽힌다."},
 {ch:"ch14", t:"Lab: 이진 레코드 파일과 임의 접근", d:"학생 레코드를 이진 파일에 저장하고, 번호로 원하는 레코드만 골라 읽는 프로그램을 작성하시오.\n요구 사항:\n1. struct student(int id, char name[20], int score)를 만든다.\n2. 첫 줄에 학생 수 n(1 이상 10 이하), 다음 n줄에 \"id name score\"가 주어진다. 구조체 하나씩 fwrite로 stu.dat(\"wb\")에 쓰고 닫는다.\n3. 다음 줄에 조회 개수 m, 그다음 줄에 조회할 레코드 번호 m개(0부터 시작)가 주어진다.\n4. stu.dat를 \"rb\"로 열고, 번호 k마다 fseek(fp, k * sizeof(struct student), SEEK_SET)으로 이동해 fread로 읽는다.\n5. 읽었으면 \"[k] id name score\", 읽지 못했으면(번호가 범위 밖) \"[k] 없음\"을 출력한다.\n입력 예:\n3\n1 Kim 90\n2 Lee 75\n3 Park 83\n4\n2 0 5 1\n출력 예:\n[2] 3 Park 83\n[0] 1 Kim 90\n[5] 없음\n[1] 2 Lee 75",
  tests:[{in:"3\n1 Kim 90\n2 Lee 75\n3 Park 83\n4\n2 0 5 1\n", out:"[2] 3 Park 83\n[0] 1 Kim 90\n[5] 없음\n[1] 2 Lee 75\n"},
   {in:"1\n9 Solo 100\n2\n0 1\n", out:"[0] 9 Solo 100\n[1] 없음\n"},
   {in:"2\n1 A 50\n2 B 60\n3\n1 1 0\n", out:"[1] 2 B 60\n[1] 2 B 60\n[0] 1 A 50\n"},
   {in:"4\n10 Aa 1\n20 Bb 2\n30 Cc 3\n40 Dd 4\n1\n3\n", out:"[3] 40 Dd 4\n"}],
  sol:R`#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

struct student {
    int id;
    char name[20];
    int score;
};

int main(void)
{
    struct student s;
    FILE *fp;
    int n, m, i, k;

    scanf("%d", &n);
    fp = fopen("stu.dat", "wb");
    for (i = 0; i < n; i++)
    {
        scanf("%d %s %d", &s.id, s.name, &s.score);
        fwrite(&s, sizeof(struct student), 1, fp);
    }
    fclose(fp);

    fp = fopen("stu.dat", "rb");
    scanf("%d", &m);
    for (i = 0; i < m; i++)
    {
        scanf("%d", &k);
        fseek(fp, (long)k * (long)sizeof(struct student), SEEK_SET);
        if (fread(&s, sizeof(struct student), 1, fp) == 1)
            printf("[%d] %d %s %d\n", k, s.id, s.name, s.score);
        else
            printf("[%d] 없음\n", k);
    }
    fclose(fp);
    return 0;
}`,
  h:["레코드 k의 위치는 k * sizeof(struct student)바이트다. SEEK_SET 기준으로 fseek한다.","fread는 읽은 원소의 개수를 돌려준다. 1이 아니면 읽기에 실패한 것이다.","같은 번호를 여러 번 조회해도 매번 fseek로 위치를 정하면 된다."],
  e:"고정 크기 레코드를 이진 파일에 저장하면 파일을 처음부터 읽지 않고 원하는 레코드로 바로 이동할 수 있다. 번호가 n과 같아도 파일의 끝이므로 읽기에 실패한다."}
]});
})();
