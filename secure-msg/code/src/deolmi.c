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




// 통신 부분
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




// 방장이 방 열기
int open_room(int port)
{
    int sock = (int)socket(AF_INET, SOCK_STREAM, 0);
    struct sockaddr_in addr = {0};
    addr.sin_family = AF_INET;
    addr.sin_port = htons((uint16_t)port);
    addr.sin_addr.s_addr = htonl(INADDR_ANY);
    if (sock < 0 || bind(sock, (struct sockaddr *)&addr, sizeof(addr)) < 0 || listen(sock, 16) < 0)
        return -1;
    return sock;
}




// 참가자가 방장한테 접속
int connect_to_host(const char *host, int port)
{
    struct addrinfo hints = {0}, *addr_list;
    char port_str[8];
    hints.ai_family = AF_INET;
    hints.ai_socktype = SOCK_STREAM;
    snprintf(port_str, sizeof(port_str), "%d", port);
    if (getaddrinfo(host, port_str, &hints, &addr_list) != 0)
        return -1;
    int sock = (int)socket(AF_INET, SOCK_STREAM, 0);
    if (sock >= 0 && connect(sock, addr_list->ai_addr, (int)addr_list->ai_addrlen) < 0) {
        closesocket(sock);
        sock = -1;
    }
    freeaddrinfo(addr_list);
    return sock;
}




// 패킷을 바이트 배열로 바꾸기
size_t packet_to_bytes(const struct packet *p, uint8_t *bytes)
{
    uint32_t len = HEADER_LEN + p->body_len, net_len = htonl(len);
    memcpy(bytes, &net_len, 4);
    bytes[4] = p->type;
    memcpy(bytes + 5, p->from, NAME_LEN);
    memcpy(bytes + 5 + NAME_LEN, p->to, NAME_LEN);
    memcpy(bytes + 4 + HEADER_LEN, p->body, p->body_len);
    return 4 + len;
}




int send_packet(int sock, const struct packet *p)
{
    static uint8_t bytes[MAX_PACKET];
    size_t total = packet_to_bytes(p, bytes), sent = 0;
    while (sent < total) {
        int n = send(sock, (const char *)bytes + sent, (int)(total - sent), 0);
        if (n <= 0)
            return -1;
        sent += n;
    }
    return 0;
}




// 0이면 연결 끊김
int receive_bytes(struct connection *conn)
{
    int n = recv(conn->sock, (char *)conn->buf + conn->len, (int)(sizeof(conn->buf) - conn->len), 0);
    if (n > 0)
        conn->len += n;
    return n;
}




// 버퍼에서 패킷 하나 꺼내기
// 리턴값 1: 꺼냄, 0: 아직 다 안 옴, -1: 길이가 이상함
int take_packet(struct connection *conn, struct packet *p)
{
    uint32_t len;
    if (conn->len < 4)
        return 0;
    memcpy(&len, conn->buf, 4);
    len = ntohl(len);
    if (len < HEADER_LEN || len > HEADER_LEN + MAX_BODY)
        return -1;
    if (conn->len < 4 + len)
        return 0;
    p->type = conn->buf[4];
    memcpy(p->from, conn->buf + 5, NAME_LEN);
    memcpy(p->to, conn->buf + 5 + NAME_LEN, NAME_LEN);
    p->from[NAME_LEN - 1] = p->to[NAME_LEN - 1] = '\0';
    p->body_len = len - HEADER_LEN;
    memcpy(p->body, conn->buf + 4 + HEADER_LEN, p->body_len);
    conn->len -= 4 + len;
    memmove(conn->buf, conn->buf + 4 + len, conn->len);
    return 1;
}




#ifndef NET_ONLY   // 통신 부분만 따로 테스트할 때는 여기까지만 씀

#define WEBVIEW_STATIC
#include "webview/webview.h"          // 창 화면 (webview 라이브러리. 본체 webview\webview.cc를 같이 빌드)

#define PORT      9000               // 기본 포트 (켤 때 바꿀 수 있음)
#define MAX_PEOPLE 60                 // 윈도우 select가 64개까지라서
#define MAX_INPUT  1000




static int  is_host;
static char my_name[NAME_LEN];
static char dm_target[NAME_LEN];      // 1:1 대화 상대 (비어 있으면 전체)
static struct packet recv_pkt, send_pkt;
static CRITICAL_SECTION lock;         // 두 스레드가 동시에 건드리지 않게




// 화면 출력, 이름 검사
// 창 화면으로 켜면 글을 터미널 대신 창(ui\index.html)의 JS 함수로 넘긴다

static webview_t ui;                  // 창 화면일 때만 있음 (명령줄로 켜면 NULL)




// 글을 JS 문자열("...")로 바꿔 out에 쓰고 끝 위치를 리턴. out은 s 길이의 6배 + 3 이상
static char *json_quote(char *out, const char *s)
{
    *out++ = '"';
    for (; *s; s++) {
        unsigned char c = (unsigned char)*s;
        if (c == '"' || c == '\\') {
            *out++ = '\\';
            *out++ = (char)c;
        } else if (c < 0x20)
            out += sprintf(out, "\\u%04x", c);
        else
            *out++ = (char)c;
    }
    *out++ = '"';
    *out = '\0';
    return out;
}




static void run_js(webview_t w, void *js)
{
    webview_eval(w, (const char *)js);
    free(js);
}




// 창의 JS 함수 fn(a, b) 부르기. 어느 스레드에서 불러도 창 스레드에서 차례대로 돈다
static void ui_call(const char *fn, const char *a, const char *b)
{
    char *js = malloc(strlen(fn) + 6 * (strlen(a) + strlen(b)) + 16), *at;
    if (!js)
        return;
    at = js + sprintf(js, "%s(", fn);
    at = json_quote(at, a);
    *at++ = ',';
    at = json_quote(at, b);
    strcpy(at, ")");
    webview_dispatch(ui, run_js, js);
}




static void print_line(const char *fmt, ...)
{
    char line[4096];
    va_list ap;
    va_start(ap, fmt);
    vsnprintf(line, sizeof(line), fmt, ap);
    va_end(ap);
    if (ui)
        ui_call("deolmi.line", line, "");
    else {
        printf("%s\n", line);
        fflush(stdout);
    }
}




// 이름 끝 글자에 받침이 있으면 1 (창식 -> 1, 민지 -> 0). 조사를 이/가, 은/는 중에 고르려고
static int has_final(const char *s)
{
    size_t n = strlen(s);
    const unsigned char *c;
    int code;
    if (n < 3)
        return 0;
    c = (const unsigned char *)s + n - 3;
    if ((c[0] & 0xF0) != 0xE0)
        return 0;
    code = (c[0] & 0x0F) << 12 | (c[1] & 0x3F) << 6 | (c[2] & 0x3F);
    return code >= 0xAC00 && code <= 0xD7A3 && (code - 0xAC00) % 28 != 0;
}
#define I_GA(s)   (has_final(s) ? "이" : "가")
#define EUN(s)    (has_final(s) ? "은" : "는")




// 받은 글에 제어 문자가 있으면 ?로 바꿈
static void remove_control_chars(char *s)
{
    for (; *s; s++)
        if ((unsigned char)*s < 0x20 || *s == 0x7f)
            *s = '?';
}




// 이름은 1~15바이트, 공백이랑 /는 안 됨
static int is_valid_name(const char *s)
{
    for (const char *c = s; *c; c++)
        if ((unsigned char)*c <= ' ' || *c == '/')
            return 0;
    return s[0] && strlen(s) < NAME_LEN;
}




// 암호화 부분 (libsodium)
// 키 교환: 접속할 때마다 X25519 키 쌍을 새로 만들고, 공개키를 HELLO에 넣어 보낸다
//          두 사람이 각자 계산해서 방향별 시작 키(체인 키)를 똑같이 얻는다. 네트워크로 키를 보내지 않는다
// 메시지 한 통마다:
//   메시지 키 = BLAKE2b(키 = 체인 키, "msg")
//   암호문    = XChaCha20-Poly1305(메시지 키, 평문, nonce, AD = 종류 + 보낸 사람 + 받는 사람 + 번호)
//   체인 키   = BLAKE2b(키 = 체인 키, "next")   이전 키는 지운다 (래칫: 지금 키가 털려도 지난 메시지는 못 푼다)
// 암호화한 본문 = 번호 8 + nonce 24 + 암호문(평문 + 인증 태그 16)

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

static uint8_t my_pk[KEY_LEN], my_sk[KEY_LEN];   // 이번 접속의 키 쌍




static void derive_message_key(const struct chain *c, uint8_t message_key[KEY_LEN])
{
    crypto_generichash(message_key, KEY_LEN, (const uint8_t *)"msg", 3, c->key, KEY_LEN);
}




static void advance_chain_key(struct chain *c)
{
    uint8_t next[KEY_LEN];
    crypto_generichash(next, KEY_LEN, (const uint8_t *)"next", 4, c->key, KEY_LEN);
    memcpy(c->key, next, KEY_LEN);
    sodium_memzero(next, sizeof(next));
    c->next_seq++;
}




// 번호를 큰 자리부터 8바이트로
static void seq_to_bytes(uint64_t seq, uint8_t out[SEQ_LEN])
{
    for (int i = 0; i < SEQ_LEN; i++)
        out[i] = (uint8_t)(seq >> (56 - 8 * i));
}




// AD: 종류, 보낸 사람, 받는 사람, 번호. 방장이 이 중 하나라도 바꾸면 복호화가 실패한다
static void make_ad(const struct packet *p, uint64_t seq, uint8_t ad[AD_LEN])
{
    ad[0] = p->type;
    memcpy(ad + 1, p->from, NAME_LEN);
    memcpy(ad + 1 + NAME_LEN, p->to, NAME_LEN);
    seq_to_bytes(seq, ad + 1 + 2 * NAME_LEN);
}




// 평문을 암호화해서 p->body에 넣고 체인 키를 한 칸 돌린다 (p의 종류, 보낸 사람, 받는 사람은 미리 채울 것)
static void encrypt_message(struct chain *c, struct packet *p, const uint8_t *text, size_t len)
{
    uint8_t message_key[KEY_LEN], ad[AD_LEN];
    unsigned long long ct_len;
    derive_message_key(c, message_key);
    seq_to_bytes(c->next_seq, p->body);
    randombytes_buf(p->body + SEQ_LEN, NONCE_LEN);
    make_ad(p, c->next_seq, ad);
    crypto_aead_xchacha20poly1305_ietf_encrypt(p->body + SEAL_HEAD, &ct_len, text, len, ad, AD_LEN,
                                               NULL, p->body + SEQ_LEN, message_key);
    p->body_len = (uint32_t)(SEAL_HEAD + ct_len);
    sodium_memzero(message_key, sizeof(message_key));
    advance_chain_key(c);
}




