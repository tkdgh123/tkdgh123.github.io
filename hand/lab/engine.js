// 회색 장면 엔진. 장면 하나(scenes/*.json의 한 항목)를 화면에 깔고, 조작 틀(mech)대로 돌려 손이 한 일을 잰다.
// 그림 자리(layers)는 art 파일이 있으면 그림, 없으면 회색 칸에 이름표. 좌표는 모두 장면 판(2:3) 기준 % [x, y, w, h].
// 끝나면 { ending, first, at, n, back, typed, del, value, erased } 를 돌려준다(시간은 장면이 보인 때부터 밀리초).

const now = () => performance.now();
const later = (ms, f) => setTimeout(f, ms);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 한 프레임에 나아갈 수 있는 가장 긴 시간. 느린 폰에서 프레임이 늦게 와도 걸음이 덜 쌓이지 않게 넉넉히, 다른 탭에 갔다 온 순간만 막는다
const MAX_DT = 1000;
const $t = (root, sel) => root.querySelector(sel);
// 화면에서 '바로 움직였다'로 보는 기준은 점수 쪽(score.js FAST_MS)에서 정한다
// 남(rival)이 먼저 움직일지는 장면마다 확률(chance, 없으면 늘). 시험에서는 주소 ?rival=1이나 0으로 정한다
const FORCE_RIVAL = new URLSearchParams(location.search).get("rival");
const rivalComes = r => r && (FORCE_RIVAL !== null ? FORCE_RIVAL === "1" : Math.random() < (r.chance ?? 1));

// 판 위에 % 네모로 놓기
export function place(el, box) {
  const [x, y, w, h] = box;
  Object.assign(el.style, { left: x + "%", top: y + "%", width: w + "%", height: h + "%" });
}

// 폰에서는 판 양옆이, 넓은 화면에서는 위아래가 화면 밖으로 잘린다.
// 이름표가 잘리는 자리에 걸리면 보이는 쪽으로 민다
const LABEL_MARGIN_PX = 6;
const LABEL_GAP_PX = 4;
const MOVE_FIT_EVERY_MS = 150;   // 그림 자리가 움직이는 동안 이름표가 서로 덮지 않게 이만큼마다 다시 맞춘다
export function fitLabels(root) {
  const view = root?.querySelector(".view");
  if (!view) return;
  const v = view.getBoundingClientRect();
  if (!v.width) return;
  const nudge = (s, nx, ny) => {
    if (nx) s.style.setProperty("--nx", nx + "px");
    if (ny) s.style.setProperty("--ny", ny + "px");
  };
  const placed = [];
  const bgLabel = root.querySelector(".ph.bg > span");
  if (bgLabel) {
    bgLabel.style.removeProperty("--nx"); bgLabel.style.removeProperty("--ny");
    const r = bgLabel.getBoundingClientRect();
    const nx = Math.max(0, v.left + LABEL_MARGIN_PX - r.left), ny = Math.max(0, v.top + LABEL_MARGIN_PX - r.top);
    nudge(bgLabel, nx, ny);
    placed.push(new DOMRect(r.left + nx, r.top + ny, r.width, r.height));
  }
  const hits = r => placed.find(p => r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top);
  for (const s of root.querySelectorAll(".ph:not(.bg):not([hidden]) > span")) {
    s.style.removeProperty("--nx"); s.style.removeProperty("--ny");
    const r0 = s.getBoundingClientRect();
    if (!r0.width) continue;
    const nx = Math.max(0, v.left + LABEL_MARGIN_PX - r0.left) - Math.max(0, r0.right - (v.right - LABEL_MARGIN_PX));
    let ny = Math.max(0, v.top + LABEL_MARGIN_PX - r0.top);
    // 앞서 놓인 이름표와 겹치면 그 아래로 내린다
    const at = () => new DOMRect(r0.left + nx, r0.top + ny, r0.width, r0.height);
    for (let p, tries = 0; (p = hits(at())) && tries < 6; tries++) ny += p.bottom - at().top + LABEL_GAP_PX;
    ny -= Math.max(0, at().bottom - (v.bottom - LABEL_MARGIN_PX));
    nudge(s, nx, ny);
    placed.push(at());
  }
}
addEventListener("resize", () => fitLabels(document.querySelector(".lab-scene")));

