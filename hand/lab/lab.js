// 장면 작업실: 목록, 장면 하나 해 보기(?id=), 무작위 하루(?day). 장면 글과 값은 scenes/*.json에 있다.
import { run, place } from "./engine.js";
import { score } from "./score.js";

const $ = id => document.getElementById(id);
// 시간대 파일. 무작위 하루는 시간대마다 하나씩 뽑고, EXTRA개를 더 뽑아 시각 순서로 돈다
const SLOTS = [["morning", "아침"], ["day", "낮"], ["afternoon", "오후"], ["evening", "저녁"], ["night", "밤"]];
const EXTRA = [4, 6];   // 더 뽑는 장면 수(최소, 최대). 하루는 9~11장면
// 하루는 아침 5시에 시작한다. 그보다 이른 새벽 시각은 전날 밤 뒤로 센다
const DAY_START_HOUR = 5;
const clockOrder = (a, b) => dayMinutes(a.time) - dayMinutes(b.time);
function dayMinutes(time) {
  const [h, m] = time.split(":").map(Number);
  return (h < DAY_START_HOUR ? h + 24 : h) * 60 + m;
}
const CAP_ROOM = 22;   // 설명 두 줄이 들어가는 높이(정지 화면 높이의 %)
const MECH_NAME = { tap: "누르기", hold: "누르고 있기", drag: "끌어 놓기", pick: "고르기", type: "글 쓰기", slide: "밀어서 정하기" };

const [types, ...files] = await Promise.all(["../types.json", ...SLOTS.map(([f]) => `scenes/${f}.json`)].map(f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); })));
const bySlot = SLOTS.map(([f, name], i) => ({ f, name, scenes: files[i] }));
const all = bySlot.flatMap(s => s.scenes);
const byId = Object.fromEntries(all.map(s => [s.id, s]));
const q = new URLSearchParams(location.search);
const show = id => ["list", "stage", "result"].forEach(x => $(x).hidden = x !== id);

function listPage() {
  $("count").textContent = `장면 ${all.length}개`;
  const host = $("slots");
  for (const slot of bySlot) {
    const h = document.createElement("h2");
    h.append(slot.name, Object.assign(document.createElement("small"), { textContent: `${slot.scenes.length}개` }));
    const ol = Object.assign(document.createElement("ol"), { className: "items" });
    for (const s of [...slot.scenes].sort(clockOrder)) {
      const li = $("item-tpl").content.firstElementChild.cloneNode(true);
      li.dataset.mech = s.mech;
      li.querySelector("time").textContent = s.time;
      li.querySelector("b").textContent = s.head;
      li.querySelector(".mech").textContent = MECH_NAME[s.mech];
      li.querySelector(".ends").textContent = "결말 " + s.endings.map(e => e.label).join(", ");
      const art = s.art || [];
      li.querySelector(".n").textContent = art.length;
      li.querySelector(".it-art").hidden = !art.length;
      li.querySelector(".no-art").hidden = !!art.length;
      const ol2 = li.querySelector(".it-art ol");
      for (const a of art) {
        const x = document.createElement("li");
        x.append(Object.assign(document.createElement("code"), { textContent: `img/${s.id}/${a.file}` }), " ", a.what, Object.assign(document.createElement("p"), { textContent: a.prompt }));
        ol2.append(x);
      }
      const a = li.querySelector(".it-play");
      a.href = `?id=${s.id}`;
      ol.append(li);
    }
    host.append(h, ol);
  }
  $("filters").addEventListener("click", e => {
    const m = e.target.dataset.mech;
    if (m === undefined) return;
    for (const b of $("filters").children) b.classList.toggle("on", b === e.target);
    for (const li of host.querySelectorAll(".item")) li.hidden = m && li.dataset.mech !== m;
  });
  show("list");
}

async function clock(spec) {
  const card = $("clockcard");
  card.querySelector("span").textContent = spec.time;
  card.hidden = false;
  await new Promise(r => setTimeout(r, 900));
  card.hidden = true;
}

const pickOne = arr => arr[Math.floor(Math.random() * arr.length)];
function randomDay() {
  // 같은 group(점심, 저녁 식당, 마트처럼 하루에 한 번뿐인 일)은 한 판에 하나만 나온다
  const day = [], used = new Set();
  const take = s => { day.push(s); if (s.group) used.add(s.group); };
  const free = s => !day.includes(s) && !(s.group && used.has(s.group));
  for (const slot of bySlot) {
    const open = slot.scenes.filter(free);
    if (open.length) take(pickOne(open));
  }
  const extra = EXTRA[0] + Math.floor(Math.random() * (EXTRA[1] - EXTRA[0] + 1));
  for (let i = 0; i < extra; i++) {
    const rest = all.filter(free);
    if (!rest.length) break;
    take(pickOne(rest));
  }
  return day.sort(clockOrder);
}

