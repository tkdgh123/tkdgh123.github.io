// 시험 결과(D)를 받아 화면을 채운다. D는 index.html 안에 build.py가 넣는다.
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const M = Object.fromEntries(D.models.map(m => [m.id, m]));
const best = M[D.best];
const f1 = n => n.toFixed(1);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// 글을 잰 속도(초당 글자)로 흘려 쓰기. 반환값으로 멈출 수 있다.
function typeOut(el, text, cps, done) {
  let i = 0, t0 = performance.now(), stop = false;
  el.textContent = "";
  const tick = now => {
    if (stop) return;
    const n = reduce ? text.length : Math.min(text.length, Math.floor((now - t0) / 1000 * cps));
    if (n !== i) { i = n; el.textContent = text.slice(0, i); }
    if (i < text.length) requestAnimationFrame(tick); else done && done((now - t0) / 1000);
  };
  requestAnimationFrame(tick);
  return () => { stop = true; };
}

// 첫 화면
$("#facts").innerHTML = [
  ["고른 모델", best.name, best.maker],
  ["이 노트북 속도", `초당 ${f1(best.cpu_tps)}토큰`, `한 문단에 ${Math.round(best.tokens / best.cpu_tps)}초`],
  ["차지한 메모리", `${f1(best.ram)}GB`, `파일 ${f1(best.file)}GB`],
].map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b}<small>${c}</small></dd></div>`).join("");

let stopRp;
function replay() {
  stopRp && stopRp();
  const pre = $("#rp-pre");
  $("#rp-model").textContent = "ollama run " + best.tag;
  pre.innerHTML = `<span class="p">&gt;&gt;&gt; </span>${esc(D.speedQ)}\n\n<span id="rp-a"></span><span class="cursor"></span>`;
  $("#rp-stat").textContent = `초당 ${f1(best.cpu_tps)}토큰 (5번 잰 가운데 값)`;
  const cps = best.text.length / (best.tokens / best.cpu_tps);
  stopRp = typeOut($("#rp-a"), best.text, cps, s => { $("#rp-stat").textContent = `${best.tokens}토큰, ${f1(s)}초 걸림`; });
}
$("#rp-again").onclick = replay;
replay();
$("#cmp-speed").textContent = `초당 ${f1(Math.min(...D.models.map(m => m.cpu_tps)))}~${f1(Math.max(...D.models.map(m => m.cpu_tps)))}토큰, 한 문단에 ${Math.round(best.tokens / best.cpu_tps)}초쯤`;
$("#cmp-mem").textContent = `모델에 따라 ${f1(Math.min(...D.models.map(m => m.ram)))}~${f1(Math.max(...D.models.map(m => m.ram)))}GB`;

// 다음 조각 맞히기
const LP = D.logprob;
$("#lp-model").textContent = M[LP.model].name;
let lpi = 0;
function lpDraw(animate) {
  const sent = $("#lp-sent");
  sent.innerHTML = esc(LP.prompt) + LP.steps.slice(0, lpi).map((s, j) => `<span class="tok${animate && j === lpi - 1 ? " new" : ""}">${esc(s.tok)}</span>`).join("");
  const s = LP.steps[lpi];
  $("#lp-cands").innerHTML = s ? s.cands.map(([t, p], j) => `<div class="cand${j === 0 ? " on" : ""}"><span class="w">${esc(JSON.stringify(t).slice(1, -1).replace(/\\n/g, "⏎"))}</span><span class="bar"><i style="width:${(p * 100).toFixed(1)}%"></i></span><span class="pct">${(p * 100).toFixed(1)}%</span></div>`).join("")
    : `<p style="color:var(--muted)">끝. 모델은 이렇게 조각 하나마다 모든 후보의 확률을 새로 계산해요.</p>`;
  $("#lp-step").textContent = `${lpi} / ${LP.steps.length}`;
  $("#lp-go").disabled = lpi >= LP.steps.length;
}
$("#lp-go").onclick = () => { lpi++; lpDraw(true); };
$("#lp-reset").onclick = () => { lpi = 0; lpDraw(); };
lpDraw();

// 메모리 계산기
const PS = [0.5, 1.2, 2.1, 4, 7, 8, 12, 14, 27, 32, 70, 405];
let bits = 4.8;
const FREE = D.machine.free_gb;
$("#c-free").textContent = `남아 있던 RAM ${f1(FREE)}GB`;
$("#c-mark").style.left = (FREE / 16 * 100) + "%";
function calc() {
  const p = PS[+$("#c-p").value];
  const gb = p * bits / 8 + 0.6;
  $("#c-pv").textContent = (p >= 1 ? p + "B" : p * 1000 + "M") + ` (${p >= 1 ? (p * 10).toFixed(0) + "억" : p * 1e4 / 10 + "천만"} 개)`;
  $("#c-gb").textContent = (gb < 10 ? gb.toFixed(1) : Math.round(gb)) + "GB";
  const fill = $("#c-fill");
  fill.style.width = Math.min(100, gb / 16 * 100) + "%";
  fill.classList.toggle("over", gb > FREE);
  const v = $("#c-v");
  v.className = "verdict-line " + (gb <= FREE ? "ok" : "bad");
  v.textContent = gb <= FREE ? "지금 상태 그대로 돌아가요."
    : gb <= 12 ? "다른 프로그램을 닫으면 돌아가지만 느리고 버벅일 수 있어요."
    : "이 노트북에는 안 들어가요.";
}
$("#c-p").oninput = calc;
$("#c-b").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  bits = +b.dataset.b;
  $("#c-b").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
  calc();
};
calc();

// 크기와 속도 점 그림
(() => {
  const W = 720, H = 300, L = 56, R = 20, T = 20, B = 46;
  const xs = D.models.map(m => m.ram), ys = D.models.map(m => m.cpu_tps);
  const xmax = Math.ceil(Math.max(...xs) + .5), ymax = Math.ceil(Math.max(...ys) / 2) * 2 + 2;
  const X = v => L + v / xmax * (W - L - R), Y = v => H - B - v / ymax * (H - T - B);
  let g = "";
  for (let y = 0; y <= ymax; y += 2) g += `<line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="#e1e4e8"/><text x="${L - 10}" y="${Y(y) + 4}" text-anchor="end">${y}</text>`;
  for (let x = 0; x <= xmax; x++) g += `<text x="${X(x)}" y="${H - B + 20}" text-anchor="middle">${x}GB</text>`;
  g += `<text x="${L}" y="${T - 6}">초당 토큰</text><text x="${W - R}" y="${H - 8}" text-anchor="end">메모리에 올라간 크기</text>`;
  D.models.forEach(m => {
    const on = m.id === D.best;
    const right = X(m.ram) > W - 170;
    g += `<circle cx="${X(m.ram)}" cy="${Y(m.cpu_tps)}" r="${on ? 7 : 5}" fill="${on ? "#2142c4" : "#121417"}"/>
      <text class="nm" x="${X(m.ram) + (right ? -12 : 12)}" y="${Y(m.cpu_tps) + 4 + (m.dy || 0)}" text-anchor="${right ? "end" : "start"}" style="${on ? "fill:#2142c4" : ""}">${esc(m.short)} ${f1(m.cpu_tps)}</text>`;
  });
  $("#splot").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="모델 크기가 클수록 느려지는 그림">${g}</svg>`;
})();

// 결과 표
$("#cond").innerHTML = D.machine.cond.map(([a, b]) => `<span>${a} <b>${esc(b)}</b></span>`).join("");
const NT = D.tasks.length;
const sorted = [...D.models].sort((a, b) => b.score - a.score || b.cpu_tps - a.cpu_tps);
$("#board").innerHTML = `<thead><tr><th>모델</th><th>한국어 점수</th><th>CPU 속도</th><th>내장 그래픽</th><th>메모리</th><th>파일</th><th>처음 켜기</th></tr></thead><tbody>` +
  sorted.map(m => `<tr class="${m.id === D.best ? "best" : ""}"><td>${esc(m.name)}<small>${esc(m.maker)}</small></td>
    <td><span class="score">${m.score}/${NT * 2}</span><span class="minibar"><i style="width:${m.score / (NT * 2) * 100}%"></i></span></td>
    <td>${f1(m.cpu_tps)}</td><td>${m.gpu_tps ? f1(m.gpu_tps) : "안 잼"}</td><td>${f1(m.ram)}GB</td><td>${f1(m.file)}GB</td><td>${f1(m.load_s)}초</td></tr>`).join("") + `</tbody>`;
$("#board-cap").textContent = D.boardCap;

// 속도 경주
const raceIds = D.race;
$("#lanes").innerHTML = raceIds.map(id => { const m = M[id]; return `<div class="lanebox"><div class="h">${esc(m.short)}<span>초당 ${f1(m.cpu_tps)}토큰</span></div><div class="txt"></div><div class="t">&nbsp;</div></div>`; }).join("");
let stops = [];
$("#race-go").onclick = () => {
  stops.forEach(s => s()); stops = [];
  [...$("#lanes").children].forEach((box, i) => {
    const m = M[raceIds[i]];
    const cps = m.text.length / (m.tokens / m.cpu_tps);
    $(".t", box).textContent = "쓰는 중";
    stops.push(typeOut($(".txt", box), m.text, cps, s => { $(".t", box).textContent = `${m.tokens}토큰, ${f1(s)}초`; }));
  });
};

// 문제별 답
let qi = 0;
function drawQ() {
  const t = D.tasks[qi];
  $("#qtabs").querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-selected", i === qi));
  $("#qtext").innerHTML = `<b>문제</b>${esc(t.q)}`;
  $("#qkey").textContent = "채점 기준: " + t.key;
  $("#agrid").innerHTML = sorted.map(m => {
    const [s, why] = m.scores[t.k];
    return `<div class="acard"><div class="h">${esc(m.short)}<span class="mk s${s}">${["틀림", "절반", "맞음"][s]}</span></div><div class="a">${esc(m.answers[t.k].trim()).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")}</div><div class="why">${esc(why)}</div></div>`;
  }).join("");
}
$("#qtabs").innerHTML = D.tasks.map((t, i) => `<button type="button" role="tab" data-i="${i}">${esc(t.k)}</button>`).join("");
$("#qtabs").onclick = e => { const b = e.target.closest("button"); if (b) { qi = +b.dataset.i; drawQ(); } };
drawQ();

