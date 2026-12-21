# 손 패턴 여러 가지로 한 판을 끝까지 돌려 결과지, 친구 링크가 나오는지 본다.
# 돌리기: 창업실 폴더에서 python hand/test/serve.py 를 켜 두고
#         python hand/test/play_test.py [사진 폴더]
# 사람 손처럼 장면이 보인 뒤 몇 초 있다가 누르므로 한 판에 2분쯤 걸린다. 판들은 동시에 돈다.
import asyncio, json, sys, pathlib
from playwright.async_api import async_playwright

URL = "http://127.0.0.1:8766/hand/"
SHOTS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None


async def scene(page, sid):
    await page.wait_for_selector(f"#{sid}:not([hidden])", timeout=60000)


async def hold(page, sel, ms):
    b = await page.locator(sel).bounding_box()
    if b is None:   # 노트북이 바빠 장면이 먼저 끝났으면(단추가 숨음) 누를 것이 없다
        print("    (장면이 먼저 끝나 건너뜀)", sel)
        return
    await page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
    await page.mouse.down()
    await page.wait_for_timeout(ms)
    await page.mouse.up()


async def drag(page, to):
    v = await page.locator("#chick .view").bounding_box()
    p = await page.locator("#piece").bounding_box()
    await page.mouse.move(p["x"] + p["width"] / 2, p["y"] + p["height"] / 2)
    await page.mouse.down()
    tx, ty = v["x"] + v["width"] * to[0], v["y"] + v["height"] * to[1]
    await page.mouse.move(tx, ty, steps=12)
    await page.mouse.up()


# 사람마다 장면별로 할 일. 숫자는 장면이 보이고 기다릴 밀리초
async def hurried(page):
    await scene(page, "elev"); await page.wait_for_timeout(1400)
    for _ in range(3): await page.click("#elev [data-act=close]")
    await scene(page, "chat"); await page.wait_for_timeout(1200)
    await page.click("#say"); await page.keyboard.type("빨리 정해요"); await page.keyboard.press("Enter")
    await scene(page, "chick"); await page.wait_for_timeout(1500); await drag(page, (.5, .9))
    await scene(page, "rain"); await page.wait_for_timeout(500); await hold(page, "#runBtn", 4600)
    await scene(page, "train"); await page.wait_for_timeout(300); await hold(page, "#goBtn", 5600)


async def kind(page):
    await scene(page, "elev"); await page.wait_for_timeout(2000); await page.click("#elev [data-act=open]")
    await scene(page, "chat"); await page.wait_for_timeout(9000)
    await page.click("#say"); await page.keyboard.type("제가 할 수 있을지 모르겠는데")
    for _ in range(14): await page.keyboard.press("Backspace")
    await page.keyboard.type("제가 할게요"); await page.keyboard.press("Enter")
    await scene(page, "chick"); await page.wait_for_timeout(7000); await drag(page, (.5, .12))
    await scene(page, "rain"); await page.wait_for_timeout(9000); await hold(page, "#runBtn", 4600)
    await scene(page, "train"); await page.wait_for_timeout(1500); await hold(page, "#goBtn", 2000)
    await page.wait_for_timeout(300); await hold(page, "#goBtn", 3300)


async def idle(page):
    for s in ["elev", "chat", "chick", "rain", "train"]:
        await scene(page, s)


async def leaver(page):
    await scene(page, "elev")
    await scene(page, "chat"); await page.wait_for_timeout(2500)
    await page.click("#say"); await page.keyboard.type("저 그날 안 돼요")
    for _ in range(7): await page.keyboard.press("Backspace")
    await page.click("#leave")
    await scene(page, "chick"); await page.wait_for_timeout(3000); await drag(page, (.8, .2))
    await page.wait_for_timeout(1500); await drag(page, (.3, .25))
    await scene(page, "rain"); await page.wait_for_timeout(2000); await hold(page, "#runBtn", 1500)
    await scene(page, "train"); await page.wait_for_timeout(4000); await hold(page, "#goBtn", 4000)


async def waverer(page):
    await scene(page, "elev"); await page.wait_for_timeout(1700)
    await page.click("#elev [data-act=open]"); await page.wait_for_timeout(600); await page.click("#elev [data-act=close]")
    await scene(page, "chat"); await page.wait_for_timeout(4000)
    await page.click("#say"); await page.keyboard.type("음 저는 잘 모르겠어요 ㅠ")
    for _ in range(13): await page.keyboard.press("Backspace")
    await scene(page, "chick"); await page.wait_for_timeout(2000); await drag(page, (.75, .65))
    await page.wait_for_timeout(1000); await drag(page, (.3, .7))
    await scene(page, "rain"); await page.wait_for_timeout(4000); await hold(page, "#runBtn", 1200)
    await page.wait_for_timeout(1500); await hold(page, "#runBtn", 1000)
    await scene(page, "train"); await page.wait_for_timeout(800)
    for _ in range(3):
        await hold(page, "#goBtn", 900); await page.wait_for_timeout(500)


