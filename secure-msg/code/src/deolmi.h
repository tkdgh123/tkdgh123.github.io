// 덜미 공통 헤더: 네 파일이 같이 쓰는 상수, 구조체, 전역 변수, 함수 선언
// 파일마다 맡은 사람
//   net.c     김창식  통신 바탕(패킷), 방장 중계, 받기 루프, 카메라 지킴이
//   main.c    김현서  방 열기와 접속, 화면 출력, 입력과 명령어, 채팅, 창 화면, main
//   crypto.c  전도현  키 교환, 래칫 암호화, 받은 것 열기, /tamper 시연
//   lock.c    김민서  N인 합의 잠금 (/lock, /open, /approve)
#ifndef DEOLMI_H
#define DEOLMI_H

#define _CRT_SECURE_NO_WARNINGS
#pragma execution_character_set("utf-8")   // 한글 안 깨지게
#include <winsock2.h>
#include <ws2tcpip.h>
#include <windows.h>
#include <shellapi.h>
#define SODIUM_STATIC
#include <sodium.h>
#pragma comment(lib, "ws2_32.lib")
#pragma comment(lib, "shell32.lib")
#pragma comment(lib, "advapi32.lib")
#pragma comment(lib, "libsodium.lib")
#include <stdio.h>
#include <stdlib.h>
#include <stdarg.h>
#include <stdint.h>
#include <string.h>
#include <wchar.h>




// 통신
// TCP는 메시지가 쪼개지거나 붙어서 올 수 있어서 맨 앞에 길이(4바이트)를 붙여서 보낸다
// 패킷 구조: 길이 4 + 종류 1 + 보낸 사람 16 + 받을 사람 16 + 본문

#define NAME_LEN    16                // 이름 최대 15바이트 + '\0'
#define HEADER_LEN  (1 + NAME_LEN + NAME_LEN)
#define MAX_BODY    65536
#define MAX_PACKET  (4 + HEADER_LEN + MAX_BODY)




// 패킷 종류
// HELLO: 접속할 때 이름과 공개키 보내기, MESSAGE: 채팅, NOTICE: 방장이 보내는 알림, EYE: 카메라 지킴이 상태
// LOCK: 합의 잠금 메시지와 내 조각, OPEN: 잠금 메시지 열어 달라는 요청, SHARE: 열 사람한테 보내는 조각
enum { TYPE_HELLO = 1, TYPE_MESSAGE, TYPE_NOTICE, TYPE_EYE, TYPE_LOCK, TYPE_OPEN, TYPE_SHARE };




struct packet {
    uint8_t  type;
    char     from[NAME_LEN], to[NAME_LEN];
    uint32_t body_len;
    uint8_t  body[MAX_BODY];
};




struct connection {                 // 받은 바이트를 모아두는 버퍼
    int     sock;
    uint8_t buf[MAX_PACKET];
    size_t  len;
};




// 통신 함수
int    open_room(int port);                          // main.c
int    connect_to_host(const char *host, int port);  // main.c
size_t packet_to_bytes(const struct packet *p, uint8_t *bytes);   // net.c
int    send_packet(int sock, const struct packet *p);
int    receive_bytes(struct connection *conn);
int    take_packet(struct connection *conn, struct packet *p);




#ifndef NET_ONLY   // 통신 부분만 따로 테스트할 때(tests)는 여기까지만 씀

#define WEBVIEW_STATIC
#include "webview/webview.h"          // 창 화면 (webview 라이브러리. 본체 webview\webview.cc를 같이 빌드)

#define PORT      9000               // 기본 포트 (켤 때 바꿀 수 있음)
#define MAX_PEOPLE 60                 // 윈도우 select가 64개까지라서
#define MAX_INPUT  1000




