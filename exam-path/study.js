// 노드 화면(카드, 노트), 슬라이드 크게 보기, 장 약점 요약
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
let cur = null;           // 지금 열린 노드 상태 { node, tab, ci, img, quiz }
let pathScroll = 0;

function show(id) {
  $$(".view").forEach(v => v.hidden = v.id !== id);
  window.scrollTo(0, id === "view-path" ? pathScroll : 0);
}
const imgSrc = id => "../slides/" + id + ".webp";  // 그림은 인공지능입문 페이지의 slides 폴더를 같이 써요

function openNode(id, tab) {
  if (!$("#view-path").hidden) pathScroll = window.scrollY;
  cur = { node: NODE[id], tab: tab || "cards", ci: 0, img: 0, quiz: null, summary: null };
  show("view-node");
  renderNode();
}
function nextChapterOf(ch) { return D.chapters.find(c => c.no === ch + 1); }
function goNextChapter() {
  const ch = cur.summary || cur.node.ch;
  const next = nextChapterOf(ch);
  if (!next) { closeNode(); return; }
  openNode(D.nodes.find(n => n.ch === next.no).id, "cards");
}
function closeNode() { cur = null; renderPath(); show("view-path"); }

function renderNode() {
  const n = cur.node;
  const ch = cur.summary || n.ch;
  $("#view-node").style.setProperty("--ch", CH[ch].color);
  $("#view-node").dataset.ch = ch;
  $("#node-title").textContent = cur.summary ? ch + "장 약점 요약" : n.title;
  $("#node-src").textContent = cur.summary ? ch + "장 " + CH[ch].name : sourceLine(n);
  $("#node-nextch").hidden = !nextChapterOf(ch);
  $("#tabs").hidden = !!cur.summary;
  if (!cur.summary) {
    $("#tabs").innerHTML = [["cards", "카드"], ["notes", "노트"], ["quiz", "퀴즈"]].map(t =>
      `<button type="button" role="tab" class="tab" aria-selected="${cur.tab === t[0]}" data-tab="${t[0]}">${t[1]}</button>`).join("");
    $$("#tabs .tab").forEach(b => b.onclick = () => { cur.tab = b.dataset.tab; renderNode(); });
  }
  const body = $("#node-body");
  body.className = "node-body tab-" + (cur.summary ? "summary" : cur.tab);
  if (cur.summary) renderSummary(body);
  else if (cur.tab === "cards") renderCards(body);
  else if (cur.tab === "notes") renderNotes(body);
  else renderQuiz(body);
}

// ----- 카드: 한 장씩. 슬라이드가 주인공
function renderCards(body) {
  const n = cur.node, c = D.cards[n.cards[cur.ci]];
  S.seen[n.cards[cur.ci]] = 1; save();
  const last = cur.ci === n.cards.length - 1;
  if (cur.img >= c.im.length) cur.img = 0;
  body.innerHTML = `
  <div class="cardview">
    <div class="shot">
      <button type="button" class="shot-main" id="zoom" aria-label="슬라이드 크게 보기">
        <img src="${imgSrc(c.im[cur.img])}" alt="슬라이드 ${c.im[cur.img]}">
        <span class="zoom-hint">눌러서 크게 보기</span>
      </button>
      ${c.im.length > 1 ? `<div class="thumbs">${c.im.map((id, i) =>
        `<button type="button" class="thumb" aria-current="${i === cur.img}" data-i="${i}"><img src="${imgSrc(id)}" alt="슬라이드 ${id}"></button>`).join("")}</div>` : ""}
    </div>
    <div class="card-text">
      <p class="count">${cur.ci + 1} / ${n.cards.length}, 슬라이드 ${c.im.map(i => parseInt(i.split("-")[2], 10)).join(", ")}쪽</p>
      <h3>${c.ko}</h3>
      <ul class="keys">${c.lines.map(l => `<li>${l}</li>`).join("")}</ul>
      <details class="orig"><summary>원문 더 보기</summary><div>${c.x}${c.e ? `<p class="orig-e">${c.e}</p>` : ""}</div></details>
      <div class="card-nav">
        <button type="button" class="btn btn-ghost" id="c-prev" ${cur.ci === 0 ? "disabled" : ""}>이전 카드</button>
        <button type="button" class="btn btn-main" id="c-next">${last ? "퀴즈로" : "다음 카드"}</button>
        <button type="button" class="btn btn-text" id="c-skip">카드 건너뛰고 퀴즈로</button>
      </div>
    </div>
  </div>`;
  $("#zoom").onclick = () => openLightbox(c.im, cur.img, c.ko);
  $$(".thumb").forEach(b => b.onclick = () => { cur.img = +b.dataset.i; renderCards(body); });
  $("#c-prev").onclick = () => { cur.ci--; cur.img = 0; renderCards(body); };
  $("#c-next").onclick = () => { if (last) { cur.tab = "quiz"; renderNode(); } else { cur.ci++; cur.img = 0; renderCards(body); } };
  $("#c-skip").onclick = () => { cur.tab = "quiz"; renderNode(); };
}

