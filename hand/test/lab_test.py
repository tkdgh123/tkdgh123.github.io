# 회색 장면 시험. 장면 값이 틀에 맞는지 먼저 보고(schema), 장면마다 손 패턴 여러 개로 돌려 결말이 다 나오는지 본다.
# 돌리기: 창업실 폴더에서 python hand/test/serve.py 를 켜 두고
#         python hand/test/lab_test.py              전부
#         python hand/test/lab_test.py alarm crosswalk   몇 개만
#         python hand/test/lab_test.py --schema     값 검사만(브라우저 안 띄움)
import asyncio, json, pathlib, sys

URL = "http://127.0.0.1:8766/hand/lab/"
ROOT = pathlib.Path(__file__).resolve().parent.parent / "lab"
AXES = {"rush", "read", "give", "hesit", "quit"}
MECHS = {"tap", "hold", "drag", "pick", "type", "slide"}
PARALLEL = 4   # 여러 시험이 함께 돌아도 노트북이 버티게

def load():
    out = []
    for f in ["morning", "day", "afternoon", "evening", "night"]:
        out += json.loads((ROOT / "scenes" / f"{f}.json").read_text(encoding="utf-8"))
    return out

# 폰에서는 판(2:3) 양옆이 11%쯤, 넓은 화면에서는 위아래가 5%쯤 잘린다. 누를 것은 이 안에 둔다
SAFE = (12, 6, 88, 86)   # 판 아래 14%는 말풍선 자리
def safe(b):
    return b[0] >= SAFE[0] and b[1] >= SAFE[1] and b[0] + b[2] <= SAFE[2] and b[1] + b[3] <= SAFE[3]

def box_ok(b):
    return isinstance(b, list) and len(b) == 4 and all(isinstance(v, (int, float)) for v in b) and b[2] > 0 and b[3] > 0 and b[0] >= -5 and b[1] >= -5 and b[0] + b[2] <= 105 and b[1] + b[3] <= 105

# 장면이 낼 수 있다고 적은 결말(조작 틀 값에서 모은 것)
def declared(s):
    m = s.get(s["mech"], {})
    if s["mech"] == "tap": e = [b["ending"] for b in m["buttons"]] + [m["none"]] + ([m["rival"]["ending"]] if m.get("rival") else [])
    elif s["mech"] == "hold": e = [m["made"], m["late"], m["never"]]
    elif s["mech"] == "drag": e = [z["ending"] for z in m["zones"]] + [m["none"]] + ([m["rival"]["ending"]] if m.get("rival") else [])
    elif s["mech"] == "pick": e = [x["ending"] for x in m["spots"]] + [m["none"]]
    elif s["mech"] == "type": e = [v for v in m["endings"].values() if v]
    else: e = [r["ending"] for r in m["ranges"]] + [m["none"]]
    return set(e)

