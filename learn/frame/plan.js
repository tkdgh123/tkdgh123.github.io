// 공부 차례의 날짜표(ol.days)에서 지난날은 흐리게, 오늘은 붉게 표시해요. 날짜와 할 일은 HTML에 적혀 있어요.
// 스테이지 링크(a[data-stage-unit]) 뒤의 [data-stage-now]에는 그 단원의 스테이지 기록이 있을 때만 깬 판과 오늘 복습할 문제 수를 보여요.
// 쓰는 법: 화면 끝에 <script src="../../frame/plan.js" defer></script> 한 줄.
(() => {
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, "0")).join("-");
  for (const li of document.querySelectorAll(".days li")) {
    const day = li.querySelector("time").dateTime;
    li.classList.toggle("past", day < today);
    li.classList.toggle("today", day === today);
  }
  // 기록은 stage.js가 stage:<단원>에 저장해요. 여기서는 읽기만 해요
  const drawStageNow = () => {
    for (const link of document.querySelectorAll("a[data-stage-unit]")) {
      const box = link.parentElement.querySelector("[data-stage-now]");
      let unit = null;
      try { unit = JSON.parse(localStorage.getItem("stage:" + link.dataset.stageUnit)); } catch { /* 저장이 막혔거나 깨진 기록이면 숨긴 채로 둬요 */ }
      box.hidden = !unit;
      if (!unit) continue;
      box.querySelector("[data-cleared]").textContent = (unit.cleared || []).length;
      box.querySelector("[data-due]").textContent = Object.values(unit.due || {}).filter(d => d.day <= today).length;
    }
  };
  drawStageNow();
  addEventListener("pageshow", drawStageNow);   // 스테이지에서 뒤로 돌아오면 다시 읽어요
})();
