// 게임 코드 칸: .bench 하나가 코드 편집, 게임 화면, 출력, 해 볼 일을 한 덩어리로 맡아요.
// 글과 처음 코드는 전부 HTML에 있어요(언어마다 textarea[data-code="gdscript"|"csharp"]).
// 엔진은 언어마다 파일 하나: learn/play/gd/gd.js, learn/play/cs/cs.js. 둘 다 같은 약속을 지켜요.
//   create(host, { log(text, kind, line), fields(list), status(text) }) -> { lang, run(code, scene), stop(), set(name, value), destroy() }
// 해 볼 일 li: data-line(GDScript 줄), data-line-cs(C# 줄), data-expect, data-expect-cs, data-saw, data-saw-cs.
//   expect는 그 줄에 들어 있어야 할 글. /로 감싸면 정규식. 없으면 처음 코드에서 그 줄이 바뀌기만 하면 돼요.
//   saw는 출력(print, Debug.Log)에 나와야 할 글(정규식 글자). 있으면 실행해서 그 글이 찍혀야 끝난 일로 쳐요.
//   li 안의 [data-lang]은 그 언어일 때만 보여요(CSS). 마지막의 .after는 일을 다 하면 나타나요.
const ENGINE_FILES = { gdscript: "../play/gd/gd.js", csharp: "../play/cs/cs.js" };
const LANG_NAMES = { gdscript: "GDScript", csharp: "C#" };
const LINE_ATTR = { gdscript: "data-line", csharp: "data-line-cs" };
const EXPECT_ATTR = { gdscript: "data-expect", csharp: "data-expect-cs" };
const SAW_ATTR = { gdscript: "data-saw", csharp: "data-saw-cs" };
const MAX_LOG_LINES = 200;
const INDENT = "    ";   // Tab 한 번. GDScript는 탭과 띄어쓰기를 섞으면 안 돼서 코드는 모두 띄어쓰기 네 칸으로 둬요

const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

