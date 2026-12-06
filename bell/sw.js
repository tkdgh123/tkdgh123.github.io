// 알림함 서비스 워커: 노트북이 보낸 푸시를 받아 휴대폰 안에 쌓고 알림을 띄운다.
// 화면 파일은 먼저 새로 받아 보고, 인터넷이 없으면 저장해 둔 것을 보여 준다.
// 사이트(GitHub Pages)가 파일을 10분 캐시하라고 알려 주므로, 판이 바뀔 때 옛 사본을 섞어 쓰지 않게
// 불러오는 파일 주소에 판 번호를 붙이고(VERSION) 화면 파일은 늘 서버에 새것인지 물어본다(no-cache).
const VERSION = 6; // 판을 바꿀 때마다 올린다
importScripts(`store.js?v=${VERSION}`, `box.js?v=${VERSION}`);

const CACHE = `bell-v${VERSION}`;
const SHELL = ["./", "index.html", "style.css", "app.js", "store.js", "box.js", "manifest.webmanifest", "icon-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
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
    // 저장이 실패해도 알림은 꼭 띄운다(알림 없는 푸시가 거듭되면 iOS가 구독을 끊는다)
    try {
      if (m.x) {
        // 노트북이 보낸 새 잠금 열쇠. 알림에는 남기지 않는다. 못 받아 두면 그 까닭을 알림 글로 보여 준다
        try {
          await BellBox.install(BellBox.unb64u(m.x));
        } catch (err) {
          m.b = `잠금 열쇠를 못 받아 뒀어요(${(err && err.name) || "오류"}). 노트북에 열쇠를 다시 보내 달라고 해 주세요.`;
        }
      }
      delete m.x;
      if (m.k === "digest") {
        // 조용히 모아 둔 알림을 알리는 한 번. 알림 자체는 쌓지 않고, 화면이 열리면 노트북 상태에서 모아 둔 알림을 가져간다
        await tellPages({ type: "new", id: m.id, k: m.k });
        m.id = "";
      } else if (m.o) {
        // 내가 시킨 일의 답은 시킨 대화에 붙인다. 노트북이 새 갈래로 이었으면(rs) 다음 이어서는 그 갈래로
        const mine = await BellStore.get("me-" + m.o);
        if (mine && mine.s && m.s && mine.s !== m.s) m.rs = m.s;
        m.s = (mine && mine.s) || m.s || "o-" + m.o;
      }
      if (m.id) {
        await BellStore.add(m);
        if (m.o) await BellStore.patch("me-" + m.o, { s: m.s, st: m.k === "ask" ? "asking" : "done" });
        await BellStore.updateBadge();
        await tellPages({ type: "new", id: m.id, k: m.k });
      }
    } catch { /* 휴대폰 저장 공간 문제. 목록에는 못 남겨도 알림은 띄운다 */ }
    delete m.x;
    await self.registration.showNotification(m.t || "알림함", {
      body: m.b || "",
      tag: m.id || "digest",
      icon: "icon-192.png",
      badge: "badge.png",
      lang: "ko",
      data: { id: m.id },
    });
    // 긴 글과 파일 목록이 든 상자를 바로 열어 둔다(휴대폰에 채운 뒤 서버 사본을 지운다). 못 열면 화면을 열 때 다시
    if (m.r) await BellBox.fill(m.id).then(() => tellPages({ type: "new", id: m.id, k: m.k })).catch(e => console.warn("상자 못 엶", e && e.message));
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
