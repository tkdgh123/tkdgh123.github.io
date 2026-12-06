// 노트북과 이 휴대폰 사이의 잠근 상자. 긴 답, 파일, 내가 시킨 일, 노트북 상태가 이 길로 오간다.
// 열쇠는 연결할 때 노트북이 웹 푸시로 이 휴대폰에만 보낸 32바이트. 받자마자 꺼낼 수 없는 열쇠(CryptoKey) 둘과 통로 이름으로
// (아이폰처럼 그걸 저장 못 하는 곳은 두 열쇠 바이트로)
// 바꿔 IndexedDB keys.box에 두고 원래 바이트는 버린다(같은 주소의 다른 페이지가 읽어 가도 쓸 수 없게). 서버에는 암호문만 남는다.
// 노트북 쪽 짝은 ~/bell/box.py. 두 파일의 이름표("bell box v1", down, up, channel)와 자리는 늘 같아야 한다.
(() => {
  const DOCS = "https://firestore.googleapis.com/v1/projects/changupsil-board/databases/(default)/documents/";
  const WEB_KEY = "AIzaSyAIAE7UPt3jRirq331QOqhhRwoyiF9spGM"; // 게시판과 같은 공개 웹 키. 허락은 규칙이 정한다
  const CHUNK_BYTES = 700000;      // 상자 하나에 들어가는 원래 크기(box.py와 같음)
  const MAX_FILE_BYTES = 10000000; // 파일 하나 한도
  const text = new TextEncoder();

  function b64u(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const newName = () => b64u(crypto.getRandomValues(new Uint8Array(16))); // 22자

  async function derive(secret, label, length = 32) {
    const base = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "HKDF", hash: "SHA-256", salt: text.encode("bell box v1"), info: text.encode(label) }, base, length * 8);
    return new Uint8Array(bits);
  }
  const aes = bytes => crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);

  // 노트북이 보낸 열쇠 바이트를 받아 두기. down = 노트북이 잠근 것 열기, up = 내가 노트북에 보낼 것 잠그기
  async function install(secret) {
    const down = await derive(secret, "down"), up = await derive(secret, "up");
    const channel = b64u(await derive(secret, "channel", 16));
    try {
      await BellStore.setKey("box", { down: await aes(down), up: await aes(up), channel });
    } catch {
      // 아이폰 사파리는 서비스 워커에서 꺼낼 수 없는 열쇠(CryptoKey)를 저장하지 못한다(DataCloneError).
      // 그때는 두 열쇠 바이트로 둔다(노트북 원래 열쇠 32바이트는 어느 쪽이든 남기지 않는다)
      await BellStore.setKey("box", { down, up, channel, raw: true });
    }
  }

  async function seal(keys, label, name, bytes) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: text.encode(name) }, keys[label], bytes));
    const out = new Uint8Array(12 + sealed.length);
    out.set(iv);
    out.set(sealed, 12);
    return b64u(out);
  }
  async function unseal(keys, label, name, sealedText) {
    const raw = unb64u(sealedText);
    return new Uint8Array(await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: raw.subarray(0, 12), additionalData: text.encode(name) }, keys[label], raw.subarray(12)));
  }

  const hasKeys = async () => !!(await BellStore.getKey("box"));
  async function mustKeys() {
    const keys = await BellStore.getKey("box");
    if (!keys) throw new Error("no-secret");
    return keys.raw ? { down: await aes(keys.down), up: await aes(keys.up), channel: keys.channel } : keys;
  }

  async function fs(method, path, body) {
    const r = await fetch(DOCS + path + (path.includes("?") ? "&" : "?") + "key=" + WEB_KEY, {
      method, headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined,
    });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error("fs-" + r.status);
    return r.json();
  }
  const doc = d => ({ fields: { d: { stringValue: d } } });

  // ---- 노트북이 보낸 상자 받기 ----
  // 열기만 하고 지우지는 않는다. 휴대폰에 다 저장한 뒤 dropBoxes로 지운다(중간에 끊겨도 다시 받을 수 있게)
  async function openBox(name) {
    const s = await mustKeys();
    const got = await fs("GET", "bellbox/" + name);
    return got && unseal(s, "down", name, got.fields.d.stringValue);
  }
  async function dropBoxes(names) {
    for (const name of names) await fs("DELETE", "bellbox/" + name).catch(() => {});
  }
  // 파일 조각을 모두 받아 하나로. 저장한 뒤 dropFile(item)으로 서버 조각을 지운다
  async function takeFile(item) {
    const parts = [];
    for (const name of item.p.slice(0, Math.ceil(MAX_FILE_BYTES / CHUNK_BYTES) + 1)) {
      const part = await openBox(name);
      if (!part) throw new Error("gone");
      parts.push(part);
    }
    return new Blob(parts, { type: item.ty || "application/octet-stream" });
  }
  const dropFile = item => dropBoxes(item.p);

  // 알림에 상자 이름(r)만 왔으면 열어서 긴 글, 파일 목록, 허락 요청을 알림에 채운다.
  // 서비스 워커와 화면이 같은 상자를 동시에 열 수 있다. 먼저 채운 쪽 결과를 '지워짐'으로 덮지 않는다
  async function fill(id) {
    const m = await BellStore.get(id);
    if (!m || !m.r) return m;
    let bytes;
    try {
      bytes = await openBox(m.r);
    } catch (e) {
      if (e.name !== "OperationError") return m; // 열쇠 없음, 인터넷 문제, 저장소 문제: 다음에 다시
      bytes = null; // 열쇠가 바뀌어 못 푸는 상자
    }
    if (!bytes) {
      const now = await BellStore.get(id);
      return now && now.r ? BellStore.patch(id, { r: null, lost: true }) : now; // 이미 가져갔거나 7일이 지나 지워짐
    }
    const env = JSON.parse(new TextDecoder().decode(bytes));
    const done = await BellStore.patch(id, { f: env.f || m.f, a: env.a || [], ask: env.ask || null, dir: env.dir || "", r: null, lost: false });
    await dropBoxes([m.r]);
    return done;
  }

  // ---- 노트북에 보내기 ----
  async function putBox(bytes) {
    const s = await mustKeys();
    const name = newName();
    await fs("POST", `bellbox?documentId=${name}`, doc(await seal(s, "up", name, bytes)));
    return name;
  }
  async function putFile(file) {
    if (file.size > MAX_FILE_BYTES) throw new Error("too-big");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const p = [];
    for (let i = 0; i < bytes.length || i === 0; i += CHUNK_BYTES) p.push(await putBox(bytes.subarray(i, i + CHUNK_BYTES)));
    return { n: file.name, ty: file.type || "application/octet-stream", sz: file.size, p };
  }

  // 일 시키기, 허락 답, 멈추기를 통로에 넣는다. 돌려주는 번호로 노트북이 가져갔는지 본다
  async function sendOrder(order) {
    const s = await mustKeys();
    const id = newName();
    const body = text.encode(JSON.stringify({ ...order, id, at: Date.now() }));
    await fs("POST", `bellq/${s.channel}/m?documentId=${id}`, doc(await seal(s, "up", id, body)));
    return id;
  }
  async function orderWaiting(id) {
    const s = await mustKeys();
    return !!(await fs("GET", `bellq/${s.channel}/m/${id}`));
  }

  // 노트북 상태 { at, busy, now, task, queue, dirs }. 노트북이 1분마다 쓴다
  async function beat() {
    const s = await mustKeys();
    const ch = s.channel;
    const got = await fs("GET", "bellbeat/" + ch);
    return got ? JSON.parse(new TextDecoder().decode(await unseal(s, "down", ch, got.fields.d.stringValue))) : null;
  }

  self.BellBox = { MAX_FILE_BYTES, unb64u, install, hasKeys, fill, takeFile, dropFile, putFile, sendOrder, orderWaiting, beat };
})();
