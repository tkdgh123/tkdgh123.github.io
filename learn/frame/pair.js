// 원문 옆에 풀이: 논문 PDF를 불러와 문단 조각을 그리고, 보기와 차례를 움직인다.
// 풀이 글은 전부 HTML에 있어요. 이 파일은 그림과 움직임만 맡아요.
//   main.pair         data-pdf  논문 PDF 주소 (다른 사이트에서 불러오기를 허락한 곳만. 없으면 파일을 골라야 해요)
//                     data-pages 그 PDF의 쪽수. 다른 파일을 골랐는지 가릴 때 써요
//                     data-state 지금 상태. wait, ready, fail, wrong (모양은 pair.css)
//   canvas.crop       조각 하나. data-page가 쪽 번호, 자리는 style의 --y, --h (--x, --w는 main에)
//   details.ko        풀이. '원문 먼저' 보기에서 접혀요
//   fieldset.view     보기 고르기
//   nav.toc           차례. a의 href가 절(section)의 id를 가리켜요
const PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/";
const SAVED_VIEW = "pair-view";       // 고른 보기를 적어 두는 localStorage 이름
const SAVED_FILES = "paper-pdf";      // 고른 PDF 파일을 넣어 두는 IndexedDB 이름
const AHEAD = "800px";                // 화면에 들어오기 이만큼 전에 미리 그린다
const SHARPEST = 2;                   // 이보다 촘촘한 화면이어도 여기까지만 (그림이 너무 커지지 않게)

