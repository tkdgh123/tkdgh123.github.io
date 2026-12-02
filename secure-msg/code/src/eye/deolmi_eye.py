# 덜미 카메라 지킴이: 노트북 카메라로 화면 앞의 휴대폰과 앉은 사람의 얼굴을 보고 덜미에게 한 단어로 알린다
# 덜미에 들어가면 덜미가 직접 켠다: python eye\deolmi_eye.py 포트 얼굴파일
# 보내는 말 (127.0.0.1로만, 0.5초마다):
#   ready 켜짐 / clear 괜찮음 / phone 휴대폰 보임 / dark 카메라 가려짐 / fail 카메라 못 엶
#   away 등록한 얼굴이 안 보임 / stranger 등록 안 한 얼굴만 보임
#   saved 얼굴 등록함 / noface 등록할 얼굴을 못 찾음 / many 비슷한 크기의 얼굴이 여러 개라 등록 못 함
# 얼굴파일이 없으면 켜자마자 얼굴을 등록한다 (가장 큰 얼굴 = 노트북 앞에 앉은 사람, 등록될 때까지 계속 다시 해 봄). 덜미가 "register"라고 보내면 (/face) 다시 등록한다
# 영상은 이 프로그램 안에서만 쓰고 저장하지도 보내지도 않는다. 얼굴은 특징 숫자 128개만 얼굴파일에 저장한다
# 필요한 것: pip install mediapipe (opencv와 numpy가 같이 깔린다)
import os
import socket
import sys
import threading
import time

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks.python import BaseOptions, vision

HERE = os.path.dirname(os.path.abspath(__file__))
PHONE_MODEL = os.path.join(HERE, "efficientdet_lite2.tflite")
FACE_FIND_MODEL = os.path.join(HERE, "face_detection_yunet_2023mar.onnx")         # 얼굴 찾기
FACE_ID_MODEL = os.path.join(HERE, "face_recognition_sface_2021dec_int8.onnx")    # 누구 얼굴인지
# 가릴 때는 빨리, 다시 보여 줄 때는 천천히
PHONE_SCORE = 0.35     # 이보다 확실하면 휴대폰으로 본다. 한 장에서만 잡혀도 바로 가린다
DARK_MEAN = 25         # 평균 밝기가 이보다 낮고
DARK_SPREAD = 10       # 밝기 차이도 이보다 작으면 (렌즈를 막으면 고르게 어둡다) 가려진 것
DARK_SECONDS = 0.3
SAME_FACE = 0.363      # 얼굴 특징이 이만큼 비슷하면 같은 사람 (OpenCV가 권하는 값)
AWAY_SECONDS = 1.0     # 등록한 얼굴이 이만큼 안 보이면 자리 비움
STRANGER_SECONDS = 0.5 # 등록 안 한 얼굴만 이만큼 보이면 다른 사람
RESTORE_SECONDS = 2.0  # 가린 뒤에는 이만큼 계속 괜찮아야 다시 보여 준다
REGISTER_SECONDS = 2.0 # 얼굴 등록할 때 보는 시간
MAX_FACES = 5          # 한 장에서 누구인지 비교할 얼굴 수 (큰 얼굴부터)
OWNER_BIGGER = 1.5     # 등록할 때 가장 큰 얼굴이 두 번째보다 이만큼 커야 앉은 사람으로 본다


def area(face):
    return face[2] * face[3]