// 숨겨 둔 그림 자리를 보이고, 그 이름표도 화면 안으로 맞춘다
function reveal(root, id) {
  const el = $t(root, `.ph[data-id="${id}"]`);
  if (!el) return;
  el.hidden = false;
  fitLabels(root);
}

// 그림 자리 하나. 그림 파일이 아직 없으면 회색 칸과 이름표만 남는다
function layer(L, sceneId) {
  const el = document.createElement("div");
  el.className = "ph" + (L.kind ? " " + L.kind : "");
  el.dataset.id = L.id;
  place(el, L.box);
  el.append(Object.assign(document.createElement("span"), { textContent: L.label }));
  if (L.art) {
    const img = Object.assign(document.createElement("img"), { src: `img/${sceneId}/${L.art}`, alt: "" });
    img.onload = () => el.classList.add("has-art");
    img.onerror = () => img.remove();
    el.prepend(img);
  }
  if (L.hidden) el.hidden = true;
  return el;
}

// 장면 틀(template#scene-tpl)을 채워 화면에 붙인다
export function build(spec, host) {
  const root = document.getElementById("scene-tpl").content.firstElementChild.cloneNode(true);
  root.dataset.mech = spec.mech;
  $t(root, ".cap time").textContent = spec.time;
  $t(root, ".cap span").textContent = spec.head;
  const board = $t(root, ".board");
  for (const L of spec.layers) board.append(layer(L, spec.id));
  host.replaceChildren(root);
  requestAnimationFrame(() => fitLabels(root));
  return root;
}

// 사건 순서: 말풍선(say), 그림 자리 보이기와 숨기기(show, hide), 옮기기(move)
function timeline(root, events, t0) {
  const timers = [];
  const sub = $t(root, ".sub");
  for (const ev of events || []) {
    timers.push(later(ev.at, () => {
      if (ev.say && sub) { sub.hidden = false; sub.querySelector("b").textContent = ev.who || ""; sub.querySelector("span").textContent = ev.say; }
      if (ev.clear && sub) sub.hidden = true;
      if (ev.show) for (const id of [].concat(ev.show)) reveal(root, id);
      if (ev.hide) for (const id of [].concat(ev.hide)) { const el = $t(root, `.ph[data-id="${id}"]`); if (el) el.hidden = true; }
      if (ev.move) { const el = $t(root, `.ph[data-id="${ev.move}"]`); if (el) { el.style.transition = `left ${ev.ms || 600}ms, top ${ev.ms || 600}ms`; el.style.left = ev.to[0] + "%"; el.style.top = ev.to[1] + "%"; const ms = ev.ms || 600; for (let t = MOVE_FIT_EVERY_MS; t < ms + MOVE_FIT_EVERY_MS; t += MOVE_FIT_EVERY_MS) later(t, () => fitLabels(root)); } }
    }));
  }
  return () => timers.forEach(clearTimeout);
}

function button(label, cls = "") {
  return Object.assign(document.createElement("button"), { type: "button", className: cls, textContent: label });
}

