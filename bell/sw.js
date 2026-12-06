// 알림함 서비스 워커: 노트북이 보낸 푸시를 받아 휴대폰 안에 쌓고 알림을 띄운다.
// 화면 파일은 먼저 새로 받아 보고, 인터넷이 없으면 저장해 둔 것을 보여 준다.
importScripts("store.js");

const CACHE = "bell-v1";
const SHELL = ["./", "index.html", "style.css", "app.js", "store.js", "manifest.webmanifest", "icon-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

async function tellPages(message) {
  for (const client of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) client.postMessage(message);
}

self.addEventListener("push", e => {
  let m;
  try { m = e.data.json(); } catch { m = { t: "알림", b: e.data ? e.data.text() : "" }; }
  m.id = m.id || String(Date.now());
  m.at = m.at || Date.now();
  e.waitUntil((async () => {
    await BellStore.add(m);
    await BellStore.updateBadge();
    await tellPages({ type: "new", id: m.id, k: m.k });
    await self.registration.showNotification(m.t || "알림함", {
      body: m.b || "",
      tag: m.id,
      icon: "icon-192.png",
      badge: "badge.png",
      lang: "ko",
      data: { id: m.id },
    });
  })());
});

// 알림을 누르면 그 알림을 연 채로 알림함을 띄운다
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const id = (e.notification.data || {}).id;
  e.waitUntil((async () => {
    const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (pages[0]) {
      await pages[0].focus();
      pages[0].postMessage({ type: "open", id });
    } else {
      await self.clients.openWindow("./" + (id ? "?m=" + encodeURIComponent(id) : ""));
    }
  })());
});
