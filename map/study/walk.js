// 한 줄씩 따라가기 칸: .walk 안의 코드 줄(pre span)과 걸음(ol li)을 맞춰 한 걸음씩 넘긴다.
// 글과 값은 전부 index.html에 있고 여기서는 지금 걸음 표시(now)만 옮긴다.
// 이 파일이 안 돌면 걸음이 위에서 아래로 다 보인다.
document.querySelectorAll(".walk").forEach(walk => {
  const pre = walk.querySelector("pre"), lines = [...pre.querySelectorAll("span")], steps = [...walk.querySelectorAll("ol > li")];
  const nav = walk.querySelector(".walk-nav"), [first, prev, next] = nav.querySelectorAll("button"), count = nav.querySelector("output");
  let at = 0;

  function go(to) {
    at = Math.max(0, Math.min(steps.length - 1, to));
    steps.forEach((step, k) => step.classList.toggle("now", k === at));
    const ran = steps[at].dataset.line.split(" ").map(Number);
    lines.forEach((line, k) => line.classList.toggle("now", ran.includes(k + 1)));
    // 코드가 길어 칸 안에서 넘칠 때는 방금 실행한 줄이 칸 가운데쯤 오게 한다
    const top = lines[ran[0] - 1];
    pre.scrollTop = top.offsetTop - pre.clientHeight / 2;
    first.disabled = prev.disabled = at === 0;
    next.disabled = at === steps.length - 1;
    count.textContent = (at + 1) + " / " + steps.length;
  }

  // 단추를 눌렀는데 코드가 종이 밖으로 밀려나 있으면 칸 전체가 보이게 종이를 조금 넘긴다
  const press = to => { go(to); walk.scrollIntoView({ block: "nearest" }); };
  first.addEventListener("click", () => press(0));
  prev.addEventListener("click", () => press(at - 1));
  next.addEventListener("click", () => press(at + 1));
  nav.hidden = false;
  walk.classList.add("on");
  go(0);
});