// 고른 PDF 파일을 이 브라우저에 넣어 두고 꺼내는 작은 서랍
function drawer() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(SAVED_FILES, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function takeOut(name) {
  const db = await drawer();
  return new Promise(resolve => {
    const request = db.transaction("files").objectStore("files").get(name);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => resolve(null);
  });
}
async function putIn(name, file) {
  const db = await drawer();
  db.transaction("files", "readwrite").objectStore("files").put(file, name);
}

document.querySelectorAll(".pair").forEach(pair => {
  const crops = [...pair.querySelectorAll(".crop")];
  const place = (crop, name) => parseFloat(getComputedStyle(crop).getPropertyValue(name));

  // 1. PDF를 열고 조각을 그린다
  let pdfjs = null, pdf = null;
  const painted = new Map();      // 쪽 번호 -> 그릴 때의 조각 너비(px). 창이 넓어지면 다시 그리려고 적어 둔다

  async function paintPage(number) {
    const mine = crops.filter(crop => +crop.dataset.page === number && crop.clientWidth);
    if (!pdf || !mine.length) return;
    const widest = Math.max(...mine.map(crop => crop.clientWidth / place(crop, "--w")));      // 쪽 너비 1%가 몇 px인지
    if (painted.get(number) >= widest) return;
    painted.set(number, widest);
    const page = await pdf.getPage(number);
    const scale = widest * 100 * Math.min(devicePixelRatio || 1, SHARPEST) / page.getViewport({ scale: 1 }).width;
    const viewport = page.getViewport({ scale });
    const sheet = document.createElement("canvas");
    sheet.width = Math.ceil(viewport.width); sheet.height = Math.ceil(viewport.height);
    await page.render({ canvasContext: sheet.getContext("2d"), viewport }).promise;
    mine.forEach(crop => {
      const x = place(crop, "--x"), y = place(crop, "--y"), w = place(crop, "--w"), h = place(crop, "--h");
      crop.width = Math.round(sheet.width * w / 100); crop.height = Math.round(sheet.height * h / 100);
      crop.getContext("2d").drawImage(sheet, -sheet.width * x / 100, -sheet.height * y / 100);
    });
    sheet.width = sheet.height = 0;      // 쪽 전체 그림은 바로 버린다
  }

  const nearby = new IntersectionObserver(entries => {
    entries.filter(entry => entry.isIntersecting).forEach(entry => paintPage(+entry.target.dataset.page));
  }, { rootMargin: AHEAD + " 0px" });

  // source는 주소(글자)이거나 파일. 열리면 true
  async function openPdf(source) {
    pdfjs ??= await import(PDFJS + "pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs";
    const from = typeof source === "string" ? { url: source } : { data: await source.arrayBuffer() };
    const opened = await pdfjs.getDocument({ ...from, cMapUrl: PDFJS.replace("legacy/build/", "cmaps/"), cMapPacked: true, standardFontDataUrl: PDFJS.replace("legacy/build/", "standard_fonts/") }).promise;
    if (pair.dataset.pages && opened.numPages !== +pair.dataset.pages) { opened.destroy(); return false; }
    pdf = opened;
    pair.dataset.state = "ready";
    painted.clear();
    crops.forEach(crop => { nearby.unobserve(crop); nearby.observe(crop); });
    return true;
  }

  async function start() {
    if (!crops.length) return;
    pair.dataset.state = "wait";
    try {
      const kept = await takeOut(pair.id).catch(() => null);
      if (kept && await openPdf(kept)) return;
      if (pair.dataset.pdf && await openPdf(pair.dataset.pdf)) return;
    } catch (error) { console.warn("PDF를 못 열었어요", error); }
    pair.dataset.state = "fail";
  }
  start();

  // 못 불러왔을 때: 내려받은 PDF 파일을 고르면 그 파일로 그리고 이 브라우저에 넣어 둔다
  pair.querySelector(".load input[type=file]")?.addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    pair.dataset.state = "wait";
    const fits = await openPdf(file).catch(() => false);
    if (fits) putIn(pair.id, file).catch(() => {});
    else pair.dataset.state = "wrong";
    event.target.value = "";
  });

  // 창 크기가 바뀌어 조각이 넓어졌으면 보이는 쪽을 다시 그린다
  let settle = 0;
  addEventListener("resize", () => {
    clearTimeout(settle);
    settle = setTimeout(() => crops.forEach(crop => { nearby.unobserve(crop); nearby.observe(crop); }), 300);
  });

  // 좁은 화면에서 조각을 누르면 커지고 다시 누르면 돌아온다 (커진 모양은 pair.css)
  pair.addEventListener("click", event => { if (event.target.matches(".crop")) event.target.parentElement.classList.toggle("big"); });

  // 2. 보기: 고른 것을 적어 두고 다음에 같은 보기로 연다. '원문 먼저'면 풀이를 모두 접는다
  const choices = [...pair.querySelectorAll(".view input")];
  const notes = [...pair.querySelectorAll("details.ko")];
  function applyView() {
    const view = choices.find(choice => choice.checked)?.value;
    notes.forEach(note => { note.open = view !== "first"; });
    crops.forEach(crop => { nearby.unobserve(crop); nearby.observe(crop); });      // 숨었다 나온 조각을 그리게
  }
  const saved = choices.find(choice => choice.value === localStorage.getItem(SAVED_VIEW));
  if (saved) saved.checked = true;
  applyView();
  choices.forEach(choice => choice.addEventListener("change", () => { localStorage.setItem(SAVED_VIEW, choice.value); applyView(); }));

  // 3. 지금 읽는 절을 차례에 표시한다
  const links = [...pair.querySelectorAll(".toc a")];
  const sections = links.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);
  const list = pair.querySelector(".toc ol");
  let current = null;
  function spy() {
    // 화면 위에서 3분의 1 높이를 지난 마지막 절
    const line = innerHeight / 3;
    const section = sections.filter(one => one.getBoundingClientRect().top <= line).pop() || sections[0];
    if (!section || section === current) return;
    current = section;
    links.forEach(link => link.classList.toggle("on", link.hash === "#" + section.id));
    // 차례가 옆으로 긴 띠일 때는 지금 절이 띠 가운데에 오게 민다
    const on = links.find(link => link.classList.contains("on"));
    if (on && list.scrollWidth > list.clientWidth) {
      const item = on.getBoundingClientRect(), frame = list.getBoundingClientRect();
      list.scrollBy({ left: item.left + item.width / 2 - (frame.left + frame.width / 2), behavior: "smooth" });
    }
  }
  addEventListener("scroll", spy, { passive: true });
  addEventListener("resize", spy);
  spy();
});
