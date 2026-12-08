// 돌려 보기 칸: .run 안 textarea의 Python 코드를 이 페이지 안에서 돌린다.
// Python은 Pyodide(브라우저용 Python)를 처음 돌릴 때 한 번 받아 오고, 준비 코드는 boot.py에 있다.
// 칸의 글과 처음 코드는 전부 HTML에 있고 여기서는 줄 번호, 실행, 멈춤만 맡는다.
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
const NAME = "내 코드";   // boot.py의 NAME과 같아야 한다
const CAN_REST = "Suspending" in WebAssembly;   // 코드가 쉬는 틈에 화면을 그리는 기능(크롬, 엣지에 있다)

let python;   // { py, boot }를 주는 약속. 처음 돌릴 때 만든다
function startPython() {
  return python ??= (async () => {
    await new Promise((ok, fail) => {
      const tag = document.createElement("script");
      tag.src = PYODIDE + "pyodide.js"; tag.onload = ok; tag.onerror = () => fail(new Error("Python을 받아 오지 못했어요. 인터넷 연결을 확인해 주세요."));
      document.head.append(tag);
    });
    const py = await loadPyodide({ indexURL: PYODIDE });
    const boot = py.toPy({});
    py.runPython(await (await fetch("boot.py")).text(), { globals: boot });
    return { py, boot };
  })();
}

// 오류 글에서 Pyodide와 boot.py 속 줄은 빼고 내 코드에서 난 줄부터 보여 준다
function tidyError(message) {
  const lines = String(message).split("\n"), from = lines.findIndex(line => line.includes(`File "${NAME}"`));
  return (from < 0 ? lines : lines.slice(from)).filter(line => !line.includes('File "<exec>"')).join("\n").trim();
}

let busy = false;   // 한 번에 한 칸만 돈다
document.querySelectorAll(".run").forEach(run => {
  const code = run.querySelector("textarea"), nums = run.querySelector(".nums"), canvas = run.querySelector("canvas"), out = run.querySelector(".out");
  const [go, close, reset] = run.querySelectorAll(".run-nav button"), state = run.querySelector(".run-nav output");

  // 줄 번호를 코드 줄 수에 맞추고 코드 칸을 줄 수만큼 키운다
  function number() {
    const count = code.value.split("\n").length;
    code.rows = count;
    nums.textContent = Array.from({ length: count }, (_, k) => k + 1).join("\n");
  }
  code.addEventListener("input", number);
  // Tab은 네 칸 들여쓰기, Enter는 윗줄 들여쓰기를 이어 간다
  code.addEventListener("keydown", e => {
    if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    let text;
    if (e.key === "Tab") text = "    ";
    else if (e.key === "Enter") text = "\n" + code.value.slice(0, code.selectionStart).split("\n").pop().match(/^ */)[0];
    else return;
    e.preventDefault();
    code.setRangeText(text, code.selectionStart, code.selectionEnd, "end");
    number();
  });
  reset.addEventListener("click", () => { code.value = code.defaultValue; number(); });
  number();

  let asked = false;   // 창 닫기를 이미 한 번 눌렀는지
  const show = (text, bad) => { out.textContent = text; out.classList.toggle("err", !!bad); };

  go.addEventListener("click", async () => {
    if (busy) return;
    busy = true; go.disabled = true; show("");
    try {
      const uses = /\b(pygame|sleep)\b/.test(code.value);
      if (uses && !CAN_REST) throw new Error("이 브라우저에서는 움직이는 화면을 못 돌려요. 노트북의 크롬이나 엣지에서 열어 주세요.");
      state.textContent = "Python 켜는 중";
      const { py, boot } = await startPython();
      py.setStdout({ batched: line => show(out.textContent + line + "\n") });
      py.setStderr({ batched: line => show(out.textContent + line + "\n") });
      await py.loadPackagesFromImports(code.value, { messageCallback() {} });   // 받는 중이라는 글은 찍지 않는다
      if (canvas) py.canvas.setCanvas2D(canvas);
      boot.get("before_run")();
      state.textContent = "도는 중";
      if (close) { close.disabled = false; close.textContent = "창 닫기"; asked = false; }
      try {
        await py.runPythonAsync(code.value, { globals: py.toPy({ __name__: "__main__" }), filename: NAME });
        state.textContent = "끝났어요";
      } finally {
        boot.get("after_run")();
      }
    } catch (error) {
      const text = tidyError(error.message);
      if (text.includes("KeyboardInterrupt")) state.textContent = "멈췄어요";
      else { state.textContent = ""; show(out.textContent + text, true); }
    }
    busy = false; go.disabled = false;
    if (close) { close.disabled = true; close.textContent = "창 닫기"; }
  });

  // 창 닫기: 처음 누르면 게임 창의 X 단추처럼 QUIT 일을 넣고, 그래도 안 끝나면 다음엔 강제로 멈춘다
  close?.addEventListener("click", async () => {
    const { boot } = await startPython();
    boot.get(asked ? "force_stop" : "close_window")();
    asked = true; close.textContent = "강제로 멈추기";
  });
});
