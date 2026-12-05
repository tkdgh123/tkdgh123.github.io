// 처음 설정 화면과 길 화면
const DX_PATTERN = [0, 1, 2, 1, 0, -1, -2, -1];   // 노드가 좌우로 흔들리는 칸 수

// ----- 설정
function renderSetup() {
  $("#stairs").innerHTML = GRADES.map((g, i) =>
    `<button type="button" role="radio" class="stair" data-g="${i}" aria-checked="${i === S.grade}" style="--h:${70 + i * 34}px"><b>${g}</b><small>문제 ${Q_PER_NODE[i] > 50 ? "전부" : Q_PER_NODE[i] + "개"}</small></button>`).join("");
  $("#exam-date").value = S.exam;
  $$(".stair").forEach(b => b.onclick = () => { S.grade = +b.dataset.g; refreshSetup(); });
  $("#exam-date").onchange = e => { if (e.target.value) S.exam = e.target.value; refreshSetup(); };
  refreshSetup();
}
function refreshSetup() {
  $$(".stair").forEach(b => b.setAttribute("aria-checked", +b.dataset.g === S.grade));
  $("#stairs-note").textContent = GRADES[S.grade] + ": " + GRADE_NOTE[S.grade];
  const left = daysUntil(S.exam);
  $("#date-left").textContent = left > 0 ? "D-" + left : left === 0 ? "시험 당일" : "지난 날짜예요";
  const P = plan();
  $("#plan-preview").innerHTML = `
    <div><b>${P.reqTotal}</b><span>필수 노드, 전체 ${D.nodes.length}개 중</span></div>
    <div><b>${P.perDay}</b><span>하루 노드</span></div>
    <div><b>${P.perDay * MIN_PER_NODE}</b><span>하루 분</span></div>`;
  save();
}
$("#setup-go").onclick = () => { S.started = true; save(); renderPath(); show("view-path"); };
$("#open-setup").onclick = () => { renderSetup(); show("view-setup"); };

// ----- 길
function chapterNodes(ch) { return D.nodes.filter(n => n.ch === ch); }
function chapterAcc(ch) {
  const st = chapterStats(ch), r = st.type.mc[0] + st.type.sa[0], t = st.type.mc[1] + st.type.sa[1];
  return t ? Math.round(r / t * 100) : null;
}
function starsHtml(n) {
  const d = S.done[n.id]; if (!d) return "";
  return `<span class="mini-stars" aria-label="별 ${d.stars}개">${[1, 2, 3].map(i => `<i class="${i <= d.stars ? "got" : ""}"></i>`).join("")}</span>`;
}