// 누르고 있기 단추(앞 장면들의 holdButton과 같은 규칙). 키보드는 스페이스나 엔터를 누르고 있는 동안
function holdButton(btn, onDown, onUp) {
  let down = false;
  const press = () => { if (down) return; down = true; btn.classList.add("on"); onDown(); };
  const release = () => { if (!down) return; down = false; btn.classList.remove("on"); onUp(); };
  const start = e => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch {} press(); };
  const key = f => e => { if (e.key !== " " && e.key !== "Enter") return; e.preventDefault(); if (!e.repeat) f(); };
  const on = [["pointerdown", start], ["pointerup", release], ["pointercancel", release], ["keydown", key(press)], ["keyup", key(release)], ["blur", release], ["contextmenu", e => e.preventDefault()]];
  on.forEach(([t, f]) => btn.addEventListener(t, f));
  return { get down() { return down; }, off() { down = false; on.forEach(([t, f]) => btn.removeEventListener(t, f)); } };
}

/* ---------- 조작 틀 ---------- */
const MECH = {};

// 누르기: 단추 여럿. ends가 있는 단추는 누르는 순간 결말, 없는 단추는 마지막으로 누른 것이 결말.
// rival: 그때까지 아무도 안 눌렀으면 남이 한다. 시간이 다 되면 none
MECH.tap = (spec, root, out, done) => {
  const m = spec.tap, panel = $t(root, ".panel");
  let last = null, over = false;
  const finish = (ending, wait = m.endAfterMs ?? 900) => { if (over) return; over = true; panel.classList.add("off"); later(wait, () => done(ending)); };
  for (const b of m.buttons) {
    const el = button(b.label, "act");
    if (b.box) { el.classList.add("on-board"); place(el, b.box); $t(root, ".board").append(el); } else panel.append(el);
    el.addEventListener("click", () => {
      if (over) return;
      const t = Math.round(clock());
      out.n++;
      if (out.first === null) out.first = t;
      if (last && last !== b.ending) out.back++;
      last = b.ending; out.at = t;
      el.classList.add("lit"); later(260, () => el.classList.remove("lit"));
      if (b.show) reveal(root, b.show);
      if (b.say) say(root, b.who, b.say);
      if (b.ends) finish(b.ending);
    });
  }
  if (rivalComes(m.rival)) later(m.rival.at, () => {
    if (over || last) return;
    if (m.rival.say) say(root, m.rival.who, m.rival.say);
    if (m.rival.show) reveal(root, m.rival.show);
    finish(m.rival.ending, m.rival.endAfterMs ?? 1400);
  });
  later(spec.lengthMs, () => finish(last || m.none, 0));
};