def schema(scenes):
    bad, ids = [], set()
    for s in scenes:
        w = lambda msg: bad.append(f"{s.get('id')}: {msg}")
        for k in ["id", "time", "cam", "head", "mech", "lengthMs", "layers", "endings", "art"]:
            if k not in s: w(f"{k} 없음")
        if s.get("id") in ids: w("id 겹침")
        ids.add(s.get("id"))
        if s.get("mech") not in MECHS: w(f"mech {s.get('mech')}"); continue
        if s["mech"] not in s: w(f"{s['mech']} 칸 없음"); continue
        lids = {L["id"] for L in s["layers"]}
        for L in s["layers"]:
            if not box_ok(L.get("box")): w(f"layer {L.get('id')} box {L.get('box')}")
            if L.get("art") and L["art"] not in {a["file"] for a in s["art"]}: w(f"layer {L['id']} 그림 {L['art']}의 요청 글 없음")
        eids = {e["id"] for e in s["endings"]}
        for e in s["endings"]:
            for k in ["id", "label", "choice", "did", "pts", "still"]:
                if k not in e: w(f"ending {e.get('id')} {k} 없음")
            if e.get("choice") not in (1, 2, 3): w(f"ending {e.get('id')} choice {e.get('choice')}")
            if set(e.get("pts", {})) - AXES: w(f"ending {e['id']} 모르는 축 {set(e['pts']) - AXES}")
            if not box_ok(e.get("still", {}).get("box")): w(f"ending {e['id']} still box")
            if not e.get("still", {}).get("show"): w(f"ending {e['id']} still show 없음")
        d = declared(s)
        if d - eids: w(f"없는 결말을 가리킴 {d - eids}")
        if eids - d: w(f"아무 데서도 안 나오는 결말 {eids - d}")
        if len({e['choice'] for e in s['endings']}) < 2: w("갈래가 하나뿐")
        m = s[s["mech"]]
        for ev in s.get("events", []):
            for k in ("show", "hide", "move"):
                for i in ([ev[k]] if isinstance(ev.get(k), str) else ev.get(k, []) if k != "move" else []):
                    if i not in lids: w(f"event {k} {i} 없는 그림 자리")
        if s["mech"] == "drag" and m["item"] not in lids: w("drag item 없음")
        if s["mech"] == "hold" and m.get("goal") and m["goal"] not in lids: w("hold goal 없음")
        if s["mech"] == "hold" and m["deadline"][1] > s["lengthMs"]: w("hold 마감이 장면보다 김")
        if s["mech"] in ("tap", "drag") and m.get("rival") and m["rival"]["at"] >= s["lengthMs"]: w("rival이 장면 끝 뒤")
        if s["mech"] == "pick":
            for x in m["spots"]:
                if not box_ok(x["box"]) or not safe(x["box"]): w(f"spot {x['id']} box {x['box']} (가로 12~88, 세로 6~86 안)")
        if s["mech"] == "drag":
            for z in m["zones"]:
                if not box_ok(z["box"]) or not safe(z["box"]): w(f"zone box {z['box']} (가로 12~88, 세로 6~86 안)")
            if not safe(m["home"]): w(f"drag item home {m['home']} 잘리는 자리")
        if s["mech"] == "tap":
            for b in m["buttons"]:
                if b.get("box") and not safe(b["box"]): w(f"판 위 단추 {b['label']} 잘리는 자리")
        if s["mech"] == "slide":
            # 범위가 min부터 max까지 빈틈없이 이어져야 확인 단추가 어느 값에서나 결말을 찾는다
            for v in range(m["min"], m["max"] + 1, m["step"]):
                n = sum(1 for r in m["ranges"] if ("lt" not in r or v < r["lt"]) and ("gte" not in r or v >= r["gte"]))
                if n != 1: w(f"slide 값 {v}에 맞는 범위 {n}개"); break
        if s["mech"] == "type":
            # 글 쓰기는 말의 뜻으로 판정하지 않는다(장면-쓰는-법.md)
            for k in ("yes", "no", "reply"):
                if k in m: w(f"type {k}: 말의 뜻으로 가르는 칸은 쓰지 않음")
            for k in ("sent", "typed", "silent"):
                if not m["endings"].get(k): w(f"type endings {k} 없음")
        if not (6000 <= s["lengthMs"] <= 30000): w(f"lengthMs {s['lengthMs']}")
    return bad

# ---------- 손 패턴: 장면마다 결말이 다 나오게 몇 가지로 돌린다 ----------
async def center(page, sel):
    b = await page.locator(sel).first.bounding_box()
    return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2

