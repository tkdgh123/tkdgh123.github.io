// 기록을 읽어 종이와 책의 숫자를 맞춘다. 3D가 안 켜져도 이 파일은 돈다.
// 열쇠가 있는 기기에서는 잠긴 종이의 제목과 책(private.enc), 잠긴 작품의 카드(lock/hub.enc)를 풀어 채운다.
import { DAYS } from "./days.js";

const ROOT = "../../";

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

const FIRST = Date.parse(DAYS[0].day);
const daysFrom = iso => Math.round((Date.parse(iso) - FIRST) / 864e5);
export const SPAN = daysFrom(DAYS.at(-1).day) + 1;   // 첫날부터 끝날까지, 저장 없는 날도 센다
export const koreanDay = iso => { const [, m, d] = iso.split("-"); return `${+m}월 ${+d}일`; };

function link(text, to) {
  const a = document.createElement("a");
  a.href = ROOT + to; a.textContent = text;
  return a;
}
// 잠긴 카드 줄: [분류, 제목, 날짜, 주소, 그림, 설명, 꼬리표, 잠금, 단추 글, 더 보기 [[글, 주소]], 과목]
function fillCard(slot, [, title, , href, img, desc, , , , more]) {
  const pic = link("", href), im = new Image(), h = document.createElement("h3"), p = document.createElement("p");
  pic.className = "pic"; pic.tabIndex = -1;
  im.src = ROOT + img; im.alt = title + " 첫 화면"; im.loading = "lazy";
  pic.append(im); h.append(link(title, href)); p.textContent = desc;
  slot.append(pic, h, p);
  if (more?.length) {
    const links = document.createElement("p");
    links.className = "links";
    for (const [text, to] of more) links.append(link(text, to), " ");
    slot.append(links);
  }
  slot.hidden = false;
}

async function unlock() {
  const key = await lockKey();
  if (!key) return;
  const [titles, cards] = await Promise.all([unseal(key, "private.enc"), unseal(key, ROOT + "lock/hub.enc")]);
  let next = 0;
  for (const d of DAYS) d.papers = d.papers.map(p => p[0] === "locked" ? titles[next++] : p);
  for (const slot of document.querySelectorAll("[data-lock]")) if (cards[slot.dataset.lock]) fillCard(slot, cards[slot.dataset.lock]);
  document.getElementById("keyLocked").hidden = true;
}
await unlock().catch(() => {});

// 날마다 몇 번째 날인지(no)를 붙이고, 종이를 한 줄로 편다
export const days = DAYS.map(d => ({ ...d, no: daysFrom(d.day) }));
export const papers = days.flatMap((d, day) => d.papers.map(([book], nth) => ({ day, nth, book })));

// 책마다 장수, 기간, 날짜별 막대. 종이가 없는 책은 숨긴다
export const books = [...document.querySelectorAll(".book")].map(el => {
  const perDay = new Array(SPAN).fill(0);
  let n = 0;
  for (const p of papers) if (p.book === el.id) { p.page = n++; perDay[days[p.day].no]++; }
  el.hidden = !n;
  if (n) writeCounts(el, n, perDay);
  return { id: el.id, el, n, name: el.dataset.name.split("/"), row: el.dataset.row };
}).filter(b => b.n);

function writeCounts(el, n, perDay) {
  const mine = days.filter(d => perDay[d.no]), most = Math.max(...perDay), peak = mine.find(d => perDay[d.no] === most);
  el.querySelector(".count b").textContent = n;
  el.querySelector(".span").textContent = `${koreanDay(mine[0].day)}부터 ${koreanDay(mine.at(-1).day)}까지`;
  const bars = perDay.map((c, i) => c ? `<rect x="${i * 10 + 1}" y="${100 - c / most * 100}" width="8" height="${c / most * 100}"/>` : "").join("");
  el.querySelector(".about").insertAdjacentHTML("beforeend",
    `<svg class="bars" viewBox="0 0 ${SPAN * 10} 100" preserveAspectRatio="none" role="img" aria-label="날짜별 종이 수">${bars}</svg>
     <p class="ends"><span>${koreanDay(days[0].day)}</span><span>${koreanDay(days.at(-1).day)}</span></p>
     <p class="peak">가장 많이 쌓인 날은 ${koreanDay(peak.day)}, ${most}장</p>`);
}