function renderPath() {
  const P = plan();
  const firstToday = P.today[0], lastToday = P.today[P.today.length - 1];
  $("#open-setup").textContent = "목표 " + GRADES[S.grade] + (P.left > 0 ? ", D-" + P.left : P.left === 0 ? ", 시험 당일" : "");

  $("#chips").innerHTML = D.chapters.map(c => `<button type="button" class="chip" data-ch="${c.no}" style="--ch:${c.color}">${c.no}장</button>`).join("");

  const totalStars = Object.values(S.done).reduce((a, d) => a + d.stars, 0);
  $("#side-plan").innerHTML = `
    <h2>오늘 할 일</h2>
    ${P.todo.length ? `<p class="big">노드 ${P.today.length}개</p><p class="dim">약 ${P.today.length * MIN_PER_NODE}분</p>
      <ol class="today-list">${P.today.map(n => `<li><button type="button" class="link" data-open="${n.id}">${n.sec} ${n.title}</button></li>`).join("")}</ol>
      <button type="button" class="btn btn-main" data-open="${firstToday.id}">오늘 시작</button>`
      : `<p class="big">다 했어요</p><p class="dim">필수 노드를 모두 통과했어요. 목표를 올려 선택 노드를 열 수 있어요.</p>`}
    <div class="meter"><span>필수 ${P.reqDone} / ${P.reqTotal}</span><div class="bar"><i style="width:${Math.round(P.reqDone / P.reqTotal * 100)}%"></i></div></div>
    <p class="dim">별 ${totalStars}개 모았어요. 남은 날 ${Math.max(P.left, 0)}일, 하루 ${P.perDay}개 속도예요.</p>`;

  $("#side-chapters").innerHTML = `<h2>장</h2>` + D.chapters.map(c => {
    const ns = chapterNodes(c.no), done = ns.filter(isCleared).length, acc = chapterAcc(c.no);
    const next = ns.find(n => !isCleared(n)) || ns[0];
    return `<div class="ch-card" style="--ch:${c.color}">
      <h3>${c.no}장 ${c.name}</h3>
      <p class="dim">${done} / ${ns.length} 통과${acc === null ? "" : ", 정답률 " + acc + "%"}</p>
      <div class="ch-btns"><button type="button" class="btn btn-ghost" data-open="${next.id}">바로 가기</button>
      <button type="button" class="btn btn-text" data-sum="${c.no}">약점 요약</button></div></div>`;
  }).join("");

  let html = "";
  D.chapters.forEach(c => {
    const ns = chapterNodes(c.no), done = ns.filter(isCleared).length;
    html += `<section class="chapter" id="ch-${c.no}" style="--ch:${c.color}">
      <header class="band"><span class="band-no">${c.no}</span><div><h2>${c.no}장 ${c.name}</h2><p>${done} / ${ns.length} 통과</p></div></header>
      <div class="trail">`;
    let lastSec = "", j = 0;
    ns.forEach(n => {
      if (n.sec !== lastSec) { html += `<h3 class="sec">${n.sec} ${D.sections[n.sec]}</h3>`; lastSec = n.sec; }
      const dx = DX_PATTERN[j++ % DX_PATTERN.length];
      const req = isRequired(n), cl = isCleared(n), weak = isWeak(n);
      const state = cl ? "done" : weak ? "weak" : req ? "todo" : "optional";
      const day = P.day[n.id];
      const qn = Math.min(Q_PER_NODE[S.grade], n.q.length);
      const meta = weak ? "다시 풀기" : !req ? "선택, " + GRADES[n.level] + "부터 필수" : cl ? "" : day ? day + "일차" : "";
      html += `<div class="row" style="--dx:${dx}">
        ${firstToday && n.id === firstToday.id ? `<span class="flag">오늘 시작</span>` : ""}
        <button type="button" class="node ${state}" data-open="${n.id}" aria-label="${n.title}"><span>${j}</span></button>
        <div class="label"><b>${n.title}</b><small>카드 ${n.cards.length}장, 문제 ${qn}개${meta ? ", " + meta : ""}</small>${starsHtml(n)}</div>
      </div>`;
      if (lastToday && n.id === lastToday.id) html += `<div class="today-line"><span>오늘 목표는 여기까지</span></div>`;
    });
    html += `<div class="row gate-row"><button type="button" class="gate" data-sum="${c.no}" aria-label="${c.no}장 약점 요약"><span>요약</span></button>
        <div class="label"><b>${c.no}장 약점 요약</b><small>푼 결과로 계산해요</small></div></div>
      </div></section>`;
  });
  $("#path").innerHTML = html;

  $$("[data-open]").forEach(b => b.onclick = () => openNode(b.dataset.open, "cards"));
  $$("[data-sum]").forEach(b => b.onclick = () => openSummary(+b.dataset.sum));
  $$(".chip").forEach(b => b.onclick = () => $("#ch-" + b.dataset.ch).scrollIntoView({ behavior: "smooth", block: "start" }));
  requestAnimationFrame(drawConnectors);
}

// 노드 사이 이어진 길. 통과한 구간은 실선
function drawConnectors() {
  $$(".trail").forEach(tr => {
    const old = tr.querySelector("svg.conn"); if (old) old.remove();
    const els = [...tr.querySelectorAll(".node, .gate")];
    const box = tr.getBoundingClientRect();
    const pts = els.map(e => { const r = e.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2, e.classList.contains("done")]; });
    let d = "";
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1, a] = pts[i], [x2, y2, b] = pts[i + 1], my = (y1 + y2) / 2;
      segs.push(`<path d="M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}" class="${a && (b || els[i + 1].classList.contains("gate")) ? "seg on" : "seg"}"/>`);
    }
    tr.insertAdjacentHTML("afterbegin", `<svg class="conn" width="${box.width}" height="${box.height}" aria-hidden="true">${segs.join("")}</svg>`);
  });
}
window.addEventListener("resize", () => { if (!$("#view-path").hidden) drawConnectors(); });

// ----- 시작
if (S.started) { renderPath(); show("view-path"); }
else { renderSetup(); show("view-setup"); }
window.addEventListener('load',()=>{if(!document.getElementById('view-path').hidden)drawConnectors();});
