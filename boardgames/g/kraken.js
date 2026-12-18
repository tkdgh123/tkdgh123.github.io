// 안개 바다 항해: 원작 Feed the Kraken 규칙서와 같은 구성과 진행의 정체 숨기기 게임(5~11명).
// 규칙은 kraken-core.js, 지도와 카드 값은 kraken-data.js, 판 SVG는 kraken-board.js, 연출은 kraken-fx.js, 모양은 kraken.css.
// view 모양과 동작 목록은 C:\Users\user\ftk-notes\contract.md. 이 파일은 모듈 값과 render(화면 그리기, 누르기)만 맡는다.
import { esc, SEAT, jo } from "../lib.js";
import { MAPS, CHAR_BY_ID, CHAR_ART, NAV_KO, ACT_KO, RITUAL_KO, FACTION_KO } from "./kraken-data.js";
import { setup, view, turn, apply, over, nextTick, tick, bot, badge, WINDOW_MS } from "./kraken-core.js";
import { boardSvg } from "./kraken-board.js";
import { runFx, ingest, boardView, flyBadge, fxCaption, fxBusy, endWait } from "./kraken-fx.js";
import { ART, CHIP_IMG, TOKEN_IMG, DIR_KO, TEAM_KO, TEAM_OF, GOAL_KO, img, cardLong, navCard, charThumb } from "./kraken-bits.js";

const SIDE_KO = { cabin: "선실 수색 결과", mermaid: "버려진 카드 세 장", scope: "더미 맨 위 카드", look: "더미 맨 위 카드", cultsearch: "팀의 진영", inst: "사주꾼의 부탁" };
const PICK_COUNT = { none: 0, p1: 1, p1t: 1, cl: 1, used: 1, p2: 2, p3: 2 };
const GRID_COLS_MAX = 6;       // 선원 줄 한 줄 최대 칸 수. 두 줄이 되면 두 줄 길이를 고르게 나눈다(7명이면 4와 3).
const RES_SHOWN_MAX = 7;       // 선원 카드 아래 이력 카드를 겹쳐 보이는 최대 장수
const GUNS_SHOWN_MAX = 10;     // 내 칸에 총 그림을 그리는 최대 수
// 한두 사람만 정하는 단계. 모두가 같이 정하는 단계(총 내기, 카드 쓸 창)에는 누구도 따로 빛내지 않는다.
const SOLO_PHASES = ["appoint", "tie", "deal", "logbook", "target"];

// 화면 안에서만 쓰는 선택 상태. 내가 할 수 있는 동작이 바뀌면 비운다.
const UI = { key: "", shown: "", pick: [], to: null, from: null, lt: null, nav: null, slot: "lt", n: 0, cardOpen: false, give: {}, jump: false, node: null, sheet: null };
const ACT_KEYS = ["appoint", "commit", "ready", "tie", "keep", "nav", "target", "ritual", "side"];   // 내가 눌러야 할 것이 있는 can 항목

// ───────── 선택 모드(선원 줄 카드를 눌러 고르는 순간) ─────────
// 돌려주는 값: { kind, cands: [seat], picked: [seat], counts?: {seat: n}, label }
function cardStep(v) {
  const c = v.can.card, need = PICK_COUNT[c.tgt];
  if (UI.pick.length < need) return { step: "ps", cands: c.cands.filter(p => !UI.pick.includes(p)), label: need === 2 ? `대상 ${need}명을 골라요(${UI.pick.length}/2)` : "대상을 골라요" };
  if (c.tgt === "p3" && UI.to == null) return { step: "to", cands: c.recv.filter(p => !UI.pick.includes(p)), label: "총을 받을 사람을 골라요" };
  if (c.id === "herbalist" && UI.from == null && c.from.length > 1) return { step: "from", cands: c.from, label: "푯말을 옮겨 올 사람(지금 쉬는 사람)을 골라요" };
  return { step: "done", cands: [], label: "" };
}
function selection(v) {
  const c = v.can;
  if (c.side) return null;
  if (UI.cardOpen && c.card) { const s = cardStep(v); return { kind: "card", step: s.step, cands: s.cands, picked: [...UI.pick, ...(UI.to == null ? [] : [UI.to]), ...(UI.from == null ? [] : [UI.from])] }; }
  if (c.appoint) { const a = c.appoint; return { kind: "appoint", cands: [...new Set([...(a.lt || []), ...(a.nav || [])])], picked: [UI.lt, UI.nav].filter(x => x != null), badges: { [UI.lt]: "lt", [UI.nav]: "nav" } }; }
  if (c.tie) return { kind: "one", cands: c.tie.cands, picked: UI.pick };
  if (c.target) return { kind: "one", cands: c.target.cands, picked: UI.pick };
  if (c.ritual?.r === "convert") return { kind: "one", cands: c.ritual.list, picked: UI.pick };
  if (c.ritual?.r === "stash") return { kind: "stash", cands: c.ritual.cands, picked: Object.keys(UI.give).map(Number), counts: UI.give };
  return null;
}