// 누르고 있기: 누르는 동안 나아가고(needMs면 도착), 떼면 멈추거나(backSpeed 0) 돌아온다.
// 마감(deadline, 안에서 무작위)에 못 닿으면 출발했으면 late, 아예 안 했으면 never
MECH.hold = (spec, root, out, done) => {
  const m = spec.hold, panel = $t(root, ".panel");
  const btn = button(m.label, "hold"); panel.append(btn);
  const bar = $t(root, ".meter"); bar.hidden = false;
  const goal = m.goal && $t(root, `.ph[data-id="${m.goal}"]`);
  const deadline = m.deadline[0] + Math.random() * (m.deadline[1] - m.deadline[0]);
  let p = 0, last = 0, over = false, raf = 0;
  const hold = holdButton(btn, () => { if (out.first === null && !over) out.first = Math.round(clock()); }, () => { if (p > 0.03 && p < 1 && !over) out.back++; });
  const finish = (ending, wait) => { if (over) return; over = true; hold.off(); cancelAnimationFrame(raf); panel.classList.add("off"); if (m.say?.[ending]) say(root, "", m.say[ending]); later(wait, () => done(ending)); };
  const step = () => {
    const t = clock(), dt = Math.min(MAX_DT, t - last); last = t;
    if (hold.down) p = Math.min(1, p + dt / m.needMs);
    else if (m.backSpeed) p = Math.max(0, p - dt / m.needMs * m.backSpeed);
    bar.style.setProperty("--p", p.toFixed(3));
    if (goal) goal.style.transform = `scale(${1 + p * (m.zoom ?? 0.6)})`;
    if (p >= 1) { out.at = Math.round(t); return finish(m.made, 1200); }
    if (t >= deadline) { out.gap = Math.round((1 - p) * m.needMs); return finish(out.first === null ? m.never : m.late, 1400); }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
};

// 끌어 놓기: 물건 하나를 칸(zones) 중 하나로. 칸 밖에 놓으면 제자리(back +1). rival 때까지 안 옮기면 남이 가져간다
MECH.drag = (spec, root, out, done) => {
  const m = spec.drag, board = $t(root, ".board");
  const item = $t(root, `.ph[data-id="${m.item}"]`);
  item.classList.add("item");
  const home = [...m.home];
  const zones = m.zones.map(z => { const el = document.createElement("div"); el.className = "zone"; el.dataset.ending = z.ending; place(el, z.box); board.append(el); return el; });
  let drag = false, over = false;
  const at = e => { const b = board.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 100]; };
  const zoneAt = e => zones.find(z => { const b = z.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; });
  const moveTo = (x, y) => { item.style.left = clamp(x - home[2] / 2, -5, 100 - home[2] + 5) + "%"; item.style.top = clamp(y - home[3] / 2, -5, 100 - home[3] + 5) + "%"; };
  const finish = (ending, wait) => { if (over) return; over = true; board.classList.remove("dragging"); later(wait, () => done(ending)); };
  item.addEventListener("pointerdown", e => {
    if (over) return; e.preventDefault(); drag = true;
    try { item.setPointerCapture(e.pointerId); } catch {}
    if (out.first === null) out.first = Math.round(clock());
    board.classList.add("dragging");
  });
  item.addEventListener("pointermove", e => { if (!drag) return; moveTo(...at(e)); zones.forEach(z => z.classList.toggle("over", z === zoneAt(e))); });
  const up = e => {
    if (!drag) return; drag = false; board.classList.remove("dragging");
    const z = zoneAt(e); zones.forEach(x => x.classList.remove("over"));
    if (!z) { out.back++; place(item, home); return; }
    out.at = Math.round(clock()); out.n++;
    const b = z.getBoundingClientRect(), v = board.getBoundingClientRect();
    moveTo((b.left + b.width / 2 - v.left) / v.width * 100, (b.top + b.height / 2 - v.top) / v.height * 100);
    finish(z.dataset.ending, m.endAfterMs ?? 1200);
  };
  item.addEventListener("pointerup", up); item.addEventListener("pointercancel", up);
  // 키보드: 물건에 포커스를 두고 숫자 1~9로 칸을 고른다
  item.tabIndex = 0;
  item.addEventListener("keydown", e => { const z = zones[+e.key - 1]; if (!z || over) return; if (out.first === null) out.first = Math.round(clock()); out.at = Math.round(clock()); out.n++; place(item, [+z.style.left.slice(0, -1), +z.style.top.slice(0, -1), home[2], home[3]]); finish(z.dataset.ending, m.endAfterMs ?? 1200); });
  if (rivalComes(m.rival)) later(m.rival.at, () => {
    if (over || drag) return;
    if (m.rival.say) say(root, m.rival.who, m.rival.say);
    if (m.rival.hand) reveal(root, m.rival.hand);
    item.classList.add("taken");
    finish(m.rival.ending, 1400);
  });
  later(spec.lengthMs, () => finish(m.none, 0));
};

// 고르기: 판 위 자리(spots) 중 하나를 누른다. takenAt이 지난 자리는 남이 차지해 못 고른다
MECH.pick = (spec, root, out, done) => {
  const m = spec.pick, board = $t(root, ".board");
  let over = false;
  const finish = (ending, wait) => { if (over) return; over = true; later(wait, () => done(ending)); };
  for (const s of m.spots) {
    const el = button(s.label, "spot"); place(el, s.box); board.append(el);
    if (s.takenAt !== undefined) later(s.takenAt, () => { if (!el.classList.contains("mine")) { el.disabled = true; el.classList.add("taken"); el.textContent = m.takenLabel || "누가 차지함"; } });
    el.addEventListener("click", () => {
      if (over || el.disabled) return;
      const t = Math.round(clock()); out.first ??= t; out.at = t; out.n++;
      el.classList.add("mine"); out.value = s.id;
      finish(s.ending, m.endAfterMs ?? 1000);
    });
  }
  later(spec.lengthMs, () => finish(m.none, 0));
};

