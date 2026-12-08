// 인공지능입문 기말 모의고사 (모의고사 1과 2가 같이 쓴다)
// 문제와 답은 전부 index.html에 글자로 있다. 여기서는 세 가지만 한다.
//   1. 남은 시간 세기   2. 채점 표시 더하기   3. 한글 해석 켜고 끄기
// 모의고사 2의 객관식, 단답형 채점은 answer.js가 한다.

const EXAM_MINUTES = 120;
const LOW_TIME_MINUTES = 10;          // 이만큼 남으면 시계가 빨개진다
const PRESS_AGAIN_MS = 3000;          // 지우는 단추는 이 안에 한 번 더 눌러야 지운다

// 시험지마다 따로 저장한다. body에 data-save가 없으면 모의고사 1의 이름을 쓴다
const SAVE_NAME = document.body.dataset.save || "ai-mock";
const TIMER_KEY = `${SAVE_NAME}-timer`;    // { left: 남은 초, endsAt: 돌아가는 중이면 끝나는 시각 }
const MARKS_KEY = `${SAVE_NAME}-marks`;    // 표시한 채점 줄 이름들
const KO_KEY = "ai-quiz-ko";               // 복습 노트 퀴즈와 같이 쓴다. "1"이면 해석을 보인다

// 복습 노트의 모의고사 탭은 이 쪽을 틀(iframe)에 담아 보여 준다. 그때는 위쪽 띠의 '복습 노트로'를 숨긴다 (mock.css의 .framed)
document.documentElement.classList.toggle("framed", window.top !== window);

// 저장이 막힌 브라우저(사생활 보호 창 등)에서도 페이지는 돌아가게 한다
function load(key, fallback) {
  try {
    const text = localStorage.getItem(key);
    return text === null ? fallback : JSON.parse(text);
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

// 한 번 누르면 단추 글이 askLabel로 바뀌고, 그 안에 다시 눌러야 action을 한다
function askTwice(button, askLabel, action) {
  const label = button.textContent;
  let armed = null;
  button.addEventListener("click", () => {
    if (armed) {
      clearTimeout(armed);
      armed = null;
      button.textContent = label;
      action();
      return;
    }
    button.textContent = askLabel;
    armed = setTimeout(() => {
      armed = null;
      button.textContent = label;
    }, PRESS_AGAIN_MS);
  });
}

// ---------- 1. 남은 시간
const clock = document.getElementById("clock");
const timerToggle = document.getElementById("timer-toggle");
const timerReset = document.getElementById("timer-reset");

const fullSeconds = EXAM_MINUTES * 60;
const freshTimer = { left: fullSeconds, endsAt: null };

// 저장된 값이 깨져 있으면(숫자가 아니거나 빠져 있으면) 처음 상태로 본다
function savedTimer() {
  const saved = load(TIMER_KEY, null);
  const usable = saved && Number.isFinite(saved.left) && (saved.endsAt === null || Number.isFinite(saved.endsAt));
  return usable ? saved : freshTimer;
}

let timer = savedTimer();
let ticking = null;

function secondsLeft() {
  if (!timer.endsAt) return timer.left;
  return Math.max(0, Math.round((timer.endsAt - Date.now()) / 1000));
}

function showTimer() {
  const left = secondsLeft();
  const minutes = String(Math.floor(left / 60)).padStart(2, "0");
  const seconds = String(left % 60).padStart(2, "0");
  clock.textContent = `${minutes}:${seconds}`;
  clock.classList.toggle("low", left <= LOW_TIME_MINUTES * 60);

  if (left === 0) {
    stopTicking();
    timer = { left: 0, endsAt: null };
    save(TIMER_KEY, timer);
    timerToggle.textContent = "시간 끝";
    timerToggle.disabled = true;
    return;
  }
  timerToggle.disabled = false;
  timerToggle.textContent = timer.endsAt ? "멈춤" : left === fullSeconds ? "시작" : "이어서";
}

function startTicking() {
  if (!ticking) ticking = setInterval(showTimer, 500);
}

function stopTicking() {
  clearInterval(ticking);
  ticking = null;
}

timerToggle.addEventListener("click", () => {
  if (timer.endsAt) {
    timer = { left: secondsLeft(), endsAt: null };
    stopTicking();
  } else {
    timer = { left: timer.left, endsAt: Date.now() + timer.left * 1000 };
    startTicking();
  }
  save(TIMER_KEY, timer);
  showTimer();
});

askTwice(timerReset, "한 번 더 누르면 처음부터", () => {
  stopTicking();
  timer = { left: fullSeconds, endsAt: null };
  save(TIMER_KEY, timer);
  showTimer();
});

if (timer.endsAt) startTicking();
showTimer();

// ---------- 2. 채점 표시
// 채점 줄 이름은 "문제 id-그 문제 안에서 몇 번째 줄"이다. 예: q10-3
const marks = [...document.querySelectorAll(".mark input")];
const totalOutputs = [document.getElementById("total"), document.getElementById("total-top")];

marks.forEach((box) => {
  const problem = box.closest(".problem");
  const order = [...problem.querySelectorAll(".mark input")].indexOf(box) + 1;
  box.name = `${problem.id}-${order}`;
});

function pointsOf(boxes) {
  return boxes.filter((box) => box.checked).reduce((sum, box) => sum + Number(box.dataset.pt), 0);
}

// 점수 칸은 어느 채점 줄을 더할지 스스로 말한다.
//   data-score="4"         data-chapter="4" 안에 있는 줄 (장별)
//   data-part-score="mc"   data-part="mc" 안에 있는 줄 (유형별, 모의고사 2)
function showScores() {
  document.querySelectorAll("output[data-score]").forEach((output) => {
    const inChapter = (box) => box.closest("[data-chapter]").dataset.chapter === output.dataset.score;
    output.textContent = pointsOf(marks.filter(inChapter));
  });
  document.querySelectorAll("output[data-part-score]").forEach((output) => {
    const inPart = (box) => box.closest("[data-part]").dataset.part === output.dataset.partScore;
    output.textContent = pointsOf(marks.filter(inPart));
  });
  totalOutputs.forEach((output) => (output.textContent = pointsOf(marks)));
}

const loadedMarks = load(MARKS_KEY, []);
const savedMarks = Array.isArray(loadedMarks) ? loadedMarks : [];
marks.forEach((box) => {
  box.checked = savedMarks.includes(box.name);
  box.addEventListener("change", () => {
    save(MARKS_KEY, marks.filter((each) => each.checked).map((each) => each.name));
    showScores();
  });
});
showScores();

askTwice(document.getElementById("marks-clear"), "한 번 더 누르면 지워요", () => {
  marks.forEach((box) => (box.checked = false));
  save(MARKS_KEY, []);
  showScores();
  document.dispatchEvent(new Event("marks-cleared"));   // answer.js가 듣고 고른 답도 지운다
});

// ---------- 3. 한글 해석
const koToggle = document.getElementById("ko-toggle");

function showKorean(show) {
  document.documentElement.classList.toggle("hide-ko", !show);
  koToggle.setAttribute("aria-pressed", String(show));
  koToggle.textContent = show ? "한글 해석 숨기기" : "한글 해석 보기";
}

// 이 키는 복습 노트가 따옴표 없이 "1", "0"으로 적는다. JSON으로 읽으면 숫자 1, 0이 된다
showKorean(load(KO_KEY, 0) === 1);

koToggle.addEventListener("click", () => {
  const show = document.documentElement.classList.contains("hide-ko");
  save(KO_KEY, show ? 1 : 0);
  showKorean(show);
});
