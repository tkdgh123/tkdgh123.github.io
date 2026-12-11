// 판정 시험대 화면. 셈은 judge.js, 장면 값은 scenes.js에 있어요.
import { judge, elements } from "./judge.js";
import { BASE, SCENES, toAxis } from "./scenes.js";

const lab = document.getElementById("lab");
const byId = (id) => document.getElementById(id);
const all = (selector, from = lab) => [...from.querySelectorAll(selector)];
const inputs = all("[data-key]");

const SCREEN_ORDER = [2, 0, 1];   // judge.js는 주심, 부심, 부심 순서. 화면은 왼쪽 부심, 주심, 오른쪽 부심
const UNITS = {
  percent: (v) => `${Math.round(v * 100)}%`,
  ms: (v) => `${v}ms`,
  deg: (v) => `${v}도`,
  cm: (v) => `${v}cm`,
  sec: (v) => `${v.toFixed(2)}초`,
};

let strike = { ...BASE };

function readInputs() {
  for (const input of inputs) {
    strike[input.dataset.key] = input.type === "checkbox" ? input.checked : input.type === "range" ? +input.value : input.value;
  }
  strike.axisDeg = toAxis(strike.turn);
}

function writeInputs() {
  for (const input of inputs) {
    if (input.type === "checkbox") input.checked = strike[input.dataset.key];
    else input.value = strike[input.dataset.key];
  }
}

function drawVerdict(result) {
  byId("yes").hidden = !result.ippon;
  byId("no").hidden = result.ippon;
  byId("deny").hidden = !result.reason;
  byId("deny").textContent = result.reason ?? "";
  byId("score").textContent = result.score.toFixed(2);
  byId("pass").textContent = result.pass.toFixed(2);
  byId("low").textContent = `${result.low.name} ${result.low.value.toFixed(2)}`;
}

function drawReferees(flags) {
  for (const item of all("[data-ref]")) {
    const flag = flags[item.dataset.ref];
    for (const pose of all("img", item)) pose.hidden = pose.dataset.call !== flag.call;
    item.querySelector("[data-seen]").textContent = UNITS.percent(flag.seen);
    item.querySelector("[data-score]").textContent = flag.call === "abstain" ? "안 매김" : flag.score.toFixed(2);
  }
}

function drawCourt(flags) {
  byId("fighters").setAttribute("transform", `rotate(${strike.turn})`);
  byId("aim").style.display = strike.part === "kote" || strike.part === "do" ? "" : "none";
  byId("turnOut").textContent = `${strike.turn}도`;
  flags.forEach((flag, i) => {
    const sight = lab.querySelector(`[data-sight="${i}"]`);
    sight.dataset.call = flag.call;
    sight.style.strokeWidth = 0.04 + 0.2 * flag.seen;
    lab.querySelector(`[data-man="${i}"]`).dataset.call = flag.call;
  });
}

function drawLevels() {
  for (const row of all(".levels .flags")) {
    const result = judge(strike, row.dataset.level);
    all("i", row).forEach((mark, i) => { mark.dataset.call = result.flags[SCREEN_ORDER[i]].call; });
    row.setAttribute("aria-label", result.ippon ? "한판" : "점수 없음");
    row.closest("label").classList.toggle("won", result.ippon);
  }
}

function drawDesk() {
  const parts = elements(strike);
  for (const box of all(".desk [data-part]")) box.querySelector("meter").value = parts[box.dataset.part].value;
  for (const input of all(".desk input[type=range]")) {
    input.closest("label").querySelector("output").textContent = UNITS[input.dataset.unit](+input.value);
  }
}

function draw() {
  const result = judge(strike, lab.querySelector("[name=level]:checked").value);
  drawVerdict(result);
  drawReferees(result.flags);
  drawCourt(result.flags);
  drawLevels();
  drawDesk();
}

function markScene(name) {
  for (const button of all("[data-scene]")) button.setAttribute("aria-pressed", button.dataset.scene === name);
  for (const note of all("[data-note]")) note.hidden = note.dataset.note !== name;
}

lab.querySelector(".scenes").addEventListener("click", (event) => {
  const name = event.target.closest("[data-scene]")?.dataset.scene;
  if (!name) return;
  strike = { ...BASE, ...SCENES[name] };
  writeInputs();
  markScene(name);
  draw();
});

lab.addEventListener("input", (event) => {
  if (event.target.dataset.key) { readInputs(); markScene("own"); }
  draw();
});

writeInputs();
draw();
