// 대회 글은 index.html에 있다. 여기서는 거르기, 남은 날, 담아 두기, 창 열기만 맡는다.
const DAY = 864e5, FEW = 9;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("contests-" + k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem("contests-" + k, JSON.stringify(v)) } catch {} }
};
// 날짜만 있으면 그날 끝까지로 본다. 시각은 모두 한국 시각이다.
const at = (s, end) => new Date(s.length > 10 ? s + ":00+09:00" : s + (end ? "T23:59:59+09:00" : "T00:00:00+09:00")).getTime();
const now = Date.now();
const kst = new Date(now + 9 * 36e5);
const today = at(kst.toISOString().slice(0, 10));

const rows = $$(".c"), yearly = $$(".month li"), form = $("#me"), filter = $("#filter");
const dueOf = row => at(row.dataset.due || row.dataset.from, true);
$$(".group h2").forEach(h => h.insertAdjacentHTML("beforeend", " <span></span>"));
let scope = store.get("scope", "mine"), kept = store.get("kept", []);

rows.forEach(row => {
  const day = Math.round((at((row.dataset.due || row.dataset.from).slice(0, 10)) - today) / DAY);
  $$(".d", row).forEach(e => e.textContent = day < 0 ? "" : day === 0 ? "오늘" : row.dataset.due ? day + "일 남음" : day + "일 뒤");
  $(".left", row).textContent = (row.dataset.due ? "마감 " : "대회 ") + (day > 0 ? day + "일 전" : "오늘");
  row.classList.toggle("soon", !!row.dataset.due && day <= 3);
  row.dataset.over = dueOf(row) < now ? "1" : "";
});

// 조건과 맞지 않으면 이유를, 공고만으로 모르면 확인할 것을 돌려준다.
function judge(d, me) {
  if (d.shut) return ["no", d.shut];
  if (d.school && !d.school.split(",").includes(me.school)) return ["no", d.school.replaceAll(",", ", ") + " 학생만 신청해요"];
  if (d.age && +me.age < +d.age) return ["no", `만 ${d.age}세부터 나갈 수 있어요`];
  if (d.agemax && +me.age > +d.agemax) return ["no", `만 ${d.agemax}세까지만 나갈 수 있어요`];
  if (d.who === "univ" && !["univ", "leave"].includes(me.status)) return ["no", "대학생만 신청해요"];
  if (d.who === "enrolled" && me.status !== "univ") return ["no", "재학생만 신청해요"];
  if (d.major === "ai" && me.major !== "ai") return ["no", "AI나 소프트웨어 전공이어야 해요"];
  if (d.lang === "en" && me.noen) return ["no", "영어로 진행해요"];
  if (d.far && me.nofar) return ["no", d.far + "까지 가야 해요"];
  if (me.solo && d.solo === "no") return ["no", "팀을 먼저 짜야 신청할 수 있어요"];
  if (d.pro && me.level < 2) return ["skip", "나갈 수 있지만 경험자에게 맞아요"];
  if (!d.easy && me.level < 1) return ["skip", "나갈 수 있지만 만들어 본 경험이 있어야 해요"];
  if (!me.like.includes(d.kind)) return ["skip", "나갈 수 있지만 관심 분야가 아니에요"];
  if (d.ask) return ["ask", d.ask];
  return ["yes", d.yes || "나갈 수 있어요"];
}

const profile = () => {
  const f = new FormData(form);
  return { status: f.get("status"), age: f.get("age"), major: f.get("major"), school: f.get("school"), noen: f.has("noen"), nofar: f.has("nofar"), solo: f.has("solo"), level: +f.get("level"), like: f.getAll("like") };
};

