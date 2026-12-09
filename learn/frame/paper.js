// 세 번 읽기: 지금 화면에 보이는 조각이 논문의 어디인지 축소판에 진하게 표시한다.
// 글과 그림, 칠한 자리는 전부 HTML에 있어요.
//   nav.sheets        논문 축소판. a 하나가 이번에 읽는 곳이고 href가 그 조각의 id를 가리켜요
//   article.piece     조각 하나. id가 있어야 축소판과 이어져요
document.querySelectorAll(".paper").forEach(paper => {
  const marks = [...paper.querySelectorAll(".sheets a")];
  const pieces = [...paper.querySelectorAll(".piece[id]")];
  const list = paper.querySelector(".sheets ol");
  let current = null;

  function pick() {
    // 화면 위에서 3분의 1 높이를 지난 마지막 조각을 지금 읽는 조각으로 봐요
    const line = innerHeight / 3;
    const piece = pieces.filter(one => one.getBoundingClientRect().top <= line).pop() || pieces[0];
    if (piece === current) return;
    current = piece;
    marks.forEach(mark => mark.classList.toggle("on", mark.hash === "#" + piece.id));
    // 좁은 화면에서는 축소판이 옆으로 긴 띠라서, 칠한 쪽이 띠 가운데에 오게 밀어요
    const first = marks.find(mark => mark.classList.contains("on"));
    if (first && list.scrollWidth > list.clientWidth) {
      const sheet = first.parentElement.getBoundingClientRect(), frame = list.getBoundingClientRect();
      list.scrollBy({ left: sheet.left + sheet.width / 2 - (frame.left + frame.width / 2), behavior: "smooth" });
    }
  }

  addEventListener("scroll", pick, { passive: true });
  addEventListener("resize", pick);
  pick();
});

// 단계 그림(figure.build): 다음을 누를 때마다 조각이 하나씩 쌓이고 그 걸음의 설명만 보여요.
//   [data-step="n"]   n번째 걸음부터 보이는 조각
//   [data-only="n m"] 그 걸음에만 보이는 조각
//   ol.steps > li     걸음마다 설명 하나
//   p.keys            이전, 다음 단추와 몇 번째인지
document.querySelectorAll(".build").forEach(fig => {
  const steps = [...fig.querySelectorAll(".steps > li")];
  const parts = [...fig.querySelectorAll("[data-step], [data-only]")];
  const keys = fig.querySelector(".keys");
  if (!keys || !steps.length) return;
  const [back, next] = keys.querySelectorAll("button"), count = keys.querySelector("output");
  const canvas = fig.querySelector(".canvas");
  let now = 1;

  function show() {
    const fresh = [];
    parts.forEach(part => {
      const only = part.dataset.only && part.dataset.only.split(" ").map(Number);
      const seen = only ? only.includes(now) : Number(part.dataset.step) <= now;
      const isNew = only ? seen : Number(part.dataset.step) === now;
      part.classList.toggle("gone", !seen);
      part.classList.toggle("now", isNew && now > 1);
      if (isNew) fresh.push(part);
    });
    steps.forEach((step, k) => step.classList.toggle("on", k === now - 1));
    count.textContent = now + " / " + steps.length;
    back.disabled = now === 1;
    next.disabled = now === steps.length;
    // 좁은 화면에서 그림이 틀보다 넓으면 새로 나온 조각이 틀 가운데에 오게 밀어요
    if (fresh.length && canvas.scrollWidth > canvas.clientWidth) {
      const boxes = fresh.map(part => part.getBoundingClientRect()).filter(box => box.width);
      if (boxes.length) {
        const middle = (Math.min(...boxes.map(box => box.left)) + Math.max(...boxes.map(box => box.right))) / 2;
        const frame = canvas.getBoundingClientRect();
        canvas.scrollBy({ left: middle - (frame.left + frame.width / 2), behavior: "smooth" });
      }
    }
  }

  back.addEventListener("click", () => { if (now > 1) { now--; show(); } });
  next.addEventListener("click", () => { if (now < steps.length) { now++; show(); } });
  fig.classList.add("live");
  keys.hidden = false;
  show();
});
