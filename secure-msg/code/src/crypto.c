// 전도현: 키 교환, 메시지마다 바뀌는 키(래칫), 암호화와 복호화, 변조 감지, /tamper 시연
#include "deolmi.h"




// 암호화 부분 (libsodium)
// 키 교환: 접속할 때마다 X25519 키 쌍을 새로 만들고, 공개키를 HELLO에 넣어 보낸다
//          두 사람이 각자 계산해서 방향별 시작 키(체인 키)를 똑같이 얻는다. 네트워크로 키를 보내지 않는다
// 메시지 한 통마다:
//   메시지 키 = BLAKE2b(키 = 체인 키, "msg")
//   암호문    = XChaCha20-Poly1305(메시지 키, 평문, nonce, AD = 종류 + 보낸 사람 + 받는 사람 + 번호)
//   체인 키   = BLAKE2b(키 = 체인 키, "next")   이전 키는 지운다 (래칫: 지금 키가 털려도 지난 메시지는 못 푼다)
// 암호화한 본문 = 번호 8 + nonce 24 + 암호문(평문 + 인증 태그 16)

uint8_t my_pk[KEY_LEN], my_sk[KEY_LEN];   // 이번 접속의 키 쌍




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




// 지금 방에 있는 사람들 (나는 빼고). 사람마다 공개키, 방향별 체인 키, 카메라 지킴이 상태
struct member members[MAX_PEOPLE];
int member_count;




// 새 사람: 내 키와 그 사람 공개키로 방향별 시작 키를 만든다 (공개키가 작은 쪽이 client 역할이라 내 보내기 키 = 상대 받기 키)
void add_member(const char *name, const uint8_t pk[KEY_LEN])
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




// 한 사람한테 암호화해서 보내기 (참가자는 방장한테, 방장은 바로 그 사람한테)
void send_to(struct member *m, int type, const void *text, size_t len)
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




// 방장이나 다른 사람한테서 온 패킷 (카메라 상태와 방장 알림 말고는 암호문)
void handle_incoming(const struct packet *p)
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




// 시연 (방장): 이 사람한테 가는 다음 암호문 1바이트를 바꾼다. 바꾸는 건 relay(net.c)가 한다
char tamper_next[NAME_LEN];

// /tamper 이름: 방장만 쓸 수 있다
void start_tamper(const char *name)
{
    if (!is_host)
        print_line("[시연] 방장만 할 수 있습니다");
    else if (find_client(name) < 0)
        print_line("[시연] %s%s 접속해 있지 않습니다", name, EUN(name));
    else {
        strcpy(tamper_next, name);
        print_line("[시연] %s에게 가는 다음 암호문 1바이트를 바꿉니다", tamper_next);
    }
}
