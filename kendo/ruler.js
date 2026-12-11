// 거리 자: 슬라이더로 두 사람을 움직이고 지금 거리에 해당하는 칸을 밝혀요.
const PX_PER_M = 300;          // 위에서 본 그림
const REACH_LEFT = 110;        // 아래 막대 그림에서 3.0m 자리
const REACH_PX_PER_M = 486;

const root = document.getElementById("ruler");
const input = document.getElementById("gap");
const notes = [...root.querySelectorAll(".zone-notes article")];

function draw() {
  const gap = -input.value / 100;
  const half = (gap / 2) * PX_PER_M;
  document.getElementById("left").setAttribute("transform", `translate(${600 - half} 125)`);
  document.getElementById("right").setAttribute("transform", `translate(${600 + half} 125)`);
  document.getElementById("span").setAttribute("d", `M${600 - half} 190v22M${600 - half} 201H${600 + half}M${600 + half} 190v22`);
  document.getElementById("gapText").textContent = `${gap.toFixed(2)}m`;
  document.getElementById("cursor").setAttribute("d", `M${REACH_LEFT + (3 - gap) * REACH_PX_PER_M} 34V214`);
  const now = notes.find((n) => gap >= +n.dataset.from && gap < +n.dataset.to);
  notes.forEach((n) => n.classList.toggle("now", n === now));
  input.setAttribute("aria-valuetext", `${gap.toFixed(2)}미터, ${now.querySelector("h3").textContent}`);
}

input.addEventListener("input", draw);
draw();
