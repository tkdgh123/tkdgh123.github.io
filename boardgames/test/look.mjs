// 화면 점검: 게임마다 판을 열어 실제로 눌러 가며 겹친 글자, 잘린 글자, 화면 밖으로 나간 것을 찾고 그림을 남긴다.
// node boardgames/test/look.mjs [게임,게임 | all] [390x844,1440x731] [그림 폴더] [빠르기 0.3]
// 봇 판은 "봇이랑 혼자"로, 사람끼리만 하는 게임은 탭을 여러 개 열어 친구 흉내를 낸다.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { start } from "../../jobmap/tests/e2e/serve.mjs";
import { launch } from "../../jobmap/tests/e2e/cdp.mjs";

const [gamesArg = "all", sizesArg = "390x844,1440x731", outArg = "look-out", speedArg = "0.3"] = process.argv.slice(2);
const SPEED = +speedArg;          // 봇이 기다리는 시간을 이 배로 줄인다(화면 움직임은 그대로)
const SHOTS_AT = [1200, 4500, 8500, 12500]; // 판을 연 뒤 그림을 남기고 재는 때(ms)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const GAME_LIMIT = 100000;      // 한 게임, 한 크기에 쓰는 가장 긴 시간(ms)

// ── 페이지 안에서 도는 것들 ──
// 화면에서 어긋난 것을 찾아 목록으로 돌려준다
function audit() {
  const W = innerWidth, H = innerHeight, out = [];
  const root = document.querySelector("#app");
  const short = e => e.tagName.toLowerCase() + (e.classList.length ? "." + [...e.classList].slice(0, 2).join(".") : "");
  const path = e => { const a = []; for (let x = e; x && x !== root && a.length < 4; x = x.parentElement) a.unshift(short(x)); return a.join(" > "); };
  const shown = e => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === "none" || s.visibility === "hidden" || +s.opacity < .05) return false; } return true; };
  const layer = e => e.closest(".endbox, .appsheet, .dsheet, .turnfx, .confetti, #toast, .log.open, .sheet");
  const boxy = s => (s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.backgroundColor !== "transparent") || s.backgroundImage !== "none" || s.boxShadow !== "none" || parseFloat(s.borderTopWidth) + parseFloat(s.borderLeftWidth) > 0;
  const say = (t, e, n, extra = "") => out.push({ t, at: path(e), s: (e.innerText || e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24), n: Math.round(n), x: extra });

  if (document.documentElement.scrollWidth > W + 1) out.push({ t: "가로 스크롤", at: "html", s: "", n: document.documentElement.scrollWidth - W, x: "" });
  const stage = root.querySelector(".stage");
  if (stage && stage.scrollHeight > stage.clientHeight + 2) out.push({ t: "판 세로 스크롤", at: ".stage", s: "", n: stage.scrollHeight - stage.clientHeight, x: "" });

  // 칸 안 내용이 칸보다 커서 옆 칸 위로 쏟아지는지(판 바로 아래 두 겹까지)
  const game = stage?.firstElementChild;
  if (game) for (const e of game.querySelectorAll(":scope > *, :scope > * > *")) {
    if (e.closest(".log, .endbox") || !shown(e) || e.clientHeight < 30) continue;
    const s = getComputedStyle(e);
    // 모서리 딱지, 겹쳐 쌓은 그림자 같은 꾸밈은 12px 안쪽이라 그보다 큰 것만 본다
    if (s.overflowY === "visible" && e.scrollHeight > e.clientHeight + 12) say("칸 세로 넘침", e, e.scrollHeight - e.clientHeight);
    if (s.overflowX === "visible" && e.scrollWidth > e.clientWidth + 12) say("칸 가로 넘침", e, e.scrollWidth - e.clientWidth);
  }

  const texts = [];
  for (const e of root.querySelectorAll("*")) {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || !shown(e)) continue;
    const s = getComputedStyle(e);
    if (e.tagName === "BUTTON" && !e.disabled && (r.width < 36 || r.height < 36) && !e.closest(".fan")) say("작은 단추", e, Math.min(r.width, r.height), `${Math.round(r.width)}x${Math.round(r.height)}`);
    const own = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
    if (!own.length) continue;
    if (parseFloat(s.fontSize) < 10) say("작은 글자", e, parseFloat(s.fontSize));
    // 글자가 실제로 차지하는 네모
    const rg = document.createRange(); let L = 1e9, T = 1e9, R = -1e9, B = -1e9;
    for (const n of own) { rg.selectNodeContents(n); const q = rg.getBoundingClientRect(); if (!q.width) continue; L = Math.min(L, q.left); T = Math.min(T, q.top); R = Math.max(R, q.right); B = Math.max(B, q.bottom); }
    if (R < L) continue;
    // 자기 상자에서 잘림(말줄임, 줄 수 제한 포함)
    const clipX = s.overflowX !== "visible", clipY = s.overflowY !== "visible";
    if ((clipX && e.scrollWidth > e.clientWidth + 1) || (clipY && e.scrollHeight > e.clientHeight + 1 && s.overflowY !== "auto" && s.overflowY !== "scroll"))
      say(s.textOverflow === "ellipsis" ? "말줄임" : "글자 잘림", e, Math.max(e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight));
    // 조상 상자 밖으로 삐져나오거나, 조상이 잘라서 안 보임
    let spill = 0, cut = 0, scrolls = false, boxDone = false;
    for (let a = e; a && a !== root.parentElement; a = a.parentElement) {
      const as = getComputedStyle(a), ar = a.getBoundingClientRect();
      const over = Math.max(ar.left - L, L > ar.right ? 0 : R - ar.right, ar.top - T, B - ar.bottom);
      if (!boxDone && boxy(as)) { boxDone = true; if (over > 2 && as.overflowX === "visible" && as.overflowY === "visible") spill = over; }
      if (as.overflowX === "auto" || as.overflowX === "scroll" || as.overflowY === "auto" || as.overflowY === "scroll") scrolls = true;
      if ((as.overflowX === "hidden" || as.overflowX === "clip") && (R - ar.right > 2 || ar.left - L > 2)) cut = Math.max(cut, R - ar.right, ar.left - L);
      if ((as.overflowY === "hidden" || as.overflowY === "clip") && a !== e && (B - ar.bottom > 2 || ar.top - T > 2)) cut = Math.max(cut, B - ar.bottom, ar.top - T);
    }
    if (spill) say("상자 밖 글자", e, spill);
    if (cut) say("조상이 자름", e, cut);
    if (!scrolls && !cut && (R > W + 2 || L < -2 || B > H + 2 || T < -2)) say("화면 밖 글자", e, Math.max(R - W, -L, B - H, -T));
    // 글자 가운데가 다른 것에 덮였는지
    const cx = (L + R) / 2, cy = (T + B) / 2;
    let top = cx >= 0 && cy >= 0 && cx < W && cy < H ? document.elementFromPoint(cx, cy) : null;
    const seen = !top || top === e || e.contains(top) || top.contains(e);
    if (!cut) texts.push({ e, L, T, R, B, seen, lay: layer(e) });
    if (!seen && (e.tagName === "BUTTON" || e.closest("button, .say")) && layer(top) === layer(e)) say("덮인 단추나 안내", e, 0, short(top));
  }
  // 글자끼리 겹침(둘 다 보일 때만)
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (!a.seen || !b.seen || a.lay !== b.lay || a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const w = Math.min(a.R, b.R) - Math.max(a.L, b.L), h = Math.min(a.B, b.B) - Math.max(a.T, b.T);
    if (w <= 1 || h <= 1) continue;
    const small = Math.min((a.R - a.L) * (a.B - a.T), (b.R - b.L) * (b.B - b.T));
    if (w * h / small > .2) say("글자 겹침", a.e, w * h / small * 100, path(b.e) + " «" + (b.e.textContent || "").trim().slice(0, 14) + "»");
  }
  return out;
}

