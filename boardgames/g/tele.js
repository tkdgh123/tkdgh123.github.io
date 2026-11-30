// 그림 전화 — 제시어를 그리면 옆 사람이 그림만 보고 낱말을 쓰고, 다음 사람은 그 낱말을 또 그린다. 한 바퀴 돌면 처음 낱말이 어떻게 변했는지 같이 본다 (4~8명)
// 점수 없이 웃는 게임. 봇 없음. 그림은 240×240 JPEG로 줄여서 보냄.
import { esc, shuffle, SEAT, rim } from "../lib.js";
import { WORDS } from "./words.js";

const DRAW_S = 80, GUESS_S = 40;
const holder = (s, b, k) => (b + k - 1) % s.n;   // k번째 단계에 b번 책을 든 사람
const bookOf = (s, p, k) => (p - k + 1 + s.n * 2) % s.n;
const kind = k => k % 2 ? "draw" : "guess";

function startStep(s, now) { s.sub = {}; s.deadline = now + (kind(s.step) === "draw" ? DRAW_S : GUESS_S) * 1000; }
function submit(s, p, v) {
  const b = bookOf(s, p, s.step);
  s.books[b].push({ t: kind(s.step), by: p, v });
  s.sub[p] = true;
}
function advance(s, now) {
  if (Object.keys(s.sub).length < s.n) return;
  if (s.step >= s.n) { s.phase = "show"; s.showB = 0; s.showI = 0; return; }
  s.step++; startStep(s, now);
}