// 복호화. 성공하면 평문 길이, 이미 받은 번호면 -1, 너무 많이 건너뛰었으면 -2, 내용이 바뀌었으면 -3
// 빠진 번호가 있으면 그만큼 키를 돌려 보고, 성공했을 때만 키를 넘긴다 (가짜 한 통으로 대화가 깨지지 않게)
static long decrypt_message(struct chain *c, const struct packet *p, uint8_t *text, uint64_t *seq_out)
{
    struct chain next;
    uint8_t message_key[KEY_LEN], ad[AD_LEN];
    unsigned long long len;
    uint64_t seq = 0;
    int result;
    if (p->body_len < SEAL_HEAD + TAG_LEN)
        return -3;
    for (int i = 0; i < SEQ_LEN; i++)
        seq = seq << 8 | p->body[i];
    *seq_out = seq;
    if (seq < c->next_seq)
        return -1;
    if (seq - c->next_seq > MAX_SKIP)
        return -2;
    next = *c;
    while (next.next_seq < seq)
        advance_chain_key(&next);
    derive_message_key(&next, message_key);
    make_ad(p, seq, ad);
    result = crypto_aead_xchacha20poly1305_ietf_decrypt(text, &len, NULL, p->body + SEAL_HEAD, p->body_len - SEAL_HEAD,
                                                        ad, AD_LEN, p->body + SEQ_LEN, message_key);
    sodium_memzero(message_key, sizeof(message_key));
    if (result == 0) {
        advance_chain_key(&next);
        *c = next;
    }
    sodium_memzero(&next, sizeof(next));
    return result == 0 ? (long)len : -3;
}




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
static struct member members[MAX_PEOPLE];
static int member_count;




static int find_member(const char *name)
{
    for (int i = 0; i < member_count; i++)
        if (strcmp(members[i].name, name) == 0)
            return i;
    return -1;
}




// 새 사람: 내 키와 그 사람 공개키로 방향별 시작 키를 만든다 (공개키가 작은 쪽이 client 역할이라 내 보내기 키 = 상대 받기 키)
static void add_member(const char *name, const uint8_t pk[KEY_LEN])
{
    struct member *m = &members[member_count];
    uint8_t rx[KEY_LEN], tx[KEY_LEN];
    int bad;
    if (!name[0] || strcmp(name, my_name) == 0 || find_member(name) >= 0 || member_count >= MAX_PEOPLE)
        return;
    bad = memcmp(my_pk, pk, KEY_LEN) < 0 ? crypto_kx_client_session_keys(rx, tx, my_pk, my_sk, pk)
                                         : crypto_kx_server_session_keys(rx, tx, my_pk, my_sk, pk);
    if (bad) {
        print_line("[!] %s의 공개키가 이상해서 대화할 수 없습니다", name);
        return;
    }
    memset(m, 0, sizeof(*m));
    strcpy(m->name, name);
    memcpy(m->pk, pk, KEY_LEN);
    memcpy(m->send.key, tx, KEY_LEN);
    memcpy(m->recv.key, rx, KEY_LEN);
    m->send.next_seq = m->recv.next_seq = 1;
    sodium_memzero(rx, sizeof(rx));
    sodium_memzero(tx, sizeof(tx));
    member_count++;
}




// 1:1 하던 사람이 나가면 다시 전체 대화로
static void remove_member(const char *name)
{
    int i = find_member(name);
    if (i < 0)
        return;
    if (strcmp(dm_target, name) == 0)
        dm_target[0] = '\0';
    sodium_memzero(&members[i], sizeof(members[i]));
    members[i] = members[--member_count];
}




// 중계 부분 (방장)
// 방장이 서버 역할을 한다. 받는 사람이 정해져 있으면 그 사람한테만 보내고
// 비어 있으면 보낸 사람 빼고 전부한테 보낸다. 암호문은 열지 못하고 그대로 넘긴다

struct client {                       // 방장한테 접속한 참가자
    struct connection conn;
    char    name[NAME_LEN];
    int     joined;                   // HELLO 받았는지
    int     stuck;                    // 보내다 막힘. 받기 루프가 내보낸다
    uint8_t pk[KEY_LEN];              // 나중에 들어온 사람한테 넘겨줄 공개키
};
static struct client clients[MAX_PEOPLE];
static int client_count;
static char tamper_next[NAME_LEN];    // 시연: 이 사람한테 가는 다음 암호문 1바이트를 바꾼다




static int find_client(const char *name)
{
    for (int i = 0; i < client_count; i++)
        if (clients[i].joined && strcmp(clients[i].name, name) == 0)
            return i;
    return -1;
}




static void make_packet(struct packet *p, int type, const char *from, const char *to)
{
    memset(p, 0, sizeof(*p));
    p->type = (uint8_t)type;
    strncpy(p->from, from, NAME_LEN - 1);
    strncpy(p->to, to, NAME_LEN - 1);
}




// i번 참가자한테 보내기. 받기를 멈춘 사람이 있으면 send()가 끝없이 기다려 방 전체가 멈추므로
// 2초 안에 못 보내면 막힘으로 표시하고 그 뒤로는 건너뛴다. 목록을 도는 중일 수 있어서 내보내기는 받기 루프가 한다
static void send_client(int i, const struct packet *p)
{
    DWORD wait_ms = 2000;
    if (clients[i].stuck)
        return;
    setsockopt(clients[i].conn.sock, SOL_SOCKET, SO_SNDTIMEO, (const char *)&wait_ms, sizeof(wait_ms));
    if (send_packet(clients[i].conn.sock, p) < 0)
        clients[i].stuck = 1;
}




// i번 참가자한테 넘기기. /tamper 해 두었으면 암호문 1바이트를 바꿔서 넘긴다
static void relay(int i, struct packet *p)
{
    if (p->type != TYPE_EYE && p->body_len > SEAL_HEAD && strcmp(tamper_next, clients[i].name) == 0) {
        print_line("[시연] %s에게 가는 %s의 암호문 1바이트를 바꿨습니다", clients[i].name, p->from);
        p->body[p->body_len - 1] ^= 1;
        send_client(i, p);
        p->body[p->body_len - 1] ^= 1;
        tamper_next[0] = '\0';
        return;
    }
    send_client(i, p);
}




// i번 참가자한테 알림 보내기
static void send_notice(int i, const char *fmt, ...)
{
    va_list ap;
    make_packet(&send_pkt, TYPE_NOTICE, "", clients[i].name);
    va_start(ap, fmt);
    send_pkt.body_len = vsnprintf((char *)send_pkt.body, MAX_BODY, fmt, ap);
    va_end(ap);
    send_client(i, &send_pkt);
}




// 입장, 퇴장 알림
static void notice_all(const char *name, const char *what)
{
    print_line("[알림] %s %s", name, what);
    for (int k = 0; k < client_count; k++)
        if (clients[k].joined)
            send_notice(k, "%s %s", name, what);
}




// 연결이 끊기거나 규칙을 어기면 내보냄
static void remove_client(int i)
{
    char name[NAME_LEN];
    int was_joined = clients[i].joined;
    strcpy(name, clients[i].name);
    closesocket(clients[i].conn.sock);
    clients[i] = clients[--client_count];
    if (was_joined) {
        remove_member(name);
        notice_all(name, "퇴장");
    }
}




// 보내다 막힌 사람 내보내기 (받기 루프가 한 바퀴 돌 때마다)
static void remove_stuck(void)
{
    for (int i = client_count - 1; i >= 0; i--)
        if (clients[i].stuck) {
            print_line("[알림] %s%s 받지 않아서 내보냈습니다", clients[i].name, EUN(clients[i].name));
            remove_client(i);
            i = client_count;         // 퇴장을 알리다가 또 누가 막혔을 수 있어서 처음부터 다시
        }
}




static void send_eye(const char *to);
static void handle_incoming(const struct packet *p);




// 입장 처리
// 이름이 겹치거나 공개키가 없으면 거절하고, 괜찮으면 새로 온 사람한테 지금 있는 사람들의 HELLO를,
// 지금 있는 사람들한테 새로 온 사람의 HELLO를 넘긴다 (서로 공개키를 알아야 키를 만들 수 있어서)
static int handle_join(int i, const struct packet *p)
{
    if (!is_valid_name(p->from) || find_client(p->from) >= 0 || strcmp(p->from, my_name) == 0) {
        send_notice(i, "이름 사용 중이거나 쓸 수 없음: %s", p->from);
        remove_client(i);
        return -1;
    }
    if (p->body_len != KEY_LEN) {
        send_notice(i, "HELLO에 공개키가 없습니다");
        remove_client(i);
        return -1;
    }
    strcpy(clients[i].name, p->from);
    memcpy(clients[i].pk, p->body, KEY_LEN);
    clients[i].joined = 1;
    for (int k = 0; k < client_count; k++)
        if (k != i && clients[k].joined) {
            make_packet(&send_pkt, TYPE_HELLO, clients[k].name, p->from);
            memcpy(send_pkt.body, clients[k].pk, KEY_LEN);
            send_pkt.body_len = KEY_LEN;
            send_client(i, &send_pkt);
            make_packet(&send_pkt, TYPE_HELLO, p->from, clients[k].name);
            memcpy(send_pkt.body, p->body, KEY_LEN);
            send_pkt.body_len = KEY_LEN;
            send_client(k, &send_pkt);
        }
    make_packet(&send_pkt, TYPE_HELLO, my_name, p->from);
    memcpy(send_pkt.body, my_pk, KEY_LEN);
    send_pkt.body_len = KEY_LEN;
    send_client(i, &send_pkt);
    add_member(p->from, p->body);
    notice_all(p->from, "입장");
    send_eye(p->from);                // 방장의 카메라 상태도 새로 온 사람한테 알려 준다
    return 0;
}




// 받은 패킷 처리
// HELLO 전에 다른 걸 보내면 끊고, 보낸 사람 이름이 다르면 막는다
static int handle_packet(int i, struct packet *p)
{
    if (!clients[i].joined && p->type != TYPE_HELLO) {
        send_notice(i, "먼저 HELLO를 보내야 합니다");
        remove_client(i);
        return -1;
    }
    if (p->type == TYPE_HELLO)
        return handle_join(i, p);
    if (p->type == TYPE_NOTICE || p->type < TYPE_MESSAGE || p->type > TYPE_SHARE)
        send_notice(i, "모르는 type: %d", p->type);
    else if (strcmp(p->from, clients[i].name) != 0)
        send_notice(i, "보낸 사람 이름이 다릅니다: %s", p->from);
    else if (p->to[0] == '\0') {
        handle_incoming(p);
        for (int k = 0; k < client_count; k++)
            if (k != i && clients[k].joined)
                relay(k, p);
    } else if (strcmp(p->to, my_name) == 0) {
        handle_incoming(p);
    } else {
        int to = find_client(p->to);
        if (to < 0)
            send_notice(i, "%s%s 접속해 있지 않습니다", p->to, EUN(p->to));
        else
            relay(to, p);
    }
    return 0;
}




