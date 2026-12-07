// 공부 지도: index.html의 단원 글(갈래 h2, 묶음 h3, 단원 h4)을 읽어 손그림 지도로 그린다. 그리기는 ../ink.js
const box = document.getElementById("maps"), whole = document.getElementById("whole"), units = document.getElementById("units");
const DONE_KEY = "study-done";   // 설명할 수 있다고 표시한 단원 id 목록(이 브라우저에만 남는다)
const done = new Set(JSON.parse(localStorage.getItem(DONE_KEY) || "[]"));
const title = el => el.textContent.trim();

function build() {
  const kids = [...units.querySelectorAll(":scope > section")].map(main => {
    const arts = [...main.querySelectorAll("article")];
    return {
      name: title(main.querySelector("h2")), k: 1, cnt: arts.filter(a => done.has(a.id)).length + "/" + arts.length,
      kids: [...main.querySelectorAll(":scope > section")].map(sub => ({
        name: title(sub.querySelector("h3")), k: 2,
        kids: [...sub.querySelectorAll("article")].map(a => ({
          name: title(a.querySelector("h4")), href: "#" + a.id, pre: a.dataset.step || "",
          cls: (a.dataset.step ? "first" : "later") + (done.has(a.id) ? " done" : "")
        }))
      }))
    };
  });
  return { name: "공부 지도", k: 0, kids };
}

let unfocus = null;
function draw() {
  whole.hidden = true;
  unfocus = drawMap(build(), { box, href: c => c.href, onFocus: on => whole.hidden = !on });
  markOpen();
}

// 주소 끝의 #단원으로 그 단원 종이를 열고 닫는다
const openId = () => decodeURIComponent(location.hash.slice(1));
function markOpen() {
  box.querySelectorAll(".open").forEach(g => g.classList.remove("open"));
  const id = openId();
  if (id) box.querySelectorAll(`a[href="#${CSS.escape(id)}"] > g`).forEach(g => g.classList.add("open"));
}
function show() {
  units.querySelector("article.open")?.classList.remove("open");
  const art = openId() && document.getElementById(openId());
  if (art && art.matches("#units article")) {
    art.classList.add("open"); art.scrollTop = 0;
    art.tabIndex = -1; art.focus({ preventScroll: true });   // 화살표 키로 종이를 넘길 수 있게
  }
  document.body.classList.toggle("reading", !!art);
  markOpen();
}
function closeUnit() {
  if (!location.hash) return;
  history.pushState(null, "", location.pathname + location.search);
  show();
}
addEventListener("hashchange", show);
addEventListener("popstate", show);
document.getElementById("close").addEventListener("click", e => { e.preventDefault(); closeUnit(); });
addEventListener("keydown", e => { if (e.key !== "Escape") return; if (location.hash) closeUnit(); else unfocus && unfocus(); });
whole.addEventListener("click", () => unfocus && unfocus());

// 설명할 수 있어요 표시
units.querySelectorAll("article").forEach(a => {
  const check = a.querySelector(".foot input");
  check.checked = done.has(a.id);
  check.addEventListener("change", () => {
    check.checked ? done.add(a.id) : done.delete(a.id);
    localStorage.setItem(DONE_KEY, JSON.stringify([...done]));
    draw();
  });
});

document.getElementById("first-only").addEventListener("change", e => document.body.classList.toggle("firstonly", e.target.checked));

(async () => {
  const text = [...units.querySelectorAll("h2, h3, h4")].map(title).join("") + "공부지도0123456789/";
  await Promise.all([document.fonts.load(FONT[0], "공부 지도"), document.fonts.load(FONT[1], text), document.fonts.load(FONT[2], text), document.fonts.load(FONT[3], text)]).catch(() => {});
  draw(); show();
  let last = document.documentElement.clientWidth;
  addEventListener("resize", () => { const w = document.documentElement.clientWidth; if (Math.abs(w - last) > 40) { last = w; draw(); } });
})();
