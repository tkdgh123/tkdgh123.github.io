// C# 실습 칸 엔진. 학습자 C#을 Roslyn으로 브라우저 안에서 컴파일하고 Unity 이름을 흉내 낸 2D 엔진으로 돌려요.
// 쓰는 법: const engine = await create(host, { log, fields, status }); await engine.run(code, 'ball');

const FRAME_TIMEOUT_MS = 1500;     // 실행 중 워커가 이만큼 답이 없으면 무한 반복으로 보고 끊어요
const COMPILE_TIMEOUT_MS = 90000;  // 처음 컴파일은 오래 걸려요
const VIEW_W = 1280, VIEW_H = 720; // Unity 화면 크기 (16:9)
const STRIDE = 11;

export async function create(host, hooks) {
  const h = { log() {}, fields() {}, status() {}, ...hooks };
  const canvas = document.createElement('canvas');
  canvas.tabIndex = 0;
  canvas.style.cssText = 'display:block;position:absolute;outline:none;background:#0d1118';
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  let worker = null;
  let ready = null;           // 워커가 준비되면 끝나는 Promise
  let running = false;        // 게임 루프가 도는 중
  let phase = 'idle';         // idle | compiling | starting | running | stopping
  let lastBeat = 0;
  let lastWatch = performance.now();
  let pendingRun = null;      // {id, resolve, code}
  let nextId = 1;
  let state = null;
  let currentCode = '';
  let destroyed = false;
  let stopWaiter = null;      // 정지 확인을 기다리는 resolve 함수
  const timings = {};

  // ---------- 화면 ----------
  function fit() {
    const hw = host.clientWidth, hh = host.clientHeight;
    const w = Math.min(hw, hh * VIEW_W / VIEW_H), hgt = w * VIEW_H / VIEW_W;
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = w + 'px';
    canvas.style.height = hgt + 'px';
    canvas.style.left = (hw - w) / 2 + 'px';
    canvas.style.top = (hh - hgt) / 2 + 'px';
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(hgt * dpr));
  }
  const ro = new ResizeObserver(fit);
  ro.observe(host);
  fit();

  function draw() {
    const W = canvas.width, H = canvas.height;
    if (!state) { ctx.fillStyle = '#0d1118'; ctx.fillRect(0, 0, W, H); return; }
    const s = state;
    ctx.fillStyle = `rgb(${s[4] * 255 | 0},${s[5] * 255 | 0},${s[6] * 255 | 0})`;
    ctx.fillRect(0, 0, W, H);
    const px = H / (2 * s[3]);                 // 월드 1칸이 몇 픽셀인지
    const n = s[7];
    for (let i = 0; i < n; i++) {
      const o = 8 + i * STRIDE;
      const shape = s[o], x = (s[o + 1] - s[1]) * px + W / 2, y = H / 2 - (s[o + 2] - s[2]) * px;
      const rot = s[o + 3] * Math.PI / 180, w = s[o + 4] * px, hgt = s[o + 5] * px;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-rot);
      ctx.scale(Math.sign(w) || 1, Math.sign(hgt) || 1);
      ctx.fillStyle = `rgba(${s[o + 6] * 255 | 0},${s[o + 7] * 255 | 0},${s[o + 8] * 255 | 0},${s[o + 9]})`;
      const aw = Math.abs(w), ah = Math.abs(hgt);
      ctx.beginPath();
      if (shape === 1) ctx.ellipse(0, 0, aw / 2, ah / 2, 0, 0, Math.PI * 2);
      else if (shape === 2) { ctx.moveTo(0, -ah / 2); ctx.lineTo(aw / 2, ah / 2); ctx.lineTo(-aw / 2, ah / 2); ctx.closePath(); }
      else ctx.rect(-aw / 2, -ah / 2, aw, ah);
      ctx.fill();
      ctx.restore();
    }
  }
  let raf = 0;
  function loop() { draw(); raf = requestAnimationFrame(loop); }
  raf = requestAnimationFrame(loop);

  // ---------- 입력 ----------
  const typing = () => {
    const a = document.activeElement;
    return a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT' || a.tagName === 'SELECT' || a.isContentEditable);
  };
  const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);
  function onKey(down) {
    return (e) => {
      if (!worker || phase !== 'running' || typing() || e.repeat) return;
      worker.postMessage({ type: 'key', code: e.code, down });
      if (GAME_KEYS.has(e.code) && document.activeElement === canvas) e.preventDefault();
    };
  }
  const kd = onKey(true), ku = onKey(false);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);
  function sendMouse(e) {
    if (!worker || phase !== 'running') return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * VIEW_W;
    const y = (1 - (e.clientY - r.top) / r.height) * VIEW_H;
    worker.postMessage({ type: 'mouse', x, y, buttons: e.buttons });
  }
  const mouseEvents = ['mousemove', 'mousedown', 'mouseup'];
  mouseEvents.forEach((n) => canvas.addEventListener(n, (e) => { if (n === 'mousedown') canvas.focus(); sendMouse(e); }));
  window.addEventListener('mouseup', sendMouse);

  // ---------- 워커 ----------
  function startWorker() {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker = w;
    let resolveReady, rejectReady;
    ready = new Promise((res, rej) => { resolveReady = res; rejectReady = rej; });
    ready.catch(() => {});
    w.onmessage = (e) => {
      if (w !== worker) return;
      const m = e.data;
      lastBeat = performance.now();
      switch (m.type) {
        case 'status': h.status(m.text); break;
        case 'ready': Object.assign(timings, m.timings); h.status(''); resolveReady(); break;
        case 'initfail': h.status('불러오지 못했어요: ' + m.message); rejectReady(new Error(m.message)); break;
        case 'compiled':
          timings.lastCompile = m.compileMs;
          if (!m.ok) finishRun({ ok: false, errors: m.errors });
          else phase = 'starting';
          break;
        case 'started':
          if (!m.ok) { phase = 'idle'; finishRun({ ok: false, errors: m.errors }); break; }
          phase = 'running';
          h.fields(m.fields);
          finishRun({ ok: true, errors: [] });
          break;
        case 'events':
          for (const ev of m.list) h.log(ev.text, ev.kind, ev.line);
          break;
        case 'frame': state = m.state; break;
        case 'stopped': if (phase === 'stopping') phase = 'idle'; if (stopWaiter) { const r = stopWaiter; stopWaiter = null; r(); } break;
        case 'crash': h.log('엔진 오류: ' + m.message, 'error', null); break;
      }
    };
    w.onerror = (e) => { h.log('워커 오류: ' + (e.message || '알 수 없는 오류'), 'error', null); };
  }

  function finishRun(result) {
    if (!pendingRun) return;
    const p = pendingRun;
    pendingRun = null;
    if (!result.ok) phase = 'idle';
    p.resolve(result);
  }

  // 무한 반복으로 보이는 줄을 찾아요. 확실하지 않으면 while, for 중 첫 줄이에요.
  function guessLoopLine(code) {
    const lines = code.split('\n');
    let fallback = null;
    for (let i = 0; i < lines.length; i++) {
      if (/\bwhile\s*\(\s*(true|1\s*==\s*1)\s*\)|\bfor\s*\(\s*;\s*;\s*\)/.test(lines[i])) return i + 1;
      if (fallback === null && /\b(while|for|do)\b/.test(lines[i])) fallback = i + 1;
    }
    return fallback;
  }

  async function killAndRestart(reason) {
    const w = worker;
    w.terminate();
    const wasStarting = phase === 'starting' || phase === 'compiling';
    phase = 'idle';
    const line = guessLoopLine(currentCode);
    const msg = '코드가 멈추지 않아서 끊었어요. 반복문이 끝나는지 확인해 보세요.' + (line ? ` ${line}번째 줄 근처예요.` : '');
    if (pendingRun) finishRun({ ok: false, errors: [{ line: line || 0, col: 0, message: msg }] });
    else h.log(msg, 'error', line);
    h.status('엔진을 다시 켜는 중');
    startWorker();
    if (stopWaiter) { const r = stopWaiter; stopWaiter = null; r(); }
    try { await ready; } catch (e) { return; }
    h.status('');
  }

  const watchdog = setInterval(() => {
    const now = performance.now();
    const late = now - lastWatch > 700;      // 이 창 자체가 멈췄다 돌아온 경우에는 세지 않아요
    lastWatch = now;
    if (destroyed || document.hidden) { lastBeat = now; return; }
    if (late) { lastBeat = now; return; }
    if (phase === 'running' || phase === 'starting' || phase === 'stopping') {
      if (now - lastBeat > FRAME_TIMEOUT_MS) killAndRestart('hang');
    } else if (phase === 'compiling') {
      if (now - lastBeat > COMPILE_TIMEOUT_MS) killAndRestart('compile');
    }
  }, 250);

  startWorker();
  await ready;

  const engine = {
    lang: 'csharp',
    timings,
    get lastState() { return state; },   // 시험용: 마지막으로 받은 그리기 상태
    async run(code, scene) {
      if (destroyed) return { ok: false, errors: [{ line: 0, col: 0, message: '엔진이 닫혀 있어요.' }] };
      if (pendingRun) finishRun({ ok: false, errors: [{ line: 0, col: 0, message: '다른 실행으로 바뀌었어요.' }] });
      await ready;
      if (phase === 'running' || phase === 'starting' || phase === 'stopping') {
        // 돌고 있던 게임이 멈추라는 말에 답이 없으면 무한 반복으로 보고 끊어요
        if (phase !== 'stopping') { phase = 'stopping'; lastBeat = performance.now(); worker.postMessage({ type: 'stop' }); }
        await new Promise((resolve) => { stopWaiter = resolve; });
        await ready;
      }
      state = null;
      currentCode = code;
      phase = 'compiling';
      lastBeat = performance.now();
      const id = nextId++;
      return new Promise((resolve) => {
        pendingRun = { id, resolve };
        worker.postMessage({ type: 'run', id, code, scene });
      });
    },
    stop() {
      if (!worker || phase === 'idle' || phase === 'stopping') return;
      phase = 'stopping';
      lastBeat = performance.now();
      worker.postMessage({ type: 'stop' });
    },
    set(name, value) {
      if (worker && phase === 'running') worker.postMessage({ type: 'set', name, value: Number(value) });
    },
    destroy() {
      destroyed = true;
      clearInterval(watchdog);
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('mouseup', sendMouse);
      if (worker) worker.terminate();
      worker = null;
      canvas.remove();
    },
  };
  return engine;
}
