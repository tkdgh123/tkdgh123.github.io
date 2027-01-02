// 잠긴 파일을 요청하면, 이 기기에 열쇠가 있을 때만 암호문(lock/f/*.enc)을 풀어서 돌려준다.
// 어떤 파일이 잠겼는지 목록도 암호문(lock/files.enc)이라 열쇠 없이는 이름조차 모른다.
const TYPES = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", json: "application/json", webp: "image/webp", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", pdf: "application/pdf", gif: "image/gif", ico: "image/x-icon", avif: "image/avif", mjs: "text/javascript", txt: "text/plain; charset=utf-8", md: "text/plain; charset=utf-8", csv: "text/csv; charset=utf-8", woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", mp4: "video/mp4", webm: "video/webm", glb: "model/gltf-binary", wasm: "application/wasm" };
const dec = (key, b) => crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12));
const db = mode => new Promise((res, rej) => {
  const o = indexedDB.open("lock", 1);
  o.onupgradeneeded = () => o.result.createObjectStore("k");
  o.onsuccess = () => res(o.result.transaction("k", mode).objectStore("k"));
  o.onerror = rej;
});
const read = name => db("readonly").then(s => new Promise(res => {
  const r = s.get(name);
  r.onsuccess = () => { try { res(r.result); } catch { res(null); } };   // 사파리는 못 읽는 열쇠에서 여기서 오류를 낸다
  r.onerror = () => res(null);
}));
// raw: 꺼낼 수 없는 열쇠를 못 읽는 사파리에서만 쓰는 자리(lock/key.js의 remember)
async function readKey() {
  const [key, raw, exp] = await Promise.all([read("key"), read("raw"), read("exp")]);
  const k = key || raw && await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  return k ? { k, exp } : null;
}
// 열쇠는 한 번만 꺼내 두고 쓴다(요청마다 IndexedDB를 열면 그림이 많은 페이지가 느려진다).
// 아직 열쇠가 없으면 다음 요청 때 다시 보고, 휴대폰처럼 시간이 정해진 열쇠는 지나면 지운다
let keyP = null;
async function getKey() {
  const got = await (keyP ??= readKey().catch(() => null));
  if (got && !(got.exp < Date.now())) return got.k;
  keyP = null; man = null;
  if (got) { const s = await db("readwrite"); for (const name of ["key", "raw", "exp"]) s.delete(name); }
  return null;
}
let man = null, manAt = 0;
async function manifest(key) {
  if (man && Date.now() - manAt < 60e3) return man;
  const r = await fetch("/lock/files.enc", { cache: "no-cache" });
  man = r.ok ? JSON.parse(new TextDecoder().decode(await dec(key, new Uint8Array(await r.arrayBuffer())))) : {};
  manAt = Date.now();
  return man;
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
// 잠금 화면이 열쇠를 새로 넣거나 지운 뒤, 여기서 읽히는지 묻는다
self.addEventListener("message", e => {
  if (e.data !== "lock-check") return;
  keyP = null; man = null;
  e.waitUntil((async () => {
    const key = await getKey();
    return !key ? "no-key" : Object.keys(await manifest(key)).length ? "ok" : "error";
  })().catch(() => "error").then(answer => e.ports[0].postMessage(answer)));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== "GET" || u.pathname.startsWith("/lock/") || u.pathname.startsWith("/vault/")) return;
  let p = decodeURIComponent(u.pathname.slice(1));
  if (p === "" || p.endsWith("/")) p += "index.html";
  e.respondWith(serve(e.request, p));
});

async function serve(req, p) {
  try {
    const key = await getKey();
    const id = key && (await manifest(key))[p];
    if (!id) return fetch(req);
    const r = await fetch(`/lock/f/${id}.enc`, { cache: "no-cache" });
    if (!r.ok) return fetch(req);
    const plain = await dec(key, new Uint8Array(await r.arrayBuffer()));
    return new Response(plain, { headers: { "Content-Type": TYPES[p.split(".").pop()] || "application/octet-stream" } });
  } catch {
    return fetch(req);
  }
}