export default {
  id: "tele", name: "그림 전화", color: "#7a4fb0", min: 4, max: 8, time: "20분", party: true,
  sub: "제시어를 그리면 옆 사람은 그림만 보고 맞히고, 다음 사람은 그걸 또 그려요. 끝에 같이 넘겨 봐요",
  setup(n, rng, ctx) {
    const pool = shuffle([...WORDS], rng);
    return { n, phase: "pick", offers: Array.from({ length: n }, () => pool.splice(0, 2)), books: Array.from({ length: n }, () => []), step: 0, sub: {}, deadline: null, showB: 0, showI: 0 };
  },
  view(s) {
    const o = { n: s.n, phase: s.phase, step: s.step, sub: Object.keys(s.sub).map(Number), deadline: s.deadline, showB: s.showB, showI: s.showI, turn: this.turn(s), kind: s.step ? kind(s.step) : "pick" };
    if (s.phase === "show" || s.phase === "end") o.books = s.books.map((b, i) => s.phase === "end" || i < s.showB ? b : i === s.showB ? b.slice(0, s.showI + 1) : []);
    return o;
  },
  secret(s, seat) {
    if (seat < 0) return {};
    if (s.phase === "pick") return { offer: s.offers[seat], picked: s.books[seat].length > 0 };
    if (s.phase === "play") { const b = bookOf(s, seat, s.step), prev = s.books[b][s.books[b].length - (s.sub[seat] ? 2 : 1)]; return { task: { kind: kind(s.step), prev: prev?.v ?? "", done: !!s.sub[seat] } }; }
    return {};
  },
  turn(s) {
    if (s.phase === "pick") return [...Array(s.n).keys()].filter(p => !s.books[p].length);
    if (s.phase === "play") return [...Array(s.n).keys()].filter(p => !s.sub[p]);
    if (s.phase === "show") return [0];
    return [];
  },
  apply(s, seat, a, ctx) {
    if (s.phase === "pick") {
      if (a.t !== "pick" || s.books[seat].length || !s.offers[seat].includes(a.w)) throw new Error("두 낱말 중 하나를 골라요");
      s.books[seat].push({ t: "word", by: seat, v: a.w });
      if (s.books.every(b => b.length)) { s.phase = "play"; s.step = 1; startStep(s, ctx.now); }
      return;
    }
    if (s.phase === "play") {
      if (s.sub[seat]) throw new Error("이미 냈어요");
      if (kind(s.step) === "draw") { if (a.t !== "draw" || typeof a.img !== "string" || (a.img && !a.img.startsWith("data:image/")) || a.img.length > 120000) throw new Error("그림이 너무 크거나 이상해요"); submit(s, seat, a.img); }
      else { if (a.t !== "guess") throw new Error("낱말을 적어요"); submit(s, seat, String(a.w || "").trim().slice(0, 20) || "(모르겠음)"); }
      return advance(s, ctx.now);
    }
    if (s.phase === "show") {
      if (seat !== 0 || a.t !== "next") throw new Error("방장이 넘겨요");
      if (s.showI < s.books[s.showB].length - 1) s.showI++;
      else if (s.showB < s.n - 1) { s.showB++; s.showI = 0; }
      else s.phase = "end";
      return;
    }
    throw new Error("지금은 할 수 없어요");
  },
  nextTick(s, now) { return s.phase === "play" && s.deadline ? s.deadline - now : null; },
  tick(s, ctx) {
    if (s.phase !== "play" || ctx.now < s.deadline) return false;
    for (let p = 0; p < s.n; p++) if (!s.sub[p]) submit(s, p, kind(s.step) === "draw" ? "" : "(시간이 다 됨)");
    advance(s, ctx.now); return true;
  },
  over(s) { return s.phase === "end" ? { text: "다 같이 넘겨 봤어요", rank: [...Array(s.n).keys()].map(p => [p, "함께 웃음"]) } : null; },
  bot(s, seat, rng) {
    if (s.phase === "pick") return { delay: 500, a: { t: "pick", w: s.offers[seat][0] } };
    if (s.phase === "play") return { delay: 600, a: kind(s.step) === "draw" ? { t: "draw", img: "" } : { t: "guess", w: WORDS[Math.floor(rng() * WORDS.length)] } };
    if (s.phase === "show") return { delay: 300, a: { t: "next" } };
  },
  css: true,
  render(el, v, me, send, ui) {
    const n = ui.names;
    const left = v.deadline ? Math.max(0, Math.ceil((v.deadline - Date.now()) / 1000)) : 0;
    const total = v.kind === "draw" ? DRAW_S : GUESS_S;
    const t = v.task;
    const drawing = v.phase === "play" && t && t.kind === "draw" && !t.done;
    const guessing = v.phase === "play" && t && t.kind === "guess" && !t.done;
    let say, page = "", acts = "";
    if (v.phase === "pick") {
      say = v.picked ? "골랐어요. 다른 사람을 기다려요" : "그릴 제시어를 골라요. 남에게는 비밀이에요";
      page = v.picked ? `<div class="tpage note"><b>다른 사람을 기다려요</b></div>` : `<div class="tpage offers">${(v.offer || []).map(w => `<button class="tword" data-w="${esc(w)}"><small>제시어</small><b>${esc(w)}</b></button>`).join("")}</div>`;
    } else if (v.phase === "play" && t) {
      const bar = `<div class="ttime" data-dl="${v.deadline}" data-total="${total}"><i style="width:${Math.min(100, left / total * 100)}%"></i><span>${left}초</span></div>`;
      if (t.done) { say = `냈어요. ${v.n - v.sub.length}명을 기다려요`; page = `<div class="tpage note"><b>다른 사람을 기다려요</b>${bar}</div>`; }
      else if (t.kind === "draw") {
        say = "낱말을 그림으로 그려요. 글자는 쓰지 않아요";
        page = `<div class="tpage"><div class="tcap"><small>그릴 낱말</small><b>${esc(t.prev)}</b></div>${bar}<div class="tpad" id="padw"></div>
          <div class="ttools"><span class="tcol">${COLORS.map((c, i) => `<button class="${UI.ci === i ? "on" : ""}" data-ci="${i}" style="--c:${c}" aria-label="색 ${i + 1}"></button>`).join("")}</span><button class="tw${UI.bw ? " on" : ""}" data-bw="1">굵게</button><button class="ghost clr">다 지우기</button></div></div>`;
        acts = `<div class="acts"><button class="sendd">다 그렸어요</button></div>`;
      } else {
        say = "그림을 보고 무엇인지 적어요";
        page = `<div class="tpage">${bar}<div class="tpic">${t.prev ? `<img src="${t.prev}" alt="앞사람 그림">` : `<span>앞사람이 시간 안에 못 그렸어요</span>`}</div>
          <form class="tform"><input name="w" maxlength="20" placeholder="이 그림은?" autocomplete="off"><button>내기</button></form></div>`;
      }
    } else if (v.phase === "play") { say = "구경 중이에요"; page = `<div class="tpage note"><b>구경 중이에요</b></div>`; }
    else {
      say = v.phase === "end" ? "다 넘겨 봤어요" : `${esc(n[v.showB])}의 책 (${v.showB + 1}/${v.n})`;
      const ent = e => `<div class="tent ${e.t}" style="--s:${SEAT[e.by]}"><small>${esc(n[e.by])}, ${e.t === "word" ? "제시어" : e.t === "draw" ? "그림" : "추측"}</small>${e.t === "draw" ? (e.v ? `<img src="${e.v}" alt="그림">` : `<span class="dim">(빈 그림)</span>`) : `<p>${esc(e.v)}</p>`}</div>`;
      const one = i => { const b = (v.books || [])[i]; return b && b.length ? `<div class="tbook${i === v.showB && v.phase === "show" ? " now" : ""}"><h4 style="--s:${SEAT[i]}">${esc(n[i])}의 책</h4><div class="tents">${b.map((e, k) => `<span data-k="e${i}-${k}" data-anim="slide">${ent(e)}</span>`).join("")}</div></div>` : ""; };
      page = `<div class="tpage books">${v.phase === "show" ? one(v.showB) : (v.books || []).map((_, i) => one(i)).join("")}</div>`;
      acts = v.phase === "show" && ui.isHost ? `<div class="acts"><button class="nx">다음 장</button></div>` : v.phase === "show" ? `<p class="dim">방장이 넘겨요</p>` : "";
    }
    const seat = p => `<span class="tbk${v.sub.includes(p) || (v.phase === "pick" && !v.turn.includes(p)) ? " ok" : ""}"></span><small>${v.phase === "show" || v.phase === "end" ? "" : v.sub.includes(p) || (v.phase === "pick" && !v.turn.includes(p)) ? "냈어요" : v.phase === "pick" ? "고르는 중" : v.kind === "draw" ? "그리는 중" : "쓰는 중"}</small>`;
    const keep = drawing && UI.step === v.step ? UI.canvas : null;
    el.innerHTML = `<div class="telet"><p class="say">${say}${v.phase === "play" ? `<small>${v.step}/${v.n}단계, ${v.kind === "draw" ? "그리기" : "맞히기"}</small>` : ""}</p>
      ${rim(v, me, ui, seat).replace('class="rim"', `class="rim${v.n > 6 ? " many" : ""}"`)}
      <div class="tmid mid"><div class="tbook-pad">${page}</div></div>${acts}</div>`;
    el.querySelectorAll("[data-w]").forEach(b => b.onclick = () => send({ t: "pick", w: b.dataset.w }));
    el.querySelector(".nx")?.addEventListener("click", () => send({ t: "next" }));
    const gi = el.querySelector(".tform input");
    if (gi) { // 다른 사람이 낼 때마다 화면이 다시 그려져도 적던 글자가 남게
      gi.value = UI.g[v.step] || ""; if (UI.focus) { gi.focus(); gi.setSelectionRange(gi.value.length, gi.value.length); }
      gi.oninput = () => UI.g[v.step] = gi.value; gi.onfocus = () => UI.focus = true; gi.onblur = () => UI.focus = false;
    }
    el.querySelector(".tform")?.addEventListener("submit", e => { e.preventDefault(); if (!e.target.w.value.trim()) return e.target.w.focus(); UI.focus = false; send({ t: "guess", w: new FormData(e.target).get("w") }); });
    const pw = el.querySelector("#padw");
    if (pw) {
      const cv = keep || makeCanvas();
      UI.canvas = cv; UI.step = v.step; pw.appendChild(cv);
      el.querySelector(".clr").onclick = () => { const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); };
      el.querySelector(".sendd").onclick = () => send({ t: "draw", img: cv.toDataURL("image/jpeg", .6) });
      el.querySelectorAll("[data-ci]").forEach(b => b.onclick = () => { UI.ci = +b.dataset.ci; el.querySelectorAll("[data-ci]").forEach(x => x.classList.toggle("on", x === b)); });
      el.querySelector("[data-bw]").onclick = e => { UI.bw = !UI.bw; e.currentTarget.classList.toggle("on", UI.bw); };
      // 스케치북 종이는 남는 자리에 맞춰 정사각형으로
      const fit = () => { const m = el.querySelector(".tpage"); if (!m || !pw.isConnected) return; const r = m.getBoundingClientRect(), o = pw.getBoundingClientRect(); const side = Math.max(120, Math.min(r.width - 8, r.bottom - o.top - 56)); pw.style.setProperty("--side", side + "px"); };
      fit(); requestAnimationFrame(fit);
    }
    clearInterval(UI.t);
    if (v.phase === "play") UI.t = setInterval(() => {
      const b = el.querySelector(".ttime");
      if (!b || !v.deadline) return clearInterval(UI.t);
      const s = Math.max(0, Math.ceil((v.deadline - Date.now()) / 1000));
      b.querySelector("span").textContent = s + "초"; b.querySelector("i").style.width = Math.min(100, s / +b.dataset.total * 100) + "%"; b.classList.toggle("low", s <= 10);
    }, 1000);
  }
};
const COLORS = ["#16181d", "#d9472b", "#2f6fb0", "#3c8d5a", "#e0a526"];
const UI = { canvas: null, step: -1, t: 0, g: {}, focus: false, ci: 0, bw: false };
function makeCanvas() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 240;
  const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 240, 240);
  g.lineCap = g.lineJoin = "round";
  let last = null;
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 240 / r.width, (e.clientY - r.top) * 240 / r.height]; };
  const pen = () => { g.lineWidth = UI.bw ? 7 : 3.2; g.strokeStyle = g.fillStyle = COLORS[UI.ci]; };
  cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); last = at(e); pen(); g.beginPath(); g.arc(last[0], last[1], g.lineWidth / 2, 0, 7); g.fill(); });
  cv.addEventListener("pointermove", e => { if (!last) return; const p = at(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; });
  const up = () => last = null;
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.style.touchAction = "none";
  return cv;
}
