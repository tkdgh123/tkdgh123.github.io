// AI 소식 화면. 글은 두 파일에서 온다.
//   stories.json  아침저녁에 한국어로 쓴 공지(ai-news-ko 가지, 노트북이 올림)
//   feed.json     30분마다 모은 원래 글과 모델 목록(ai-news 가지, 깃허브 Actions가 올림)
const RAW = "https://raw.githubusercontent.com/tkdgh123/tkdgh123.github.io/";
const STORIES = RAW + "ai-news-ko/stories.json";
const FEED = RAW + "ai-news/feed.json";

const EDITIONS_AT_ONCE = 6;       // 처음에 보이는 판 수, '더 보기'를 누를 때마다 이만큼 더
const WIRE_ROWS = 9;              // '방금 들어온 글' 줄 수
const LATEST_ROWS = 7;
const LANES = 14;                 // 출시표 그림에 줄을 주는 회사 수
const RELOAD_EVERY = 10 * 60e3;   // 열어 둔 채로 있으면 이만큼마다 다시 받는다
const SEEN = "ai-news-seen";      // 지난번에 본 마지막 판의 시각(초)

const $ = (sel, root = document) => root.querySelector(sel);
const copy = id => document.getElementById(id).content.firstElementChild.cloneNode(true);
const safeLink = url => /^https?:\/\//.test(url) ? url : "#";

const state = { kind: "", find: "", shown: EDITIONS_AT_ONCE, stories: [], feed: null, seen: Number(localStorage.getItem(SEEN)) || 0 };

/* 날짜 글 */
const DAY = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", weekday: "long" });
const SHORT = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" });
const hourOf = sec => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", hour: "2-digit", hourCycle: "h23" }).format(sec * 1000));
const isEvening = sec => hourOf(sec) >= 15 || hourOf(sec) < 4;
const editionName = sec => `${DAY.format(sec * 1000)} ${isEvening(sec) ? "저녁판" : "아침판"}`;
function ago(sec) {
  const min = Math.max(0, Math.round((Date.now() / 1000 - sec) / 60));
  if (min < 60) return `${min}분 전`;
  if (min < 24 * 60) return `${Math.round(min / 60)}시간 전`;
  return SHORT.format(sec * 1000);
}

/* 공지 하나 */
const isKorean = l => /[가-힣]/.test(l.t);
const oncePerOutlet = links => [...new Map(links.map(l => [l.s, l])).values()];

/* 기사 주소를 한 줄로: 만든 곳의 글, 한국어 기사, 영어 기사, 개발자 토론 차례 */
function fillLinks(box, links) {
  const groups = [
    ["만든 곳", links.filter(l => l.k === "official")],
    ["한국어", links.filter(l => l.k !== "official" && isKorean(l))],
    ["영어", links.filter(l => l.k === "press" && !isKorean(l))],
    ["개발자 토론", links.filter(l => l.k === "talk" && !isKorean(l))],
  ];
  for (const [label, list] of groups) {
    if (!list.length) continue;
    const span = document.createElement("span");
    span.append(label + " ");
    oncePerOutlet(list).forEach((l, i) => {
      const a = document.createElement("a");
      Object.assign(a, { href: safeLink(l.u), target: "_blank", rel: "noopener", title: l.t, textContent: l.s });
      span.append(i ? ", " : "", a);
    });
    box.append(span);
  }
}

function storyCard(s) {
  const el = copy("t-story");
  el.id = s.id;
  el.classList.toggle("big", s.big);
  $(".new", el).hidden = !state.seen || s.wrote <= state.seen;   // 처음 온 사람에게는 다 새것이라 붙이지 않는다
  $(".kind", el).textContent = s.kind === "모델" ? "새 모델" : s.kind;
  $("time", el).textContent = SHORT.format(s.at * 1000);
  $("time", el).dateTime = new Date(s.at * 1000).toISOString();
  const outlets = new Set(s.links.map(l => l.s)).size;
  $(".count", el).textContent = outlets > 1 ? `${outlets}곳에서 다룸` : "";
  $("h3", el).textContent = s.title;
  $(".what", el).textContent = s.what;
  $(".why", el).hidden = !s.why;
  $(".why span", el).textContent = s.why;
  for (const { w, d } of s.words) {
    const row = document.createElement("div");
    row.append(Object.assign(document.createElement("dt"), { textContent: w }), Object.assign(document.createElement("dd"), { textContent: d }));
    $(".words", el).append(row);
  }
  const before = state.stories.find(o => o.id === s.after);
  if (before) {
    $(".before", el).hidden = false;
    Object.assign($(".before a", el), { href: "#" + before.id, textContent: before.title });
  }
  fillLinks($(".links", el), s.links);
  return el;
}