document.querySelectorAll(".bench").forEach(root => {
  const $ = selector => root.querySelector(selector);
  const edit = $(".edit"), scroller = $(".code"), nums = $(".nums"), rows = $(".rows");
  const hostBox = $(".screen"), veil = $(".veil"), fieldBox = $(".fields"), log = $(".log"), state = $(".state");
  const [goButton, stopButton, resetButton] = root.querySelectorAll(".keys button");
  const langButtons = [...root.querySelectorAll(".langs button")];
  const tasks = [...root.querySelectorAll(".tasks li")];
  const after = $(".after");

  // 처음 코드는 "언어" 또는 "언어:장면" 자리에 있어요. 장면을 고를 수 있는 쪽(놀이터)은 textarea[data-scene]을 장면마다 둬요
  const original = {};
  root.querySelectorAll("textarea[data-code]").forEach(box => { original[box.dataset.scene ? `${box.dataset.code}:${box.dataset.scene}` : box.dataset.code] = box.value; });
  const typed = { ...original };   // 지금 코드(언어나 장면을 바꿨다 돌아와도 남아 있게)
  const sceneSelect = $(".bar select");
  const slot = (name = lang) => sceneSelect ? `${name}:${sceneSelect.value}` : name;
  let lang = root.dataset.lang;
  let wrongLines = new Set();
  let lastRunOk = false;
  let printed = [];   // 이번 실행에서 찍힌 글(해 볼 일의 saw가 여기서 찾아요)
  const sawEver = { gdscript: new Set(), csharp: new Set() };   // saw를 한 번 채운 일. 키를 눌러야 찍히는 글이 다음 실행에서 사라져도 끝난 채로 둬요

  const engines = {};   // 언어 -> 엔진을 만드는 약속
  const loaded = {};    // 언어 -> 다 켜진 엔진(켜는 중에 언어를 바꿔도 기다리지 않게 따로 둬요)
  const hosts = {};     // 언어 -> 그 엔진의 화면 칸(HTML의 .host[data-lang])
  root.querySelectorAll(".host").forEach(host => { hosts[host.dataset.lang] = host; });
  const idleText = veil.textContent;   // 아직 안 돌렸을 때 화면에 보이는 글(HTML에 있어요)

  // ---- 코드 칸 ----
  const lineHeight = () => parseFloat(getComputedStyle(edit).lineHeight);
  const linesOf = () => edit.value.split("\n");

  function fit() {
    const count = linesOf().length;
    edit.rows = count;
    edit.style.width = "0";
    edit.style.width = Math.max(edit.scrollWidth, scroller.clientWidth - nums.offsetWidth) + "px";
    while (nums.children.length < count) { nums.append(make("span", "", nums.children.length + 1)); rows.append(make("span")); }
    while (nums.children.length > count) { nums.lastChild.remove(); rows.lastChild.remove(); }
  }

  function taskLine(task) { return Number(task.getAttribute(LINE_ATTR[lang])) || 0; }

  // 줄마다 색: 해 볼 줄, 바뀐 줄, 오류 줄
  function paint() {
    const now = linesOf(), before = (original[slot()] ?? "").split("\n");
    const current = tasks.find(task => task.dataset.state === "current");
    const aimed = current ? taskLine(current) : 0;
    const sameShape = now.length === before.length;
    [...nums.children].forEach((num, k) => {
      const line = k + 1, aim = line === aimed, wrong = wrongLines.has(line);
      num.className = [aim && "aim", wrong && "wrong", sameShape && now[k] !== before[k] && "changed"].filter(Boolean).join(" ");
      rows.children[k].className = aim ? "aim" : wrong ? "wrong" : "";
    });
  }

  function onType() { fit(); wrongLines = new Set(); paint(); }

  function jump(line) {
    const rowsText = linesOf();
    if (!line || line > rowsText.length) return;
    const start = rowsText.slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0);
    edit.focus({ preventScroll: true });
    edit.setSelectionRange(start, start + rowsText[line - 1].length);
    scroller.scrollTop = Math.max(0, (line - 3) * lineHeight());
  }

  edit.addEventListener("input", () => { typed[slot()] = edit.value; onType(); });
  edit.addEventListener("keydown", event => {
    if (event.isComposing) return;
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); run(); return; }
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    let text;
    if (event.key === "Tab") text = INDENT;
    else if (event.key === "Enter") {
      const before = edit.value.slice(0, edit.selectionStart).split("\n").pop();
      text = "\n" + before.match(/^ */)[0] + (lang === "gdscript" && /:\s*$/.test(before) ? INDENT : "");
    } else return;
    event.preventDefault();
    edit.setRangeText(text, edit.selectionStart, edit.selectionEnd, "end");
    edit.dispatchEvent(new Event("input"));
  });

  // ---- 출력 ----
  const say = (text, kind = "print", line = null) => {
    const item = make("li", kind), place = make(line ? "button" : "span", "at", line ? `줄 ${line}` : "");
    if (line) { place.type = "button"; place.addEventListener("click", () => jump(line)); }
    item.append(place, make("span", "text", text));
    if (kind === "print") printed.push(text);
    log.append(item);
    while (log.children.length > MAX_LOG_LINES) log.firstChild.remove();   // 프레임마다 찍는 코드가 화면을 먹지 않게 오래된 줄부터 지워요
    log.scrollTop = log.scrollHeight;
  };
  const setState = (text, bad = false) => { state.textContent = text; state.classList.toggle("bad", bad); };

  // ---- 엔진 ----
  const hooksFor = name => ({
    log: (text, kind, line) => {
      if (name !== lang) return;
      say(text, kind, line);
      if (line && kind === "error") { wrongLines.add(line); paint(); }   // 도는 중에 난 오류도 그 줄에 표시
      if (kind === "print") checkTasks();
    },
    status: text => { if (name === lang) { veil.textContent = text; setState(text); } },
    fields: list => { if (name === lang) showFields(list, name); },
  });

  function getEngine(name) {
    if (!engines[name]) {
      engines[name] = import(ENGINE_FILES[name]).then(module => module.create(hosts[name], hooksFor(name))).then(engine => (loaded[name] = engine)).catch(error => {
        engines[name] = null;
        throw error;
      });
    }
    return engines[name];
  }

  function showFields(list, name) {
    fieldBox.replaceChildren(...list.map(field => {
      const label = make("label"), output = make("output");
      const input = make("input");
      if (field.type === "bool") { input.type = "checkbox"; input.checked = !!field.value; output.textContent = ""; }
      else {
        input.type = "range"; input.min = field.min; input.max = field.max; input.step = field.step; input.value = field.value;
        output.textContent = field.value;
      }
      input.addEventListener("input", async () => {
        const value = field.type === "bool" ? input.checked : Number(input.value);
        output.textContent = field.type === "bool" ? "" : value;
        loaded[name]?.set(field.name, value);
      });
      label.append(make("span", "", field.name), input, output);
      return label;
    }));
  }

  async function run() {
    if (goButton.disabled) return;
    goButton.disabled = true;
    const mine = lang;   // 기다리는 사이에 언어를 바꾸면 그 결과는 버려요
    log.replaceChildren(); printed = []; wrongLines = new Set(); paint();
    veil.textContent = engines[lang] ? "" : "엔진을 켜는 중";
    setState("켜는 중");
    try {
      const engine = await getEngine(mine);
      if (mine !== lang) return;
      veil.textContent = "";
      setState("도는 중");
      stopButton.disabled = false;
      const result = await engine.run(edit.value, sceneSelect?.value ?? root.dataset.scene);
      if (mine !== lang) return;
      result.errors.forEach(error => say(error.message, error.kind === "warn" ? "warn" : "error", error.line));
      wrongLines = new Set(result.errors.filter(error => error.line && error.kind !== "warn").map(error => error.line));
      lastRunOk = result.ok && result.errors.every(error => error.kind === "warn");
      setState(lastRunOk ? "도는 중" : `오류 ${result.errors.length}개`, !lastRunOk);
      stopButton.disabled = !result.ok;   // 장면이 서 있는 동안은 멈출 수 있어요
      paint();
      checkTasks();
    } catch (error) {
      if (mine !== lang) return;
      veil.textContent = "";
      say(`${LANG_NAMES[lang]} 엔진을 켜지 못했어요. ${error.message}`, "error");
      setState("켜지 못했어요", true);
    }
    goButton.disabled = false;
  }

  function stop() {
    loaded[lang]?.stop();
    stopButton.disabled = true;
    setState("멈췄어요");
    fieldBox.replaceChildren();
  }

  // ---- 해 볼 일 ----
  function expectMet(task, line) {
    const text = linesOf()[line - 1] ?? "";
    const want = task.getAttribute(EXPECT_ATTR[lang]);
    if (!want) return text !== (original[slot()].split("\n")[line - 1] ?? "");
    const regex = want.match(/^\/(.*)\/$/);
    return regex ? new RegExp(regex[1]).test(text) : text.includes(want);
  }

  function sawMet(task) {
    const want = task.getAttribute(SAW_ATTR[lang]);
    return !want || printed.some(text => new RegExp(want).test(text));
  }

  function checkTasks() {
    let found = false, shown = 0;
    tasks.forEach(task => {
      const line = taskLine(task);
      task.hidden = !line;
      if (!line) return;
      shown++;
      task.dataset.at = line;
      const fixed = lastRunOk && expectMet(task, line);
      if (fixed && sawMet(task)) sawEver[lang].add(task);
      const done = fixed && sawEver[lang].has(task);
      task.dataset.state = done ? "done" : found ? "todo" : "current";
      if (!done) found = true;
    });
    if (after) after.hidden = found || !shown;
    paint();
  }
  tasks.forEach(task => task.addEventListener("click", event => { if (!event.target.closest("details")) jump(taskLine(task)); }));

  // ---- 언어와 장면 ----
  function pickLang(name) {
    lang = name;
    root.dataset.lang = name;
    langButtons.forEach(button => button.setAttribute("aria-selected", String(button.dataset.lang === name)));
    Object.entries(hosts).forEach(([key, host]) => { host.hidden = key !== name; });
    edit.value = typed[slot(name)];
    log.replaceChildren(); fieldBox.replaceChildren(); printed = []; wrongLines = new Set(); lastRunOk = false;
    stopButton.disabled = true; goButton.disabled = false;
    veil.textContent = idleText;
    setState("");
    fit(); checkTasks();
  }
  langButtons.forEach(button => button.addEventListener("click", () => {
    if (button.dataset.lang === lang) return;
    loaded[lang]?.stop();
    pickLang(button.dataset.lang);
  }));
  sceneSelect?.addEventListener("change", () => {
    loaded[lang]?.stop();
    stopButton.disabled = true; fieldBox.replaceChildren(); lastRunOk = false; wrongLines = new Set();
    edit.value = typed[slot()];
    log.replaceChildren(); printed = []; veil.textContent = idleText; setState("");
    fit(); checkTasks();
  });

  goButton.addEventListener("click", run);
  stopButton.addEventListener("click", stop);
  resetButton.addEventListener("click", () => { sawEver[lang].clear(); typed[slot()] = original[slot()]; edit.value = original[slot()]; wrongLines = new Set(); lastRunOk = false; fit(); checkTasks(); });
  // 엔진은 실행을 처음 누를 때 받아요(Godot 약 10MB, C# 약 9MB)
  addEventListener("resize", fit);

  pickLang(lang);
});
