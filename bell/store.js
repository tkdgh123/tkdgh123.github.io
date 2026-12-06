// 받은 알림을 이 휴대폰 안(IndexedDB)에만 쌓는다. 화면(app.js), 서비스 워커(sw.js), 상자(box.js)가 같이 쓴다.
// 알림 한 개 = { id, at(밀리초), k(종류), t(제목), b(한 줄), f(긴 글), u(주소), read,
//               r(아직 안 연 상자), a(파일 목록), ask(허락 요청), dir(작업 폴더), s(대화 번호), o(내가 시킨 일 번호), st(내가 시킨 일 상태),
//               dl(마감 [[밀리초, 이름, 과목]]), quiet(조용히 받아 노트북 상태에서 가져온 것) }
// 받은 파일은 files에 "알림id:번호"로, 잠금 열쇠는 keys에 둔다.
(() => {
  const DB_NAME = "bell";
  const DB_VERSION = 2;
  const KEEP = 300; // 이보다 많으면 오래된 것부터 지운다

  // 종류 이름과 묶음. 노트북 쪽 bell.py send --kind 값과 맞춘다
  const KINDS = {
    claude: { name: "Claude 끝남", group: "claude" },
    ask: { name: "Claude가 기다려요", group: "claude" },
    file: { name: "파일", group: "claude" },
    me: { name: "내가 시킨 일", group: "claude" },
    lms: { name: "LMS 마감", group: "school" },
    menu: { name: "학식", group: "school" },
    lesson: { name: "AI 공부", group: "school" },
    backup: { name: "백업", group: "etc" },
    system: { name: "알림함", group: "etc" },
    digest: { name: "조용히 온 알림", group: "etc" },
  };
  const kindOf = k => KINDS[k] || { name: "알림", group: "etc" };

  function open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("msgs")) db.createObjectStore("msgs", { keyPath: "id" });
        if (!db.objectStoreNames.contains("keys")) db.createObjectStore("keys");
        if (!db.objectStoreNames.contains("files")) db.createObjectStore("files");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function run(stores, mode, work) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      const request = work(...[].concat(stores).map(s => tx.objectStore(s)));
      tx.oncomplete = () => { db.close(); resolve(request && "result" in request ? request.result : undefined); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
  const filesOf = id => IDBKeyRange.bound(id + ":", id + ":~"); // 파일 번호는 숫자라 "~"보다 앞

  const all = async () => ((await run("msgs", "readonly", s => s.getAll())) || []).sort((a, b) => b.at - a.at);
  const get = id => run("msgs", "readonly", s => s.get(id));

  async function add(msg) {
    await run("msgs", "readwrite", s => s.put({ read: false, ...msg }));
    const list = await all();
    if (list.length > KEEP) for (const m of list.slice(KEEP)) await remove(m.id);
  }

  // 알림 하나의 칸 몇 개만 바꾼다. 바뀐 알림을 돌려준다
  async function patch(id, change) {
    let result;
    await run("msgs", "readwrite", s => {
      const req = s.get(id);
      req.onsuccess = () => { if (req.result) { result = { ...req.result, ...change }; s.put(result); } };
    });
    return result;
  }

  const markRead = ids => run("msgs", "readwrite", s => ids.forEach(id => {
    const req = s.get(id);
    req.onsuccess = () => req.result && !req.result.read && s.put({ ...req.result, read: true });
  }));
  const remove = id => run(["msgs", "files"], "readwrite", (m, f) => { m.delete(id); f.delete(filesOf(id)); });
  const clear = () => run(["msgs", "files"], "readwrite", (m, f) => { m.clear(); f.clear(); });
  const unreadCount = async () => (await all()).filter(m => !m.read).length;

  const getKey = name => run("keys", "readonly", s => s.get(name));
  const setKey = (name, value) => run("keys", "readwrite", s => s.put(value, name));
  const getFile = (id, index) => run("files", "readonly", s => s.get(`${id}:${index}`));
  const putFile = (id, index, blob) => run("files", "readwrite", s => s.put(blob, `${id}:${index}`));

  // 홈 화면 아이콘의 빨간 숫자(되는 기기에서만)
  async function updateBadge() {
    const n = await unreadCount();
    const nav = self.navigator;
    if (!nav || !nav.setAppBadge) return;
    try { n ? await nav.setAppBadge(n) : await nav.clearAppBadge(); } catch { /* 허락이 없으면 그냥 둔다 */ }
  }

  self.BellStore = { KINDS, kindOf, all, get, add, patch, markRead, remove, clear, unreadCount, updateBadge, getKey, setKey, getFile, putFile };
})();
