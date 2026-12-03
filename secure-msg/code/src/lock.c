// 김민서: N인 합의 잠금 (/lock, /open, /approve)
#include "deolmi.h"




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
    int           opening;            // 내가 열려고 조각을 모으는 중
    char          askers[MAX_SHARES][NAME_LEN];   // 열어 달라고 한 사람들 (여럿이 동시에 요청할 수 있음)
    int           asker_count;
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
void send_lock(const char *msg)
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
void on_lock(const struct member *m, const unsigned char *body, long len)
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
void open_lock(const char *args)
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
    k->opening = 1;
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
void on_open_request(const struct member *m, const unsigned char *body, long len)
{
    char owner[NAME_LEN];
    struct lock *k;
    if (len != NAME_LEN + 4)
        return;
    memcpy(owner, body, NAME_LEN);
    owner[NAME_LEN - 1] = '\0';
    if (!(k = find_lock(owner, bytes_to_id(body + NAME_LEN))))
        return;
    for (int i = 0; i < k->asker_count; i++)
        if (strcmp(k->askers[i], m->name) == 0)
            return;                   // 이미 요청한 사람
    if (k->asker_count == MAX_SHARES)
        return;
    strcpy(k->askers[k->asker_count++], m->name);
    print_line("[잠금] %s%s %s의 잠금 메시지 %u번을 열려고 합니다. 허락하려면 /approve %s %u %s",
               m->name, I_GA(m->name), k->owner, k->id, k->owner, k->id, m->name);
}




// /approve 보낸사람 번호 [요청한사람]: 열어 달라고 한 사람한테 내 조각을 보낸다
// 요청한 사람이 한 명뿐이면 이름을 빼도 된다
void approve_lock(const char *args)
{
    char owner[NAME_LEN + 1], asker[NAME_LEN + 1] = "";
    unsigned int id;
    unsigned char body[NAME_LEN + 4 + 1 + KEY_LEN] = {0};
    struct lock *k;
    int m = -1, a;
    if (sscanf(args, "%16s %u %16s", owner, &id, asker) < 2 || !(k = find_lock(owner, id))) {
        print_line("[잠금] 그런 잠금 메시지가 없습니다 (쓰는 법: /approve 보낸사람 번호 요청한사람)");
        return;
    }
    for (a = 0; a < k->asker_count; a++)
        if (asker[0] ? strcmp(k->askers[a], asker) == 0 : k->asker_count == 1)
            break;
    if (a == k->asker_count || (m = find_member(k->askers[a])) < 0) {
        print_line(k->asker_count > 1 && !asker[0] ? "[잠금] 요청한 사람이 여럿입니다. 누구에게 줄지 이름도 쓰세요 (/approve 보낸사람 번호 요청한사람)"
                                                    : "[잠금] 이 잠금 메시지를 열어 달라는 사람이 없습니다");
        return;
    }
    strcpy((char *)body, k->owner);
    id_to_bytes(k->id, body + NAME_LEN);
    body[NAME_LEN + 4] = (unsigned char)k->my_index;
    memcpy(body + NAME_LEN + 5, k->my_share, KEY_LEN);
    send_to(&members[m], TYPE_SHARE, body, sizeof(body));
    sodium_memzero(body, sizeof(body));
    print_line("[잠금] %s에게 내 조각을 보냈습니다", k->askers[a]);
    memmove(k->askers[a], k->askers[a + 1], (size_t)(--k->asker_count - a) * NAME_LEN);   // 준 사람은 목록에서 뺀다
}




// 조각을 받음. 다 모이면 연다
void on_share(const struct member *m, const unsigned char *body, long len)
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
    if (!k || !k->opening || index >= k->n || strcmp(k->holders[index], m->name) != 0)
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
    k->opening = 0;
    if (rc != LOCK2_OK) {
        print_line("[잠금] %s", lock_error(rc));
        return;
    }
    remove_control_chars((char *)out);
    print_line("[잠금] 조각 %d/%d 모두 모여 키를 복원했습니다 (모은 조각은 지웠습니다)", k->n, k->n);
    print_line("[%s의 잠금 %u번] %s", k->owner, k->id, out);
    sodium_memzero(out, sizeof(out));
}