PEOPLE = {"서두름": hurried, "양보": kind, "가만히": idle, "나감": leaver, "망설임": waverer}


async def one(browser, name, fn):
    ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=False)
    page = await ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errs.append(m.text))
    await page.goto(URL)
    try:
        await page.click("#start:not([disabled])", timeout=20000)
    except Exception:
        raise SystemExit(f"{name}: 시작 단추가 안 풀림 {errs}")
    await fn(page)
    await page.wait_for_selector("#result:not([hidden])", timeout=60000)
    await page.wait_for_timeout(800)
    done = await page.evaluate("window.__done")
    out = {
        "유형": await page.text_content("#rType"),
        "판정": await page.text_content("#rText"),
        "특이": await page.text_content("#rLine"),
        "줄": [await page.text_content(f'.tape[data-k="{k}"] .did') for k in "eckrt"],
        "시각": await page.evaluate("[...document.querySelectorAll('.tape')].map(li => li.querySelector('.ts').textContent.trim() + ' / ' + (li.querySelector('.shot:not([hidden]) img').getAttribute('src')))"),
        "축": done["s"]["axes"],
        "갈래": done["s"]["choices"],
        "지운말": await page.text_content("#erasedText") if await page.is_visible("#erased") else None,
        "오류": [e for e in errs if "img/" not in e and "404" not in e],
    }
    # 화면 밖으로 넘친 것
    # 결과 이미지(1080×1920)가 그려지는지
    out["이미지"] = await page.evaluate("""import('./card.js').then(m => m.drawCard(document.getElementById('paper'))).then(cv => cv.width + 'x' + cv.height, e => 'error ' + e)""")
    if SHOTS:
        await page.evaluate("""import('./card.js').then(m => m.drawCard(document.getElementById('paper'))).then(cv => window.__card = cv.toDataURL('image/png'))""")
        import base64
        (SHOTS / f"card_{name}.png").write_bytes(base64.b64decode((await page.evaluate("window.__card")).split(",")[1]))
    out["넘침"] = await page.evaluate("""[...document.querySelectorAll('#result *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1); }).map(e => e.className || e.tagName).slice(0, 5)""")
    if SHOTS:
        SHOTS.mkdir(parents=True, exist_ok=True)
        await page.screenshot(path=str(SHOTS / f"result_{name}.png"), full_page=True)
    # 친구 링크로 열어 다섯 문항을 맞히고 결과지까지
    link = await page.evaluate("window.__link")
    out["링크"] = link
    g = await ctx.new_page()
    await g.goto(link)
    try:
        await g.wait_for_selector("#guess:not([hidden])", timeout=15000)
    except Exception:
        raise SystemExit(f"{name}: 친구 화면이 안 뜸 {link} " + str(await g.evaluate("[...document.querySelectorAll('.screen')].filter(s=>!s.hidden).map(s=>s.id)")))
    for k in "eckrt":
        await g.click(f'#qs li[data-k="{k}"] button[data-v="1"]')
        await g.wait_for_timeout(1000)
    out["맞힘"] = await g.text_content("#gScore")
    await g.click("#seeFriend")
    await g.wait_for_selector("#result:not([hidden])")
    out["친구판정같음"] = (await g.text_content("#rType")) == out["유형"]
    await ctx.close()
    return name, out


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="msedge", args=["--mute-audio"])
        res = await asyncio.gather(*[one(browser, n, f) for n, f in PEOPLE.items()])
        await browser.close()
    bad = 0
    for name, o in res:
        print(f"== {name}: {o['유형']}  축 {o['축']}  갈래 {o['갈래']}")
        print("   ", o["판정"]); print("    특이:", o["특이"])
        for l, t in zip(o["줄"], o["시각"]): print("    -", l, "|", t)
        print("    결과 이미지:", o["이미지"])
        print("    지운 말:", o["지운말"], "| 맞힘:", o["맞힘"], "| 친구 판정 같음:", o["친구판정같음"])
        for key in ("오류", "넘침"):
            if o[key]: bad += 1; print(f"    {key}:", o[key])
        if not o["친구판정같음"] or any(not l for l in o["줄"]) or o["이미지"] != "1080x1920": bad += 1
    print("실패", bad)
    sys.exit(1 if bad else 0)

asyncio.run(main())
