// 학교 페이지: 파일철이 화면에 들어올 때 그림, 글, 바로 가기 순서로 솟게 한다.
document.querySelectorAll(".slip").forEach((s, i) => s.style.setProperty("--i", i));
const seen = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
}), { rootMargin: "0px 0px -8% 0px" });
for (const w of document.querySelectorAll(".work")) {
  [w.querySelector(".pic"), w.querySelector(".txt"), w.querySelector(":scope > .links")].filter(Boolean).forEach((el, i) => {
    el.classList.add("reveal"); el.style.setProperty("--d", i * 80 + "ms"); seen.observe(el);
  });
}
