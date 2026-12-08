// 실행 필름: 표의 열 하나가 걸음 하나예요. 이 파일은 열을 차례로 열고, 맞힐 칸의 답을 견주기만 해요.
// 코드, 점, 값, 걸음마다의 설명은 전부 HTML에 있어요.
//   table.film   .code의 행 = 코드 한 줄, td.ran = 그 걸음에 실행한 줄
//                .vars의 행 = 변수 하나(data-var), td.new = 그 걸음에 바뀐 값
//   ol.notes     li 하나가 걸음 하나. data-ask="line"이면 점이 찍힐 줄을, 변수 이름이면 그 값을 먼저 맞혀요
//   p.keys       단추 다섯: 처음부터, 이전, 모르겠어요, 확인, 다음
document.querySelectorAll(".trace").forEach(trace => {
  const reel = trace.querySelector(".reel"), film = trace.querySelector(".film");
  const route = trace.querySelector(".route"), routeLine = route.querySelector("polyline");
  const heads = [...film.tHead.rows[0].cells].slice(1);
  const codeRows = [...film.querySelectorAll(".code tr")], varRows = [...film.querySelectorAll(".vars tr")];
  const notes = [...trace.querySelectorAll(".notes > li")];
  const where = trace.querySelector(".where"), stepNumber = where.querySelector(".at"), lineNumber = where.querySelector(".ln");
  const keys = trace.querySelector(".keys"), [again, back, skip, check, next] = keys.querySelectorAll("button");
  const total = notes.length;

  let now = 0;       // 지금 보고 있는 걸음 (0은 시작 전)
  let seen = 0;      // 열어 본 마지막 걸음
  let ask = null;    // 맞히는 중이면 { step, kind, cell, answer, box }

  // 그 걸음에 실행한 줄 번호 (없으면 0)
  const lineOf = step => codeRows.findIndex(row => row.cells[step].classList.contains("ran")) + 1;
  // 값을 맞히는 동안에는 그 걸음의 점과 다른 값은 미리 보여 줘요
  const lastOpen = () => ask && ask.kind !== "line" ? ask.step : seen;

  function show() {
    const open = lastOpen(), line = ask?.kind === "line" ? 0 : lineOf(now);
    [...codeRows, ...varRows].forEach(row => {
      for (let step = 1; step <= total; step++) {
        row.cells[step].classList.toggle("later", step > open);
        row.cells[step].classList.toggle("now", step === now);
      }
    });
    heads.forEach((head, k) => {
      head.classList.toggle("now", k + 1 === now);
      head.firstElementChild.disabled = k + 1 > seen;
    });
    codeRows.forEach((row, k) => row.classList.toggle("now", k + 1 === line));
    notes.forEach((note, k) => note.classList.toggle("on", k + 1 === now));
    trace.classList.toggle("started", now > 0);
    stepNumber.textContent = now;
    lineNumber.textContent = line;
    lineNumber.parentElement.hidden = !line;

    again.disabled = seen === 0 && !ask;
    back.disabled = now <= 1 && !ask;
    next.hidden = !!ask;
    next.disabled = now === total;
    skip.hidden = !ask;
    check.hidden = !ask || ask.kind === "line";
    drawRoute();
    keepInView();
  }

  // 실행한 줄의 점을 걸음 순서대로 잇는다
  function drawRoute() {
    const box = film.getBoundingClientRect(), points = [];
    for (let step = 1; step <= lastOpen(); step++) {
      const dot = codeRows[lineOf(step) - 1].cells[step].getBoundingClientRect();
      points.push(`${dot.left + dot.width / 2 - box.left},${dot.top + dot.height / 2 - box.top}`);
    }
    route.setAttribute("width", film.offsetWidth);
    route.setAttribute("height", film.offsetHeight);
    routeLine.setAttribute("points", points.join(" "));
  }

  // 필름이 옆으로 밀리는 화면에서는 지금 걸음 열이 코드 칸에 가리지 않게 민다
  function keepInView() {
    if (now === 0 || reel.scrollWidth <= reel.clientWidth) return;
    const head = heads[now - 1], codeWidth = film.tHead.rows[0].cells[0].offsetWidth;
    const left = head.offsetLeft - codeWidth, right = head.offsetLeft + head.offsetWidth - reel.clientWidth;
    if (reel.scrollLeft > left) reel.scrollLeft = left;
    else if (reel.scrollLeft < right) reel.scrollLeft = right;
  }

  function startAsk(step, kind) {
    ask = { step, kind };
    now = step;
    notes[step - 1].dataset.state = "asking";
    if (kind === "line") {
      // 그 걸음 열의 줄마다 누를 수 있는 빈 동그라미를 놓는다
      codeRows.forEach((row, k) => {
        const pick = document.createElement("button");
        pick.type = "button";
        pick.className = "pick";
        pick.setAttribute("aria-label", `${k + 1}번 줄`);
        pick.addEventListener("click", () => endAsk(k + 1 === lineOf(step) ? "hit" : "miss"));
        row.cells[step].append(pick);
      });
    } else {
      // 그 변수의 칸을 비우고 써넣는 칸을 놓는다
      const row = varRows.find(row => row.dataset.var === kind);
      ask.cell = row.cells[step];
      ask.answer = ask.cell.textContent.trim();
      ask.box = document.createElement("input");
      ask.box.inputMode = "numeric";
      ask.box.autocomplete = "off";
      ask.box.setAttribute("aria-label", row.cells[0].textContent.trim());
      ask.cell.textContent = "";
      ask.cell.append(ask.box);
    }
    show();
    (ask.box || skip).focus();
  }

  // state: "hit" 맞힘, "miss" 틀림, "" 그냥 보기, null 그만두고 앞 걸음으로
  function endAsk(state) {
    const { step, cell, answer } = ask;
    film.querySelectorAll(".pick").forEach(pick => pick.remove());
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
    next.focus();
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

  next.addEventListener("click", goNext);
  back.addEventListener("click", goBack);
  skip.addEventListener("click", () => endAsk(""));
  check.addEventListener("click", confirmAnswer);
  again.addEventListener("click", () => {
    if (ask) endAsk(null);
    notes.forEach(note => delete note.dataset.state);
    now = seen = 0;
    reel.scrollLeft = 0;
    show();
  });
  // 걸음 번호를 누르면 이미 본 걸음으로 바로 간다
  heads.forEach((head, k) => head.firstElementChild.addEventListener("click", () => {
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
  new ResizeObserver(drawRoute).observe(film);

  trace.classList.add("live");
  trace.querySelector(".start").hidden = false;
  where.hidden = keys.hidden = false;
  show();
});
