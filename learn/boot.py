# 공부 칸의 돌려 보기 칸(run.js)이 브라우저 안 Python을 켠 뒤 한 번 돌리는 준비 코드.
# 책상 위 Python과 다른 점 두 가지를 메운다.
#   1. 브라우저는 코드가 쉬는 틈에만 화면을 그린다. 그래서 clock.tick, time.sleep이 진짜로 쉬게 바꾼다.
#   2. 끝나지 않는 반복문은 탭을 얼린다. 그래서 쉬는 줄 없이 너무 오래 돌면 멈춘다.
import asyncio
import importlib.util
import sys
import time

from pyodide.ffi import run_sync

NAME = "내 코드"      # 오류가 났을 때 파일 이름 자리에 보이는 이름
LIMIT = 5             # 쉬는 줄 없이 이만큼(초) 넘게 돌면 멈춘다
CHECK_EVERY = 2000    # 시계는 이만큼 줄을 실행할 때마다 한 번 본다

lines = 0
since = 0.0           # 마지막으로 쉰 때
stop = False          # 강제로 멈추기를 눌렀는지


def rest(seconds):
    """seconds만큼 쉬면서 브라우저가 화면을 그리게 둔다."""
    global since
    if stop:
        raise KeyboardInterrupt
    run_sync(asyncio.sleep(seconds))
    if stop:
        raise KeyboardInterrupt
    since = time.monotonic()


def watch(frame, event, arg):
    """내 코드의 줄을 세다가 쉬지 않고 LIMIT초를 넘기면 멈춘다."""
    global lines
    if frame.f_code.co_filename != NAME:
        return None
    lines += 1
    if lines % CHECK_EVERY == 0 and time.monotonic() - since > LIMIT:
        raise TimeoutError(f"{LIMIT}초 넘게 쉬지 않고 돌아서 멈췄어요. 끝나지 않는 반복문이 있는지 보세요.")
    return watch


def patch_pygame():
    import pygame

    RealClock = pygame.time.Clock

    class Clock:
        """pygame.time.Clock과 같은데 tick이 브라우저에 그릴 틈을 준다."""

        def __init__(self):
            self.real = RealClock()
            self.last = time.perf_counter()

        def tick(self, framerate=0):
            wait = 1 / framerate - (time.perf_counter() - self.last) if framerate else 0
            rest(max(0, wait))
            self.last = time.perf_counter()
            return self.real.tick()

        def __getattr__(self, name):
            return getattr(self.real, name)

    pygame.time.Clock = Clock
    pygame.time.wait = pygame.time.delay = lambda ms: rest(ms / 1000)


def before_run():
    """돌리기를 누를 때마다 run.js가 부른다."""
    global lines, since, stop
    lines, since, stop = 0, time.monotonic(), False
    if "pygame" not in sys.modules and importlib.util.find_spec("pygame"):
        patch_pygame()
    sys.settrace(watch)


def after_run():
    sys.settrace(None)


def close_window():
    """창 닫기 단추. 게임 창의 X 단추를 누른 것처럼 QUIT 일을 넣는다."""
    pygame = sys.modules.get("pygame")
    if pygame and pygame.get_init():
        pygame.event.post(pygame.event.Event(pygame.QUIT))


def force_stop():
    global stop
    stop = True


time.sleep = rest
