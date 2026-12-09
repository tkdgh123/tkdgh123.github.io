// .NET(wasm) 워커. 학습자 코드가 무한 반복에 빠져도 화면이 멈추지 않도록 여기서 돌려요.
import { dotnet } from './_framework/dotnet.js';

const REFS = ['System.Runtime', 'System.Collections', 'System.Linq', 'System.Console', 'System.Runtime.Extensions',
  'System.Memory', 'System.Threading', 'System.Text.RegularExpressions', 'MiniUnity'];
const FRAME_MS = 1000 / 60;

let api = null;
let timer = 0;
let lastTick = 0;

const post = (msg, transfer) => postMessage(msg, transfer || []);
const status = (text) => post({ type: 'status', text });

async function init() {
  const t0 = performance.now();
  status('런타임 내려받는 중');
  const runtime = await dotnet
    .withModuleConfig({ onDownloadResourceProgress: (done, total) => status(`런타임 내려받는 중 (${done}/${total})`) })
    .create();
  const t1 = performance.now();
  status('컴파일러 준비하는 중');
  const exports = await runtime.getAssemblyExports('CsPlayHost.dll');
  api = exports.Api;
  for (const name of REFS) {
    const res = await fetch(new URL(`./refs/${name}.bin`, import.meta.url));
    if (!res.ok) throw new Error(`${name}을 못 받았어요 (${res.status})`);
    api.AddReference(name, new Uint8Array(await res.arrayBuffer()));
  }
  const t2 = performance.now();
  status('컴파일러 예열하는 중');
  api.Compile('using UnityEngine; public class Warm : MonoBehaviour { public float speed = 1; void Update() { transform.Translate(speed * Time.deltaTime, 0, 0); Debug.Log(transform.position); } }');
  api.Begin('ball');
  api.Frame(0.016);
  api.Stop();
  const t3 = performance.now();
  post({ type: 'ready', timings: { runtime: t1 - t0, references: t2 - t1, warmup: t3 - t2 } });
}

function stopLoop() {
  clearInterval(timer);
  timer = 0;
}

function startLoop() {
  stopLoop();
  lastTick = performance.now();
  timer = setInterval(() => {
    const now = performance.now();
    const dt = (now - lastTick) / 1000;
    lastTick = now;
    api.Frame(dt);
    flushEvents();
    const state = api.Snapshot();
    post({ type: 'frame', state }, [state.buffer]);
  }, FRAME_MS);
}

function flushEvents() {
  const json = api.Drain();
  if (json) post({ type: 'events', list: JSON.parse(json) });
}

onmessage = (e) => {
  const m = e.data;
  try {
    switch (m.type) {
      case 'run': {
        stopLoop();
        const t0 = performance.now();
        const compiled = JSON.parse(api.Compile(m.code));
        const compileMs = performance.now() - t0;
        post({ type: 'compiled', id: m.id, ok: compiled.ok, errors: compiled.errors, compileMs });
        if (!compiled.ok) return;
        const started = JSON.parse(api.Begin(m.scene));
        flushEvents();
        post({ type: 'started', id: m.id, ok: started.ok, errors: started.errors, fields: started.fields || [] });
        if (started.ok) startLoop();
        break;
      }
      case 'stop':
        stopLoop();
        api.Stop();
        flushEvents();
        post({ type: 'stopped' });
        break;
      case 'key': api.Key(m.code, m.down); break;
      case 'mouse': api.Mouse(m.x, m.y, m.buttons); break;
      case 'set': api.SetField(m.name, m.value); break;
    }
  } catch (err) {
    post({ type: 'crash', message: String(err && err.message || err) });
  }
};

init().catch((err) => post({ type: 'initfail', message: String(err && err.message || err) }));