static void read_from_client(int i)
{
    int result;
    if (receive_bytes(&clients[i].conn) <= 0) {
        remove_client(i);
        return;
    }
    while ((result = take_packet(&clients[i].conn, &recv_pkt)) == 1)
        if (handle_packet(i, &recv_pkt) < 0)
            return;
    if (result < 0)
        remove_client(i);
}




// 대화 부분 (방장, 참가자 둘 다 씀)

static struct connection host_conn;   // 참가자일 때 방장과의 연결
static char recv_text[MAX_BODY + 1];




// 한 사람한테 암호화해서 보내기 (참가자는 방장한테, 방장은 바로 그 사람한테)
static void send_to(struct member *m, int type, const void *text, size_t len)
{
    make_packet(&send_pkt, type, my_name, m->name);
    encrypt_message(&m->send, &send_pkt, text, len);
    if (!is_host)
        send_packet(host_conn.sock, &send_pkt);
    else {
        int i = find_client(m->name);
        if (i >= 0)
            relay(i, &send_pkt);
    }
}




// 암호화하지 않고 보내기 (카메라 상태만). 받는 사람이 비어 있으면 모두한테
static void send_out(int type, const char *to, const void *body, size_t len)
{
    make_packet(&send_pkt, type, my_name, to);
    memcpy(send_pkt.body, body, len);
    send_pkt.body_len = (uint32_t)len;
    if (!is_host)
        send_packet(host_conn.sock, &send_pkt);
    else
        for (int k = 0; k < client_count; k++)
            if (clients[k].joined && (!to[0] || strcmp(clients[k].name, to) == 0))
                send_client(k, &send_pkt);
}




// 받은 암호문 열기. 문제가 있으면 화면에 이유를 띄우고 -1
static long open_from(struct member *m, const struct packet *p, uint8_t *text)
{
    uint64_t expected = m->recv.next_seq, seq;
    long n = decrypt_message(&m->recv, p, text, &seq);
    if (n == -1)
        print_line("[!] %s의 %llu번 메시지가 또 왔습니다 (재전송 의심), 버림", m->name, (unsigned long long)seq);
    else if (n == -2)
        print_line("[!] %s의 메시지 번호가 너무 많이 건너뛰었습니다, 버림", m->name);
    else if (n == -3)
        print_line("[!] 변조 감지: %s의 %llu번 메시지가 중간에 바뀌어 풀 수 없습니다, 버림", m->name, (unsigned long long)seq);
    else if (seq > expected)
        print_line("[!] %s의 %llu번 메시지가 오지 않았습니다 (중간에서 빠짐)", m->name, (unsigned long long)expected);
    return n < 0 ? -1 : n;
}




// 채팅: 첫 바이트가 0이면 전체, 1이면 1:1
static void on_message(const struct member *m, uint8_t *text, long len)
{
    if (len < 1)
        return;
    text[len] = '\0';
    remove_control_chars((char *)text + 1);
    if (ui)                           // 창 화면은 말풍선으로 그리려고 보낸 사람과 글을 따로 넘긴다
        ui_call(text[0] ? "deolmi.dm" : "deolmi.msg", m->name, (char *)text + 1);
    else
        print_line(text[0] ? "[%s -> 나] %s" : "[%s] %s", m->name, (char *)text + 1);
}




// 메시지 보내기: 받을 사람마다 따로 암호화한다
static void send_message(const char *msg)
{
    static uint8_t body[1 + MAX_INPUT];
    size_t len = strlen(msg);
    if (len > MAX_INPUT) {
        len = MAX_INPUT;
        while (len > 0 && ((unsigned char)msg[len] & 0xC0) == 0x80)
            len--;                    // 한글 중간에서 잘리지 않게
    }
    body[0] = dm_target[0] != '\0';
    memcpy(body + 1, msg, len);
    for (int i = 0; i < member_count; i++)
        if (!dm_target[0] || strcmp(members[i].name, dm_target) == 0)
            send_to(&members[i], TYPE_MESSAGE, body, len + 1);
    sodium_memzero(body, sizeof(body));
}




// N인 합의 잠금 (/lock, /open, /approve)
// 잠금 키로 메시지를 암호화하고, 키를 방 사람 수만큼 조각으로 나눠(XOR) 한 사람에 하나씩 준다
// 조각 하나로는 키에 대해 아무것도 알 수 없고, 조각이 전부 모여야 열린다. 보낸 사람은 키와 조각을 바로 지운다
// 조각은 사람마다 암호화한 길로 가기 때문에 방장도 못 본다

#define MSG_MAX    1024
#define MAX_SHARES 10
#define MAX_LOCKS  64

// 함수가 리턴하는 값. 0은 성공, 음수는 각각 어떤 실패인지 나타냄
#define LOCK2_OK            0
#define LOCK2_ERR_PARAM    -1
#define LOCK2_ERR_MISSING  -3
#define LOCK2_ERR_MISMATCH -4
#define LOCK2_ERR_DECRYPT  -5

struct lock {                         // 받은 잠금 메시지
    char          owner[NAME_LEN];    // 보낸 사람
    unsigned int  id;                 // 보낸 사람이 매긴 번호
    int           n, my_index;        // 조각 수, 내 조각 번호
    char          holders[MAX_SHARES][NAME_LEN];   // 조각 가진 사람 (조각 번호 순서)
    unsigned char nonce[NONCE_LEN], ct[MSG_MAX + TAG_LEN];
    int           ct_len;
    unsigned char my_share[KEY_LEN];
    unsigned char shares[MAX_SHARES][KEY_LEN];     // 열 때 모은 조각
    unsigned int  ids[MAX_SHARES];
    int           present[MAX_SHARES];
    char          asker[NAME_LEN];    // 열어 달라고 한 사람
};
static struct lock locks[MAX_LOCKS];
static int lock_count;
static unsigned int my_lock_id;




// unsigned int(4바이트) 하나를 1바이트씩 쪼개서 배열 b[4]에 담음
// 쪼갠 결과는 ad로 들어가서, 잠금 번호가 다르면 복호화가 실패하게 만듦
static void id_to_bytes(unsigned int id, unsigned char b[])
{
    b[0] = (unsigned char)(id >> 24);
    b[1] = (unsigned char)(id >> 16);
    b[2] = (unsigned char)(id >> 8);
    b[3] = (unsigned char)id;
}




static unsigned int bytes_to_id(const unsigned char b[])
{
    return (unsigned int)b[0] << 24 | (unsigned int)b[1] << 16 | (unsigned int)b[2] << 8 | b[3];
}




// 다 쓴 조각을 지우는 함수 (나눠 준 조각, 복호화에 쓴 조각, 실패한 조각)
static void wipe_shares(unsigned char shares[][KEY_LEN], int present[], int n)
{
    for (int i = 0; i < n; i++) {
        sodium_memzero(shares[i], KEY_LEN);
        present[i] = 0;
    }
}




// 메시지를 암호화하고, 그 키를 n개 조각으로 나누는 함수
static int lock2_seal(const unsigned char msg[], int msg_len, unsigned int lock_id, int n,
                      unsigned char nonce[], unsigned char ct[], int *ct_len,
                      unsigned char shares[][KEY_LEN], unsigned int ids[], int present[])
{
    unsigned char key[KEY_LEN];
    unsigned char ad[4];
    int i, j;

    if (msg_len < 0 || msg_len > MSG_MAX || n < 2 || n > MAX_SHARES)
        return LOCK2_ERR_PARAM;

    randombytes_buf(key, sizeof(key));
    randombytes_buf(nonce, NONCE_LEN);
    id_to_bytes(lock_id, ad);
    crypto_aead_xchacha20poly1305_ietf_encrypt(ct, NULL, msg, msg_len, ad, sizeof(ad), NULL, nonce, key);
    *ct_len = msg_len + TAG_LEN;

    // 키를 n개의 조각으로 나누기: 앞의 n-1개는 난수, 마지막 조각 = 키 ^ 앞의 조각 전부
    for (j = 0; j < KEY_LEN; j++)
        shares[n - 1][j] = key[j];
    for (i = 0; i < n - 1; i++) {
        randombytes_buf(shares[i], KEY_LEN);
        for (j = 0; j < KEY_LEN; j++)
            shares[n - 1][j] ^= shares[i][j];
    }
    for (i = 0; i < n; i++) {
        ids[i] = lock_id;
        present[i] = 1;
    }

    // 원본 키 지우기. 원본 키를 되살리는 방법은 조각 n개를 전부 합치는 것 뿐
    sodium_memzero(key, sizeof(key));
    return LOCK2_OK;
}




// 조각 n개를 합쳐서 키를 복원하고, 메시지를 복호화하는 함수
static int lock2_open(unsigned int lock_id, int n, const unsigned char nonce[],
                      const unsigned char ct[], int ct_len,
                      unsigned char shares[][KEY_LEN], unsigned int ids[], int present[],
                      unsigned char out[], int *out_len)
{
    unsigned char key[KEY_LEN];
    unsigned char ad[4];
    int i, j, rc;

    if (ct_len < TAG_LEN || n < 2 || n > MAX_SHARES) {
        rc = LOCK2_ERR_PARAM;
    } else {
        rc = LOCK2_OK;
        for (i = 0; i < n; i++) {
            if (!present[i]) {
                rc = LOCK2_ERR_MISSING;
                break;
            }
            if (ids[i] != lock_id) {
                rc = LOCK2_ERR_MISMATCH;
                break;
            }
        }
        // 키 복원 + 복호화
        if (rc == LOCK2_OK) {
            for (j = 0; j < KEY_LEN; j++)
                key[j] = shares[0][j];
            for (i = 1; i < n; i++)
                for (j = 0; j < KEY_LEN; j++)
                    key[j] ^= shares[i][j];
            id_to_bytes(lock_id, ad);
            if (crypto_aead_xchacha20poly1305_ietf_decrypt(out, NULL, NULL, ct, ct_len, ad, sizeof(ad), nonce, key) != 0) {
                rc = LOCK2_ERR_DECRYPT;
            } else {
                *out_len = ct_len - TAG_LEN;
                out[*out_len] = '\0';
            }
            sodium_memzero(key, sizeof(key));
        }
    }
    wipe_shares(shares, present, MAX_SHARES);
    return rc;
}




