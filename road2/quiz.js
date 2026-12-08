/* 복기 문답과 개념 노트. 둘 다 #sheet 한 곳에 띄워요.
   채점은 작업실/ai.html의 grade, norm과 같은 규칙이에요. */
const LET = ["A", "B", "C", "D", "E"];
const norm = s => String(s || "").normalize("NFKC").toLowerCase().replace(/[\s,\-_'"()·`’]/g, "").replace(/\.+$/, "").replace(/^the/, "");
function grade(q, picked, text) {
  if (q.t === "mc") { const want = q.o.map((o, i) => o[2] ? i : -1).filter(i => i >= 0); return picked.length === want.length && want.every(i => picked.includes(i)); }
  const t = norm(text); if (!t) return false;
  if (q.kw) return q.kw.every(g => g.some(k => t.includes(norm(k))));
  return q.a.some(a => norm(a) === t);
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

const sheet = $("#sheet"), sheetIn = $("#sheet-in");
function openSheet(cls, html) {
  sheetIn.className = "sheet-in " + cls;
  sheetIn.innerHTML = html;
  sheet.hidden = false;
  sheet.classList.remove("in"); void sheet.offsetWidth; sheet.classList.add("in");
}
function closeSheet() { sheet.hidden = true; }

let showKo = localStorage.getItem("ai-quiz-ko") === "1";

/* lead: 방금 장면을 한 줄로, img: 문제를 푸는 데 필요한 슬라이드. 돌려주는 값: 맞혔는지 */
function ask(q, lead, scene = "", img = []) {
  return new Promise(done => {
    const order = q.t === "mc" ? shuffle(q.o.map((_, i) => i)) : [];
    let picked = new Set(), graded = false;
    const draw = () => {
      const opts = q.t === "mc"
        ? `<p class="qz-how">맞는 것을 모두 고르세요</p><div class="qz-opts">${order.map((oi, pos) => {
            const o = q.o[oi], on = picked.has(oi);
            let state = "", why = "";
            if (graded) {
              const right = !!o[2];
              state = right ? (on ? " ok" : " miss") : (on ? " bad" : " fine");
              if (state !== " fine") why = `<span class="qz-why">${o[3]}</span>`;
            }
            return `<button type="button" class="qz-opt${on ? " on" : ""}${state}" data-oi="${oi}" ${graded ? "disabled" : ""}>
              <b class="qz-lt">${LET[pos]}</b><span class="qz-txt">${o[0]}${showKo ? `<small>${o[1]}</small>` : ""}${why}</span></button>`;
          }).join("")}</div>`
        : `<div class="qz-sa">${graded
            ? `<p class="qz-mine ${graded.correct ? "ok" : "bad"}">내 답 <b>${esc(graded.text || "(모르겠어요)")}</b></p><p class="qz-ans">정답 <b>${esc(q.show)}</b></p>`
            : `<input id="qz-input" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="답 (영어나 한국어)" aria-label="답">`}</div>`;
      // 한글 해석을 켰을 때: 문장마다 영어 한 줄, 그 아래 한글 한 줄(문장 나누기는 ../ai-pairs.js의 sentencePairs)
      const stemLines = sentencePairs([q.q, q.k]).map(([en, ko]) => `<p class="qz-q">${en}</p><p class="qz-k">${ko}</p>`).join("");
      const verdict = graded ? `<div class="qz-verdict ${graded.correct ? "ok" : "bad"}"><b>${graded.correct ? "맞았어요" : "틀렸어요"}</b><span>${q.e}</span></div>` : "";
      openSheet("qz", `
        <p class="qz-lead">${lead}</p>
        <div class="qz-main">
          <div class="qz-left">
            <div class="qz-top"><span class="qz-sec">${q.s} ${SEC_NAMES[q.s] || ""}</span>
              <button type="button" class="qz-ko" id="qz-ko" aria-pressed="${showKo}">한글 해석</button></div>
            ${showKo ? stemLines : `<p class="qz-q">${q.q}</p>`}
            ${q.fig ? `<div class="qz-fig">${q.fig}</div>` : ""}
            ${img.length ? `<div class="qz-imgs">${img.map(id => slideFig(id)).join("")}</div>` : ""}
            ${verdict}
            ${scene && !graded ? `<figure class="qz-scene">${scene}<figcaption>방금 장면</figcaption></figure>` : ""}
          </div>
          <div class="qz-right">${opts}</div>
        </div>
        <div class="qz-foot">${graded
          ? `<button class="btn" id="qz-next">이어 가기</button>`
          : `<button class="btn btn-3" id="qz-pass">건너뛰기</button><button class="btn btn-2" id="qz-skip">모르겠어요</button><button class="btn" id="qz-go">확인</button>`}</div>`);
      $("#qz-ko").onclick = () => {
        const typed = $("#qz-input") ? $("#qz-input").value : "";
        showKo = !showKo; localStorage.setItem("ai-quiz-ko", showKo ? "1" : "0"); draw();
        if ($("#qz-input")) $("#qz-input").value = typed;
      };
      sheetIn.querySelectorAll(".qz-opt").forEach(b => b.onclick = () => {
        const oi = +b.dataset.oi; picked.has(oi) ? picked.delete(oi) : picked.add(oi);
        b.classList.toggle("on");
      });
      const submit = skip => {
        const text = $("#qz-input") ? $("#qz-input").value.trim() : "";
        if (!skip && q.t === "sa" && !text) { $("#qz-input").focus(); return; }
        graded = { correct: !skip && grade(q, [...picked], text), text: skip ? "" : text };
        draw();
      };
      if (graded) $("#qz-next").onclick = () => { closeSheet(); done(graded.correct); };
      else {
        $("#qz-go").onclick = () => submit(false);
        $("#qz-skip").onclick = () => submit(true);
        $("#qz-pass").onclick = () => skipPhase();
        if ($("#qz-input")) { $("#qz-input").onkeydown = e => { if (e.key === "Enter") submit(false); }; $("#qz-input").focus(); }
      }
    };
    draw();
  });
}

/* 개념 노트. 첫 쪽은 방금 한 놀이(data.scene 그림, data.line 글), 그 뒤로 마당의 notes를 한 쪽씩 넘겨요.
   쪽마다 exam(출제 쪽), noexam(안 나오는 쪽), star(녹화 강의 강조), example(예시), inclass(수업 중 설명)가 있으면 같이 보여요.
   쪽마다 슬라이드(slide와 also)를 옆에 크게 두고, 누르면 더 크게 열려요.
   n은 필기본 짝이에요. n: { "6-2-05": ["6-2n-05", "6-2n-06"] }이면 6-2-05 자리에 오른쪽 필기가 붙은 두 장을 대신 보여요. */
const SLIDE_DIR = "../slides/";   // 슬라이드 그림 폴더. 창업실에 올린 판(road2/)은 "../slides/"
const slideFig = (id, cap) => `<figure class="note-fig"><img class="zoomable" src="${SLIDE_DIR}${id}.webp" alt="강의 슬라이드 ${id}"><figcaption>${cap || (/n-/.test(id) ? "필기본" : `슬라이드 ${id}`)}, 누르면 크게</figcaption></figure>`;
const noteTable = t => t ? `<div class="note-tw"><table class="note-table"><thead><tr>${t[0].map(c => `<th>${c}</th>`).join("")}</tr></thead>
  <tbody>${t.slice(1).map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
const noteItems = items => items ? `<dl class="cut-dl">${items.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join("")}</dl>` : "";
function notePage(p, data) {
  if (p.recap) return `<div class="note recap"><div class="note-figs">${data.scene}</div>
    <div class="note-text"><h3>방금 한 것</h3><p class="note-lead">${data.line}</p></div></div>`;
  const figs = [p.slide, ...(p.also || [])].filter(Boolean)
    .flatMap(id => p.n && p.n[id] ? p.n[id].map(x => slideFig(x, `슬라이드 ${id} 필기본`)) : [slideFig(id)]);
  return `<div class="note"><div class="note-figs">${figs.join("")}</div>
    <div class="note-text"><h3>${p.h}</h3>
      ${p.exam ? `<p class="note-flag exam"><b>시험에 거의 확실히 나와요</b>${p.exam}</p>` : ""}
      ${p.noexam ? `<p class="note-flag noexam"><b>시험에 안 나와요</b>${p.noexam}</p>` : ""}
      ${p.star ? `<p class="note-flag star"><b>녹화 강의에서 교수님이 강조</b>${p.star}</p>` : ""}
      ${p.lead ? `<p class="note-lead">${p.lead}</p>` : ""}${noteItems(p.items)}${noteTable(p.table)}
      ${p.example ? `<div class="note-box"><b>예시</b><p>${p.example}</p></div>` : ""}
      ${p.inclass ? `<div class="note-box lec"><b>수업 중 설명</b><p>${p.inclass}</p></div>` : ""}</div></div>`;
}
function cards(st, data) {
  return new Promise(done => {
    // notes가 없는 옛 데이터(cuts)도 한 쪽씩 보여 줘요
    const notes = st.notes || (st.cuts || []).map(c => ({ h: c.h, lead: c.rule || c.text, items: c.items, slide: c.slide }));
    const pages = [{ recap: true }, ...notes];
    let i = 0;
    openSheet("notes", `
      <p class="cuts-src">${srcLine(st)}</p>
      <p class="cuts-title">${st.topic} <span class="note-count" id="note-count"></span></p>
      <div class="note-wrap" id="note-wrap"></div>
      <div class="qz-foot"><button class="btn btn-3" id="cuts-pass">건너뛰기</button>
        <button class="btn btn-2" id="note-prev">이전</button><button class="btn" id="note-next"></button></div>`);
    const show = () => {
      $("#note-wrap").innerHTML = notePage(pages[i], data);
      $("#note-wrap").scrollTop = 0;
      $("#note-count").textContent = `${i + 1} / ${pages.length}`;
      $("#note-prev").disabled = i === 0;
      $("#note-next").textContent = i < pages.length - 1 ? "다음" : "문제로";
    };
    const finish = () => { removeEventListener("keydown", onKey); closeSheet(); done(); };
    const go = d => { if (i + d >= pages.length) return finish(); i = Math.max(0, i + d); show(); };
    const onKey = e => {
      if (!$("#zoom").hidden || !$("#note-wrap")) return;
      if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
    };
    addEventListener("keydown", onKey);
    $("#cuts-pass").onclick = finish;
    $("#note-prev").onclick = () => go(-1);
    $("#note-next").onclick = () => go(1);
    show();
  });
}

const Quiz = { ask, cards };
