// 식 그리기: 글 속 \( \) 와 한 줄 통째 $$ $$ 사이의 LaTeX를 KaTeX로 그린다.
// 이 파일 앞에 katex.min.js와 contrib/auto-render.min.js를 defer로 불러 둬야 해요.
renderMathInElement(document.body, { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\(", right: "\\)", display: false }] });

// 그린 식 바로 뒤에 붙은 조사나 쉼표("α를", "β₁,")가 식과 떨어져 다음 줄 첫머리로 가지 않게 한 덩어리로 묶는다.
// 식 바로 앞의 여는 괄호도 같이 묶는다.
// 긴 식은 묶지 않는다. 묶으면 식 안에서 줄을 못 바꿔서 좁은 화면 밖으로 나간다.
const GLUE_UNDER = 0.5;      // 식의 너비가 문단 너비의 이 비율보다 작을 때만 묶는다
document.querySelectorAll(".katex").forEach(math => {
  if (math.closest(".katex-display")) return;
  const box = math.parentElement;      // KaTeX가 식마다 씌우는 span. 여기에 앞뒤 글자를 넣어 묶는다
  if (box.tagName !== "SPAN" || box.childNodes.length !== 1) return;
  const after = box.nextSibling, before = box.previousSibling;
  const tail = after?.nodeType === Node.TEXT_NODE ? after.data.match(/^\S+/)?.[0] : "";
  const opens = before?.nodeType === Node.TEXT_NODE && before.data.endsWith("(");
  if (!tail && !opens) return;
  const block = box.closest("p, li, dd, td, th") || box.parentElement;
  if (math.getBoundingClientRect().width > block.clientWidth * GLUE_UNDER) return;
  box.style.whiteSpace = "nowrap";
  if (opens) { before.data = before.data.slice(0, -1); box.prepend("("); }
  if (tail) { after.data = after.data.slice(tail.length); box.append(tail); }
});
