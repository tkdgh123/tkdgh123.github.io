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
  arrow: '<svg class="lnk" viewBox="0 0 16 16" aria-hidden="true"><rect width="16" height="16" rx="2" fill="#fff" stroke="#8a929c"/><path d="M5 11c0-4 2-6 6-6M8 4h3.5v3.5" fill="none" stroke="#2f6fd0" stroke-width="1.8"/></svg>',
  cut: svg('<circle cx="16" cy="34" r="5" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="34" r="5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M19 30L34 8M29 30L14 8" stroke="currentColor" stroke-width="3"/>'),
  copy: svg('<rect x="16" y="14" width="22" height="28" rx="3" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 34V9a3 3 0 0 1 3-3h17" fill="none" stroke="currentColor" stroke-width="3"/>'),
  rename: svg('<rect x="6" y="16" width="36" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="3"/><path d="M28 10v28M24 10h8M24 38h8" stroke="currentColor" stroke-width="3"/>'),
  trash: svg('<path d="M12 14h24l-2 28H14z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M8 12h32M19 7h10" stroke="currentColor" stroke-width="3"/>'),
};
function iconOf(n) {
  if (n.kind === "folder") return ICON.folder;
  if (n.kind === "zip") return ICON.zip;
  if (n.kind === "app") return ICON[n.app] || ICON.note;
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
    const R = this.root = this.mk({ name: "로컬 디스크 (C:)", real: "C:", kind: "folder" });
    const users = this.mk({ name: "사용자", real: "Users", kind: "folder" }, R);
    const me = this.home = this.mk({ name: "user", real: "user", kind: "folder" }, users);
    this.desk = this.mk({ name: "바탕 화면", real: "Desktop", kind: "folder" }, me);
    this.down = this.mk({ name: "다운로드", real: "Downloads", kind: "folder" }, me);
    this.docs = this.mk({ name: "문서", real: "Documents", kind: "folder" }, me);
    this.pics = this.mk({ name: "사진", real: "Pictures", kind: "folder" }, me);
    this.shots = this.mk({ name: "스크린샷", real: "Screenshots", kind: "folder" }, this.pics);
    this.kakao = this.mk({ name: "카카오톡 받은 파일", kind: "folder" }, this.docs);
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
  find(name, under = this.root) { for (const k of this.kids(under)) { if (k.name === name) return k; if (k.children) { const f = this.find(name, k); if (f) return f; } } return null; }
  file(name, parent, extra = {}) { return this.mk(Object.assign({ name, kind: name.endsWith(".zip") ? "zip" : "file" }, extra), parent); }
  folder(name, parent) { return this.mk({ name, kind: "folder" }, parent); }
  lnk(name, target, parent) { return this.mk({ name, kind: "lnk", target: target.id }, parent); }
  pathOf(n) { const a = []; for (let x = n; x; x = this.nodes[x.parent]) a.unshift(x.real || x.name); return a.join("\\"); }
  show(n) { if (n.kind === "lnk") return n.name; if (n.kind !== "file" && n.kind !== "zip" || this.showExt) return n.name; return n.name.replace(/\.[^.]+$/, ""); }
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
    return { bin: "휴지통", taskmgr: "작업 관리자", settings: "설정", browser: "강의 자료실 - Chrome", chat: "나와의 채팅", app: d.title }[w.type] || "";
  }
  wicon(w) { return { explorer: ICON.explorer, bin: ICON.bin(this.bin.length), taskmgr: ICON.task, settings: ICON.gear, browser: ICON.browser, chat: ICON.chat, app: ICON[w.data.icon] || ICON.note, doc: w.data.ext ? ICON.file(w.data.ext) : ICON.note }[w.type]; }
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
    const z = this.zipOf(n);
    this.open("doc", { node: n.id, app: APPN[n.ext] || "앱", ext: n.ext, ro: !!z }, { w: 520, h: 360 });
    if (z) this.emit("openInZip", { node: n, zip: z });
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
  copy(n, cut) { if (!n || n.sys) return; this.clip = { op: cut ? "cut" : "copy", id: n.id }; this.emit(cut ? "cut" : "copy", { node: n }); this.toast(cut ? "잘라냈어요. 넣을 곳에서 Ctrl+V" : "복사했어요. 넣을 곳에서 Ctrl+V"); this.render(); }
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
  copyPath(n) { const p = '"' + this.pathOf(n) + '"'; this.clip = { kind: "text", text: p }; this.emit("copyPath", { node: n, path: p }); this.toast("경로를 복사했어요  " + p); }
  chatPaste() {
    const w = this.wins.find(x => x.type === "chat"); if (!w) return;
    if (!this.clip) return this.toast("클립보드가 비어 있어요");
    const m = this.clip.kind === "image" ? { me: 1, img: 1 } : this.clip.kind === "text" ? { me: 1, t: this.clip.text } : { me: 1, file: this.node(this.clip.id)?.name };
    w.data.msgs = (w.data.msgs || []).concat(m); this.emit("chatPaste", { kind: this.clip.kind || "file" }); this.render();
  }
  download(name) {
    const f = this.file(this.uniq(name, this.down), this.down);
    this.dlBubble = true; this.emit("download", { node: f }); this.render(); return f;
  }

  /* ---------- 글쇠 ---------- */
  key(combo) {
    if (this.locked) { this.locked = false; this.render(); return true; }
    const c = combo, w = this.win(this.focus), sel = this.node(this.sel);
    if (this.dialog) { if (c === "Enter" || c === "Esc") this.answer(c === "Enter" ? this.dialog.btns[0] : this.dialog.btns[this.dialog.btns.length - 1]); return true; }
    if (this.renaming) { const i = this.el.querySelector(".ren"); if (i && c === "Enter") this.rename(this.node(this.renaming), i.value); else if (c === "Esc") { this.renaming = null; this.render(); } return true; }
    if (c === "Esc") { this.menu = null; this.snipping = false; this.ncenter = false; this.startOpen = false; this.dlBubble = false; this.render(); return true; }
    const A = {
      "Win+D": () => this.toggleDesk(),
      "Win+M": () => { this.wins.forEach(x => x.min = true); this.focus = "desk"; this.emit("minAll"); },
      "Win+E": () => this.open("explorer", { folder: this.home.id }, { w: 640, h: 400 }),
      "Win+I": () => this.open("settings", {}, { w: 620, h: 420 }),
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
      "Delete": () => sel && this.del(sel),
      "Shift+Delete": () => sel && this.del(sel, true),
      "F2": () => sel && !sel.sys && (this.renaming = sel.id, this.emit("renameStart", { node: sel })),
      "Enter": () => sel && this.openNode(sel, w && w.type === "explorer" ? w : null),
      "Shift+F10": () => sel && this.toast("예전 오른쪽 클릭 메뉴(더 많은 옵션)가 열려요"),
    };
    if (!A[c]) return false;
    this.emit("key", { combo: c }); A[c](); this.render(); return true;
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
    const e = this.el, deskNodes = this.kids(this.desk);
    let col = 0, row = 0; const rows = 5;
    const icons = deskNodes.map(n => {
      if (n.x === undefined) { n.x = 10 + col * 88; n.y = 8 + row * 96; row++; if (row >= rows) { row = 0; col++; } } else { row++; if (row >= rows) { row = 0; col++; } }
      return this.item(n, `style="left:${n.x}px;top:${n.y}px"`);
    }).join("");
    const wins = this.wins.filter(w => !w.min).sort((a, b) => a.z - b.z).map(w => this.winHTML(w)).join("");
    const tb = [["start", "시작"], ["explorer", "파일 탐색기"], ["browser", "Chrome"], ["chat", "카카오톡"]];
    e.innerHTML = `<div class="desk${this.focus === "desk" ? " on" : ""}" data-drop="${this.desk.id}">${icons}</div>${wins}
      <div class="tb"><div class="tb-mid">${tb.map(([k, t]) => {
        const open = this.wins.find(w => k === "explorer" ? w.type === "explorer" : w.type === k);
        return `<button type="button" class="tbi${open ? " run" : ""}${open && this.focus === open.id ? " act" : ""}" data-tb="${k}" title="${t}">${ICON[k]}</button>`;
      }).join("")}${this.wins.filter(w => !["explorer", "browser", "chat"].includes(w.type)).map(w => `<button type="button" class="tbi run${this.focus === w.id ? " act" : ""}" data-tbw="${w.id}" title="${esc(this.title(w))}">${this.wicon(w)}</button>`).join("")}</div>
      <div class="tb-r"><span class="tray">한</span><button type="button" class="clock" data-act="ncenter">오후 10:30<br>2026-11-29</button><button type="button" class="peek" data-act="peek" title="바탕 화면 보기"></button></div></div>
      ${this.startOpen ? this.startHTML() : ""}
      ${this.ncenter ? this.ncHTML() : ""}
      ${this.menu ? this.menuHTML() : ""}
      ${this.alttab ? `<div class="alttab">${this.alttab.map(id => { const w = this.win(id); return w ? `<div class="${this.focus === id ? "on" : ""}"><i>${this.wicon(w)}</i><span>${esc(this.title(w))}</span></div>` : ""; }).join("")}</div>` : ""}
      ${this.snipping ? `<div class="snip" data-snip="1"><div class="snip-bar">끌어서 캡처할 곳을 고르세요 · Esc 취소</div></div>` : ""}
      ${this.dialog ? `<div class="modal"><div class="dlg"><h4>${esc(this.dialog.title)}</h4><p>${esc(this.dialog.msg).replace(/\n/g, "<br>")}</p><div class="btns">${this.dialog.btns.map((b, i) => `<button type="button" class="${i ? "" : "pri"}" data-ans="${esc(b)}">${esc(b)}</button>`).join("")}</div></div></div>` : ""}
      ${this.toastMsg ? `<div class="toast">${esc(this.toastMsg)}</div>` : ""}
      ${this.locked ? `<div class="lock" data-act="unlock"><b>10:30</b><span>11월 29일 일요일</span><em>아무 데나 누르면 다시 들어가요</em></div>` : ""}`;
    if (this.renaming) { const i = e.querySelector(".ren"); if (i) { i.focus(); if (oldVal !== null) i.value = oldVal; else i.select(); } }
  }
  item(n, attr = "") {
    const cut = this.clip && this.clip.op === "cut" && this.clip.id === n.id;
    const label = this.renaming === n.id ? `<input class="ren" value="${esc(this.show(n))}" spellcheck="false">` : `<span>${esc(n.app === "binicon" ? "휴지통" : this.show(n))}</span>`;
    const ic = n.app === "binicon" ? ICON.bin(this.bin.length) : iconOf(n);
    return `<div class="it${this.sel === n.id ? " sel" : ""}${cut ? " cut" : ""}" data-node="${n.id}" ${n.kind === "folder" || n.app === "binicon" ? `data-drop="${n.app === "binicon" ? "bin" : n.id}"` : ""} ${attr}><i>${ic}</i>${label}</div>`;
  }
  winHTML(w) {
    const geo = w.max ? `left:0;top:0;width:${W}px;height:${H - TB}px` : w.snap ? `left:${w.snap === "left" ? 0 : W / 2}px;top:0;width:${W / 2}px;height:${H - TB}px` : `left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px`;
    const hung = w.data.hung;
    return `<section class="win${this.focus === w.id ? " on" : ""}${w.max || w.snap ? " flat" : ""}${hung ? " hung" : ""}" data-win="${w.id}" style="${geo};z-index:${w.z}">
      <header class="tbar" data-drag="${w.id}"><i>${this.wicon(w)}</i><span>${esc(this.title(w))}${hung ? " (응답 없음)" : ""}</span>
      <button type="button" data-wb="min" title="최소화">${svg('<path d="M14 24h20" stroke="currentColor" stroke-width="2.5"/>')}</button><button type="button" data-wb="max" title="최대화">${svg('<rect x="15" y="15" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>')}</button><button type="button" data-wb="close" class="x" title="닫기">${svg('<path d="M16 16l16 16M32 16L16 32" stroke="currentColor" stroke-width="2.5"/>')}</button></header>
      <div class="wbody">${this["body_" + w.type](w)}</div></section>`;
  }
  body_explorer(w) {
    const f = this.node(w.data.folder) || this.home, inZip = f.kind === "zip" || this.zipOf(f);
    const nav = [this.home, this.desk, this.down, this.docs, this.pics].map(n => `<button type="button" class="nv${f.id === n.id ? " on" : ""}" data-go="${n.id}" data-drop="${n.id}">${n === this.home ? ICON.folder : ICON.folder}<span>${n === this.home ? "홈" : n.name}</span></button>`).join("") + `<button type="button" class="nv" data-go="${this.root.id}">${svg('<rect x="6" y="14" width="36" height="20" rx="3" fill="#9aa6b4"/><circle cx="36" cy="24" r="2" fill="#5ed38b"/>')}<span>로컬 디스크 (C:)</span></button>`;
    const cr = [], chain = []; for (let x = f; x; x = this.nodes[x.parent]) chain.unshift(x);
    const from = chain.findIndex(x => x.id === this.home.id);
    (from >= 0 ? chain.slice(from) : chain).forEach(x => cr.push(`<button type="button" data-go="${x.id}">${esc(x.id === this.home.id ? "user" : x.name)}</button>`));
    const items = this.kids(f);
    return `<div class="exp"><div class="xtool">
        <button type="button" data-xb="back" title="뒤로">${svg('<path d="M28 12L16 24l12 12" fill="none" stroke="currentColor" stroke-width="3"/>')}</button>
        <button type="button" data-xb="up" title="위로">${svg('<path d="M24 34V14M14 23l10-10 10 10" fill="none" stroke="currentColor" stroke-width="3"/>')}</button>
        ${w.data.edit ? `<input class="addr edit" value="${esc(this.pathOf(f))}" readonly data-addr="1">` : `<div class="addr" data-addr="1">${cr.join('<b>›</b>')}</div>`}
        <button type="button" class="vbtn" data-xb="view">보기 ▾</button>
        ${inZip ? `<button type="button" class="vbtn pri" data-xb="extract">모두 압축 풀기</button>` : ""}
      </div>
      ${w.data.view ? `<div class="vmenu"><div class="vi has">표시 ▸<div class="vsub"><button type="button" data-xb="ext">${this.showExt ? "✓ " : ""}파일 확장명</button><button type="button" data-xb="none">숨긴 항목</button></div></div></div>` : ""}
      <div class="xmain"><nav class="xnav">${nav}</nav>
      <div class="xlist" data-drop="${f.kind === "zip" ? "" : f.id}" data-area="${w.id}">${items.length ? items.map(n => this.item(n)).join("") : `<p class="empty">이 폴더는 비어 있습니다.</p>`}</div></div>
      <footer class="xstat">${items.length}개 항목${this.sel && this.nodes[this.sel] && this.nodes[this.sel].parent === f.id ? " · 1개 항목 선택함" : ""}</footer></div>`;
  }
  body_bin() {
    return `<div class="exp"><div class="xtool"><button type="button" class="vbtn" data-act="emptybin">휴지통 비우기</button><button type="button" class="vbtn" data-act="restoresel">선택한 항목 복원</button></div>
      <div class="xlist binl" data-area="bin">${this.bin.length ? this.bin.map(n => `<div class="it row${this.sel === n.id ? " sel" : ""}" data-node="${n.id}" data-inbin="1"><i>${iconOf(n)}</i><span>${esc(this.show(n))}</span><em>원래 위치: ${esc(this.pathOf(this.nodes[n.binFrom] || this.desk))}</em></div>`).join("") : `<p class="empty">휴지통이 비어 있습니다.</p>`}</div></div>`;
  }
  body_doc(w) {
    const d = w.data, n = this.node(d.node);
    return `<div class="doc">${d.ro ? `<p class="warn">압축 파일 안에서 연 문서예요. 임시 폴더 C:\\Users\\user\\AppData\\Local\\Temp 에 잠깐 풀린 사본이라, 고쳐도 원래 자리에 저장되지 않아요.</p>` : ""}<div class="paper"><b>${esc(n ? this.show(n) : d.name || "")}</b><i></i><i></i><i class="s"></i><i></i><i class="s"></i></div></div>`;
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
  body_settings() {
    const opts = ["1분", "3분", "5분", "10분", "15분", "30분", "1시간", "안 함"];
    const sel = (k) => `<select data-pw="${k}">${opts.map(o => `<option${this.power[k] === o ? " selected" : ""}>${o}</option>`).join("")}</select>`;
    return `<div class="set"><nav><b>설정</b><span>시스템</span><span>블루투스 및 장치</span><span>네트워크 및 인터넷</span><span>개인 설정</span><span>앱</span><span>계정</span><span>Windows 업데이트</span></nav>
      <div class="setm"><p class="crumb">시스템 › <b>전원 및 배터리</b></p><div class="card"><h5>화면 및 절전</h5>
      <label><span>전원 연결 시 다음 시간이 지나면 화면 끄기</span>${sel("screen")}</label>
      <label><span>전원 연결 시 다음 시간이 지나면 디바이스를 절전 모드로 전환</span>${sel("sleep")}</label></div></div></div>`;
  }
  body_browser(w) {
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
  ncHTML() { return `<div class="nc"><b>알림</b>${this.notes.length ? this.notes.map(n => `<div class="nt"><em>${esc(n.app)} · ${esc(n.time)}</em><p>${esc(n.text)}</p></div>`).join("") : "<p>새 알림 없음</p>"}<div class="cal">2026년 11월 29일 일요일</div></div>`; }
  menuHTML() {
    const m = this.menu, n = this.node(m.id), s = [];
    if (m.kind === "desk") s.push(["보기", "", 1], ["정렬 기준", "", 1], ["새로 고침", "refresh"], ["붙여넣기", "paste", !this.clip || this.clip.kind], ["새로 만들기 › 폴더", "newfolder"]);
    else if (m.kind === "bin") s.push(["복원", "restore"], ["삭제", "permdel"]);
    else if (n) {
      s.push(["열기", "open"]);
      if (n.kind === "zip") s.push(["모두 압축 풀기...", "extract"]);
      if (n.kind === "lnk") s.push(["파일 위치 열기", "openloc"]);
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
      ev.preventDefault(); const p = this.pt(ev), it = ev.target.closest("[data-node]");
      if (it) { this.sel = it.dataset.node; this.menu = { kind: it.dataset.inbin ? "bin" : "item", id: it.dataset.node, x: p.x, y: p.y }; this.emit("rightClick", { node: this.node(it.dataset.node) }); }
      else if (ev.target.closest(".desk")) { this.sel = null; this.menu = { kind: "desk", x: p.x, y: p.y }; this.focus = "desk"; this.emit("rightClick", { desk: true }); }
      this.render();
    });
    e.addEventListener("keydown", ev => {
      if (ev.target.classList.contains("ren")) { if (ev.key === "Enter") { ev.preventDefault(); this.rename(this.node(this.renaming), ev.target.value); } if (ev.key === "Escape") { this.renaming = null; this.render(); } return; }
      const k = { Escape: "Esc", ArrowLeft: "Left", ArrowRight: "Right", ArrowUp: "Up", ArrowDown: "Down", Delete: "Delete", Enter: "Enter", Tab: "Tab", F2: "F2", F4: "F4", F10: "F10" }[ev.key] || (ev.key.length === 1 ? ev.key.toUpperCase() : null);
      if (!k || ["Control", "Shift", "Alt", "Meta"].includes(ev.key)) return;
      const combo = [ev.metaKey && "Win", ev.ctrlKey && "Ctrl", ev.shiftKey && "Shift", ev.altKey && "Alt", k].filter(Boolean).join("+");
      if (this.key(combo)) ev.preventDefault();
    });
    e.addEventListener("focusout", ev => { if (ev.target.classList.contains("ren") && this.renaming) this.rename(this.node(this.renaming), ev.target.value); });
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
    if (q("[data-act=unlock]")) { this.locked = false; return this.render(); }
    if (!q(".startm") && !q("[data-tb=start]")) this.startOpen = false;
    if (!q(".nc") && !q("[data-act=ncenter]")) this.ncenter = false;
    const tb = q("[data-tb]");
    if (tb) {
      const k = tb.dataset.tb;
      if (k === "start") { this.startOpen = !this.startOpen; this.emit("startMenu"); return this.render(); }
      const ex = this.wins.find(x => x.type === k);
      if (ex) { if (ex.min || this.focus !== ex.id) this.front(ex); else { ex.min = true; this.focus = "desk"; } return this.render(); }
      if (k === "explorer") return this.open("explorer", { folder: this.home.id }, { w: 640, h: 400 });
      return this.openNode({ kind: "app", app: k, name: k });
    }
    if (q("[data-tbw]")) { const x = this.win(q("[data-tbw]").dataset.tbw); if (x.min || this.focus !== x.id) this.front(x); else { x.min = true; this.focus = "desk"; } return this.render(); }
    if (q("[data-start]")) { const k = q("[data-start]").dataset.start; this.startOpen = false; if (k === "gear") return this.open("settings", {}, { w: 620, h: 420 }); if (k === "task") return this.open("taskmgr", { tab: "proc" }, { w: 560, h: 380 }); if (k === "explorer") return this.open("explorer", { folder: this.home.id }, { w: 640, h: 400 }); return this.openNode({ kind: "app", app: k, name: { browser: "Chrome", chat: "카카오톡", note: "메모장" }[k] }); }
    if (q("[data-act=peek]")) { this.toggleDesk(); return this.render(); }
    if (q("[data-act=ncenter]")) { this.ncenter = !this.ncenter; if (this.ncenter) this.emit("ncenter"); return this.render(); }
    if (q("[data-act=power]")) { this.startOpen = false; this.toast("연습 화면이라 전원은 끌 수 없어요"); return; }
    if (w) {
      if (this.focus !== w.id || w.z !== this.z) this.front(w);
      const wb = q("[data-wb]");
      if (wb) { const a = wb.dataset.wb; if (a === "close") { if (w.data.hung) return this.toast("응답 없는 프로그램은 닫기가 잘 안 돼요. 작업 관리자로 끄세요"); this.close(w); } else if (a === "min") { w.min = true; this.focus = "desk"; this.emit("min", { win: w }); } else { w.max = !w.max; w.snap = null; this.emit("max", { win: w }); } return this.render(); }
      if (w.data.hung) return this.render();
      const xb = q("[data-xb]");
      if (xb) {
        const a = xb.dataset.xb, f = this.node(w.data.folder);
        if (a === "back" && w.data.hist.length) w.data.folder = w.data.hist.pop();
        if (a === "up" && f.parent) { w.data.hist.push(f.id); w.data.folder = f.parent; }
        if (a === "view") w.data.view = !w.data.view;
        if (a === "ext") { this.showExt = !this.showExt; w.data.view = false; this.emit("toggleExt", { on: this.showExt }); }
        if (a === "extract") { const z = f.kind === "zip" ? f : this.zipOf(f); this.extract(z); }
        return this.render();
      }
      if (q("[data-addr]") && !w.data.edit) { w.data.edit = true; this.emit("pathView", { path: this.pathOf(this.node(w.data.folder)) }); this.render(); const i = this.el.querySelector(".addr.edit"); if (i) { i.focus(); i.select(); } return; }
      if (w.data.edit && !q("[data-addr]")) w.data.edit = false;
      const go = q("[data-go]"); if (go) { w.data.hist.push(w.data.folder); w.data.folder = go.dataset.go; this.sel = null; w.data.edit = false; this.emit("navigate", { node: this.node(go.dataset.go), win: w }); return this.render(); }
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
    if (it && !it.dataset.inbin) { // 누를 때마다 다시 그려서 브라우저의 dblclick이 안 오므로 두 번 누르기를 직접 센다
      const id = it.dataset.node, now = Date.now(), last = this.lastClick; this.lastClick = { id, t: now };
      if (last && last.id === id && now - last.t < 500) { this.lastClick = null; this.sel = id; return this.openNode(this.node(id), w && w.type === "explorer" ? w : null); }
    }
    if (it) { this.sel = it.dataset.node; this.focus = w ? w.id : "desk"; this.emit("select", { node: this.node(this.sel) }); return this.render(); }
    if (!w && q(".desk")) { this.sel = null; this.focus = "desk"; this.dlBubble = false; return this.render(); }
    if (w && q(".xlist")) { this.sel = null; return this.render(); }
    this.render();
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
        this.clip = { kind: "image" }; const f = this.file(`스크린샷 2026-11-29 2230${String(10 + this.kids(this.shots).length).slice(-2)}.png`, this.shots);
        this.emit("capture", { node: f }); this.toast("캡처한 화면이 클립보드에 복사됐어요. 사진 > 스크린샷 폴더에도 저장돼요"); };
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
        if (moved) { const p = this.pt(e); if (p.x < 10) this.snap(w, "left"); else if (p.x > W - 10) this.snap(w, "right"); else if (p.y < 4) { w.max = true; this.emit("max", { win: w }); } this.dragged = true; setTimeout(() => this.dragged = false, 0); }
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
        else if (id && id !== n.id && id !== n.parent && this.nodes[id]) this.move(n, this.nodes[id]);
        else if (id === n.parent && n.parent === this.desk.id && !d.closest("[data-win]")) { n.x = Math.max(0, p.x - 36); n.y = Math.max(0, Math.min(H - TB - 90, p.y - 30)); this.emit("arrange", { node: n }); this.render(); }
        else this.render(); };
      addEventListener("pointermove", mv); addEventListener("pointerup", up);
    }
  }
}
window.Sim = Sim;
})();
