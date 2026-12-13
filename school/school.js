// 학교 페이지가 하는 일 두 가지.
// 1) 열쇠가 있는 기기에서만: 잠긴 과제의 진짜 카드(lock/hub.enc, 첫 화면과 같은 것)를 풀어 data-lock 빈 칸을 채운다.
//    열쇠가 없으면 빈 칸과, 잠긴 과제만 있는 과목 철은 숨긴 채로 둔다.
// 2) 파일철이 화면에 들어올 때 그림, 글, 바로 가기 순서로 솟게 한다.
const ROOT = "../";

// 이 기기의 잠금 열쇠. 없으면 null (열쇠가 없는 기기에 빈 데이터베이스를 만들지 않게 먼저 목록을 본다)
async function lockKey() {
  const names = await (indexedDB.databases ? indexedDB.databases() : Promise.resolve([{ name: "lock" }])).then(l => l.map(d => d.name)).catch(() => []);
  if (!names.includes("lock")) return null;
  return new Promise(res => {
    const o = indexedDB.open("lock", 1);
    o.onupgradeneeded = () => o.result.createObjectStore("k");
    o.onsuccess = () => { const r = o.result.transaction("k").objectStore("k").get("key"); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); };
    o.onerror = () => res(null);
  });
}
async function unseal(key, path) {
  const r = await fetch(path, { cache: "no-cache" });
  if (!r.ok) throw new Error(path + " " + r.status);
  const b = new Uint8Array(await r.arrayBuffer());
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12))));
}

// 카드 줄: [분류, 제목, 날짜, 주소, 그림, 설명, 꼬리표, 잠금, 단추 글, 더 보기 [[글, 주소]], 과목]
function fill(slot, [, title, date, href, img, desc, tag, , label, more = []]) {
  const pic = slot.querySelector(".pic"), im = pic.querySelector("img"), h = slot.querySelector("h4 a");
  pic.href = h.href = ROOT + href;
  im.src = ROOT + img; im.alt = title + " 첫 화면";
  h.textContent = title;
  slot.querySelector(".desc").textContent = desc;
  slot.querySelector("time").textContent = date;
  slot.querySelector(".meta span").textContent = tag + ", 잠금";
  const links = slot.querySelector(".links");
  for (const [text, to, go] of [[label, href, 1], ...more]) {
    const a = document.createElement("a");
    a.href = ROOT + to; a.textContent = text;
    if (go) a.className = "go";
    links.append(a, " ");
  }
  slot.hidden = false;
}

// 서랍 탭마다, 그리고 학기 제목 줄에 보이는 개수를 다시 센다
function recount() {
  for (const t of document.querySelectorAll(".term")) {
    let works = 0, courses = 0;
    for (const f of t.querySelectorAll(".folder")) {
      const n = f.querySelectorAll(".work:not([hidden])").length;
      f.hidden = !n;
      const slip = document.querySelector(`.slip[href="#${f.id}"]`);
      slip.hidden = !n;
      slip.querySelector(".n").textContent = n + "개";
      works += n; courses += !!n;
    }
    t.querySelector('[data-count="works"]').textContent = works;
    t.querySelector('[data-count="courses"]').textContent = courses;
  }
}

async function unlock() {
  const slots = document.querySelectorAll("[data-lock]");
  const key = slots.length && await lockKey();
  if (!key) return;
  const real = await unseal(key, ROOT + "lock/hub.enc");
  for (const s of slots) if (real[s.dataset.lock]) fill(s, real[s.dataset.lock]);
  recount();
  watch();
  // 주소에 과목(#bible 등)이나 학기(#term-1-2)가 붙어 왔는데 그 철이 이제야 보이게 됐으면 그리로 간다
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
}

// 들어오는 움직임
document.querySelectorAll(".slip").forEach((s, i) => s.style.setProperty("--i", i));
const seen = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
}), { rootMargin: "0px 0px -8% 0px" });
function watch() {
  for (const w of document.querySelectorAll(".work:not([hidden])")) {
    if (w.dataset.watched) continue;
    w.dataset.watched = 1;
    [w.querySelector(".pic"), w.querySelector(".txt"), w.querySelector(":scope > .links")].filter(Boolean).forEach((el, i) => {
      el.classList.add("reveal"); el.style.setProperty("--d", i * 80 + "ms"); seen.observe(el);
    });
  }
}
watch();
unlock().catch(() => {});
