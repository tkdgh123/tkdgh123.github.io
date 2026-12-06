// 알림함 화면. 알림은 sw.js가 받아 store.js(휴대폰 안)에 쌓고, 이 화면은 그걸 읽어 보여 준다.
// 처음 한 번: 알림 켜기, 구독 정보를 Firestore bell/{연결 코드}에 올림, 노트북(bell.py pair)이 읽고 지움.
// 연결되면 노트북이 잠금 열쇠를 푸시로 보내 온다. 그 뒤로 긴 답, 파일, 일 시키기는 box.js의 잠근 상자로 오간다.

// 노트북 bell.py의 서명 공개키(python bell.py key). 바꾸면 휴대폰마다 다시 연결해야 한다
const VAPID = "BAda1PYtxjeJQH9okuUWKIfee65UUGmAZzvRSKAVrip8Wm4zKgjz34OwqDw_CiMG_Ht5ZC-ALCQ04LPYLgIjw0Y";
const PAIR_URL = "https://firestore.googleapis.com/v1/projects/changupsil-board/databases/(default)/documents/bell";
const FIREBASE_KEY = "AIzaSyAIAE7UPt3jRirq331QOqhhRwoyiF9spGM"; // 게시판과 같은 공개 웹 키. 허락은 규칙이 정한다
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 I, O, 0, 1 뺌(규칙과 같음)
const PAIR_POLL_MS = 4000;
const ORDER_POLL_MS = 4000;      // 보낸 일을 노트북이 가져갔는지 보는 간격
const LAPTOP_AWAY_MS = 180000;   // 노트북 상태가 이보다 오래되면 꺼진 것으로 본다(노트북은 1분마다 쓴다)
const BEAT_POLL_MS = 8000;       // 일 시키는 칸이 열려 있을 때 노트북 상태를 다시 읽는 간격
const MAX_FILES = 3;
const SAVED = { code: "bell-code", endpoint: "bell-endpoint", paired: "bell-paired", dir: "bell-dir" };
const DAY_MS = 86400000;

const $ = id => document.getElementById(id);
const app = $("app");
const state = { list: [], group: "all", openId: null, removeArmed: false, hasKey: false, beat: null };

