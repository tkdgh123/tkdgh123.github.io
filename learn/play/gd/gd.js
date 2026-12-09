// Godot(GDScript) 엔진 어댑터. 셀 틀(learn/frame/bench.js)과 맞춘 약속은 그 파일 맨 위 글에 있어요.
//   create(host, hooks) -> engine { lang, run(code, scene), stop(), set(name, value), destroy() }
// 엔진은 godot.js / godot.wasm / godot.pck (스레드 없는 웹 내보내기). 프로젝트 원본은 study-map-tools/play/godot.
const FOLDER = new URL("./", import.meta.url);
const NAME = "godot";   // 내보낸 파일의 이름(godot.js, godot.wasm, godot.pck)
const BRIDGE = "__gdBridge";   // main.gd 가 이 이름의 전역 객체에 함수를 달아요

let shared;   // 한 페이지에 Godot 하나만 켜요. 처음 만들 때 한 번 받아 오고 다음부터는 같은 걸 써요

function loadScript(src) {
  return new Promise((ok, fail) => {
    const tag = document.createElement("script");
    tag.src = src; tag.onload = ok; tag.onerror = () => fail(new Error("Godot 엔진을 받지 못했어요. 인터넷 연결을 확인해 주세요."));
    document.head.append(tag);
  });
}

// while true 안에 break, await, return이 하나도 없으면 탭이 멈추니까 돌리기 전에 막아요
function findEndlessLoop(code) {
  const lines = code.split("\n");
  const indentOf = line => line.match(/^\s*/)[0].replace(/\t/g, "    ").length;
  for (let k = 0; k < lines.length; k++) {
    if (!/^\s*while\s+(true|1|\(true\))\s*:/.test(lines[k])) continue;
    const base = indentOf(lines[k]);
    let exits = false;
    for (let j = k + 1; j < lines.length; j++) {
      if (lines[j].trim() && indentOf(lines[j]) <= base) break;
      if (/\b(break|await|return)\b/.test(lines[j])) { exits = true; break; }
    }
    if (!exits) return k + 1;
  }
  return 0;
}

function boot(host, hooks) {
  return shared ??= (async () => {
    const waiting = new Map();   // run 한 번마다 id 하나, 결과가 오면 그 약속을 풀어요
    const state = { hooks, ready: null, nextId: 1 };
    const bridge = window[BRIDGE] = {};
    const ready = new Promise(ok => { state.ready = ok; });
    bridge.emit = text => {
      const msg = JSON.parse(text);
      if (msg.type === "ready") state.ready();
      else if (msg.type === "log") state.hooks.log(msg.text, msg.kind, msg.line);
      else if (msg.type === "result") { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); }
    };
    await loadScript(new URL(NAME + ".js", FOLDER).href);
    const canvas = document.createElement("canvas");
    canvas.id = "gd-canvas"; canvas.className = "gd-canvas";   // 엔진이 id로 캔버스를 찾아요
    canvas.tabIndex = 0;
    host.append(canvas);
    state.canvas = canvas;
    // 크기 정책 0에서는 엔진이 캔버스의 width, height 속성을 그대로 따라가요. 칸 크기가 바뀌면 여기서 맞춰 줘요
    state.fit = () => {
      const { clientWidth, clientHeight } = canvas.parentElement, ratio = devicePixelRatio || 1;
      if (!clientWidth || !clientHeight) return;
      canvas.width = Math.round(clientWidth * ratio);
      canvas.height = Math.round(clientHeight * ratio);
    };
    new ResizeObserver(() => state.fit()).observe(host);
    state.fit();
    const engine = new Engine({
      executable: new URL(NAME, FOLDER).href,
      canvas,
      canvasResizePolicy: 0,   // 0이면 엔진이 캔버스의 CSS 크기를 따라가요(2는 창 전체로 키워 버려요)
      focusCanvas: false,
      onProgress: (now, all) => state.hooks.status(all ? `Godot 받는 중 ${Math.round(now / all * 100)}%` : "Godot 받는 중"),
      onPrint: () => {},        // print는 Logger로 받아요
      onPrintError: () => {},
    });
    state.hooks.status("Godot 받는 중");
    await engine.startGame({ executable: new URL(NAME, FOLDER).href, mainPack: new URL(NAME + ".pck", FOLDER).href });
    await ready;
    state.hooks.status("");
    state.run = (code, scene) => new Promise(ok => {
      const id = String(state.nextId++);
      waiting.set(id, ok);
      bridge.run(code, scene, id);
    });
    state.bridge = bridge;
    return state;
  })();
}

export async function create(host, hooks) {
  const state = await boot(host, hooks);
  state.hooks = hooks;   // 틀이 새로 만들어졌으면 받는 쪽도 새로
  if (state.canvas.parentElement !== host) { host.append(state.canvas); state.fit(); }
  state.canvas.hidden = false;
  return {
    lang: "gdscript",
    async run(code, scene) {
      const loopLine = findEndlessLoop(code);
      if (loopLine) {
        return { ok: false, errors: [{ line: loopLine, col: 0, message: "while true 안에 break나 await가 없으면 화면이 멈춰요. 안에 break를 넣어 주세요." }] };
      }
      const result = await state.run(code, scene);
      hooks.fields(result.fields ?? []);
      return { ok: result.ok, errors: result.errors.map(e => ({ line: e.line, col: e.col ?? 0, message: e.message, kind: e.kind })) };
    },
    stop() { state.bridge.stop(); hooks.fields([]); },
    set(name, value) { state.bridge.set_value(name, value); },
    destroy() { state.bridge.stop(); state.canvas.hidden = true; },
  };
}
