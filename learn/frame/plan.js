// 공부 차례의 날짜표(ol.days)에서 지난날은 흐리게, 오늘은 붉게 표시해요. 날짜와 할 일은 HTML에 적혀 있어요.
// 쓰는 법: 화면 끝에 <script src="../../frame/plan.js" defer></script> 한 줄.
(() => {
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, "0")).join("-");
  for (const li of document.querySelectorAll(".days li")) {
    const day = li.querySelector("time").dateTime;
    li.classList.toggle("past", day < today);
    li.classList.toggle("today", day === today);
  }
})();
