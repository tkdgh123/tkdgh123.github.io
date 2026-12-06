// 알림함 화면. 알림은 sw.js가 받아 store.js(휴대폰 안)에 쌓고, 이 화면은 그걸 읽어 보여 준다.
// 처음 한 번: 알림 켜기, 구독 정보를 Firestore bell/{연결 코드}에 올림, 노트북(bell.py pair)이 읽고 지움.
// 연결되면 노트북이 잠금 열쇠를 푸시로 보내 온다. 그 뒤로 긴 답, 파일, 일 시키기, 노트북 상태는 box.js의 잠근 상자로 오간다.
//
// 목록은 세 칸이다. 지금 볼 것(답을 기다리는 허락, 질문, 곧 닥칠 마감), Claude 대화(대화마다 한 줄), 학교와 생활.
// 맨 위 한 문장(h1)이 "지금 내가 할 일이 있나"에 먼저 답한다.

// 노트북 bell.py의 서명 공개키(python bell.py key). 바꾸면 휴대폰마다 다시 연결해야 한다
const VAPID = "BAda1PYtxjeJQH9okuUWKIfee65UUGmAZzvRSKAVrip8Wm4zKgjz34OwqDw_CiMG_Ht5ZC-ALCQ04LPYLgIjw0Y";
const PAIR_URL = "https://firestore.googleapis.com/v1/projects/changupsil-board/databases/(default)/documents/bell";
const FIREBASE_KEY = "AIzaSyAIAE7UPt3jRirq331QOqhhRwoyiF9spGM"; // 게시판과 같은 공개 웹 키. 허락은 규칙이 정한다
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 I, O, 0, 1 뺌(규칙과 같음)
const PAIR_POLL_MS = 4000;
const ORDER_POLL_MS = 4000;      // 보낸 일을 노트북이 가져갔는지 보는 간격
const LAPTOP_AWAY_MS = 100000;   // 노트북 상태가 이보다 오래되면 꺼진 것으로 본다(노트북은 30초마다 쓴다)
const BEAT_POLL_MS = 20000;      // 화면이 보이는 동안 노트북 상태를 다시 읽는 간격
const ASK_OPEN_MS = 10 * 60000;  // 노트북 심부름꾼은 10분 동안 답이 없으면 거절한다(bell_agent.py ASK_TIMEOUT_SECONDS)
const WAIT_OPEN_MS = 30 * 60000; // 노트북 화면에서 기다리는 허락은 30분 지나면 '지금 볼 것'에서 뺀다
const DEADLINE_SOON_MS = 48 * 3600000; // 이 안에 닥치는 마감만 '지금 볼 것'에 올린다
const UNDO_MS = 5000;            // 밀어서 지운 뒤 되돌릴 수 있는 시간
const SWIPE_PX = 88;             // 이만큼 밀면 읽음, 지우기
const CLAUDE_ROWS = 5;           // 접힌 목록에 보일 줄 수
const OTHER_ROWS = 6;
const MAX_FILES = 3;
const SAVED = { code: "bell-code", endpoint: "bell-endpoint", paired: "bell-paired", dir: "bell-dir", taken: "bell-taken", swiped: "bell-swiped" };
const DAY_MS = 86400000;

const $ = id => document.getElementById(id);
const app = $("app");
const state = {
  list: [], openId: null, removeArmed: false, hasKey: false, beat: null, query: "",
  more: { claude: false, other: false }, hidden: new Set(), // hidden: 밀어서 지웠고 되돌리기를 기다리는 알림
};

