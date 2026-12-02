// 김창식: 통신 바탕(패킷 만들기, 주고받기), 방장 중계, 받기 루프, 카메라 지킴이
#include "deolmi.h"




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




// 중계 부분 (방장)
// 방장이 서버 역할을 한다. 받는 사람이 정해져 있으면 그 사람한테만 보내고
// 비어 있으면 보낸 사람 빼고 전부한테 보낸다. 암호문은 열지 못하고 그대로 넘긴다

struct client clients[MAX_PEOPLE];
int client_count;




int find_client(const char *name)
{
    for (int i = 0; i < client_count; i++)
        if (clients[i].joined && strcmp(clients[i].name, name) == 0)
            return i;
    return -1;
}




void make_packet(struct packet *p, int type, const char *from, const char *to)
{
    memset(p, 0, sizeof(*p));
    p->type = (uint8_t)type;
    strncpy(p->from, from, NAME_LEN - 1);
    strncpy(p->to, to, NAME_LEN - 1);
}




// i번 참가자한테 보내기. 받기를 멈춘 사람이 있으면 send()가 끝없이 기다려 방 전체가 멈추므로
// 2초 안에 못 보내면 막힘으로 표시하고 그 뒤로는 건너뛴다. 목록을 도는 중일 수 있어서 내보내기는 받기 루프가 한다
void send_client(int i, const struct packet *p)
{
    DWORD wait_ms = 2000;
    if (clients[i].stuck)
        return;
    setsockopt(clients[i].conn.sock, SOL_SOCKET, SO_SNDTIMEO, (const char *)&wait_ms, sizeof(wait_ms));
    if (send_packet(clients[i].conn.sock, p) < 0)
        clients[i].stuck = 1;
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
                send_client(k, p);
    } else if (strcmp(p->to, my_name) == 0) {
        handle_incoming(p);
    } else {
        int to = find_client(p->to);
        if (to < 0)
            send_notice(i, "%s%s 접속해 있지 않습니다", p->to, EUN(p->to));
        else
            send_client(to, p);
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




// 카메라 지킴이와 얼굴 인식 (켜자마자 계속 켜 둠. 등록한 얼굴이 없으면 저절로 등록, /face는 다시 등록)
// 카메라 프로그램(eye\deolmi_eye.py)이 같은 노트북 안에서 UDP로 0.5초마다 한 단어를 보낸다
//   ready, clear: 괜찮음  phone: 휴대폰 보임  dark: 카메라 가려짐  away: 등록한 얼굴이 안 보임
//   stranger: 등록 안 한 얼굴만 보임  saved, noface, many: 얼굴 등록 결과  fail: 카메라 못 엶
// 그러면 채팅 창만 가리고 방 사람들에게 알린다. 영상은 카메라 프로그램 안에서만 쓰고 저장하지도 보내지도 않는다
// 얼굴은 사진이 아니라 특징 숫자 128개만 %USERPROFILE%\.deolmi\내이름\face.bin 에 저장한다
// 카메라 프로그램이 멈추면 10초 뒤에 다시 켠다 (같은 안내는 한 번만 띄움)

static int eye_sock = -1;
int eye_state = EYE_OFF;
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




// 내 폴더의 파일 경로: %USERPROFILE%\.deolmi\내이름\파일
// 한글 이름 때문에 경로는 wchar_t로 다룬다
static void my_file(const wchar_t *file, wchar_t path[MAX_PATH])
{
    wchar_t name[NAME_LEN];
    const wchar_t *home = _wgetenv(L"USERPROFILE");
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
void send_eye(const char *to)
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
    if (!GetConsoleMode(out, &mode))  // 화면이 아니면 (출력을 파이프로 받을 때) 가리지 않음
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
int find_file(const wchar_t *file, wchar_t path[MAX_PATH])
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




// 카메라 프로그램을 돌릴 python. 처음 켤 때 prepare_eye가 찾거나 깔아서 채운다
static wchar_t eye_python[MAX_PATH];

// 명령 하나를 창 없이 돌리고 끝날 때까지 기다린다. 끝난 코드, 돌리지도 못하면 -1
static int run_wait(wchar_t *cmd)
{
    STARTUPINFOW si = { sizeof(si) };
    PROCESS_INFORMATION pi;
    DWORD code = (DWORD)-1;
    if (!CreateProcessW(NULL, cmd, NULL, NULL, FALSE, CREATE_NO_WINDOW, NULL, NULL, &si, &pi))
        return -1;
    WaitForSingleObject(pi.hProcess, INFINITE);
    GetExitCodeProcess(pi.hProcess, &code);
    CloseHandle(pi.hThread);
    CloseHandle(pi.hProcess);
    return (int)code;
}

// 이 python에 mediapipe(opencv 포함)가 있으면 0, python은 도는데 없으면 3, python이 아니면 그 밖의 값
// (윈도우 스토어 바로 가기 python.exe는 진짜 python이 아니라서 돌려 보고 확인한다)
static int check_python(const wchar_t *python)
{
    wchar_t cmd[2 * MAX_PATH];
    swprintf(cmd, 2 * MAX_PATH, L"\"%ls\" -c \"import importlib.util as u, sys; sys.exit(0 if u.find_spec('mediapipe') and u.find_spec('cv2') else 3)\"", python);
    return run_wait(cmd);
}

// python 찾기: 지난번에 찾아 eye\python.txt에 적어 둔 것, PATH의 python, winget으로 깐 자리 순서
// 찾으면 python에 넣고 check_python 결과(0이나 3), 못 찾으면 -1
static int pick_python(const wchar_t *saved, wchar_t python[MAX_PATH])
{
    wchar_t tries[3][MAX_PATH] = { L"", L"python", L"" };
    char line[3 * MAX_PATH] = "";
    const wchar_t *local = _wgetenv(L"LOCALAPPDATA");
    FILE *f = _wfopen(saved, L"r");
    if (f) {
        if (fgets(line, sizeof(line), f)) {
            line[strcspn(line, "\r\n")] = '\0';
            MultiByteToWideChar(CP_UTF8, 0, line, -1, tries[0], MAX_PATH);
        }
        fclose(f);
    }
    if (local)
        swprintf(tries[2], MAX_PATH, L"%ls\\Programs\\Python\\Python312\\python.exe", local);
    for (int i = 0; i < 3; i++) {
        int r;
        if (tries[i][0] && ((r = check_python(tries[i])) == 0 || r == 3)) {
            wcscpy(python, tries[i]);
            return r;
        }
    }
    return -1;
}

static void say(const char *text)
{
    EnterCriticalSection(&lock);
    print_line("%s", text);
    LeaveCriticalSection(&lock);
}

// 카메라 지킴이 준비 (따로 도는 스레드. 설치는 몇 분 걸려서 채팅을 막지 않게)
// python이 없으면 winget으로 python 3.12를 내 계정에만 깔고, mediapipe가 없으면 pip로 받는다
// 다 있으면 설치 없이 바로 넘어가고, 끝나면 카메라 지킴이를 켠다. 못 깔면 안내만 하고 다시 해 보지 않는다
static DWORD WINAPI prepare_eye(LPVOID unused)
{
    wchar_t saved[MAX_PATH], python[MAX_PATH] = L"", cmd[2 * MAX_PATH];
    char utf8[3 * MAX_PATH];
    int r;
    FILE *f;
    (void)unused;
    if (!find_file(L"eye\\deolmi_eye.py", saved))
        return 0;
    wcscpy(wcsrchr(saved, L'\\') + 1, L"python.txt");
    r = pick_python(saved, python);
    if (r < 0) {
        say("[카메라] 카메라 지킴이에 쓰는 Python이 없어서 설치합니다. 몇 분 걸립니다 (인터넷 필요)");
        wcscpy(cmd, L"winget install -e --id Python.Python.3.12 --scope user --silent --accept-package-agreements --accept-source-agreements");
        run_wait(cmd);
        r = pick_python(saved, python);
    }
    if (r == 3) {
        say("[카메라] 휴대폰과 얼굴 인식에 쓰는 MediaPipe를 설치합니다. 처음 한 번만 몇 분 걸립니다 (인터넷 필요)");
        swprintf(cmd, 2 * MAX_PATH, L"\"%ls\" -m pip install --disable-pip-version-check mediapipe==1.2.0", python);
        run_wait(cmd);
        r = check_python(python);
    }
    EnterCriticalSection(&lock);
    if (r == 0) {
        WideCharToMultiByte(CP_UTF8, 0, python, -1, utf8, sizeof(utf8), NULL, NULL);
        if ((f = _wfopen(saved, L"w"))) {   // 다음에 켤 때 먼저 볼 자리
            fprintf(f, "%s\n", utf8);
            fclose(f);
        }
        wcscpy(eye_python, python);
        start_eye();
    } else if (r == 3)
        print_line("[!] MediaPipe를 설치하지 못해 카메라 지킴이를 켤 수 없습니다. 인터넷 연결을 확인하고 덜미를 다시 켜세요");
    else
        print_line("[!] Python을 설치하지 못해 카메라 지킴이를 켤 수 없습니다. 인터넷 연결을 확인하고 덜미를 다시 켜세요 (python.org에서 직접 깔아도 됩니다)");
    LeaveCriticalSection(&lock);
    return 0;
}




// 카메라 프로그램 켜기. 받을 UDP 포트를 127.0.0.1에 열고 그 번호와 얼굴 파일 위치를 넘긴다
// 얼굴 파일이 없으면 카메라 프로그램이 켜자마자 얼굴을 등록한다. python을 아직 못 찾았으면 준비부터 한다
void start_eye(void)
{
    struct sockaddr_in addr = {0};
    int len = sizeof(addr);
    wchar_t cmd[4 * MAX_PATH], script[MAX_PATH], face[MAX_PATH];
    STARTUPINFOW si = { sizeof(si) };
    PROCESS_INFORMATION pi;
    JOBOBJECT_EXTENDED_LIMIT_INFORMATION limit = {0};
    eye_retry_at = 0;
    if (!find_file(L"eye\\deolmi_eye.py", script)) {
        print_line("[카메라] eye\\deolmi_eye.py를 찾지 못해 카메라 지킴이를 켤 수 없습니다 (deolmi 폴더째 받았는지 확인)");
        return;
    }
    if (!eye_python[0]) {
        CloseHandle(CreateThread(NULL, 0, prepare_eye, NULL, 0, NULL));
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
    swprintf(cmd, 4 * MAX_PATH, L"\"%ls\" \"%ls\" %u \"%ls\"", eye_python, script, ntohs(addr.sin_port), face);
    eye_job = CreateJobObjectW(NULL, NULL);   // 덜미가 꺼지면 카메라 프로그램도 같이 꺼지게
    limit.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
    SetInformationJobObject(eye_job, JobObjectExtendedLimitInformation, &limit, sizeof(limit));
    if (!CreateProcessW(NULL, cmd, NULL, NULL, FALSE, CREATE_NO_WINDOW | CREATE_SUSPENDED, NULL, NULL, &si, &pi)) {
        eye_note("카메라 프로그램을 켜지 못했습니다 (10초마다 다시 해 봅니다)");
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
void register_face(void)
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
        eye_note("카메라 프로그램이 멈췄습니다 (10초마다 다시 켜 봅니다, 계속 안 되면 덜미를 다시 켜세요)");
        stop_eye();
    } else if (eye_sock < 0 && eye_retry_at && GetTickCount64() >= eye_retry_at)
        start_eye();
}




// 다른 사람의 지킴이 상태
void on_eye(const struct packet *p)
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




// 받기: 방장은 접속 대기 소켓과 참가자들, 참가자는 방장 소켓, 그리고 카메라 프로그램을 1초씩 기다린다
DWORD WINAPI network_loop(LPVOID unused)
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
                    accept_client();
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
