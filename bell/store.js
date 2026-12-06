// 받은 알림을 이 휴대폰 안(IndexedDB)에만 쌓는다. 화면(app.js)과 서비스 워커(sw.js)가 같이 쓴다.
// 알림 한 개 = { id, at(밀리초), k(종류), t(제목), b(한 줄), f(긴 글, 없을 수 있음), u(주소, 없을 수 있음), read }
(() => {
  const DB_NAME = "bell";
  const STORE = "msgs";
  const KEEP = 300; // 이보다 많으면 오래된 것부터 지운다

  // 종류 이름과 묶음. 노트북 쪽 bell.py send --kind 값과 맞춘다
  const KINDS = {
    claude: { name: "Claude 끝남", group: "claude" },
    ask: { name: "Claude가 기다려요", group: "claude" },
    lms: { name: "LMS 마감", group: "school" },
    menu: { name: "학식", group: "school" },
    lesson: { name: "AI 공부", group: "school" },
    backup: { name: "백업", group: "etc" },
    system: { name: "알림함", group: "etc" },
  };
  const kindOf = k => KINDS[k] || { name: "알림", group: "etc" };

  function open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function run(mode, work) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = work(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(request && "result" in request ? request.result : undefined); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }

  const all = async () => ((await run("readonly", s => s.getAll())) || []).sort((a, b) => b.at - a.at);

  async function add(msg) {
    await run("readwrite", s => s.put({ ...msg, read: false }));
    const list = await all();
    if (list.length > KEEP) await run("readwrite", s => list.slice(KEEP).forEach(m => s.delete(m.id)));
  }

  const markRead = ids => run("readwrite", s => ids.forEach(id => {
    const get = s.get(id);
    get.onsuccess = () => get.result && !get.result.read && s.put({ ...get.result, read: true });
  }));
  const remove = id => run("readwrite", s => s.delete(id));
  const clear = () => run("readwrite", s => s.clear());
  const unreadCount = async () => (await all()).filter(m => !m.read).length;

  // 홈 화면 아이콘의 빨간 숫자(되는 기기에서만)
  async function updateBadge() {
    const n = await unreadCount();
    const nav = self.navigator;
    if (!nav || !nav.setAppBadge) return;
    try { n ? await nav.setAppBadge(n) : await nav.clearAppBadge(); } catch { /* 허락이 없으면 그냥 둔다 */ }
  }

  self.BellStore = { KINDS, kindOf, all, add, markRead, remove, clear, unreadCount, updateBadge };
})();