// ---- 시각과 크기를 말로 ----
const pad = n => String(n).padStart(2, "0");
const clock = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const WEEK = "일월화수목금토";
function when(at) {
  const d = new Date(at), ago = Date.now() - at;
  if (ago < 60000) return "방금";
  if (ago < 3600000) return `${Math.floor(ago / 60000)}분 전`;
  const today = startOfDay(new Date());
  if (at >= today) return clock(d);
  if (at >= today - DAY_MS) return `어제 ${clock(d)}`;
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}
const fullWhen = at => {
  const d = new Date(at);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]}) ${clock(d)}`;
};
// 마감까지 남은 시간: "3시간 12분", "45분"
function left(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return `${m}분`;
  const h = Math.floor(m / 60);
  if (h < 24) return m % 60 ? `${h}시간 ${m % 60}분` : `${h}시간`;
  return `${Math.floor(h / 24)}일 ${h % 24}시간`;
}
// 마감 시각을 말로: "오늘 23:59", "내일 09:00", "12월 9일 (수) 23:59"
function dueWhen(at) {
  const d = new Date(at), today = startOfDay(new Date());
  if (at >= today && at < today + DAY_MS) return `오늘 ${clock(d)}`;
  if (at >= today + DAY_MS && at < today + 2 * DAY_MS) return `내일 ${clock(d)}`;
  return fullWhen(at);
}
const size = n => n >= 1e6 ? `${(n / 1e6).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1e3))}KB`;
const firstLine = text => (String(text).split("\n").find(l => l.trim()) || "").trim();

// 내가 시킨 일이 지금 어디까지 갔는지
const ME_STATE = { sent: "보냈어요. 노트북이 가져가면 바뀌어요", got: "노트북이 받았어요", asking: "Claude가 물어봐요", done: "답이 왔어요" };

// ---- 세션 구별: 같은 Claude 대화(s)는 같은 색, 같은 이름 ----
// 이름(n)과 폴더(w)는 노트북이 보낸다(/rename으로 붙인 이름, 없으면 그 대화 첫 말). 없으면 대화 첫 알림 제목
const SESSION_COLORS = 8; // style.css --session-0 ~ --session-7
function sessionColor(s) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % SESSION_COLORS;
}
const NAME_CHARS = 30; // 노트북 훅과 같은 길이
const cutName = t => (t && t.length > NAME_CHARS ? t.slice(0, NAME_CHARS - 1).trimEnd() + "…" : t);
function sessionOf(thread) {
  const latest = thread.slice().reverse();
  return {
    name: latest.map(x => x.n).find(Boolean) || cutName(thread[0].t) || "Claude",
    place: latest.map(x => x.w).find(Boolean) || "",
    // 이어서 시킬 번호: 가장 최근 알림이 온 대화. 노트북이 새 갈래로 이어 갔으면 그 갈래(rs)
    resume: latest.filter(x => x.k !== "me").map(x => x.rs || x.s).find(Boolean) || thread[0].s || "",
  };
}
const toneOf = s => `var(--session-${sessionColor(s)})`;
const initialOf = name => (Array.from(String(name).replace(/^[^\p{L}\p{N}]+/u, ""))[0] || "C").toUpperCase();

// ---- 목록 나누기 ----
const shown = () => state.list.filter(m => !state.hidden.has(m.id));
const isClaude = m => BellStore.kindOf(m.k).group === "claude";
const threadKey = m => m.s || m.id;
const threadOf = m => m.s ? shown().filter(x => x.s === m.s).sort((a, b) => a.at - b.at) : [m];

// Claude 대화마다 한 줄: 가장 최근 알림 순
function threads(list) {
  const map = new Map();
  for (const m of list) {
    if (!isClaude(m)) continue;
    const key = threadKey(m);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(m);
  }
  return [...map.values()].map(msgs => {
    msgs.sort((a, b) => a.at - b.at);
    const latest = msgs[msgs.length - 1];
    return { key: threadKey(latest), msgs, latest, unread: msgs.filter(x => !x.read).length, session: latest.s ? sessionOf(msgs) : null };
  }).sort((a, b) => b.latest.at - a.latest.at);
}

// 아직 답을 기다리는 허락, 질문인지: "ask"(휴대폰에서 답할 수 있음), "wait"(노트북 화면에서 기다림), 아니면 ""
function openAsk(m, list) {
  if (m.k !== "ask" || m.done) return "";
  if (m.s && list.some(x => x.s === m.s && x.at > m.at && x.k !== "me")) return ""; // 그 뒤로 Claude가 다시 말했으면 지난 일
  const age = Date.now() - m.at;
  if (m.ask) return age < ASK_OPEN_MS ? "ask" : "";
  return !m.r && age < WAIT_OPEN_MS ? "wait" : "";
}

// 지금 볼 것: 휴대폰에서 답할 수 있는 허락, 질문 / 노트북 화면에서 기다리는 허락 / 48시간 안 마감
function needs() {
  const now = Date.now(), list = shown(), out = [];
  for (const m of list) {
    const type = openAsk(m, list);
    if (type) out.push({ type, m, at: m.at });
  }
  // 마감은 가장 최근 LMS 알림의 목록만 믿는다(제출하면 다음 알림에서 빠진다)
  const lms = list.find(m => m.k === "lms" && Array.isArray(m.dl));
  for (const [due, title, course] of lms ? lms.dl : []) {
    if (due > now && due - now < DEADLINE_SOON_MS) out.push({ type: "due", m: lms, due, title, course, at: due });
  }
  return out.sort((a, b) => (a.type === "due") - (b.type === "due") || (a.type === "due" ? a.due - b.due : b.at - a.at));
}

// 맨 위 한 문장
function headline(need, unread) {
  const asks = need.filter(n => n.type === "ask"), waits = need.filter(n => n.type === "wait");
  const dues = need.filter(n => n.type === "due");
  if (asks.length) return asks.some(n => n.m.ask.questions) ? "Claude 질문에 답해 주세요." : "허락할지 골라 주세요.";
  if (waits.length) return "Claude가 노트북에서 답을 기다려요.";
  if (dues.length && dues[0].due - Date.now() < DAY_MS) return `${left(dues[0].due - Date.now())} 뒤에 마감이 있어요.`;
  if (unread) return `새 알림 ${unread}개가 왔어요.`;
  if (dues.length) return `이틀 안에 마감이 ${dues.length}개 있어요.`;
  return state.list.length ? "새로 온 알림은 없어요." : "아직 받은 알림이 없어요.";
}

// ---- 줄 만들기 ----
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// 밀 수 있는 줄: 뒤에 '읽음', '지우기' 글자가 깔려 있다
function swipeItem(btn) {
  const li = el("li", "swipe");
  li.append(el("span", "swipe-under read", "읽음"), el("span", "swipe-under del", "지우기"), btn);
  return li;
}

function threadRow(t) {
  const btn = el("button", "row" + (t.unread ? " unread" : ""));
  btn.type = "button";
  btn.dataset.id = t.latest.id;
  if (state.openId && t.msgs.some(x => x.id === state.openId)) btn.classList.add("selected");
  const name = t.session ? t.session.name : t.latest.t || "Claude";
  const waiting = !!openAsk(t.latest, t.msgs);
  const expired = t.latest.k === "ask" && t.latest.ask && !t.latest.done && !waiting; // 10분 답이 없어 노트북이 거절함
  const line = t.latest.k === "me" ? ME_STATE[t.latest.st] || "" : t.latest.done || (expired ? "답이 없어 거절됐어요" : t.latest.b || "");
  const avatar = el("span", "avatar", initialOf(name));
  avatar.setAttribute("aria-hidden", "true");
  if (t.latest.s) avatar.style.setProperty("--tone", toneOf(t.latest.s));
  const main = el("span", "row-main");
  const top = el("span", "row-top");
  top.append(el("span", "row-title", name), el("span", "row-time num", when(t.latest.at)));
  const bottom = el("span", "row-bottom");
  bottom.append(el("span", "row-text", line));
  if (waiting) bottom.append(el("span", "pill warn", "기다려요"));
  else if (t.unread > 1) bottom.append(el("span", "count num", String(t.unread)));
  else if (t.session && t.session.place) bottom.append(el("span", "row-kind", t.session.place));
  main.append(top, bottom);
  btn.append(avatar, main);
  btn.setAttribute("aria-label", `${t.unread ? `안 읽음 ${t.unread}개, ` : ""}대화 ${name}${t.session && t.session.place ? ", " + t.session.place : ""}, ${line}, ${when(t.latest.at)}`);
  return swipeItem(btn);
}

function otherRow(m) {
  const kind = BellStore.kindOf(m.k);
  const btn = el("button", "row plain" + (m.read ? "" : " unread"));
  btn.type = "button";
  btn.dataset.id = m.id;
  if (state.openId === m.id) btn.classList.add("selected");
  const main = el("span", "row-main");
  const top = el("span", "row-top");
  top.append(el("span", "row-title", m.t || kind.name), el("span", "row-time num", when(m.at)));
  const bottom = el("span", "row-bottom");
  bottom.append(el("span", "row-text", m.b || ""), el("span", "row-kind", m.quiet ? `${kind.name}, 조용히` : kind.name));
  main.append(top, bottom);
  btn.append(main);
  btn.setAttribute("aria-label", `${m.read ? "" : "안 읽음, "}${kind.name}, ${m.t || ""}, ${m.b || ""}, ${when(m.at)}`);
  return swipeItem(btn);
}

function needRow(n) {
  const li = el("li", "need need-" + n.type);
  if (n.type === "due") {
    const urgent = n.due - Date.now() < 6 * 3600000;
    const head = el("p", "need-top");
    head.append(el("span", "need-title", n.title), el("span", "need-left num" + (urgent ? " urgent" : ""), left(n.due - Date.now()) + " 남음"));
    const sub = el("p", "need-sub need-line");
    sub.append(el("span", null, [n.course, dueWhen(n.due) + " 마감"].filter(Boolean).join(", ")));
    if (/^https?:\/\//.test(n.m.u || "")) {
      const a = el("a", "text-btn small", "LMS 열기");
      a.href = n.m.u; a.target = "_blank"; a.rel = "noopener";
      sub.append(a);
    }
    li.append(head, sub);
    return li;
  }
  const m = n.m;
  const thread = m.s ? threadOf(m) : [m];
  const name = m.s ? sessionOf(thread).name : m.t || "Claude";
  const head = el("p", "need-top");
  head.append(el("span", "need-title", name), el("span", "need-left num", when(m.at)));
  li.append(head);
  if (n.type === "ask") {
    const qs = m.ask.questions;
    li.append(el("p", "need-sub", qs ? qs[0].question : (m.b || "허락할까요?")));
    if (m.ask.detail && !qs) li.append(el("pre", "need-detail", m.ask.detail));
    const actions = el("div", "need-actions");
    if (qs) {
      const go = el("button", "primary small", "답하러 가기");
      go.type = "button"; go.dataset.open = m.id;
      actions.append(go);
    } else {
      const no = el("button", "ghost small danger", "거절");
      no.type = "button"; no.dataset.quick = "deny"; no.dataset.id = m.id;
      const yes = el("button", "primary small", "허락");
      yes.type = "button"; yes.dataset.quick = "allow"; yes.dataset.id = m.id;
      actions.append(no, yes);
    }
    li.append(actions);
  } else {
    li.append(el("p", "need-sub", m.b || "노트북 화면에서 기다려요."));
    const actions = el("div", "need-actions");
    const a = el("a", "ghost small", "Claude 앱 열기");
    a.href = "https://claude.ai/code"; a.target = "_blank"; a.rel = "noopener";
    const open = el("button", "text-btn small", "알림 열기");
    open.type = "button"; open.dataset.open = m.id;
    actions.append(a, open);
    li.append(actions);
  }
  return li;
}

// ---- 그리기 ----
function renderList() {
  const list = shown();
  const need = needs();
  const unread = list.filter(m => !m.read).length;
  $("greetTitle").textContent = headline(need, unread);
  $("greetSub").textContent = greetSub();
  renderToday(list);

  const q = state.query.trim().toLowerCase();
  $("results").hidden = !q;
  $("sections").hidden = !!q;
  document.querySelector(".greet").hidden = !!q; // 찾는 동안은 결과가 바로 위에 오게
  if (q) {
    const hit = m => [m.t, m.b, m.f, m.n, m.w].some(v => v && String(v).toLowerCase().includes(q));
    const found = list.filter(hit);
    const ts = threads(found);
    const rows = [...ts.map(t => ({ at: t.latest.at, node: threadRow(t) })),
      ...found.filter(m => !isClaude(m)).map(m => ({ at: m.at, node: otherRow(m) }))].sort((a, b) => b.at - a.at);
    $("resultRows").replaceChildren(...rows.map(r => r.node));
    $("resultsCount").textContent = rows.length ? `${rows.length}개` : "없어요";
    return;
  }

  $("needs").hidden = !need.length;
  $("needRows").replaceChildren(...need.map(needRow));
  $("needsCount").textContent = need.length ? `${need.length}개` : "";

  const ts = threads(list);
  $("claudeBlock").hidden = !ts.length;
  const tShown = state.more.claude ? ts : ts.slice(0, CLAUDE_ROWS);
  $("claudeRows").replaceChildren(...tShown.map(threadRow));
  $("claudeCount").textContent = ts.length ? `${ts.length}개` : "";
  $("claudeMore").hidden = ts.length <= CLAUDE_ROWS;
  $("claudeMore").textContent = state.more.claude ? "접기" : `대화 ${ts.length - CLAUDE_ROWS}개 더 보기`;
  $("readAll").hidden = !list.some(m => !m.read);
  $("swipeHint").hidden = !ts.length || !!saved.get("swiped"); // 한 번 밀어 보면 다시 안 보인다

  const others = list.filter(m => !isClaude(m));
  $("otherBlock").hidden = !others.length;
  const oShown = state.more.other ? others : others.slice(0, OTHER_ROWS);
  $("otherRows").replaceChildren(...oShown.map(otherRow));
  $("otherCount").textContent = others.length ? `${others.length}개` : "";
  $("otherMore").hidden = others.length <= OTHER_ROWS;
  $("otherMore").textContent = state.more.other ? "접기" : `${others.length - OTHER_ROWS}개 더 보기`;

  $("empty").hidden = list.length > 0;
  $("dock").hidden = !state.hasKey;
}

function greetSub() {
  const d = new Date();
  const date = `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일 ${clock(d)}`;
  return state.hasKey ? `${date}. ${laptopLine()}` : date;
}

// 오늘 하루 줄: 0시부터 24시까지 알림이 온 자리에 점. 대화 점은 그 대화 색
function renderToday(list) {
  const today = startOfDay(new Date());
  const items = list.filter(m => m.at >= today && m.k !== "me");
  const W = 360, MID = 10;
  const parts = [`<line class="track" x1="0" y1="${MID}" x2="${W}" y2="${MID}"/>`];
  const nowX = ((Date.now() - today) / DAY_MS) * W;
  parts.push(`<line class="now" x1="${nowX.toFixed(1)}" y1="2" x2="${nowX.toFixed(1)}" y2="18"/>`);
  for (const m of items.slice().reverse()) {
    const x = Math.max(4, Math.min(W - 4, ((m.at - today) / DAY_MS) * W));
    const tone = m.s ? ` style="fill: ${toneOf(m.s)}"` : "";
    parts.push(`<circle class="pt" cx="${x.toFixed(1)}" cy="${MID}" r="3.5"${tone}/>`);
  }
  $("strip").innerHTML = parts.join("");
}

async function reload() {
  state.list = await BellStore.all();
  state.hasKey = await BellBox.hasKeys().catch(() => false);
  renderList();
  if (state.openId) renderItem();
}

// ---- 알림 하나(같은 대화면 대화 전체) 열기 ----
function paragraphs(text) {
  return String(text || "").split(/\n{2,}/).map(par => el("p", null, par));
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

  // LMS 마감: 남은 시간을 센다
  const dls = node.querySelector(".deadlines");
  const upcoming = (Array.isArray(m.dl) ? m.dl : []).filter(([due]) => due > Date.now());
  dls.hidden = !upcoming.length;
  for (const [due, title, course] of upcoming) {
    const li = el("li", "deadline");
    const top = el("p", "need-top");
    top.append(el("span", "need-title", title), el("span", "need-left num" + (due - Date.now() < 6 * 3600000 ? " urgent" : ""), left(due - Date.now()) + " 남음"));
    li.append(top, el("p", "need-sub", [course, dueWhen(due) + " 마감"].filter(Boolean).join(", ")));
    dls.append(li);
  }
  if (upcoming.length) node.querySelector(".entry-text").hidden = true; // 같은 내용을 두 번 보이지 않는다

  const note = node.querySelector(".entry-state");
  if (m.k === "me") { note.hidden = false; note.textContent = ME_STATE[m.st] || ""; }
  if (m.done) { note.hidden = false; note.textContent = m.done; }

  const files = node.querySelector(".files");
  files.hidden = !(m.a && m.a.length);
  (m.a || []).forEach((f, i) => {
    const b = el("button", "file");
    b.type = "button";
    b.dataset.file = i;
    b.disabled = m.k === "me"; // 내가 보낸 파일은 이름만
    b.append(el("span", "file-name", f.n), el("span", "file-size num", size(f.sz)));
    const li = el("li");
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
      const box = el("fieldset", "question");
      box.dataset.q = qi;
      box.dataset.multi = q.multiSelect ? "1" : "";
      box.append(el("legend", null, q.question));
      for (const opt of q.options || []) {
        const o = el("button", "option");
        o.type = "button";
        o.setAttribute("aria-pressed", "false");
        o.dataset.label = opt.label;
        o.append(el("span", "option-label", opt.label), el("span", "option-note", opt.description || ""));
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
  if (m.k === "lms") link.textContent = "LMS 열기";
  return node;
}

function renderItem() {
  const m = shown().find(x => x.id === state.openId);
  $("thread").hidden = !m;
  $("itemNone").hidden = !!m;
  $("remove").hidden = !m;
  $("reply").hidden = true;
  $("threadHead").hidden = true;
  $("openApp").hidden = true;
  if (!m) return;
  const thread = threadOf(m);
  $("threadHead").hidden = false;
  const avatar = $("threadAvatar");
  if (m.s) {
    const session = sessionOf(thread);
    avatar.hidden = false;
    avatar.textContent = initialOf(session.name);
    avatar.style.setProperty("--tone", toneOf(m.s));
    $("itemTitle").textContent = session.name;
    $("threadPlace").textContent = [session.place, `알림 ${thread.filter(x => x.k !== "me").length}개`].filter(Boolean).join(", ");
    $("openApp").hidden = !isClaude(m) || m.s.startsWith("o-");
  } else {
    avatar.hidden = true;
    $("itemTitle").textContent = BellStore.kindOf(m.k).name;
    $("threadPlace").textContent = fullWhen(m.at);
  }
  // 다시 그려도 질문에서 고르던 것은 그대로 둔다(새 알림이 오는 중에 고르고 있을 수 있다)
  const picked = new Set([...$("thread").querySelectorAll('.option[aria-pressed="true"]')].map(o =>
    `${o.closest(".entry").dataset.id}|${o.closest(".question").dataset.q}|${o.dataset.label}`));
  const inThread = thread.some(x => x.k === "me");
  $("thread").replaceChildren(...thread.map(x => entry(x, inThread)));
  $("thread").classList.toggle("single", !m.s); // 알림 하나면 종류와 시각은 머리에 이미 있다
  for (const t of $("thread").querySelectorAll(".entry-title")) if (t.textContent === $("itemTitle").textContent) t.hidden = true;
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
  if (matchMedia("(max-width: 899px)").matches) $("back").focus();
  await fillOpen();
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
  if (btn) btn.focus({ preventScroll: true });
}

// ---- 목록 누르기 ----
let swiped = false; // 밀기가 끝난 직후의 클릭은 열기로 치지 않는다
$("list").addEventListener("click", e => {
  if (swiped) { swiped = false; return; }
  const row = e.target.closest(".row");
  if (row) return openItem(row.dataset.id);
  const quick = e.target.closest("[data-quick]");
  if (quick) return answer(quick.dataset.id, quick.dataset.quick === "allow", null);
  const open = e.target.closest("[data-open]");
  if (open) return openItem(open.dataset.open);
});
$("claudeMore").addEventListener("click", () => { state.more.claude = !state.more.claude; renderList(); });
$("otherMore").addEventListener("click", () => { state.more.other = !state.more.other; renderList(); });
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
  const ids = m ? threadOf(m).map(x => x.id) : [];
  history.state?.open ? history.back() : closeItem();
  removeLater(ids, "지웠어요");
});
$("readAll").addEventListener("click", async () => {
  await BellStore.markRead(state.list.filter(m => !m.read).map(m => m.id));
  await reload();
  await BellStore.updateBadge();
});

// ---- 밀기: 오른쪽으로 읽음(안 읽음), 왼쪽으로 지우기 ----
// 세로로 굴리는 것과 섞이지 않게, 가로로 더 많이 움직였을 때만 민다(.row는 touch-action: pan-y)
let drag = null;
$("list").addEventListener("pointerdown", e => {
  const row = e.target.closest(".swipe .row");
  if (!row || e.button > 0) return;
  drag = { row, li: row.parentElement, x: e.clientX, y: e.clientY, dx: 0, on: false, id: e.pointerId };
});
$("list").addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.on) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
    if (Math.abs(dx) < 10) return;
    drag.on = true;
    drag.row.setPointerCapture(e.pointerId);
    drag.li.classList.add("dragging");
  }
  drag.dx = Math.max(-160, Math.min(160, dx));
  drag.row.style.transform = `translateX(${drag.dx}px)`;
  drag.li.dataset.dir = drag.dx > 0 ? "read" : "del";
  drag.li.classList.toggle("armed", Math.abs(drag.dx) >= SWIPE_PX);
});
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { row, li, dx, on } = drag;
  drag = null;
  if (!on) return;
  swiped = true;
  setTimeout(() => { swiped = false; }, 400);
  li.classList.remove("dragging", "armed");
  row.style.transform = "";
  const m = state.list.find(x => x.id === row.dataset.id);
  if (!m || Math.abs(dx) < SWIPE_PX) return;
  const ids = threadOf(m).map(x => x.id);
  saved.set("swiped", "1");
  if (dx < 0) removeLater(ids, ids.length > 1 ? `대화를 지웠어요(알림 ${ids.length}개)` : "지웠어요");
  else toggleRead(ids);
}
$("list").addEventListener("pointerup", endDrag);
$("list").addEventListener("pointercancel", endDrag);

async function toggleRead(ids) {
  const msgs = state.list.filter(m => ids.includes(m.id));
  const makeUnread = msgs.every(m => m.read);
  if (makeUnread) {
    const latest = msgs.sort((a, b) => b.at - a.at)[0];
    if (latest) await BellStore.patch(latest.id, { read: false });
  } else {
    await BellStore.markRead(ids);
  }
  await reload();
  await BellStore.updateBadge();
  toast(makeUnread ? "안 읽음으로 바꿨어요" : "읽음으로 바꿨어요");
}

// 지운 것은 UNDO_MS 동안 감춰 두었다가 정말 지운다. 그사이 되돌리기를 누르면 그대로 둔다
const removing = new Map(); // 되돌리기를 기다리는 지우기: 타이머 -> 지울 것들
function removeLater(ids, text) {
  for (const id of ids) state.hidden.add(id);
  renderList();
  const run = async () => {
    removing.delete(timer);
    for (const id of ids) { await BellStore.remove(id); state.hidden.delete(id); }
    await reload();
    await BellStore.updateBadge();
  };
  const timer = setTimeout(run, UNDO_MS);
  removing.set(timer, run);
  toast(text, () => {
    clearTimeout(timer);
    removing.delete(timer);
    for (const id of ids) state.hidden.delete(id);
    renderList();
  });
}
// 되돌리기 시간 안에 앱을 닫거나 다른 앱으로 가면 기다리지 않고 지운다(안 그러면 지운 알림이 다시 보인다)
function flushRemoving() {
  for (const [timer, run] of removing) { clearTimeout(timer); run(); }
}
addEventListener("pagehide", flushRemoving);

// ---- 찾기 ----
function openSearch(open) {
  $("search").hidden = !open;
  $("searchOpen").setAttribute("aria-expanded", String(open));
  if (open) $("searchText").focus();
  else { $("searchText").value = ""; state.query = ""; renderList(); }
}
$("searchOpen").addEventListener("click", () => openSearch($("search").hidden));
$("searchClose").addEventListener("click", () => openSearch(false));
$("searchText").addEventListener("input", () => { state.query = $("searchText").value; renderList(); });
$("search").addEventListener("submit", e => { e.preventDefault(); $("searchText").blur(); });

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
    const img = el("img");
    img.src = viewerUrl;
    img.alt = f.n;
    body.replaceChildren(img);
  } else if (type === "application/pdf" || type === "text/html") {
    const frame = el("iframe");
    frame.title = f.n;
    if (type === "text/html") frame.sandbox = ""; // 노트북이 만든 페이지라도 여기서는 스크립트를 돌리지 않는다
    frame.src = viewerUrl;
    body.replaceChildren(frame);
  } else if (type.startsWith("text/") || type === "application/json") {
    body.replaceChildren(el("pre", null, await blob.text()));
  } else {
    body.replaceChildren(el("p", "viewer-note", "이 휴대폰에서 바로 볼 수 없는 파일이에요. 내려받기로 저장해 주세요."));
  }
  $("viewer").showModal();
}
$("viewerClose").addEventListener("click", () => $("viewer").close());
$("viewer").addEventListener("close", () => {
  $("viewerBody").replaceChildren();
  if (viewerUrl) URL.revokeObjectURL(viewerUrl);
  viewerUrl = null;
});

// ---- 허락, 질문에 답하기(대화 안에서, 또는 '지금 볼 것'에서 바로) ----
const answering = new Set(); // 두 번 눌러 같은 답이 두 번 가지 않게
async function answer(id, allow, node) {
  const m = state.list.find(x => x.id === id);
  if (!m || !m.ask || m.done || answering.has(id)) return;
  answering.add(id);
  try { await sendAnswer(m, allow, node); } finally { answering.delete(id); }
}

async function sendAnswer(m, allow, node) {
  const id = m.id;
  // 노트북이 이미 거절하고 넘어간 요청이면(10분, 다시 켜짐) 보내지 않고 알려 준다
  await refreshBeat();
  const b = state.beat;
  if (b && !laptopAway() && b.at > m.at + 5000 && Array.isArray(b.asks) && !b.asks.includes(m.ask.id)) { // 요청 뒤에 쓴 상태로만 판단
    await BellStore.patch(id, { done: "요청이 끝나 답을 못 보냈어요", read: true });
    await reload();
    toast("이미 끝난 요청이에요. Claude는 거절하고 넘어갔어요.");
    return;
  }
  const order = { type: "answer", req: m.ask.id, allow };
  if (m.ask.questions && allow) {
    order.answers = {};
    for (const box of node ? node.querySelectorAll(".question") : []) {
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
  // 보냈다는 것까지만 적고, 노트북 상태에서 그 요청이 빠지면(심부름꾼이 받음) confirmAnswers가 끝난 말로 바꾼다
  const picked = m.ask.questions && allow ? Object.values(order.answers).join(", ") : "";
  const done = m.ask.questions ? (allow ? "답을 보냈어요: " + picked : "답하지 않겠다고 보냈어요") : allow ? "허락을 보냈어요" : "거절을 보냈어요";
  const confirm = m.ask.questions ? (allow ? "답했어요: " + picked : "답하지 않았어요") : allow ? "허락했어요" : "거절했어요";
  await BellStore.patch(id, { done, confirm, sentAt: Date.now(), read: true });
  await reload();
  await BellStore.updateBadge();
  toast(done);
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

// ---- 노트북 상태, 조용히 받은 알림 ----
async function refreshBeat() {
  if (!state.hasKey) return;
  const got = await BellBox.beat().catch(() => undefined);
  state.beatFail = got === undefined;
  if (state.beatFail) return renderLaptop(); // 인터넷 문제면 앞서 읽은 상태를 그대로 두고 못 읽었다고만 보인다
  state.beat = got;
  await confirmAnswers();
  renderLaptop();
  renderQuietPrefs();
  await takeQuiet();
}

// 보낸 답을 노트북이 받았는지: 보낸 뒤에 쓴 상태에서 그 요청이 열린 목록(asks)에 없으면 받은 것
async function confirmAnswers() {
  const b = state.beat;
  if (!b || !Array.isArray(b.asks)) return;
  const got = state.list.filter(m => m.confirm && m.ask && b.at > m.sentAt && !b.asks.includes(m.ask.id));
  for (const m of got) await BellStore.patch(m.id, { done: m.confirm, confirm: null });
  if (got.length) { await reload(); fillOpen(); }
}

function laptopAway() {
  const b = state.beat;
  return !b || Date.now() - b.at > LAPTOP_AWAY_MS;
}
function laptopLine() {
  const b = state.beat;
  if (state.beatFail) return "인터넷이 끊겨 노트북 상태를 못 읽었어요.";
  if (!b) return "노트북 상태를 아직 몰라요.";
  if (laptopAway()) return `노트북은 꺼져 있거나 잠들었어요(마지막 ${when(b.at)}).`;
  if (b.busy) return `노트북 Claude가 일하는 중이에요${b.now ? ": " + b.now : ""}${b.queue ? `, 기다리는 일 ${b.queue}개` : ""}.`;
  return "노트북은 켜져 있고 쉬고 있어요.";
}

function renderLaptop() {
  const b = state.beat;
  const pill = $("laptopPill");
  pill.hidden = !state.hasKey;
  pill.dataset.state = !b || state.beatFail ? "unknown" : laptopAway() ? "away" : b.busy ? "busy" : "idle";
  $("laptopShort").textContent = state.beatFail ? "확인 안 됨" : !b ? "노트북" : laptopAway() ? "노트북 꺼짐" : b.busy ? "일하는 중" : "노트북 켜짐";
  pill.setAttribute("aria-label", laptopLine() + (state.hasKey ? " 누르면 일 시키기 칸이 열려요." : ""));
  const line = laptopLine();
  $("replyState").textContent = line;
  $("composeState").textContent = line;
  $("greetSub").textContent = greetSub();
  $("quick").querySelector("[data-stop]").hidden = !(b && b.busy && !laptopAway());
  // 폴더 고르기: 노트북이 요즘 쓴 폴더
  const dirs = (b && b.dirs) || [];
  const list = $("composeDirs");
  if (dirs.length && list.childElementCount !== dirs.length) {
    const keep = list.querySelector("input:checked")?.value ?? saved.get("dir");
    list.replaceChildren(...dirs.map((d, i) => {
      const label = el("label", "dir");
      const input = el("input");
      input.type = "radio"; input.name = "dir"; input.value = d.path;
      input.checked = keep != null ? d.path === keep : i === 0;
      label.append(input, el("span", null, d.name));
      return label;
    }));
    if (!list.querySelector("input:checked")) list.querySelector("input").checked = true;
  }
}

// 노트북이 모아 둔 조용한 알림을 이 휴대폰에 쌓고, 가져갔다고 알린다(노트북은 그때 모음에서 뺀다)
const tookAt = new Map(); // 알림 id -> 가져갔다고 보낸 시각(같은 말을 거듭 보내지 않게)
async function takeQuiet() {
  const items = (state.beat && state.beat.quiet) || [];
  if (!items.length) return;
  let taken;
  try { taken = new Set(JSON.parse(saved.get("taken") || "[]")); } catch { taken = new Set(); }
  let added = 0;
  for (const m of items) {
    if (taken.has(m.id) || await BellStore.get(m.id)) continue;
    try { await BellStore.add({ ...m, quiet: true }); } catch { continue; } // 하나가 안 들어가도 나머지는 받는다
    if (m.r) BellBox.fill(m.id).catch(() => {}); // 긴 글 상자는 바로 열어 둔다(노트북은 7일 뒤 지운다)
    added++;
  }
  for (const m of items) if (await BellStore.get(m.id) || taken.has(m.id)) taken.add(m.id);
  saved.set("taken", JSON.stringify([...taken].slice(-1000)));
  const ask = items.map(m => m.id).filter(id => taken.has(id) && Date.now() - (tookAt.get(id) || 0) > 120000); // 휴대폰에 들어간 것만
  if (ask.length) {
    for (const id of ask) tookAt.set(id, Date.now());
    BellBox.sendOrder({ type: "took", ids: ask }).catch(() => ask.forEach(id => tookAt.delete(id)));
  }
  if (added) {
    await reload();
    await BellStore.updateBadge();
  }
}

// ---- 일 시키기(새 일, 이어서) ----
const pending = { compose: [], reply: [] };

function renderChips(which) {
  $(which + "Chips").replaceChildren(...pending[which].map((f, i) => {
    const li = el("li", "chip");
    const x = el("button", "chip-x", "빼기");
    x.type = "button";
    x.setAttribute("aria-label", f.name + " 빼기");
    x.addEventListener("click", () => { pending[which].splice(i, 1); renderChips(which); });
    li.append(el("span", null, `${f.name} ${size(f.size)}`), x);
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

function openCompose() {
  if (!state.hasKey) return;
  $("compose").showModal();
  refreshBeat();
}
$("newTask").addEventListener("click", openCompose);
$("laptopPill").addEventListener("click", openCompose);
$("composeSend").addEventListener("click", async () => {
  $("composeSend").disabled = true;
  const picked = $("composeDirs").querySelector("input:checked");
  const folder = picked ? picked.value : "";
  const place = picked ? picked.nextElementSibling.textContent : "";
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
async function sendReply(text) {
  const btn = $("reply").querySelector('[type="submit"]');
  btn.disabled = true;
  const ok = await sendTask(text, $("reply").dataset.dir, $("reply").dataset.session, pending.reply, $("reply").dataset.place);
  btn.disabled = false;
  return ok;
}
$("reply").addEventListener("submit", async e => {
  e.preventDefault();
  if (!(await sendReply($("replyText").value))) return;
  $("replyText").value = "";
  pending.reply = [];
  renderChips("reply");
});
// 자주 하는 말은 누르면 바로 보낸다. 멈춰는 지금 노트북이 하는 일을 멈춘다
$("quick").addEventListener("click", async e => {
  const b = e.target.closest(".quick-btn");
  if (!b) return;
  if (b.hasAttribute("data-stop")) {
    try { await BellBox.sendOrder({ type: "stop" }); toast("멈추라고 보냈어요"); } catch { toast("못 보냈어요. 인터넷을 확인해 주세요."); }
    return;
  }
  if (await sendReply(b.dataset.say)) toast(`보냈어요: ${b.dataset.say}`);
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
  for (const s of document.querySelectorAll(".step")) s.hidden = s.dataset.step !== step;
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
  renderQuietPrefs();
}

// 조용히 받기: 지금 값은 노트북 상태(prefs)에서 읽고, 바꾸면 바꾼 한 가지만 노트북에 보낸다
// 설정을 열면 노트북 상태를 새로 읽을 때까지 잠가 둔다(옛 값을 보고 눌러 엉뚱하게 바뀌지 않게)
let quietSent = 0;     // 마지막으로 바꿔 보낸 시각. 그 뒤에 쓴 노트북 상태로만 화면 값을 고친다
let quietFresh = false; // 설정을 연 뒤 노트북 상태를 새로 읽었는지
function renderQuietPrefs() {
  const boxes = $("quietList").querySelectorAll("input");
  const known = state.beat && state.beat.prefs;
  for (const b of boxes) {
    b.disabled = !state.hasKey || !known || !quietFresh;
    if (known && state.beat.at > quietSent) b.checked = known.quiet.includes(b.value);
  }
  $("quietNote").textContent = !state.hasKey ? "잠금 열쇠가 있어야 고를 수 있어요."
    : !known || !quietFresh ? "노트북 상태를 읽으면 고를 수 있어요."
      : "고른 알림은 울리지 않고 여기에만 쌓여요. 낮 12시와 밤 8시에 안 본 게 있으면 한 번만 알려요.";
}
$("quietList").addEventListener("change", async e => {
  const box = e.target;
  try {
    await BellBox.sendOrder({ type: "prefs", kind: box.value, on: box.checked });
    quietSent = Date.now();
    if (state.beat && state.beat.prefs) {
      const quiet = new Set(state.beat.prefs.quiet);
      box.checked ? quiet.add(box.value) : quiet.delete(box.value);
      state.beat.prefs = { quiet: [...quiet] };
    }
    toast(box.checked ? "다음 알림부터 조용히 받아요" : "이 알림은 다시 바로 울려요");
  } catch {
    box.checked = !box.checked;
    toast("못 보냈어요. 인터넷을 확인해 주세요.");
  }
});

$("settingsOpen").addEventListener("click", async () => {
  quietFresh = false;
  renderQuietPrefs();
  $("settings").showModal();
  const before = state.beat;
  await refreshBeat();
  quietFresh = state.beat !== before; // 못 읽었으면(인터넷) 잠근 채로 둔다
  renderQuietPrefs();
});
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

// ---- 알림 한 줄 띄우기(되돌리기 단추가 붙을 수 있다) ----
let toastTimer = null, toastUndo = null;
function toast(text, undo) {
  $("toastText").textContent = text;
  toastUndo = undo || null;
  $("toastUndo").hidden = !undo;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; toastUndo = null; }, undo ? UNDO_MS : 2400);
}
$("toastUndo").addEventListener("click", () => {
  if (toastUndo) toastUndo();
  toastUndo = null;
  $("toast").hidden = true;
});

// ---- 시작 ----
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {}); // 서비스 워커 파일은 캐시 없이 새로 확인
  navigator.serviceWorker.addEventListener("message", async e => {
    if (e.data?.type === "new") {
      if (e.data.k === "system" && !saved.get("paired")) markPaired();
      await reload();
      fillOpen();
      renderSettings(await setupStep());
      if (e.data.k === "digest") refreshBeat();
    }
    if (e.data?.type === "open") e.data.id ? openItem(e.data.id) : refreshBeat();
  });
}
document.addEventListener("visibilitychange", async () => {
  if (document.hidden) return flushRemoving();
  await reload();
  BellStore.updateBadge();
  fillOpen();
  refreshBeat();
});
setInterval(() => { if (!document.hidden) renderList(); }, 60000); // '5분 전', 남은 시간 같은 말을 새로
setInterval(() => { if (!document.hidden) refreshBeat(); }, BEAT_POLL_MS);

(async () => {
  await reload();
  await renderSetup();
  refreshBeat();
  for (const m of state.list.filter(x => x.k === "me" && x.st === "sent")) watchOrder(m.id.slice(3));
  const asked = new URLSearchParams(location.search).get("m");
  if (asked) {
    // 알림을 눌러 열었을 때도 '목록'으로 돌아갈 자리가 있게 목록 상태를 먼저 깔아 둔다
    history.replaceState({}, "", location.pathname);
    if (state.list.some(m => m.id === asked)) openItem(asked);
  }
  BellStore.updateBadge();
})();
