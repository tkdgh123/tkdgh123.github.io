// 친구 맞히기: 링크에 담긴 친구 기록으로 다섯 문항을 하나씩 맞힌다. 문항 글은 index.html에 있다.
const $ = id => document.getElementById(id);

export function runGuess(choices, { onSee, onTry }) {
  const items = [...$("qs").children];
  let i = 0, hit = 0;
  const show = n => items.forEach((li, j) => li.hidden = j > n);
  show(0);
  items.forEach(li => {
    const want = choices[li.dataset.k];
    li.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      if (li.classList.contains("done")) return;
      li.classList.add("done");
      const v = +b.dataset.v;
      if (v === want) hit++;
      b.classList.add(v === want ? "right" : "wrong");
      li.querySelector(`button[data-v="${want}"]`).classList.add("answer");
      setTimeout(() => {
        i++;
        if (i < items.length) { show(i); items[i].scrollIntoView({ behavior: "smooth", block: "center" }); }
        else finish();
      }, 900);
    }));
  });
  const finish = () => {
    $("gScore").textContent = `5개 가운데 ${hit}개를 맞혔어요.`;
    $("gdone").hidden = false;
    $("gdone").scrollIntoView({ behavior: "smooth", block: "center" });
  };
  $("seeFriend").addEventListener("click", onSee);
  $("tryMe").addEventListener("click", onTry);
}
