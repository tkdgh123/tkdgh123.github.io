# 덜미 전체 시나리오 테스트: 방장 H와 참가자들을 실제 deolmi.exe로 띄우고 키보드 입력 대신 파이프로 명령을 넣는다
# 입장 → 암호화 대화 → 1:1 → 합의 잠금(/lock, /open, /approve) → 방장 변조 시연(/tamper)
# → 카메라 지킴이 상시 켜짐(가짜 카메라: 휴대폰, 가려짐, 자리 비움, 다른 사람) → 카메라 프로그램이 멈추면 다시 켜짐
# → 얼굴 저절로 등록·다시 등록(/face) → 퇴장 → 이름 겹침
# 실행: deolmi 폴더에서 python tests\e2e.py  (deolmi.exe가 먼저 빌드돼 있어야 함)
import os, re, shutil, subprocess, sys, tempfile, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
EXE = os.path.join(HERE, "..", "deolmi.exe")
FAKE_EYE = f'"{sys.executable}" "{os.path.join(HERE, "fake_eye.py")}"'   # 진짜 카메라 대신
fails = 0


class Peer:
    def __init__(self, name, host=False, eye="quiet"):
        self.name, self.lines = name, []
        self.home = tempfile.mkdtemp(prefix="deolmi-" + name + "-")   # 얼굴 파일 둘 곳, 끝나면 지움
        env = dict(os.environ, DEOLMI_HOME=self.home, DEOLMI_EYE=FAKE_EYE, FAKE_EYE=eye)
        args = [EXE, name, "--host"] if host else [EXE, name, "127.0.0.1"]
        self.p = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=env)
        threading.Thread(target=self._read, daemon=True).start()

    def _read(self):
        for raw in self.p.stdout:
            self.lines.append(raw.decode("utf-8", "replace").rstrip("\r\n"))

    def say(self, text):
        self.p.stdin.write((text + "\n").encode("utf-8"))
        self.p.stdin.flush()

    def wait(self, pattern, timeout=6.0):
        """지금까지 + 앞으로 timeout초 안에 pattern이 든 줄이 나오면 그 줄"""
        end = time.time() + timeout
        while time.time() < end:
            for line in list(self.lines):
                if re.search(pattern, line):
                    return line
            time.sleep(0.05)
        return None

    def has(self, pattern):
        return any(re.search(pattern, line) for line in list(self.lines))

    def count(self, pattern):
        return sum(1 for line in list(self.lines) if re.search(pattern, line))

    def quit(self):
        try:
            self.say("/quit")
            self.p.wait(3)
        except Exception:
            self.p.kill()
            self.p.wait()
        time.sleep(0.3)   # 가짜 카메라도 꺼진 뒤에
        shutil.rmtree(self.home, ignore_errors=True)


def check(ok, what):
    global fails
    print(("[ok]   " if ok else "[FAIL] ") + what)
    if not ok:
        fails += 1


