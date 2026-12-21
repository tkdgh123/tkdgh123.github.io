# 시험용 서버. 기본 python -m http.server는 대기 줄이 5칸이라 여러 판을 한꺼번에 돌리면 연결을 거절한다.
# 돌리기: 창업실 폴더에서 python hand/test/serve.py  (http://127.0.0.1:8766/hand/)
import functools, http.server, os, sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
ROOT = os.path.join(os.path.dirname(__file__), "..", "..")


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


Server(("127.0.0.1", PORT), functools.partial(Quiet, directory=ROOT)).serve_forever()
