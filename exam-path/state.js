// 저장값, 계획 계산, 채점. 화면 코드는 app.js, study.js, quiz.js.
const KEY = "path-demo-v1";
const KO_KEY = "ai-quiz-ko";
const GRADES = ["C+", "B0", "B+", "A0", "A+"];
const Q_PER_NODE = [3, 4, 5, 6, 99];      // 등급별 노드당 문제 수
const MIN_PER_NODE = 8;                    // 노드 하나 예상 시간(분)
const DEFAULT_EXAM = "2026-12-12";
// 등급마다 덧붙이는 말 (단계 수와 문제 수는 app.js가 세어서 앞에 붙여요)
const GRADE_NOTE = ["핵심 단계만 해요.", "핵심과 기본 단계를 해요.", "대부분의 단계를 해요.", "거의 모든 단계를 해요.",
  "모든 단계를 하고, 정답률 70%가 안 되는 단계는 다시 풀어야 닫혀요."];

const D = window.DATA;
const NODE = Object.fromEntries(D.nodes.map(n => [n.id, n]));
const Q = Object.fromEntries(D.questions.map(q => [q.id, q]));
const CH = Object.fromEntries(D.chapters.map(c => [c.no, c]));

let S = loadState();
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) return s;
  } catch (e) {}
  return { grade: 2, exam: DEFAULT_EXAM, started: false, res: {}, seen: {}, done: {} };
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
function koOn() { return localStorage.getItem(KO_KEY) === "1"; }
function setKo(v) { localStorage.setItem(KO_KEY, v ? "1" : "0"); }

// ----- 날짜
function todayStr() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function daysUntil(exam) {
  const a = new Date(todayStr() + "T00:00:00"), b = new Date(exam + "T00:00:00");
  return Math.round((b - a) / 86400000);
}

// ----- 계획
function isRequired(n) { return n.level <= S.grade; }
function isDone(n) { return !!S.done[n.id]; }
// A+는 정답률 70% 미만인 노드를 다시 풀어야 닫힘
function isWeak(n) {
  const d = S.done[n.id];
  return S.grade === 4 && d && !d.skipped && d.acc < 0.7;
}
function isCleared(n) { return isDone(n) && !isWeak(n); }
function requiredNodes() { return D.nodes.filter(isRequired); }
function plan() {
  const left = daysUntil(S.exam);
  const studyDays = Math.max(1, left);
  const todo = requiredNodes().filter(n => !isCleared(n));
  const perDay = Math.max(1, Math.ceil(todo.length / studyDays));
  const day = {};
  todo.forEach((n, i) => { day[n.id] = Math.floor(i / perDay) + 1; });
  const today = todo.slice(0, perDay);
  return { left, studyDays, todo, perDay, day, today,
           reqTotal: requiredNodes().length, reqDone: requiredNodes().length - todo.length };
}
function pickQuestions(n) {
  const list = n.q, k = Q_PER_NODE[S.grade];
  if (k >= list.length) return list.slice();
  const out = [];
  for (let i = 0; i < k; i++) out.push(list[Math.round(i * (list.length - 1) / (k - 1))]);
  return out;
}

// ----- 채점 (ai.html과 같음)
const norm = s => String(s || "").normalize("NFKC").toLowerCase().replace(/[\s,\-_'"()·`’]/g, "").replace(/\.+$/, "").replace(/^the/, "");
function grade(q, picked, text) {
  if (q.t === "mc") {
    const want = q.o.map((o, i) => o[2] ? i : -1).filter(i => i >= 0);
    return picked.length === want.length && want.every(i => picked.includes(i));
  }
  const t = norm(text);
  if (!t) return false;
  if (q.kw) return q.kw.every(g => g.some(k => t.includes(norm(k))));
  return q.a.some(a => norm(a) === t);
}

// ----- 출처 줄: "4장 4-1 지역 탐색, 슬라이드 7~13쪽"
function sourceLine(n) {
  const pages = n.cards.flatMap(c => D.cards[c].im.map(i => parseInt(i.split("-")[2], 10)));
  const a = Math.min(...pages), b = Math.max(...pages);
  return n.ch + "장 " + n.sec + " " + D.sections[n.sec] + ", 슬라이드 " + (a === b ? a : a + "~" + b) + "쪽";
}

// ----- 약점 요약 (장 단위)
function chapterStats(ch) {
  const rows = {}, type = { mc: [0, 0], sa: [0, 0] };
  let skipped = 0;
  const wrong = [];
  D.nodes.filter(n => n.ch === ch).forEach(n => {
    n.q.forEach(id => {
      const r = S.res[id];
      if (r === undefined) return;
      const q = Q[id];
      if (r === -1) { skipped++; return; }
      const row = rows[q.s] = rows[q.s] || [0, 0];
      row[1]++; type[q.t][1]++;
      if (r === 1) { row[0]++; type[q.t][0]++; } else wrong.push({ id, node: n.id });
    });
  });
  return { rows, type, skipped, wrong };
}
const pct = a => a[1] ? a[0] / a[1] : null;
function verdict(st) {
  const total = st.type.mc[1] + st.type.sa[1];
  if (total < 4) return "아직 푼 문제가 적어서 판단하기 일러요. 문제를 더 풀면 여기에 약점이 나와요.";
  const mc = pct(st.type.mc), sa = pct(st.type.sa);
  let worst = null;
  Object.entries(st.rows).forEach(([s, a]) => { if (a[1] >= 2 && (!worst || a[0] / a[1] < worst[1])) worst = [s, a[0] / a[1]]; });
  const w = worst && worst[1] < 0.7 ? " 가장 약한 곳은 " + worst[0] + " " + D.sections[worst[0]] + "(" + Math.round(worst[1] * 100) + "%)예요." : "";
  const all = (st.type.mc[0] + st.type.sa[0]) / total;
  if (mc !== null && sa !== null) {
    if (mc >= 0.7 && sa < 0.5) return "보기를 고르는 문제는 풀리는데 직접 쓰는 문제에서 약해요. 용어를 눈으로만 보지 말고 손으로 써 보세요." + w;
    if (sa >= 0.7 && mc < 0.5) return "용어는 아는데 보기 중 옳은 것을 가리는 데서 약해요. 보기마다 왜 틀렸는지 따져 보세요." + w;
  }
  if (all < 0.5) return "개념부터 다시 봐야 해요. 카드를 슬라이드와 같이 다시 읽어 보세요." + w;
  if (all < 0.8) return "기본은 잡혔고 헷갈리는 곳이 남았어요." + w;
  return "이 장은 탄탄해요. 틀린 문제만 한 번 더 보면 돼요." + w;
}