// 암호화 상수 (자세한 설명은 crypto.c 맨 위)
#define KEY_LEN    32
#define NONCE_LEN  crypto_aead_xchacha20poly1305_ietf_NPUBBYTES   // 24
#define TAG_LEN    crypto_aead_xchacha20poly1305_ietf_ABYTES      // 16
#define SEQ_LEN    8
#define SEAL_HEAD  (SEQ_LEN + NONCE_LEN)
#define AD_LEN     (1 + NAME_LEN + NAME_LEN + SEQ_LEN)
#define MAX_SKIP   50                 // 중간에 빠진 메시지를 이만큼까지는 건너뛰고 받는다

struct chain {
    uint8_t  key[KEY_LEN];
    uint64_t next_seq;                // 다음에 보낼(받을) 번호
};




// 지금 방에 있는 사람들 (나는 빼고)
// 사람마다 공개키, 방향별 체인 키, 카메라 지킴이 상태를 기억한다
// 카메라 지킴이 상태: 꺼짐, 켜짐, 휴대폰 보임, 카메라 가려짐, 자리 비움, 다른 사람
enum { EYE_OFF, EYE_ON, EYE_PHONE, EYE_DARK, EYE_AWAY, EYE_STRANGER };

struct member {
    char         name[NAME_LEN];
    uint8_t      pk[KEY_LEN];
    struct chain send, recv;
    int          eye;
};




// 방장한테 접속한 참가자 (중계, net.c)
struct client {
    struct connection conn;
    char    name[NAME_LEN];
    int     joined;                   // HELLO 받았는지
    int     stuck;                    // 보내다 막힘. 받기 루프가 내보낸다
    uint8_t pk[KEY_LEN];              // 나중에 들어온 사람한테 넘겨줄 공개키
};




// 이름 뒤 조사 고르기 (has_final은 main.c)
#define I_GA(s)   (has_final(s) ? "이" : "가")
#define EUN(s)    (has_final(s) ? "은" : "는")




// 전역 변수 (정의는 각 파일)
extern int  is_host;                   // main.c
extern char my_name[NAME_LEN];
extern struct packet recv_pkt, send_pkt;
extern CRITICAL_SECTION lock;
extern webview_t ui;
extern struct connection host_conn;
extern int  listen_sock;
extern uint8_t my_pk[KEY_LEN], my_sk[KEY_LEN];   // crypto.c
extern struct member members[MAX_PEOPLE];
extern int  member_count;
extern char tamper_next[NAME_LEN];
extern struct client clients[MAX_PEOPLE];       // net.c
extern int  client_count;
extern int  eye_state;




// net.c (김창식)
int  find_client(const char *name);
void make_packet(struct packet *p, int type, const char *from, const char *to);
void relay(int i, struct packet *p);
DWORD WINAPI network_loop(LPVOID unused);
void send_eye(const char *to);
void start_eye(void);
void register_face(void);
int  find_file(const wchar_t *file, wchar_t path[MAX_PATH]);
void on_eye(const struct packet *p);

// main.c (김현서)
void ui_call(const char *fn, const char *a, const char *b);
void print_line(const char *fmt, ...);
int  has_final(const char *s);
void remove_control_chars(char *s);
int  is_valid_name(const char *s);
int  find_member(const char *name);
void remove_member(const char *name);
void on_message(const struct member *m, uint8_t *text, long len);
void print_notice(const struct packet *p);
int  read_from_host(void);
void host_lost(void);
void accept_client(void);

// crypto.c (전도현)
void add_member(const char *name, const uint8_t pk[KEY_LEN]);
void send_to(struct member *m, int type, const void *text, size_t len);
void handle_incoming(const struct packet *p);
void start_tamper(const char *name);

// lock.c (김민서)
void send_lock(const char *msg);
void on_lock(const struct member *m, const unsigned char *body, long len);
void open_lock(const char *args);
void on_open_request(const struct member *m, const unsigned char *body, long len);
void approve_lock(const char *args);
void on_share(const struct member *m, const unsigned char *body, long len);

#endif   // NET_ONLY
#endif   // DEOLMI_H
