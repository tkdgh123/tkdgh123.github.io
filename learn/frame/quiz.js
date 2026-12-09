// 단원 퀴즈의 움직임. 문제, 보기, 해설은 HTML에 적혀 있고 정답은 .q 의 data-answer(1부터)에 있어요.
// 여기서는 누른 보기를 채점하고, 이 기기(localStorage)에 푼 기록을 남기고, 틀린 문항만 다시 풀게 해요.
(() => {
  const root = document.querySelector("main[data-quiz]");
  if (!root) return;
  const storeKey = "cert-quiz:" + root.dataset.quiz;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(storeKey) || "{}"); } catch (e) {}
  const cards = [...root.querySelectorAll(".q")];
  const retryBtn = root.querySelector("[data-act=retry]");
  const resetBtn = root.querySelector("[data-act=reset]");
  const doneOut = root.querySelector("[data-out=done]");
  const rightOut = root.querySelector("[data-out=right]");

  const save = () => localStorage.setItem(storeKey, JSON.stringify(saved));

  function show(card, picked) {
    const answer = Number(card.dataset.answer);
    const buttons = [...card.querySelectorAll(".opts button")];
    const why = card.querySelector(".why");
    card.classList.remove("is-right", "is-wrong");
    buttons.forEach((b, i) => {
      b.className = "";
      b.disabled = picked != null;
      if (picked == null) return;
      if (i + 1 === answer) b.classList.add("right");
      else if (i + 1 === picked) b.classList.add("wrong");
    });
    if (picked == null) { why.hidden = true; return; }
    const ok = picked === answer;
    card.classList.add(ok ? "is-right" : "is-wrong");
    why.querySelector(".verdict").textContent = ok ? "맞아요." : "틀렸어요. 정답은 " + answer + "번이에요.";
    why.hidden = false;
  }

  function tally() {
    let done = 0, right = 0;
    cards.forEach(c => {
      const p = saved[c.id];
      if (p == null) return;
      done++;
      if (p === Number(c.dataset.answer)) right++;
    });
    doneOut.textContent = done + " / " + cards.length;
    rightOut.textContent = right;
    retryBtn.disabled = done === right && !root.classList.contains("retry");
    root.querySelectorAll(".unit").forEach(u => {
      const qs = [...u.querySelectorAll(".q")];
      const d = qs.filter(c => saved[c.id] != null).length;
      const r = qs.filter(c => saved[c.id] === Number(c.dataset.answer)).length;
      u.querySelector(".score").textContent = d ? "푼 " + d + " / " + qs.length + ", 맞은 " + r : "";
    });
  }

  cards.forEach(card => {
    show(card, saved[card.id]);
    card.querySelectorAll(".opts button").forEach((b, i) => b.addEventListener("click", () => {
      if (saved[card.id] != null) return;
      saved[card.id] = i + 1;
      save();
      show(card, i + 1);
      tally();
    }));
  });

  // 틀린 문항만 다시 풀기: 틀린 답만 지우고, 맞힌 문항과 아직 안 푼 문항은 가려요. 한 번 더 누르면 모두 보여요.
  retryBtn.addEventListener("click", () => {
    if (root.classList.contains("retry")) {
      root.classList.remove("retry");
      root.querySelectorAll(".skip").forEach(e => e.classList.remove("skip"));
      retryBtn.textContent = "틀린 문항만 다시 풀기";
      return;
    }
    cards.forEach(c => {
      const wrong = saved[c.id] != null && saved[c.id] !== Number(c.dataset.answer);
      c.classList.toggle("skip", !wrong);
      if (wrong) { delete saved[c.id]; show(c, null); }
    });
    root.querySelectorAll(".unit").forEach(u => u.classList.toggle("skip", [...u.querySelectorAll(".q")].every(c => c.classList.contains("skip"))));
    save();
    root.classList.add("retry");
    retryBtn.textContent = "모든 문항 보기";
    tally();
    const first = cards.find(c => saved[c.id] == null);
    if (first) first.scrollIntoView({ block: "start" });
  });

  resetBtn.addEventListener("click", () => {
    if (!confirm("푼 기록을 모두 지우고 처음부터 풀까요?")) return;
    saved = {};
    save();
    root.classList.remove("retry");
    root.querySelectorAll(".skip").forEach(e => e.classList.remove("skip"));
    retryBtn.textContent = "틀린 문항만 다시 풀기";
    cards.forEach(c => show(c, null));
    tally();
    window.scrollTo(0, 0);
  });

  tally();
})();