// ───────── 선원 줄 ─────────
function crewCard(v, p, names, me, sel) {
  const q = v.players[p], known = v.me?.know?.[p], fin = v.final?.fac?.[p];
  const roles = [p === v.captain ? ["cap", "badge-cap", "선장"] : null, p === v.lt ? ["b-lt", "badge-lt", "부선장"] : null, p === v.nav ? ["b-nav", "badge-nav", "항해사"] : null].filter(Boolean);
  const pend = sel?.badges?.[p];
  const cand = sel?.cands.includes(p), picked = sel?.picked.includes(p);
  const holder = v.phase === "logbook" ? v.nav : v.captain;
  const tgs = v.rev && v.rev[p] ? `<span class="krk-tg" data-a="tg${p}">${img("gun")}<b>×${v.rev[p]}</b></span>` : "";
  const fist = v.commit && v.commit.ready.includes(p) ? `<span class="fist">${img("fist-blue")}정함</span>` : "";
  const not = q.not.length ? `<span class="stamp">${q.not.map(f => `${TEAM_KO[f]} 아님`).join("<br>")}</span>` : "";
  const cls = ["krk-p", v.win && fin && TEAM_OF[fin] === v.win ? "winner" : "", q.alive ? "" : "dead", p === me ? "me" : "", SOLO_PHASES.includes(v.phase) && v.turn.includes(p) ? "cur" : "", sel ? (cand ? "cand" : "nocand") : "", picked ? "picked" : "", q.mute ? "mute" : ""].join(" ");
  return `<li class="${cls}" data-p="${p}" style="--s:${SEAT[p]}" ${cand ? 'role="button" tabindex="0"' : ""}>
    <div class="face" data-k="ch${p}">${q.char ? img("ch-" + CHAR_ART[q.char], "art") : img("ch-back", "art")}
      ${q.char ? `<span class="cname">${CHAR_BY_ID[q.char].ko}</span>` : ""}
      <span class="roles">${roles.map(([a, f, t]) => `<img class="rb" data-a="${a}" src="${ART}${f}.webp" alt="${t}" title="${t}">`).join("")}${pend ? `<img class="rb pend" data-a="pend${pend}" src="${ART}badge-${pend}.webp" alt="" title="${pend === "lt" ? "부선장" : "항해사"}">` : ""}</span>
      ${q.off ? `<img class="offsign" data-a="off${p}" src="${ART}offduty.webp" alt="쉬는 사람" title="쉬는 사람">` : ""}
      ${fin ? img(CHIP_IMG[fin], "fchip") : known ? img(CHIP_IMG[known], "kchip") : ""}
      ${tgs}${fist}${not}
      ${sel?.counts?.[p] ? `<span class="give">+${sel.counts[p]}</span>` : ""}
      <div class="marks">${p === holder && !v.win ? `<img class="krk-bk" data-a="book" src="${ART}logbook-closed.webp" alt="일지" title="항해 일지">` : ""}${q.tok.map(t => `<img class="tk" src="${ART}${TOKEN_IMG[t]}.webp" alt="${ACT_KO[t]}" title="${ACT_KO[t]}">`).join("")}${!q.alive ? `<em class="out">탈락</em>` : ""}${q.mute && q.alive ? `<em class="mutetag">입막음</em>` : ""}</div>
    </div>
    <b class="who">${esc(names[p])}</b>
    <div class="stats"><span class="gn" data-k="g${p}">${img("gun")}<b>${q.guns}</b></span>
      <span class="res" data-a="res${p}">${q.resume.slice(-RES_SHOWN_MAX).map(c => navCard(c, "rc" + c.id, "mini")).join("")}</span></div>
  </li>`;
}