// 누를 수 있는 것 하나를 아무거나 누른다(끝난 판, 기록, 창은 건드리지 않음)
function monkey(seedBox) {
  const rnd = () => { seedBox.a = (seedBox.a * 1664525 + 1013904223) >>> 0; return seedBox.a / 4294967296; };
  const st = document.querySelector("#app .stage"); if (!st) return "판 없음";
  const sh = document.querySelector(".appsheet .x, .dsheet .ds-x"); if (sh) { sh.click(); return "창 닫음"; }
  if (st.classList.contains("over")) return "끝";
  const c = [...st.querySelectorAll("*")].filter(e => {
    if (e.closest(".log, .endbox, .lobbywait")) return false;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
    return e.tagName === "BUTTON" ? !e.disabled : typeof e.onclick === "function";
  });
  if (!c.length) return "누를 것 없음";
  c[Math.floor(rnd() * c.length)].click();
  return "누름";
}

// ── 바깥 ──
const server = await start(0);
const base = `http://127.0.0.1:${server.address().port}/boardgames/`;
const out = resolve(outArg);
mkdirSync(out, { recursive: true });
const report = [];

async function fresh(browser, w, h, query) {
  const page = await browser.newPage({ width: w, height: h });
  // 봇 기다림만 줄인다
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: `{ const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) * ${SPEED}, ...a); window.__seed = { a: 12345 }; }` });
  await page.goto(base + query);
  return page;
}

// 게임 목록은 첫 화면 상자에서 읽는다
let info;
{
  const browser = await launch();
  try {
    const first = await fresh(browser, 390, 844, "?local");
    await first.waitFor(`document.querySelectorAll(".lb-card").length > 0`, 15000);
    info = await first.eval(() => [...document.querySelectorAll(".lb-card")].map(c => c.dataset.g));
  } finally { await browser.close(); }
}
const games = gamesArg === "all" ? info : gamesArg.split(",");