def plans(s):
    m = s[s["mech"]]
    P = [("가만히", "0", [])]
    if m.get("rival"): P.append(("가만히, 남 없음", "0", [])); P[0] = ("가만히, 남 옴", "1", [])
    if s["mech"] == "tap":
        for i, b in enumerate(m["buttons"]):
            P.append((f"{b['label']} 누름", "0", [("wait", 1500), ("click", f".act >> nth={i}")]))
    elif s["mech"] == "hold":
        P += [("바로 꾹", "0", [("wait", 300), ("hold", ".hold", m["needMs"] + 600)]),
              ("늦게 꾹", "0", [("wait", m["deadline"][0] - m["needMs"] // 2), ("hold", ".hold", m["needMs"])])]
    elif s["mech"] == "drag":
        for i, z in enumerate(m["zones"]):
            P.append((f"칸 {i + 1}로", "0", [("wait", 1500), ("drag", z["box"])]))
    elif s["mech"] == "pick":
        for i, x in enumerate(m["spots"]):
            P.append((f"{x['label']}", "0", [("wait", 1200), ("click", f".spot >> nth={i}")]))
    elif s["mech"] == "type":
        # 말의 뜻은 결말을 안 바꾸므로 보낸 말 하나, 고쳐 쓴 뒤 보낸 말 하나, 쓰다 만 것 하나
        P += [("보냄", "0", [("wait", 1500), ("type", "ㅇㅋ"), ("send",)]),
              ("지우고 보냄", "0", [("wait", 1500), ("type", "아 그게 사실은"), ("back", 6), ("type", "응 알겠어"), ("send",)]),
              ("쓰다 맒", "0", [("wait", 1500), ("type", "음 그게"), ("back", 2)])]
        if m.get("leave"): P.append(("나가기", "0", [("wait", 1500), ("click", ".leave")]))
    else:
        for r in m["ranges"]:
            v = r["gte"] if "gte" in r else r["lt"] - m["step"]
            P.append((f"값 {v}", "0", [("wait", 1200), ("slide", v), ("click", ".slide .act")]))
    return P

async def one(browser, s, name, rival, steps, sem):
    async with sem:
        ctx = await browser.new_context(viewport={"width": 390, "height": 844})
        page = await ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("console", lambda m: m.type == "error" and "img/" not in m.text and "404" not in m.text and errs.append(m.text))
        await page.goto(f"{URL}?id={s['id']}&rival={rival}")
        await page.wait_for_selector(".lab-scene", timeout=8000)
        try:
            for st in steps:
                k = st[0]
                if k == "wait": await page.wait_for_timeout(st[1])
                elif k == "click": await page.locator(st[1]).first.click(timeout=3000)
                elif k == "hold":
                    x, y = await center(page, st[1]); await page.mouse.move(x, y); await page.mouse.down(); await page.wait_for_timeout(st[2]); await page.mouse.up()
                elif k == "drag":
                    x, y = await center(page, ".ph.item")
                    b = await page.locator(".board").bounding_box(); bx = st[1]
                    tx = b["x"] + b["width"] * (bx[0] + bx[2] / 2) / 100; ty = b["y"] + b["height"] * (bx[1] + bx[3] / 2) / 100
                    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(tx, ty, steps=10); await page.mouse.up()
                elif k == "type": await page.click(".typebar input"); await page.keyboard.type(st[1])
                elif k == "back":
                    for _ in range(st[1]): await page.keyboard.press("Backspace")
                elif k == "send": await page.keyboard.press("Enter")
                elif k == "slide": await page.locator(".slide input").fill(str(st[1]))
        except Exception as e:
            errs.append(f"손 못 댐: {str(e).splitlines()[0]}")
        try:
            await page.wait_for_selector("#result:not([hidden])", timeout=s["lengthMs"] + 8000)
            out = await page.evaluate("window.__day[0].out")
            did = await page.text_content(".tape .did")
            r = await page.evaluate("window.__result.type.name")
        except Exception as e:
            out, did, r = {"ending": None}, "", ""
            errs.append(f"결과 안 뜸 {str(e).splitlines()[0]}")
        await ctx.close()
        return s["id"], name, out["ending"], did, errs

async def main(only):
    from playwright.async_api import async_playwright
    scenes = [s for s in load() if not only or s["id"] in only]
    sem = asyncio.Semaphore(PARALLEL)
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="msedge", args=["--mute-audio"])
        jobs = [one(browser, s, n, r, st, sem) for s in scenes for n, r, st in plans(s)]
        res = await asyncio.gather(*jobs)
        await browser.close()
    bad = 0
    for s in scenes:
        rows = [r for r in res if r[0] == s["id"]]
        got = {r[2] for r in rows}
        want = {e["id"] for e in s["endings"]}
        miss = want - got
        print(f"== {s['id']} ({s['mech']}) 결말 {len(want - miss)}/{len(want)}" + (f"  안 나온 결말 {sorted(miss)}" if miss else ""))
        for _, n, e, d, errs in rows:
            print(f"    {n}: {e} | {d}" + (f"  오류 {errs}" if errs else ""))
            if errs or not d: bad += 1
        if miss: bad += 1
    print("실패", bad)
    return bad

if __name__ == "__main__":
    scenes = load()
    errs = schema(scenes)
    print(f"장면 {len(scenes)}개, 값 오류 {len(errs)}")
    for e in errs: print("   ", e)
    if "--schema" in sys.argv: sys.exit(1 if errs else 0)
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    sys.exit(1 if asyncio.run(main(only)) or errs else 0)
