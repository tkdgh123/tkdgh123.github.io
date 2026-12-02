# 혼자 테스트: 내 창 하나 + 봇들(실제 deolmi.exe를 파이프로 조종)
# 봇은 진짜 덜미와 똑같이 암호화해서 주고받는다. 카메라는 가짜(fake_eye.py)라 내 카메라와 안 겹친다
# 채팅에 쓰는 말로 봇을 부린다: 도움, 잠가, 열어, 카메라, 변조, 나가, 들어와
# 실행: deolmi 폴더의 "혼자 테스트.bat" 더블클릭 (또는 python tests\bots.py)
import os, re, shutil, socket, subprocess, sys, tempfile, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
EXE = os.path.join(HERE, "..", "deolmi.exe")
FAKE_EYE = f'"{sys.executable}" "{os.path.join(HERE, "fake_eye.py")}"'
HELP = ("봇한테 시킬 수 있는 말: 잠가(봇민지가 잠금 메시지 보냄, 카드의 열기 요청 단추로 열기), 열어(봇도윤이 봇민지 잠금을 열려고 함, 내가 승인 단추를 눌러야 열림), "
        "카메라(봇서연이 들어와 휴대폰, 가림, 자리 비움, 다른 사람 장면을 보여 줌), "
        "변조(방장 봇이 나한테 가는 글을 바꿈), 나가, 들어와. 그 밖의 글에는 봇민지가 답해요. 봇한테 /dm 하면 그 봇이 1:1로 답해요")
log_lock = threading.Lock()


def log(text):
    with log_lock:
        print(text, flush=True)


def later(seconds, fn, *args):
    threading.Timer(seconds, fn, args).start()


class Bot:
    def __init__(self, name, port, host=False, eye="quiet"):
        self.name, self.home, self.stdin_lock = name, tempfile.mkdtemp(prefix="deolmi-bot-"), threading.Lock()
        env = dict(os.environ, DEOLMI_HOME=self.home, DEOLMI_EYE=FAKE_EYE, FAKE_EYE=eye)
        args = [EXE, name, "--host", str(port)] if host else [EXE, name, "127.0.0.1", str(port)]
        self.p = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=env)
        threading.Thread(target=self._read, daemon=True).start()

    def _read(self):
        for raw in self.p.stdout:
            line = raw.decode("utf-8", "replace").rstrip("\r\n")
            log(f"  {self.name} 화면 | {line}")
            try:
                react(self, line)
            except Exception as e:
                log(f"  (봇 오류: {e})")

    def type(self, *lines):
        if self.p.poll() is not None:
            return
        with self.stdin_lock:
            self.p.stdin.write("".join(l + "\n" for l in lines).encode("utf-8"))
            self.p.stdin.flush()

    def dm(self, to, text):
        self.type(f"/dm {to}", text, "/all")

    def quit(self):
        try:
            self.type("/quit")
            self.p.wait(3)
        except Exception:
            self.p.kill()
        time.sleep(0.3)   # 가짜 카메라도 꺼진 뒤에
        shutil.rmtree(self.home, ignore_errors=True)


bots = {}        # 이름 -> Bot
user = ""
port = 9000
user_is_host = True
last_lock = ""  # 봇민지가 보낸 마지막 잠금 번호
alerts = {}      # 같은 경고를 5초에 한 번만 말하려고


def alive(name):
    return name in bots and bots[name].p.poll() is None


def react(bot, line):
    me = bot.name
    # 내 전체 글
    m = re.match(rf"^\[{re.escape(user)}\] (.*)$", line)
    if m:
        if me == "봇민지":
            on_user_message(m.group(1))
        return
    # 나한테 1:1
    m = re.match(rf"^\[{re.escape(user)} -> 나\] (.*)$", line)
    if m:
        later(0.5, bot.dm, user, f"1:1로 받았어요: {m.group(1)}")
        return
    # 잠금 메시지가 옴: 내가 보낸 건 받았다고 말하고, 봇민지 것은 번호를 기억 (열어 할 때 씀)
    m = re.search(r"\(열려면 /open (\S+) (\d+)\)$", line)
    if m and m.group(1) == user and me == "봇민지":
        later(0.5, bot.type, f"{user}의 잠금 {m.group(2)}번 받았어요. 조각만 있고 내용은 안 보여요")
    if m and m.group(1) == "봇민지" and me == "봇도윤":
        global last_lock
        last_lock = m.group(2)
    if m:
        return
    # 누가 잠금을 열려고 함: 바로 승인
    m = re.search(r"^\[잠금\] (.+?)의 잠금 메시지 \d+번을 열려고 합니다\. 허락하려면 /approve (\S+) (\d+)$", line)
    if m:
        later(1.0, bot.type, f"/approve {m.group(2)} {m.group(3)}")
        later(1.3, bot.type, f"{m.group(2)}의 {m.group(3)}번 잠금을 여는 데 내 조각을 줬어요")
        return
    # 봇이 잠금을 보냄
    m = re.search(r"^\[잠금\] (\d+)번 잠금 메시지를 보냈습니다", line)
    if m:
        later(0.5, bot.type, f"{m.group(1)}번 잠금 메시지를 보냈어요. /open {me} {m.group(1)} 해 보세요. 다른 봇은 저절로 승인해요")
        return
    # 봇도윤이 잠금을 열려고 함
    m = re.search(r"^\[잠금\] 조각 1/\d+ 확보\. (.*)의 승인이 필요합니다$", line)
    if m and user in m.group(1).split(", "):
        later(0.5, bot.type, f"봇민지의 잠금 {last_lock}번을 열려고 해요. {user} 조각이 있어야 열려요. /approve 봇민지 {last_lock} 해 주세요")
        return
    # 잠금이 열림: 내용은 1:1로만 알려 줌
    m = re.match(r"^\[(\S+)의 잠금 (\d+)번\] (.*)$", line)
    if m:
        later(0.5, bot.dm, user, f"{m.group(1)}의 잠금 {m.group(2)}번이 열렸어요. 내용: {m.group(3)}")
        return
    # 변조 감지
    m = re.search(r"^\[!\] 변조 감지: (\S+)의 (\d+)번 메시지", line)
    if m:
        later(0.5, bot.type, f"방금 {m.group(1)}의 {m.group(2)}번 메시지가 중간에 바뀌어서 버렸어요 (변조 감지)")
        return
    # 내 카메라 경고가 봇한테도 왔는지
    if me == "봇민지" and line.startswith(("[덜미]", "[카메라]")) and user in line and "(" in line and "가려졌습니다" in line:
        key = line.split("(")[0]
        if time.time() - alerts.get(key, 0) > 5:
            alerts[key] = time.time()
            later(0.3, bot.type, f"내 화면에 이렇게 떴어요: {key.strip()}")