// ───────── 문구 ─────────
function say(v, names) {
  const n = i => esc(names[i]), can = v.can;
  switch (v.phase) {
    case "end": return `${TEAM_KO[v.win]} 승리: ${esc(v.why)}`;
    case "appoint":
      if (can.appoint) return can.appoint.need.length === 2 ? "부선장과 항해사를 정해요" : can.appoint.need[0] === "lt" ? "자문관이에요. 부선장을 정해요" : v.emergency ? "비상 항해예요. 항해사를 정해요" : "항해사를 정해요";
      return `${n(v.captain)}${jo(names[v.captain], "이/가")} 팀을 정하는 중${v.emergency ? "(비상 항해)" : ""}`;
    case "commit": return can.commit ? "충성을 보여라! 총을 몇 자루 낼지 몰래 정해요" : v.me?.committed ? "정했어요. 다른 사람을 기다려요" : "충성 시험 중이에요";
    case "shown": return "총이 공개됐어요. 카드 쓸 사람?";
    case "tie": return can.tie ? "동점이에요. 손을 내릴 사람을 골라요" : `동점: ${n(v.tie.chooser)}${jo(names[v.tie.chooser], "이/가")} 고르는 중`;
    case "draw": return "항로 카드를 뽑기 전이에요. 카드 쓸 사람?";
    case "deal": return can.keep ? "카드를 보고 한 장만 남겨요" : "선장과 부선장이 카드를 고르는 중";
    case "logbook": return can.nav ? "일지에서 선장에게 줄 카드를 골라요" : `항해사 ${n(v.nav)}${jo(names[v.nav], "이/가")} 일지를 보는 중`;
    case "target": return can.target ? `${ACT_KO[can.target.k] || NAV_KO[can.target.k]}: 대상을 골라요` : `선장 ${n(v.captain)}${jo(names[v.captain], "이/가")} ${ACT_KO[v.tgt?.k] || NAV_KO[v.tgt?.k]} 대상을 고르는 중`;
    case "ritual": return can.ritual ? `교단 의식 ${RITUAL_KO[v.ritual.r].name}: 몰래 처리해요` : "의식 중이에요. 모두 눈을 감아요";
    case "yellow": return "노란 카드 차례가 끝났어요. 카드 쓸 사람?";
    case "act": return v.side ? "카드를 확인하는 중이에요" : "처리하는 중";
  }
  return "";
}

function evLine(e, n) {
  const N = p => `<b>${esc(n[p])}</b>`;
  switch (e.k) {
    case "deal": return `${N(e.first)}의 선장 카드가 공개돼 첫 선장이 됐어요`;
    case "appoint": return `${N(e.cap)}: 부선장 ${e.lt >= 0 ? N(e.lt) : "없음"}, 항해사 ${e.nav >= 0 ? N(e.nav) : "없음"}${e.emergency ? "(비상)" : ""}`;
    case "consult": return `자문관 ${N(e.p)}${jo(n[e.p], "이/가")} 부선장 ${N(e.lt)}${jo(n[e.lt], "을/를")} 정했어요`;
    case "ready": return `${N(e.p)}${jo(n[e.p], "이/가")} 총을 정했어요`;
    case "reveal": return `총 공개: ${e.rev.map((k, p) => (k ? `${esc(n[p])} ${k}` : "")).filter(Boolean).join(", ") || "아무도 안 냈어요"}`;
    case "mutiny": return e.ok ? `반란 성공(${e.total}/${e.need})` : `반란 실패(${e.total}/${e.need})`;
    case "tie": return `동점: ${e.cands.map(p => N(p)).join(", ")}`;
    case "tieout": return `${N(e.chooser)}${jo(n[e.chooser], "이/가")} ${N(e.p)}${jo(n[e.p], "을/를")} 골라 손을 내리게 했어요`;
    case "captain": return `선장이 ${N(e.from)}에서 ${N(e.to)}${jo(n[e.to], "으로/로")} 바뀌었어요(${{ mutiny: "반란", drunk: "만취", cook: "요리장" }[e.why]})`;
    case "card": return `${N(e.p)}의 카드 ${CHAR_BY_ID[e.id].ko}${e.ps.length ? ": " + e.ps.map(p => N(p)).join(", ") : ""}${e.to != null ? " 받는 사람 " + N(e.to) : ""}`;
    case "nav": return `${N(e.cap)} 앞에 ${cardLong(e.card)} 카드가 공개됐어요`;
    case "move": return `배가 ${DIR_KO[e.color]}으로 갔어요${e.line ? "(보급선)" : ""}`;
    case "jump": return `항해사 ${N(e.p)}${jo(n[e.p], "이/가")} 명령을 거부하고 뛰어내렸어요`;
    case "target": return `${ACT_KO[e.w] || NAV_KO[e.w]}: ${N(e.p)}`;
    case "flog": return `${N(e.p)}${jo(n[e.p], "은/는")} ${TEAM_KO[e.not]}이 아니에요`;
    case "feed": return `${N(e.p)}${jo(n[e.p], "이/가")} 크라켄에게 바쳐졌어요`;
    case "ritual": return e.r ? `교단 의식: ${RITUAL_KO[e.r].name}` : "교단 의식 카드가 다 떨어졌어요";
    case "supply": return `총 이동: ${e.d.map(([p, k]) => `${esc(n[p])} ${k > 0 ? "+" : ""}${k}`).join(", ") || "없음"}`;
    case "off": return `쉬는 사람: ${e.off.map(p => N(p)).join(", ")}`;
    case "swap": return "부선장과 항해사 배지가 바뀌었어요";
    case "offmove": return `푯말이 ${N(e.from)}에서 ${N(e.to)}${jo(n[e.to], "으로/로")} 옮겨졌어요`;
    case "inst": return `${N(e.p)}${jo(n[e.p], "이/가")} 사주를 ${e.accept ? "받아들였어요" : "거절했어요"}`;
    case "end": return `끝: ${TEAM_KO[e.win]} 승리`;
    case "converted": return "당신은 교단의 신도가 됐어요";
    case "convertDone": return e.already ? `${N(e.p)}${jo(n[e.p], "은/는")} 이미 신도였어요` : `${N(e.p)}${jo(n[e.p], "을/를")} 개종했어요`;
    case "reshuffle": return `버림 더미를 섞어 새 더미 ${e.n}장`;
  }
  return "";
}

