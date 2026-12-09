// 질문 연습: 내 생각을 적거나 "모르겠어요"를 눌러야 단서 1이 열리고, 앞 칸을 열어야 다음 칸이 열려요.
// 적은 글과 어디까지 열었는지는 이 기기의 localStorage에 남아요(열쇠 ask:논문:질문).
//   article.q            질문 하나. id가 열쇠의 끝이에요
//   .mine textarea       내 생각,  .mine button  모르겠어요
//   .ladder details      단서 1, 단서 2, 답 순서. summary의 data-lock이 잠겼을 때 보이는 글
//   .qindex              왼쪽 목록. 답을 연 질문의 li에 .done
const page = document.querySelector(".asks");
const paperId = page.id;
const tally = document.querySelector(".qindex .tally output");
const MIN_LETTERS = 2;   // 이만큼은 적어야 단서가 열려요

function load(key) {
  try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
}
function save(key, state) {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* 저장이 막힌 브라우저면 그냥 넘어가요 */ }
}

function countDone() {
  const done = document.querySelectorAll(".qindex li.done").length;
  if (tally) tally.textContent = done;
}

document.querySelectorAll(".q").forEach(card => {
  const key = "ask:" + paperId + ":" + card.id;
  const state = load(key);
  const text = card.querySelector(".mine textarea");
  const dunno = card.querySelector(".mine button");
  const rungs = [...card.querySelectorAll(".ladder details")];
  const entry = document.querySelector('.qindex a[href="#' + card.id + '"]');

  function ready(k) {
    if (k === 0) return text.value.trim().length >= MIN_LETTERS || state.dunno;
    return rungs[k - 1].open;
  }
  function paint() {
    rungs.forEach((rung, k) => {
      const summary = rung.querySelector("summary");
      summary.setAttribute("aria-disabled", String(!rung.open && !ready(k)));
    });
    dunno.setAttribute("aria-pressed", String(!!state.dunno));
    if (entry) entry.parentElement.classList.toggle("done", rungs[rungs.length - 1].open);
    countDone();
  }

  // 남겨 둔 것 되살리기
  text.value = state.text || "";
  rungs.forEach((rung, k) => { rung.open = k < (state.opened || 0); });

  rungs.forEach((rung, k) => {
    rung.querySelector("summary").addEventListener("click", event => {
      if (!rung.open && !ready(k)) event.preventDefault();
    });
    rung.addEventListener("toggle", () => {
      // 닫으면 뒤 칸도 같이 닫아요. 앞 칸 없이 뒤 칸만 열린 채로 남지 않게
      if (!rung.open) rungs.slice(k + 1).forEach(after => { after.open = false; });
      state.opened = rungs.filter(one => one.open).length;
      save(key, state);
      paint();
    });
  });
  text.addEventListener("input", () => { state.text = text.value; save(key, state); paint(); });
  dunno.hidden = false;
  dunno.addEventListener("click", () => { state.dunno = !state.dunno; save(key, state); paint(); });
  paint();
});