// 에러 코드에 맞는 설명
static const char *lock_error(int code)
{
    switch (code) {
    case LOCK2_ERR_PARAM:    return "잘못된 인자";
    case LOCK2_ERR_MISSING:  return "조각 부족 - 모든 참여자의 승인이 필요합니다";
    case LOCK2_ERR_MISMATCH: return "다른 잠금 메시지의 조각입니다";
    case LOCK2_ERR_DECRYPT:  return "복호화 실패 - 조각이 틀렸거나 위조됨";
    default:                 return "알 수 없는 오류";
    }
}




static struct lock *find_lock(const char *owner, unsigned int id)
{
    for (int i = 0; i < lock_count; i++)
        if (locks[i].id == id && strcmp(locks[i].owner, owner) == 0)
            return &locks[i];
    return NULL;
}




// /lock 메시지: 방에 있는 사람 모두에게 조각을 하나씩 나눠 준다
// 받는 사람마다 보내는 내용: 번호 4 + 조각 수 1 + 내 조각 번호 1 + 가진 사람 이름들 + 내 조각 32 + nonce 24 + 암호문
static void send_lock(const char *msg)
{
    static unsigned char body[6 + MAX_SHARES * NAME_LEN + KEY_LEN + NONCE_LEN + MSG_MAX + TAG_LEN];
    unsigned char nonce[NONCE_LEN], ct[MSG_MAX + TAG_LEN], shares[MAX_SHARES][KEY_LEN];
    unsigned int ids[MAX_SHARES];
    int present[MAX_SHARES] = {0}, n = member_count, msg_len = (int)strlen(msg), ct_len, rc, at;
    if (n < 2) {
        print_line("[잠금] 조각을 나눠 가질 사람이 2명 이상 있어야 합니다");
        return;
    }
    if (n > MAX_SHARES || msg_len > MSG_MAX) {
        print_line("[잠금] 조각은 %d명까지, 메시지는 %d바이트까지입니다", MAX_SHARES, MSG_MAX);
        return;
    }
    rc = lock2_seal((const unsigned char *)msg, msg_len, ++my_lock_id, n, nonce, ct, &ct_len, shares, ids, present);
    if (rc != LOCK2_OK) {
        print_line("[잠금] %s", lock_error(rc));
        return;
    }
    id_to_bytes(my_lock_id, body);
    body[4] = (unsigned char)n;
    at = 6;
    for (int i = 0; i < n; i++, at += NAME_LEN) {
        memset(body + at, 0, NAME_LEN);
        strcpy((char *)body + at, members[i].name);
    }
    memcpy(body + at + KEY_LEN, nonce, NONCE_LEN);
    memcpy(body + at + KEY_LEN + NONCE_LEN, ct, ct_len);
    for (int i = 0; i < n; i++) {
        body[5] = (unsigned char)i;
        memcpy(body + at, shares[i], KEY_LEN);
        send_to(&members[i], TYPE_LOCK, body, at + KEY_LEN + NONCE_LEN + ct_len);
    }
    wipe_shares(shares, present, MAX_SHARES);
    sodium_memzero(body, sizeof(body));
    print_line("[잠금] %u번 잠금 메시지를 보냈습니다. 조각 %d개를 나눠 주고 원본 키는 지웠습니다", my_lock_id, n);
}




// 잠금 메시지와 내 조각을 받음
static void on_lock(const struct member *m, const unsigned char *body, long len)
{
    struct lock *k;
    char names[MAX_SHARES * (NAME_LEN + 2)] = "";
    int n = len >= 6 ? body[4] : 0, at = 6 + n * NAME_LEN, least = at + KEY_LEN + (int)NONCE_LEN + (int)TAG_LEN;
    if (n < 2 || n > MAX_SHARES || body[5] >= n || len < least || len > least + MSG_MAX)
        return;
    if (lock_count == MAX_LOCKS) {
        print_line("[잠금] 받아 둔 잠금 메시지가 너무 많아 %s의 잠금 메시지를 버립니다", m->name);
        return;
    }
    k = &locks[lock_count];
    memset(k, 0, sizeof(*k));
    strcpy(k->owner, m->name);
    k->id = bytes_to_id(body);
    k->n = n;
    k->my_index = body[5];
    for (int i = 0; i < n; i++) {
        memcpy(k->holders[i], body + 6 + i * NAME_LEN, NAME_LEN);
        k->holders[i][NAME_LEN - 1] = '\0';
        remove_control_chars(k->holders[i]);
        strcat(strcat(names, i ? ", " : ""), k->holders[i]);
    }
    if (strcmp(k->holders[k->my_index], my_name) != 0 || find_lock(k->owner, k->id))
        return;
    memcpy(k->my_share, body + at, KEY_LEN);
    memcpy(k->nonce, body + at + KEY_LEN, NONCE_LEN);
    k->ct_len = (int)(len - at - KEY_LEN - NONCE_LEN);
    memcpy(k->ct, body + at + KEY_LEN + NONCE_LEN, k->ct_len);
    lock_count++;
    print_line("[잠금] %s의 잠금 메시지 %u번이 왔습니다. 조각 %d개(%s)가 모두 모여야 열립니다 (열려면 /open %s %u)",
               m->name, k->id, n, names, m->name, k->id);
}




// /open 보낸사람 번호: 내 조각을 꺼내 두고 나머지 사람들한테 조각을 달라고 한다
static void open_lock(const char *args)
{
    char owner[NAME_LEN + 1], waiting[MAX_SHARES * (NAME_LEN + 2)] = "";
    unsigned int id;
    unsigned char body[NAME_LEN + 4] = {0};
    struct lock *k;
    if (sscanf(args, "%16s %u", owner, &id) != 2 || !(k = find_lock(owner, id))) {
        print_line("[잠금] 그런 잠금 메시지가 없습니다 (쓰는 법: /open 보낸사람 번호)");
        return;
    }
    wipe_shares(k->shares, k->present, MAX_SHARES);
    memcpy(k->shares[k->my_index], k->my_share, KEY_LEN);
    k->ids[k->my_index] = k->id;
    k->present[k->my_index] = 1;
    strcpy(k->asker, my_name);
    strcpy((char *)body, k->owner);
    id_to_bytes(k->id, body + NAME_LEN);
    for (int i = 0; i < k->n; i++) {
        int m = find_member(k->holders[i]);
        if (i == k->my_index)
            continue;
        strcat(strcat(waiting, waiting[0] ? ", " : ""), k->holders[i]);
        if (m < 0)
            print_line("[잠금] %s%s 방에 없어서 조각을 받을 수 없습니다", k->holders[i], I_GA(k->holders[i]));
        else
            send_to(&members[m], TYPE_OPEN, body, sizeof(body));
    }
    print_line("[잠금] 조각 1/%d 확보. %s의 승인이 필요합니다", k->n, waiting);
}




// 누가 잠금 메시지를 열어 달라고 함
static void on_open_request(const struct member *m, const unsigned char *body, long len)
{
    char owner[NAME_LEN];
    struct lock *k;
    if (len != NAME_LEN + 4)
        return;
    memcpy(owner, body, NAME_LEN);
    owner[NAME_LEN - 1] = '\0';
    if (!(k = find_lock(owner, bytes_to_id(body + NAME_LEN))))
        return;
    strcpy(k->asker, m->name);
    print_line("[잠금] %s%s %s의 잠금 메시지 %u번을 열려고 합니다. 허락하려면 /approve %s %u",
               m->name, I_GA(m->name), k->owner, k->id, k->owner, k->id);
}




// /approve 보낸사람 번호: 열어 달라고 한 사람한테 내 조각을 보낸다
static void approve_lock(const char *args)
{
    char owner[NAME_LEN + 1];
    unsigned int id;
    unsigned char body[NAME_LEN + 4 + 1 + KEY_LEN] = {0};
    struct lock *k;
    int m = -1;
    if (sscanf(args, "%16s %u", owner, &id) != 2 || !(k = find_lock(owner, id))) {
        print_line("[잠금] 그런 잠금 메시지가 없습니다 (쓰는 법: /approve 보낸사람 번호)");
        return;
    }
    if (!k->asker[0] || strcmp(k->asker, my_name) == 0 || (m = find_member(k->asker)) < 0) {
        print_line("[잠금] 이 잠금 메시지를 열어 달라는 사람이 없습니다");
        return;
    }
    strcpy((char *)body, k->owner);
    id_to_bytes(k->id, body + NAME_LEN);
    body[NAME_LEN + 4] = (unsigned char)k->my_index;
    memcpy(body + NAME_LEN + 5, k->my_share, KEY_LEN);
    send_to(&members[m], TYPE_SHARE, body, sizeof(body));
    sodium_memzero(body, sizeof(body));
    print_line("[잠금] %s에게 내 조각을 보냈습니다", k->asker);
    k->asker[0] = '\0';
}




// 조각을 받음. 다 모이면 연다
static void on_share(const struct member *m, const unsigned char *body, long len)
{
    static unsigned char out[MSG_MAX + 1];
    char owner[NAME_LEN];
    struct lock *k;
    int index, got = 0, out_len, rc;
    if (len != NAME_LEN + 5 + KEY_LEN)
        return;
    memcpy(owner, body, NAME_LEN);
    owner[NAME_LEN - 1] = '\0';
    k = find_lock(owner, bytes_to_id(body + NAME_LEN));
    index = body[NAME_LEN + 4];
    if (!k || strcmp(k->asker, my_name) != 0 || index >= k->n || strcmp(k->holders[index], m->name) != 0)
        return;
    memcpy(k->shares[index], body + NAME_LEN + 5, KEY_LEN);
    k->ids[index] = k->id;
    k->present[index] = 1;
    for (int i = 0; i < k->n; i++)
        got += k->present[i];
    if (got < k->n) {
        print_line("[잠금] %s의 조각을 받았습니다 (%d/%d)", m->name, got, k->n);
        return;
    }
    rc = lock2_open(k->id, k->n, k->nonce, k->ct, k->ct_len, k->shares, k->ids, k->present, out, &out_len);
    k->asker[0] = '\0';
    if (rc != LOCK2_OK) {
        print_line("[잠금] %s", lock_error(rc));
        return;
    }
    remove_control_chars((char *)out);
    print_line("[잠금] 조각 %d/%d 모두 모여 키를 복원했습니다 (모은 조각은 지웠습니다)", k->n, k->n);
    print_line("[%s의 잠금 %u번] %s", k->owner, k->id, out);
    sodium_memzero(out, sizeof(out));
}