// ---- 시각과 크기를 말로 ----
const pad = n => String(n).padStart(2, "0");
const clock = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
function when(at) {
  const d = new Date(at), now = Date.now(), ago = now - at;
  if (ago < 60000) return "방금";
  if (ago < 3600000) return `${Math.floor(ago / 60000)}분 전`;
  const today = startOfDay(new Date());
  if (at >= today) return clock(d);
  if (at >= today - DAY_MS) return `어제 ${clock(d)}`;
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}
const fullWhen = at => {
  const d = new Date(at);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${"일월화수목금토"[d.getDay()]}) ${clock(d)}`;
};
const size = n => n >= 1e6 ? `${(n / 1e6).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1e3))}KB`;
const firstLine = text => (String(text).split("\n").find(l => l.trim()) || "").trim();

// 내가 시킨 일이 지금 어디까지 갔는지
const ME_STATE = { sent: "보냈어요. 노트북이 가져가면 바뀌어요", got: "노트북이 받았어요", asking: "Claude가 물어봐요", done: "답이 왔어요" };

// ---- 목록 ----
const inGroup = m => state.group === "all" || BellStore.kindOf(m.k).group === state.group;

// 같은 대화(s)는 가장 최근 것 한 줄만 보인다
function visible() {
  const seen = new Set();
  return state.list.filter(m => {
    if (!inGroup(m)) return false;
    if (!m.s) return true;
    if (seen.has(m.s)) return false;
    seen.add(m.s);
    return true;
  });
}
const threadOf = m => m.s ? state.list.filter(x => x.s === m.s).sort((a, b) => a.at - b.at) : [m];

// ---- 세션 구별: 같은 Claude 대화(s)는 같은 색 띠, 같은 이름 ----
// 이름(n)과 폴더(w)는 노트북이 보낸다(/rename으로 붙인 이름, 없으면 그 대화 첫 말). 없으면 대화 첫 알림 제목
const SESSION_COLORS = 8; // style.css --session-0 ~ --session-7
function sessionColor(s) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % SESSION_COLORS;
}
function sessionOf(thread) {
  const latest = thread.slice().reverse();
  return {
    name: latest.map(x => x.n).find(Boolean) || cutName(thread[0].t) || "Claude",
    place: latest.map(x => x.w).find(Boolean) || "",
    // 이어서 시킬 번호: 가장 최근 알림이 온 대화. 노트북이 새 갈래로 이어 갔으면 그 갈래(rs)
    resume: latest.filter(x => x.k !== "me").map(x => x.rs || x.s).find(Boolean) || thread[0].s || "",
  };
}
const NAME_CHARS = 30; // 노트북 훅과 같은 길이
const cutName = t => (t && t.length > NAME_CHARS ? t.slice(0, NAME_CHARS - 1).trimEnd() + "…" : t);
const toneOf = s => `var(--session-${sessionColor(s)})`;

function renderCounts() {
  const unread = state.list.filter(m => !m.read);
  for (const el of document.querySelectorAll("[data-count]")) {
    const g = el.dataset.count;
    const n = unread.filter(m => g === "all" || BellStore.kindOf(m.k).group === g).length;
    el.textContent = n ? String(n) : "";
  }
  const shown = state.list.filter(inGroup);
  const shownUnread = shown.filter(m => !m.read).length;
  $("summary").textContent = shown.length ? `${shown.length}개 중 안 읽음 ${shownUnread}개` : "";
  $("readAll").hidden = !shownUnread;
  $("newTask").hidden = !state.hasKey;
}

function row(m) {
  const li = document.createElement("li");
  const btn = document.createElement("button");
  btn.type = "button";
  const unread = threadOf(m).some(x => !x.read);
  btn.className = "row" + (unread ? " unread" : "") + (state.openId && threadOf(m).some(x => x.id === state.openId) ? " selected" : "");
  btn.dataset.id = m.id;
  const kind = BellStore.kindOf(m.k);
  btn.innerHTML = `
    <span class="dot" aria-hidden="true"></span>
    <span class="row-main"><span class="row-title"></span><span class="row-text"></span></span>
    <span class="row-meta"><span class="row-time num"></span><span class="row-kind"></span></span>`;
  const session = m.s ? sessionOf(threadOf(m)) : null;
  const title = session ? session.name : m.t || kind.name;
  btn.querySelector(".row-title").textContent = title;
  btn.querySelector(".row-text").textContent = m.k === "me" ? ME_STATE[m.st] || "" : m.b || "";
  btn.querySelector(".row-time").textContent = when(m.at);
  const kindEl = btn.querySelector(".row-kind");
  const waiting = m.k === "ask" && !m.done;
  kindEl.textContent = session && session.place && !waiting ? session.place : kind.name; // 대화는 어느 폴더인지
  kindEl.classList.toggle("waiting", waiting);
  if (session) {
    btn.classList.add("session");
    btn.style.setProperty("--tone", toneOf(m.s));
  }
  btn.setAttribute("aria-label", `${unread ? "안 읽음, " : ""}${session ? "대화 " + title + (session.place ? ", " + session.place : "") : kind.name + ", " + title}, ${when(m.at)}`);
  li.append(btn);
  return li;
}

function renderList() {
  const shown = visible();
  $("rows").replaceChildren(...shown.map(row));
  $("empty").hidden = shown.length > 0;
  $("empty").textContent = state.list.length ? "이 묶음엔 알림이 없어요." : "아직 받은 알림이 없어요.";
  renderCounts();
  renderToday();
}

// 오늘 하루 줄: 0시부터 24시까지 알림이 온 자리에 점. Claude 알림만 파란 점
function renderToday() {
  const today = startOfDay(new Date());
  const items = state.list.filter(m => m.at >= today && m.k !== "me" && inGroup(m));
  $("todayCount").textContent = `${items.length}개`;
  const svg = $("strip");
  const W = 360, MID = 20;
  const parts = [`<line class="track" x1="0" y1="${MID}" x2="${W}" y2="${MID}"/>`];
  const nowX = ((Date.now() - today) / DAY_MS) * W;
  parts.push(`<line class="now" x1="${nowX}" y1="8" x2="${nowX}" y2="32"/>`);
  for (const m of items.slice().reverse()) {
    const x = Math.max(4, Math.min(W - 4, ((m.at - today) / DAY_MS) * W));
    const cls = BellStore.kindOf(m.k).group === "claude" ? "pt claude" : "pt";
    const tone = m.s ? ` style="fill: ${toneOf(m.s)}"` : ""; // 대화 점은 그 대화 색
    parts.push(`<circle class="${cls}" cx="${x.toFixed(1)}" cy="${MID}" r="4"${tone}/>`);
  }
  svg.innerHTML = parts.join("");
}

async function reload() {
  state.list = await BellStore.all();
  state.hasKey = await BellBox.hasKeys().catch(() => false);
  renderList();
  if (state.openId) renderItem();
}

// ---- 알림 하나(같은 대화면 대화 전체) 열기 ----
function paragraphs(text) {
  return String(text || "").split(/\n{2,}/).map(par => {
    const p = document.createElement("p");
    p.textContent = par;
    return p;
  });
}

// inThread: 내가 시킨 말이 든 대화. 이때 Claude 답의 제목은 내가 시킨 말과 같아서 감춘다
function entry(m, inThread) {
  const node = $("entryTpl").content.firstElementChild.cloneNode(true);
  const kind = BellStore.kindOf(m.k);
  node.dataset.id = m.id;
  node.classList.toggle("mine", m.k === "me");
  node.querySelector(".kind").textContent = kind.name;
  node.querySelector(".time").textContent = fullWhen(m.at);
  node.querySelector(".entry-title").textContent = m.t || kind.name;
  node.querySelector(".entry-title").hidden = m.k === "me" || (inThread && m.k === "claude");
  const body = m.r ? "긴 글을 가져오는 중이에요." : m.lost && !m.f ? "긴 글이 서버에서 지워져 한 줄만 남았어요.\n\n" + (m.b || "") : m.f || m.b;
  node.querySelector(".entry-text").replaceChildren(...paragraphs(body));
  node.querySelector(".entry-text").hidden = !!(m.ask && !m.done); // 물음은 아래 허락, 질문 칸에 다 보인다

  const note = node.querySelector(".entry-state");
  if (m.k === "me") { note.hidden = false; note.textContent = ME_STATE[m.st] || ""; }
  if (m.done) { note.hidden = false; note.textContent = m.done; }

  const files = node.querySelector(".files");
  files.hidden = !(m.a && m.a.length);
  (m.a || []).forEach((f, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "file";
    b.dataset.file = i;
    b.disabled = m.k === "me"; // 내가 보낸 파일은 이름만
    b.innerHTML = `<span class="file-name"></span><span class="file-size num"></span>`;
    b.querySelector(".file-name").textContent = f.n;
    b.querySelector(".file-size").textContent = size(f.sz);
    li.append(b);
    files.append(li);
  });

  const ask = node.querySelector(".ask");
  if (m.ask && !m.done) {
    ask.hidden = false;
    node.querySelector(".ask-detail").textContent = m.ask.detail || "";
    node.querySelector(".ask-detail").hidden = !m.ask.detail;
    const qs = node.querySelector(".ask-questions");
    for (const [qi, q] of (m.ask.questions || []).entries()) {
      const box = document.createElement("fieldset");
      box.className = "question";
      box.dataset.q = qi;
      box.dataset.multi = q.multiSelect ? "1" : "";
      const legend = document.createElement("legend");
      legend.textContent = q.question;
      box.append(legend);
      for (const opt of q.options || []) {
        const o = document.createElement("button");
        o.type = "button";
        o.className = "option";
        o.setAttribute("aria-pressed", "false");
        o.dataset.label = opt.label;
        o.innerHTML = `<span class="option-label"></span><span class="option-note"></span>`;
        o.querySelector(".option-label").textContent = opt.label;
        o.querySelector(".option-note").textContent = opt.description || "";
        box.append(o);
      }
      qs.append(box);
    }
    if (m.ask.questions) {
      node.querySelector('[data-answer="deny"]').textContent = "답 안 하기";
      node.querySelector('[data-answer="allow"]').textContent = "답 보내기";
    }
  }

  const link = node.querySelector(".link");
  link.hidden = !/^https?:\/\//.test(m.u || "");
  if (!link.hidden) link.href = m.u;
  return node;
}

function renderItem() {
  const m = state.list.find(x => x.id === state.openId);
  $("thread").hidden = !m;
  $("itemNone").hidden = !!m;
  $("remove").hidden = !m;
  $("reply").hidden = true;
  $("threadHead").hidden = true;
  if (!m) return;
  const thread = threadOf(m);
  if (m.s) {
    const session = sessionOf(thread);
    $("threadHead").hidden = false;
    $("threadHead").style.setProperty("--tone", toneOf(m.s));
    $("itemTitle").textContent = session.name;
    $("threadPlace").textContent = [session.place, `알림 ${thread.filter(x => x.k !== "me").length}개`].filter(Boolean).join(", ");
  }
  // 다시 그려도 질문에서 고르던 것은 그대로 둔다(새 알림이 오는 중에 고르고 있을 수 있다)
  const picked = new Set([...$("thread").querySelectorAll('.option[aria-pressed="true"]')].map(o =>
    `${o.closest(".entry").dataset.id}|${o.closest(".question").dataset.q}|${o.dataset.label}`));
  const inThread = thread.some(x => x.k === "me");
  $("thread").replaceChildren(...thread.map(x => entry(x, inThread)));
  for (const o of $("thread").querySelectorAll(".option")) {
    if (picked.has(`${o.closest(".entry").dataset.id}|${o.closest(".question").dataset.q}|${o.dataset.label}`)) o.setAttribute("aria-pressed", "true");
  }
  // 노트북 Claude 대화면 같은 대화에 이어서 시킬 수 있다
  const folder = thread.map(x => x.dir).find(Boolean);
  $("reply").hidden = !(state.hasKey && m.s && folder !== undefined && thread.some(x => x.k === "claude" || x.k === "me"));
  $("reply").dataset.dir = folder || "";
  $("reply").dataset.session = m.s || "";
  $("reply").dataset.place = m.s ? sessionOf(thread).place : "";
  renderLaptop();
}

async function openItem(id, push = true) {
  state.removeArmed = false;
  $("remove").textContent = "지우기";
  state.openId = id;
  app.dataset.view = "item";
  if (push && history.state?.open !== id) history.pushState({ open: id }, "", "?m=" + encodeURIComponent(id));
  const m = state.list.find(x => x.id === id);
  const thread = m ? threadOf(m) : [];
  await BellStore.markRead(thread.map(x => x.id));
  await reload();
  await BellStore.updateBadge();
  $("item").scrollTop = 0;
  if (matchMedia("(max-width: 760px)").matches) $("back").focus();
  await fillOpen();
  if (m && m.s) refreshBeat();
}

// 열린 대화에 아직 안 연 상자가 있으면 연다(서비스 워커가 인터넷 문제로 못 열었을 때도)
let filling = false;
async function fillOpen() {
  const m = state.list.find(x => x.id === state.openId);
  const waiting = m ? threadOf(m).filter(x => x.r) : [];
  if (!waiting.length || filling) return;
  filling = true;
  try {
    for (const x of waiting) await BellBox.fill(x.id).catch(() => {});
  } finally {
    filling = false;
  }
  await reload();
}

function closeItem() {
  app.dataset.view = "list";
  const id = state.openId;
  state.openId = null;
  renderList();
  renderItem();
  const btn = document.querySelector(`.row[data-id="${CSS.escape(id || "")}"]`);
  if (btn) btn.focus();
}

$("rows").addEventListener("click", e => {
  const btn = e.target.closest(".row");
  if (btn) openItem(btn.dataset.id);
});
$("back").addEventListener("click", () => (history.state?.open ? history.back() : closeItem()));
addEventListener("popstate", () => (history.state?.open ? openItem(history.state.open, false) : closeItem()));
$("remove").addEventListener("click", async () => {
  if (!state.removeArmed) {
    state.removeArmed = true;
    $("remove").textContent = "한 번 더 누르면 지워요";
    setTimeout(() => { state.removeArmed = false; $("remove").textContent = "지우기"; }, 4000);
    return;
  }
  state.removeArmed = false;
  $("remove").textContent = "지우기";
  const m = state.list.find(x => x.id === state.openId);
  for (const x of m ? threadOf(m) : []) await BellStore.remove(x.id);
  toast("지웠어요");
  history.state?.open ? history.back() : closeItem();
  await reload();
});
$("readAll").addEventListener("click", async () => {
  await BellStore.markRead(state.list.filter(m => !m.read && inGroup(m)).map(m => m.id));
  await reload();
  await BellStore.updateBadge();
});
for (const btn of document.querySelectorAll(".group")) {
  btn.addEventListener("click", () => {
    state.group = btn.dataset.group;
    for (const b of document.querySelectorAll(".group")) b.setAttribute("aria-pressed", String(b === btn));
    renderList();
  });
}

// ---- 받은 파일 보기 ----
let viewerUrl = null;
async function openFile(id, index) {
  const m = state.list.find(x => x.id === id);
  const f = m && m.a && m.a[index];
  if (!f) return;
  let blob = await BellStore.getFile(id, index);
  if (!blob) {
    toast("파일을 받는 중이에요");
    try {
      blob = await BellBox.takeFile(f);
      await BellStore.putFile(id, index, blob);
      await BellBox.dropFile(f); // 휴대폰에 저장한 뒤에만 서버 사본을 지운다
    } catch {
      toast("파일을 못 받았어요. 7일이 지났거나 인터넷이 끊겼어요.");
      return;
    }
  }
  viewerUrl = URL.createObjectURL(blob);
  $("viewerTitle").textContent = f.n;
  $("viewerSave").href = viewerUrl;
  $("viewerSave").download = f.n;
  const body = $("viewerBody");
  const type = f.ty || blob.type;
  if (type.startsWith("image/")) {
    const img = document.createElement("img");
    img.src = viewerUrl;
    img.alt = f.n;
    body.replaceChildren(img);
  } else if (type === "application/pdf" || type === "text/html") {
    const frame = document.createElement("iframe");
    frame.title = f.n;
    if (type === "text/html") frame.sandbox = ""; // 노트북이 만든 페이지라도 여기서는 스크립트를 돌리지 않는다
    frame.src = viewerUrl;
    body.replaceChildren(frame);
  } else if (type.startsWith("text/") || type === "application/json") {
    const pre = document.createElement("pre");
    pre.textContent = await blob.text();
    body.replaceChildren(pre);
  } else {
    const p = document.createElement("p");
    p.className = "viewer-note";
    p.textContent = "이 휴대폰에서 바로 볼 수 없는 파일이에요. 내려받기로 저장해 주세요.";
    body.replaceChildren(p);
  }
  $("viewer").showModal();
}
$("viewerClose").addEventListener("click", () => $("viewer").close());
$("viewer").addEventListener("close", () => {
  $("viewerBody").replaceChildren();
  if (viewerUrl) URL.revokeObjectURL(viewerUrl);
  viewerUrl = null;
});

// ---- 허락, 질문에 답하기 ----
async function answer(id, allow, node) {
  const m = state.list.find(x => x.id === id);
  if (!m || !m.ask) return;
  const order = { type: "answer", req: m.ask.id, allow };
  if (m.ask.questions && allow) {
    order.answers = {};
    for (const box of node.querySelectorAll(".question")) {
      const picked = [...box.querySelectorAll('.option[aria-pressed="true"]')].map(o => o.dataset.label);
      if (!picked.length) { toast("고를 것을 먼저 골라 주세요"); return; }
      order.answers[m.ask.questions[box.dataset.q].question] = picked.join(", ");
    }
  }
  try {
    await BellBox.sendOrder(order);
  } catch {
    toast("못 보냈어요. 인터넷을 확인해 주세요.");
    return;
  }
  const done = m.ask.questions ? (allow ? "답을 보냈어요: " + Object.values(order.answers).join(", ") : "답하지 않았어요")
    : allow ? "허락했어요" : "거절했어요";
  await BellStore.patch(id, { done });
  await reload();
}

$("thread").addEventListener("click", e => {
  const node = e.target.closest(".entry");
  if (!node) return;
  const fileBtn = e.target.closest("[data-file]");
  if (fileBtn) return openFile(node.dataset.id, Number(fileBtn.dataset.file));
  const opt = e.target.closest(".option");
  if (opt) {
    const box = opt.closest(".question");
    if (!box.dataset.multi) for (const o of box.querySelectorAll(".option")) o.setAttribute("aria-pressed", "false");
    opt.setAttribute("aria-pressed", String(opt.getAttribute("aria-pressed") !== "true"));
    return;
  }
  const ans = e.target.closest("[data-answer]");
  if (ans) answer(node.dataset.id, ans.dataset.answer === "allow", node);
});

// ---- 노트북 상태 ----
async function refreshBeat() {
  if (!state.hasKey) return;
  state.beat = await BellBox.beat().catch(() => state.beat);
  renderLaptop();
}

function laptopLine() {
  const b = state.beat;
  if (!b) return "노트북 상태를 아직 몰라요. 보내 두면 노트북이 켜질 때 시작해요.";
  if (Date.now() - b.at > LAPTOP_AWAY_MS) return `노트북이 꺼져 있거나 잠들었어요(마지막 ${when(b.at)}). 켜지면 시작해요.`;
  if (b.busy) return `노트북 Claude가 일하는 중이에요${b.now ? ": " + b.now : ""}${b.queue ? `, 기다리는 일 ${b.queue}개` : ""}`;
  return "노트북이 기다리고 있어요.";
}

function renderLaptop() {
  const line = laptopLine();
  $("replyState").textContent = line;
  $("composeState").textContent = line;
  const select = $("composeDir");
  const dirs = (state.beat && state.beat.dirs) || [];
  if (dirs.length && select.options.length !== dirs.length) {
    const keep = select.value || saved.get("dir");
    select.replaceChildren(...dirs.map(d => {
      const o = document.createElement("option");
      o.value = d.path;
      o.textContent = d.name;
      return o;
    }));
    if (dirs.some(d => d.path === keep)) select.value = keep;
  }
}

// ---- 일 시키기(새 일, 이어서) ----
const pending = { compose: [], reply: [] };

function renderChips(which) {
  const list = $(which + "Chips");
  list.replaceChildren(...pending[which].map((f, i) => {
    const li = document.createElement("li");
    li.className = "chip";
    const name = document.createElement("span");
    name.textContent = `${f.name} ${size(f.size)}`;
    const x = document.createElement("button");
    x.type = "button";
    x.className = "chip-x";
    x.setAttribute("aria-label", f.name + " 빼기");
    x.textContent = "빼기";
    x.addEventListener("click", () => { pending[which].splice(i, 1); renderChips(which); });
    li.append(name, x);
    return li;
  }));
}

for (const which of ["compose", "reply"]) {
  $(which + "Files").addEventListener("change", e => {
    for (const f of e.target.files) {
      if (f.size > BellBox.MAX_FILE_BYTES) { toast(`${f.name}은 10MB가 넘어요`); continue; }
      if (pending[which].length >= MAX_FILES) { toast(`파일은 ${MAX_FILES}개까지예요`); break; }
      pending[which].push(f);
    }
    e.target.value = "";
    renderChips(which);
  });
}

// thread: 이 말을 붙일 대화 묶음(s). 새 일이면 "". place: 화면에 보일 폴더 이름
async function sendTask(text, folder, thread, files, place) {
  text = text.trim();
  if (!text) { toast("시킬 말을 써 주세요"); return false; }
  let id;
  try {
    const attached = [];
    for (const f of files) attached.push(await BellBox.putFile(f));
    const head = thread ? sessionOf(state.list.filter(x => x.s === thread).sort((a, b) => a.at - b.at)).resume : "";
    const resume = head && !head.startsWith("o-") ? head : ""; // "o-"는 화면에서만 쓰는 대화 묶음 이름
    id = await BellBox.sendOrder({ type: "task", text, dir: folder, resume, files: attached });
  } catch {
    toast("못 보냈어요. 인터넷을 확인해 주세요.");
    return false;
  }
  await BellStore.add({
    id: "me-" + id, at: Date.now(), k: "me", t: firstLine(text).slice(0, 80), f: text, s: thread || undefined,
    dir: folder, w: place || undefined, st: "sent", read: true, a: files.map(f => ({ n: f.name, ty: f.type, sz: f.size })),
  });
  watchOrder(id);
  await reload();
  return true;
}

// 보낸 일이 통로에서 사라지면 노트북이 가져간 것
function watchOrder(id) {
  const timer = setInterval(async () => {
    if (document.hidden) return;
    const m = await BellStore.get("me-" + id);
    if (!m || m.st !== "sent") return clearInterval(timer);
    if (!(await BellBox.orderWaiting(id).catch(() => true))) {
      clearInterval(timer);
      // 그사이 답이나 질문이 먼저 와서 상태가 바뀌었으면 그대로 둔다
      if ((await BellStore.get("me-" + id))?.st === "sent") await BellStore.patch("me-" + id, { st: "got" });
      reload();
    }
  }, ORDER_POLL_MS);
}

$("newTask").addEventListener("click", () => {
  $("compose").showModal();
  refreshBeat();
});
$("composeSend").addEventListener("click", async () => {
  $("composeSend").disabled = true;
  const folder = $("composeDir").value;
  const place = $("composeDir").selectedOptions[0]?.textContent || "";
  const ok = await sendTask($("composeText").value, folder, "", pending.compose, place);
  $("composeSend").disabled = false;
  if (!ok) return;
  saved.set("dir", folder);
  $("composeText").value = "";
  pending.compose = [];
  renderChips("compose");
  $("compose").close();
  toast("노트북에 보냈어요");
  const mine = state.list.find(x => x.k === "me");
  if (mine) openItem(mine.id);
});
$("reply").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("reply").querySelector('[type="submit"]');
  btn.disabled = true;
  const ok = await sendTask($("replyText").value, $("reply").dataset.dir, $("reply").dataset.session, pending.reply, $("reply").dataset.place);
  btn.disabled = false;
  if (!ok) return;
  $("replyText").value = "";
  pending.reply = [];
  renderChips("reply");
});

// ---- 알림 켜기와 노트북 연결 ----
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const canPush = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const mySub = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;
const deviceName = () => /iphone/i.test(navigator.userAgent) ? "아이폰" : /ipad/i.test(navigator.userAgent) ? "아이패드"
  : /android/i.test(navigator.userAgent) ? "안드로이드" : "컴퓨터 브라우저";
const saved = {
  get: k => { try { return localStorage.getItem(SAVED[k]); } catch { return null; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(SAVED[k]) : localStorage.setItem(SAVED[k], v); } catch { /* 저장 못 하는 창 */ } },
};
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => CODE_LETTERS[b % CODE_LETTERS.length]).join("");
const showCode = code => `${code.slice(0, 4)}-${code.slice(4)}`;
let pairTimer = null;

// 지금 어느 단계인지: install, unsupported, denied, enable, pair, 또는 null(다 됨)
async function setupStep() {
  if (!canPush) return isIOS && !standalone ? "install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  const sub = Notification.permission === "granted" ? await mySub().catch(() => null) : null;
  if (!sub) return "enable";
  if (saved.get("paired") && saved.get("endpoint") === sub.endpoint) return null;
  return "pair";
}

async function renderSetup() {
  const step = await setupStep();
  $("setup").hidden = !step;
  for (const el of document.querySelectorAll(".step")) el.hidden = el.dataset.step !== step;
  clearInterval(pairTimer);
  if (step === "pair") await startPairing();
  renderSettings(step);
}

// 구독 정보를 연결 코드 칸에 올리고, 노트북이 읽어 가서 칸이 지워질 때까지 기다린다
async function startPairing() {
  const sub = await mySub();
  let code = saved.get("code");
  if (!code || saved.get("endpoint") !== sub.endpoint) {
    code = await uploadSub(sub);
    if (!code) return;
  }
  $("code").textContent = showCode(code);
  $("codeInline").textContent = showCode(code);
  $("pairState").textContent = "노트북을 기다리는 중";
  pairTimer = setInterval(() => checkPaired(code), PAIR_POLL_MS);
}

async function uploadSub(sub) {
  const body = { fields: { sub: { stringValue: JSON.stringify(sub) }, device: { stringValue: deviceName() } } };
  for (let tries = 0; tries < 3; tries++) {
    const code = newCode();
    const r = await fetch(`${PAIR_URL}?documentId=${code}&key=${FIREBASE_KEY}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    }).catch(() => null);
    if (r && r.ok) {
      saved.set("code", code);
      saved.set("endpoint", sub.endpoint);
      saved.set("paired", null);
      return code;
    }
    if (r && r.status !== 409) break; // 409 = 같은 코드가 이미 있음. 새 코드로 다시
  }
  $("pairState").textContent = "코드를 못 만들었어요. 인터넷을 확인하고 앱을 다시 열어 주세요.";
  return null;
}

