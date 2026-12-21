// 결과지 채우기. 글의 틀(칸 이름, 안내, 정지 화면, 빨간 네모 자리)은 index.html에 있고 여기서는 숫자와 판정만 넣는다.
import { ratio } from "./stat.js";

const $ = id => document.getElementById(id);
const pct = v => Math.round(v * 100) + "%";
const two = n => String(n).padStart(2, "0");

// 정지 화면 시각의 초: 그 장면에서 손이 처음 움직인 때. 끝까지 안 움직였으면 장면이 끝난 때
const MOMENT = {
  e: (r, sc) => r.e.first === null ? sc.elev.maxMs : sc.elev.runnerAt + r.e.first,
  c: (r, sc) => r.c.first ?? r.c.leftAt ?? sc.chat.lengthMs,
  k: (r, sc) => r.k.at ?? sc.chick.takenAt,
  r: (r, sc) => r.r.runAt ?? sc.rain.lengthMs,
  t: (r, sc) => r.t.startAt ?? sc.train.doorMaxMs,
};
// 결말에 따라 다른 정지 화면(index.html의 data-shot). 빨간 네모는 그 결말에서 손이 한 일이 보이는 곳
const SHOT = {
  e: r => r.e.kind ?? "none",
  c: r => r.c.sentAt !== null ? "sent" : r.c.left ? "left" : r.c.typed > 0 ? "typed" : "silent",
  k: r => r.k.ate ? "ate" : r.k.pushed ? "push" : "none",
  r: r => r.r.home ? "home" : "stay",
  t: r => r.t.boarded ? "in" : r.t.startAt !== null ? "miss" : "stay",
};

export function fillResult({ s, rec, scenes, counts, erased, th, friend }) {
  const d = new Date();
  $("rDate").textContent = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
  $("rType").textContent = s.type.name;
  $("rText").textContent = s.type.text;

  const paper = $("paper");
  paper.classList.toggle("friend", !!friend);
  let anyRef = false;
  for (const li of paper.querySelectorAll(".tape")) {
    const k = li.dataset.k;
    li.querySelector(".did").textContent = s.rows[k].say;
    const r = ratio(counts, k, s.choices[k], th.minTotal);
    li.querySelector(".ref em").textContent = r === null ? "" : pct(r);
    li.classList.toggle("noref", r === null);
    li.classList.toggle("is-rare", r !== null && r < th.rareRatio);
    if (r !== null) anyRef = true;
    li.classList.toggle("best", k === s.best);
    const shot = SHOT[k](rec);
    for (const el of li.querySelectorAll(".shot[data-shot]")) el.hidden = el.dataset.shot !== shot;
    const time = li.querySelector(".ts time");
    time.textContent = `${time.dataset.from}:${two(Math.min(59, Math.max(0, Math.floor(MOMENT[k](rec, scenes) / 1000))))}`;
  }
  paper.classList.toggle("noref", !anyRef);
  const best = paper.querySelector(`.tape[data-k="${s.best}"] .ts`).firstChild.textContent.trim();
  $("rLine").textContent = `${best}, ${s.rows[s.best].say}`;

  for (const li of $("axes").children) {
    const v = s.axes[li.dataset.a];
    li.querySelector("b").style.width = v + "%";
    li.querySelector("em").textContent = v;
  }

  $("erased").hidden = !erased || friend;
  $("erasedText").textContent = erased || "";
}