// 카메라 지킴이와 얼굴 인식 (켜자마자 계속 켜 둠. 등록한 얼굴이 없으면 저절로 등록, /face는 다시 등록)
// 카메라 프로그램(eye\deolmi_eye.py)이 같은 노트북 안에서 UDP로 0.5초마다 한 단어를 보낸다
//   ready, clear: 괜찮음  phone: 휴대폰 보임  dark: 카메라 가려짐  away: 등록한 얼굴이 안 보임
//   stranger: 등록 안 한 얼굴만 보임  saved, noface, many: 얼굴 등록 결과  fail: 카메라 못 엶
// 그러면 채팅 창만 가리고 방 사람들에게 알린다. 영상은 카메라 프로그램 안에서만 쓰고 저장하지도 보내지도 않는다
// 얼굴은 사진이 아니라 특징 숫자 128개만 %USERPROFILE%\.deolmi\내이름\face.bin 에 저장한다
// 카메라 프로그램이 멈추면 10초 뒤에 다시 켠다 (같은 안내는 한 번만 띄움)

static int eye_sock = -1, eye_state = EYE_OFF;
static HANDLE eye_job, eye_proc, hidden_screen;
static ULONGLONG eye_heard;           // 카메라 프로그램한테서 마지막으로 들은 때
static ULONGLONG eye_retry_at;        // 이때 다시 켠다 (0이면 다시 켜지 않음)
static int eye_failed;                // 켜진 뒤로 실패를 몇 번 했는지 (안내를 한 번만 띄우려고)
static struct sockaddr_in eye_addr;   // 카메라 프로그램 주소 (/face 할 때 말을 걸려고)
static int face_noted;                // 얼굴 등록 실패 안내를 띄웠는지 (등록할 때까지 한 번만)

// 상태마다: 내 화면에 띄우는 이유, 가린 화면에 쓰는 글
static const char *eye_why[] = { "", "", "화면 앞에 휴대폰이 보여", "카메라가 가려져", "등록한 얼굴이 보이지 않아", "등록하지 않은 사람만 보여" };
static const wchar_t *eye_cover[] = { NULL, NULL,
    L"\n\n   [덜미] 화면 앞에 휴대폰이 보여 글을 가렸습니다\n\n   휴대폰을 내리면 다시 보입니다\n",
    L"\n\n   [덜미] 카메라가 가려져 글을 가렸습니다\n\n   카메라를 가리지 않으면 다시 보입니다\n",
    L"\n\n   [덜미] 등록한 얼굴이 보이지 않아 글을 가렸습니다\n\n   카메라 앞에 앉으면 다시 보입니다\n",
    L"\n\n   [덜미] 등록하지 않은 사람만 보여 글을 가렸습니다\n\n   등록한 사람이 카메라 앞에 오면 다시 보입니다\n" };




// 카메라 안내: 켜진 뒤 처음 실패할 때만 띄운다
static void eye_note(const char *text)
{
    if (eye_failed++ == 0)
        print_line("[카메라] %s", text);
}




// 내 폴더의 파일 경로: %USERPROFILE%\.deolmi\내이름\파일 (테스트할 때는 DEOLMI_HOME으로 바꿀 수 있음)
// 한글 이름 때문에 경로는 wchar_t로 다룬다
static void my_file(const wchar_t *file, wchar_t path[MAX_PATH])
{
    wchar_t name[NAME_LEN];
    const wchar_t *home = _wgetenv(L"DEOLMI_HOME");
    if (!home)
        home = _wgetenv(L"USERPROFILE");
    if (!home)
        home = L".";
    MultiByteToWideChar(CP_UTF8, 0, my_name, -1, name, NAME_LEN);
    CreateDirectoryW(home, NULL);
    swprintf(path, MAX_PATH, L"%ls\\.deolmi", home);
    CreateDirectoryW(path, NULL);
    swprintf(path, MAX_PATH, L"%ls\\.deolmi\\%ls", home, name);
    CreateDirectoryW(path, NULL);
    swprintf(path, MAX_PATH, L"%ls\\.deolmi\\%ls\\%ls", home, name, file);
}




static int has_face(void)
{
    wchar_t path[MAX_PATH];
    my_file(L"face.bin", path);
    return GetFileAttributesW(path) != INVALID_FILE_ATTRIBUTES;
}




// 내 지킴이 상태를 방 사람들한테 (to가 비어 있으면 모두한테). 꺼져 있으면 새로 온 사람한테는 안 보냄
static void send_eye(const char *to)
{
    uint8_t state = (uint8_t)eye_state;
    if (to[0] && eye_state == EYE_OFF)
        return;
    send_out(TYPE_EYE, to, &state, 1);
}




// 글 가리기: 빈 화면 버퍼로 바꿔 끼운다. 그동안 온 글은 원래 화면에 쌓였다가 돌아오면 보인다
// 창 화면이면 창 전체를 가림 판으로 덮는다 (why가 NULL이면 걷기)
static void hide_screen(const wchar_t *why)
{
    HANDLE out = GetStdHandle(STD_OUTPUT_HANDLE);
    DWORD mode, n;
    if (ui) {
        char text[512] = "";
        if (why)
            WideCharToMultiByte(CP_UTF8, 0, why, -1, text, sizeof(text), NULL, NULL);
        ui_call("deolmi.cover", text, "");
        return;
    }
    if (!GetConsoleMode(out, &mode))  // 화면이 아니면 (파이프로 테스트할 때) 가리지 않음
        return;
    if (hidden_screen) {
        SetConsoleActiveScreenBuffer(out);
        CloseHandle(hidden_screen);
        hidden_screen = NULL;
    }
    if (!why)
        return;
    hidden_screen = CreateConsoleScreenBuffer(GENERIC_READ | GENERIC_WRITE, FILE_SHARE_READ | FILE_SHARE_WRITE, NULL, CONSOLE_TEXTMODE_BUFFER, NULL);
    if (hidden_screen == INVALID_HANDLE_VALUE) {
        hidden_screen = NULL;
        return;
    }
    WriteConsoleW(hidden_screen, why, (DWORD)wcslen(why), &n, NULL);
    SetConsoleActiveScreenBuffer(hidden_screen);
}




static void set_eye(int state)
{
    if (state == eye_state)
        return;
    if (state >= EYE_PHONE)
        print_line("[카메라] %s 글을 가렸습니다 (방 사람들에게 알렸습니다)", eye_why[state]);
    else if (state == EYE_ON && eye_state == EYE_OFF) {
        print_line("[카메라] 켜졌습니다. 화면 앞에 휴대폰이 보이거나 카메라를 가리면 글을 가립니다 (영상은 저장하지도 보내지도 않습니다)");
        if (eye_failed == 0 && !has_face())
            print_line("[얼굴] 카메라를 2초 동안 바라보세요. 얼굴을 저절로 등록합니다 (다른 사람이 있으면 내가 카메라에 가장 가까이)");
        else if (eye_failed == 0)
            print_line("[얼굴] 등록한 얼굴이 보이지 않거나 다른 사람만 보여도 글을 가립니다 (얼굴을 다시 등록하려면 /face)");
        eye_failed = 0;
    } else if (state == EYE_ON)
        print_line("[카메라] 다시 보여 줍니다");
    hide_screen(eye_cover[state]);
    eye_state = state;
    send_eye("");
}




// 카메라 프로그램 끄기. 10초 뒤에 다시 켠다
static void stop_eye(void)
{
    if (eye_job) {                    // job을 닫으면 카메라 프로그램도 같이 꺼진다
        CloseHandle(eye_job);
        eye_job = NULL;
    }
    if (eye_proc) {
        CloseHandle(eye_proc);
        eye_proc = NULL;
    }
    if (eye_sock >= 0) {
        closesocket(eye_sock);
        eye_sock = -1;
    }
    memset(&eye_addr, 0, sizeof(eye_addr));
    eye_retry_at = GetTickCount64() + 10000;
    set_eye(EYE_OFF);
}




// deolmi 폴더 안의 파일 찾기 (eye\deolmi_eye.py, ui\index.html): 지금 폴더, 그다음 deolmi.exe가 있는 폴더부터 두 칸 위까지
// (x64\Debug\deolmi.exe를 더블클릭해서 켜도 찾게)
static int find_file(const wchar_t *file, wchar_t path[MAX_PATH])
{
    wchar_t dir[MAX_PATH];
    wcscpy(path, file);
    if (GetFileAttributesW(path) != INVALID_FILE_ATTRIBUTES)
        return 1;
    GetModuleFileNameW(NULL, dir, MAX_PATH);
    for (int up = 0; up < 3; up++) {
        wchar_t *slash = wcsrchr(dir, L'\\');
        if (!slash)
            break;
        *slash = L'\0';
        swprintf(path, MAX_PATH, L"%ls\\%ls", dir, file);
        if (GetFileAttributesW(path) != INVALID_FILE_ATTRIBUTES)
            return 1;
    }
    return 0;
}




// "카메라 준비.bat"이 eye\python.txt에 적어 둔 python 위치. 없으면 그냥 python
static void find_python(const wchar_t *script, wchar_t python[MAX_PATH])
{
    wchar_t path[MAX_PATH];
    char line[3 * MAX_PATH] = "";
    FILE *f;
    wcscpy(python, L"python");
    wcscpy(path, script);
    wcscpy(wcsrchr(path, L'\\') + 1, L"python.txt");
    if (!(f = _wfopen(path, L"r")))
        return;
    if (fgets(line, sizeof(line), f)) {
        line[strcspn(line, "\r\n")] = '\0';
        if (line[0])
            MultiByteToWideChar(CP_UTF8, 0, line, -1, python, MAX_PATH);
    }
    fclose(f);
}




// 카메라 프로그램 켜기. 받을 UDP 포트를 127.0.0.1에 열고 그 번호와 얼굴 파일 위치를 넘긴다
// 얼굴 파일이 없으면 카메라 프로그램이 켜자마자 얼굴을 등록한다. 테스트할 때는 DEOLMI_EYE로 가짜 카메라 프로그램을 쓸 수 있다
static void start_eye(void)
{
    struct sockaddr_in addr = {0};
    int len = sizeof(addr);
    wchar_t cmd[4 * MAX_PATH], script[MAX_PATH], python[MAX_PATH], face[MAX_PATH];
    const wchar_t *helper = _wgetenv(L"DEOLMI_EYE");
    STARTUPINFOW si = { sizeof(si) };
    PROCESS_INFORMATION pi;
    JOBOBJECT_EXTENDED_LIMIT_INFORMATION limit = {0};
    eye_retry_at = 0;
    if (!helper && !find_file(L"eye\\deolmi_eye.py", script)) {
        print_line("[카메라] eye\\deolmi_eye.py를 찾지 못해 카메라 지킴이를 켤 수 없습니다 (deolmi 폴더째 받았는지 확인)");
        return;
    }
    eye_sock = (int)socket(AF_INET, SOCK_DGRAM, 0);
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    if (eye_sock < 0 || bind(eye_sock, (struct sockaddr *)&addr, sizeof(addr)) != 0
        || getsockname(eye_sock, (struct sockaddr *)&addr, &len) != 0) {
        eye_note("카메라 프로그램과 이야기할 포트를 열지 못했습니다");
        stop_eye();
        return;
    }
    my_file(L"face.bin", face);
    if (helper)
        swprintf(cmd, 4 * MAX_PATH, L"%ls %u \"%ls\"", helper, ntohs(addr.sin_port), face);
    else {
        find_python(script, python);
        swprintf(cmd, 4 * MAX_PATH, L"\"%ls\" \"%ls\" %u \"%ls\"", python, script, ntohs(addr.sin_port), face);
    }
    eye_job = CreateJobObjectW(NULL, NULL);   // 덜미가 꺼지면 카메라 프로그램도 같이 꺼지게
    limit.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
    SetInformationJobObject(eye_job, JobObjectExtendedLimitInformation, &limit, sizeof(limit));
    if (!CreateProcessW(NULL, cmd, NULL, NULL, FALSE, CREATE_NO_WINDOW | CREATE_SUSPENDED, NULL, NULL, &si, &pi)) {
        eye_note("카메라 프로그램을 켜지 못했습니다 (deolmi 폴더의 '카메라 준비.bat'을 한 번 실행하세요)");
        stop_eye();
        return;
    }
    AssignProcessToJobObject(eye_job, pi.hProcess);
    ResumeThread(pi.hThread);
    CloseHandle(pi.hThread);
    eye_proc = pi.hProcess;
    eye_heard = GetTickCount64();
    if (eye_failed == 0)
        print_line("[카메라] 카메라 지킴이를 켜는 중입니다 (몇 초 걸립니다)");
}




