// 발표 대본 페이지의 동작: 쪽별 시간과 누적 시간 계산, 타이머, 고친 대본 저장, 복사.
// 대본 글 자체는 script.html에 있다. 여기서는 숫자와 상태만 바꾼다.

const CHARS_PER_SECOND = 5;            // 소리 내어 읽는 빠르기. 공백을 뺀 글자 수 기준
const TURN_SECONDS = 2;                // 쪽을 넘기는 틈
const ROUND_TO_SECONDS = 5;            // 시간은 5초 단위로 보여 준다
const CONFIRM_WAIT_MS = 4000;          // '정말 되돌리기' 단추가 떠 있는 시간
const COPIED_SHOW_MS = 2000;

// 뒤에 쪽 번호가 붙는다. 대본 페이지마다 따로 저장하려고 body의 data-say-key를 먼저 본다(없으면 7분판 원래 대본)
const KEY_SAY = document.body.dataset.sayKey || "ai-data-talk:7min:say:";

const cues = [...document.querySelectorAll(".cue")];

// 저장소를 못 쓰는 브라우저(사생활 보호 창 등)에서도 페이지는 그대로 돌아가게 한다
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* 저장 없이 계속 */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* 저장 없이 계속 */ } },
};

const pageOf = cue => cue.id.slice(1);
const sayOf = cue => cue.querySelector(".say");
const titleOf = cue => cue.querySelector("h3").textContent.replace(/^(\d+쪽)/, "$1 ");
const isExtra = cue => Boolean(cue.closest(".extra"));      // 질문이 나오면 꺼낼 쪽은 발표 시간에 넣지 않는다

const paragraphsOf = say => say.innerText.split(/\n+/).map(line => line.trim()).filter(Boolean);

function fill(say, lines) {
  say.replaceChildren(...lines.map(line => {
    const p = document.createElement("p");
    p.textContent = line;
    return p;
  }));
}

// 시간
const roundSeconds = seconds => Math.max(ROUND_TO_SECONDS, Math.round(seconds / ROUND_TO_SECONDS) * ROUND_TO_SECONDS);
const pad = number => String(number).padStart(2, "0");

function secondsOf(cue) {
  const speaking = sayOf(cue).textContent.replace(/\s/g, "").length / CHARS_PER_SECOND;
  return speaking + (isExtra(cue) ? 0 : TURN_SECONDS);
}

function timeText(seconds) {
  const rounded = roundSeconds(seconds);
  const minutes = Math.floor(rounded / 60);
  const rest = rounded % 60;
  if (!minutes) return `약 ${rest}초`;
  return rest ? `약 ${minutes}분 ${rest}초` : `약 ${minutes}분`;
}

function clockText(seconds) {
  return `${pad(Math.floor(seconds / 60))}:${pad(Math.floor(seconds % 60))}`;
}

function showTimes() {
  let total = 0;
  for (const cue of cues) {
    const seconds = secondsOf(cue);
    cue.querySelector(".cue-time").textContent = timeText(seconds);
    if (isExtra(cue)) continue;
    total += seconds;
    cue.querySelector(".cue-until").textContent = `여기까지 ${clockText(roundSeconds(total))}`;
  }
  document.getElementById("total-time").textContent = timeText(total);
}

// 고친 대본
const original = new Map(cues.map(cue => [cue, paragraphsOf(sayOf(cue))]));

function saveSay(cue) {
  const now = paragraphsOf(sayOf(cue));
  const same = now.join("\n") === original.get(cue).join("\n");
  if (same) store.remove(KEY_SAY + pageOf(cue));
  else store.set(KEY_SAY + pageOf(cue), JSON.stringify(now));
}

for (const cue of cues) {
  const say = sayOf(cue);
  const saved = store.get(KEY_SAY + pageOf(cue));
  if (saved) {
    try { fill(say, JSON.parse(saved)); } catch { store.remove(KEY_SAY + pageOf(cue)); }
  }
  say.addEventListener("input", () => { saveSay(cue); showTimes(); });
  // 고치다 보면 문단 틀이 흐트러지므로 손을 떼면 문단으로 다시 세운다
  say.addEventListener("blur", () => fill(say, paragraphsOf(say)));
}

const resetButton = document.getElementById("reset");
const resetYesButton = document.getElementById("reset-yes");
let confirmTimer = 0;

function closeConfirm() {
  clearTimeout(confirmTimer);
  resetYesButton.hidden = true;
  resetButton.hidden = false;
}

resetButton.addEventListener("click", () => {
  resetButton.hidden = true;
  resetYesButton.hidden = false;
  resetYesButton.focus();
  confirmTimer = setTimeout(closeConfirm, CONFIRM_WAIT_MS);
});

resetYesButton.addEventListener("click", () => {
  for (const cue of cues) {
    fill(sayOf(cue), original.get(cue));
    store.remove(KEY_SAY + pageOf(cue));
  }
  closeConfirm();
  showTimes();
});

// 타이머
const clock = document.getElementById("clock");
const goButton = document.getElementById("clock-go");
let startedAt = 0;      // 돌고 있을 때 시작한 시각(ms), 멈춰 있으면 0
let keptMs = 0;         // 멈추기 전까지 쌓인 시간
let ticker = 0;

function showClock() {
  const ms = keptMs + (startedAt ? Date.now() - startedAt : 0);
  clock.textContent = clockText(ms / 1000);
}

function stopClock() {
  if (!startedAt) return;
  keptMs += Date.now() - startedAt;
  startedAt = 0;
  clearInterval(ticker);
  goButton.classList.remove("running");
}

goButton.addEventListener("click", () => {
  if (startedAt) return stopClock();
  startedAt = Date.now();
  ticker = setInterval(showClock, 250);
  goButton.classList.add("running");
});

document.getElementById("clock-zero").addEventListener("click", () => {
  stopClock();
  keptMs = 0;
  showClock();
});

// 복사
const copiedNote = document.getElementById("copied");

function scriptText() {
  return cues
    .map(cue => `${titleOf(cue)}\n${paragraphsOf(sayOf(cue)).join("\n")}`)
    .join("\n\n");
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  // 파일로 바로 연 페이지처럼 클립보드 API가 막힌 곳에서 쓰는 옛 방법
  const box = document.createElement("textarea");
  box.value = text;
  box.style.position = "fixed";
  box.style.opacity = "0";
  document.body.append(box);
  box.select();
  document.execCommand("copy");
  box.remove();
}

document.getElementById("copy").addEventListener("click", async () => {
  await copyText(scriptText());
  copiedNote.hidden = false;
  setTimeout(() => { copiedNote.hidden = true; }, COPIED_SHOW_MS);
});

showTimes();
