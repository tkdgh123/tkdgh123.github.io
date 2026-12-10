// 요점 화면에서 지금 읽는 단원을 왼쪽 단원 목록에 표시해요(aria-current). 다른 일은 하지 않아요.
// 쓰는 법: notes.html 끝에 <script src="../../frame/notes.js" defer></script> 한 줄.
(() => {
  const links = new Map();
  for (const a of document.querySelectorAll('.notes .toc a[href^="#"]')) links.set(a.getAttribute("href").slice(1), a);
  const sections = [...document.querySelectorAll(".notes main > section[id]")].filter(s => links.has(s.id));
  if (!sections.length) return;

  let current = null;
  const mark = id => {
    if (id === current) return;
    if (current) links.get(current).removeAttribute("aria-current");
    current = id;
    links.get(id).setAttribute("aria-current", "location");
  };
  // 화면 위에서 30% 줄을 지나간 단원 가운데 마지막 것이 지금 단원이에요
  const pick = () => {
    const line = innerHeight * 0.3;
    let id = sections[0].id;
    for (const s of sections) { if (s.getBoundingClientRect().top <= line) id = s.id; else break; }
    mark(id);
  };
  addEventListener("scroll", () => requestAnimationFrame(pick), { passive: true });
  pick();
})();