async function checkPaired(code) {
  if (document.hidden) return;
  const r = await fetch(`${PAIR_URL}/${code}?key=${FIREBASE_KEY}`).catch(() => null);
  if (r && r.status === 404) markPaired();
}

function markPaired() {
  clearInterval(pairTimer);
  saved.set("paired", "1");
  saved.set("code", null);
  toast("노트북과 연결됐어요");
  renderSetup();
}

async function enablePush() {
  $("enable").disabled = true;
  try {
    if (await Notification.requestPermission() !== "granted") return;
    const reg = await navigator.serviceWorker.ready;
    await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: BellBox.unb64u(VAPID) });
  } catch {
    toast("알림을 못 켰어요. 잠시 뒤 다시 눌러 주세요.");
  } finally {
    $("enable").disabled = false;
    renderSetup();
  }
}
$("enable").addEventListener("click", enablePush);

// ---- 설정 ----
function renderSettings(step) {
  const on = step === null || step === "pair";
  const sw = $("pushSwitch");
  sw.setAttribute("aria-checked", String(on));
  sw.disabled = step === "install" || step === "unsupported" || step === "denied";
  $("pushNote").textContent = { install: "홈 화면에 추가한 앱에서 켤 수 있어요", unsupported: "이 브라우저는 알림이 안 돼요",
    denied: "기기 설정에서 막혀 있어요" }[step] || (on ? "켜져 있어요" : "꺼져 있어요");
  $("pairNote").textContent = step === null ? "연결돼 있어요" : step === "pair" ? `코드 ${showCode(saved.get("code") || "")}를 기다리는 중` : "알림을 켜면 연결할 수 있어요";
  $("repair").disabled = !on;
  $("keyNote").textContent = state.hasKey ? "있어요. 긴 답, 파일, 일 시키기가 이 열쇠로 잠겨요"
    : "없어요. 노트북 Claude에게 \"알림함 열쇠 다시 보내 줘\"라고 해 주세요";
}