// ───────── 아래 칸: 지금 해야 할 일 ─────────
const bigCard = (c, i, on) => `<button class="pickcard${on ? " on" : ""}" data-keep="${i}" aria-label="${cardLong(c)}">${navCard(c, "rc" + c.id, "big")}</button>`;
const nameList = (list, names) => list.map(p => esc(names[p])).join(", ");

function sidePanel(v, names) {
  const sd = v.can.side;
  let inner = "", btns;
  if (sd.k === "cabin") inner = `<p>${esc(names[sd.p])}의 진영은 <b>${FACTION_KO[sd.f]}</b>${jo(FACTION_KO[sd.f], "이에요/예요")}. 다른 사람에게는 거짓말해도 돼요.</p>${img(CHIP_IMG[sd.f], "bigchip")}`;
  else if (sd.k === "mermaid") inner = `<div class="cards">${sd.cards.map(c => navCard(c, "", "big")).join("") || "<p>버린 카드가 없어요</p>"}</div>`;
  else if (sd.k === "scope" || sd.k === "look") inner = `<div class="cards">${navCard(sd.card, "", "big")}</div>`;
  else if (sd.k === "cultsearch") inner = `<ul class="cs">${sd.list.map(x => `<li>${img(CHIP_IMG[x.f], "chipsm")}<span>${esc(names[x.p])}</span><b>${FACTION_KO[x.f]}</b></li>`).join("")}</ul>`;
  else if (sd.k === "inst") inner = `<p><b>${esc(names[sd.by])}</b>의 카드예요. 가진 총을 모두 이번 반란에 더할래요?</p>`;
  if (sd.k === "scope" || sd.k === "look") btns = `<button data-side="keep">그대로 둬요</button><button class="ghost" data-side="discard">버려요</button>`;
  else if (sd.k === "inst") btns = `<button data-side="yes">더해요</button><button class="ghost" data-side="no">거절해요</button>`;
  else btns = `<button data-side="ack">확인했어요</button>`;
  return `<div class="krk-box side" data-a="side"><small>${SIDE_KO[sd.k]}</small>${inner}<div class="row">${btns}</div></div>`;
}

function windowBox(v) {
  const w = v.window, left = Math.max(0, w.until - Date.now()), full = WINDOW_MS[w.k], from = Math.min(1, left / full);
  const alive = v.players.filter(p => p.alive).length, sum = v.rev ? v.rev.reduce((a, b) => a + b, 0) : null;
  const tally = w.k === "shown" && sum != null ? `<p class="tally" data-a="tally">합계 <b>${sum}</b> / 필요 <b>${v.need}</b></p>` : "";
  return `<div class="krk-box win"><div class="winhead"><b>카드 쓸 사람?</b><small>${w.paused ? "누가 카드를 보는 중이라 멈췄어요" : `${w.ready.length}/${alive}명 넘김`}</small></div>
    <i class="krk-bar${w.paused ? " paused" : ""}" style="--from:${from.toFixed(3)};animation-duration:${left}ms"></i>${tally}
    <div class="row">${v.can.ready ? `<button class="ghost doready">카드 안 써요</button>` : ""}${v.can.card ? `<button class="usec">카드 쓰기</button>` : ""}</div></div>`;
}

function slotBtn(k, label, p, names, on) {
  return `<button class="slot${on ? " on" : ""}${p != null ? " set" : ""}" data-slot="${k}">${img("badge-" + k, "slotimg")}<span>${label}</span><b>${p != null ? esc(names[p]) : "누구로?"}</b></button>`;
}