// 글 쓰기: 단톡방이나 문자. 메시지가 순서대로 오고, 입력칸, 보내기, (있으면) 나가기.
// 쓴 말의 뜻은 읽지 않는다(낱말 규칙은 말투와 문맥을 못 읽는다). 결말은 손으로만: 보내면 sent, 쓰다 말면 typed, 아무것도 안 하면 silent, 나가면 left.
// 내가 보내면 상대의 남은 말은 오지 않고 내 말 옆 안 읽은 숫자만 줄어든다. 그래서 무슨 말을 보내도 엉뚱한 답장이 붙지 않는다
const SENT_QUIET_MS = 4000;   // 보낸 뒤 이만큼 더 안 쓰면 장면이 끝난다. 이어서 쓰면 다시 센다
const READ_STEP_MS = 700;     // 안 읽은 숫자가 한 번 줄어드는 간격
const READ_STEPS = 3;         // 숫자가 사라지기까지 줄어드는 횟수(읽는 사람이 이보다 적으면 그 수만큼)
const ERASE_RUN_MIN = 3;      // 한 번에 이만큼 넘게 지워야 '하려다 만 것'으로 센다(오타 고치기는 빼고)
MECH.type = (spec, root, out, done) => {
  const m = spec.type;
  root.classList.add("chatting");
  const phone = document.getElementById("phone-tpl").content.firstElementChild.cloneNode(true);
  $t(root, ".view").replaceWith(phone);
  $t(phone, ".roombar b").textContent = m.room;
  const list = $t(phone, ".msgs"), form = $t(phone, "form"), input = $t(phone, "input"), leave = $t(phone, ".leave");
  if (!m.leave) leave.remove(); else leave.textContent = m.leave;
  // 내 말을 읽을 사람 수: 적어 두지 않았으면 말한 사람 수
  const readers = m.readers ?? new Set(m.messages.map(x => x.who)).size;
  let ending = null, over = false, prev = "", growing = true, run = 0, quiet = 0;
  const peaks = [], sentTexts = [];
  const add = (who, text, mine) => {
    const li = document.createElement("li"); li.className = "m" + (mine ? " me" : "");
    if (!mine) li.append(Object.assign(document.createElement("b"), { textContent: who }));
    li.append(Object.assign(document.createElement("p"), { textContent: text }));
    list.append(li); list.scrollTop = list.scrollHeight;
    return li;
  };
  const timers = m.messages.map(x => later(x.at, () => !over && !sentTexts.length && add(x.who, x.text)));
  const flushRun = () => { if (run >= ERASE_RUN_MIN) out.back++; run = 0; };
  const finish = (e, wait) => { if (over) return; over = true; timers.forEach(clearTimeout); clearTimeout(quiet); input.blur(); flushRun();
    const left = input.value.trim() ? [input.value] : [];
    out.erased = [...peaks, ...left].filter(p => !sentTexts.some(s => s.includes(p.trim()))).sort((a, b) => b.length - a.length)[0]?.trim() || null;
    later(wait, () => done(e)); };
  const endAfterQuiet = () => { if (!sentTexts.length || over) return; clearTimeout(quiet); quiet = later(SENT_QUIET_MS, () => finish(m.endings.sent, 0)); };
  input.addEventListener("input", () => {
    const v = input.value;
    if (v.length && out.first === null) out.first = Math.round(clock());
    out.typed = Math.max(out.typed, v.length);
    if (v.length < prev.length) { out.del += prev.length - v.length; run += prev.length - v.length; if (growing && prev.trim()) peaks.push(prev); growing = false; }
    else if (v.length > prev.length) { growing = true; flushRun(); }
    prev = v;
    endAfterQuiet();
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v || over || ending === "left") return;
    sentTexts.push(v); input.value = ""; prev = ""; flushRun();
    const li = add("", v, true);
    const mark = Object.assign(document.createElement("small"), { className: "unread", textContent: readers });
    li.append(mark);
    const steps = Math.min(readers, READ_STEPS);
    for (let i = 1; i <= steps; i++) later(READ_STEP_MS * i, () => { mark.textContent = Math.round(readers * (steps - i) / steps) || ""; });
    out.n++; out.at ??= Math.round(clock());
    ending = m.endings.sent;
    endAfterQuiet();
  });
  leave.addEventListener("click", () => { if (over) return; out.at ??= Math.round(clock()); out.first ??= out.at; ending = m.endings.left; phone.classList.add("left"); finish(ending, 600); });
  later(spec.lengthMs, () => finish(ending || (out.typed ? m.endings.typed ?? m.endings.silent : m.endings.silent), 0));
};

