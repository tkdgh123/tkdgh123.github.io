/* 작은 윈도우 11 화면. 레슨마다 setup으로 파일과 창을 깔고, 사용자가 한 일을 emit(종류, 자료)으로 알린다.
   진짜 윈도우 키(⊞)는 브라우저가 받지 못해서 화면 아래 글쇠 줄로 누른다. Ctrl, Shift, Alt 조합은 진짜 키보드로도 된다. */
(function () {
const W = 1000, H = 620, TB = 46;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* ---------- 그림 ---------- */
const EXT = { pdf: ["#d93a2b", "PDF"], hwp: ["#2f7de1", "HWP"], hwpx: ["#2f7de1", "HWP"], docx: ["#2b5fb4", "DOC"], pptx: ["#d0582b", "PPT"], xlsx: ["#1f8a4c", "XLS"], png: ["#1f9a8a", "PNG"], jpg: ["#1f9a8a", "JPG"], txt: ["#6b7079", "TXT"], exe: ["#4a4f5a", "EXE"], c: ["#5b5fc7", "C"], py: ["#3a73a8", "PY"], mp4: ["#7a3fb0", "MP4"] };
const svg = (b, vb = "0 0 48 48") => `<svg viewBox="${vb}" aria-hidden="true">${b}</svg>`;
const ICON = {
  folder: svg('<path d="M4 12a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#e8b03a"/><path d="M4 18h40v19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#f6c94e"/>'),
  zip: svg('<path d="M4 12a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#e8b03a"/><path d="M4 18h40v19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#f6c94e"/><path d="M22 18h4v4h-4zm0 6h4v4h-4zm0 6h4v4h-4z" fill="#8a5a12"/>'),
  file: e => { const [c, t] = EXT[e] || ["#7b8089", (e || "?").toUpperCase().slice(0, 3)]; return svg(`<path d="M10 4h20l10 10v28a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#fff" stroke="#c4c7cc"/><path d="M30 4v10h10" fill="#eef0f2" stroke="#c4c7cc"/><rect x="5" y="25" width="30" height="12" rx="2" fill="${c}"/><text x="20" y="34" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle" font-family="Segoe UI,Arial">${t}</text>`); },
  bin: full => svg(`<path d="M12 14h24l-2 28a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2z" fill="#dfe6ee" stroke="#8b97a6"/><path d="M9 11h30v4H9zM19 7h10v4H19z" fill="#b8c3cf"/>${full ? '<path d="M17 18l4 3-3 5 6-2 2 6 3-6 4 2-3-6" fill="none" stroke="#5f84b8" stroke-width="2"/>' : ""}<path d="M19 20v18M24 20v18M29 20v18" stroke="#9aa6b4"/>`),
  browser: svg('<circle cx="24" cy="24" r="18" fill="#3b82d6"/><path d="M6 24h36M24 6c-6 6-6 30 0 36M24 6c6 6 6 30 0 36" fill="none" stroke="#dbe9fb" stroke-width="2"/>'),
  chat: svg('<path d="M24 8C13 8 6 15 6 22c0 5 3 9 8 11l-2 7 8-5h4c11 0 18-6 18-13S35 8 24 8z" fill="#f5d33f"/><path d="M15 21h18M15 26h11" stroke="#3c3a2e" stroke-width="2.5" stroke-linecap="round"/>'),
  gear: svg('<circle cx="24" cy="24" r="17" fill="#5d6b7d"/><circle cx="24" cy="24" r="6" fill="#e6ebf1"/><path d="M24 9v6M24 33v6M9 24h6M33 24h6M13 13l4 4M31 31l4 4M35 13l-4 4M17 31l-4 4" stroke="#e6ebf1" stroke-width="3"/>'),
  task: svg('<rect x="6" y="9" width="36" height="28" rx="3" fill="#2e3a4b"/><path d="M11 30l7-8 6 5 7-11 6 6" fill="none" stroke="#5ed38b" stroke-width="3"/><rect x="18" y="39" width="12" height="3" fill="#2e3a4b"/>'),
  game: svg('<rect x="5" y="15" width="38" height="20" rx="10" fill="#7a59c9"/><path d="M14 21v8M10 25h8" stroke="#fff" stroke-width="3"/><circle cx="31" cy="23" r="2.5" fill="#fff"/><circle cx="36" cy="27" r="2.5" fill="#fff"/>'),
  note: svg('<rect x="9" y="5" width="30" height="38" rx="3" fill="#f2f4f7" stroke="#9aa3ad"/><path d="M14 14h20M14 20h20M14 26h14" stroke="#7d8793" stroke-width="2"/>'),
  explorer: svg('<path d="M4 12a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#e8b03a"/><path d="M4 18h40v19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#f6c94e"/><rect x="10" y="24" width="28" height="3" rx="1.5" fill="#3a8fd9"/>'),
  start: svg('<path d="M6 6h17v17H6zM25 6h17v17H25zM6 25h17v17H6zM25 25h17v17H25z" fill="#2f86e0"/>'),
  wifi: svg('<path d="M6 19a26 26 0 0 1 36 0M11 25a19 19 0 0 1 26 0M16 31a12 12 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="37" r="3" fill="currentColor"/>'),
  spk: svg('<path d="M8 19h8l10-8v26l-10-8H8z" fill="currentColor"/><path d="M31 17c3 4 3 10 0 14M36 13c5 6 5 16 0 22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
  mute: svg('<path d="M8 19h8l10-8v26l-10-8H8z" fill="currentColor"/><path d="M32 18l10 12M42 18L32 30" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
  sun: svg('<circle cx="24" cy="24" r="8" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4" stroke="currentColor" stroke-width="3"/>'),
  bt: svg('<path d="M16 15l16 18-8 7V8l8 7-16 18" fill="none" stroke="currentColor" stroke-width="3"/>'),
  usb: svg('<rect x="16" y="20" width="16" height="22" rx="3" fill="#6b7686"/><rect x="19" y="8" width="10" height="12" fill="#9aa6b4"/><path d="M21 12h2M25 12h2" stroke="#fff" stroke-width="2"/>'),
  setup: svg('<rect x="8" y="8" width="32" height="32" rx="5" fill="#2b72c8"/><path d="M24 14v14M17 22l7 7 7-7M15 34h18" fill="none" stroke="#fff" stroke-width="3"/>'),
  arrow: '<svg class="lnk" viewBox="0 0 16 16" aria-hidden="true"><rect width="16" height="16" rx="2" fill="#fff" stroke="#8a929c"/><path d="M5 11c0-4 2-6 6-6M8 4h3.5v3.5" fill="none" stroke="#2f6fd0" stroke-width="1.8"/></svg>',
  cut: svg('<circle cx="16" cy="34" r="5" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="34" r="5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M19 30L34 8M29 30L14 8" stroke="currentColor" stroke-width="3"/>'),
  copy: svg('<rect x="16" y="14" width="22" height="28" rx="3" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 34V9a3 3 0 0 1 3-3h17" fill="none" stroke="currentColor" stroke-width="3"/>'),
  rename: svg('<rect x="6" y="16" width="36" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="3"/><path d="M28 10v28M24 10h8M24 38h8" stroke="currentColor" stroke-width="3"/>'),
  trash: svg('<path d="M12 14h24l-2 28H14z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M8 12h32M19 7h10" stroke="currentColor" stroke-width="3"/>'),
};
function iconOf(n) {
  if (n.kind === "folder") return ICON.folder;
  if (n.kind === "zip") return ICON.zip;
  if (n.kind === "app") return (ICON[n.app] || ICON.note) + (n.arrow ? ICON.arrow : "");
  if (n.kind === "lnk") { const t = n.sim.node(n.target); return (t ? iconOf(t) : ICON.file("")) + ICON.arrow; }
  return ICON.file(n.ext);
}

/* ---------- 파일 나무 ---------- */
let seq = 0;
const APPN = { hwp: "한글", hwpx: "한글", docx: "Word", pdf: "Microsoft Edge", txt: "메모장", png: "사진", jpg: "사진", pptx: "PowerPoint", xlsx: "Excel", c: "Visual Studio Code", py: "Visual Studio Code", mp4: "미디어 플레이어" };

class Sim {
  constructor(host, opt = {}) {
    this.host = host; this.opt = opt; this.ls = [];
    host.innerHTML = `<div class="sim-fit"><div class="sim" tabindex="0" aria-label="연습용 윈도우 화면"></div></div>`;
    this.fit = host.firstElementChild; this.el = this.fit.firstElementChild;
    new ResizeObserver(() => this.scale()).observe(host);
    this.bindInput();
    this.reset();
  }
  on(fn) { this.ls.push(fn); }
  emit(t, d = {}) { this.ls.forEach(f => f(t, d, this)); }
  scale() { const s = Math.max(.62, Math.min(1, this.host.clientWidth / W)); this.k = s; this.el.style.transform = `scale(${s})`; this.fit.style.height = H * s + "px"; this.fit.style.width = W * s + "px"; } // 휴대폰에선 너무 작아지지 않게 옆으로 밀어 봄

  reset() {
    seq = 0; this.nodes = {}; this.wins = []; this.z = 1; this.sel = null; this.focus = "desk";
    this.clip = null; this.undo = []; this.showExt = false; this.hidden = null; this.menu = null; this.dialog = null;
    this.toastMsg = null; this.snipping = false; this.ncenter = false; this.startOpen = false; this.renaming = null;
    this.dlBubble = false; this.alttab = null; this.locked = false;
    this.procs = []; this.startup = []; this.notes = []; this.power = { screen: "5분", sleep: "15분" };
    this.iconsOn = true; this.showHidden = false; this.assoc = {}; this.clipOn = false; this.clipHist = []; this.clipPanel = false;
    this.vol = 50; this.mute = false; this.bri = 70; this.outs = ["스피커 (Realtek Audio)", "헤드폰 (Galaxy Buds2)", "모니터 (HDMI)"]; this.out = this.outs[0];
    this.bt = true; this.btDevs = []; this.qsub = null; this.uiScale = "200% (권장)"; this.dark = false; this.wall = 0; this.usb = null; this.msel = new Set();
    this.tf = [true, true, false, true];
    this.pinned = ["explorer", "browser", "chat"]; this.quick = false; this.netList = false; this.wifi = "SSU-WiFi"; this.nets = []; this.apps = []; this.upd = null;
    const R = this.root = this.mk({ name: "로컬 디스크 (C:)", real: "C:", kind: "folder" });
    const users = this.mk({ name: "사용자", real: "Users", kind: "folder" }, R);
    const me = this.home = this.mk({ name: "user", real: "user", kind: "folder" }, users);
    this.desk = this.mk({ name: "바탕 화면", real: "Desktop", kind: "folder" }, me);
    this.down = this.mk({ name: "다운로드", real: "Downloads", kind: "folder" }, me);
    this.docs = this.mk({ name: "문서", real: "Documents", kind: "folder" }, me);
    this.pics = this.mk({ name: "사진", real: "Pictures", kind: "folder" }, me);
    this.shots = this.mk({ name: "스크린샷", real: "Screenshots", kind: "folder" }, this.pics);
    this.kakao = this.mk({ name: "카카오톡 받은 파일", kind: "folder" }, this.docs);
    const ad = this.mk({ name: "AppData", kind: "folder", hidden: true }, me), lo = this.mk({ name: "Local", kind: "folder" }, ad);
    this.mk({ name: "Roaming", kind: "folder" }, ad); this.temp = this.mk({ name: "Temp", kind: "folder" }, lo);
    this.bin = [];
    this.mk({ name: "휴지통", kind: "app", app: "binicon", sys: true }, this.desk);
    if (this.opt.setup) this.opt.setup(this);
    this.render();
  }
  mk(o, parent) {
    const n = Object.assign({ id: "n" + (++seq), sim: this, children: o.kind === "folder" || o.kind === "zip" ? [] : undefined }, o);
    if (n.kind === "file" && !n.ext) { const m = n.name.match(/\.([^.]+)$/); n.ext = m ? m[1].toLowerCase() : ""; }
    this.nodes[n.id] = n;
    if (parent) { n.parent = parent.id; parent.children.push(n.id); }
    return n;
  }
  node(id) { return this.nodes[id]; }
  kids(n) { return n.children.map(id => this.nodes[id]).filter(Boolean); }
  vis(n) { return this.kids(n).filter(k => !k.hidden || this.showHidden); }
  search(f, q) { const out = []; const go = n => this.vis(n).forEach(k => { if (k.name.toLowerCase().includes(q)) out.push(k); if (k.children && k.kind !== "zip") go(k); }); go(f); return out; }
  find(name, under = this.root) { for (const k of this.kids(under)) { if (k.name === name) return k; if (k.children) { const f = this.find(name, k); if (f) return f; } } return null; }
  file(name, parent, extra = {}) { return this.mk(Object.assign({ name, kind: name.endsWith(".zip") ? "zip" : "file" }, extra), parent); }
  folder(name, parent) { return this.mk({ name, kind: "folder" }, parent); }
  lnk(name, target, parent) { return this.mk({ name, kind: "lnk", target: target.id }, parent); }
  pathOf(n) { const a = []; for (let x = n; x; x = this.nodes[x.parent]) a.unshift(x.real || x.name); return a.join("\\"); }
  show(n) { if (n.kind === "lnk") return n.name; if (n.kind !== "file" && n.kind !== "zip" || this.showExt) return n.name; return n.name.replace(/\.[^.]+$/, ""); }
  rootOf(n) { let x = n; while (x && this.nodes[x.parent]) x = this.nodes[x.parent]; return x; }
  plugUsb() { this.usb = this.mk({ name: "USB 드라이브 (D:)", real: "D:", kind: "folder", usb: true }); return this.usb; }
  inside(n, anc) { for (let x = n; x; x = this.nodes[x.parent]) if (x.id === anc.id) return true; return false; }
  uniq(name, parent) { const has = nm => this.kids(parent).some(k => k.name === nm); if (!has(name)) return name; const m = name.match(/^(.*?)(\.[^.]+)?$/); let nm = `${m[1]} - 복사본${m[2] || ""}`, i = 2; while (has(nm)) nm = `${m[1]} - 복사본 (${i++})${m[2] || ""}`; return nm; }
  detach(n) { const p = this.nodes[n.parent]; if (p) p.children = p.children.filter(id => id !== n.id); }
  attach(n, p) { n.parent = p.id; p.children.push(n.id); }
  clone(n, p) {
    const o = Object.assign({}, n, { name: this.uniq(n.name, p) }); ["id", "children", "parent", "x", "y"].forEach(k => delete o[k]);
    const c = this.mk(o, p); if (n.children) this.kids(n).forEach(k => this.clone(k, c)); return c;
  }

  /* ---------- 창 ---------- */
  open(type, data = {}, geo = {}) {
    const g = Object.assign({ x: 120 + this.wins.length * 34, y: 40 + this.wins.length * 26, w: 600, h: 400 }, geo);
    const w = Object.assign({ id: "w" + (++seq), type, data, z: ++this.z, min: false, max: false }, g);
    if (type === "explorer") w.data = Object.assign({ hist: [], folder: this.home.id }, data);
    this.wins.push(w); this.focus = w.id; this.startOpen = false;
    this.emit("open", { type, win: w, node: data.node ? this.node(data.node) : null });
    this.render(); return w;
  }
  win(id) { return this.wins.find(w => w.id === id); }
  front(w) { w.z = ++this.z; w.min = false; this.focus = w.id; }
  close(w) { this.wins = this.wins.filter(x => x !== w); if (this.focus === w.id) this.focus = "desk"; this.emit("close", { type: w.type, win: w }); }
  title(w) {
    const d = w.data;
    if (w.type === "explorer") { const f = this.node(d.folder); return f ? f.name : "파일 탐색기"; }
    if (w.type === "doc") { const n = this.node(d.node); return `${n ? this.show(n) : d.name} - ${d.app}${d.ro ? " [읽기 전용]" : ""}`; }
    return { bin: "휴지통", taskmgr: "작업 관리자", settings: "설정", browser: "강의 자료실 - Chrome", chat: "나와의 채팅", app: d.title, setup: `${d.app} 설치` }[w.type] || "";
  }
  wicon(w) { return { explorer: ICON.explorer, bin: ICON.bin(this.bin.length), taskmgr: ICON.task, settings: ICON.gear, browser: ICON.browser, chat: ICON.chat, app: ICON[w.data.icon] || ICON.note, doc: w.data.ext ? ICON.file(w.data.ext) : ICON.note, setup: ICON.setup }[w.type] || ICON.note; }
  openNode(n, from) {
    if (!n) return;
    if (n.kind === "app") {
      if (n.app === "binicon") return this.open("bin", {}, { w: 560, h: 340 });
      if (n.app === "browser") return this.open("browser", {}, { w: 640, h: 420 });
      if (n.app === "chat") return this.open("chat", {}, { x: 560, y: 30, w: 380, h: 470 });
      return this.open("app", { title: n.name, icon: n.app });
    }
    if (n.kind === "lnk") {
      const t = this.node(n.target);
      if (!t || this.bin.some(b => b.id === t.id)) { this.ask("바로 가기 문제", `이 바로 가기가 가리키는 '${n.target && this.nodes[n.target] ? this.nodes[n.target].name : ""}' 항목을 찾을 수 없습니다. 원본이 지워졌거나 옮겨졌을 수 있습니다.`, ["확인"]); this.emit("brokenLink", { node: n }); return; }
      this.emit("openLink", { node: n, target: t });
      return this.openNode(t);
    }
    if (n.kind === "folder" || n.kind === "zip") {
      const w = from && from.type === "explorer" ? from : null;
      if (w) { w.data.hist.push(w.data.folder); w.data.folder = n.id; this.sel = null; this.emit("navigate", { node: n, win: w }); this.render(); return; }
      return this.open("explorer", { folder: n.id }, { w: 640, h: 400 });
    }
    if (n.ext === "exe") { this.emit("uacShow", { node: n }); return this.ask("사용자 계정 컨트롤", `이 앱이 디바이스를 변경할 수 있도록 허용하시겠어요?\n\n${n.name.replace(/\.exe$/i, "")}\n확인된 게시자: ${n.publisher || "알 수 없음"}\n파일 원본: 이 컴퓨터의 하드 드라이브`, ["예", "아니요"], b => { this.emit("uac", { ok: b === "예", node: n }); if (b === "예") this.open("setup", { step: 0, app: n.app || "프로그램", agree: false, sc: true, bundle: true }, { x: 260, y: 90, w: 480, h: 330 }); }); }
    const z = this.zipOf(n);
    this.open("doc", { node: n.id, app: this.assoc[n.ext] || APPN[n.ext] || "앱", ext: n.ext, ro: !!z }, { w: 520, h: 360 });
    if (z) this.emit("openInZip", { node: n, zip: z });
  }
  openWith(n) {
    const apps = ["Microsoft Edge", "한글", "메모장", "사진"];
    this.ask("연결 프로그램", `'.${n.ext}' 파일을 어떤 앱으로 열까요?`, apps.concat("취소"), app => {
      if (app === "취소") return;
      setTimeout(() => this.ask("기본 앱으로 정하기", `앞으로 .${n.ext} 파일을 항상 ${app}(으)로 열까요?`, ["항상", "한 번만"], b => {
        if (b === "항상") this.assoc[n.ext] = app;
        this.emit("openWith", { node: n, app, always: b === "항상" });
        this.open("doc", { node: n.id, app, ext: n.ext }, { w: 520, h: 360 });
      }), 0);
    });
  }
  print(w) {
    const n = this.node(w.data.node), base = (n ? n.name : w.data.name || "문서").replace(/\.[^.]+$/, "");
    this.emit("printStart");
    this.ask("인쇄", "어느 프린터로 보낼까요?", ["Microsoft Print to PDF", "사무실 프린터 (오프라인)", "취소"], b => {
      if (b === "사무실 프린터 (오프라인)") { this.emit("printOffline"); return setTimeout(() => this.ask("인쇄", "프린터가 오프라인이라 인쇄할 수 없어요. 전원과 연결을 확인하세요.", ["확인"]), 0); }
      if (b !== "Microsoft Print to PDF") return;
      setTimeout(() => this.ask("다른 이름으로 프린터 출력 저장", `파일 이름: ${base}.pdf\n저장 위치: C:\\Users\\user\\Documents`, ["저장", "취소"], b2 => {
        if (b2 !== "저장") return; const f = this.file(this.uniq(base + ".pdf", this.docs), this.docs); this.emit("printPdf", { node: f }); this.toast("PDF로 저장했어요  " + this.pathOf(f));
      }), 0);
    });
  }
  eject() {
    const busy = this.wins.some(w => w.type === "doc" && this.node(w.data.node) && this.rootOf(this.node(w.data.node)) === this.usb);
    if (busy) { this.emit("ejectBusy"); return this.ask("USB 대용량 저장 장치 꺼내기 문제", "이 장치는 현재 사용 중입니다. 장치를 사용하고 있는 프로그램이나 창을 모두 닫고 다시 시도하세요.", ["확인"]); }
    const u = this.usb; this.usb = null;
    this.wins.filter(w => w.type === "explorer" && this.node(w.data.folder) && this.rootOf(this.node(w.data.folder)) === u).forEach(w => { w.data.folder = this.home.id; w.data.hist = []; });
    this.emit("eject"); this.toast("이제 USB 드라이브를 안전하게 뺄 수 있어요");
  }
  zipOf(n) { for (let x = this.nodes[n.parent]; x; x = this.nodes[x.parent]) if (x.kind === "zip") return x; return null; }

  /* ---------- 파일 동작 ---------- */
  where() { const w = this.win(this.focus); if (w && w.type === "explorer" && !w.min) return this.node(w.data.folder); if (w && w.type === "chat") return "chat"; return this.desk; }
  del(n, perm) {
    if (!n || n.sys) return;
    if (this.zipOf(n)) return this.toast("압축 파일 안의 항목은 먼저 압축을 풀어야 지울 수 있어요");
    if (perm) return this.ask("파일 삭제", `'${this.show(n)}'을(를) 영구히 삭제하시겠습니까?`, ["예", "아니요"], b => { if (b === "예") { this.detach(n); delete this.nodes[n.id]; this.sel = null; this.emit("permDelete", { node: n }); this.render(); } });
    const from = n.parent; this.detach(n); n.binFrom = from; this.bin.push(n); this.sel = null;
    this.undo.push({ t: "del", n, from }); this.emit("delete", { node: n }); this.render();
  }
  restore(n) { this.bin = this.bin.filter(b => b !== n); this.attach(n, this.nodes[n.binFrom] || this.desk); this.emit("restore", { node: n }); this.render(); }
  emptyBin() { if (!this.bin.length) return; this.ask("여러 항목 삭제", `이 ${this.bin.length}개 항목을 영구히 삭제하시겠습니까?`, ["예", "아니요"], b => { if (b === "예") { this.bin.forEach(n => delete this.nodes[n.id]); this.bin = []; this.emit("emptyBin"); this.render(); } }); }
  move(n, to) {
    if (!n || n.sys || !to || n.parent === to.id || this.inside(to, n)) return;
    if (to.kind === "zip" || this.zipOf(n)) return this.toast("압축 파일 안팎으로 옮기려면 먼저 압축을 풀어 주세요");
    const from = n.parent; this.detach(n); n.name = this.uniq(n.name, to); this.attach(n, to); n.x = n.y = undefined;
    this.undo.push({ t: "move", n, from }); this.emit("move", { node: n, to }); this.render();
  }
  remember(c, label) { if (this.clipOn) { this.clipHist.unshift(Object.assign({ label }, c)); this.clipHist = this.clipHist.slice(0, 8); } }
  copy(n, cut) { if (!n || n.sys) return; this.clip = { op: cut ? "cut" : "copy", id: n.id }; this.remember(this.clip, n.name); this.emit(cut ? "cut" : "copy", { node: n }); this.toast(cut ? "잘라냈어요. 넣을 곳에서 Ctrl+V" : "복사했어요. 넣을 곳에서 Ctrl+V"); this.render(); }
  paste() {
    const to = this.where();
    if (to === "chat") return this.chatPaste();
    if (!this.clip || this.clip.kind) return this.toast(this.clip && this.clip.kind === "image" ? "그림은 폴더가 아니라 채팅창이나 문서에 붙여넣어요" : "클립보드가 비어 있어요");
    const n = this.node(this.clip.id); if (!n) return;
    if (this.clip.op === "cut") { this.move(n, to); this.clip = null; this.emit("paste", { op: "cut", node: n, to }); }
    else { const c = this.clone(n, to); this.undo.push({ t: "paste", n: c }); this.emit("paste", { op: "copy", node: c, src: n, to }); }
    this.render();
  }
  rename(n, name) {
    name = name.trim(); if (!name || name === this.show(n)) { this.renaming = null; return this.render(); }
    if (/[\\/:*?"<>|]/.test(name)) { this.renaming = null; this.render(); return this.toast('파일 이름에는 \\ / : * ? " < > | 를 쓸 수 없어요'); }
    let full = name;
    if (n.kind === "file" || n.kind === "zip") {
      const ext = (n.name.match(/\.[^.]+$/) || [""])[0];
      if (!this.showExt) full = name + ext;
      else if (!full.toLowerCase().endsWith(ext.toLowerCase())) {
        this.renaming = null;
        return this.ask("이름 바꾸기", "확장명을 변경하면 파일을 사용하지 못하게 될 수도 있습니다. 변경하시겠습니까?", ["예", "아니요"], b => { if (b === "예") this.doRename(n, full); else this.render(); });
      }
    }
    this.doRename(n, full);
  }
  doRename(n, full) { const old = n.name; n.name = full; const m = full.match(/\.([^.]+)$/); if (n.kind === "file") n.ext = m ? m[1].toLowerCase() : ""; this.renaming = null; this.undo.push({ t: "rename", n, old }); this.emit("rename", { node: n, old }); this.render(); }
  doUndo() {
    const u = this.undo.pop(); if (!u) return this.toast("되돌릴 일이 없어요");
    if (u.t === "del") { this.bin = this.bin.filter(b => b !== u.n); this.attach(u.n, this.nodes[u.from]); }
    if (u.t === "move") { this.detach(u.n); this.attach(u.n, this.nodes[u.from]); }
    if (u.t === "rename") { u.n.name = u.old; }
    if (u.t === "paste") { this.detach(u.n); delete this.nodes[u.n.id]; }
    this.emit("undo", { what: u.t, node: u.n }); this.render();
  }
  extract(z) {
    const p = this.nodes[z.parent], to = this.pathOf(p) + "\\" + z.name.replace(/\.zip$/i, "");
    this.ask("압축(ZIP) 폴더 풀기", `파일을 아래 폴더에 풉니다.\n${to}`, ["압축 풀기", "취소"], b => {
      if (b !== "압축 풀기") return;
      const f = this.folder(this.uniq(z.name.replace(/\.zip$/i, ""), p), p);
      this.kids(z).forEach(k => this.clone(k, f));
      this.emit("extract", { zip: z, folder: f });
      this.open("explorer", { folder: f.id }, { w: 600, h: 380 });
    });
  }
  copyPath(n) { const p = '"' + this.pathOf(n) + '"'; this.clip = { kind: "text", text: p }; this.remember(this.clip, p); this.emit("copyPath", { node: n, path: p }); this.toast("경로를 복사했어요  " + p); }
  chatPaste() {
    const w = this.wins.find(x => x.type === "chat"); if (!w) return;
    if (!this.clip) return this.toast("클립보드가 비어 있어요");
    const m = this.clip.kind === "image" ? { me: 1, img: 1 } : this.clip.kind === "text" ? { me: 1, t: this.clip.text } : { me: 1, file: this.node(this.clip.id)?.name };
    w.data.msgs = (w.data.msgs || []).concat(m); this.emit("chatPaste", { kind: this.clip.kind || "file", text: this.clip.text || "" }); this.render();
  }
  download(name) {
    const f = this.file(this.uniq(name, this.down), this.down); Object.assign(f, (this.opt.dlMeta || {})[name] || {});
    this.dlBubble = true; this.emit("download", { node: f }); this.render(); return f;
  }

  /* ---------- 글쇠 ---------- */
  key(combo) {
    if (this.locked) { this.locked = false; this.emit("unlock"); this.render(); return true; }
    const c = combo, w = this.win(this.focus), sel = this.node(this.sel);
    if (this.dialog) { if (c === "Enter" || c === "Esc") this.answer(c === "Enter" ? this.dialog.btns[0] : this.dialog.btns[this.dialog.btns.length - 1]); return true; }
    if (this.renaming) { const i = this.el.querySelector(".ren"); if (i && c === "Enter") this.rename(this.node(this.renaming), i.value); else if (c === "Esc") { this.renaming = null; this.render(); } return true; }
    if (c === "Esc") { this.menu = null; this.snipping = false; this.ncenter = false; this.startOpen = false; this.dlBubble = false; this.quick = false; this.clipPanel = false; this.render(); return true; }
    const A = {
      "Win+D": () => this.toggleDesk(),
      "Win+M": () => { this.wins.forEach(x => x.min = true); this.focus = "desk"; this.emit("minAll"); },
      "Win+E": () => this.open("explorer", { folder: this.home.id }, { w: 640, h: 400 }),
      "Win+I": () => this.open("settings", { page: "system" }, { w: 640, h: 420 }),
      "Win+V": () => { this.clipPanel = !this.clipPanel; if (this.clipPanel) this.emit("clipPanel"); },
      "Win+A": () => { this.quick = !this.quick; if (this.quick) this.emit("quick"); },
      "Win+N": () => { this.ncenter = !this.ncenter; if (this.ncenter) this.emit("ncenter"); },
      "Win+L": () => { this.locked = true; this.emit("lock"); },
      "Win+Shift+S": () => { this.snipping = true; this.menu = null; this.emit("snipStart"); },
      "Win+Left": () => this.snap(w, "left"),
      "Win+Right": () => this.snap(w, "right"),
      "Win+Up": () => w && (w.max = true, w.snap = null, this.emit("max", { win: w })),
      "Win+Down": () => w && (w.max || w.snap ? (w.max = false, w.snap = null) : (w.min = true, this.focus = "desk")),
      "Win": () => { this.startOpen = !this.startOpen; },
      "Alt+Tab": () => this.altTab(),
      "Alt+F4": () => w && this.close(w),
      "Ctrl+Shift+Esc": () => this.open("taskmgr", { tab: "proc" }, { w: 560, h: 380 }),
      "Ctrl+C": () => sel && this.copy(sel),
      "Ctrl+X": () => sel && this.copy(sel, true),
      "Ctrl+V": () => this.paste(),
      "Ctrl+Z": () => this.doUndo(),
      "Ctrl+Shift+C": () => sel && this.copyPath(sel),
      "Ctrl+J": () => w && w.type === "browser" && (w.data.dl = true, this.emit("dlList")),
      "Ctrl+Shift+N": () => { const p = this.where(); if (p === "chat" || p.kind === "zip") return; const f = this.folder(this.uniq("새 폴더", p), p); this.sel = f.id; this.renaming = f.id; this.emit("newFolder", { node: f }); },
      "Delete": () => this.delSel(),
      "Ctrl+Delete": () => this.delSel(),
      "Ctrl+P": () => w && w.type === "doc" && this.print(w),
      "Shift+Delete": () => sel && this.del(sel, true),
      "F2": () => sel && !sel.sys && (this.renaming = sel.id, this.emit("renameStart", { node: sel })),
      "Enter": () => sel && this.openNode(sel, w && w.type === "explorer" ? w : null),
      "Shift+F10": () => sel && this.toast("예전 오른쪽 클릭 메뉴(더 많은 옵션)가 열려요"),
    };
    if (!A[c]) return false;
    this.emit("key", { combo: c }); A[c](); this.render(); return true;
  }
  delSel() {
    const many = [...this.msel].map(i => this.node(i)).filter(n => n && !n.sys);
    if (many.length > 1) { many.forEach(n => this.del(n)); this.msel.clear(); return this.emit("deleteMany", { count: many.length }); }
    const sel = this.node(this.sel); if (sel) this.del(sel);
  }
  toggleDesk() {
    const vis = this.wins.filter(w => !w.min);
    if (vis.length) { this.hidden = vis.map(w => w.id); vis.forEach(w => w.min = true); this.focus = "desk"; this.emit("showDesktop"); }
    else if (this.hidden) { this.hidden.forEach(id => { const w = this.win(id); if (w) w.min = false; }); this.hidden = null; const t = this.wins.filter(w => !w.min).sort((a, b) => b.z - a.z)[0]; if (t) this.focus = t.id; this.emit("restoreDesktop"); }
  }
  snap(w, side) { if (!w) return; w.max = false; w.snap = side; w.min = false; this.emit("snap", { win: w, side }); }
  altTab() {
    const order = this.wins.slice().sort((a, b) => b.z - a.z);
    if (order.length < 2 && !(order.length === 1 && order[0].min)) return this.toast("바꿀 창이 하나뿐이에요");
    const cur = this.win(this.focus), next = order.find(w => w !== cur) || order[0];
    this.front(next); this.alttab = order.map(w => w.id); clearTimeout(this.atT); this.atT = setTimeout(() => { this.alttab = null; this.render(); }, 900);
    this.emit("altTab", { win: next });
  }
  toast(m) { this.toastMsg = m; clearTimeout(this.tT); this.tT = setTimeout(() => { this.toastMsg = null; this.render(); }, 2600); this.render(); }
  ask(title, msg, btns, cb) { this.dialog = { title, msg, btns, cb }; this.render(); }
  answer(b) { const d = this.dialog; this.dialog = null; if (d.cb) d.cb(b); this.render(); }

  /* ---------- 그리기 ---------- */
  render() {
    const old = this.el.querySelector(".ren"), oldVal = old ? old.value : null;
    const xs = document.activeElement && document.activeElement.classList.contains("xsearch") ? document.activeElement.closest("[data-win]").dataset.win : null;
    const e = this.el, deskNodes = this.iconsOn ? this.vis(this.desk) : [];
    e.style.setProperty("--ui", { "100%": .72, "125%": .82, "150%": .9, "175%": .95 }[this.uiScale] || 1);
    e.classList.toggle("dark", this.dark); e.dataset.bg = this.wall;
    let col = 0, row = 0; const rows = 5;
    const icons = deskNodes.map(n => {
      if (n.x === undefined) { n.x = 10 + col * 88; n.y = 8 + row * 96; row++; if (row >= rows) { row = 0; col++; } } else { row++; if (row >= rows) { row = 0; col++; } }
      return this.item(n, `style="left:${n.x}px;top:${n.y}px"`);
    }).join("");
    const wins = this.wins.filter(w => !w.min).sort((a, b) => a.z - b.z).map(w => this.winHTML(w)).join("");
    const TBN = { explorer: "파일 탐색기", browser: "Chrome", chat: "카카오톡", gear: "설정", task: "작업 관리자", note: "메모장" };
    const tb = [["start", "시작"]].concat(this.pinned.map(k => [k, TBN[k]]));
    e.innerHTML = `<div class="desk${this.focus === "desk" ? " on" : ""}" data-drop="${this.desk.id}">${icons}</div>${wins}
      <div class="tb"><div class="tb-mid">${tb.map(([k, t]) => {
        const open = this.wins.find(w => this.isApp(w, k));
        return `<button type="button" class="tbi${open ? " run" : ""}${open && this.focus === open.id ? " act" : ""}" data-tb="${k}" title="${t}">${ICON[k]}</button>`;
      }).join("")}${this.wins.filter(w => !this.pinned.some(k => this.isApp(w, k))).map(w => `<button type="button" class="tbi run${this.focus === w.id ? " act" : ""}" data-tbw="${w.id}" title="${esc(this.title(w))}">${this.wicon(w)}</button>`).join("")}</div>
      <div class="tb-r"><span class="tray">한</span>${this.usb ? `<button type="button" class="trayb" data-eject="1" title="하드웨어 안전하게 제거 및 미디어 꺼내기">${ICON.usb}</button>` : ""}<button type="button" class="trayb${this.wifi ? "" : " off"}" data-act="quick" title="네트워크">${ICON.wifi}</button><button type="button" class="trayb" data-act="quick" title="소리">${this.mute ? ICON.mute : ICON.spk}</button><button type="button" class="clock" data-act="ncenter">오후 10:30<br>2026-11-29</button><button type="button" class="peek" data-act="peek" title="바탕 화면 보기"></button></div></div>
      ${this.startOpen ? this.startHTML() : ""}
      ${this.ncenter ? this.ncHTML() : ""}
      ${this.quick ? this.quickHTML() : ""}
      ${this.clipPanel ? this.clipHTML() : ""}
      ${this.menu ? this.menuHTML() : ""}
      ${this.alttab ? `<div class="alttab">${this.alttab.map(id => { const w = this.win(id); return w ? `<div class="${this.focus === id ? "on" : ""}"><i>${this.wicon(w)}</i><span>${esc(this.title(w))}</span></div>` : ""; }).join("")}</div>` : ""}
      ${this.snipping ? `<div class="snip" data-snip="1"><div class="snip-bar">끌어서 캡처할 곳을 고르세요 · Esc 취소</div></div>` : ""}
      ${this.dialog ? `<div class="modal"><div class="dlg"><h4>${esc(this.dialog.title)}</h4><p>${esc(this.dialog.msg).replace(/\n/g, "<br>")}</p><div class="btns">${this.dialog.btns.map((b, i) => `<button type="button" class="${i ? "" : "pri"}" data-ans="${esc(b)}">${esc(b)}</button>`).join("")}</div></div></div>` : ""}
      ${this.toastMsg ? `<div class="toast">${esc(this.toastMsg)}</div>` : ""}
      ${this.locked ? `<div class="lock" data-act="unlock"><b>10:30</b><span>11월 29일 일요일</span><em>아무 데나 누르면 다시 들어가요</em></div>` : ""}`;
    if (this.renaming) { const i = e.querySelector(".ren"); if (i) { i.focus(); if (oldVal !== null) i.value = oldVal; else i.select(); } }
    if (xs) { const i = e.querySelector(`[data-win="${xs}"] .xsearch`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  }
  isApp(w, k) { return w.type === ({ gear: "settings", task: "taskmgr", note: "app" }[k] || k) && (k !== "note" || w.data.icon === "note"); }
  item(n, attr = "") {
    const cut = this.clip && this.clip.op === "cut" && this.clip.id === n.id;
    const label = this.renaming === n.id ? `<input class="ren" value="${esc(this.show(n))}" spellcheck="false">` : `<span>${esc(n.app === "binicon" ? "휴지통" : this.show(n))}</span>`;
    const ic = n.app === "binicon" ? ICON.bin(this.bin.length) : iconOf(n);
    const on = this.msel.size > 1 ? this.msel.has(n.id) : this.sel === n.id;
    return `<div class="it${on ? " sel" : ""}${cut ? " cut" : ""}${n.hidden ? " hid" : ""}" data-node="${n.id}" ${n.kind === "folder" || n.app === "binicon" ? `data-drop="${n.app === "binicon" ? "bin" : n.id}"` : ""} ${attr}><i>${ic}</i>${label}</div>`;
  }
  winHTML(w) {
    const geo = w.max ? `left:0;top:0;width:${W}px;height:${H - TB}px` : w.snap ? `left:${w.snap === "left" ? 0 : W / 2}px;top:0;width:${W / 2}px;height:${H - TB}px` : `left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px`;
    const hung = w.data.hung;
    return `<section class="win${this.focus === w.id ? " on" : ""}${w.max || w.snap ? " flat" : ""}${hung ? " hung" : ""}" data-win="${w.id}" style="${geo};z-index:${w.z}">
      <header class="tbar" data-drag="${w.id}"><i>${this.wicon(w)}</i><span>${esc(this.title(w))}${hung ? " (응답 없음)" : ""}</span>
      <button type="button" data-wb="min" title="최소화">${svg('<path d="M14 24h20" stroke="currentColor" stroke-width="2.5"/>')}</button><button type="button" data-wb="max" title="최대화">${svg('<rect x="15" y="15" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>')}</button><button type="button" data-wb="close" class="x" title="닫기">${svg('<path d="M16 16l16 16M32 16L16 32" stroke="currentColor" stroke-width="2.5"/>')}</button></header>
      <div class="wbody">${this["body_" + w.type](w)}</div>${w.max || w.snap ? "" : `<i class="rz" data-rz="${w.id}"></i>`}</section>`;
  }
  body_explorer(w) {
    const f = this.node(w.data.folder) || this.home, inZip = f.kind === "zip" || this.zipOf(f);
    const nav = [this.home, this.desk, this.down, this.docs, this.pics].map(n => `<button type="button" class="nv${f.id === n.id ? " on" : ""}" data-go="${n.id}" data-drop="${n.id}">${n === this.home ? ICON.folder : ICON.folder}<span>${n === this.home ? "홈" : n.name}</span></button>`).join("") + `<button type="button" class="nv" data-go="${this.root.id}">${svg('<rect x="6" y="14" width="36" height="20" rx="3" fill="#9aa6b4"/><circle cx="36" cy="24" r="2" fill="#5ed38b"/>')}<span>로컬 디스크 (C:)</span></button>` + (this.usb ? `<div class="nvrow"><button type="button" class="nv${f.id === this.usb.id ? " on" : ""}" data-go="${this.usb.id}" data-drop="${this.usb.id}">${ICON.usb}<span>USB 드라이브 (D:)</span></button><button type="button" class="ej" data-eject="1" title="꺼내기">⏏</button></div>` : "");
    const cr = [], chain = []; for (let x = f; x; x = this.nodes[x.parent]) chain.unshift(x);
    const from = chain.findIndex(x => x.id === this.home.id);
    (from >= 0 ? chain.slice(from) : chain).forEach(x => cr.push(`<button type="button" data-go="${x.id}">${esc(x.id === this.home.id ? "user" : x.name)}</button>`));
    const q = (w.data.q || "").trim().toLowerCase(), items = q ? this.search(f, q) : this.vis(f);
    return `<div class="exp"><div class="xtool">
        <button type="button" data-xb="back" title="뒤로">${svg('<path d="M28 12L16 24l12 12" fill="none" stroke="currentColor" stroke-width="3"/>')}</button>
        <button type="button" data-xb="up" title="위로">${svg('<path d="M24 34V14M14 23l10-10 10 10" fill="none" stroke="currentColor" stroke-width="3"/>')}</button>
        ${w.data.edit ? `<input class="addr edit" value="${esc(this.pathOf(f))}" readonly data-addr="1">` : `<div class="addr" data-addr="1">${cr.join('<b>›</b>')}</div>`}
        <input class="xsearch" placeholder="${esc(f.name)} 검색" value="${esc(w.data.q || "")}" spellcheck="false">
        <button type="button" class="vbtn" data-xb="view">보기 ▾</button>
        ${inZip ? `<button type="button" class="vbtn pri" data-xb="extract">모두 압축 풀기</button>` : ""}
      </div>
      ${w.data.view ? `<div class="vmenu"><div class="vi has">표시 ▸<div class="vsub"><button type="button" data-xb="ext">${this.showExt ? "✓ " : ""}파일 확장명</button><button type="button" data-xb="hidden">${this.showHidden ? "✓ " : ""}숨긴 항목</button></div></div></div>` : ""}
      <div class="xmain"><nav class="xnav">${nav}</nav>
      <div class="xlist" data-drop="${f.kind === "zip" ? "" : f.id}" data-area="${w.id}">${items.length ? items.map(n => this.item(n)).join("") : `<p class="empty">${q ? "검색 결과와 일치하는 항목이 없습니다." : "이 폴더는 비어 있습니다."}</p>`}</div></div>
      <footer class="xstat">${q ? `'${esc(w.data.q)}' 검색 결과 ` : ""}${items.length}개 항목${this.sel && this.nodes[this.sel] && this.nodes[this.sel].parent === f.id ? " · 1개 항목 선택함" : ""}</footer></div>`;
  }
  body_bin() {
    return `<div class="exp"><div class="xtool"><button type="button" class="vbtn" data-act="emptybin">휴지통 비우기</button><button type="button" class="vbtn" data-act="restoresel">선택한 항목 복원</button></div>
      <div class="xlist binl" data-area="bin">${this.bin.length ? this.bin.map(n => `<div class="it row${this.sel === n.id ? " sel" : ""}" data-node="${n.id}" data-inbin="1"><i>${iconOf(n)}</i><span>${esc(this.show(n))}</span><em>원래 위치: ${esc(this.pathOf(this.nodes[n.binFrom] || this.desk))}</em></div>`).join("") : `<p class="empty">휴지통이 비어 있습니다.</p>`}</div></div>`;
  }
  body_doc(w) {
    const d = w.data, n = this.node(d.node);
    return `<div class="dbar"><button type="button" data-act="print">파일 › 인쇄</button></div><div class="doc">${d.ro ? `<p class="warn">압축 파일 안에서 연 문서예요. 임시 폴더 C:\\Users\\user\\AppData\\Local\\Temp 에 잠깐 풀린 사본이라, 고쳐도 원래 자리에 저장되지 않아요.</p>` : ""}${d.app === "메모장" && d.ext && d.ext !== "txt" ? `<pre class="junk">%PDF-1.7 %âãÏÓ\n4 0 obj &lt;&lt;/Filter/FlateDecode/Length 3121&gt;&gt;stream\nxœ­ZÛ’ÛÆ}ç×è%¥¹Ä µ¢ŒÂ°Ì¼Ù¤&amp;œ•Ë.oÚ\n¶ÔB‰R(üÞ…ÁŠ ÿØÿà JFIF</pre><p class="warn">메모장은 글자 파일만 읽을 줄 알아서 PDF 속 숫자가 깨진 글자로 보여요.</p>` : `<div class="paper"><b>${esc(n ? this.show(n) : d.name || "")}</b><i></i><i></i><i class="s"></i><i></i><i class="s"></i></div>`}</div>`;
  }
  body_setup(w) {
    const d = w.data, steps = ["사용권 계약", "추가 작업 선택", "설치 중", "완료"];
    const body = [
      `<p>계속하려면 사용권 계약을 읽고 동의해야 해요.</p><div class="lic">이 소프트웨어를 설치하고 사용하면 아래 조건에 동의하는 것으로 봅니다…</div><label><input type="checkbox" data-agree${d.agree ? " checked" : ""}> 동의합니다</label>`,
      `<p>설치하면서 함께 할 일을 고르세요.</p><label><input type="checkbox" data-sc${d.sc ? " checked" : ""}> 바탕 화면에 바로 가기 만들기</label><label class="bund"><input type="checkbox" data-bundle${d.bundle ? " checked" : ""}> 추천 프로그램 '빠른PC클리너'도 함께 설치 (권장)</label>`,
      `<p>설치하는 중이에요…</p><div class="bar"><i></i></div>`,
      `<p>${esc(d.app)} 설치를 마쳤어요.</p>`][d.step];
    const btn = d.step === 0 ? `<button type="button" class="vbtn pri" data-sstep="1"${d.agree ? "" : " disabled"}>다음</button>` : d.step === 1 ? `<button type="button" class="vbtn pri" data-sstep="2">설치</button>` : d.step === 3 ? `<button type="button" class="vbtn pri" data-sstep="done">마침</button>` : "";
    return `<div class="setup"><aside>${ICON.setup}<b>${esc(d.app)} 설치</b>${steps.map((t, i) => `<span class="${i === d.step ? "on" : ""}">${t}</span>`).join("")}</aside><div class="sm">${body}<div class="sbtn">${btn}</div></div></div>`;
  }
  body_app(w) { return `<div class="doc"><div class="paper"><b>${esc(w.data.title)}</b><i></i><i class="s"></i>${w.data.hung ? `<p class="warn">이 프로그램이 멈췄어요. 눌러도 반응이 없어요.</p>` : ""}</div></div>`; }
  body_taskmgr(w) {
    const t = w.data.tab;
    const rows = t === "proc" ? this.procs.map((p, i) => `<tr class="${w.data.pick === i ? "on" : ""}" data-pick="${i}"><td>${esc(p.name)}${p.hung ? " <em>응답 없음</em>" : ""}</td><td>${p.cpu}%</td><td>${p.mem} MB</td></tr>`).join("")
      : this.startup.map((p, i) => `<tr class="${w.data.pick === i ? "on" : ""}" data-pick="${i}"><td>${esc(p.name)}</td><td>${p.on ? "사용" : "사용 안 함"}</td><td>${p.impact}</td></tr>`).join("");
    const btn = t === "proc" ? `<button type="button" class="vbtn" data-act="endtask">작업 끝내기</button>` : `<button type="button" class="vbtn" data-act="stoggle">${w.data.pick != null && this.startup[w.data.pick] && !this.startup[w.data.pick].on ? "사용" : "사용 안 함"}</button>`;
    return `<div class="tm"><nav><button type="button" class="${t === "proc" ? "on" : ""}" data-tab="proc">프로세스</button><button type="button" class="${t === "start" ? "on" : ""}" data-tab="start">시작 앱</button></nav>
      <div class="tmm"><div class="tmh"><b>${t === "proc" ? "프로세스" : "시작 앱"}</b>${btn}</div>
      <table><thead><tr><th>이름</th><th>${t === "proc" ? "CPU" : "상태"}</th><th>${t === "proc" ? "메모리" : "시작 영향"}</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  body_settings(w) {
    const pg = w.data.page || "system", NAV = [["system", "시스템"], ["", "블루투스 및 장치"], ["", "네트워크 및 인터넷"], ["personal", "개인 설정"], ["apps", "앱"], ["", "계정"], ["update", "Windows 업데이트"]];
    const nav = `<nav><b>설정</b>${NAV.map(([k, t]) => `<button type="button"${k ? ` data-page="${k}"` : " disabled"} class="${pg === k ? "on" : ""}">${t}</button>`).join("")}</nav>`;
    if (pg === "display") return `<div class="set">${nav}<div class="setm"><p class="crumb">시스템 › <b>디스플레이</b></p><div class="card"><h5>배율 및 레이아웃</h5><label><span>텍스트, 앱 및 기타 항목의 크기 변경</span><select data-scale>${["100%", "125%", "150%", "175%", "200% (권장)"].map(o => `<option${this.uiScale === o ? " selected" : ""}>${o}</option>`).join("")}</select></label><label><span>디스플레이 해상도</span><b>2880 × 1800 (권장)</b></label></div></div></div>`;
    if (pg === "storage") return `<div class="set">${nav}<div class="setm"><p class="crumb">시스템 › <b>저장소</b></p>${w.data.temp ? `<div class="card"><h5>임시 파일</h5>${[["임시 파일", "2.1 GB"], ["휴지통", "0.8 GB"], ["다운로드", "6.5 GB"], ["미리 보기 그림(썸네일)", "0.3 GB"]].map(([t, z], i) => `<label class="tfl"><span><input type="checkbox" data-tf="${i}"${this.tf[i] ? " checked" : ""}> ${t}${i === 2 ? "<em>다운로드 폴더의 파일이 전부 지워져요</em>" : ""}</span><b>${z}</b></label>`).join("")}<div class="row2"><button type="button" class="vbtn pri" data-act="cleanup">파일 제거</button></div></div>` : `<div class="card"><h5>로컬 디스크 (C:) · 476 GB 중 431 GB 사용</h5><div class="used"><i style="width:90%"></i></div>${[["앱", "128 GB"], ["임시 파일", "9.7 GB", "tempfiles"], ["문서", "44 GB"], ["기타", "249 GB"]].map(([t, z, a]) => `<div class="srow"${a ? ` data-act="${a}"` : ""}><span>${t}</span><b>${z}</b>${a ? "<em>›</em>" : ""}</div>`).join("")}</div>`}</div></div>`;
    if (pg === "personal") return `<div class="set">${nav}<div class="setm"><p class="crumb"><b>개인 설정</b></p><div class="card"><h5>배경</h5><div class="walls">${[0, 1, 2].map(i => `<button type="button" class="wp w${i}${this.wall === i ? " on" : ""}" data-wall="${i}" title="배경 ${i + 1}"></button>`).join("")}</div></div><div class="card"><label><span>모드 선택</span><select data-theme><option${this.dark ? "" : " selected"}>밝게</option><option${this.dark ? " selected" : ""}>어둡게</option></select></label></div></div></div>`;
    if (pg === "apps") return `<div class="set">${nav}<div class="setm"><p class="crumb">앱 › <b>설치된 앱</b></p><div class="card apps">${this.apps.map((a, i) => `<div class="app"><span>${esc(a.name)}</span><em>${esc(a.size)}</em><button type="button" class="dots" data-appm="${i}" title="더 보기">⋯</button>${w.data.appm === i ? `<div class="appmenu"><button type="button" disabled>수정</button><button type="button" data-uninst="${i}">제거</button></div>` : ""}</div>`).join("") || "<p>설치된 앱이 없어요</p>"}</div></div></div>`;
    if (pg === "update") { const u = this.upd || {}; return `<div class="set">${nav}<div class="setm"><p class="crumb"><b>Windows 업데이트</b></p><div class="card"><h5>${u.when ? `다시 시작 예약됨: ${esc(u.when)}` : u.paused ? "업데이트를 1주 동안 미뤘어요" : "다시 시작해야 업데이트를 마칠 수 있어요"}</h5><p class="small">2026-11 누적 업데이트. 다시 시작하기 전에 열린 파일을 저장하세요.</p><div class="row2"><button type="button" class="vbtn pri" data-upd="now">지금 다시 시작</button><button type="button" class="vbtn" data-upd="plan">다시 시작 예약</button><button type="button" class="vbtn" data-upd="pause">1주 동안 일시 중지</button></div></div><div class="card"><h5>사용 시간</h5><p class="small">오전 8시부터 오전 2시 사이에는 자동으로 다시 시작하지 않아요.</p></div></div></div>`; }
    const opts = ["1분", "3분", "5분", "10분", "15분", "30분", "1시간", "안 함"];
    const sel = (k) => `<select data-pw="${k}">${opts.map(o => `<option${this.power[k] === o ? " selected" : ""}>${o}</option>`).join("")}</select>`;
    return `<div class="set">${nav}
      <div class="setm"><div class="card links">${[["display", "디스플레이", "배율, 해상도"], ["", "소리", "볼륨, 출력"], ["storage", "저장소", "저장 공간, 임시 파일"]].map(([k, t, sub]) => `<button type="button"${k ? ` data-page="${k}"` : " disabled"}><b>${t}</b><small>${sub}</small></button>`).join("")}</div><p class="crumb">시스템 › <b>전원 및 배터리</b></p><div class="card"><h5>화면 및 절전</h5>
      <label><span>전원 연결 시 다음 시간이 지나면 화면 끄기</span>${sel("screen")}</label>
      <label><span>전원 연결 시 다음 시간이 지나면 디바이스를 절전 모드로 전환</span>${sel("sleep")}</label></div></div></div>`;
  }
  body_browser(w) {
    if (this.opt.webInstall) return `<div class="br"><div class="baddr">code-editor-download.example.com</div>${this.dlBubble ? `<div class="dlp"><b>최근 다운로드</b>${this.kids(this.down).slice(-1).map(n => `<div>${ICON.file(n.ext)}<span>${esc(n.name)}</span><button type="button" data-showin="${n.id}">폴더에 표시</button></div>`).join("")}</div>` : ""}
      <div class="bpage"><h5>Visual Studio Code 내려받기</h5><div class="ad"><em>광고</em><button type="button" data-fake="1">▼ 지금 무료 다운로드 (초고속 설치)</button></div><p>${ICON.setup}<span>Windows용 공식 설치 파일<br><small>VSCodeUserSetup.exe · 게시자 Microsoft Corporation</small></span><button type="button" data-dl="VSCodeUserSetup.exe">내려받기</button></p></div></div>`;
    const files = this.opt.web || ["3주차_강의자료.pdf", "과제2_양식.hwp", "실습자료.zip"];
    return `<div class="br"><div class="baddr">lms.example.ac.kr/강의자료실</div>${w.data.dl ? `<div class="dlp"><b>다운로드 기록</b>${this.kids(this.down).slice(-4).reverse().map(n => `<div>${ICON.file(n.ext)}<span>${esc(n.name)}</span><button type="button" data-showin="${n.id}">폴더에 표시</button></div>`).join("") || "<p>아직 받은 파일이 없어요</p>"}</div>` : ""}
      ${this.dlBubble && !w.data.dl ? `<div class="dlp"><b>최근 다운로드</b>${this.kids(this.down).slice(-1).map(n => `<div>${ICON.file(n.ext)}<span>${esc(n.name)}</span><button type="button" data-showin="${n.id}">폴더에 표시</button></div>`).join("")}</div>` : ""}
      <div class="bpage"><h5>3주차 강의자료</h5>${files.map(f => `<p>${ICON.file((f.match(/\.([^.]+)$/) || [])[1])}<span>${esc(f)}</span><button type="button" data-dl="${esc(f)}">내려받기</button></p>`).join("")}</div></div>`;
  }
  body_chat(w) {
    const msgs = w.data.msgs || this.opt.chat || [];
    if (!w.data.msgs) w.data.msgs = msgs.slice();
    return `<div class="chat" data-drop="chat"><div class="msgs">${w.data.msgs.map((m, i) => `<div class="m${m.me ? " me" : ""}">${m.img ? `<div class="shot">캡처한 화면</div>` : m.file ? `<div class="fmsg">${ICON.file((m.file.match(/\.([^.]+)$/) || [])[1])}<span>${esc(m.file)}</span>${m.me ? "" : `<button type="button" data-save="${i}">${m.saved ? "저장됨" : "저장"}</button>`}</div>` : esc(m.t)}</div>`).join("")}</div><div class="cin">메시지 입력 (Ctrl+V로 붙여넣기)</div></div>`;
  }
  startHTML() {
    const apps = [["explorer", "파일 탐색기"], ["browser", "Chrome"], ["chat", "카카오톡"], ["gear", "설정"], ["task", "작업 관리자"], ["note", "메모장"]];
    return `<div class="startm"><input placeholder="앱, 설정, 문서 검색" readonly><b>고정됨</b><div class="sgrid">${apps.map(([k, t]) => `<button type="button" data-start="${k}"><i>${ICON[k]}</i><span>${t}</span></button>`).join("")}</div><div class="sfoot"><span>user</span><button type="button" data-act="power" title="전원">${svg('<path d="M24 8v14M15 13a14 14 0 1 0 18 0" fill="none" stroke="currentColor" stroke-width="3"/>')}</button></div></div>`;
  }
  quickHTML() {
    if (this.qsub === "out") return `<div class="qs"><p class="qh"><button type="button" data-act="qback">‹</button> 소리 출력</p>${this.outs.map(o => `<button type="button" class="opt${this.out === o ? " on" : ""}" data-out="${esc(o)}">${ICON.spk}<span>${esc(o)}</span></button>`).join("")}</div>`;
    if (this.qsub === "bt") return `<div class="qs"><p class="qh"><button type="button" data-act="qback">‹</button> 블루투스</p>${this.btDevs.map(d => `<div class="net${d.on ? " on" : ""}"><i>${ICON.bt}</i><span>${esc(d.name)}<em>${d.on ? "연결됨" : "페어링됨"}</em></span>${d.on ? `<button type="button" class="vbtn" data-btoff="${esc(d.name)}">연결 끊기</button>` : `<button type="button" class="vbtn pri" data-bton="${esc(d.name)}">연결</button>`}</div>`).join("")}<p class="small">처음 쓰는 기기는 설정 › 블루투스 및 장치 › 장치 추가에서 기기를 연결 모드로 두고 찾아요.</p></div>`;
    if (this.netList) return `<div class="qs"><p class="qh"><button type="button" data-act="qback">‹</button> Wi-Fi</p>${this.nets.map(n => `<div class="net${this.wifi === n.name ? " on" : ""}"><i>${ICON.wifi}</i><span>${esc(n.name)}<em>${this.wifi === n.name ? "연결됨" : n.lock ? "보안" : "열림"}</em></span>${this.wifi === n.name ? `<button type="button" class="vbtn" data-net-off="1">연결 끊기</button>` : `<button type="button" class="vbtn pri" data-net="${esc(n.name)}">연결</button>`}</div>`).join("")}</div>`;
    return `<div class="qs"><div class="tiles"><div class="tile${this.wifi ? " on" : ""}"><button type="button" data-act="wifitog">${ICON.wifi}</button><button type="button" class="more" data-act="netlist" title="Wi-Fi 연결 관리">›</button><small>${this.wifi ? esc(this.wifi) : "Wi-Fi"}</small></div><div class="tile${this.bt ? " on" : ""}"><button type="button" data-act="bttog">${ICON.bt}</button><button type="button" class="more" data-act="btlist" title="블루투스 장치 관리">›</button><small>블루투스</small></div><div class="tile"><button type="button" disabled>${svg('<path d="M24 6v36M10 24l14-6 14 6M16 38l8-3 8 3" fill="none" stroke="currentColor" stroke-width="3"/>')}</button><small>비행기 모드</small></div></div><div class="sl"><i>${ICON.sun}</i><input type="range" min="0" max="100" value="${this.bri}" data-bri aria-label="밝기"></div><div class="sl"><button type="button" data-act="mute" title="음소거">${this.mute ? ICON.mute : ICON.spk}</button><input type="range" min="0" max="100" value="${this.mute ? 0 : this.vol}" data-vol aria-label="소리"><button type="button" class="more" data-act="outs" title="소리 출력 고르기">›</button></div><p class="small">출력: ${esc(this.out)}</p></div>`;
  }
  clipHTML() {
    return `<div class="cbh"><b>클립보드</b>${!this.clipOn ? `<p>클립보드 기록이 꺼져 있어요. 켜면 여러 개를 복사해 두고 골라 붙일 수 있어요.</p><button type="button" class="vbtn pri" data-act="clipon">켜기</button>` : this.clipHist.length ? this.clipHist.map((c, i) => `<button type="button" class="cbi" data-clip="${i}">${esc(c.label)}</button>`).join("") : `<p>아직 복사한 것이 없어요. 복사하면 여기에 쌓여요.</p>`}</div>`;
  }
  ncHTML() { return `<div class="nc"><b>알림</b>${this.notes.length ? this.notes.map(n => `<div class="nt"><em>${esc(n.app)} · ${esc(n.time)}</em><p>${esc(n.text)}</p></div>`).join("") : "<p>새 알림 없음</p>"}<div class="cal">2026년 11월 29일 일요일</div></div>`; }
  menuHTML() {
    const m = this.menu, n = this.node(m.id), s = [];
    if (m.kind === "pin") s.push([this.pinned.includes(m.key) ? "작업 표시줄에서 고정 해제" : "작업 표시줄에 고정", "pin"]);
    else if (m.kind === "desk") s.push([`보기 › ${this.iconsOn ? "✓ " : ""}바탕 화면 아이콘 표시`, "icons"], ["정렬 기준", "", 1], ["새로 고침", "refresh"], ["붙여넣기", "paste", !this.clip || this.clip.kind], ["새로 만들기 › 폴더", "newfolder"]);
    else if (m.kind === "bin") s.push(["복원", "restore"], ["삭제", "permdel"]);
    else if (n) {
      s.push(["열기", "open"]);
      if (n.kind === "zip") s.push(["모두 압축 풀기...", "extract"]);
      if (n.kind === "lnk") s.push(["파일 위치 열기", "openloc"]);
      if (n.kind === "file") s.push(["연결 프로그램...", "openwith"]);
      s.push(["경로로 복사", "copypath"], ["속성", "", 1], ["더 많은 옵션 표시", "more"]);
    }
    const top = m.kind === "item" && n && !n.sys ? `<div class="mtop">${[["cut", "잘라내기"], ["copy", "복사"], ["rename", "이름 바꾸기"], ["trash", "삭제"]].map(([k, t]) => `<button type="button" data-m="${k}" title="${t}">${ICON[k]}<small>${t}</small></button>`).join("")}</div>` : "";
    return `<div class="cmenu" style="left:${Math.min(m.x, W - 230)}px;top:${Math.min(m.y, H - TB - 40 - s.length * 33 - (top ? 64 : 0))}px">${top}${s.map(([t, a, off]) => `<button type="button" data-m="${a}"${off ? " disabled" : ""}>${t}</button>`).join("")}</div>`;
  }

  /* ---------- 마우스와 키보드 ---------- */
  pt(e) { const r = this.el.getBoundingClientRect(); return { x: (e.clientX - r.left) / this.k, y: (e.clientY - r.top) / this.k }; }
  bindInput() {
    const e = this.el;
    e.addEventListener("contextmenu", ev => {
      ev.preventDefault(); const p = this.pt(ev), it = ev.target.closest("[data-node]"), pk = ev.target.closest("[data-start], [data-tb]");
      if (pk && (pk.dataset.start || pk.dataset.tb) !== "start") { this.menu = { kind: "pin", key: pk.dataset.start || pk.dataset.tb, x: p.x, y: p.y }; this.emit("rightClick", { pin: this.menu.key }); }
      else if (it) { this.sel = it.dataset.node; this.menu = { kind: it.dataset.inbin ? "bin" : "item", id: it.dataset.node, x: p.x, y: p.y }; this.emit("rightClick", { node: this.node(it.dataset.node) }); }
      else if (ev.target.closest(".desk")) { this.sel = null; this.menu = { kind: "desk", x: p.x, y: p.y }; this.focus = "desk"; this.emit("rightClick", { desk: true }); }
      this.render();
    });
    e.addEventListener("input", ev => {
      if (ev.target.matches("[data-vol]")) { this.vol = +ev.target.value; this.mute = false; return; }
      if (ev.target.matches("[data-bri]")) { this.bri = +ev.target.value; return; }
      if (!ev.target.classList.contains("xsearch")) return;
      const w = this.win(ev.target.closest("[data-win]").dataset.win); w.data.q = ev.target.value;
      const q = w.data.q.trim().toLowerCase(), hits = q ? this.search(this.node(w.data.folder), q) : [];
      this.render(); if (q) this.emit("search", { q, count: hits.length, hits });
    });
    e.addEventListener("keydown", ev => {
      if (ev.target.classList.contains("xsearch")) { if (ev.key === "Escape") { ev.target.value = ""; ev.target.dispatchEvent(new Event("input", { bubbles: true })); } return; }
      if (ev.target.classList.contains("ren")) { if (ev.key === "Enter") { ev.preventDefault(); this.rename(this.node(this.renaming), ev.target.value); } if (ev.key === "Escape") { this.renaming = null; this.render(); } return; }
      const k = { Escape: "Esc", ArrowLeft: "Left", ArrowRight: "Right", ArrowUp: "Up", ArrowDown: "Down", Delete: "Delete", Enter: "Enter", Tab: "Tab", F2: "F2", F4: "F4", F10: "F10" }[ev.key] || (ev.key.length === 1 ? ev.key.toUpperCase() : null);
      if (!k || ["Control", "Shift", "Alt", "Meta"].includes(ev.key)) return;
      const combo = [ev.metaKey && "Win", ev.ctrlKey && "Ctrl", ev.shiftKey && "Shift", ev.altKey && "Alt", k].filter(Boolean).join("+");
      if (this.key(combo)) ev.preventDefault();
    });
    e.addEventListener("focusout", ev => { if (ev.target.classList.contains("ren") && this.renaming) this.rename(this.node(this.renaming), ev.target.value); });
    e.addEventListener("change", ev => {
      const t = ev.target, w = t.closest("[data-win]") && this.win(t.closest("[data-win]").dataset.win);
      if (t.matches("[data-vol]")) { this.emit("volume", { vol: this.vol }); return this.render(); }
      if (t.matches("[data-bri]")) { this.emit("brightness", { bri: this.bri }); return; }
      if (t.matches("[data-scale]")) { this.uiScale = t.value; this.emit("scale", { value: t.value }); return this.render(); }
      if (t.matches("[data-theme]")) { this.dark = t.value === "어둡게"; this.emit("theme", { dark: this.dark }); return this.render(); }
      if (t.matches("[data-tf]")) { this.tf[+t.dataset.tf] = t.checked; return; }
      if (t.matches("[data-agree]")) { w.data.agree = t.checked; return this.render(); }
      if (t.matches("[data-sc]")) { w.data.sc = t.checked; return; }
      if (t.matches("[data-bundle]")) { w.data.bundle = t.checked; this.emit("bundle", { on: t.checked }); return; }
    });
    e.addEventListener("change", ev => { const s = ev.target.closest("[data-pw]"); if (s) { this.power[s.dataset.pw] = s.value; this.emit("power", Object.assign({}, this.power)); } });
    e.addEventListener("pointerdown", ev => this.press(ev));
    e.addEventListener("click", ev => this.click(ev));
  }
  click(ev) {
    const t = ev.target, q = s => t.closest(s), wEl = q("[data-win]"), w = wEl && this.win(wEl.dataset.win);
    if (this.dragged) { this.dragged = false; return; }
    if (q(".cmenu")) { const b = q("[data-m]"); if (b && !b.disabled) this.menuAct(b.dataset.m); return; }
    if (this.menu) { this.menu = null; this.render(); }
    if (q("[data-ans]")) return this.answer(q("[data-ans]").dataset.ans);
    if (q("[data-act=unlock]")) { this.locked = false; this.emit("unlock"); return this.render(); }
    if (q(".xsearch")) { if (w && this.focus !== w.id) { this.front(w); this.render(); this.el.querySelector(`[data-win="${w.id}"] .xsearch`).focus(); } return; }
    if (!q(".qs") && !q("[data-act=quick]")) { this.quick = false; this.netList = false; this.qsub = null; }
    if (!q(".cbh")) this.clipPanel = false;
    if (q("[data-act=quick]")) { this.quick = !this.quick; this.netList = false; if (this.quick) this.emit("quick"); return this.render(); }
    if (q("[data-act=mute]")) { this.mute = !this.mute; this.emit("mute", { on: this.mute }); return this.render(); }
    if (q("[data-act=outs]")) { this.qsub = "out"; return this.render(); }
    if (q("[data-out]")) { this.out = q("[data-out]").dataset.out; this.qsub = null; this.emit("audioOut", { out: this.out }); return this.render(); }
    if (q("[data-act=bttog]")) { this.bt = !this.bt; if (!this.bt) this.btDevs.forEach(d => d.on = false); this.emit("btToggle", { on: this.bt }); return this.render(); }
    if (q("[data-act=btlist]")) { if (!this.bt) return this.toast("블루투스를 먼저 켜세요"); this.qsub = "bt"; this.emit("btList"); return this.render(); }
    if (q("[data-bton]")) { const d = this.btDevs.find(x => x.name === q("[data-bton]").dataset.bton); d.on = true; if (/Buds|이어폰|헤드폰/.test(d.name)) this.out = this.outs.find(o => o.includes(d.name)) || this.out; this.emit("btConnect", { name: d.name }); this.toast(`${d.name} 연결됨`); return this.render(); }
    if (q("[data-btoff]")) { const d = this.btDevs.find(x => x.name === q("[data-btoff]").dataset.btoff); d.on = false; return this.render(); }
    if (q("[data-eject]")) { this.eject(); return this.render(); }
    if (q("[data-act=netlist]")) { this.netList = true; this.emit("netList"); return this.render(); }
    if (q("[data-act=qback]")) { this.netList = false; this.qsub = null; return this.render(); }
    if (q("[data-act=wifitog]")) { if (this.wifi) { this.lastWifi = this.wifi; this.wifi = null; } else this.wifi = this.lastWifi || null; this.emit("wifiToggle", { on: !!this.wifi }); return this.render(); }
    if (q("[data-net]")) { this.wifi = this.lastWifi = q("[data-net]").dataset.net; this.emit("wifi", { name: this.wifi }); this.toast(`${this.wifi}에 연결됐어요`); return this.render(); }
    if (q("[data-net-off]")) { this.lastWifi = this.wifi; this.wifi = null; this.emit("wifiOff"); return this.render(); }
    if (q("[data-act=clipon]")) { this.clipOn = true; this.clipPanel = true; this.emit("clipOn"); return this.render(); }
    if (q("[data-clip]")) { const c = this.clipHist[+q("[data-clip]").dataset.clip]; this.clip = Object.assign({}, c); delete this.clip.label; this.clipPanel = false; this.emit("clipPick", { item: c }); return this.toast("골랐어요. 붙일 곳에서 Ctrl+V"); }
    if (!q(".startm") && !q("[data-tb=start]")) this.startOpen = false;
    if (!q(".nc") && !q("[data-act=ncenter]")) this.ncenter = false;
    const tb = q("[data-tb]");
    if (tb) {
      const k = tb.dataset.tb;
      if (k === "start") { this.startOpen = !this.startOpen; this.emit("startMenu"); return this.render(); }
      const ex = this.wins.find(x => this.isApp(x, k));
      if (ex) { if (ex.min) this.emit("restoreWin", { win: ex }); if (ex.min || this.focus !== ex.id) this.front(ex); else { ex.min = true; this.focus = "desk"; } return this.render(); }
      this.emit("tbOpen", { app: k });
      return this.startApp(k);
    }
    if (q("[data-tbw]")) { const x = this.win(q("[data-tbw]").dataset.tbw); if (x.min) this.emit("restoreWin", { win: x }); if (x.min || this.focus !== x.id) this.front(x); else { x.min = true; this.focus = "desk"; } return this.render(); }
    if (q("[data-start]")) { this.startOpen = false; return this.startApp(q("[data-start]").dataset.start); }
    if (q("[data-act=peek]")) { this.toggleDesk(); return this.render(); }
    if (q("[data-act=ncenter]")) { this.ncenter = !this.ncenter; if (this.ncenter) this.emit("ncenter"); return this.render(); }
    if (q("[data-act=power]")) { this.startOpen = false; this.toast("연습 화면이라 전원은 끌 수 없어요"); return; }
    if (w) {
      if (this.focus !== w.id || w.z !== this.z) this.front(w);
      const wb = q("[data-wb]");
      if (wb) { const a = wb.dataset.wb; if (a === "close") { if (w.data.hung) return this.toast("응답 없는 프로그램은 닫기가 잘 안 돼요. 작업 관리자로 끄세요"); this.close(w); } else if (a === "min") { w.min = true; this.focus = "desk"; this.emit("min", { win: w }); } else { w.max = !w.max; w.snap = null; this.emit("max", { win: w }); } return this.render(); }
      if (q(".tbar")) { const now = Date.now(), lb = this.lastBar; this.lastBar = { id: w.id, t: now };
        if (lb && lb.id === w.id && now - lb.t < 500) { this.lastBar = null; w.max = !w.max; w.snap = null; this.emit("max", { win: w }); }
        return this.render(); }
      if (w.data.hung) return this.render();
      const xb = q("[data-xb]");
      if (xb) {
        const a = xb.dataset.xb, f = this.node(w.data.folder);
        if (a === "back" && w.data.hist.length) w.data.folder = w.data.hist.pop();
        if (a === "up" && f.parent) { w.data.hist.push(f.id); w.data.folder = f.parent; }
        if (a === "view") w.data.view = !w.data.view;
        if (a === "hidden") { this.showHidden = !this.showHidden; w.data.view = false; this.emit("toggleHidden", { on: this.showHidden }); }
        if (a === "ext") { this.showExt = !this.showExt; w.data.view = false; this.emit("toggleExt", { on: this.showExt }); }
        if (a === "extract") { const z = f.kind === "zip" ? f : this.zipOf(f); this.extract(z); }
        return this.render();
      }
      if (q("[data-addr]") && !w.data.edit) { w.data.edit = true; this.emit("pathView", { path: this.pathOf(this.node(w.data.folder)) }); this.render(); const i = this.el.querySelector(".addr.edit"); if (i) { i.focus(); i.select(); } return; }
      if (w.data.edit && !q("[data-addr]")) w.data.edit = false;
      const go = q("[data-go]"); if (go) { w.data.hist.push(w.data.folder); w.data.folder = go.dataset.go; this.sel = null; w.data.edit = false; this.emit("navigate", { node: this.node(go.dataset.go), win: w }); return this.render(); }
      if (q("[data-act=print]")) { this.print(w); return; }
      if (q("[data-fake]")) { this.emit("fakeAd"); return this.toast("광고 단추였어요. 공식이 아닌 설치 파일이 받아질 수 있어요. 게시자와 주소를 보고 공식 링크를 누르세요"); }
      const ss = q("[data-sstep]"); if (ss && !ss.disabled) { const v = ss.dataset.sstep;
        if (v === "done") { this.close(w); return this.render(); }
        w.data.step = +v;
        if (w.data.step === 2) { this.render(); setTimeout(() => { w.data.step = 3; if (w.data.sc) this.mk({ name: w.data.app, kind: "app", app: "note", arrow: true }, this.desk); if (w.data.bundle) { this.mk({ name: "빠른PC클리너", kind: "app", app: "gear", arrow: true }, this.desk); this.apps.push({ name: "빠른PC클리너", size: "210 MB" }); } this.apps.push({ name: w.data.app, size: "389 MB" }); this.emit("installed", { bundle: w.data.bundle }); this.render(); }, 900); }
        return this.render(); }
      if (q("[data-act=tempfiles]")) { w.data.temp = true; this.emit("tempOpen"); return this.render(); }
      if (q("[data-act=cleanup]")) { const go = () => { this.emit("cleanup", { downloads: this.tf[2] }); if (this.tf[2]) this.kids(this.down).forEach(n => { this.detach(n); delete this.nodes[n.id]; }); this.toast(`${this.tf[2] ? "8.9" : "2.4"} GB를 비웠어요`); this.render(); };
        return this.tf[2] ? this.ask("파일 제거", "다운로드 폴더의 파일이 모두 지워지고 되살릴 수 없어요. 계속할까요?", ["계속", "취소"], b => b === "계속" && go()) : go(); }
      const wpb = q("[data-wall]"); if (wpb) { this.wall = +wpb.dataset.wall; this.emit("wallpaper", { i: this.wall }); return this.render(); }
      const pgb = q("[data-page]"); if (pgb) { w.data.page = pgb.dataset.page; w.data.appm = null; this.emit("settingsPage", { page: w.data.page }); return this.render(); }
      const am = q("[data-appm]"); if (am) { w.data.appm = w.data.appm === +am.dataset.appm ? null : +am.dataset.appm; return this.render(); }
      const un = q("[data-uninst]"); if (un) { const a = this.apps[+un.dataset.uninst]; w.data.appm = null; return this.ask("제거", `${a.name} 앱 및 관련 정보가 제거됩니다.`, ["제거", "취소"], b => { if (b === "제거") { this.apps = this.apps.filter(x => x !== a); this.emit("uninstall", { app: a }); } }); }
      const up = q("[data-upd]"); if (up) { const a = up.dataset.upd;
        if (a === "now") { this.emit("updNow"); return this.toast("연습 화면이라 다시 시작하는 흉내만 내요. 실제로는 열린 파일을 저장하고 눌러요"); }
        if (a === "pause") { this.upd = { paused: true }; this.emit("updPause"); return this.render(); }
        return this.ask("다시 시작 예약", "언제 다시 시작할까요?", ["오늘 밤 11:00", "내일 새벽 3:00", "취소"], b => { if (b !== "취소") { this.upd = { when: b }; this.emit("updSchedule", { when: b }); } }); }
      const tab = q("[data-tab]"); if (tab) { w.data.tab = tab.dataset.tab; w.data.pick = null; this.emit("tmTab", { tab: w.data.tab }); return this.render(); }
      const pick = q("[data-pick]"); if (pick) { w.data.pick = +pick.dataset.pick; return this.render(); }
      if (q("[data-act=endtask]") && w.data.pick != null) { const p = this.procs[w.data.pick]; this.procs.splice(w.data.pick, 1); w.data.pick = null; this.wins = this.wins.filter(x => x.data.proc !== p.name); this.emit("endTask", { proc: p }); return this.render(); }
      if (q("[data-act=stoggle]") && w.data.pick != null) { const p = this.startup[w.data.pick]; p.on = !p.on; this.emit("startup", { app: p }); return this.render(); }
      if (q("[data-act=emptybin]")) return this.emptyBin();
      if (q("[data-act=restoresel]")) { const n = this.bin.find(b => b.id === this.sel); return n ? this.restore(n) : this.toast("복원할 항목을 먼저 누르세요"); }
      const dl = q("[data-dl]"); if (dl) return this.download(dl.dataset.dl);
      const si = q("[data-showin]"); if (si) { const n = this.node(si.dataset.showin); this.dlBubble = false; w.data.dl = false; const ex = this.open("explorer", { folder: this.down.id }, { w: 600, h: 380 }); this.sel = n.id; this.emit("showInFolder", { node: n }); return this.render(); }
      const sv = q("[data-save]"); if (sv) { const m = w.data.msgs[+sv.dataset.save]; if (!m.saved) { m.saved = true; const f = this.file(this.uniq(m.file, this.kakao), this.kakao); this.toast("저장 완료  " + this.pathOf(this.kakao)); this.emit("kakaoSave", { node: f }); } return this.render(); }
    }
    const it = q("[data-node]");
    if (it && q(".ren")) return;
    if (it && !it.dataset.inbin && (ev.ctrlKey || (this.opt.ctrl && this.opt.ctrl()))) {
      const id = it.dataset.node; if (this.msel.size <= 1 && this.sel && this.sel !== id) this.msel = new Set([this.sel]);
      this.msel.has(id) ? this.msel.delete(id) : this.msel.add(id); this.sel = id; this.focus = w ? w.id : "desk";
      this.emit("multiSelect", { count: this.msel.size }); return this.render();
    }
    if (it && !it.dataset.inbin) { // 누를 때마다 다시 그려서 브라우저의 dblclick이 안 오므로 두 번 누르기를 직접 센다
      const id = it.dataset.node, now = Date.now(), last = this.lastClick; this.lastClick = { id, t: now };
      if (last && last.id === id && now - last.t < 500) { this.lastClick = null; this.sel = id; return this.openNode(this.node(id), w && w.type === "explorer" ? w : null); }
    }
    if (it) { this.sel = it.dataset.node; this.msel = new Set([this.sel]); this.focus = w ? w.id : "desk"; this.emit("select", { node: this.node(this.sel) }); return this.render(); }
    if (!w && q(".desk")) { this.sel = null; this.msel.clear(); this.focus = "desk"; this.dlBubble = false; return this.render(); }
    if (w && q(".xlist")) { this.sel = null; this.msel.clear(); return this.render(); }
    this.render();
  }
  startApp(k) {
    if (k === "gear") return this.open("settings", { page: "system" }, { w: 640, h: 420 });
    if (k === "task") return this.open("taskmgr", { tab: "proc" }, { w: 560, h: 380 });
    if (k === "explorer") return this.open("explorer", { folder: this.home.id }, { w: 640, h: 400 });
    return this.openNode({ kind: "app", app: k, name: { browser: "Chrome", chat: "카카오톡", note: "메모장" }[k] || k });
  }
  menuAct(a) {
    const m = this.menu, n = this.node(m.id); this.menu = null;
    ({
      open: () => this.openNode(n, this.win(this.focus)),
      cut: () => this.copy(n, true), copy: () => this.copy(n),
      rename: () => { this.renaming = n.id; this.emit("renameStart", { node: n }); },
      trash: () => this.del(n), extract: () => this.extract(n), copypath: () => this.copyPath(n),
      openloc: () => { const t = this.node(n.target); if (!t) return; this.open("explorer", { folder: t.parent }, { w: 600, h: 380 }); this.sel = t.id; this.emit("openLocation", { node: n, target: t }); },
      more: () => this.toast("예전 메뉴가 열려요. 키보드 Shift+F10도 같아요"),
      paste: () => { this.focus = "desk"; this.paste(); },
      icons: () => { this.iconsOn = !this.iconsOn; this.emit("toggleIcons", { on: this.iconsOn }); },
      openwith: () => this.openWith(n),
      pin: () => { const k = m.key, on = !this.pinned.includes(k); this.pinned = on ? this.pinned.concat(k) : this.pinned.filter(x => x !== k); this.emit("pin", { app: k, on }); },
      refresh: () => {}, newfolder: () => { const f = this.folder(this.uniq("새 폴더", this.desk), this.desk); this.sel = f.id; this.renaming = f.id; this.emit("newFolder", { node: f }); },
      restore: () => this.restore(n), permdel: () => this.ask("파일 삭제", `'${this.show(n)}'을(를) 영구히 삭제하시겠습니까?`, ["예", "아니요"], b => { if (b === "예") { this.bin = this.bin.filter(x => x !== n); delete this.nodes[n.id]; this.emit("permDelete", { node: n }); } }),
    }[a] || (() => {}))();
    this.render();
  }
  press(ev) {
    if (ev.button !== 0) return;
    const p0 = this.pt(ev), t = ev.target, it = t.closest("[data-node]"), bar = t.closest("[data-drag]"), snip = t.closest("[data-snip]");
    if (t.closest("button, input, select")) return;
    if (snip) {
      const box = document.createElement("div"); box.className = "snipbox"; snip.appendChild(box);
      const mv = e => { const p = this.pt(e); Object.assign(box.style, { left: Math.min(p.x, p0.x) + "px", top: Math.min(p.y, p0.y) + "px", width: Math.abs(p.x - p0.x) + "px", height: Math.abs(p.y - p0.y) + "px" }); };
      const up = e => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); const p = this.pt(e); this.snipping = false;
        if (Math.abs(p.x - p0.x) < 8 || Math.abs(p.y - p0.y) < 8) return this.render();
        this.clip = { kind: "image" }; this.remember(this.clip, "캡처한 화면"); const f = this.file(`스크린샷 2026-11-29 2230${String(10 + this.kids(this.shots).length).slice(-2)}.png`, this.shots);
        this.emit("capture", { node: f }); this.toast("캡처한 화면이 클립보드에 복사됐어요. 사진 > 스크린샷 폴더에도 저장돼요"); };
      addEventListener("pointermove", mv); addEventListener("pointerup", up); return;
    }
    const rz = t.closest("[data-rz]");
    if (rz) {
      const w = this.win(rz.dataset.rz); this.front(w); const sw = w.w, sh = w.h; let moved = false;
      const mv = e => { const p = this.pt(e); moved = true; w.w = Math.max(320, sw + p.x - p0.x); w.h = Math.max(200, sh + p.y - p0.y); const cur = this.el.querySelector(`[data-win="${w.id}"]`); if (cur) { cur.style.width = w.w + "px"; cur.style.height = w.h + "px"; } };
      const up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); if (!moved) return; this.emit("resize", { win: w }); this.dragged = true; setTimeout(() => this.dragged = false, 0); this.render(); };
      addEventListener("pointermove", mv); addEventListener("pointerup", up); return;
    }
    const area = !it && !bar && (t.closest(".xlist") || (t.closest(".desk") && !t.closest("[data-win]") ? t.closest(".desk") : null));
    if (area) {
      let box = null;
      const mv = e => { const p = this.pt(e); if (!box && Math.hypot(p.x - p0.x, p.y - p0.y) < 6) return;
        if (!box) { box = document.createElement("div"); box.className = "band"; this.el.appendChild(box); }
        Object.assign(box.style, { left: Math.min(p.x, p0.x) + "px", top: Math.min(p.y, p0.y) + "px", width: Math.abs(p.x - p0.x) + "px", height: Math.abs(p.y - p0.y) + "px" }); };
      const up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); if (!box) return;
        const b = box.getBoundingClientRect(); box.remove();
        const hit = [...area.querySelectorAll("[data-node]")].filter(x => { const r = x.getBoundingClientRect(); return r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top; }).map(x => x.dataset.node);
        this.msel = new Set(hit); this.sel = hit[hit.length - 1] || null; const wEl = area.closest("[data-win]"); this.focus = wEl ? wEl.dataset.win : "desk";
        this.dragged = true; setTimeout(() => this.dragged = false, 0); if (hit.length) this.emit("boxSelect", { count: hit.length }); this.render(); };
      addEventListener("pointermove", mv); addEventListener("pointerup", up); return;
    }
    if (bar) {
      const w = this.win(bar.dataset.drag); if (!w) return; this.front(w);
      const el = this.el.querySelector(`[data-win="${w.id}"]`); let moved = false;
      if (w.max || w.snap) { /* 붙은 창을 끌면 원래 크기로 풀린다 */ }
      const sx = w.x, sy = w.y;
      const mv = e => { const p = this.pt(e); if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) < 4) return;
        if (!moved && (w.max || w.snap)) { w.max = false; w.snap = null; w.x = p.x - w.w / 2; w.y = 0; this.render(); }
        moved = true; const cur = this.el.querySelector(`[data-win="${w.id}"]`); w.x = Math.max(-w.w + 80, Math.min(W - 80, (w.max ? 0 : sx) + p.x - p0.x)); w.y = Math.max(0, Math.min(H - TB - 30, sy + p.y - p0.y));
        if (cur) { cur.style.left = w.x + "px"; cur.style.top = w.y + "px"; }
        this.el.classList.toggle("edgeL", p.x < 10); this.el.classList.toggle("edgeR", p.x > W - 10); };
      const up = e => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); this.el.classList.remove("edgeL", "edgeR");
        if (!moved) return; // 그냥 누르기는 click에서 처리(여기서 다시 그리면 두 번 누르기가 끊김)
        const p = this.pt(e); if (p.x < 10) this.snap(w, "left"); else if (p.x > W - 10) this.snap(w, "right"); else if (p.y < 4) { w.max = true; this.emit("max", { win: w }); } this.dragged = true; setTimeout(() => this.dragged = false, 0);
        this.render(); };
      addEventListener("pointermove", mv); addEventListener("pointerup", up); return;
    }
    if (it && !it.dataset.inbin && !t.closest(".ren")) {
      const n = this.node(it.dataset.node); let ghost = null;
      const mv = e => { const p = this.pt(e); if (!ghost && Math.hypot(p.x - p0.x, p.y - p0.y) < 6) return;
        if (!ghost) { ghost = it.cloneNode(true); ghost.classList.add("ghost"); this.el.appendChild(ghost); this.sel = n.id; }
        ghost.style.left = p.x - 36 + "px"; ghost.style.top = p.y - 30 + "px";
        this.el.querySelectorAll(".drop").forEach(x => x.classList.remove("drop"));
        ghost.style.display = "none"; const under = document.elementFromPoint(e.clientX, e.clientY); ghost.style.display = "";
        const d = under && under.closest("[data-drop]"); if (d && d !== it && d.dataset.drop) d.classList.add("drop"); };
      const up = e => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); if (!ghost) return;
        ghost.style.display = "none"; const under = document.elementFromPoint(e.clientX, e.clientY); ghost.remove();
        this.dragged = true; setTimeout(() => this.dragged = false, 0);
        const d = under && under.closest("[data-drop]"), id = d && d.dataset.drop, p = this.pt(e);
        if (id === "bin") this.del(n);
        else if (id === "chat") { const cw = this.wins.find(x => x.type === "chat"); cw.data.msgs.push({ me: 1, file: n.name }); this.emit("sendFile", { node: n }); this.render(); }
        else if (id && id !== n.id && id !== n.parent && this.nodes[id]) {
          const to = this.nodes[id], group = this.msel.size > 1 && this.msel.has(n.id) ? [...this.msel].map(i => this.node(i)).filter(x => x && !x.sys && x.id !== id) : [n];
          if (this.rootOf(n) !== this.rootOf(to)) { group.forEach(x => { const c = this.clone(x, to); this.emit("copyTo", { node: c, to }); }); this.toast("다른 드라이브로 끌면 옮기지 않고 복사돼요. 원본은 그대로예요"); this.render(); }
          else { group.forEach(x => this.move(x, to)); if (group.length > 1) { this.msel.clear(); this.emit("moveMany", { count: group.length, to }); } }
        }
        else if (id === n.parent && n.parent === this.desk.id && !d.closest("[data-win]")) { n.x = Math.max(0, p.x - 36); n.y = Math.max(0, Math.min(H - TB - 90, p.y - 30)); this.emit("arrange", { node: n }); this.render(); }
        else this.render(); };
      addEventListener("pointermove", mv); addEventListener("pointerup", up);
    }
  }
}
window.Sim = Sim;
})();