function cardBox(v, names) {
  const c = v.can.card, ch = CHAR_BY_ID[c.id], st = cardStep(v);
  const picked = [...UI.pick, ...(UI.to == null ? [] : [UI.to]), ...(UI.from == null ? [] : [UI.from])];
  const ready = st.step === "done";
  return `<div class="krk-box usebox"><div class="usehead">${charThumb(c.id, "sm")}<div><b>${ch.ko}</b><p>${esc(ch.text)}</p></div></div>
    ${st.label ? `<p class="step">선원 줄에서 ${st.label}</p>` : ""}${picked.length ? `<p class="picked">고른 사람: ${nameList(picked, names)}</p>` : ""}
    <div class="row"><button class="usego" ${ready ? "" : "disabled"}>쓸게요</button><button class="ghost usex">취소</button></div></div>`;
}

function doArea(v, names) {
  const can = v.can;
  if (v.phase === "end") return `<div class="krk-box idle"><p>판이 끝났어요. 위 선원 줄에서 모두의 진영을 봐요</p></div>`;
  if (can.side) return sidePanel(v, names);
  if (UI.cardOpen && can.card) return cardBox(v, names);
  let h = "";
  if (can.appoint) {
    const a = can.appoint;
    h = `<div class="krk-box appoint"><div class="slots">${a.need.includes("lt") ? slotBtn("lt", "부선장", UI.lt, names, UI.slot === "lt") : ""}${a.need.includes("nav") ? slotBtn("nav", "항해사", UI.nav, names, UI.slot === "nav") : ""}</div>
      <p class="step">자리를 고르고 선원 줄에서 사람을 눌러요${v.off.length ? ". 쉬는 푯말이 있는 사람은 못 해요" : ""}</p>
      <div class="row"><button class="doappoint" ${a.need.every(k => UI[k] != null) ? "" : "disabled"}>이대로 출항</button></div></div>`;
  } else if (can.commit) {
    const { min, max } = can.commit, n = Math.min(max, Math.max(min, UI.n));
    h = `<div class="krk-box commit"><p class="step">필요한 총은 ${v.need}자루예요. 몇 자루 낼지 몰래 정해요${min ? `(${min}자루는 꼭 내요)` : ""}</p>
      <div class="gunrow" data-a="gunrow">${Array.from({ length: max }, (_, i) => `<span class="gslot${i < n ? " on" : ""}" data-i="${i + 1}">${img("gun")}</span>`).join("")}</div>
      <div class="rangerow"><input class="gunrange" type="range" min="${min}" max="${max}" step="1" value="${n}" aria-label="낼 총 수"><b class="cnum">${n}</b><button class="docommit">주먹 쥐기</button></div></div>`;
  } else if (v.window) h = windowBox(v);
  else if (can.tie) h = `<div class="krk-box"><p class="step">선원 줄에서 손을 내릴 사람을 눌러요</p><div class="row"><button class="dotie" ${UI.pick.length ? "" : "disabled"}>이 사람이 내려요</button></div></div>`;
  else if (can.keep) {
    h = `<div class="krk-box keep"><div class="cards two">${can.keep.cards.map((c, i) => bigCard(c, i, UI.pick[0] === i)).join("")}</div><p class="step">한 장을 남기면 나머지는 버려요</p>
      <div class="row"><button class="dokeep" ${UI.pick.length ? "" : "disabled"}>이 카드를 남겨요</button>${can.keep.redo ? `<button class="ghost doredo">모두 버리고 새로 뽑아요</button>` : ""}</div></div>`;
  } else if (can.nav) {
    h = `<div class="krk-box nav"><div class="bookopen" data-a="bookopen">${img("logbook-open", "bookimg")}<div class="fanc">${can.nav.cards.map((c, i) => bigCard(c, i, UI.pick[0] === i)).join("")}</div></div>
      <div class="row"><button class="donav" ${UI.pick.length ? "" : "disabled"}>이 카드를 선장에게</button><button class="ghost dojump">${UI.jump ? "정말 뛰어내려요" : "명령 거부"}</button></div></div>`;
  } else if (can.target) h = `<div class="krk-box"><p class="step">${ACT_KO[can.target.k] || NAV_KO[can.target.k]}: 선원 줄에서 사람을 눌러요</p><div class="row"><button class="dotarget" ${UI.pick.length ? "" : "disabled"}>이 사람으로</button></div></div>`;
  else if (can.ritual) {
    const r = can.ritual;
    if (r.r === "convert") h = r.list.length ? `<div class="krk-box"><p class="step">개종할 사람을 선원 줄에서 눌러요. 그 사람에게만 알려요</p><div class="row"><button class="doconvert" ${UI.pick.length ? "" : "disabled"}>개종해요</button></div></div>` : `<div class="krk-box"><p class="step">개종할 수 있는 사람이 없어요</p><div class="row"><button class="doconvert" data-none="1">확인했어요</button></div></div>`;
    if (r.r === "stash") { const used = Object.values(UI.give).reduce((a, b) => a + b, 0); h = `<div class="krk-box"><p class="step">총 ${r.total}자루를 나눠 줘요(${used}/${r.total}). 사람을 누를 때마다 한 자루씩</p><div class="row"><button class="dostash" ${used === r.total ? "" : "disabled"}>나눠 줘요</button><button class="ghost dogiveclear">다시</button></div></div>`; }
  } else {
    const wait = v.phase === "commit" ? `아직 정하는 중: ${nameList(v.commit.who.filter(p => !v.commit.ready.includes(p)), names) || "없음"}` : v.phase === "ritual" ? "교단의 일이라 모두 눈을 감아요" : "";
    h = `<div class="krk-box idle"><p>${wait || say(v, names)}</p>${v.can.card ? `<div class="row"><button class="usec">카드 쓰기</button></div>` : ""}</div>`;
  }
  const quiet = v.phase === "deal" || v.phase === "logbook" ? `<p class="krk-quiet">말 금지: 선장, 부선장, 항해사는 카드를 공개하기 전까지 말하지 않아요</p>` : "";
  return quiet + h;
}

