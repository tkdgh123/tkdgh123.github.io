# AI 소식(ai-news/)에 뜨는 글을 모은다. AI는 쓰지 않고 공개된 RSS와 목록만 읽는다.
# GitHub Actions(.github/workflows/ai-news.yml)가 30분마다 돌려 결과를 ai-news 가지에 둔다.
#   python .github/ai_news.py <지난 feed.json> <새 feed.json>
# 한국어 요약은 여기서 하지 않는다. 노트북이 아침저녁으로 써서 ai-news-ko 가지에 따로 올린다.
import concurrent.futures, email.utils, gzip, hashlib, html, json, math, pathlib, re, sys, urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

ROOT = pathlib.Path(__file__).resolve().parent.parent
KEEP_DAYS = 7          # 글을 며칠 치 담아 둘지
MODEL_DAYS = 60        # 모델 출시표에 며칠 치를 둘지
HN_POINTS = 150        # Hacker News는 이 점수를 넘은 글만
SAME_STORY = 0.42      # 제목이 이만큼 겹치면 같은 소식으로 본다(0~1)
SAME_STORY_HOURS = 72  # 이 시간 안에 나온 글끼리만 묶는다
AGENT = "Mozilla/5.0 (compatible; rss-reader)"

AI_WORDS = re.compile(
    r"\bAIs?\b|\bA\.I\.|\bAGI\b|\bLLMs?\b|\bGPT|인공지능|생성형|챗봇|초지능|언어 ?모델|오픈 ?웨이트|open[- ]weight|superintelligence"
    r"|machine learning|neural|chatbot|OpenAI|Anthropic|DeepMind|Claude|Gemini|ChatGPT|Copilot|Grok|xAI|Mistral|Llama|Qwen|DeepSeek"
    r"|Kimi|Nano Banana|Hugging ?Face|오픈AI|앤트로픽|클로드|제미나이|챗GPT|딥시크", re.I)

# 한글로 적은 회사와 제품 이름을 영어로 맞춰 한국 기사와 외국 기사를 한 소식으로 묶는다
SAME_NAME = {
    "오픈ai": "openai", "앤트로픽": "anthropic", "앤스로픽": "anthropic", "구글": "google", "딥마인드": "deepmind", "메타": "meta",
    "마이크로소프트": "microsoft", "엔비디아": "nvidia", "애플": "apple", "아마존": "amazon", "테슬라": "tesla", "클로드": "claude",
    "제미나이": "gemini", "제미니": "gemini", "챗gpt": "chatgpt", "그록": "grok", "딥시크": "deepseek", "큐원": "qwen", "미스트랄": "mistral",
    "라마": "llama", "뮤즈": "muse", "나노 바나나": "nano banana", "머스크": "musk", "올트먼": "altman", "올트만": "altman", "아모데이": "amodei",
    "젠슨 황": "jensen huang", "허깅페이스": "huggingface", "hugging face": "huggingface", "키미": "kimi", "문샷": "moonshot",
    "사임": "resign", "퇴사": "resign", "소송": "lawsuit", "sues": "lawsuit", "규제": "regulation", "법안": "bill", "하원": "house", "상원": "senate",
    "올해의 인물": "person of the year", "중단": "pause", "pausing": "pause", "halt": "pause", "엔지니어": "engineer",
}
STOP = set("the a an of to in for on with and or is are was be as at by from its it this that new how why what will can has have more your our now"
           " says say after over into out up about not than using use ai artificial intelligence 인공지능 생성형 위한 통해 위해 대한 있는 한다 기반 공개 출시 발표"
           " launches launch introducing announces company model models 모델 기업 기술 서비스 시대 글로벌".split())


def get(url):
    if not url.startswith(("https://", "http://")):   # 남이 올린 주소도 읽으므로 내 컴퓨터 파일(file://)은 못 열게 한다
        raise ValueError("웹 주소가 아니에요")
    req = urllib.request.Request(url, headers={"User-Agent": AGENT, "Accept-Language": "en"})
    with urllib.request.urlopen(req, timeout=30) as r:
        body = r.read(20_000_000)
    return gzip.decompress(body) if body[:2] == b"\x1f\x8b" else body   # 딥마인드는 부탁하지 않아도 압축해서 준다