$("settingsOpen").addEventListener("click", () => $("settings").showModal());
$("settingsClose").addEventListener("click", () => $("settings").close());
$("settings").addEventListener("click", e => { if (e.target === $("settings")) $("settings").close(); });
$("pushSwitch").addEventListener("click", async () => {
  if ($("pushSwitch").getAttribute("aria-checked") === "true") {
    const sub = await mySub().catch(() => null);
    if (sub) await sub.unsubscribe(); // 노트북은 다음에 보낼 때 410을 받고 이 휴대폰을 목록에서 뺀다
    saved.set("paired", null);
    toast("알림을 껐어요");
    renderSetup();
  } else {
    $("settings").close();
    enablePush();
  }
});
$("repair").addEventListener("click", () => {
  saved.set("paired", null);
  saved.set("code", null);
  $("settings").close();
  renderSetup();
});
let clearArmed = false;
$("clearAll").addEventListener("click", async () => {
  if (!clearArmed) {
    clearArmed = true;
    $("clearAll").textContent = "한 번 더 누르면 지워요";
    setTimeout(() => { clearArmed = false; $("clearAll").textContent = "모두 지우기"; }, 4000);
    return;
  }
  clearArmed = false;
  $("clearAll").textContent = "모두 지우기";
  await BellStore.clear();
  await BellStore.updateBadge();
  await reload();
  toast("모두 지웠어요");
});