// 내장 그래픽, 고른 결과, 따라 하기 글
$("#gpu").innerHTML = D.gpuHtml;
$("#d7-body").innerHTML = D.gpuStepHtml;
$("#pick").innerHTML = D.pickHtml;
$("#d4-intro").innerHTML = D.d4Intro;
$("#d4-cmd").textContent = D.d4Cmd;
$("#py-ask").textContent = D.py.ask;
$("#py-ask-out").textContent = D.py.askOut;
$("#py-rag").textContent = D.py.rag;
$("#py-rag-out").textContent = D.py.ragOut;
$("#rag-note").innerHTML = D.py.ragNote;
$("#limits").innerHTML = D.limits.map(([a, b]) => `<div><b>${esc(a)}</b><p>${esc(b)}</p></div>`).join("");
$("#foot").textContent = D.foot;

// 복사 단추
document.querySelectorAll(".code:not(.out)").forEach(c => {
  const b = document.createElement("button");
  b.className = "copy"; b.type = "button"; b.textContent = "복사";
  b.onclick = () => navigator.clipboard.writeText($("pre", c).textContent).then(() => { b.textContent = "복사함"; setTimeout(() => b.textContent = "복사", 1200); });
  c.appendChild(b);
});

// 따라 하기 목차: 지금 보는 단계 표시
const steps = [...document.querySelectorAll("#steps > li")];
$("#toc").innerHTML = steps.map(li => `<a href="#${li.id}"><i>${$("h4 i", li).textContent}</i>${esc($("h4", li).textContent.replace(/^\d+/, ""))}</a>`).join("");
const tocA = [...$("#toc").children];
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) tocA.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
}), { rootMargin: "-30% 0px -60% 0px" });
steps.forEach(li => io.observe(li));
