# 가짜 카메라 지킴이 (e2e 테스트용): 진짜 카메라 대신 정해진 단어를 보낸다. 환경 변수 FAKE_EYE로 고른다
#   quiet(기본): ready → clear (계속)
#   story: ready → 휴대폰 → 없음 → 가려짐 → 없음 → 자리 비움 → 없음 → 다른 사람 → 없음 (각 2초, 마지막은 계속)
#   crash: ready 2초 뒤 꺼짐 (덜미가 다시 켜는지 보려고)
# 진짜처럼: 얼굴파일이 없으면 켜자마자 등록해서 saved, 덜미가 "register"를 보내도 saved (crash는 등록 안 함)
import os, socket, sys, time

port = int(sys.argv[1])
sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
face_file = sys.argv[2]
register = not os.path.exists(face_file) and os.environ.get("FAKE_EYE") != "crash"
mode = os.environ.get("FAKE_EYE", "quiet")
if mode == "story":
    steps = [("ready", 2), ("phone", 2), ("clear", 2), ("dark", 2), ("clear", 2), ("away", 2), ("clear", 2), ("stranger", 2), ("clear", 600)]
elif mode == "crash":
    steps = [("ready", 2)]
else:
    steps = [("ready", 1), ("clear", 600)]
began = time.monotonic()
for word, seconds in steps:
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        sock.sendto(word.encode(), ("127.0.0.1", port))
        sock.setblocking(False)
        try:
            register |= sock.recv(16) == b"register"
        except OSError:
            pass
        if register and time.monotonic() - began >= 1:   # 진짜처럼 켜진 뒤 조금 있다가
            open(face_file, "wb").write(bytes(512))
            sock.sendto(b"saved", ("127.0.0.1", port))
            register = False
        time.sleep(0.5)
