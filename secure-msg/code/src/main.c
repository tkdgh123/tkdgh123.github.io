// 김현서: 방 열기와 접속, 화면 출력, 입력과 명령어, 채팅 보내고 받기, 창 화면, main
#include "deolmi.h"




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




#ifndef NET_ONLY   // 통신 부분만 따로 테스트할 때(tests)는 여기까지만 씀




int  is_host;
char my_name[NAME_LEN];
static char dm_target[NAME_LEN];      // 1:1 대화 상대 (비어 있으면 전체)
struct packet recv_pkt, send_pkt;
CRITICAL_SECTION lock;         // 두 스레드가 동시에 건드리지 않게





// 화면 출력, 이름 검사
// 창 화면으로 켜면 글을 터미널 대신 창(ui\index.html)의 JS 함수로 넘긴다

webview_t ui;                  // 창 화면일 때만 있음 (명령줄로 켜면 NULL)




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
void ui_call(const char *fn, const char *a, const char *b)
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




void print_line(const char *fmt, ...)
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
int has_final(const char *s)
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




// 받은 글에 제어 문자가 있으면 ?로 바꿈
void remove_control_chars(char *s)
{
    for (; *s; s++)
        if ((unsigned char)*s < 0x20 || *s == 0x7f)
            *s = '?';
}




// 이름은 1~15바이트, 공백이랑 /는 안 됨
int is_valid_name(const char *s)
{
    for (const char *c = s; *c; c++)
        if ((unsigned char)*c <= ' ' || *c == '/')
            return 0;
    return s[0] && strlen(s) < NAME_LEN;
}




// 방 사람 찾기, 빼기 (사람 목록 members는 crypto.c)

int find_member(const char *name)
{
    for (int i = 0; i < member_count; i++)
        if (strcmp(members[i].name, name) == 0)
            return i;
    return -1;
}




// 1:1 하던 사람이 나가면 다시 전체 대화로
void remove_member(const char *name)
{
    int i = find_member(name);
    if (i < 0)
        return;
    if (strcmp(dm_target, name) == 0)
        dm_target[0] = '\0';
    sodium_memzero(&members[i], sizeof(members[i]));
    members[i] = members[--member_count];
}




// 대화 부분 (방장, 참가자 둘 다 씀)

struct connection host_conn;   // 참가자일 때 방장과의 연결
static char recv_text[MAX_BODY + 1];




// 채팅: 첫 바이트가 0이면 전체, 1이면 1:1
void on_message(const struct member *m, uint8_t *text, long len)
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




// 방장 알림 출력
void print_notice(const struct packet *p)
{
    memcpy(recv_text, p->body, p->body_len);
    recv_text[p->body_len] = '\0';
    remove_control_chars(recv_text);
    print_line("[알림] %s", recv_text);
}




// 참가자: 방장한테 온 걸 받음. HELLO면 그 사람과 키를 만들고, 퇴장 알림이면 목록에서 뺀다
// 연결이 끊겼거나 길이가 이상하면 -1
int read_from_host(void)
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
void host_lost(void)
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
        start_tamper(line + 8);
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
void accept_client(void)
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

int listen_sock = -1;          // 방장일 때 접속을 기다리는 소켓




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
