# 첫 화면의 '지난번 뒤로 바뀐 곳' 목록을 만든다.
# 최근 커밋마다 언제, 무슨 말로, 어느 폴더의 파일 몇 개를 고쳤는지 뽑아 잠금 열쇠로 암호화한다.
# 언제 무엇을 고쳤는지는 개인 기록이라, 열쇠가 있는 기기의 첫 화면(index.html)만 풀어서 읽는다.
# GitHub Actions(.github/workflows/changes.yml)가 main에 올라올 때마다 돌려 feed 가지에 둔다.
#   python .github/changes.py <내보낼 파일>      비밀번호는 환경 변수 LOCK_PASSWORD
import json, os, pathlib, subprocess, sys
from lock_sync import NOTE_TRAILER, ROOT, Site, make_key, open_note

KEEP = 400   # 목록에 담을 최근 커밋 수
DEPTH = 2    # 경로는 앞 두 마디까지만 남긴다(어느 작품인지 알 만큼)
LEDGER = {"lock/files.enc", "lock/hub.enc", "lock/list.json"}   # 잠긴 페이지를 고치면 따라 바뀌는 장부라 뺀다


def read_log(real_path, reveal):
    """새 커밋부터 [{hash, time, subject, paths, added}]. real_path: 암호문 경로(lock/f/이름.enc) → 잠기기 전 경로.
    reveal: 잠긴 작업 커밋의 암호문 꼬리말 → 진짜 설명."""
    out = subprocess.run(
        ["git", "-c", "core.quotepath=off", "log", f"-{KEEP}", "--no-merges", "--no-renames", "--name-status",
         f"--format=%x01%H%x09%ct%x09%(trailers:key={NOTE_TRAILER},valueonly,separator=)%x09%s"],
        cwd=ROOT, capture_output=True, encoding="utf-8", check=True).stdout
    log = []
    for block in out.split("\x01")[1:]:
        head, *changed = filter(None, block.split("\n"))
        commit, when, note, subject = head.split("\t", 3)
        if note:
            subject = reveal(note) or subject
        paths, added = {}, set()   # paths: 경로 앞머리 → 바뀐 파일 수, added: 새로 생긴 html
        for line in changed:
            status, path = line.split("\t", 1)
            path = real_path.get(path, path)
            if path in LEDGER or path.startswith("lock/f/"):   # lock/f/로 남은 것은 지금은 지워진 옛 암호문
                continue
            short = "/".join(path.split("/")[:DEPTH])
            paths[short] = paths.get(short, 0) + 1
            if status == "A" and path.endswith(".html"):
                added.add(path)
        log.append({"hash": commit[:10], "time": int(when), "subject": subject, "paths": paths, "added": sorted(added)})
    return log


if __name__ == "__main__":
    L = json.loads((ROOT / "lock" / "list.json").read_text(encoding="utf-8"))
    site = Site(make_key(os.environ.get("LOCK_PASSWORD", ""), L))
    def reveal(note):   # 열쇠를 바꾸기 전에 숨긴 설명은 못 풀므로 공개 첫 줄을 그대로 쓴다
        try:
            return open_note(site.key, note).split("\n")[0]
        except Exception:
            return None
    log = read_log({f"lock/f/{name}.enc": rel for rel, name in site.man.items()}, reveal)
    out = pathlib.Path(sys.argv[1])
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(site.enc("changes.enc", json.dumps(log, ensure_ascii=False, separators=(",", ":")).encode()))
    print(f"커밋 {len(log)}개")