/* 판마다 묶기: 같은 때 쓴 공지가 한 판이다 */
function drawStories() {
  const word = state.find.trim().toLowerCase();
  const match = s => (!state.kind || s.kind === state.kind)
    && (!word || [s.title, s.what, s.why, ...s.links.map(l => l.s)].join(" ").toLowerCase().includes(word));
  const editions = new Map();
  for (const s of state.stories.filter(match)) {
    if (!editions.has(s.wrote)) editions.set(s.wrote, []);
    editions.get(s.wrote).push(s);
  }
  const times = [...editions.keys()].sort((a, b) => b - a);
  const box = $("#editions");
  box.replaceChildren(...times.slice(0, state.shown).map(t => {
    const el = copy("t-edition"), list = editions.get(t).sort((a, b) => b.big - a.big || b.at - a.at);
    el.classList.toggle("evening", isEvening(t));
    $("h2", el).textContent = editionName(t);
    $("header p", el).textContent = `공지 ${list.length}개`;
    $(".stories", el).append(...list.map(storyCard));
    return el;
  }));
  $("#none").hidden = times.length > 0;
  $("#more").hidden = times.length <= state.shown;
}

/* 방금 들어온 글: 마지막 판 뒤에 들어왔고 아직 공지에 없는 글. 한국 매체 한 곳만 쓴 보도자료는 뺀다 */
function drawWire() {
  const lastEdition = Math.max(0, ...state.stories.map(s => s.wrote));
  const posted = new Set(state.stories.flatMap(s => s.links.map(l => l.id)));
  const groups = new Map();
  for (const r of state.feed.items) groups.set(r.g, [...(groups.get(r.g) || []), r]);
  const rows = [...groups.values()].filter(g => {
    const outlets = new Set(g.map(r => r.s)).size;
    return !g.some(r => posted.has(r.id)) && g[0].at > lastEdition - 3600
      && (outlets > 1 || g.some(r => r.k === "official" || r.lang === "en"));
  }).sort((a, b) => b[0].at - a[0].at).slice(0, WIRE_ROWS);
  $("#wire").replaceChildren(...rows.map(g => {
    const el = copy("t-wire"), best = g.find(r => r.lang === "ko") || g[0];
    Object.assign($("a", el), { href: safeLink(best.u), textContent: best.t });
    $(".by", el).textContent = `${[...new Set(g.map(r => r.s))].join(", ")}, ${ago(g[0].at)}`;
    return el;
  }));
  $("#wire-none").hidden = rows.length > 0;
}

/* 모델 */
const tokens = n => !n ? "모름" : n >= 1e4 ? `${Math.round(n / 1e4)}만 토큰` : `${n} 토큰`;
const dollars = (m, key) => m[key] ? `$${m[key]}` : m.free ? "무료" : "모름";
const COMPANY = { amazon: "Amazon", MoonshotAI: "Moonshot AI" };
const makerOf = m => COMPANY[m.maker] || m.maker;

function drawModels() {
  const models = state.feed.models;
  $("#latest").replaceChildren(...models.slice(0, LATEST_ROWS).map(m => {
    const el = copy("t-latest");
    Object.assign($("a", el), { href: safeLink(m.u), textContent: m.name });
    $(".by", el).textContent = `${makerOf(m)}, ${SHORT.format(m.at * 1000)}`;
    return el;
  }));
  $("#rows").replaceChildren(...models.map(m => {
    const el = copy("t-model");
    Object.assign($("a", el), { href: safeLink(m.u), textContent: m.name });
    $(".maker", el).textContent = makerOf(m);
    $(".day", el).textContent = SHORT.format(m.at * 1000);
    $(".ctx", el).textContent = tokens(m.ctx);
    $(".in", el).textContent = dollars(m, "in");
    $(".out", el).textContent = dollars(m, "out");
    return el;
  }));
  const makers = new Map();
  for (const m of models) makers.set(makerOf(m), [...(makers.get(makerOf(m)) || []), m]);
  const top = [...makers].sort((a, b) => b[1].length - a[1].length)[0];
  $("#models-lead").textContent = models.length ? `회사 ${makers.size}곳이 모델 ${models.length}개를 내놓았어요. 가장 많이 낸 곳은 ${top[0]}, ${top[1].length}개예요.` : "";
  drawLanes([...makers].sort((a, b) => b[1].length - a[1].length || b[1][0].at - a[1][0].at).slice(0, LANES));
}