function render() {
  const me = profile(), f = new FormData(filter), word = (f.get("q") || "").trim().toLowerCase();
  const askOn = $("#ask-on").checked, n = { all: 0, mine: 0, ask: 0, first: 0 };
  // 관심에서 뺀 분야라도 직접 고르면 보여 준다. 위쪽 숫자는 내 조건 그대로 센다.
  const look = { ...me, like: [...me.like, f.get("kind")] };
  let shown = 0;
  for (const row of [...rows, ...yearly]) {
    const d = row.dataset, [state, text] = judge(d, look), own = judge(d, me)[0], fit = $(".fit", row), main = row.matches(".c");
    fit.className = "fit " + state; fit.textContent = text;
    const good = state === "yes" || state === "ask", pick = main && !!$(".memo", row);
    const match = (!f.get("kind") || d.kind === f.get("kind")) && (!f.get("mode") || (d.mode || "").includes(f.get("mode"))) &&
      (!word || row.textContent.toLowerCase().includes(word));
    if (main && !d.over) { n.all++; if (own === "yes") n.mine++; if (pick && good) n.first++; }
    if (!d.over && own === "ask") n.ask++;
    const inScope = scope === "all" || (scope === "first" && main ? pick && good : state === "yes" || (good && (askOn || scope === "first")));
    row.hidden = !!d.over || !match || !inScope;
    row.classList.toggle("kept", kept.includes(row.id));
    row.classList.toggle("off", main && state === "no");
    if (main && !row.hidden) shown++;
  }
  $$(".group").forEach(g => {
    const seen = $$(".c:not([hidden])", g).length;
    g.hidden = !seen; $("h2 span", g).textContent = seen + "개";
  });
  $$(".month").forEach(g => g.hidden = !$("li:not([hidden])", g));
  for (const k in n) $("#n-" + k).textContent = n[k];
  $(".ask-on").hidden = scope !== "mine" || !n.ask;
  $$(".scope button").forEach(b => b.setAttribute("aria-pressed", b.value === scope));
  $(".me").hidden = scope === "all";
  $(".none").hidden = shown > 0;
  $(".none").textContent = $(".month:not([hidden])") && scope !== "first" ? "3월까지 마감하는 대회에는 없어요. 아래 해마다 열리는 대회에 있어요." : "조건에 맞는 대회가 없어요.";
  $(".why").hidden = scope !== "first" || !shown;
  $(".board").classList.toggle("few", shown <= FEW);
  $(".year").hidden = scope === "first" || !$(".month:not([hidden])");
  const pick = n => form.elements[n].selectedOptions[0].text;
  $("#me-now").textContent = [pick("status"), me.age && "만 " + me.age + "세", pick("major"), pick("school")].filter(Boolean).join(", ");
  showKept();
  store.set("scope", scope); store.set("me", me);
}

function showKept() {
  const mine = rows.filter(r => kept.includes(r.id) && !r.dataset.over);
  rows.forEach(r => {
    const on = kept.includes(r.id), b = $(".act button", r);
    r.classList.toggle("kept", on); b.setAttribute("aria-pressed", on); b.textContent = on ? "담은 것 빼기" : "담아 두기";
  });
  $(".kept-box").hidden = !mine.length;
  $("#kept-names").replaceChildren(...mine.map(r => {
    const a = document.createElement("a");
    a.href = "#" + r.id; a.textContent = $(".tag time", r).firstChild.data + " " + $("h3", r).textContent;
    return a;
  }));
  const clash = [];
  mine.forEach((a, i) => mine.slice(i + 1).forEach(b => {
    // 한 주 넘게 이어지는 온라인 대회는 겹쳐도 같이 할 수 있어 뺀다.
    const len = r => at(r.dataset.to || r.dataset.from, true) - at(r.dataset.from);
    if (!a.dataset.from || !b.dataset.from || len(a) > 7 * DAY || len(b) > 7 * DAY) return;
    if (at(a.dataset.from) <= at(b.dataset.to || b.dataset.from, true) && at(b.dataset.from) <= at(a.dataset.to || a.dataset.from, true))
{
      const d = new Date(Math.max(at(a.dataset.from), at(b.dataset.from)) + 9 * 36e5);
      clash.push(`${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일이 겹쳐요 (${$("h3", a).textContent}, ${$("h3", b).textContent})`);
    }
  }));
  $("#kept-clash").textContent = clash.join(", ");
}

const saved = store.get("me", null);
if (saved?.like) for (const [k, v] of Object.entries(saved)) {
  if (k === "like") { $$("[name=like]").forEach(b => b.checked = v.includes(b.value)); continue; }
  const e = form.elements[k]; if (e) e.type === "checkbox" ? e.checked = v : e.value = v; }
render();

function open(id, push) {
  const row = document.getElementById(id), box = row && $("dialog", row);
  if (!box) return;
  // 걸러져 안 보이는 대회를 주소로 열면 전체 보기로 바꾼다. 숨은 칸 안의 창은 뜨지 않는다.
  if (row.hidden && !row.dataset.over) { filter.reset(); scope = "all"; render(); }
  row.hidden = false;
  if (!$(".shut", box)) box.insertAdjacentHTML("afterbegin", '<button type="button" class="shut" aria-label="닫기"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 3l14 14M17 3L3 17"/></svg></button>');
  box.showModal(); box.scrollTop = 0;
  if (push) history.replaceState(null, "", "#" + id);
}
$$(".c dialog").forEach(b => b.addEventListener("close", () => { history.replaceState(null, "", location.pathname + location.search); render(); }));
document.addEventListener("click", e => {
  const a = e.target.closest(".c > a,#kept-names a");
  if (a) { e.preventDefault(); return open(a.hash.slice(1), true); }
  const keep = e.target.closest(".act button");
  if (keep) { const id = keep.closest(".c").id; kept = kept.includes(id) ? kept.filter(x => x !== id) : [...kept, id]; store.set("kept", kept); return showKept(); }
  if (e.target.closest(".shut") || e.target.matches("dialog")) e.target.closest("dialog").close();
});
if (location.hash) open(location.hash.slice(1));

$(".scope").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { scope = b.value; render(); } });
form.addEventListener("input", render); filter.addEventListener("input", render); $("#ask-on").addEventListener("change", render);
[form, filter].forEach(f => f.addEventListener("submit", e => e.preventDefault()));