def on_user_message(text):
    minji = bots["봇민지"]
    if "도움" in text:
        minji.type(HELP)
    elif "잠가" in text:
        minji.type("/lock 봇민지가 잠근 비밀번호는 4321")
    elif "열어" in text:
        if last_lock and alive("봇도윤"):
            bots["봇도윤"].type(f"/open 봇민지 {last_lock}")
        else:
            minji.type("먼저 잠가 라고 써 주세요 (봇도윤이 나가 있으면 들어와 도)")
    elif "카메라" in text:
        if alive("봇서연"):
            minji.type("봇서연이 이미 보여 주는 중이에요")
            return
        minji.type("봇서연이 들어와서 휴대폰, 카메라 가림, 자리 비움, 다른 사람을 2초씩 차례로 보여 주고 나가요")
        bots["봇서연"] = Bot("봇서연", port, eye="story")
        later(24, lambda: alive("봇서연") and bots["봇서연"].quit())
    elif "변조" in text:
        if user_is_host:
            minji.type(f"방장이 {user}라서 직접 해 보세요: /tamper 봇민지 하고 아무 글이나 쓰면 제가 변조를 잡아요")
        else:
            bots["봇방장"].type(f"/tamper {user}")
            later(0.5, minji.type, "이 글은 방장 봇이 중간에서 1바이트 바꿔요")
            later(1.5, minji.type, "이 글은 멀쩡하게 가요")
    elif "나가" in text:
        if alive("봇도윤"):
            bots["봇도윤"].quit()
        else:
            minji.type("봇도윤은 이미 나갔어요")
    elif "들어와" in text:
        if alive("봇도윤"):
            minji.type("봇도윤은 이미 있어요")
        else:
            bots["봇도윤"] = Bot("봇도윤", port)
            later(1.5, bots["봇도윤"].type, "봇도윤 다시 왔어요")
    else:
        minji.type(f"잘 받았어요: {text}")


def port_free(p):
    s = socket.socket()
    try:
        s.bind(("0.0.0.0", p))
        return True
    except OSError:
        return False
    finally:
        s.close()


def wait_listening(proc, p):
    for _ in range(100):
        if proc.poll() is not None:
            return False
        if not port_free(p):
            return True
        time.sleep(0.1)
    return False


def main():
    global user, port, user_is_host
    if not os.path.exists(EXE):
        log("deolmi.exe가 없어요. 먼저 빌드하세요 (Visual Studio에서 빌드하거나 tests\\run.bat)")
        return 1
    user = input("내 이름 (그냥 엔터면 창식): ").strip() or "창식"
    user_is_host = (input("1. 내가 방장  2. 봇이 방장 (그냥 엔터면 1): ").strip() or "1") != "2"
    while not port_free(port):
        port += 1
    log(f"\n포트 {port}에 방을 엽니다. 이 창은 봇들 화면 기록이에요. 내 덜미 창을 닫으면 봇도 같이 나가요\n")

    if user_is_host:
        mine = subprocess.Popen([EXE, user, "--host", str(port), "--ui"], creationflags=subprocess.CREATE_NEW_CONSOLE)
        if not wait_listening(mine, port):
            log("내 덜미 창이 방을 열지 못했어요")
            return 1
    else:
        bots["봇방장"] = Bot("봇방장", port, host=True)
        if not wait_listening(bots["봇방장"].p, port):
            log("봇방장이 방을 열지 못했어요")
            return 1
        mine = subprocess.Popen([EXE, user, "127.0.0.1", str(port), "--ui"], creationflags=subprocess.CREATE_NEW_CONSOLE)
    time.sleep(1.0)
    bots["봇민지"] = Bot("봇민지", port)
    bots["봇도윤"] = Bot("봇도윤", port)
    later(2.0, bots["봇민지"].type, "안녕하세요, 봇민지예요. 도움 이라고 쓰면 봇한테 시킬 수 있는 걸 알려 줘요")
    later(2.5, bots["봇도윤"].type, "봇도윤도 왔어요")
    try:
        mine.wait()
    except KeyboardInterrupt:
        pass
    for b in list(bots.values()):
        b.quit()
    log("끝났어요")
    return 0


if __name__ == "__main__":
    sys.exit(main())
