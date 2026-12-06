// 알림함 화면. 알림은 sw.js가 받아 store.js(휴대폰 안)에 쌓고, 이 화면은 그걸 읽어 보여 준다.
// 처음 한 번: 알림 켜기, 구독 정보를 Firestore bell/{연결 코드}에 올림, 노트북(bell.py pair)이 읽고 지움.

// 노트북 bell.py의 서명 공개키(python bell.py key). 바꾸면 휴대폰마다 다시 연결해야 한다
const VAPID = "BAda1PYtxjeJQH9okuUWKIfee65UUGmAZzvRSKAVrip8Wm4zKgjz34OwqDw_CiMG_Ht5ZC-ALCQ04LPYLgIjw0Y";
const PAIR_URL = "https://firestore.googleapis.com/v1/projects/changupsil-board/databases/(default)/documents/bell";
const FIREBASE_KEY = "AIzaSyAIAE7UPt3jRirq331QOqhhRwoyiF9spGM"; // 게시판과 같은 공개 웹 키. 허락은 규칙이 정한다
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 I, O, 0, 1 뺌(규칙과 같음)
const PAIR_POLL_MS = 4000;
const SAVED = { code: "bell-code", endpoint: "bell-endpoint", paired: "bell-paired" };
const DAY_MS = 86400000;

const $ = id => document.getElementById(id);
const app = $("app");
const state = { list: [], group: "all", openId: null, removeArmed: false };

// ---- 시각을 말로 ----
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

// ---- 목록 ----
const inGroup = m => state.group === "all" || BellStore.kindOf(m.k).group === state.group;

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
}

function row(m) {
  const li = document.createElement("li");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "row" + (m.read ? "" : " unread") + (m.id === state.openId ? " selected" : "");
  btn.dataset.id = m.id;
  const kind = BellStore.kindOf(m.k);
  btn.innerHTML = `
    <span class="dot" aria-hidden="true"></span>
    <span class="row-main"><span class="row-title"></span><span class="row-text"></span></span>
    <span class="row-meta"><span class="row-time num"></span><span class="row-kind"></span></span>`;
  btn.querySelector(".row-title").textContent = m.t || kind.name;
  btn.querySelector(".row-text").textContent = m.b || "";
  btn.querySelector(".row-time").textContent = when(m.at);
  const kindEl = btn.querySelector(".row-kind");
  kindEl.textContent = kind.name;
  if (m.k === "ask") kindEl.classList.add("waiting");
  btn.setAttribute("aria-label", `${m.read ? "" : "안 읽음, "}${kind.name}, ${m.t || ""}, ${when(m.at)}`);
  li.append(btn);
  return li;
}

function renderList() {
  const shown = state.list.filter(inGroup);
  $("rows").replaceChildren(...shown.map(row));
  $("empty").hidden = shown.length > 0;
  $("empty").textContent = state.list.length ? "이 묶음엔 알림이 없어요." : "아직 받은 알림이 없어요.";
  renderCounts();
  renderToday();
}

// 오늘 하루 줄: 0시부터 24시까지 알림이 온 자리에 점. Claude 알림만 파란 점
function renderToday() {
  const today = startOfDay(new Date());
  const items = state.list.filter(m => m.at >= today && inGroup(m));
  $("todayCount").textContent = `${items.length}개`;
  const svg = $("strip");
  const W = 360, MID = 20;
  const parts = [`<line class="track" x1="0" y1="${MID}" x2="${W}" y2="${MID}"/>`];
  const nowX = ((Date.now() - today) / DAY_MS) * W;
  parts.push(`<line class="now" x1="${nowX}" y1="8" x2="${nowX}" y2="32"/>`);
  for (const m of items.slice().reverse()) {
    const x = Math.max(4, Math.min(W - 4, ((m.at - today) / DAY_MS) * W));
    const cls = BellStore.kindOf(m.k).group === "claude" ? "pt claude" : "pt";
    parts.push(`<circle class="${cls}" cx="${x.toFixed(1)}" cy="${MID}" r="4"/>`);
  }
  svg.innerHTML = parts.join("");
}

async function reload() {
  state.list = await BellStore.all();
  renderList();
  if (state.openId) renderItem();
}

// ---- 알림 하나 열기 ----
function renderItem() {
  const m = state.list.find(x => x.id === state.openId);
  $("itemBody").hidden = !m;
  $("itemNone").hidden = !!m;
  $("remove").hidden = !m;
  if (!m) return;
  const kind = BellStore.kindOf(m.k);
  $("itemKind").textContent = kind.name;
  $("itemTitle").textContent = m.t || kind.name;
  $("itemTime").textContent = fullWhen(m.at);
  const text = $("itemText");
  text.replaceChildren(...String(m.f || m.b || "").split(/\n{2,}/).map(par => {
    const p = document.createElement("p");
    p.textContent = par;
    return p;
  }));
  const link = $("itemLink");
  link.hidden = !/^https?:\/\//.test(m.u || "");
  if (!link.hidden) link.href = m.u;
}

async function openItem(id, push = true) {
  state.removeArmed = false;
  $("remove").textContent = "지우기";
  state.openId = id;
  app.dataset.view = "item";
  if (push && history.state?.open !== id) history.pushState({ open: id }, "", "?m=" + encodeURIComponent(id));
  await BellStore.markRead([id]);
  await reload();
  await BellStore.updateBadge();
  $("item").scrollTop = 0;
  if (matchMedia("(max-width: 760px)").matches) $("back").focus();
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
  await BellStore.remove(state.openId);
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

// ---- 알림 켜기와 노트북 연결 ----
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const canPush = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const mySub = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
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
    await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(VAPID) });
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
  navigator.serviceWorker.register("sw.js").catch(() => {});
  navigator.serviceWorker.addEventListener("message", e => {
    if (e.data?.type === "new") {
      if (e.data.k === "system" && !saved.get("paired")) markPaired();
      reload();
    }
    if (e.data?.type === "open" && e.data.id) openItem(e.data.id);
  });
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) { reload(); BellStore.updateBadge(); } });
setInterval(() => { if (!document.hidden) renderList(); }, 60000); // '5분 전' 같은 말을 새로

(async () => {
  await reload();
  await renderSetup();
  const asked = new URLSearchParams(location.search).get("m");
  if (asked) {
    // 알림을 눌러 열었을 때도 '목록'으로 돌아갈 자리가 있게 목록 상태를 먼저 깔아 둔다
    history.replaceState({}, "", location.pathname);
    if (state.list.some(m => m.id === asked)) openItem(asked);
  }
  BellStore.updateBadge();
})();
