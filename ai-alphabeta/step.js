// 단계 넘기기.
// 글과 그림 내용은 전부 index.html에 있다. 여기서는 .step의 data-* 를
// 첫 단계부터 지금 단계까지 차례로 읽어 트리에 칠하고, 쪽지를 날린다.

const FLY_MS = 520;        // 쪽지가 날아가는 시간. style.css의 --fly와 같게
const PLAY_MS = 2600;      // 재생할 때 한 단계에 머무는 시간
const TREE_WIDTH = 744;    // svg viewBox 너비

const steps = [...document.querySelectorAll(".step")];
const tree = document.querySelector("#tree");
const scroller = document.querySelector(".scroller");
const note = document.querySelector("#note");
const prev = document.querySelector("#prev");
const next = document.querySelector("#next");
const play = document.querySelector("#play");
const seek = document.querySelector("#seek");
const count = document.querySelector("#count");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

let now = 0;
let timer = 0;

const words = (text) => (text ? text.trim().split(/\s+/) : []);
const branch = (name) => tree.querySelector("#n-" + name);

// 노드 가운데 좌표(svg 단위). 노드의 translate 값을 그대로 읽는다
function spot(name) {
  const m = branch(name).querySelector(":scope > .node").transform.baseVal.consolidate().matrix;
  return [m.e, m.f];
}

function paint(n) {
  tree.querySelectorAll(".branch").forEach((b) => b.classList.remove("seen", "on", "now", "cut"));
  tree.querySelectorAll("[data-val]").forEach((t) => {
    t.textContent = "";
    t.classList.remove("chg");
  });
  void tree.getBoundingClientRect();   // 같은 칸이 연달아 바뀌어도 나타나는 움직임이 다시 돌게

  // 지금까지 쌓인 것: 가 본 노드, 읽은 잎, 잘린 가지, 값
  for (let i = 0; i <= n; i++) {
    const d = steps[i].dataset;
    [d.at, d.look].forEach((name) => name && branch(name).classList.add("seen"));
    words(d.cut).forEach((name) => branch(name).classList.add("cut"));
    words(d.set).forEach((pair) => {
      const [key, value] = pair.split("=");
      const slot = tree.querySelector(`[data-val="${key}"]`);
      slot.textContent = value;
      slot.classList.toggle("chg", i === n);
    });
  }

  // 이번 단계에만 해당하는 것: 내려온 길, 지금 노드, 코드 줄
  const d = steps[n].dataset;
  words(d.path).forEach((name) => branch(name).classList.add("on"));
  [d.at, d.look].forEach((name) => name && branch(name).classList.add("now"));

  const lines = words(d.code);
  document.querySelectorAll(".code").forEach((box) => {
    let running = false;
    box.querySelectorAll("li").forEach((li) => {
      const on = lines.includes(li.id);
      li.classList.toggle("run", on);
      running = running || on;
    });
    box.classList.toggle("rest", !running);
  });

  steps.forEach((s, i) => s.classList.toggle("show", i === n));
  prev.disabled = n === 0;
  next.disabled = n === steps.length - 1;
  seek.value = n;
  count.textContent = `${n + 1} / ${steps.length}`;
}

// data-fly="보낸 곳 받은 곳 쪽지 글"
function fly(text) {
  const [from, to, ...rest] = text.trim().split(/\s+/);
  const [x1, y1] = spot(from);
  const [x2, y2] = spot(to);
  const label = note.querySelector("text");
  const box = note.querySelector("rect");
  label.textContent = rest.join(" ");
  const width = label.getComputedTextLength() + 18;
  box.setAttribute("width", width);
  box.setAttribute("x", -width / 2);
  note.animate(
    [
      { transform: `translate(${x1}px, ${y1}px)`, opacity: 1 },
      { transform: `translate(${x2}px, ${y2}px)`, opacity: 1, offset: 0.86 },
      { transform: `translate(${x2}px, ${y2}px)`, opacity: 0 },
    ],
    { duration: FLY_MS + 90, easing: "ease-in-out" }
  );
}

// 좁은 화면에서는 트리가 화면보다 넓다. 지금 노드가 가운데 오게 옆으로 민다
function follow(name) {
  if (scroller.scrollWidth <= scroller.clientWidth) return;
  const [x] = spot(name || "R");
  const left = (x * tree.clientWidth) / TREE_WIDTH - scroller.clientWidth / 2;
  scroller.scrollTo({ left, behavior: calm.matches ? "auto" : "smooth" });
}

function go(n) {
  n = Math.max(0, Math.min(steps.length - 1, n));
  const text = steps[n].dataset.fly;
  const flying = n === now + 1 && Boolean(text) && !calm.matches;   // 앞으로 한 칸 갈 때만 쪽지를 날린다
  now = n;
  tree.classList.toggle("flying", flying);
  paint(n);
  follow(steps[n].dataset.at);
  if (flying) fly(text);
  if (n === steps.length - 1) stop();
  history.replaceState(null, "", "#" + (n + 1));   // 주소 끝 #8 은 8번째 단계
}

function stop() {
  clearInterval(timer);
  timer = 0;
  play.setAttribute("aria-pressed", "false");
  play.textContent = "재생";
}

function start() {
  if (now === steps.length - 1) go(0);
  play.setAttribute("aria-pressed", "true");
  play.textContent = "멈춤";
  timer = setInterval(() => go(now + 1), PLAY_MS);
}

prev.addEventListener("click", () => { stop(); go(now - 1); });
next.addEventListener("click", () => { stop(); go(now + 1); });
play.addEventListener("click", () => (timer ? stop() : start()));
seek.addEventListener("input", () => { stop(); go(Number(seek.value)); });

document.addEventListener("keydown", (e) => {
  if (e.target === seek || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "ArrowRight") { stop(); go(now + 1); }
  if (e.key === "ArrowLeft") { stop(); go(now - 1); }
});

seek.max = steps.length - 1;
document.documentElement.classList.add("js");
const fromHash = () => go(Number(location.hash.slice(1)) - 1 || 0);
addEventListener("hashchange", fromHash);
addEventListener("resize", () => follow(steps[now].dataset.at));   // 화면을 돌리거나 창을 줄였을 때
fromHash();