def plain(text, limit):
    """태그를 걷고 한 줄로. limit 글자에서 자른다"""
    text = html.unescape(re.sub(r"<[^>]+>", " ", html.unescape(text or "")))
    text = re.sub(r"\s+", " ", text).strip()
    return text if len(text) <= limit else text[:limit].rsplit(" ", 1)[0] + "…"


def when(text, korean):
    """RSS마다 다른 날짜 글을 UTC로. 시간대가 안 적힌 한국 매체는 한국 시간이다"""
    text = (text or "").strip()
    try:
        t = email.utils.parsedate_to_datetime(text)
    except (TypeError, ValueError):
        t = datetime.fromisoformat(text.replace("Z", "+00:00"))
    if t.tzinfo is None:
        t = t.replace(tzinfo=timezone(timedelta(hours=9)) if korean else timezone.utc)
    return t.astimezone(timezone.utc)


def item(source, kind, lang, title, url, at, desc="", points=0, article=""):
    url = html.unescape(url.strip())
    if not url.startswith("https://") and not url.startswith("http://"):
        raise ValueError("주소가 이상해요")
    row = {"id": hashlib.sha1(url.encode()).hexdigest()[:10], "s": source, "k": kind, "lang": lang,
           "t": plain(title, 200), "d": plain(desc, 300), "u": url, "at": int(at.timestamp())}
    if points:
        row["points"] = points
    if article:
        row["article"] = article   # Hacker News 글이 가리키는 원문. 화면에는 토론 주소를, 요약에는 원문을 쓴다
    return row


def read_feed(src):
    def field(entry, *names):
        for name in names:
            for c in entry:
                if c.tag.split("}")[-1] == name and (c.text or c.get("href")):
                    return c.text or c.get("href")
        return ""
    rows = []
    for e in ET.fromstring(get(src["url"])).iter():
        if e.tag.split("}")[-1] not in ("item", "entry"):
            continue
        title, desc = field(e, "title"), field(e, "description", "summary", "content")
        if not src["ai"] and not AI_WORDS.search(plain(title, 300)):
            continue
        try:
            rows.append(item(src["name"], src["kind"], src["lang"], title, field(e, "link"),
                             when(field(e, "pubDate", "published", "updated"), src["lang"] == "ko"), desc))
        except (ValueError, TypeError):
            continue
    return rows


def read_anthropic():
    """RSS가 없어서 소식 목록 화면의 날짜, 제목, 한 줄 소개를 읽는다"""
    page = get("https://www.anthropic.com/news").decode("utf-8", "replace")
    tile = r'<time[^>]*>(\w{3} \d{1,2}, \d{4})</time></header><a [^>]*href="(/[^"]+)"><h3[^>]*>(.*?)</h3>(?:<p[^>]*>(.*?)</p>)?'
    return [item("Anthropic", "official", "en", title, "https://www.anthropic.com" + path,
                 datetime.strptime(day, "%b %d, %Y").replace(hour=17, tzinfo=timezone.utc), desc)
            for day, path, title, desc in re.findall(tile, page, re.S)]


def read_hacker_news():
    since = int((datetime.now(timezone.utc) - timedelta(days=KEEP_DAYS)).timestamp())
    url = ("https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=400"
           f"&numericFilters=points%3E{HN_POINTS},created_at_i%3E{since}")
    return [item("Hacker News", "talk", "en", h["title"], f"https://news.ycombinator.com/item?id={h['objectID']}",
                 datetime.fromtimestamp(h["created_at_i"], timezone.utc), points=h["points"], article=h.get("url") or "")
            for h in json.loads(get(url))["hits"] if AI_WORDS.search(h["title"])]


