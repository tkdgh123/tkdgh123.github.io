// 대회 글은 index.html에 있다. 여기서는 거르기, 남은 날, 달력만 맡는다.
const DAY = 864e5, WEEKS = 11;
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
const start = today - ((kst.getUTCDay() + 6) % 7) * DAY;

const rows = $$(".c"), yearly = $$(".month li"), form = $("#me"), filter = $("#filter");
let scope = store.get("scope", "mine"), kept = store.get("kept", []);

// 달력. 막대는 대회 기간, 점은 신청 마감이다. 이름이 막대에 안 들어가면 옆에 쓴다.
const pen = document.createElement("canvas").getContext("2d");
function drawCalendar() {
  const W = $(".sheet").clientWidth, LANE = 34, DOT = 11;
  const x = t => (t - start) / (WEEKS * 7 * DAY) * W;
  const first = new Date(start + 9 * 36e5), rest = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate() - first.getUTCDate() + 1;
  // 첫 달이 며칠 안 남았으면 다음 달 이름과 겹치니 쓰지 않는다.
  let head = x(start + rest * DAY) > 50 ? `<b style="left:0">${first.getUTCMonth() + 1}월</b>` : "";
  for (let d = 0; d < WEEKS * 7; d++) {
    const day = new Date(start + d * DAY + 9 * 36e5), left = d / (WEEKS * 7) * 100;
    if (d && day.getUTCDate() === 1) head += `<b style="left:${left}%">${day.getUTCMonth() + 1}월</b>`;
    if (d % 7 === 0) head += `<i style="left:${left}%">${day.getUTCDate()}</i>`;
  }
  $(".head").innerHTML = head;

  const box = $(".lanes"), ends = [];
  box.replaceChildren();
  const part = (cls, left, width, text) => {
    const s = document.createElement("span");
    s.className = cls; s.style.left = left + "px";
    if (width) s.style.width = width + "px";
    if (text) s.textContent = text;
    return s;
  };
  pen.font = '700 13.5px "Pretendard Variable",Pretendard,sans-serif';
  for (const row of rows.filter(r => !r.hidden)) {
    const { due, from, to } = row.dataset, name = $("h3", row).textContent, text = Math.ceil(pen.measureText(name).width);
    const hasRun = from && x(at(from)) < W, dot = due ? Math.min(x(at(due, true)), W) - DOT / 2 : null;
    const l = hasRun ? Math.max(0, x(at(from))) : 0, r = hasRun ? Math.min(W, x(at(to || from, true))) : 0;
    const dotIn = hasRun && dot !== null && dot + DOT > l && dot < r;
    const parts = [];
    if (hasRun) {
      if (dot !== null && dot < l) parts.push(part("gap", dot, l - dot));
      if (dot !== null && dot > r) parts.push(part("gap", r, dot - r));
      parts.push(part("run" + (at(from) < start ? " cut" : ""), l, Math.max(r - l, 10)));
    }
    if (dot !== null) parts.push(part("dot", dot));
    // 이름 자리. 막대 안 점 앞, 점 뒤, 막대 밖 오른쪽, 왼쪽 순서로 들어가는 곳을 고른다.
    const cut = dotIn ? dot : r, left = Math.min(hasRun ? l : W, dot ?? W), right = Math.max(r, dot === null ? 0 : dot + DOT);
    let at0, inside = true;
    if (hasRun && cut - l >= text + 18) at0 = l + 10;
    else if (dotIn && r - dot - DOT >= text + 16) at0 = dot + DOT + 6;
    else { inside = false; at0 = right + 7 + text <= W ? right + 7 : left - 7 - text; }
    parts.push(part(inside ? "in" : "out", at0, 0, name));
    const a0 = Math.min(left, at0), a1 = Math.max(right, at0 + text);
    let lane = ends.findIndex(e => e + 14 <= a0);
    if (lane < 0) lane = ends.length;
    ends[lane] = a1;
    const a = document.createElement("a");
    a.href = "#" + row.id; a.className = "ev" + (kept.includes(row.id) ? " kept" : ""); a.dataset.kind = row.dataset.kind;
    a.style.cssText = `left:${a0}px;width:${a1 - a0}px;top:${lane * LANE + 6}px`;
    parts.forEach(s => s.style.left = parseFloat(s.style.left) - a0 + "px");
    a.append(...parts);
    box.append(a);
  }
  box.style.height = Math.max(ends.length, 3) * LANE + 6 + "px";
  box.prepend(part("now", x(now)));
}

