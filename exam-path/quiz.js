// 퀴즈 탭: 한 화면에 문제와 보기가 다 보이는 배치, 채점 뒤 보기마다 해설
const LETTERS = "ABCDEFGH";

// 한글 해석을 켰을 때: 문장마다 영어 한 줄, 그 아래 한글 한 줄(문장 나누기는 ../ai-pairs.js의 sentencePairs)
function koPairs(en, ko, enClass, koClass, tag) {
  return sentencePairs([en, ko])
    .map(([enLine, koLine]) => `<${tag} class="${enClass}">${enLine}</${tag}><${tag} class="${koClass}">${koLine}</${tag}>`)
    .join("");
}

function renderQuiz(body) {
  if (!cur.quiz) cur.quiz = { ids: pickQuestions(cur.node), i: 0, ans: {}, finished: false };
  const z = cur.quiz;
  if (z.finished) return renderResult(body);
  const q = Q[z.ids[z.i]], a = z.ans[q.id] || (z.ans[q.id] = { picked: [], text: "", done: false, skip: false, ok: false });
  const ko = koOn();
  const last = z.i === z.ids.length - 1;

  const nums = z.ids.map((id, i) => {
    const r = z.ans[id];
    const st = !r ? "" : r.skip ? " skip" : r.done ? (r.ok ? " ok" : " bad") : "";
    return `<button type="button" class="qnum${st}" aria-current="${i === z.i}" data-i="${i}" aria-label="${i + 1}번 문제">${i + 1}</button>`;
  }).join("");

  const kind = q.t === "mc" ? "맞는 것을 모두 고르세요. 하나도 없을 수도 있어요." : "짧게 직접 써 보세요.";
  let right;
  if (q.t === "mc") {
    right = q.o.map((o, i) => {
      const on = a.picked.includes(i);
      let cls = "opt" + (on ? " on" : ""), tag = "";
      if (a.done) {
        cls += o[2] ? " right" : " wrong";
        tag = `<span class="opt-tag">${o[2] ? "정답" : "오답"}${on ? ", 내 선택" : ""}</span>`;
      }
      return `<button type="button" class="${cls}" data-i="${i}" aria-pressed="${on}" ${a.done ? "disabled" : ""}>
        <span class="opt-l">${LETTERS[i]}</span>
        <span class="opt-t">${ko ? koPairs(o[0], o[1], "opt-en", "opt-ko", "span") : `<span class="opt-en">${o[0]}</span>`}
        ${a.done ? `<span class="opt-why">${tag}${o[3]}</span>` : ""}</span></button>`;
    }).join("");
  } else {
    right = `<div class="sa">
      <input type="text" class="sa-in${a.done ? (a.ok ? " right" : " wrong") : ""}" id="sa-in" value="${a.text.replace(/"/g, "&quot;")}" ${a.done ? "disabled" : ""} placeholder="정답 입력" autocomplete="off" aria-label="정답 입력">
      ${a.done ? `<p class="sa-ans"><b>${a.ok ? "정답" : "오답"}</b> 모범 답: ${q.show || q.a[0]}</p><p class="sa-why">${q.e || ""}</p>` : ""}
    </div>`;
  }

  body.innerHTML = `
  <div class="quiz">
    <div class="qtop">
      <div class="qnums">${nums}</div>
      <label class="ko-toggle"><input type="checkbox" id="ko-t" ${ko ? "checked" : ""}> 한글 해석</label>
    </div>
    <div class="qbody${q.img ? " has-img" : ""}" id="qbody">
      <div class="qleft">
        <p class="qkind">${kind}</p>
        ${ko ? `<div class="qpairs">${koPairs(q.q, q.k, "qtext", "qko", "p")}</div>` : `<p class="qtext">${q.q}</p>`}
        ${q.img ? `<div class="qshots" style="--n: ${q.img.length}">${q.img.map((id, i) => `<button type="button" class="qshot" data-i="${i}" aria-label="슬라이드 ${id} 크게 보기"><img src="${imgSrc(id)}" alt="슬라이드 ${id}"></button>`).join("")}<small class="qshot-hint">그림을 누르면 크게 봐요</small></div>` : ""}
        ${q.im ? `<button type="button" class="btn btn-ghost qslide" id="q-slide">관련 슬라이드 보기</button>` : ""}
      </div>
      ${q.fig ? `<div class="fig">${q.fig}</div>` : ""}
      <div class="qright" id="qright">${right}</div>
    </div>
    <div class="qfoot">
      ${a.done ? `<span class="verdict-chip ${a.ok ? "ok" : "bad"}">${a.ok ? "맞았어요" : "틀렸어요"}</span>` : ""}
      ${a.done || a.skip ? "" : `<button type="button" class="btn btn-text" id="q-skip">건너뛰기</button>`}
      ${a.skip ? `<span class="verdict-chip skip">건너뜀</span>` : ""}
      ${a.done || a.skip
        ? `<button type="button" class="btn btn-main" id="q-next">${last ? "결과 보기" : "다음 문제"}</button>`
        : `<button type="button" class="btn btn-main" id="q-grade">채점하기</button>`}
    </div>
  </div>`;

  $$(".qnum").forEach(b => b.onclick = () => { z.i = +b.dataset.i; renderQuiz(body); });
  $("#ko-t").onchange = e => { setKo(e.target.checked); const t = $("#sa-in") ? $("#sa-in").value : ""; if (q.t === "sa") a.text = t; renderQuiz(body); };
  $$(".qshot").forEach(b => b.onclick = () => openLightbox(q.img, +b.dataset.i, "문제 " + q.id + " 그림"));
  if ($("#q-slide")) $("#q-slide").onclick = () => openLightbox(q.im, 0, "문제 " + q.id + " 관련");
  if (q.t === "mc" && !a.done) {
    $$(".opt").forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      a.picked = a.picked.includes(i) ? a.picked.filter(x => x !== i) : [...a.picked, i];
      b.classList.toggle("on"); b.setAttribute("aria-pressed", a.picked.includes(i));
    });
  }
  const doGrade = () => {
    if (q.t === "sa") a.text = $("#sa-in").value;
    a.ok = grade(q, a.picked, a.text); a.done = true;
    S.res[q.id] = a.ok ? 1 : 0; save();
    renderQuiz(body);
    if (a.ok) pulse();
  };
  if ($("#q-grade")) $("#q-grade").onclick = doGrade;
  if (q.t === "sa" && !a.done) $("#sa-in").addEventListener("keydown", e => { if (e.key === "Enter") doGrade(); });
  if ($("#q-skip")) $("#q-skip").onclick = () => {
    a.skip = true; if (S.res[q.id] === undefined) S.res[q.id] = -1; save();
    advance(body);
  };
  if ($("#q-next")) $("#q-next").onclick = () => advance(body);
  const fg = $(".fig"); if (fg) fg.onclick = () => fg.classList.toggle("big");
  fit();
}