// 밀어서 정하기: 값 하나를 정하고 확인(별점, 보낼 돈, 음량). 범위(ranges)에 따라 결말. 확인을 안 누르면 none
MECH.slide = (spec, root, out, done) => {
  const m = spec.slide, panel = $t(root, ".panel");
  const wrap = document.getElementById("slide-tpl").content.firstElementChild.cloneNode(true);
  const range = $t(wrap, "input"), val = $t(wrap, "output"), ok = $t(wrap, "button");
  Object.assign(range, { min: m.min, max: m.max, step: m.step, value: m.start });
  $t(wrap, ".lbl").textContent = m.label; ok.textContent = m.confirm;
  const show = () => { val.textContent = (m.format || "{v}").replace("{v}", Number(range.value).toLocaleString("ko-KR")); };
  // 시작값이 결말 하나를 대신 고르지 않게, 한 번 밀어야 확인 단추가 켜진다
  ok.disabled = true;
  show(); panel.append(wrap);
  let over = false;
  range.addEventListener("input", () => { show(); out.first ??= Math.round(clock()); if (!over) ok.disabled = false; });
  range.addEventListener("change", () => { out.n++; });
  const finish = (e, wait) => { if (over) return; over = true; range.disabled = ok.disabled = true; later(wait, () => done(e)); };
  ok.addEventListener("click", () => {
    const v = Number(range.value), t = Math.round(clock());
    out.first ??= t; out.at = t; out.value = v; out.back = Math.max(0, out.n - 1);
    const hit = m.ranges.find(r => (r.lt === undefined || v < r.lt) && (r.gte === undefined || v >= r.gte));
    if (m.say?.[hit.ending]) say(root, m.sayWho || "", m.say[hit.ending]);
    finish(hit.ending, m.endAfterMs ?? 1000);
  });
  later(spec.lengthMs, () => finish(m.none, 0));
};

function say(root, who, text) {
  const sub = $t(root, ".sub");
  if (!sub) return;
  sub.hidden = false; sub.querySelector("b").textContent = who || ""; sub.querySelector("span").textContent = text;
}

let clock = () => 0;
// 장면 하나를 돌린다. 끝나면 기록(out)을 돌려준다
export function run(spec, host) {
  return new Promise(resolve => {
    const root = build(spec, host);
    const t0 = now();
    clock = () => now() - t0;
    const out = { ending: null, first: null, at: null, n: 0, back: 0, typed: 0, del: 0, value: null, gap: null, erased: null };
    const stopTl = timeline(root, spec.events, t0);
    let finished = false;
    MECH[spec.mech](spec, root, out, ending => {
      if (finished) return; finished = true;
      stopTl(); out.ending = ending; resolve(out);
    });
  });
}
export const MECHS = Object.keys(MECH);