// ---- 알림 한 줄 띄우기 ----
let toastTimer = null;
function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
}

// ---- 시작 ----
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {}); // 서비스 워커 파일은 캐시 없이 새로 확인
  navigator.serviceWorker.addEventListener("message", async e => {
    if (e.data?.type === "new") {
      if (e.data.k === "system" && !saved.get("paired")) markPaired();
      await reload();
      fillOpen();
      renderSettings(await setupStep());
    }
    if (e.data?.type === "open" && e.data.id) openItem(e.data.id);
  });
}
document.addEventListener("visibilitychange", async () => {
  if (document.hidden) return;
  await reload();
  BellStore.updateBadge();
  fillOpen();
});
setInterval(() => { if (!document.hidden) renderList(); }, 60000); // '5분 전' 같은 말을 새로
// 일 시키는 칸이 열려 있는 동안 노트북 상태를 새로
setInterval(() => { if (!document.hidden && ($("compose").open || !$("reply").hidden)) refreshBeat(); }, BEAT_POLL_MS);

(async () => {
  await reload();
  await renderSetup();
  for (const m of state.list.filter(x => x.k === "me" && x.st === "sent")) watchOrder(m.id.slice(3));
  const asked = new URLSearchParams(location.search).get("m");
  if (asked) {
    // 알림을 눌러 열었을 때도 '목록'으로 돌아갈 자리가 있게 목록 상태를 먼저 깔아 둔다
    history.replaceState({}, "", location.pathname);
    if (state.list.some(m => m.id === asked)) openItem(asked);
  }
  BellStore.updateBadge();
})();
