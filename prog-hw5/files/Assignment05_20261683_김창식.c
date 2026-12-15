#define _CRT_SECURE_NO_WARNINGS
#include <stdio.h>

char check_game(char board[3][3]);
void computer_move(char board[3][3]);

int main(void)
{
    char board[3][3];
    int x, y, k, i;
    char result;

    // 보드 초기화
    for (x = 0; x < 3; x++)
        for (y = 0; y < 3; y++) board[x][y] = ' ';

    // 사용자 X, 컴퓨터 O 번갈아 놓기
    for (k = 0; k < 9; k++) {
        if (k % 2 == 0) {
            // (1) 빈칸을 고를 때까지 다시 입력
            while (1) {
                printf("(x, y) 좌표: ");
                scanf(" %d %d", &x, &y);
                if (x < 0 || x > 2 || y < 0 || y > 2)
                    printf("0~2 사이의 좌표를 입력하세요.\n");
                else if (board[x][y] != ' ')
                    printf("이미 놓인 자리입니다. 다른 곳에 놓으세요.\n");
                else
                    break;
            }
            board[x][y] = 'X';
        }
        else {
            // (3) 컴퓨터의 다음 수 결정
            computer_move(board);
        }

        // 보드 출력
        for (i = 0; i < 3; i++) {
            printf("---|---|---\n");
            printf("%c  | %c | %c \n", board[i][0], board[i][1], board[i][2]);
        }
        printf("---|---|---\n");

        // (2) 게임 종료 검사
        result = check_game(board);
        if (result == 'X') {
            printf("X(사용자)가 이겼습니다!\n");
            break;
        }
        else if (result == 'O') {
            printf("O(컴퓨터)가 이겼습니다!\n");
            break;
        }
        else if (result == 'D') {
            printf("비겼습니다!\n");
            break;
        }
    }
    return 0;
}

// 반환값: 이긴 쪽 'X' 또는 'O', 무승부 'D', 진행 중 ' '
char check_game(char board[3][3])
{
    int i, j;

    for (i = 0; i < 3; i++) {
        // 가로줄
        if (board[i][0] != ' ' && board[i][0] == board[i][1] && board[i][1] == board[i][2])
            return board[i][0];
        // 세로줄
        if (board[0][i] != ' ' && board[0][i] == board[1][i] && board[1][i] == board[2][i])
            return board[0][i];
    }
    // 대각선 두 개
    if (board[1][1] != ' ' && board[0][0] == board[1][1] && board[1][1] == board[2][2])
        return board[1][1];
    if (board[1][1] != ' ' && board[0][2] == board[1][1] && board[1][1] == board[2][0])
        return board[1][1];

    // 빈칸이 남아 있으면 진행 중
    for (i = 0; i < 3; i++)
        for (j = 0; j < 3; j++)
            if (board[i][j] == ' ')
                return ' ';

    return 'D';
}

// 처음 나온 빈칸에 O 놓기
void computer_move(char board[3][3])
{
    int x, y;

    for (x = 0; x < 3; x++) {
        for (y = 0; y < 3; y++) {
            if (board[x][y] == ' ') {
                board[x][y] = 'O';
                printf("컴퓨터: %d %d\n", x, y);
                return;
            }
        }
    }
}