function leftDays(row) {
  if (!row.dataset.due) {
    const day = Math.round((at(row.dataset.from) - today) / DAY);
    $(".d", row).textContent = day > 0 ? day + "일 뒤" : "";
    row.dataset.over = day < 0 ? "1" : "";
    return;
  }
  const day = Math.round((at(row.dataset.due.slice(0, 10)) - today) / DAY);
  $(".d", row).textContent = day < 0 ? "마감" : day === 0 ? "오늘 마감" : day + "일 남음";
  $(".d", row).classList.toggle("soon", day <= 7);
  row.dataset.over = at(row.dataset.due, true) < now ? "1" : "";
}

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
  let all = 0, mine = 0, ask = 0, shown = 0;
  const askOn = $("#ask-on").checked;
  for (const row of [...rows, ...yearly]) {
    const d = row.dataset, [state, text] = judge(d, me), fit = $(".fit", row);
    fit.className = "fit " + state; fit.textContent = text;
    const live = !d.over;
    const match = (!f.get("kind") || d.kind === f.get("kind")) && (!f.get("mode") || (d.mode || "").includes(f.get("mode"))) &&
      (!word || row.textContent.toLowerCase().includes(word));
    const main = row.matches(".c");
    if (main && live) { all++; if (state === "yes") mine++; if (state === "ask") ask++; }
    row.hidden = !live || !match || (scope === "mine" && (state === "no" || state === "skip" || (main && state === "ask" && !askOn)));
    if (main && !row.hidden) shown++;
    row.classList.toggle("kept", kept.includes(row.id));
  }
  $$(".group,.month").forEach(g => g.hidden = !$$(".c,li", g).some(x => !x.hidden));
  $("#n-all").textContent = all; $("#n-mine").textContent = mine; $("#n-ask").textContent = ask;
  $(".ask-on").hidden = scope !== "mine" || !ask;
  $$(".scope button").forEach(b => b.setAttribute("aria-pressed", b.value === scope));
  $(".me").hidden = scope !== "mine";
  $(".first").hidden = scope !== "mine" || !!(word || f.get("kind") || f.get("mode"));
  $$(".first li").forEach(li => { const r = document.getElementById($("a", li).hash.slice(1)); li.hidden = !r || !!r.dataset.over || ["no", "skip"].includes(judge(r.dataset, me)[0]); });
  if ($$(".first li").every(li => li.hidden)) $(".first").hidden = true;
  $(".none").hidden = shown > 0;
  const pick = n => form.elements[n].selectedOptions[0].text;
  $("#me-now").textContent = [pick("status"), "만 " + me.age + "세", pick("major"), pick("school")].join(", ");
  const next = rows.filter(r => !r.hidden && r.dataset.due), week = next.filter(r => $(".soon", r));
  $("#lead").innerHTML = week.length ? `7일 안에 마감하는 대회가 <b>${week.length}개</b>예요. 가장 빠른 것은 ${$("h3", week[0]).innerHTML}(${$(".d", week[0]).textContent})이에요.` : "7일 안에 마감하는 대회는 없어요.";
  showKept();
  drawCalendar();
  store.set("scope", scope); store.set("me", me);
}

function showKept() {
  const mine = rows.filter(r => kept.includes(r.id) && !r.dataset.over), box = $(".kept-box");
  box.hidden = !mine.length;
  $$(".act button").forEach(b => { const on = kept.includes(b.closest(".c").id); b.setAttribute("aria-pressed", on); b.textContent = on ? "담은 것 빼기" : "담아 두기"; });
  if (!mine.length) return;
  $("#kept-names").textContent = mine.map(r => $("h3", r).textContent).join(", ");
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
rows.forEach(leftDays);
$$(".first li").forEach(li => {
  const d = $(".d", document.getElementById($("a", li).hash.slice(1)));
  $(".due span", li).textContent = d.textContent; $(".due", li).classList.toggle("soon", d.matches(".soon"));
});
render();
document.fonts.ready.then(drawCalendar);
addEventListener("resize", drawCalendar);

$(".scope").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { scope = b.value; render(); } });
form.addEventListener("input", render);
form.addEventListener("submit", e => e.preventDefault());
[filter, $(".tools")].forEach(e => e.addEventListener("input", render));
$("#ask-on").addEventListener("change", render);
filter.addEventListener("submit", e => e.preventDefault());
document.addEventListener("click", e => {
  const b = e.target.closest(".act button");
  if (b) { const id = b.closest(".c").id; kept = kept.includes(id) ? kept.filter(x => x !== id) : [...kept, id]; store.set("kept", kept); render(); }
  const a = e.target.closest(".first a,.ev");
  if (a) document.getElementById(a.hash.slice(1)).firstElementChild.open = true;
});
