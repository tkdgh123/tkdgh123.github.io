// 결과지 채우기. 글의 틀(칸 이름, 안내)은 index.html에 있고 여기서는 숫자와 판정만 넣는다.
import { ratio } from "./stat.js";

const $ = id => document.getElementById(id);
const pct = v => Math.round(v * 100) + "%";

export function fillResult({ s, counts, erased, th, friend }) {
  const d = new Date(), p = n => String(n).padStart(2, "0");
  $("rDate").textContent = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${p(d.getHours())}:${p(d.getMinutes())}`;
  $("rType").textContent = s.type.name;
  $("rText").textContent = s.type.text;

  const paper = $("paper");
  paper.classList.toggle("friend", !!friend);
  let anyRef = false;
  for (const tr of paper.querySelectorAll(".rows tbody tr")) {
    const k = tr.dataset.k, did = tr.querySelector(".did"), ref = tr.querySelector(".ref");
    did.textContent = s.rows[k].say;
    const r = ratio(counts, k, s.choices[k], th.minTotal);
    ref.textContent = r === null ? "" : pct(r);
    if (r !== null) anyRef = true;
    if (r !== null && r < th.rareRatio) ref.insertAdjacentHTML("beforeend", ' <b class="low">드묾</b>');
    tr.classList.toggle("best", k === s.best);
  }
  paper.classList.toggle("noref", !anyRef);
  const best = paper.querySelector(`.rows tr[data-k="${s.best}"] th`).textContent;
  $("rLine").textContent = `${best}, ${s.rows[s.best].say}`;

  for (const li of $("axes").children) {
    const v = s.axes[li.dataset.a];
    li.querySelector("b").style.width = v + "%";
    li.querySelector("em").textContent = v;
  }

  $("erased").hidden = !erased || friend;
  $("erasedText").textContent = erased || "";
}
