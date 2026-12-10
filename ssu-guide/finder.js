// 교류대학 과목 찾기
// courses.json을 읽어 검색어, 분야, 대학, 구분, 학점, 수업 방식으로 거른 표를 그린다.
// 분야 단추와 고르기 칸은 index.html에 손으로 써 두었고, 여기서는 개수와 표 줄만 채운다.

const PAGE_SIZE = 60;

const form = {
  query: document.getElementById("q"),
  uni: document.getElementById("f-uni"),
  kind: document.getElementById("f-kind"),
  credits: document.getElementById("f-credits"),
  mode: document.getElementById("f-mode"),
  seoulOnly: document.getElementById("f-seoul"),
  timedOnly: document.getElementById("f-time"),
};
const catButtons = [...document.querySelectorAll(".cats button")];
const countLine = document.getElementById("count");
const tableBody = document.getElementById("rows");
const moreButton = document.getElementById("more");

const catLabel = Object.fromEntries(catButtons.map((b) => [b.dataset.cat, b.firstChild.textContent.trim()]));
let courses = [];
let chosenCat = "";
let shownCount = PAGE_SIZE;

// 띄어쓰기와 대소문자를 무시하고 찾는다
const squash = (text) => (text || "").toLowerCase().replace(/\s+/g, "");

function loadCourses(data) {
  for (const uni of data.unis) {
    for (const c of uni.courses) {
      courses.push({
        ...c,
        uni: uni.uni,
        uniId: uni.id,
        haystack: squash([c.name, c.code, c.dept, c.prof, uni.uni].join(" ")),
      });
    }
    if (uni.courses.length) form.uni.add(new Option(`${uni.uni} (${uni.courses.length})`, uni.uni));
  }
  render();
}

function matches(c, query, ignoreCat) {
  if (query && !c.haystack.includes(query)) return false;
  if (!ignoreCat && chosenCat && c.cat !== chosenCat) return false;
  if (form.uni.value && c.uni !== form.uni.value) return false;
  if (form.kind.value && c.kg !== form.kind.value) return false;
  if (form.credits.value) {
    const want = Number(form.credits.value);
    if (want === 4 ? Number(c.credits) < 4 : Number(c.credits) !== want) return false;
  }
  if (form.mode.value && c.mode !== form.mode.value) return false;
  if (form.seoulOnly.checked && c.region !== "서울") return false;
  if (form.timedOnly.checked && !c.time) return false;
  return true;
}

function render() {
  const query = squash(form.query.value);

  // 분야 단추 옆 숫자는 다른 조건을 다 적용한 뒤 그 분야에 남는 과목 수
  const perCat = {};
  let allCats = 0;
  for (const c of courses) {
    if (!matches(c, query, true)) continue;
    perCat[c.cat] = (perCat[c.cat] || 0) + 1;
    allCats += 1;
  }
  for (const b of catButtons) {
    b.lastChild.textContent = b.dataset.cat ? perCat[b.dataset.cat] || 0 : allCats;
  }

  const found = courses.filter((c) => matches(c, query, false));
  const total = courses.length.toLocaleString("ko-KR");
  countLine.replaceChildren();
  if (found.length === courses.length) {
    countLine.append(`전체 ${total}과목`);
  } else {
    if (found.length) {
      const strong = document.createElement("b");
      strong.textContent = found.length.toLocaleString("ko-KR");
      countLine.append(strong, `과목 찾음, 전체 ${total}과목 `);
    } else {
      countLine.append("조건에 맞는 과목이 없어요. ");
    }
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "reset";
    reset.textContent = "조건 지우기";
    reset.addEventListener("click", clearFilters);
    countLine.append(reset);
  }

  tableBody.replaceChildren(...found.slice(0, shownCount).map((c) => courseRow(c, query)));
  moreButton.hidden = found.length <= shownCount;
  moreButton.textContent = `더 보기 (${(found.length - shownCount).toLocaleString("ko-KR")}과목 남음)`;
}

function courseRow(c, query) {
  const tr = document.createElement("tr");

  const name = cell("t-name");
  const title = document.createElement("span");
  title.className = "cn";
  title.append(...highlight(c.name, query));
  name.append(title, sub([c.dept, c.code].filter(Boolean).join(" ")));

  const uni = cell("t-uni");
  const link = document.createElement("a");
  link.className = "uni";
  link.href = `#u-${c.uniId}`;
  link.textContent = c.uni;
  uni.append(link, sub(c.prof));

  const cat = cell("t-cat", catLabel[c.cat] || c.cat);
  const kind = cell("t-kind", c.kind);
  const credits = cell("t-cr n", c.credits);
  const time = cell("t-time");
  time.append(...timeSlots(c.time || "시간 안내 없음"), sub([c.mode, c.note].filter(Boolean).join(", ")));

  tr.append(name, uni, cat, kind, credits, time);
  return tr;
}

function cell(className, text) {
  const td = document.createElement("td");
  td.className = className;
  if (text !== undefined) td.textContent = text;
  return td;
}

// "월1-5 화1-5"를 띄어쓰기 덩어리마다 묶어서 줄이 "1-" 뒤에서 끊기지 않게 한다
function timeSlots(text) {
  return text.split(" ").flatMap((part, i) => {
    const slot = document.createElement("span");
    slot.className = "slot";
    slot.textContent = part;
    return i ? [" ", slot] : [slot];
  });
}

function sub(text) {
  const span = document.createElement("span");
  span.className = "sub";
  span.textContent = text || "";
  return span;
}

// 과목명 안에서 검색어와 같은 부분을 <mark>로 감싼다(띄어쓰기를 무시한 검색이라 글자 단위로 맞춘다)
function highlight(text, query) {
  if (!query) return [text];
  const letters = [...text];
  const plain = letters.map((ch) => (/\s/.test(ch) ? "" : ch.toLowerCase()));
  const joined = plain.join("");
  const at = joined.indexOf(query);
  if (at < 0) return [text];
  let seen = 0;
  let start = -1;
  let end = -1;
  letters.forEach((ch, i) => {
    if (!plain[i]) return;
    if (seen === at) start = i;
    if (seen === at + query.length - 1) end = i;
    seen += 1;
  });
  const mark = document.createElement("mark");
  mark.textContent = letters.slice(start, end + 1).join("");
  return [letters.slice(0, start).join(""), mark, letters.slice(end + 1).join("")];
}

function clearFilters() {
  form.query.value = "";
  for (const select of [form.uni, form.kind, form.credits, form.mode]) select.value = "";
  form.seoulOnly.checked = false;
  form.timedOnly.checked = false;
  chooseCat("");
}

function chooseCat(cat) {
  chosenCat = cat;
  for (const b of catButtons) b.setAttribute("aria-pressed", String(b.dataset.cat === cat));
  shownCount = PAGE_SIZE;
  render();
}

for (const b of catButtons) b.addEventListener("click", () => chooseCat(b.dataset.cat));
for (const input of Object.values(form)) {
  input.addEventListener(input.type === "search" ? "input" : "change", () => {
    shownCount = PAGE_SIZE;
    render();
  });
}
moreButton.addEventListener("click", () => {
  shownCount += PAGE_SIZE;
  render();
});

// 대학별 안내의 '표에서 이 대학만 보기'
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-uni]");
  if (!link) return;
  clearFilters();
  form.uni.value = link.dataset.uni;
  render();
});

fetch("courses.json")
  .then((response) => response.json())
  .then(loadCourses)
  .catch(() => {
    countLine.textContent = "과목 목록을 읽지 못했어요. 새로고침해 보세요.";
  });