function advance(body) {
  const z = cur.quiz;
  if (z.i < z.ids.length - 1) { z.i++; renderQuiz(body); }
  else { finishQuiz(); renderQuiz(body); }
}
function pulse() { const f = $(".qfoot .verdict-chip"); if (f) f.classList.add("pop"); }

// 푸는 중 화면이 넘치면 글자를 한 단계씩 줄임
function fit() {
  const el = $("#qbody");
  if (!el || $(".opt.right, .opt.wrong, .sa-in.right, .sa-in.wrong")) return;
  el.classList.remove("dense1", "dense2", "dense3", "dense4");
  for (const c of ["dense1", "dense2", "dense3", "dense4"]) {
    if (el.scrollHeight <= el.clientHeight + 1) break;
    el.classList.add(c);
  }
}
window.addEventListener("resize", () => { if (cur && cur.tab === "quiz" && cur.quiz && !cur.quiz.finished) fit(); });

function finishQuiz() {
  const z = cur.quiz;
  const graded = z.ids.filter(id => z.ans[id] && z.ans[id].done);
  const right = graded.filter(id => z.ans[id].ok).length;
  z.finished = true;
  z.right = right; z.graded = graded.length;
  const acc = graded.length ? right / graded.length : 0;
  z.stars = !graded.length ? 0 : acc >= 0.9 ? 3 : acc >= 0.6 ? 2 : 1;
  S.done[cur.node.id] = { stars: z.stars, acc, skipped: !graded.length, n: graded.length };
  save();
}

function renderResult(body) {
  const z = cur.quiz, n = cur.node;
  const idx = D.nodes.indexOf(n), next = D.nodes[idx + 1];
  const lastInCh = !next || next.ch !== n.ch;
  const wrong = z.ids.filter(id => z.ans[id] && z.ans[id].done && !z.ans[id].ok);
  const msg = !z.graded ? "문제를 모두 건너뛰었어요. 길은 열어 뒀어요."
    : z.right === z.graded ? "전부 맞았어요." : z.right + "개 맞고 " + (z.graded - z.right) + "개 틀렸어요.";
  body.innerHTML = `
  <div class="result">
    <div class="stars" aria-label="별 ${z.stars}개">${[1, 2, 3].map(i => `<i class="star${i <= z.stars ? " got" : ""}" style="--d:${i * 160}ms"></i>`).join("")}</div>
    <h3>${z.graded ? z.right + " / " + z.graded : "건너뜀"}</h3>
    <p>${msg}</p>
    <div class="result-btns">
      ${lastInCh ? `<button type="button" class="btn btn-main" id="r-sum">${n.ch}장 약점 요약 보기</button>` : `<button type="button" class="btn btn-main" id="r-next">다음 단계, ${next.title}</button>`}
      ${wrong.length ? `<button type="button" class="btn btn-ghost" id="r-again">틀린 문제 다시</button>` : ""}
      <button type="button" class="btn btn-ghost" id="r-path">길로</button>
    </div>
  </div>`;
  if (lastInCh) $("#r-sum").onclick = () => openSummary(n.ch);
  else $("#r-next").onclick = () => openNode(next.id, "cards");
  if (wrong.length) $("#r-again").onclick = () => { cur.quiz = { ids: wrong, i: 0, ans: {}, finished: false }; renderNode(); };
  $("#r-path").onclick = closeNode;
}
