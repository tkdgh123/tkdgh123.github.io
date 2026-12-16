// CBT 화면(cbt.css)의 움직임: 시계, 답안 표기란, 쪽 넘기기, 제출, 채점.
// 문제, 보기, 해설, 정답은 HTML에 적혀 있어요. 정답 적는 법과 저장하는 자리("cert-exam:<이름>")는 exam.js와 같아서
// 공부 칸 첫 화면의 점수와 전에 본 기록이 그대로 이어져요. 여기서 더 적는 것은 체크한 문항(marked)과 보던 문항(at)이에요.
// 실기 문항은 article의 data-points가 배점이에요. 필기는 문항 수로 100점을 나눠요.
(() => {
  const root = document.querySelector("main.cbt");
  if (!root) return;
  const LOW_TIME = 10 * 60 * 1000;      // 남은 시간이 붉어지고 알림이 뜨는 때
  const NOTICE_STAYS = 4000;
  const WRITE_MIN = 90, ASK_MIN = 160;  // 실기에서 답안 칸과 문제 칸을 이보다 작게 끌 수 없어요(px)

  const storeKey = "cert-exam:" + root.dataset.exam;
  const minutes = Number(root.dataset.minutes), passScore = Number(root.dataset.pass);
  const essay = root.classList.contains("essay");
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const cards = $$(".q"), rows = $$(".omr li"), nums = $$(".pick li");
  const paper = $(".paper"), pick = $(".pick"), omr = $(".omr"), clock = $(".clock"), notice = $(".notice");
  const phone = matchMedia("(max-width: 760px)");

  let state = { answers: {}, marked: [], endAt: 0, submitted: false, history: [] };
  try { Object.assign(state, JSON.parse(localStorage.getItem(storeKey) || "{}")); } catch { /* 깨진 기록이면 새로 시작해요 */ }
  const save = () => localStorage.setItem(storeKey, JSON.stringify(state));
  const stage = name => {
    root.dataset.stage = name;
    pick.classList.remove("open"); omr.classList.remove("open");
    $$("dialog[open]").forEach(d => d.close());
  };

  // ---- 답 ----
  const squash = (s, ci) => { const t = s.replace(/\s+/g, "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'"); return ci ? t.toLowerCase() : t; };
  const inputs = c => [...c.querySelectorAll("input[data-accept]")];
  const hits = (inp, value) => inp.dataset.accept.split("|").some(k => squash(k, "ci" in inp.dataset) === squash(value || "", "ci" in inp.dataset));
  const answered = c => { const a = state.answers[c.id]; return essay ? Array.isArray(a) && a.some(v => v.trim()) : a != null; };
  const isRight = c => {
    const a = state.answers[c.id];
    return essay ? Array.isArray(a) && inputs(c).every((inp, i) => hits(inp, a[i])) : a === Number(c.dataset.answer);
  };

  function paint() {
    let got = 0;
    cards.forEach((c, i) => {
      const a = state.answers[c.id], has = answered(c), flag = state.marked.includes(c.id);
      if (has) got++;
      rows[i].classList.toggle("got", has);
      nums[i].classList.toggle("got", has);
      nums[i].classList.toggle("flag", flag);
      for (const box of [c.querySelector(".chk"), rows[i].querySelector(".chk")]) box.setAttribute("aria-pressed", String(flag));
      if (essay) return;
      c.querySelectorAll(".opts button").forEach((b, k) => { b.classList.toggle("picked", a === k + 1); b.setAttribute("aria-pressed", String(a === k + 1)); });
      rows[i].querySelectorAll(".marks button").forEach((b, k) => b.setAttribute("aria-pressed", String(a === k + 1)));
    });
    $("[data-out=left]").textContent = cards.length - got;
    $("[data-out=flagged]").textContent = state.marked.length;
    $(".ask .blank").hidden = got === cards.length;
    $(".ask .blank b").textContent = cards.length - got;
  }

  function choose(i, n) {
    if (state.submitted) return;
    const id = cards[i].id;
    if (state.answers[id] === n) delete state.answers[id]; else state.answers[id] = n;
    save(); paint();
  }
  function flag(i) {
    const id = cards[i].id;
    state.marked = state.marked.includes(id) ? state.marked.filter(x => x !== id) : state.marked.concat(id);
    save(); paint();
  }

  // ---- 쪽 나누기: 문항 높이를 재서 들어가는 만큼 단을 채워요 ----
  let pages = [[0]], at = 0, view = "two";
  function layout() {
    if (root.dataset.stage !== "test") return;
    const keep = Math.max(0, cards.findIndex(c => c.id === state.at));
    const mode = phone.matches || essay ? "one" : view;
    paper.dataset.view = mode;
    cards.forEach(c => { c.hidden = false; c.classList.remove("turn"); });
    if (mode === "one") pages = cards.map((c, i) => [i]);
    else {
      paper.classList.add("measure");
      const pad = getComputedStyle(paper), room = paper.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
      const tall = cards.map(c => c.offsetHeight);
      paper.classList.remove("measure");
      const columns = mode === "two" ? 2 : 1;
      let page = null, column = 0, used = 0;
      pages = [];
      cards.forEach((c, i) => {
        if (!page || (used && used + tall[i] > room)) {
          used = 0;
          if (page && ++column < columns) c.classList.add("turn");
          else { page = []; pages.push(page); column = 0; }
        }
        page.push(i);
        used += tall[i];
      });
    }
    show(pages.findIndex(p => p.includes(keep)), keep);
  }

  function show(n, focus = pages[n][0]) {
    at = n;
    const now = pages[at];
    cards.forEach((c, i) => { c.hidden = !now.includes(i); rows[i].classList.toggle("now", now.includes(i)); });
    state.at = cards[focus].id; save();
    $("[data-out=page]").textContent = (at + 1) + " / " + pages.length;
    $(".pager .prev").disabled = at === 0;
    $(".pager .next").disabled = at === pages.length - 1;
    $$(".part [data-part]").forEach(p => { p.hidden = p.dataset.part !== cards[focus].dataset.subject; });
    paper.scrollTop = 0; cards[focus].scrollTop = 0;
    const row = rows[now[0]], list = row.parentElement;
    if (row.offsetTop < list.scrollTop || rows[now.at(-1)].offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop - list.offsetTop;
  }
  const visit = i => { stage("test"); state.at = cards[i].id; layout(); };

  // ---- 시계 ----
  let timer = 0, warned = false;
  const two = n => String(n).padStart(2, "0");
  function tick() {
    const left = state.endAt - Date.now(), s = Math.max(0, Math.ceil(left / 1000));
    const text = two(Math.floor(s / 60)) + ":" + two(s % 60);
    clock.textContent = text;
    $("[data-out=remain]").textContent = text;
    clock.classList.toggle("low", left <= LOW_TIME);
    if (left <= LOW_TIME && !warned) {
      warned = true;
      if (left > LOW_TIME - 5000) { notice.show(); setTimeout(() => notice.close(), NOTICE_STAYS); }
    }
    if (left <= 0) grade();
  }

  function begin(fresh) {
    if (fresh) { Object.assign(state, { answers: {}, marked: [], at: cards[0].id, submitted: false, recorded: false, endAt: Date.now() + minutes * 60 * 1000 }); save(); }
    cards.forEach(c => {
      c.classList.remove("is-right", "is-wrong", "is-blank", "hide-right");
      c.querySelectorAll(".opts button").forEach(b => { b.className = ""; b.disabled = false; });
      inputs(c).forEach((inp, i) => { inp.disabled = false; inp.className = ""; inp.value = (state.answers[c.id] || [])[i] || ""; });
    });
    stage("test");
    paint(); layout(); tick();
    clearInterval(timer);
    timer = setInterval(tick, 1000);
  }

  // ---- 채점 ----
  function grade(quiet) {
    clearInterval(timer);
    state.submitted = true;
    const part = {};
    $$("[data-subject-row]").forEach(tr => { part[tr.dataset.subjectRow] = { tr, total: 0, right: 0 }; });
    let right = 0, points = 0, full = 0;
    cards.forEach((c, i) => {
      const ok = isRight(c), has = answered(c), p = Number(c.dataset.points || 1), s = part[c.dataset.subject];
      full += p; s.total++;
      if (ok) { right++; points += p; s.right++; }
      c.hidden = false;
      c.classList.remove("turn");
      c.classList.toggle("is-right", ok);
      c.classList.toggle("is-wrong", !ok && has);
      c.classList.toggle("is-blank", !has);
      nums[i].className = ok ? "ok" : "no";
      const mark = c.querySelector(".mark"), verdict = c.querySelector(".why .verdict");
      if (essay) {
        inputs(c).forEach((inp, k) => {
          inp.value = (state.answers[c.id] || [])[k] || "";
          inp.disabled = true;
          inp.className = hits(inp, inp.value) ? "right" : "wrong";
        });
        mark.textContent = ok ? "맞았어요" : has ? "틀린 칸이 있어요" : "답하지 않았어요";
        verdict.textContent = ok ? "맞아요." : "정답은 칸 아래에 적힌 대로예요.";
      } else {
        const answer = Number(c.dataset.answer), mine = state.answers[c.id];
        c.querySelectorAll(".opts button").forEach((b, k) => { b.disabled = true; b.className = k + 1 === answer ? "right" : k + 1 === mine ? "wrong" : ""; });
        mark.textContent = ok ? "맞았어요" : has ? "내 답 " + mine + "번, 정답 " + answer + "번" : "답하지 않았어요. 정답은 " + answer + "번";
        verdict.textContent = ok ? "맞아요." : "정답은 " + answer + "번이에요.";
      }
    });
    Object.values(part).forEach(s => {
      s.tr.querySelector(".cnt").textContent = s.right + " / " + s.total;
      s.tr.querySelector(".pct").textContent = Math.round(s.right * 100 / s.total);
    });
    const score = Math.round(points * 1000 / full) / 10, passed = score >= passScore;
    $(".result").classList.toggle("passed", passed);
    $(".result").classList.toggle("failed", !passed);
    $$("[data-out=score]").forEach(o => { o.textContent = score; });
    $$("[data-out=verdict]").forEach(o => { o.textContent = passed ? "합격" : "불합격"; });
    $$("[data-out=total]").forEach(o => { o.textContent = right + " / " + cards.length; });
    $(".why-fail").textContent = passed ? "" : "합격 점수 " + passScore + "점에 " + Math.round((passScore - score) * 10) / 10 + "점 모자라요.";
    if (!state.recorded) {
      state.history = (state.history || []).concat({ when: new Date().toISOString().slice(0, 10), score, passed }).slice(-10);
      state.recorded = true;
    }
    save();
    stage(quiet ? "review" : "result");
    scrollTo(0, 0);
  }

  function past() {
    const h = state.history || [], last = h[h.length - 1];
    $(".record").textContent = !last ? "" : "이 기기에서 " + h.length + "번 봤어요. 가장 높은 점수 " + Math.max(...h.map(x => x.score)) + "점, 최근 " + last.when + " " + last.score + "점 " + (last.passed ? "합격" : "불합격");
  }

  // ---- 누르는 것들 ----
  cards.forEach((c, i) => {
    c.querySelector(".chk").addEventListener("click", () => flag(i));
    rows[i].querySelector(".chk").addEventListener("click", () => flag(i));
    rows[i].querySelector("a").addEventListener("click", e => { e.preventDefault(); visit(i); });
    nums[i].querySelector("a").addEventListener("click", e => { if (root.dataset.stage === "test") { e.preventDefault(); visit(i); } });
    if (essay) {
      c.addEventListener("input", () => { if (!state.submitted) { state.answers[c.id] = inputs(c).map(inp => inp.value); save(); paint(); } });
      return;
    }
    c.querySelectorAll(".opts button").forEach((b, k) => b.addEventListener("click", () => choose(i, k + 1)));
    rows[i].querySelectorAll(".marks button").forEach((b, k) => b.addEventListener("click", () => choose(i, k + 1)));
  });

  const acts = {
    start: () => begin(true),
    prev: () => show(at - 1),
    next: () => show(at + 1),
    sheet: () => omr.classList.toggle("open"),
    submit: () => { stage("confirm"); rows[0].parentElement.scrollTop = 0; },
    edit: () => { stage("test"); layout(); },
    final: () => $(".ask").showModal(),
    yes: () => grade(),
    lock: () => $(".locked").showModal(),
    calc: () => { const d = $(".calcbox"); d.open ? d.close() : d.show(); },
    signs: () => $(".signs").show(),
    mine: () => { $$(".mine li").forEach((li, i) => { li.textContent = (state.answers[cards[i].id] || []).filter(v => v.trim()).join("\n"); }); $(".mine").showModal(); },
    fold: () => paper.classList.toggle("folded"),
    review: () => { stage("review"); scrollTo(0, 0); },
    again: () => { Object.assign(state, { answers: {}, marked: [], submitted: false, recorded: false, endAt: 0 }); save(); warned = false; past(); stage("ready"); scrollTo(0, 0); },
  };
  root.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.act) acts[b.dataset.act]();
    if ("close" in b.dataset) (b.closest("dialog") ? b.closest("dialog").close() : pick.classList.remove("open"));
    if (b.dataset.list) {
      const same = pick.dataset.show === b.dataset.list && pick.classList.contains("open");
      pick.dataset.show = b.dataset.list;
      pick.classList.toggle("open", !same);
      pick.querySelectorAll("[data-for]").forEach(t => { t.hidden = t.dataset.for !== b.dataset.list; });
    }
    if (b.dataset.size || b.dataset.view) {
      if (b.dataset.size) root.dataset.size = b.dataset.size; else view = b.dataset.view;
      b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      layout();
    }
    if (b.dataset.filter) {
      cards.forEach(c => c.classList.toggle("hide-right", b.dataset.filter === "wrong"));
      $$("[data-filter]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    }
  });

  // ---- 계산기: 누른 차례대로 바로 계산해요 ----
  const screen = $(".calcbox output");
  let total = null, op = null, typing = false;
  const work = { "+": (a, b) => a + b, "-": (a, b) => a - b, "×": (a, b) => a * b, "÷": (a, b) => a / b };
  $$(".calcbox .keys button").forEach(b => b.addEventListener("click", () => {
    const k = b.textContent;
    if (/[0-9.]/.test(k)) {
      const now = typing ? screen.textContent : "0";
      if (k === "." && now.includes(".")) return;
      screen.textContent = now === "0" && k !== "." ? k : (now + k).slice(0, 14);
      typing = true;
    } else if (k === "C") { total = op = null; typing = false; screen.textContent = "0"; }
    else {
      if (typing || k === "=") {
        const n = Number(screen.textContent);
        total = op ? work[op](total, n) : n;
        screen.textContent = Number.isFinite(total) ? String(Number(total.toPrecision(12))) : "계산 불가";
      }
      op = k === "=" ? null : k;
      typing = false;
    }
  }));

  // ---- 실기: 답안 칸 높이 끌기, 특수기호 넣기 ----
  if (essay) {
    const split = $(".split");
    split.addEventListener("pointerdown", e => {
      split.setPointerCapture(e.pointerId);
      paper.classList.remove("folded");
      const move = ev => {
        const box = paper.getBoundingClientRect();
        paper.style.setProperty("--write", Math.min(box.height - ASK_MIN, Math.max(WRITE_MIN, box.bottom - ev.clientY - split.offsetHeight / 2)) + "px");
      };
      split.addEventListener("pointermove", move);
      split.addEventListener("pointerup", () => split.removeEventListener("pointermove", move), { once: true });
    });
    let target = null;
    paper.addEventListener("focusin", e => { if (e.target.matches("input[data-accept]")) target = e.target; });
    $$(".signs div button").forEach(b => b.addEventListener("click", () => {
      const box = target && !target.closest(".q").hidden ? target : cards[pages[at][0]].querySelector("input[data-accept]");
      box.setRangeText(b.textContent, box.selectionStart, box.selectionEnd, "end");
      box.dispatchEvent(new Event("input", { bubbles: true }));
      box.focus();
    }));
  }

  addEventListener("resize", layout);
  document.fonts.ready.then(layout);

  // 새로고침해도 이어서: 시험 중이면 남은 시간 그대로, 냈으면 해설 화면으로
  past();
  if (state.submitted || (state.endAt && state.endAt <= Date.now())) { paint(); grade(Boolean(state.recorded)); }
  else if (state.endAt > Date.now()) begin(false);
})();