def main():
    port, face_file = int(sys.argv[1]), sys.argv[2]
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)

    def say(word):
        sock.sendto(word.encode(), ("127.0.0.1", port))

    cam = cv2.VideoCapture(0, cv2.CAP_MSMF)
    if not cam.isOpened():
        say("fail")
        return
    # 한 장 보는 데 0.3초쯤 걸려서, 카메라 장면은 따로 계속 받아 두고 가장 새 장면만 본다 (쌓인 옛 장면을 보면 늦어진다)
    latest = [None]

    def grab():
        while True:
            ok, frame = cam.read()
            latest[0] = frame if ok else False
            if not ok:
                return
    threading.Thread(target=grab, daemon=True).start()
    phone_finder = vision.ObjectDetector.create_from_options(vision.ObjectDetectorOptions(
        base_options=BaseOptions(model_asset_path=PHONE_MODEL), running_mode=vision.RunningMode.VIDEO,
        score_threshold=PHONE_SCORE, category_allowlist=["cell phone"]))
    face_finder = cv2.FaceDetectorYN.create(FACE_FIND_MODEL, "", (320, 320), 0.8)
    face_id = cv2.FaceRecognizerSF.create(FACE_ID_MODEL, "")
    owner = np.fromfile(face_file, dtype=np.float32).reshape(1, -1) if os.path.exists(face_file) else None

    state, dark_since, said_at, bad_at = "ready", None, 0.0, 0.0
    start = time.monotonic()
    owner_at, stranger_since = start, None
    register_until = start + 1.0 + REGISTER_SECONDS if owner is None else None
    samples, many = [], 0
    say(state)
    sock.setblocking(False)            # 덜미가 보내는 "register"를 기다리지 않고 확인하려고
    while True:
        frame, latest[0] = latest[0], None
        if frame is None:
            time.sleep(0.01)
            continue
        if frame is False:
            say("fail")
            return
        now = time.monotonic()
        try:
            if sock.recv(16) == b"register":
                register_until, samples, many = now + REGISTER_SECONDS, [], 0
        except OSError:
            pass
        if now - start < 1.0:          # 켜자마자는 카메라가 밝기를 맞추는 중
            continue

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        dark = gray.mean() < DARK_MEAN and gray.std() < DARK_SPREAD
        dark_since = (dark_since or now) if dark else None
        image = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        phone = bool(phone_finder.detect_for_video(image, int((now - start) * 1000)).detections)

        face_finder.setInputSize((frame.shape[1], frame.shape[0]))
        faces = face_finder.detect(frame)[1]
        faces = [] if faces is None else sorted(faces, key=lambda f: -area(f))[:MAX_FACES]

        if register_until:             # 얼굴 등록: 가장 큰 얼굴(노트북 앞에 앉은 사람)의 특징을 모아 평균
            if len(faces) == 1 or (len(faces) > 1 and area(faces[0]) >= OWNER_BIGGER * area(faces[1])):
                samples.append(face_id.feature(face_id.alignCrop(frame, faces[0])))
            elif faces:                # 비슷한 크기가 또 있으면 누가 앉은 사람인지 몰라 그 장면은 건너뜀
                many += 1
            if now >= register_until:
                if len(samples) >= 5:
                    mean = np.mean(samples, axis=0)
                    owner = (mean / np.linalg.norm(mean)).astype(np.float32)
                    owner.tofile(face_file)
                    owner_at, stranger_since = now, None
                    say("saved")
                else:
                    say("many" if many > len(samples) else "noface")
                # 아직 등록한 얼굴이 없으면 곧바로 다시 해 본다
                register_until, samples, many = (now + REGISTER_SECONDS if owner is None else None), [], 0
        elif owner is not None:        # 보이는 얼굴 가운데 등록한 얼굴이 하나라도 있으면 괜찮음 (다른 사람이 같이 보여도)
            mine = any(face_id.match(owner, face_id.feature(face_id.alignCrop(frame, f)), cv2.FaceRecognizerSF_FR_COSINE) >= SAME_FACE
                       for f in faces)
            if mine:
                owner_at = now
            stranger_since = (stranger_since or now) if faces and not mine else None

        bad = None
        if dark_since and now - dark_since >= DARK_SECONDS:
            bad = "dark"
        elif phone:
            bad = "phone"
        elif owner is not None and not register_until and stranger_since and now - stranger_since >= STRANGER_SECONDS:
            bad = "stranger"
        elif owner is not None and not register_until and now - owner_at >= AWAY_SECONDS:
            bad = "away"
        if bad:
            new, bad_at = bad, now
        elif state in ("ready", "clear") or now - bad_at >= RESTORE_SECONDS:
            new = "clear"
        else:
            new = state                # 가린 채로 조금 더 지켜본다
        if new != state or now - said_at >= 0.5:
            state, said_at = new, now
            say(state)


if __name__ == "__main__":
    main()
