// 목차: 좁은 화면에서 여닫기, 지금 보는 칸 표시, 대학 주소(#u-...)로 오면 그 대학 펼치기

const side = document.getElementById("side");
const menuButton = document.getElementById("menu-btn");
const navLinks = [...side.querySelectorAll("a.nav")];

function setMenu(open) {
  side.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.textContent = open ? "닫기" : "목차";
}

menuButton.addEventListener("click", () => setMenu(!side.classList.contains("open")));
side.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

// 목차가 길어 넓은 화면에서도 스크롤되므로, 표시한 칸이 목차 밖으로 잘리지 않게 목차만 움직인다
const NAV_MARGIN = 40;
function keepInSide(a) {
  const top = a.offsetTop;
  const bottom = top + a.offsetHeight;
  if (top < side.scrollTop + NAV_MARGIN) side.scrollTop = top - NAV_MARGIN;
  else if (bottom > side.scrollTop + side.clientHeight - NAV_MARGIN) side.scrollTop = bottom - side.clientHeight + NAV_MARGIN;
}

// 화면 위쪽 1/3 안에 들어온 칸을 목차에서 표시한다
const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
const watcher = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const a of navLinks) {
        const current = a.getAttribute("href") === `#${entry.target.id}`;
        a.setAttribute("aria-current", String(current));
        if (current) keepInSide(a);
      }
    }
  },
  { rootMargin: "0px 0px -66% 0px" }
);
sections.forEach((s) => watcher.observe(s));

function openUni(hash) {
  const target = hash.startsWith("#u-") && document.getElementById(hash.slice(1));
  if (target && target.tagName === "DETAILS") target.open = true;
}
// 같은 대학을 두 번 눌러도 펼쳐지게 주소 바뀜과 클릭 둘 다 본다
window.addEventListener("hashchange", () => openUni(location.hash));
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#u-"]');
  if (link) openUni(link.getAttribute("href"));
});
openUni(location.hash);