function mineBlock(v, names, mine) {
  if (!mine) return `<div class="krk-mine spect"><p>구경하는 중이에요</p></div>`;
  const ch = CHAR_BY_ID[mine.char.id], fac = mine.faction;
  return `<div class="krk-mine">
    <button class="chipbtn" data-a="chip" aria-label="내 진영 주머니">${img(CHIP_IMG[fac], "chipimg")}<b>${FACTION_KO[fac]}</b></button>
    <button class="mycard" data-sheet="card">${charThumb(mine.char.id, "sm")}<span><b>${ch.ko}</b><small>${mine.char.up ? "공개했어요" : "나만 봐요"}</small></span></button>
    <span class="myguns" data-a="myguns">${Array.from({ length: Math.min(GUNS_SHOWN_MAX, v.players[mine.seat].guns) }, () => img("gun")).join("")}<b>${v.players[mine.seat].guns}</b></span>
    ${v.can.card && !v.window ? `<button class="usec mini">카드 쓰기</button>` : ""}
  </div>`;
}

// 눌러서 여는 바닥 창: 진영 주머니, 내 카드 읽기, 사람 정보
function sheetHtml(v, names, mine, me) {
  if (!UI.sheet) return "";
  let body = "";
  if (UI.sheet === "pouch" && mine) {
    const fac = mine.faction, know = Object.entries(mine.know);
    body = `<div class="pouch">${img(CHIP_IMG[fac], "bigchip")}<h3>나는 ${FACTION_KO[fac]}${mine.orig !== fac ? `(원래 ${FACTION_KO[mine.orig]})` : ""}</h3><p>${GOAL_KO[fac]}</p>${know.length ? `<p>아는 사람: ${know.map(([p, f]) => `${esc(names[p])} ${FACTION_KO[f]}`).join(", ")}</p>` : ""}</div>`;
  } else if (UI.sheet === "card" && mine) {
    const ch = CHAR_BY_ID[mine.char.id];
    body = `<div class="readcard">${charThumb(mine.char.id, "lg")}<div><h3>${ch.ko}</h3><p>${esc(ch.text)}</p><p class="dim">${mine.char.up ? "이미 공개한 카드예요" : "나만 보는 카드예요. 쓰면 모두에게 공개돼요"}</p></div></div>`;
  } else if (UI.sheet.startsWith("p")) {
    const p = +UI.sheet.slice(1), q = v.players[p], k = v.me?.know?.[p];
    body = `<div class="pinfo"><h3>${esc(names[p])}${p === me ? "(나)" : ""}</h3>
      <p>총 ${q.guns}자루${q.alive ? "" : ", 탈락"}${q.mute ? ", 입막음" : ""}${q.off ? ", 이번 항해는 쉬어요" : ""}</p>
      ${k ? `<p>내가 아는 진영: ${FACTION_KO[k]}</p>` : ""}
      ${q.not.length ? `<p>채찍질 결과: ${q.not.map(f => `${TEAM_KO[f]} 아님`).join(", ")}</p>` : ""}
      ${q.tok.length ? `<p>푯말: ${q.tok.map(t => ACT_KO[t]).join(", ")}</p>` : ""}
      <p>카드: ${q.char ? CHAR_BY_ID[q.char].ko : "아직 안 썼어요"}</p>
      <p>이력 카드: ${q.resume.length ? q.resume.map(cardLong).join(" / ") : "없음"}</p></div>`;
  }
  return `<div class="sheet krk-sheet"><div class="in">${body}<button class="ghost x">닫기</button></div></div>`;
}