def main():
    H = Peer("H", host=True)
    time.sleep(0.5)
    A = Peer("A")
    peers = [H, A]
    try:
        check(H.wait(r"^\[알림\] A 입장$") is not None, "A가 들어오면 방장 H 화면에 입장 알림")
        B = Peer("B")
        C = Peer("C", eye="crash")
        peers += [B, C]
        check(A.wait(r"^\[알림\] C 입장$") is not None, "먼저 온 A는 B, C의 입장 알림을 받음")

        # 카메라 지킴이는 들어가자마자 켜져 있다
        check(A.wait(r"\[카메라\] 켜졌습니다") is not None, "A: 들어가자마자 카메라 지킴이가 켜짐")
        check(H.wait(r"\[카메라\] A가 카메라 지킴이를 켰습니다") is not None, "H에게 A가 켰다고 알림")
        check(A.wait(r"\[카메라\] H가 카메라 지킴이를 켰습니다") is not None, "먼저 있던 방장 H의 카메라 상태도 A가 받음")
        check(A.wait(r"\[얼굴\] 카메라를 2초 동안 바라보세요. 얼굴을 저절로 등록합니다") is not None, "A: 등록한 얼굴이 없으면 들어가자마자 등록 안내")
        check(A.wait(r"\[얼굴\] 등록했습니다") is not None, "A: /face 없이 얼굴이 저절로 등록됨")
        time.sleep(0.5)

        # 암호화 대화
        A.say("안녕 모두")
        check(all(p.wait(r"^\[A\] 안녕 모두$") for p in (H, B, C)), "A의 전체 글이 H, B, C에게 풀려서 보임")
        H.say("방장도 인사")
        check(A.wait(r"^\[H\] 방장도 인사$") and B.wait(r"^\[H\] 방장도 인사$"), "방장 H의 글도 보임")
        B.say("/dm A")
        B.say("비밀 이야기")
        check(A.wait(r"^\[B -> 나\] 비밀 이야기$") is not None, "B의 1:1 글은 A에게")
        time.sleep(0.5)
        check(not H.has("비밀 이야기") and not C.has("비밀 이야기"), "1:1 글은 방장 H와 C 화면에 없음")
        B.say("/all")

        # 합의 잠금: A가 잠그면 H, B, C가 조각을 하나씩, 셋이 다 모여야 열림
        A.say("/lock 계약서 비밀번호는 4321")
        check(A.wait(r"\[잠금\] 1번 잠금 메시지를 보냈습니다. 조각 3개") is not None, "A: 조각 3개를 나눠 줌")
        check(all(p.wait(r"\[잠금\] A의 잠금 메시지 1번이 왔습니다. 조각 3개") for p in (H, B, C)), "H, B, C가 잠금 메시지와 조각을 받음")
        check(not any(p.has("4321") for p in (H, B, C)), "잠금 메시지는 받자마자는 안 보임")
        B.say("/open A 1")
        check(B.wait(r"\[잠금\] 조각 1/3 확보") is not None, "B: 내 조각 1/3")
        check(H.wait(r"\[잠금\] B가 A의 잠금 메시지 1번을 열려고 합니다") and C.wait(r"B가 A의 잠금 메시지 1번을 열려고"), "H, C에게 승인 요청")
        H.say("/approve A 1")
        check(B.wait(r"\[잠금\] H의 조각을 받았습니다 \(2/3\)") is not None, "H가 승인하면 2/3")
        time.sleep(0.5)
        check(not B.has("4321"), "조각이 다 모이기 전에는 안 열림")
        C.say("/approve A 1")
        check(B.wait(r"^\[A의 잠금 1번\] 계약서 비밀번호는 4321$") is not None, "C까지 승인하면 B 화면에서 열림")
        time.sleep(0.5)
        check(not H.has("4321") and not C.has("4321"), "조각을 준 H, C 화면에는 안 보임")
        H.say("/approve A 1")
        check(H.wait(r"열어 달라는 사람이 없습니다") is not None, "요청 없이 /approve 하면 안내")

        # 방장 변조 시연: 바뀐 암호문은 버리고, 다음 글부터는 다시 받음
        H.say("/tamper B")
        A.say("바뀔 글")
        check(B.wait(r"\[!\] 변조 감지: A의 \d+번 메시지") is not None, "B: 방장이 1바이트 바꾸면 변조 감지")
        check(not B.has(r"^\[A\] 바뀔 글$"), "바뀐 글은 안 보임")
        A.say("다음 글")
        check(B.wait(r"^\[A\] 다음 글$") is not None, "그다음 글은 다시 받음")
        check(B.has(r"\[!\] A의 \d+번 메시지가 오지 않았습니다"), "버린 번호는 빠졌다고 알림")

        # 카메라 프로그램이 멈추면 다시 켠다 (C는 2초마다 꺼지는 가짜 카메라)
        check(C.wait(r"\[카메라\] 카메라 프로그램이 멈췄습니다", 10) is not None, "C: 카메라 프로그램이 멈추면 알림")
        check(A.wait(r"\[카메라\] C의 카메라 지킴이가 꺼졌습니다", 10) is not None, "A에게 C의 카메라가 꺼졌다고 알림")
        check(wait_count(C, r"\[카메라\] 켜졌습니다", 2, 15), "10초 뒤에 C의 카메라 지킴이가 다시 켜짐")
        check(C.count(r"\[카메라\] 카메라 프로그램이 멈췄습니다") >= 1, "멈춤 안내가 뜸")

        # 휴대폰, 가려짐, 자리 비움, 다른 사람 (D는 순서대로 바뀌는 가짜 카메라)
        D = Peer("D", eye="story")
        peers.append(D)
        check(D.wait(r"\[카메라\] 화면 앞에 휴대폰이 보여 글을 가렸습니다", 8) is not None, "D: 휴대폰이 보이면 글을 가림")
        check(A.wait(r"\[덜미\] D 화면 앞에 휴대폰이 보입니다") and H.wait(r"\[덜미\] D 화면 앞에 휴대폰이 보입니다"), "A, H에게 D 화면 앞 휴대폰 알림")
        check(A.wait(r"\[카메라\] D의 화면이 다시 보입니다") is not None, "휴대폰을 내리면 다시 보인다고 알림")
        check(A.wait(r"\[덜미\] D의 카메라가 가려졌습니다", 8) is not None, "카메라를 가리면 알림")
        check(D.wait(r"\[카메라\] 등록한 얼굴이 보이지 않아 글을 가렸습니다", 8) is not None, "D: 등록한 얼굴이 안 보이면 글을 가림")
        check(B.wait(r"\[카메라\] D가 자리를 비웠습니다") is not None, "B에게 D 자리 비움 알림")
        check(D.wait(r"\[카메라\] 등록하지 않은 사람만 보여 글을 가렸습니다", 8) is not None, "D: 다른 사람만 보이면 글을 가림")
        check(H.wait(r"\[덜미\] D 자리에 다른 사람이 있습니다") is not None, "H에게 D 자리에 다른 사람 알림")
        time.sleep(2.5)
        B.say("/who")
        check(B.wait(r"D\(카메라 켬\)") is not None, "B의 /who에 D(카메라 켬)")

        # 얼굴 다시 등록
        n = D.count(r"\[얼굴\] 등록했습니다")
        D.say("/face")
        check(D.wait(r"\[얼굴\] 카메라를 2초 동안 바라보세요. 얼굴을 등록합니다 ") and wait_count(D, r"\[얼굴\] 등록했습니다", n + 1, 6), "/face 하면 얼굴 다시 등록")

        # 퇴장, 이름 겹침
        B.quit()
        check(A.wait(r"^\[알림\] B 퇴장$") and H.wait(r"^\[알림\] B 퇴장$"), "B가 나가면 퇴장 알림")
        A.say("B가 나간 뒤")
        check(D.wait(r"^\[A\] B가 나간 뒤$") is not None, "나간 뒤에도 남은 사람끼리 대화")
        A2 = Peer("A")
        peers.append(A2)
        check(A2.wait(r"이름 사용 중이거나 쓸 수 없음: A") is not None, "이미 있는 이름으로는 못 들어옴")
    finally:
        for p in peers:
            p.quit()
    print("e2e: 실패 %d개" % fails)
    sys.exit(1 if fails else 0)


def wait_count(peer, pattern, n, timeout):
    end = time.time() + timeout
    while time.time() < end:
        if peer.count(pattern) >= n:
            return True
        time.sleep(0.1)
    return False


if __name__ == "__main__":
    main()