// 정지 화면 설명이 판 밖으로 나가면 판 안쪽으로 민다. 네모의 등장 움직임(transform)에 흔들리지 않게 offset으로 잰다
const NOTE_MARGIN_PX = 4;
function fitNotes() {
  for (const note of document.querySelectorAll("#tapes .shot-note")) {
    note.style.removeProperty("--cx"); note.style.removeProperty("--cy");
    const box = note.parentElement, shot = box.parentElement;
    const left = box.offsetLeft + note.offsetLeft, top = box.offsetTop + note.offsetTop;
    const right = left + note.offsetWidth, bottom = top + note.offsetHeight;
    let cx = Math.max(0, NOTE_MARGIN_PX - left) - Math.max(0, right - (shot.clientWidth - NOTE_MARGIN_PX));
    let cy = Math.max(0, NOTE_MARGIN_PX - top) - Math.max(0, bottom - (shot.clientHeight - NOTE_MARGIN_PX));
    // 왼쪽 위 장소와 시각 글을 가리면 그 아래로, 아래가 모자라면 그 오른쪽으로 비킨다
    const ts = shot.parentElement.querySelector(".ts");
    const tsRight = ts.offsetLeft - shot.offsetLeft + ts.offsetWidth, tsBottom = ts.offsetTop - shot.offsetTop + ts.offsetHeight;
    if (left + cx < tsRight && top + cy < tsBottom) {
      if (tsBottom + NOTE_MARGIN_PX + note.offsetHeight <= shot.clientHeight - NOTE_MARGIN_PX) cy = tsBottom + NOTE_MARGIN_PX - top;
      else cx = tsRight + NOTE_MARGIN_PX - left;
    }
    if (cx) note.style.setProperty("--cx", cx + "px");
    if (cy) note.style.setProperty("--cy", cy + "px");
  }
}
addEventListener("resize", fitNotes);

async function play(specs) {
  const day = [];
  window.__day = day;   // 자동 시험에서 읽는다
  for (const spec of specs) {
    await clock(spec);
    show("stage");
    const out = await run(spec, $("stage"));
    day.push({ spec, out });
  }
  result(day);
}

function result(day) {
  const s = score(day, types);
  $("rType").textContent = s.type.name;
  $("rText").textContent = s.type.text;
  $("rText").hidden = !s.type.text;
  const tapes = $("tapes");
  tapes.replaceChildren();
  for (const { spec, out } of day) {
    const end = spec.endings.find(e => e.id === out.ending);
    const li = $("tape-tpl").content.firstElementChild.cloneNode(true);
    li.dataset.k = spec.id;
    const ph = li.querySelector(".still-ph");
    // 결말 정지 화면 그림(img/장면/still-결말.webp)이 있으면 그 그림
    const img = Object.assign(document.createElement("img"), { src: `img/${spec.id}/still-${end.id}.webp`, alt: end.still.show });
    img.onload = () => ph.classList.add("has-art");
    img.onerror = () => img.remove();
    ph.prepend(img);
    // 그림이 오기 전에는 정지 화면 설명을 빨간 네모에 붙여, 네모 안이 무엇인지 보이게 한다
    const box = li.querySelector(".box"), [x, y, w, h] = end.still.box;
    place(box, end.still.box);
    box.querySelector(".shot-note").textContent = end.still.show;
    // 설명 자리: 네모 아래가 비면 아래, 아니면 위, 위아래 다 좁으면 네모 안쪽 위
    const roomBelow = 100 - (y + h) >= CAP_ROOM, roomAbove = y >= CAP_ROOM;
    box.classList.toggle("cap-up", !roomBelow && roomAbove);
    box.classList.toggle("cap-in", !roomBelow && !roomAbove);
    box.classList.toggle("cap-end", x + w / 2 > 50);   // 오른쪽 네모는 설명을 오른쪽 끝에 맞춰 판 밖으로 안 나가게
    li.querySelector(".where").textContent = spec.cam;
    li.querySelector(".ts time").textContent = `${spec.time}:${String(Math.min(59, Math.floor((out.first ?? out.at ?? spec.lengthMs) / 1000))).padStart(2, "0")}`;
    li.querySelector(".note b").textContent = spec.time;
    li.querySelector(".did").textContent = s.rows.find(r => r.id === spec.id).say;
    li.classList.toggle("best", spec.id === s.best.id);
    tapes.append(li);
  }
  $("rLine").textContent = `${byId[s.best.id].cam}, ${s.best.say}`;
  for (const li of $("axes").children) {
    const v = s.axes[li.dataset.a];
    li.querySelector("b").style.width = v + "%";
    li.querySelector("em").textContent = v;
  }
  const erased = day.map(d => d.out.erased).filter(Boolean).sort((a, b) => b.length - a.length)[0];
  $("erased").hidden = !erased;
  $("erasedText").textContent = erased || "";
  show("result");
  fitNotes();
  window.scrollTo(0, 0);
  window.__result = s;
}

if (q.has("id")) {
  const spec = byId[q.get("id")];
  if (spec) play([spec]); else listPage();
} else if (q.has("day")) {
  play(randomDay());
} else {
  listPage();
}