function topStrip(v, names) {
  const cap = fxCaption();
  return `<header class="krk-top${cap ? " news" : ""}"><p class="say">${cap || say(v, names)}</p>
    <dl class="stats4"><div><dt>라운드</dt><dd>${v.round}</dd></div><div data-a="deck"><dt>더미</dt><dd>${v.deckN}</dd></div><div data-a="disc"><dt>버림</dt><dd>${v.discN}</dd></div><div data-a="supply"><dt>창고</dt><dd>${v.supply}</dd></div></dl></header>`;
}

export default {
  id: "kraken", name: "안개 바다 항해", color: "#8b5cf0", min: 5, max: 11, time: "15~25분", solo: 7,
  sub: "몰래 선원, 해적, 교단으로 나뉘어 배를 자기 목적지로 몰아요. 반란과 능력 카드로 말을 섞는 정체 숨기기 게임",
  setup, view, turn, apply, over, nextTick, tick, bot, badge, endWait,
  quietTurn: true,   // 차례가 없는 게임이라 앱의 "내 차례" 알림과 이름표 표시를 끈다
  css: true,
  render(el, v, me, send, ui) {
    const names = ui.names, mine = v.me;
    const key = JSON.stringify([v.gid, v.phase, v.can]);
    if (UI.key !== key) { UI.key = key; Object.assign(UI, { pick: [], to: null, from: null, lt: null, nav: null, slot: "lt", n: mine?.draft ?? 0, cardOpen: false, give: {}, jump: false }); }
    const re = () => this.render(el, v, me, send, ui);
    ingest(v, me, names, re, e => evLine(e, names));
    if (el.addEventListener && !el._krkErr) { el._krkErr = true; el.addEventListener("error", e => { if (/^(img|image)$/i.test(e.target.tagName)) e.target.classList.add("noart"); }, true); }
    const sel = selection(v);
    const order = ui.order || v.players.map((_, i) => i);
    const lines = v.log.slice(-14).reverse().map(e => evLine(e, names)).filter(Boolean);
    const cols = Math.ceil(order.length / Math.ceil(order.length / GRID_COLS_MAX));
    el.innerHTML = `<div class="krk" data-phase="${v.phase}" data-map="${v.map}">
      ${topStrip(v, names)}
      <section class="krk-sea">${boardSvg(boardView(v), { node: UI.node })}</section>
      <ul class="krk-crew" style="--cols:${cols}">${order.map(p => crewCard(v, p, names, me, sel)).join("")}</ul>
      ${mineBlock(v, names, mine)}
      <section class="krk-do${fxBusy() ? " fxwait" : ""}">${doArea(v, names)}</section>
      <ol class="log">${lines.map(l => `<li>${l}</li>`).join("")}</ol>
      ${sheetHtml(v, names, mine, me)}
    </div>`;
    const $ = s => el.querySelector(s), $$ = s => el.querySelectorAll(s);
    // 판: 칸을 누르면 화살표 도착지 말풍선
    $$("[data-node]").forEach(n => n.onclick = () => { UI.node = UI.node === n.dataset.node ? null : n.dataset.node; re(); });
    $(".krk-sea")?.addEventListener("click", e => { if (UI.node && !e.target.closest("[data-node]")) { UI.node = null; re(); } });
    // 선원 줄: 고르기 모드면 선택, 아니면 정보 창
    $$(".krk-p").forEach(li => li.onclick = () => {
      const p = +li.dataset.p;
      if (!sel) { UI.sheet = "p" + p; return re(); }
      if (!sel.cands.includes(p)) return ui.toast?.(v.players[p].off && sel.kind === "appoint" ? "쉬는 사람이라 정할 수 없어요" : "지금은 고를 수 없는 사람이에요");
      if (sel.kind === "appoint") {
        const slot = UI.slot, from = $(`[data-slot="${slot}"]`)?.getBoundingClientRect();
        const list = v.can.appoint[slot];
        if (!list?.includes(p)) return ui.toast?.(slot === "lt" ? "부선장은 될 수 없는 사람이에요" : "항해사는 될 수 없는 사람이에요");
        const other = slot === "lt" ? "nav" : "lt";
        if (UI[other] === p) UI[other] = null;
        UI[slot] = p;
        const next = v.can.appoint.need.find(k => UI[k] == null); if (next) UI.slot = next;
        re(); flyBadge(slot, p, from);
        return;
      }
      if (sel.kind === "one") UI.pick = UI.pick[0] === p ? [] : [p];
      else if (sel.kind === "stash") { const tot = Object.values(UI.give).reduce((a, b) => a + b, 0); if (tot < v.can.ritual.total) UI.give[p] = (UI.give[p] || 0) + 1; }
      else if (sel.kind === "card") { if (sel.step === "ps") UI.pick = [...UI.pick, p]; else if (sel.step === "to") UI.to = p; else if (sel.step === "from") UI.from = p; }
      re();
    });
    $$("[data-slot]").forEach(b => b.onclick = () => { UI.slot = b.dataset.slot; re(); });
    $$("[data-keep]").forEach(b => b.onclick = () => { UI.pick = [+b.dataset.keep]; UI.jump = false; re(); });
    const range = $(".gunrange");
    if (range) {
      const paint = n => { UI.n = n; $$(".gslot").forEach(g => g.classList.toggle("on", +g.dataset.i <= n)); $(".cnum").textContent = n; };
      range.oninput = () => paint(+range.value);
      $$(".gslot").forEach(g => g.onclick = () => { const n = Math.max(+range.min, +g.dataset.i === UI.n ? +g.dataset.i - 1 : +g.dataset.i); range.value = n; paint(n); });
    }
    $$("[data-side]").forEach(b => b.onclick = () => { const k = b.dataset.side; send(k === "keep" ? { t: "side", discard: false } : k === "discard" ? { t: "side", discard: true } : k === "yes" ? { t: "side", accept: true } : k === "no" ? { t: "side", accept: false } : { t: "ack" }); });
    $$("[data-sheet]").forEach(b => b.onclick = () => { UI.sheet = b.dataset.sheet; re(); });
    $(".chipbtn")?.addEventListener("click", () => { UI.sheet = "pouch"; re(); });
    $(".krk-sheet")?.addEventListener("click", e => { if (e.target.classList.contains("krk-sheet") || e.target.classList.contains("x")) { UI.sheet = null; re(); } });
    $(".doappoint")?.addEventListener("click", () => { const m = { t: "appoint" }; v.can.appoint.need.forEach(k => { m[k] = UI[k]; }); send(m); });
    $(".docommit")?.addEventListener("click", () => send({ t: "commit", n: Math.min(v.can.commit.max, Math.max(v.can.commit.min, UI.n)) }));
    $(".dotie")?.addEventListener("click", () => send({ t: "tie", p: UI.pick[0] }));
    $(".dokeep")?.addEventListener("click", () => send({ t: "keep", i: UI.pick[0] }));
    $(".doredo")?.addEventListener("click", () => send({ t: "redo" }));
    $(".donav")?.addEventListener("click", () => send({ t: "nav", i: UI.pick[0] }));
    $(".dojump")?.addEventListener("click", () => { if (UI.jump) send({ t: "jump" }); else { UI.jump = true; re(); } });
    $(".dotarget")?.addEventListener("click", () => send({ t: "target", p: UI.pick[0] }));
    $(".doconvert")?.addEventListener("click", e => send({ t: "ritual", p: e.currentTarget.dataset.none ? -1 : UI.pick[0] }));
    $(".dostash")?.addEventListener("click", () => send({ t: "ritual", give: { ...UI.give } }));
    $(".dogiveclear")?.addEventListener("click", () => { UI.give = {}; re(); });
    $(".doready")?.addEventListener("click", () => send({ t: "ready" }));
    $$(".usec").forEach(b => b.onclick = () => { UI.cardOpen = true; UI.pick = []; UI.to = null; UI.from = null; re(); });
    $(".usex")?.addEventListener("click", () => { UI.cardOpen = false; UI.pick = []; UI.to = null; UI.from = null; re(); });
    $(".usego")?.addEventListener("click", () => {
      const c = v.can.card, m = { t: "card", ps: [...UI.pick] };
      if (UI.to != null) m.to = UI.to;
      if (c.id === "herbalist") m.from = UI.from ?? c.from[0];
      send(m);
    });
    runFx(el);
    // 폰처럼 판이 한 화면에 다 안 들어가면: 내가 정할 일이 새로 생기고 연출이 끝났을 때 아래 칸이 보이게 한 번 내려 준다
    if (ACT_KEYS.some(k => v.can[k]) && !fxBusy() && UI.shown !== UI.key) {
      UI.shown = UI.key;
      const box = $(".krk-do"), r = box?.getBoundingClientRect(), stage = el.getBoundingClientRect?.(), head = $(".krk-top")?.getBoundingClientRect(); // 위 띠는 붙어 있어서 그 아래부터 보이는 자리다
      // 내리기는 다음 그림에서: 같은 틀에서 내리면 앱의 미끄러짐(FLIP)이 스크롤만큼 조각을 날려 보낸다
      if (r && stage && (r.bottom > stage.bottom + 2 || r.top < (head?.bottom ?? stage.top))) requestAnimationFrame(() => box.isConnected && box.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    }
  }
};