// /face: 얼굴 다시 등록. 카메라 프로그램한테 등록하라고 말한다
static void register_face(void)
{
    if (eye_addr.sin_port == 0)
        print_line("[얼굴] 카메라가 켜지는 중입니다. 켜진 뒤에 다시 /face 하세요");
    else {
        sendto(eye_sock, "register", 8, 0, (struct sockaddr *)&eye_addr, sizeof(eye_addr));
        print_line("[얼굴] 카메라를 2초 동안 바라보세요. 얼굴을 등록합니다 (다른 사람이 있으면 내가 카메라에 가장 가까이)");
    }
}




// 카메라 프로그램이 보낸 단어
static void read_eye(void)
{
    char word[16];
    struct sockaddr_in from;
    int len = sizeof(from);
    int n = recvfrom(eye_sock, word, sizeof(word) - 1, 0, (struct sockaddr *)&from, &len);
    if (n <= 0 || from.sin_addr.s_addr != htonl(INADDR_LOOPBACK))
        return;
    word[n] = '\0';
    eye_heard = GetTickCount64();
    eye_addr = from;
    if (strcmp(word, "fail") == 0) {
        eye_note("카메라를 열지 못했습니다 (다른 프로그램이 쓰고 있는지 확인, 10초마다 다시 해 봅니다)");
        stop_eye();
    } else if (strcmp(word, "phone") == 0)
        set_eye(EYE_PHONE);
    else if (strcmp(word, "dark") == 0)
        set_eye(EYE_DARK);
    else if (strcmp(word, "away") == 0)
        set_eye(EYE_AWAY);
    else if (strcmp(word, "stranger") == 0)
        set_eye(EYE_STRANGER);
    else if (strcmp(word, "ready") == 0 || strcmp(word, "clear") == 0)
        set_eye(EYE_ON);
    else if (strcmp(word, "saved") == 0) {
        print_line("[얼굴] 등록했습니다. 이제 내 얼굴이 보이지 않거나 다른 사람만 보이면 글을 가립니다 (다른 사람이 같이 보여도 내 얼굴이 보이면 괜찮음)");
        face_noted = 0;
    } else if (strcmp(word, "noface") == 0 || strcmp(word, "many") == 0) {
        // 등록한 얼굴이 없으면 카메라 프로그램이 계속 다시 해 보므로 안내는 한 번만
        if (has_face())
            print_line(word[0] == 'n' ? "[얼굴] 얼굴을 찾지 못했습니다. 밝은 곳에서 카메라를 보고 /face 를 다시 하세요"
                                      : "[얼굴] 비슷한 거리에 얼굴이 여러 개 보입니다. 내가 카메라에 가장 가까이 앉아 /face 를 다시 하세요");
        else if (face_noted++ == 0)
            print_line(word[0] == 'n' ? "[얼굴] 얼굴을 찾지 못했습니다. 밝은 곳에서 카메라를 바라보면 저절로 등록합니다"
                                      : "[얼굴] 비슷한 거리에 얼굴이 여러 개 보입니다. 내가 카메라에 가장 가까이 앉으면 저절로 등록합니다");
    }
}




// 1초마다: 카메라 프로그램이 꺼졌거나 조용하면 멈춘 것 (켜는 중엔 모델을 읽느라 오래 걸려서 20초까지 기다림)
// 멈춘 지 10초가 지나면 다시 켠다
static void check_eye(void)
{
    if (eye_sock >= 0 && (WaitForSingleObject(eye_proc, 0) == WAIT_OBJECT_0
                          || GetTickCount64() - eye_heard > (eye_state == EYE_OFF ? 20000u : 3000u))) {
        eye_note("카메라 프로그램이 멈췄습니다 (10초마다 다시 켜 봅니다, 계속 안 되면 deolmi 폴더의 '카메라 준비.bat'을 한 번 실행하세요)");
        stop_eye();
    } else if (eye_sock < 0 && eye_retry_at && GetTickCount64() >= eye_retry_at)
        start_eye();
}




// 다른 사람의 지킴이 상태
static void on_eye(const struct packet *p)
{
    int i = find_member(p->from), was;
    const char *name = p->from;
    if (i < 0 || p->body_len != 1 || p->body[0] > EYE_STRANGER || p->body[0] == members[i].eye)
        return;
    was = members[i].eye;
    members[i].eye = p->body[0];
    if (p->body[0] == EYE_PHONE)
        print_line("[덜미] %s 화면 앞에 휴대폰이 보입니다 (%s의 화면은 가려졌습니다)", name, name);
    else if (p->body[0] == EYE_DARK)
        print_line("[덜미] %s의 카메라가 가려졌습니다 (%s의 화면은 가려졌습니다)", name, name);
    else if (p->body[0] == EYE_AWAY)
        print_line("[카메라] %s%s 자리를 비웠습니다 (%s의 화면은 가려졌습니다)", name, I_GA(name), name);
    else if (p->body[0] == EYE_STRANGER)
        print_line("[덜미] %s 자리에 다른 사람이 있습니다 (%s의 화면은 가려졌습니다)", name, name);
    else if (p->body[0] == EYE_ON && was == EYE_OFF)
        print_line("[카메라] %s%s 카메라 지킴이를 켰습니다", name, I_GA(name));
    else if (p->body[0] == EYE_ON)
        print_line("[카메라] %s의 화면이 다시 보입니다", name);
    else
        print_line("[카메라] %s의 카메라 지킴이가 꺼졌습니다", name);
}




// 방장 알림 출력
static void print_notice(const struct packet *p)
{
    memcpy(recv_text, p->body, p->body_len);
    recv_text[p->body_len] = '\0';
    remove_control_chars(recv_text);
    print_line("[알림] %s", recv_text);
}




// 방장이나 다른 사람한테서 온 패킷 (카메라 상태와 방장 알림 말고는 암호문)
static void handle_incoming(const struct packet *p)
{
    static uint8_t text[MAX_BODY + 1];
    int i;
    long n;
    if (p->type == TYPE_EYE) {
        on_eye(p);
        return;
    }
    if (p->type == TYPE_NOTICE) {
        print_notice(p);
        return;
    }
    if ((i = find_member(p->from)) < 0 || (n = open_from(&members[i], p, text)) < 0)
        return;
    if (p->type == TYPE_MESSAGE)
        on_message(&members[i], text, n);
    else if (p->type == TYPE_LOCK)
        on_lock(&members[i], text, n);
    else if (p->type == TYPE_OPEN)
        on_open_request(&members[i], text, n);
    else if (p->type == TYPE_SHARE)
        on_share(&members[i], text, n);
    sodium_memzero(text, n);
}




// 참가자: 방장한테 온 걸 받음. HELLO면 그 사람과 키를 만들고, 퇴장 알림이면 목록에서 뺀다
// 연결이 끊겼거나 길이가 이상하면 -1
static int read_from_host(void)
{
    int result;
    if (receive_bytes(&host_conn) <= 0)
        return -1;
    while ((result = take_packet(&host_conn, &recv_pkt)) == 1) {
        if (recv_pkt.type == TYPE_HELLO) {
            if (recv_pkt.body_len == KEY_LEN)
                add_member(recv_pkt.from, recv_pkt.body);
            continue;
        }
        handle_incoming(&recv_pkt);
        if (recv_pkt.type == TYPE_NOTICE) {
            char name[NAME_LEN + 1], what[16];
            if (sscanf(recv_text, "%16s %15s", name, what) == 2 && strlen(name) < NAME_LEN) {
                if (strcmp(what, "입장") == 0)
                    send_eye(name);   // 내 카메라 상태도 새로 온 사람한테 알려 준다
                else if (strcmp(what, "퇴장") == 0)
                    remove_member(name);
            }
        }
    }
    return result;
}




// 방장과 연결이 끊김. 터미널이면 끝내고, 창 화면이면 지난 대화를 볼 수 있게 창은 남겨 둔다
static void host_lost(void)
{
    print_line("[알림] 방장과 연결이 끊어졌습니다");
    if (!ui)
        exit(1);
    closesocket(host_conn.sock);
    host_conn.sock = -1;
    sodium_memzero(members, sizeof(members));
    member_count = 0;
    dm_target[0] = '\0';
    ui_call("deolmi.ended", "", "");
}