/* 회사마다 한 줄, 점 하나가 모델이 나온 날. 이름은 옆에 자리가 있을 때만 적는다 */
function drawLanes(makers) {
  const box = $("#lanes");
  if (!makers.length || !box.clientWidth) return;
  const end = Date.now() / 1000, start = end - 60 * 86400;
  const width = box.clientWidth - 132;
  const x = at => Math.max(6, Math.min(width - 6, (at - start) / (end - start) * width));
  const lane = (name, axis) => {
    const row = document.createElement("div"), track = document.createElement("div");
    row.className = axis ? "lane axis" : "lane";
    track.className = "track";
    row.append(Object.assign(document.createElement("span"), { textContent: name }), track);
    return [row, track];
  };
  const rows = makers.map(([name, models]) => {
    const [row, track] = lane(name);
    const days = new Map();
    for (const m of [...models].reverse()) {
      const day = SHORT.format(m.at * 1000);
      days.set(day, [...(days.get(day) || []), m]);
    }
    const marks = [...days.values()].map(list => ({ left: x(list[0].at), names: `${SHORT.format(list[0].at * 1000)} ${list.map(m => m.name).join(", ")}`, text: list[0].name + (list.length > 1 ? ` 외 ${list.length - 1}개` : "") }));
    marks.forEach((mark, i) => {
      const dot = document.createElement("i");
      dot.style.left = mark.left + "px";
      dot.title = mark.names;
      track.append(dot);
      const room = (marks[i + 1]?.left ?? width + 130) - mark.left - 22, need = mark.text.length * 7.6;
      const label = Object.assign(document.createElement("b"), { textContent: mark.text });
      if (need <= room && mark.left + need + 12 <= width) label.style.left = mark.left + 10 + "px";
      else if (i === 0 && mark.left > need + 12) label.style.right = width - mark.left + 10 + "px";
      else return;
      track.append(label);
    });
    return row;
  });
  const [axis, scale] = lane("", true);
  for (let back = 56; back >= 0; back -= 14) {
    const at = end - back * 86400;
    scale.append(Object.assign(document.createElement("span"), { textContent: back ? SHORT.format(at * 1000) : "오늘", style: `left:${x(at) - (back ? 0 : 10)}px` }));
  }
  box.replaceChildren(axis, ...rows);
}

/* 머리의 한 줄과 아래 설명 */
function drawStatus() {
  const last = Math.max(0, ...state.stories.map(s => s.wrote));
  const fresh = state.stories.filter(s => s.wrote > state.seen).length;
  const line = $("#status");
  line.textContent = last ? `${editionName(last)}까지 올라왔어요. ` : "아직 올라온 판이 없어요.";
  if (last && state.seen && fresh) line.append(Object.assign(document.createElement("b"), { textContent: `새 공지 ${fresh}개` }));
  if (last) localStorage.setItem(SEEN, last);   // 다음에 들어올 때 기준. 이번 화면의 표시는 state.seen이 그대로 들고 있다
  if (!state.feed) return;
  $("#source-count").textContent = `${state.feed.read}곳`;
  $("#failed").hidden = !state.feed.failed.length;
  $("#failed").textContent = `방금은 ${state.feed.failed.join(", ")}의 글을 읽지 못했어요. 다음 차례에 다시 읽어요.`;
}

/* 화면 고르기: 주소 끝이 #models면 출시표, #공지번호면 그 공지로 간다 */
function go() {
  const target = decodeURIComponent(location.hash.slice(1));
  const models = target === "models";
  $("#view-news").hidden = models;
  $("#view-models").hidden = !models;
  for (const a of document.querySelectorAll("[data-view]")) a.setAttribute("aria-current", (a.dataset.view === "models") === models ? "page" : "false");
  if (models && state.feed) drawModels();
  const story = state.stories.find(s => s.id === target);
  if (story) {
    Object.assign(state, { kind: "", find: "" });
    $("#find").value = "";
    const times = [...new Set(state.stories.map(s => s.wrote))].sort((a, b) => b - a);
    state.shown = Math.max(state.shown, times.indexOf(story.wrote) + 1);
    markKind();
    drawStories();
    document.getElementById(target).scrollIntoView();
  } else if (target === "models" || target === "news") scrollTo(0, 0);
}

function markKind() {
  for (const b of document.querySelectorAll("[data-kind]")) b.setAttribute("aria-pressed", b.dataset.kind === state.kind);
}

async function load(first) {
  const [stories, feed] = await Promise.allSettled([STORIES, FEED].map(u => fetch(u, { cache: "no-cache" }).then(r => r.ok ? r.json() : Promise.reject(r.status))));
  if (stories.value) state.stories = stories.value.stories;
  if (feed.value) state.feed = feed.value;
  if (!stories.value && first) $("#status").textContent = "공지를 불러오지 못했어요. 잠시 뒤에 새로고침해 주세요.";
  else drawStatus();
  if (stories.value) drawStories();
  if (state.feed) { drawWire(); drawModels(); }
  if (first) go();
}

$(".kinds").addEventListener("click", e => {
  const b = e.target.closest("[data-kind]");
  if (!b) return;
  state.kind = b.dataset.kind;
  markKind();
  drawStories();
});
$("#find").addEventListener("input", e => { state.find = e.target.value; drawStories(); });
$("#more").addEventListener("click", () => { state.shown += EDITIONS_AT_ONCE; drawStories(); });
addEventListener("hashchange", go);
addEventListener("resize", () => { if (state.feed && !$("#view-models").hidden) drawModels(); });
setInterval(() => { if (!document.hidden) load(false); }, RELOAD_EVERY);
load(true);