// ----- 노트: 노드 전체를 한 번에
function renderNotes(body) {
  const n = cur.node;
  body.innerHTML = `
  <div class="notes">
    ${n.cards.map((id, i) => {
      const c = D.cards[id];
      return `<article class="note">
        <button type="button" class="note-shot" data-id="${id}" aria-label="슬라이드 크게 보기"><img src="${imgSrc(c.im[0])}" alt="슬라이드 ${c.im[0]}"></button>
        <div>
          <h3>${c.ko}</h3>
          <ul class="keys">${c.lines.map(l => `<li>${l}</li>`).join("")}</ul>
          <details class="orig"><summary>원문 더 보기</summary><div>${c.x}${c.e ? `<p class="orig-e">${c.e}</p>` : ""}</div></details>
        </div>
      </article>`;
    }).join("")}
    <div class="note-end"><button type="button" class="btn btn-main" id="n-quiz">퀴즈로</button>
      <button type="button" class="btn btn-text" id="n-skip">노트 건너뛰기</button></div>
  </div>`;
  $$(".note-shot").forEach(b => b.onclick = () => {
    const c = D.cards[b.dataset.id]; openLightbox(c.im, 0, c.ko);
  });
  const go = () => { cur.tab = "quiz"; renderNode(); };
  $("#n-quiz").onclick = go; $("#n-skip").onclick = go;
}

// ----- 슬라이드 크게 보기
let lb = null;
function openLightbox(ids, i, cap) {
  lb = { ids, i, cap };
  $("#lightbox").hidden = false;
  drawLightbox();
  $("#lb-close").focus();
}
function drawLightbox() {
  $("#lb-img").src = imgSrc(lb.ids[lb.i]);
  $("#lb-img").alt = "슬라이드 " + lb.ids[lb.i];
  $("#lb-cap").textContent = lb.cap + " (" + (lb.i + 1) + "/" + lb.ids.length + ")";
  $("#lb-prev").hidden = $("#lb-next").hidden = lb.ids.length < 2;
}
function closeLightbox() { $("#lightbox").hidden = true; lb = null; }
$("#lb-close").onclick = closeLightbox;
$("#lb-img").onclick = closeLightbox;
$("#lightbox").addEventListener("click", e => { if (e.target.id === "lightbox") closeLightbox(); });
$("#lb-prev").onclick = () => { lb.i = (lb.i + lb.ids.length - 1) % lb.ids.length; drawLightbox(); };
$("#lb-next").onclick = () => { lb.i = (lb.i + 1) % lb.ids.length; drawLightbox(); };
document.addEventListener("keydown", e => {
  if (!lb) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft" && lb.ids.length > 1) $("#lb-prev").click();
  if (e.key === "ArrowRight" && lb.ids.length > 1) $("#lb-next").click();
});

// ----- 장 약점 요약
function openSummary(ch) {
  cur = { node: null, tab: "summary", summary: ch };
  show("view-node");
  $("#view-node").style.setProperty("--ch", CH[ch].color);
  cur.node = D.nodes.find(n => n.ch === ch);
  renderNode();
}
function renderSummary(body) {
  const ch = cur.summary, st = chapterStats(ch);
  const secs = [...new Set(D.nodes.filter(n => n.ch === ch).map(n => n.sec))];
  const bar = (a) => a[1] ? `<div class="bar"><i style="width:${Math.round(a[0] / a[1] * 100)}%"></i></div><b>${Math.round(a[0] / a[1] * 100)}%</b><small>${a[0]}/${a[1]}</small>`
                           : `<div class="bar"></div><b>-</b><small>안 풀었어요</small>`;
  const nextCh = nextChapterOf(ch);
  const wrongNodes = [...new Set(st.wrong.map(w => w.node))];
  body.innerHTML = `
  <div class="summary">
    <p class="verdict">${verdict(st)}</p>
    <div class="sum-cols">
      <div>
        <h3>절별 정답률</h3>
        ${secs.map(s => `<div class="sum-row"><span>${s} ${D.sections[s]}</span>${bar(st.rows[s] || [0, 0])}</div>`).join("")}
      </div>
      <div>
        <h3>문제 유형별</h3>
        <div class="sum-row"><span>보기에서 고르기</span>${bar(st.type.mc)}</div>
        <div class="sum-row"><span>직접 쓰기</span>${bar(st.type.sa)}</div>
        <p class="sum-skip">건너뛴 문제 ${st.skipped}개</p>
      </div>
    </div>
    <h3>다시 볼 노드</h3>
    <div class="redo">${wrongNodes.length ? wrongNodes.map(id => {
      const k = st.wrong.filter(w => w.node === id).length;
      return `<button type="button" class="btn btn-ghost" data-redo="${id}">${NODE[id].title}, 틀린 문제 ${k}개</button>`;
    }).join("") : `<p class="sum-skip">틀린 문제가 없어요.</p>`}</div>
    <div class="sum-end">
      ${nextCh ? `<button type="button" class="btn btn-main" id="s-next">${nextCh.no}장 시작하기</button>` : ""}
      <button type="button" class="btn btn-ghost" id="s-back">길로</button>
    </div>
  </div>`;
  $$("[data-redo]").forEach(b => b.onclick = () => openNode(b.dataset.redo, "quiz"));
  if (nextCh) $("#s-next").onclick = goNextChapter;
  $("#s-back").onclick = closeNode;
}

$("#node-back").onclick = closeNode;
$("#node-nextch").onclick = goNextChapter;