// 명령어 (명령어가 아니면 메시지로 보냄)
static void handle_input(const char *line)
{
    int i;
    if (strcmp(line, "/quit") == 0) {
        exit(0);
    } else if (strcmp(line, "/all") == 0) {
        dm_target[0] = '\0';
        print_line("[전체 대화] 모두에게 보냅니다");
    } else if (strncmp(line, "/dm ", 4) == 0) {
        if (find_member(line + 4) < 0) {
            print_line("[1:1 대화] %s%s 접속해 있지 않습니다 (/who로 확인)", line + 4, EUN(line + 4));
        } else {
            strcpy(dm_target, line + 4);
            print_line("[1:1 대화] %s에게만 보냅니다 (/all 입력하면 전체 대화로)", dm_target);
        }
    } else if (strcmp(line, "/who") == 0) {
        char who[MAX_PEOPLE * (NAME_LEN + 24) + 64];
        int at = sprintf(who, "[접속 중] %s(나%s)", my_name, eye_state != EYE_OFF ? ", 카메라 켬" : "");
        for (i = 0; i < member_count; i++)
            at += sprintf(who + at, ", %s%s", members[i].name, members[i].eye >= EYE_PHONE ? "(화면 가려짐)" : members[i].eye ? "(카메라 켬)" : "");
        print_line("%s", who);
    } else if (strncmp(line, "/lock ", 6) == 0) {
        send_lock(line + 6);
    } else if (strncmp(line, "/open ", 6) == 0) {
        open_lock(line + 6);
    } else if (strncmp(line, "/approve ", 9) == 0) {
        approve_lock(line + 9);
    } else if (strcmp(line, "/face") == 0) {
        register_face();
    } else if (strncmp(line, "/tamper ", 8) == 0) {
        if (!is_host)
            print_line("[시연] 방장만 할 수 있습니다");
        else if (find_client(line + 8) < 0)
            print_line("[시연] %s%s 접속해 있지 않습니다", line + 8, EUN(line + 8));
        else {
            strcpy(tamper_next, line + 8);
            print_line("[시연] %s에게 가는 다음 암호문 1바이트를 바꿉니다", tamper_next);
        }
    } else if (line[0] == '/') {
        print_line("[알림] 명령어: /dm 이름, /all, /who, /lock 메시지, /open 이름 번호, /approve 이름 번호, /face, /quit");
        print_line("       시연(방장): /tamper 이름");
    } else if (member_count == 0) {
        print_line("[알림] 아직 아무도 없습니다");
    } else {
        send_message(line);
    }
}




// 한 줄 입력받기
// 그냥 받으면 한글이 깨져서 ReadConsoleW로 받고 UTF-8로 바꾼다
static int read_line(char *line, int size)
{
    static wchar_t wide[MAX_INPUT + 2];
    HANDLE input = GetStdHandle(STD_INPUT_HANDLE);
    DWORD console_mode, read_count;
    if (GetConsoleMode(input, &console_mode)) {
        if (!ReadConsoleW(input, wide, MAX_INPUT, &read_count, NULL) || read_count == 0)
            return 0;
        line[WideCharToMultiByte(CP_UTF8, 0, wide, (int)read_count, line, size - 1, NULL, NULL)] = '\0';
    } else if (!fgets(line, size, stdin)) {   // 파이프로 입력할 때
        return 0;
    }
    size_t n = strcspn(line, "\r\n");
    while (n > 0 && line[n - 1] == ' ')
        n--;
    line[n] = '\0';
    return 1;
}




// 입력 스레드 (입력을 따로 받아야 치는 중에도 메시지가 뜸)
static DWORD WINAPI keyboard_thread(LPVOID unused)
{
    static char line[4 * MAX_INPUT];
    (void)unused;
    while (read_line(line, sizeof(line))) {
        if (line[0] == '\0')
            continue;
        EnterCriticalSection(&lock);
        handle_input(line);
        LeaveCriticalSection(&lock);
    }
    exit(0);
}




static void ask_line(const char *question, char *answer, int size)
{
    printf("%s", question);
    fflush(stdout);
    if (!read_line(answer, size))
        exit(1);
}




// 내 IP 주소 출력 (다른 사람이 이 주소로 접속)
static char room_addr[300];           // 창 화면 옆 칸에 보여 줄 방 주소

static void print_my_address(int port)
{
    struct sockaddr_in to = {0}, me;
    int len = sizeof(me);
    char ip[INET_ADDRSTRLEN] = "127.0.0.1";
    int sock = (int)socket(AF_INET, SOCK_DGRAM, 0);
    to.sin_family = AF_INET;
    to.sin_port = htons(53);
    inet_pton(AF_INET, "8.8.8.8", &to.sin_addr);
    if (connect(sock, (struct sockaddr *)&to, sizeof(to)) == 0 && getsockname(sock, (struct sockaddr *)&me, &len) == 0)
        inet_ntop(AF_INET, &me.sin_addr, ip, sizeof(ip));
    closesocket(sock);
    snprintf(room_addr, sizeof(room_addr), "%s:%d", ip, port);
    print_line("[주소] %s, 포트 %d (같은 와이파이에서 이 주소로 접속)", ip, port);
}




// 새로 접속한 사람 받기. 방이 가득 찼으면 알리고 끊는다
static void accept_client(int listen_sock)
{
    int sock = (int)accept(listen_sock, NULL, NULL);
    if (sock < 0)
        return;
    if (client_count >= MAX_PEOPLE) {
        make_packet(&send_pkt, TYPE_NOTICE, "", "");
        send_pkt.body_len = (uint32_t)sprintf((char *)send_pkt.body, "방이 가득 찼습니다");
        send_packet(sock, &send_pkt);
        closesocket(sock);
        return;
    }
    memset(&clients[client_count], 0, sizeof(clients[0]));
    clients[client_count++].conn.sock = sock;
}




// 시작 (터미널, 창 화면 둘 다 씀)
// 방장이면 방을 열고 참가자면 접속한다. 키 쌍을 만들고 (참가자는 HELLO를 보내고) 카메라 지킴이를 켠 뒤 select로 계속 받음

static int listen_sock = -1;          // 방장일 때 접속을 기다리는 소켓




// 이름, 포트를 검사하고 방을 열거나 접속한다. 안 되면 까닭을 why에 쓰고 0
static int open_or_join(const char *name, const char *host, int port, char *why, size_t size)
{
    if (!is_valid_name(name))
        snprintf(why, size, "이름은 한글 5글자까지, 공백이나 / 없이 입력하세요");
    else if (port < 1 || port > 65535)
        snprintf(why, size, "포트는 1~65535 사이 숫자로 입력하세요");
    else if (is_host && (listen_sock = open_room(port)) < 0)
        snprintf(why, size, "%d번 포트로 방을 열 수 없습니다 (이미 방이 열려 있는지 확인)", port);
    else if (!is_host && (host_conn.sock = connect_to_host(host, port)) < 0)
        snprintf(why, size, "%s의 %d번 포트에 접속하지 못했습니다 (주소, 포트, 와이파이 확인)", host, port);
    else
        return 1;
    return 0;
}




static void begin(const char *name, const char *host, int port)
{
    strcpy(my_name, name);
    crypto_kx_keypair(my_pk, my_sk);
    if (is_host) {
        print_line("덜미 - %s (방장)", my_name);
        print_my_address(port);
    } else {
        make_packet(&send_pkt, TYPE_HELLO, my_name, "");
        memcpy(send_pkt.body, my_pk, KEY_LEN);
        send_pkt.body_len = KEY_LEN;
        send_packet(host_conn.sock, &send_pkt);
        snprintf(room_addr, sizeof(room_addr), "%s:%d", host, port);
        print_line("덜미 - %s (%s에 접속)", my_name, host);
    }
    print_line("모든 대화는 사람마다 따로 암호화됩니다. 방장도 내용을 볼 수 없습니다");
    if (!ui) {                        // 창 화면에는 단추가 있어서 명령어 안내는 터미널에만
        print_line("명령어: /dm 이름(1:1 대화), /all(전체 대화), /who(접속자 보기), /quit(나가기)");
        print_line("        /lock 메시지(합의 잠금), /open 이름 번호(잠금 열기 요청), /approve 이름 번호(내 조각 주기), /face(얼굴 다시 등록)");
    }
    start_eye();
}




// 받기: 방장은 접속 대기 소켓과 참가자들, 참가자는 방장 소켓, 그리고 카메라 프로그램을 1초씩 기다린다
static DWORD WINAPI network_loop(LPVOID unused)
{
    (void)unused;
    for (;;) {
        fd_set fds;
        struct timeval one_second = { 1, 0 };
        int main_sock, n, eye, ready = 0;
        FD_ZERO(&fds);
        EnterCriticalSection(&lock);
        main_sock = is_host ? listen_sock : host_conn.sock;
        if (main_sock >= 0)
            FD_SET(main_sock, &fds);
        n = client_count;
        for (int i = 0; i < n; i++)
            FD_SET(clients[i].conn.sock, &fds);
        eye = eye_sock;
        if (eye >= 0)
            FD_SET(eye, &fds);
        LeaveCriticalSection(&lock);
        if (fds.fd_count > 0)
            ready = select(0, &fds, NULL, NULL, &one_second);
        else
            Sleep(1000);              // 방장과 끊기고 카메라도 꺼져 있으면 기다릴 소켓이 없음
        EnterCriticalSection(&lock);
        if (ready > 0) {
            for (int i = n - 1; i >= 0; i--)   // 뒤에서부터 돌아야 중간에 누가 나가도 안 꼬임
                if (FD_ISSET(clients[i].conn.sock, &fds))
                    read_from_client(i);
            if (main_sock >= 0 && FD_ISSET(main_sock, &fds)) {
                if (is_host)
                    accept_client(listen_sock);
                else if (read_from_host() < 0)
                    host_lost();
            }
            if (eye >= 0 && eye == eye_sock && FD_ISSET(eye, &fds))
                read_eye();
        }
        remove_stuck();
        check_eye();
        LeaveCriticalSection(&lock);
    }
}




// 창 화면 (webview 라이브러리)
// ui\index.html을 창에 띄우고 (webview_navigate), JS에서 부를 수 있게 C 함수 넷을 이어 준다
//   deolmi_ready()                                 명령줄로 받은 이름, 주소 (시작 화면에 미리 채움), 이미 시작했는지
//   deolmi_start(이름, 방장이면 "1", 주소, 포트)   방 열기나 접속. 안 되면 까닭을 돌려줌
//   deolmi_send(한 줄)                             터미널에서 친 것과 같음 (명령어 아니면 메시지)
//   deolmi_state()                                 나, 방 주소, 1:1 상대, 카메라 상태, 방 사람 목록
// C에서 JS로는 deolmi.line(글), deolmi.msg(보낸 사람, 글), deolmi.dm(보낸 사람, 글), deolmi.cover(가림 글), deolmi.ended()

static char start_name[256], start_host[256], start_id[64];
static int  start_port = PORT, start_auto;   // start_auto: 명령줄 끝에 --ui를 붙여 켜서 바로 시작




// JS가 넘긴 인자 목록 ["가","나",...]에서 n번째 글을 꺼낸다. 없으면 0
static int json_arg(const char *req, int n, char *out, int size)
{
    const char *s = req;
    int len = 0;
    for (;;) {
        if (!(s = strchr(s, '"')))
            return 0;
        s++;
        if (n-- == 0)
            break;
        while (*s && *s != '"')
            s += (*s == '\\' && s[1]) ? 2 : 1;
        if (!*s++)
            return 0;
    }
    while (*s && *s != '"' && len < size - 4) {
        unsigned int c;
        if (*s != '\\') {
            out[len++] = *s++;
            continue;
        }
        s++;
        if (*s == 'u' && sscanf(s + 1, "%4x", &c) == 1) {   // \u00XX: JSON.stringify는 제어 문자만 이렇게 씀
            s += 4;
            if (c < 0x80)
                out[len++] = (char)c;
            else if (c < 0x800) {
                out[len++] = (char)(0xC0 | c >> 6);
                out[len++] = (char)(0x80 | (c & 0x3F));
            } else {
                out[len++] = (char)(0xE0 | c >> 12);
                out[len++] = (char)(0x80 | (c >> 6 & 0x3F));
                out[len++] = (char)(0x80 | (c & 0x3F));
            }
        } else
            out[len++] = *s == 'n' ? '\n' : *s == 't' ? '\t' : *s == 'r' ? '\r' : *s;
        if (*s)
            s++;
    }
    out[len] = '\0';
    return 1;
}




