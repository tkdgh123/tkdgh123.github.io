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
