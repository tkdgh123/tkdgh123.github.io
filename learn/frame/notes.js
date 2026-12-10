// 요점, 공부 화면에서 지금 읽는 곳을 왼쪽 목록에 표시해요(aria-current). 다른 일은 하지 않아요.
// 목록의 #링크가 가리키는 곳(한 쪽짜리 요점은 단원 section, 단원별 공부 쪽은 소제목 h3)을 따라가요.
// 쓰는 법: 화면 끝에 <script src="../../frame/notes.js" defer></script> 한 줄.
(() => {
  const links = new Map();
  for (const a of document.querySelectorAll('.notes .toc a[href^="#"]')) links.set(a.getAttribute("href").slice(1), a);
  const targets = [...links.keys()].map(id => document.getElementById(id)).filter(Boolean);
  if (!targets.length) return;

  let current = null;
  const mark = id => {
    if (id === current) return;
    if (current) links.get(current).removeAttribute("aria-current");
    current = id;
    links.get(id).setAttribute("aria-current", "location");
  };
  // 화면 위에서 30% 줄을 지나간 곳 가운데 마지막 것이 지금 읽는 곳이에요
  const pick = () => {
    const line = innerHeight * 0.3;
    let id = targets[0].id;
    for (const t of targets) { if (t.getBoundingClientRect().top <= line) id = t.id; else break; }
    mark(id);
  };
  addEventListener("scroll", () => requestAnimationFrame(pick), { passive: true });
  pick();
})();
