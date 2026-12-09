// 발표 노트 페이지의 움직임 둘.
// 1) 두 장치를 꺼 보기: 표(table.scores)의 숫자를 그대로 읽어 고른 칸을 크게 보여 줘요. 숫자를 고치려면 HTML의 표만 고치면 돼요.
// 2) 단락이 화면에 들어올 때 아래에서 올라오기. 스크립트가 없으면 처음부터 다 보여요.

document.documentElement.classList.add("js");

// 표의 열 차례: 둘 다 켬, replay만, target만, 둘 다 끔
const COLUMN_FOR = { "true true": 0, "true false": 1, "false true": 2, "false false": 3 };

const switchBox = document.getElementById("switch");
if (switchBox) {
  const controls = switchBox.querySelector(".controls");
  const scoreLine = switchBox.querySelector(".score");
  const output = document.getElementById("score");
  const say = document.getElementById("say");
  const gameButtons = [...switchBox.querySelectorAll(".games button")];
  const partButtons = [...switchBox.querySelectorAll(".parts button")];
  const rows = [...switchBox.querySelectorAll(".scores tbody tr")];

  controls.hidden = false;
  scoreLine.hidden = false;

  function isOn(part) {
    return partButtons.find((b) => b.dataset.part === part).getAttribute("aria-pressed") === "true";
  }

  function show() {
    const game = gameButtons.find((b) => b.getAttribute("aria-checked") === "true").textContent;
    const replay = isOn("replay");
    const target = isOn("target");
    const column = COLUMN_FOR[`${replay} ${target}`];
    const row = rows.find((r) => r.querySelector("th").textContent === game);
    const cells = [...row.querySelectorAll("td")];
    const score = cells[column].textContent;
    const full = parseFloat(cells[0].textContent);

    rows.forEach((r) => {
      r.classList.toggle("row-on", r === row);
      r.querySelectorAll("td").forEach((td, i) => td.classList.toggle("on", r === row && i === column));
    });

    output.textContent = score;
    output.classList.remove("bump");
    void output.offsetWidth;
    output.classList.add("bump");

    const state = `replay ${replay ? "켬" : "끔"}, target network ${target ? "켬" : "끔"}`;
    say.textContent = column === 0
      ? `${game}, 두 장치를 다 켠 점수예요.`
      : `${game}, ${state}. 다 켠 점수의 ${Math.round((parseFloat(score) / full) * 100)}%예요.`;
  }

  gameButtons.forEach((button) => button.addEventListener("click", () => {
    gameButtons.forEach((b) => b.setAttribute("aria-checked", String(b === button)));
    show();
  }));

  // 게임 고르기는 라디오 묶음이라 화살표 키로도 옮겨 다녀요
  switchBox.querySelector(".games").addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const now = gameButtons.findIndex((b) => b.getAttribute("aria-checked") === "true");
    const next = gameButtons[(now + step + gameButtons.length) % gameButtons.length];
    next.focus();
    next.click();
  });

  partButtons.forEach((button) => button.addEventListener("click", () => {
    button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
    show();
  }));

  show();
}

// 들어올 때 올라오기: 한꺼번에 들어온 것끼리는 70ms씩 늦게
const STAGGER_MS = 70;
const watcher = new IntersectionObserver((entries) => {
  entries.filter((entry) => entry.isIntersecting).forEach((entry, order) => {
    entry.target.style.transitionDelay = `${Math.min(order, 4) * STAGGER_MS}ms`;
    entry.target.classList.add("in");
    watcher.unobserve(entry.target);
  });
}, { rootMargin: "0px 0px -8% 0px" });

document.querySelectorAll(".talk-head, .flow > li, .band-left, .band-right > *, .qa h2, .qa-text p, .end-links").forEach((element) => {
  element.classList.add("rise");
  watcher.observe(element);
});
