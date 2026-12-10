// 학사일정 표: 오늘과 견줘 지난 일은 흐리게, 하는 중인 일과 바로 다음 일은 눈에 띄게 한다.
// 날짜는 각 줄의 data-start, data-end에 손으로 적어 둔다. 시작일을 모르는 마감 줄은 data-end만 있다.

const now = Date.now();
let nextMarked = false;

for (const row of document.querySelectorAll(".agenda tr[data-end]")) {
  const end = Date.parse(row.dataset.end);
  const start = row.dataset.start ? Date.parse(row.dataset.start) : null;
  if (end < now) {
    row.classList.add("past");
  } else if (start !== null && start <= now) {
    row.classList.add("now");
  } else if (!nextMarked) {
    row.classList.add("next");
    nextMarked = true;
  }
}
