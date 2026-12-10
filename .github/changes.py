# 첫 화면의 '지난번 뒤로 바뀐 곳' 목록을 만든다.
# 최근 커밋마다 언제, 무슨 말로, 어느 폴더의 파일 몇 개를 고쳤는지 뽑아 두 가지로 내보낸다.
#   changes.enc   모든 커밋. 잠긴 작업의 진짜 설명까지 풀어 넣고 잠금 열쇠로 암호화한다(열쇠가 있는 기기용)
#   changes.json  공개 작품만 고친 커밋. 누구나 읽는 평문이다(열쇠가 없는 기기용)
# GitHub Actions(.github/workflows/changes.yml)가 main에 올라올 때마다 돌려 feed 가지에 둔다.
#   python .github/changes.py <내보낼 폴더>      비밀번호는 환경 변수 LOCK_PASSWORD
import json, os, pathlib, subprocess, sys
from lock_sync import NOTE_TRAILER, ROOT, Site, make_key, open_note

KEEP = 400   # 목록에 담을 최근 커밋 수
DEPTH = 2    # 경로는 앞 두 마디까지만 남긴다(어느 작품인지 알 만큼)
LEDGER = {"lock/files.enc", "lock/hub.enc", "lock/list.json"}   # 잠긴 페이지를 고치면 따라 바뀌는 장부라 뺀다


def read_log():
    """새 커밋부터 (hash, time, note, subject, [(status, path)]). note는 잠긴 작업 커밋의 암호문 꼬리말이다."""
    out = subprocess.run(
        ["git", "-c", "core.quotepath=off", "log", f"-{KEEP}", "--no-merges", "--no-renames", "--name-status",
         f"--format=%x01%H%x09%ct%x09%(trailers:key={NOTE_TRAILER},valueonly,separator=)%x09%s"],
        cwd=ROOT, capture_output=True, encoding="utf-8", check=True).stdout
    for block in out.split("\x01")[1:]:
        head, *changed = filter(None, block.split("\n"))
        commit, when, note, subject = head.split("\t", 3)
        yield commit, int(when), note, subject, [line.split("\t", 1) for line in changed]


def entry(commit, when, subject, changed):
    """커밋 하나를 목록 한 칸으로: {hash, time, subject, paths: 경로 앞머리마다 바뀐 파일 수, added: 새로 생긴 html}"""
    paths, added = {}, set()
    for status, path in changed:
        if path in LEDGER or path.startswith("lock/f/"):   # lock/f/로 남은 것은 지금은 지워진 옛 암호문
            continue
        short = "/".join(path.split("/")[:DEPTH])
        paths[short] = paths.get(short, 0) + 1
        if status == "A" and path.endswith(".html"):
            added.add(path)
    return {"hash": commit[:10], "time": when, "subject": subject, "paths": paths, "added": sorted(added)}


def secret(path, locked):
    """남에게 보이면 안 되는 파일: 잠긴 페이지의 암호문과 장부, 금고, 지금 잠긴 폴더(잠기기 전에 고친 커밋까지)"""
    return path in LEDGER or path.endswith(".enc") or path.startswith("vault/") or path.split("/")[0] in locked


if __name__ == "__main__":
    L = json.loads((ROOT / "lock" / "list.json").read_text(encoding="utf-8"))
    site = Site(make_key(os.environ.get("LOCK_PASSWORD", ""), L))
    def reveal(note, subject):   # 열쇠를 바꾸기 전에 숨긴 설명은 못 풀므로 공개 첫 줄을 그대로 쓴다
        try:
            return open_note(site.key, note).split("\n")[0]
        except Exception:
            return subject
    real_path = {f"lock/f/{name}.enc": rel for rel, name in site.man.items()}   # 암호문 경로에서 잠기기 전 경로로
    locked = set(L.get("pages", []))
    log = list(read_log())
    full = [entry(c, t, reveal(n, s) if n else s, [(st, real_path.get(p, p)) for st, p in ch]) for c, t, n, s, ch in log]
    public = [entry(c, t, s, ch) for c, t, n, s, ch in log if not n and not any(secret(p, locked) for _, p in ch)]
    out = pathlib.Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    pack = lambda l: json.dumps(l, ensure_ascii=False, separators=(",", ":")).encode()
    (out / "changes.enc").write_bytes(site.enc("changes.enc", pack(full)))
    (out / "changes.json").write_bytes(pack(public))
    print(f"커밋 {len(full)}개, 공개 {len(public)}개")