def read_models():
    """OpenRouter에 새로 올라온 모델. 같은 모델의 무료판, 별칭은 하나로 친다"""
    since = datetime.now(timezone.utc).timestamp() - MODEL_DAYS * 86400
    rows = {}
    for m in json.loads(get("https://openrouter.ai/api/v1/models"))["data"]:
        base = m["id"].split(":")[0]
        if m["created"] < since or base.startswith(("~", "openrouter/")):
            continue
        maker, _, name = m["name"].partition(": ")
        price = {k: round(float(m["pricing"].get(k) or 0) * 1e6, 3) for k in ("prompt", "completion")}
        row = rows.setdefault(base, {"id": base, "maker": maker if name else base.split("/")[0], "name": re.sub(r" \((free|TEE)\)$", "", name or maker),
                                     "at": m["created"], "ctx": m.get("context_length") or 0, "u": "https://openrouter.ai/" + base,
                                     "in": 0, "out": 0, "free": 0})
        row["at"] = min(row["at"], m["created"])
        if m["id"].endswith(":free"):
            row["free"] = 1
        elif m["id"] == base:
            row["in"], row["out"] = price["prompt"], price["completion"]
    return sorted(rows.values(), key=lambda r: -r["at"])


def words(title):
    """제목에서 소식을 알아볼 낱말만. 한국어는 조사를 떼려고 앞 세 글자까지만 쓴다"""
    text = title.lower()
    for ko, en in SAME_NAME.items():
        text = text.replace(ko, f" {en} ")
    found = re.findall(r"[a-z][a-z\-]+(?:\.\d+)?|\d+(?:\.\d+)?(?![\d가-힣%])|[가-힣]{2,}", text)   # '1년', '40%' 같은 숫자는 뺀다
    return {w[:3] if re.match("[가-힣]", w) else w.rstrip("s") if len(w) > 4 else w for w in found if w not in STOP}


def group(rows):
    """같은 소식끼리 묶어 글마다 g(묶음 번호 = 그 묶음에서 가장 먼저 나온 글의 id)를 단다"""
    rows = sorted(rows, key=lambda r: r["at"])
    bags = [words(r["t"]) for r in rows]
    count = {}
    for bag in bags:
        for w in bag:
            count[w] = count.get(w, 0) + 1
    weight = lambda ws: sum(math.log(1 + len(rows) / count[w]) for w in ws)
    for i, r in enumerate(rows):
        best, best_score = None, SAME_STORY
        for j in range(i):
            if r["at"] - rows[j]["at"] > SAME_STORY_HOURS * 3600:
                continue
            both = bags[i] & bags[j]
            if len(both) < 2:
                continue
            score = weight(both) / min(weight(bags[i]), weight(bags[j]))
            if score > best_score:
                best, best_score = rows[j], score
        r["g"] = best["g"] if best else r["id"]
    return rows


def main(old_path, new_path):
    old = json.loads(old_path.read_text(encoding="utf-8")) if old_path.exists() else {"items": [], "models": []}
    sources = json.loads((ROOT / "ai-news" / "sources.json").read_text(encoding="utf-8"))["feeds"]
    jobs = {s["name"]: (lambda s=s: read_feed(s)) for s in sources}
    jobs |= {"Anthropic": read_anthropic, "Hacker News": read_hacker_news}
    fresh, failed, models = [], [], old["models"]
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        waiting = {pool.submit(job): name for name, job in jobs.items()}
        waiting[pool.submit(read_models)] = "OpenRouter"
        for done in concurrent.futures.as_completed(waiting):
            name = waiting[done]
            try:
                rows = done.result()
                if not rows:
                    raise ValueError("글이 하나도 없어요")
                if name == "OpenRouter":
                    models = rows
                else:
                    fresh += rows
            except Exception as e:   # 한 곳이 막혀도 나머지는 그대로 올린다. 막힌 곳 이름은 화면 아래에 보인다
                print(f"못 읽음 {name}: {type(e).__name__} {e}")
                failed.append(name)
    now = datetime.now(timezone.utc).timestamp()
    merged = {r["id"]: r for r in old["items"] + fresh if now - KEEP_DAYS * 86400 < r["at"] < now + 3600}
    items = sorted(group(list(merged.values())), key=lambda r: -r["at"])
    feed = {"updated": int(now), "read": len(jobs) + 1, "failed": sorted(failed), "items": items, "models": models}
    new_path.parent.mkdir(parents=True, exist_ok=True)
    new_path.write_text(json.dumps(feed, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"글 {len(items)}개, 모델 {len(models)}개, 못 읽은 곳 {failed or '없음'}")


if __name__ == "__main__":
    main(*map(pathlib.Path, sys.argv[1:3]))