static void ui_ready(const char *id, const char *req, void *arg)
{
    char json[4096], *at = json;
    (void)req;
    (void)arg;
    at += sprintf(at, "{\"name\":");
    at = json_quote(at, start_name);
    at += sprintf(at, ",\"host\":%d,\"addr\":", is_host);
    at = json_quote(at, start_host);
    sprintf(at, ",\"port\":%d,\"auto\":%d,\"started\":%d}", start_port, start_auto, my_name[0] != '\0');
    webview_return(ui, id, 0, json);
}




// 방 열기, 접속은 오래 걸릴 수 있어서(접속 안 되면 20초쯤) 창이 멈추지 않게 따로 스레드에서 한다
// 되면 이 스레드가 그대로 받기를 맡는다
static DWORD WINAPI start_thread(LPVOID unused)
{
    char why[300], reply[2048];
    const char *host = start_host[0] ? start_host : "127.0.0.1";
    if (!open_or_join(start_name, host, start_port, why, sizeof(why))) {
        json_quote(reply, why);
        webview_return(ui, start_id, 0, reply);
        return 0;
    }
    EnterCriticalSection(&lock);
    begin(start_name, host, start_port);   // 첫 안내를 먼저 보내 두고 답한다 (JS가 대화 화면으로 넘어갈 때 이름, 주소가 다 있게)
    LeaveCriticalSection(&lock);
    webview_return(ui, start_id, 0, "\"\"");
    return network_loop(unused);
}




static void ui_start(const char *id, const char *req, void *arg)
{
    char role[8] = "", port[16] = "";
    (void)arg;
    json_arg(req, 0, start_name, sizeof(start_name));
    json_arg(req, 1, role, sizeof(role));
    json_arg(req, 2, start_host, sizeof(start_host));
    json_arg(req, 3, port, sizeof(port));
    is_host = role[0] == '1';
    start_port = port[0] ? atoi(port) : PORT;
    snprintf(start_id, sizeof(start_id), "%s", id);
    CloseHandle(CreateThread(NULL, 0, start_thread, NULL, 0, NULL));
}




// 메시지로 보냈으면 받는 사람(전체면 "")을 돌려줘서 JS가 내 말풍선을 그리게 한다
static void ui_send(const char *id, const char *req, void *arg)
{
    static char line[4 * MAX_INPUT];
    char reply[NAME_LEN * 6 + 16] = "null", *at;
    size_t n;
    (void)arg;
    json_arg(req, 0, line, sizeof(line));
    n = strlen(line);
    while (n > 0 && line[n - 1] == ' ')
        n--;
    line[n] = '\0';
    EnterCriticalSection(&lock);
    if (line[0] && line[0] != '/' && member_count > 0) {
        at = reply + sprintf(reply, "{\"to\":");
        at = json_quote(at, dm_target);
        strcpy(at, "}");
    }
    if (line[0])
        handle_input(line);
    LeaveCriticalSection(&lock);
    webview_return(ui, id, 0, reply);
}




static void ui_state(const char *id, const char *req, void *arg)
{
    static char json[MAX_PEOPLE * (NAME_LEN * 6 + 32) + 2048];
    char *at = json;
    (void)req;
    (void)arg;
    EnterCriticalSection(&lock);
    at += sprintf(at, "{\"me\":");
    at = json_quote(at, my_name);
    at += sprintf(at, ",\"host\":%d,\"addr\":", is_host);
    at = json_quote(at, room_addr);
    at += sprintf(at, ",\"dm\":");
    at = json_quote(at, dm_target);
    at += sprintf(at, ",\"eye\":%d,\"members\":[", eye_state);
    for (int i = 0; i < member_count; i++) {
        at += sprintf(at, "%s{\"name\":", i ? "," : "");
        at = json_quote(at, members[i].name);
        at += sprintf(at, ",\"eye\":%d}", members[i].eye);
    }
    strcpy(at, "]}");
    LeaveCriticalSection(&lock);
    webview_return(ui, id, 0, json);
}




// ui\index.html의 file:/// 주소. 한글, 띄어쓰기가 든 폴더도 열리게 그 밖의 글자는 %XX로 바꾼다
static void file_url(const wchar_t *path, char url[4 * 3 * MAX_PATH])
{
    char utf8[3 * MAX_PATH], *at = url + sprintf(url, "file:///");
    WideCharToMultiByte(CP_UTF8, 0, path, -1, utf8, sizeof(utf8), NULL, NULL);
    for (const unsigned char *c = (const unsigned char *)utf8; *c; c++) {
        if (*c == '\\')
            *at++ = '/';
        else if ((*c >= 'A' && *c <= 'Z') || (*c >= 'a' && *c <= 'z') || (*c >= '0' && *c <= '9') || strchr("-._~:/", *c))
            *at++ = (char)*c;
        else
            at += sprintf(at, "%%%02X", *c);
    }
    *at = '\0';
}




// 창 화면 켜기. ui\index.html이 없거나 WebView2를 못 쓰면 0을 돌려주고, 그러면 터미널로 켠다
// 파일 주소로 열어야 창이 새로 고쳐져도 화면이 다시 뜬다 (글자로 넣으면 빈 화면이 됨)
static int run_ui(void)
{
    wchar_t found[MAX_PATH], path[MAX_PATH];
    static char url[4 * 3 * MAX_PATH];
    DWORD console_users[2];
    if (!find_file(L"ui\\index.html", found) || !GetFullPathNameW(found, MAX_PATH, path, NULL) || !(ui = webview_create(0, NULL)))
        return 0;
    if (GetConsoleProcessList(console_users, 2) == 1)   // 더블클릭해서 덜미만 쓰는 까만 창이 생겼으면 닫는다
        FreeConsole();
    webview_set_title(ui, "덜미");
    webview_set_size(ui, 1040, 720, WEBVIEW_HINT_NONE);
    webview_set_size(ui, 760, 520, WEBVIEW_HINT_MIN);
    webview_bind(ui, "deolmi_ready", ui_ready, NULL);
    webview_bind(ui, "deolmi_start", ui_start, NULL);
    webview_bind(ui, "deolmi_send", ui_send, NULL);
    webview_bind(ui, "deolmi_state", ui_state, NULL);
    file_url(path, url);
    webview_navigate(ui, url);
    webview_run(ui);
    exit(0);                          // 창을 닫으면 끝 (카메라 프로그램도 같이 꺼짐)
}




// main
// 이름 없이 켜면(더블클릭, VS에서 F5) 창 화면. 명령줄로 켜면 터미널 (테스트, 봇)
// 명령줄: deolmi 이름 --host [포트] (방장), deolmi 이름 주소 [포트] (참가자). 맨 끝에 --ui를 붙이면 그대로 창 화면으로 시작

int main(void)
{
    static char args[5][256];
    int arg_count, port = PORT;
    WSADATA wsa;
    WSAStartup(MAKEWORD(2, 2), &wsa);
    InitializeCriticalSection(&lock);
    SetConsoleOutputCP(CP_UTF8);
    if (sodium_init() < 0) {
        printf("libsodium을 시작하지 못했습니다\n");
        return 1;
    }
    // 빠른 편집 모드 끄기 (켜져 있으면 창 클릭했을 때 멈춤)
    // 마우스 입력도 같이 끈다. 켜 두면 터미널이 휠과 드래그를 덜미한테 넘겨서 위로 올려 보거나 글을 고를 수 없다
    HANDLE console_in = GetStdHandle(STD_INPUT_HANDLE);
    DWORD console_mode;
    if (GetConsoleMode(console_in, &console_mode))
        SetConsoleMode(console_in, (console_mode & ~(ENABLE_QUICK_EDIT_MODE | ENABLE_MOUSE_INPUT)) | ENABLE_EXTENDED_FLAGS);
    // 명령줄 인자도 한글 때문에 UTF-8로 변환
    wchar_t **wide_args = CommandLineToArgvW(GetCommandLineW(), &arg_count);
    for (int i = 0; i < arg_count && i < 5; i++)
        WideCharToMultiByte(CP_UTF8, 0, wide_args[i], -1, args[i], sizeof(args[i]), NULL, NULL);

    char answer[256], host[256] = "127.0.0.1", why[300];
    int want_ui = arg_count < 2;
    if (arg_count >= 3 && arg_count <= 5 && strcmp(args[arg_count - 1], "--ui") == 0) {
        want_ui = start_auto = 1;
        arg_count--;
    }
    if (arg_count >= 2) {
        is_host = arg_count >= 3 && strcmp(args[2], "--host") == 0;
        if (!is_host && arg_count >= 3)
            strcpy(host, args[2]);
        if (arg_count >= 4)
            port = atoi(args[3]);
        strcpy(start_name, args[1]);
        strcpy(start_host, is_host ? "" : host);
        start_port = port;
    }
    if (want_ui && !run_ui())
        printf("창 화면을 열지 못해 터미널로 켭니다 (ui\\index.html이 있는지, WebView2가 깔려 있는지 확인)\n");

    // 터미널: 인자 없이 켰으면 이름, 방장/참가자, 포트를 물어봄, 잘못 입력하면 다시 물어봄
    for (;;) {
        if (arg_count < 2) {
            ask_line("이름 (한글 5글자까지): ", args[1], sizeof(args[1]));
            ask_line("1. 방장  2. 참가자 : ", answer, sizeof(answer));
            is_host = answer[0] == '1';
            if (!is_host) {
                ask_line("방장 주소 (같은 컴퓨터면 그냥 엔터): ", answer, sizeof(answer));
                strcpy(host, answer[0] ? answer : "127.0.0.1");
            }
            ask_line("포트 (그냥 엔터면 9000): ", answer, sizeof(answer));
            port = answer[0] ? atoi(answer) : PORT;
        }
        if (open_or_join(args[1], host, port, why, sizeof(why)))
            break;
        printf("%s\n", why);
        if (arg_count >= 2)
            return 1;
    }
    begin(args[1], host, port);
    CloseHandle(CreateThread(NULL, 0, keyboard_thread, NULL, 0, NULL));
    network_loop(NULL);
    return 0;
}
#endif