// 한 게임을 한 크기로 열어 누르고, 재고, 찍는다. 크롬은 게임마다 새로 띄워서 하나가 죽어도 나머지는 이어 간다
let live = null; // 지금 떠 있는 크롬(시간을 넘기면 닫는다)
async function one(g, size) {
  const [w, h] = size.split("x").map(Number);
  const browser = await launch();
  live = browser;
  try {
    const page = await fresh(browser, w, h, "?local");
    await page.eval(ids => { localStorage.setItem("bg-name", "나"); ids.forEach(g => localStorage.setItem("bg-rule:" + g, "1")); }, info);
    const extra = [];
    await page.waitFor(`document.querySelector('.lb-card[data-g="${g}"]')`, 15000);
    await page.eval(g => document.querySelector(`.lb-card[data-g="${g}"]`).click(), g);
    await page.waitFor(`document.querySelector(".ds-go")`, 5000);
    const solo = await page.eval(() => { const b = document.querySelector(".ds-solo"); (b || document.querySelector(".ds-make")).click(); return !!b; });
    if (!solo) { // 사람끼리만: 친구 탭을 최소 인원만큼 열어 들어오게 하고 시작
      await page.waitFor(`document.querySelector(".lobbywait .go")`, 8000);
      const { code, need } = await page.eval(() => ({ code: new URLSearchParams(location.search).get("r"), need: document.querySelectorAll(".wlist li.empty").length }));
      for (let i = 0; i < need; i++) extra.push(await fresh(browser, 390, 844, `?local&as=${encodeURIComponent("친구" + (i + 1))}&r=${code}`));
      await page.send("Page.bringToFront"); // 뒤에 깔린 탭은 화면을 그리지 않아서 재기와 찍기가 멈춘다
      await page.waitFor(`document.querySelector(".lobbywait .go") && !document.querySelector(".lobbywait .go").disabled`, 10000);
      await page.eval(() => document.querySelector(".lobbywait .go").click());
    }
    await page.waitFor(`document.querySelector("#app .stage > div") && !document.querySelector(".lobbywait")`, 8000);
    const t0 = Date.now();
    let k = 0;
    for (const at of SHOTS_AT) {
      while (Date.now() - t0 < at) { for (const p of [page, ...extra]) await p.eval(`(${monkey})(window.__seed)`).catch(() => {}); await sleep(260); }
      await page.idle(1500);
      const issues = await page.eval(audit);
      await page.shot(join(out, size, `${g}-${k}.png`));
      for (const x of issues) report.push({ g, size, k, ...x });
      k++;
      if (await page.eval(() => document.querySelector("#app .stage")?.classList.contains("over"))) break;
    }
    for (const e of page.errors().filter(e => e.origin === "site" && !/favicon/.test(e.url + e.text))) report.push({ g, size, k: -1, t: "오류", at: e.kind, s: e.text.slice(0, 120), n: 0, x: "" });
  } catch (e) { report.push({ g, size, k: -1, t: "점검 실패", at: "", s: e.message.slice(0, 140), n: 0, x: "" }); }
  finally { await browser.close().catch(() => {}); }
}

for (const size of sizesArg.split(",")) {
  mkdirSync(join(out, size), { recursive: true });
  for (const g of games) {
    // 한 게임이 멈춰도 전체가 서지 않게 시간을 재고, 여기까지의 결과를 바로 남긴다
    let late;
    await Promise.race([one(g, size), new Promise(r => { late = setTimeout(() => { report.push({ g, size, k: -1, t: "점검 실패", at: "", s: `${GAME_LIMIT / 1000}초 안에 끝나지 않음`, n: 0, x: "" }); live?.close().catch(() => {}); r(); }, GAME_LIMIT); })]);
    clearTimeout(late);
    writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 1));
    process.stderr.write(`${g} ${size} 끝
`);
  }
}
server.close();

writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 1));
// 같은 자리의 같은 문제는 한 줄로 묶어 보여 준다
const seen = new Map();
for (const r of report) { const key = [r.g, r.size, r.t, r.at].join("|"); const o = seen.get(key) || { ...r, c: 0 }; o.c++; o.n = Math.max(o.n, r.n); seen.set(key, o); }
const lines = [...seen.values()].sort((a, b) => a.g.localeCompare(b.g) || a.size.localeCompare(b.size) || a.t.localeCompare(b.t));
const byType = {};
for (const l of lines) byType[l.t] = (byType[l.t] || 0) + 1;
console.log("종류별:", JSON.stringify(byType));
for (const l of lines) console.log(`${l.g}\t${l.size}\t${l.t}\t${l.n}\t${l.at}\t«${l.s}»\t${l.x}\t×${l.c}`);
console.log(`그림과 report.json: ${out}`);
process.exit(0);
