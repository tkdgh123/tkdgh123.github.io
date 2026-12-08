// 따라가기 표: 표의 한 줄이 한 걸음이에요. 이 파일은 줄을 차례로 열고, 그 걸음에 실행한 코드 줄을 칠하고,
// 맞힐 칸의 답을 견주기만 해요. 코드, 걸음마다의 줄과 값, 설명은 전부 HTML에 있어요.
//   ol.code       li 하나가 코드 한 줄
//   table.sheet   tbody의 tr 하나가 걸음 하나. td.ran의 data-line이 그 걸음에 실행한 줄 번호,
//                 표 머리의 th[data-var]가 변수 칸, td.new는 그 걸음에 바뀐 값
//   ol.notes      li 하나가 걸음 하나. data-ask="line"이면 다음에 실행할 줄을, 변수 이름이면 그 값을 먼저 맞혀요
//   p.keys        단추 다섯: 이전, 모르겠어요, 확인, 다음, 처음부터(마지막 걸음에서만 다음 자리에 나와요)
document.querySelectorAll(".trace").forEach(trace => {
  const side = trace.querySelector(".side"), code = trace.querySelector(".code"), panel = trace.querySelector(".step");
  const codeLines = [...code.children];
  const sheet = trace.querySelector(".sheet"), rows = [...sheet.tBodies[0].rows];
  const columns = [...sheet.tHead.rows[0].cells].map(cell => cell.dataset.var);   // 칸 번호마다 그 칸의 변수 이름
  const notes = [...trace.querySelectorAll(".notes > li")];
  const stepNumber = trace.querySelector(".where .at");
  const keys = trace.querySelector(".keys"), [back, skip, check, next, again] = keys.querySelectorAll("button");
  const total = rows.length;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  let now = 0;       // 지금 보고 있는 걸음 (0은 시작 전)
  let seen = 0;      // 열어 본 마지막 걸음
  let ask = null;    // 맞히는 중이면 { step, kind, cell, answer, box }

  // 그 걸음에 실행한 줄 번호
  const lineOf = step => Number(rows[step - 1].querySelector(".ran").dataset.line);

  function show() {
    const guessing = ask?.kind === "line";
    // 값을 맞히는 동안에는 그 걸음의 줄과 다른 값은 미리 보여 줘요
    const open = ask && !guessing ? ask.step : seen;
    const line = now && !guessing ? lineOf(now) : 0;
    rows.forEach((row, k) => {
      row.classList.toggle("later", k + 1 > open);
      row.classList.toggle("now", k + 1 === now);
      row.classList.toggle("guess", guessing && k + 1 === now);
      row.cells[0].firstElementChild.disabled = k + 1 > seen;
      // 가려진 칸의 값은 읽어 주는 프로그램에도 안 들리게
      [...row.cells].slice(1).forEach(cell => cell.toggleAttribute("aria-hidden", k + 1 > open));
    });
    codeLines.forEach((codeLine, k) => codeLine.classList.toggle("now", k + 1 === line));
    notes.forEach((note, k) => note.classList.toggle("on", k + 1 === now));
    trace.classList.toggle("started", now > 0);
    trace.classList.toggle("picking", guessing);
    stepNumber.textContent = now;

    // 마지막 걸음에서는 다음 자리에 처음부터가 와요
    again.hidden = now < total || !!ask;
    back.disabled = now <= 1 && !ask;
    next.hidden = !!ask || now === total;
    skip.hidden = !ask;
    check.hidden = !ask || guessing;
    keepInView(line);
  }

  // 지금 걸음의 코드 줄과 표의 줄이 화면 밖에 있으면 보이는 데까지만 민다
  function keepInView(line) {
    if (line) {
      const codeLine = codeLines[line - 1], top = codeLine.offsetTop, bottom = top + codeLine.offsetHeight;
      if (top < code.scrollTop) code.scrollTop = top;
      else if (bottom > code.scrollTop + code.clientHeight) code.scrollTop = bottom - code.clientHeight;
    }
    if (!now) return;
    // 좁은 화면에서는 위에 붙은 코드와 아래에 붙은 판이 표를 가려요. 그 사이가 보이는 자리예요
    const stacked = getComputedStyle(side).display === "contents";
    const top = stacked ? code.getBoundingClientRect().bottom + 8 : 12;
    const bottom = stacked ? panel.getBoundingClientRect().top - 52 : innerHeight - 12;   // 판 위 왼쪽에 창업실 단추가 떠 있어서 한 줄 더 띄워요
    const row = rows[now - 1].getBoundingClientRect();
    const move = row.top < top ? row.top - top : row.bottom > bottom ? row.bottom - bottom : 0;
    if (move) scrollBy({ top: move, behavior: calm.matches ? "auto" : "smooth" });
  }

  function startAsk(step, kind) {
    ask = { step, kind };
    now = step;
    notes[step - 1].dataset.state = "asking";
    if (kind === "line") {
      // 코드의 줄마다 누를 수 있는 단추를 덮는다
      codeLines.forEach((codeLine, k) => {
        const pick = document.createElement("button");
        pick.type = "button";
        pick.className = "pick";
        pick.setAttribute("aria-label", `${k + 1}번 줄`);
        pick.addEventListener("click", () => endAsk(k + 1 === lineOf(step) ? "hit" : "miss"));
        codeLine.append(pick);
      });
    } else {
      // 그 변수의 칸을 비우고 써넣는 칸을 놓는다
      ask.cell = rows[step - 1].cells[columns.indexOf(kind)];
      ask.answer = ask.cell.textContent.trim();
      ask.box = document.createElement("input");
      ask.box.inputMode = "numeric";
      ask.box.autocomplete = "off";
      ask.box.setAttribute("aria-label", `${step}번 걸음의 ${sheet.tHead.rows[0].cells[columns.indexOf(kind)].textContent.trim()}`);
      ask.cell.textContent = "";
      ask.cell.append(ask.box);
    }
    show();
    (ask.box || code).focus({ preventScroll: true });
  }

  // state: "hit" 맞힘, "miss" 틀림, "" 그냥 보기, null 그만두고 앞 걸음으로
  function endAsk(state) {
    const { step, cell, answer } = ask;
    code.querySelectorAll(".pick").forEach(pick => pick.remove());
    if (cell) cell.textContent = answer;
    ask = null;
    if (state === null) {
      delete notes[step - 1].dataset.state;
      now = seen;
    } else {
      notes[step - 1].dataset.state = state;
      now = seen = step;
    }
    show();
    next.focus({ preventScroll: true });
  }

  function goNext() {
    if (ask || now === total) return;
    if (now < seen) now++;
    else {
      const kind = notes[seen].dataset.ask;
      if (kind) return startAsk(seen + 1, kind);
      now = ++seen;
    }
    show();
  }
  function goBack() {
    if (ask) return endAsk(null);
    if (now > 1) { now--; show(); }
  }
  function confirmAnswer() {
    const typed = ask.box.value.trim();
    if (!typed) return ask.box.focus();
    endAsk(typed === ask.answer ? "hit" : "miss");
  }
  function restart() {
    notes.forEach(note => delete note.dataset.state);
    now = seen = 0;
    code.scrollTop = 0;
    show();
    scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
    next.focus({ preventScroll: true });
  }

  next.addEventListener("click", goNext);
  back.addEventListener("click", goBack);
  skip.addEventListener("click", () => endAsk(""));
  check.addEventListener("click", confirmAnswer);
  again.addEventListener("click", restart);
  // 걸음 번호를 누르면 이미 본 걸음으로 바로 간다
  rows.forEach((row, k) => row.cells[0].firstElementChild.addEventListener("click", () => {
    if (ask) return;
    now = k + 1;
    show();
  }));
  // 오른쪽 화살표는 다음, 왼쪽 화살표는 이전. 값을 쓰는 칸에서는 Enter가 확인
  document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (ask?.box && event.target === ask.box) {
      // 기본 동작을 막지 않으면 같은 Enter가 새로 초점을 받은 다음 단추까지 누른다
      if (event.key === "Enter") { event.preventDefault(); confirmAnswer(); }
      return;
    }
    if (event.key === "ArrowRight") goNext();
    else if (event.key === "ArrowLeft") goBack();
  });

  trace.classList.add("live");
  trace.querySelector(".start").hidden = false;
  trace.querySelector(".where").hidden = keys.hidden = false;
  show();
});
