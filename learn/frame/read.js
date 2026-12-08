// 도해 따라 읽기: 설명을 하나씩 넘기면서 그림에서 그 번호의 조각만 또렷하게 한다.
// 그림(SVG)과 설명 글은 전부 HTML에 있어요.
//   section.scene   장면 하나 = 그림 한 장 + 설명 여럿. 한 번에 한 장면만 보여요
//   figure.fig      그림 속 조각에 data-part="1" 처럼 설명 번호를 적어요 (여러 설명에 걸치면 "2 3")
//   ol.caps         li 하나가 설명 하나. 그 번호의 조각이 그림에 없으면 그림 전체가 또렷해요
//   p.keys          이전, 다음, 그리고 마지막 설명에서 나타나는 다음 화면 링크
document.querySelectorAll(".read").forEach(read => {
  const scenes = [...read.querySelectorAll(".scene")];
  const caps = scenes.flatMap(scene => [...scene.querySelectorAll(".caps > li")].map((item, k) => ({ item, scene, number: String(k + 1) })));
  const keys = read.querySelector(".keys"), [back, next] = keys.querySelectorAll("button"), go = keys.querySelector("a"), count = keys.querySelector("output");
  let now = 0;   // 지금 읽는 설명 (모든 장면을 이어서 센 번호, 0부터)

  function show() {
    const cap = caps[now];
    scenes.forEach(scene => { scene.hidden = scene !== cap.scene; });
    caps.forEach(other => other.item.classList.toggle("on", other === cap));
    const parts = [...cap.scene.querySelectorAll(".fig [data-part]")];
    const lit = parts.filter(part => part.dataset.part.split(" ").includes(cap.number));
    parts.forEach(part => part.classList.toggle("lit", lit.includes(part)));
    const fig = cap.scene.querySelector(".fig");
    fig.classList.toggle("focus", lit.length > 0);
    // 좁은 화면에서는 그림이 틀보다 넓어요. 또렷해진 조각이 틀 가운데에 오게 옆으로 밀어요
    if (lit.length && fig.scrollWidth > fig.clientWidth) {
      const boxes = lit.map(part => part.getBoundingClientRect());
      const middle = (Math.min(...boxes.map(box => box.left)) + Math.max(...boxes.map(box => box.right))) / 2;
      const frame = fig.getBoundingClientRect();
      fig.scrollBy({ left: middle - (frame.left + frame.width / 2), behavior: "smooth" });
    }
    count.textContent = now + 1;
    back.disabled = now === 0;
    next.hidden = now === caps.length - 1;
    go.hidden = !next.hidden;
  }
  function move(to) {
    if (to < 0 || to >= caps.length || to === now) return;
    const sceneChanged = caps[to].scene !== caps[now].scene;
    now = to;
    show();
    if (sceneChanged) scrollTo(0, 0);
  }

  next.addEventListener("click", () => move(now + 1));
  back.addEventListener("click", () => move(now - 1));
  caps.forEach((cap, k) => cap.item.addEventListener("click", () => move(k)));
  // 오른쪽 화살표는 다음, 왼쪽 화살표는 이전
  document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === "ArrowRight") move(now + 1);
    else if (event.key === "ArrowLeft") move(now - 1);
  });

  read.classList.add("live");
  keys.hidden = false;
  show();
});
