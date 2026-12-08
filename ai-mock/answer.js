// 인공지능입문 기말 모의고사 2: 객관식과 단답형 채점
// mock.js 다음에 불러온다. load, save, askTwice, SAVE_NAME은 mock.js 것을 쓴다.
// 정답은 2/index.html에 있다.
//   객관식: 맞는 선지의 input에 data-right. 맞는 것이 없으면 None of these의 input에 data-right.
//   단답형: input의 data-accept에 인정하는 답을 |로 나눠 적는다.
// 채점하면 문제마다 답과 해설 안의 채점 줄(.mark)을 켜거나 끈다. 점수를 더하고 저장하는 일은 mock.js가 한다.

const ANSWERS_KEY = `${SAVE_NAME}-answers`;   // { picked: [고른 선지 이름], typed: { 문제 id: 적은 글 }, graded: 채점했는지 }

const optionBoxes = [...document.querySelectorAll(".option input")];
const shortFields = [...document.querySelectorAll("input.short")];
const gradeButton = document.getElementById("grade");
const autoGraded = [...document.querySelectorAll(".problem")].filter((problem) => problem.querySelector(".option, .short"));

optionBoxes.forEach((box) => (box.name = `${box.closest(".problem").id}-${box.value}`));
shortFields.forEach((field) => (field.name = field.closest(".problem").id));

// ---------- 고른 답 저장하고 되살리기
const blank = { picked: [], typed: {}, graded: false };
const loaded = load(ANSWERS_KEY, blank);
const usable = loaded && Array.isArray(loaded.picked) && loaded.typed && typeof loaded.typed === "object";
let graded = usable ? loaded.graded === true : false;

if (usable) {
  optionBoxes.forEach((box) => (box.checked = loaded.picked.includes(box.name)));
  shortFields.forEach((field) => (field.value = loaded.typed[field.name] || ""));
}

function saveAnswers() {
  save(ANSWERS_KEY, {
    picked: optionBoxes.filter((box) => box.checked).map((box) => box.name),
    typed: Object.fromEntries(shortFields.map((field) => [field.name, field.value])),
    graded,
  });
}

// None of these와 다른 선지는 같이 고를 수 없다
optionBoxes.forEach((box) => {
  box.addEventListener("change", () => {
    if (box.checked) {
      const sameProblem = optionBoxes.filter((other) => other !== box && other.closest(".problem") === box.closest(".problem"));
      const clashes = (other) => box.value === "none" || other.value === "none";
      sameProblem.filter(clashes).forEach((other) => (other.checked = false));
    }
    saveAnswers();
  });
});

shortFields.forEach((field) => field.addEventListener("input", saveAnswers));

// ---------- 맞았는지 보기
// 객관식: 선지마다 "골랐는가"와 "맞는 선지인가"가 전부 같아야 맞다
function isChoiceRight(problem) {
  return [...problem.querySelectorAll(".option input")].every((box) => box.checked === box.hasAttribute("data-right"));
}

// 단답형: 대소문자, 빈칸, 붙임표, 끝 마침표는 무시하고 견준다
function tidy(text) {
  return text.toLowerCase().replace(/[\s\-_]/g, "").replace(/\.$/, "");
}

function isShortRight(field) {
  const typed = tidy(field.value);
  return typed !== "" && field.dataset.accept.split("|").some((answer) => tidy(answer) === typed);
}

function isRight(problem) {
  const field = problem.querySelector("input.short");
  return field ? isShortRight(field) : isChoiceRight(problem);
}

// ---------- 채점
// 채점한 모습: 답 칸을 잠그고 문제마다 맞음, 틀림을 붙인다. 색과 꼬리표는 mock.css의 .graded가 한다
function showGraded() {
  document.body.classList.toggle("graded", graded);
  [...optionBoxes, ...shortFields].forEach((input) => (input.disabled = graded));
  autoGraded.forEach((problem) => {
    problem.classList.toggle("is-right", graded && isRight(problem));
    problem.classList.toggle("is-wrong", graded && !isRight(problem));
  });
}

askTwice(gradeButton, "한 번 더 누르면 채점해요", () => {
  autoGraded.forEach((problem) => {
    const mark = problem.querySelector(".mark input");
    mark.checked = isRight(problem);
    mark.dispatchEvent(new Event("change"));   // mock.js가 점수를 더하고 저장한다
  });
  graded = true;
  saveAnswers();
  showGraded();
});

// "답과 채점 지우고 처음부터"를 두 번 누르면 mock.js가 알려 준다
document.addEventListener("marks-cleared", () => {
  optionBoxes.forEach((box) => (box.checked = false));
  shortFields.forEach((field) => (field.value = ""));
  graded = false;
  saveAnswers();
  showGraded();
});

showGraded();
