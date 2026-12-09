// 모의시험의 움직임. 문제, 보기, 해설, 과목 이름은 HTML에 적혀 있어요.
// main 의 data-minutes(제한 시간), data-pass(합격 점수), data-cut(과목 과락 %, 없으면 0)이 시험 규칙이고
// 문제마다 data-subject(과목 번호)가 있어요. 객관식은 data-answer(정답 번호, 1부터),
// 필답형은 input 마다 data-accept(정답 후보를 | 로 이은 것, data-ci가 있으면 대소문자 무시)가 있어요.
// 여기서는 타이머, 답 기록, 채점만 해요. 상태는 이 기기(localStorage)에만 남아요.
(() => {
  const root = document.querySelector("main[data-exam]");
  if (!root) return;
  const storeKey = "cert-exam:" + root.dataset.exam;
  const minutes = Number(root.dataset.minutes);
  const passScore = Number(root.dataset.pass);
  const cutPercent = Number(root.dataset.cut || 0);
  const cards = [...root.querySelectorAll(".q")];
  const $ = s => root.querySelector(s);
  const intro = $(".intro"), bar = $(".bar"), paper = $(".paper"), result = $(".result"), jump = $(".jump");
  const clock = $(".clock"), count = $(".count");

  let state = { answers: {}, endAt: 0, submitted: false, history: [] };
  try { Object.assign(state, JSON.parse(localStorage.getItem(storeKey) || "{}")); } catch (e) {}
  const save = () => localStorage.setItem(storeKey, JSON.stringify(state));
  let timer = 0;

  const written = c => !c.dataset.answer;
  const squash = (s, ci) => { const t = s.replace(/\s+/g, "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'"); return ci ? t.toLowerCase() : t; };
  const hits = (inp, value) => inp.dataset.accept.split("|").some(k => squash(k, "ci" in inp.dataset) === squash(value || "", "ci" in inp.dataset));
  const answered = c => { const a = state.answers[c.id]; return written(c) ? Array.isArray(a) && a.some(v => v.trim()) : a != null; };
  const isRight = c => {
    const a = state.answers[c.id];
    if (!written(c)) return a === Number(c.dataset.answer);
    return Array.isArray(a) && [...c.querySelectorAll("input[data-accept]")].every((inp, i) => hits(inp, a[i]));
  };
  const fmt = ms => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  };

  function paintCount() {
    count.textContent = "답한 문항 " + cards.filter(answered).length + " / " + cards.length;
    jump.querySelectorAll("a").forEach((a, i) => a.classList.toggle("got", answered(cards[i])));
  }

  function paintAnswers() {
    cards.forEach(c => {
      const p = state.answers[c.id];
      if (written(c)) {
        c.querySelectorAll("input[data-accept]").forEach((inp, i) => { inp.value = Array.isArray(p) ? p[i] || "" : ""; });
      } else {
        c.querySelectorAll(".opts button").forEach((b, i) => b.classList.toggle("picked", p === i + 1));
      }
    });
    paintCount();
  }

  function tick() {
    const left = state.endAt - Date.now();
    clock.textContent = fmt(left);
    clock.classList.toggle("low", left <= 5 * 60 * 1000);
    if (left <= 0) submit(true);
  }

  function begin(fresh) {
    if (fresh) { state.answers = {}; state.submitted = false; state.endAt = Date.now() + minutes * 60 * 1000; save(); }
    cards.forEach(c => {
      c.classList.remove("is-right", "is-wrong", "is-blank");
      c.querySelector(".why").hidden = true;
      c.querySelector(".mark").textContent = "";
      c.querySelectorAll(".opts button").forEach(b => { b.className = ""; b.disabled = false; });
      c.querySelectorAll("input[data-accept]").forEach(inp => { inp.disabled = false; inp.classList.remove("right", "wrong"); });
      c.querySelectorAll(".key").forEach(k => { k.hidden = true; });
    });
    intro.hidden = true; result.hidden = true; bar.hidden = false; paper.hidden = false; jump.hidden = false;
    paper.classList.remove("review");
    paintAnswers();
    tick();
    timer = setInterval(tick, 1000);
    if (fresh) window.scrollTo(0, 0);
  }

  function submit(auto) {
    if (state.submitted) return;
    const blank = cards.filter(c => !answered(c)).length;
    if (!auto && !confirm(blank ? "답하지 않은 문항이 " + blank + "개 있어요. 지금 내요?" : "답안을 낼까요?")) return;
    clearInterval(timer);
    state.submitted = true;
    grade();
  }

  function grade() {
    clearInterval(timer);
    bar.hidden = true;
    const rows = {};
    root.querySelectorAll("[data-subject-row]").forEach(tr => { rows[tr.dataset.subjectRow] = { tr, total: 0, right: 0 }; });
    let right = 0;
    cards.forEach((c, i) => {
      const picked = state.answers[c.id];
      const ok = isRight(c);
      const subj = rows[c.dataset.subject];
      subj.total++;
      if (ok) { right++; subj.right++; }
      c.classList.toggle("is-right", ok);
      c.classList.toggle("is-wrong", !ok && answered(c));
      c.classList.toggle("is-blank", !answered(c));
      if (written(c)) {
        const a = Array.isArray(picked) ? picked : [];
        c.querySelectorAll("input[data-accept]").forEach((inp, k) => {
          inp.disabled = true;
          const hit = hits(inp, a[k]);
          inp.classList.toggle("right", hit);
          inp.classList.toggle("wrong", !hit);
        });
        c.querySelectorAll(".key").forEach(k => { k.hidden = false; });
        c.querySelector(".mark").textContent = ok ? "맞았어요" : answered(c) ? "틀린 칸이 있어요" : "답하지 않았어요";
        c.querySelector(".why .verdict").textContent = ok ? "맞아요." : "정답은 칸 옆에 적힌 대로예요.";
      } else {
        const answer = Number(c.dataset.answer);
        c.querySelectorAll(".opts button").forEach((b, k) => {
          b.disabled = true;
          b.classList.remove("picked");
          if (k + 1 === answer) b.classList.add("right");
          else if (k + 1 === picked) b.classList.add("wrong");
        });
        c.querySelector(".mark").textContent = ok ? "맞았어요" : picked == null ? "답하지 않았어요. 정답은 " + answer + "번" : "내 답 " + picked + "번, 정답 " + answer + "번";
        c.querySelector(".why .verdict").textContent = ok ? "맞아요." : "정답은 " + answer + "번이에요.";
      }
      c.querySelector(".why").hidden = false;
      jump.querySelectorAll("a")[i].className = ok ? "ok" : "no";
    });
    const score = Math.round(right * 1000 / cards.length) / 10;
    const cutFail = [];
    Object.values(rows).forEach(r => {
      const pct = r.right * 100 / r.total;
      r.tr.querySelector(".cnt").textContent = r.right + " / " + r.total;
      r.tr.querySelector(".pct").textContent = (Math.round(pct * 10) / 10) + "점";
      const low = cutPercent > 0 && pct < cutPercent;
      r.tr.querySelector(".flag").textContent = cutPercent > 0 ? (low ? "과락" : "통과") : "";
      r.tr.querySelector(".pct").classList.toggle("low", low);
      r.tr.querySelector(".flag").classList.toggle("low", low);
      if (low) cutFail.push(r.tr.querySelector("th").textContent);
    });
    const passed = score >= passScore && cutFail.length === 0;
    result.hidden = false;
    result.classList.toggle("passed", passed);
    result.classList.toggle("failed", !passed);
    $(".result .score").textContent = score + "점";
    $(".result .verdict").textContent = passed ? "합격" : "불합격";
    $(".result .why-fail").textContent = passed ? "" : score < passScore
      ? "합격 점수 " + passScore + "점에 " + (Math.round((passScore - score) * 10) / 10) + "점 모자라요."
      : "과목 점수가 " + cutPercent + "점 미만인 과목이 있어요: " + cutFail.join(", ");
    $(".result .total").textContent = right + " / " + cards.length;
    if (!state.recorded) {
      state.history = (state.history || []).concat({ when: new Date().toISOString().slice(0, 10), score, passed }).slice(-10);
      state.recorded = true;
    }
    save();
    paper.classList.add("review");
    result.scrollIntoView({ block: "start" });
  }

  function showPast() {
    const el = $(".intro .record");
    const h = state.history || [];
    if (!h.length) { el.textContent = ""; return; }
    const best = Math.max(...h.map(x => x.score));
    el.textContent = "이 기기에서 본 기록 " + h.length + "회, 가장 높은 점수 " + best + "점. 최근 " + h[h.length - 1].when + " " + h[h.length - 1].score + "점 " + (h[h.length - 1].passed ? "합격" : "불합격");
  }

  cards.forEach(c => {
    if (written(c)) {
      c.addEventListener("input", () => {
        if (state.submitted) return;
        state.answers[c.id] = [...c.querySelectorAll("input[data-accept]")].map(inp => inp.value);
        save();
        paintCount();
      });
      return;
    }
    c.querySelectorAll(".opts button").forEach((b, i) => b.addEventListener("click", () => {
      if (state.submitted || intro.hidden === false) return;
      if (state.answers[c.id] === i + 1) delete state.answers[c.id]; else state.answers[c.id] = i + 1;
      save();
      paintAnswers();
    }));
  });

  $("[data-act=start]").addEventListener("click", () => begin(true));
  $("[data-act=submit]").addEventListener("click", () => submit(false));
  root.querySelectorAll("[data-act=again]").forEach(b => b.addEventListener("click", () => {
    state.recorded = false; state.submitted = false; state.answers = {}; state.endAt = 0; save();
    cards.forEach(c => c.classList.remove("hide-right"));
    result.hidden = true; paper.hidden = true; bar.hidden = true; jump.hidden = true; intro.hidden = false;
    showPast();
    window.scrollTo(0, 0);
  }));
  root.querySelectorAll("[data-filter]").forEach(b => b.addEventListener("click", () => {
    const wrongOnly = b.dataset.filter === "wrong";
    cards.forEach(c => c.classList.toggle("hide-right", wrongOnly));
    root.querySelectorAll("[data-filter]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  }));

  // 새로고침해도 이어서: 시험 중이면 남은 시간 그대로, 제출했으면 채점 화면 그대로
  jump.hidden = true;
  showPast();
  if (state.submitted || (state.endAt && state.endAt <= Date.now())) { state.submitted = true; intro.hidden = true; paper.hidden = false; jump.hidden = false; paintAnswers(); grade(); }
  else if (state.endAt > Date.now()) begin(false);
})();
