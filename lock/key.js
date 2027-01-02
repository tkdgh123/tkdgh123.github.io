// 잠금 열쇠를 다루는 함수. 잠금 화면(gate.js)과 휴대폰 등록 화면(phone.js)이 같이 쓴다.
//
// 휴대폰은 비밀번호 없이 패스키(Face ID)로 연다.
//   1) 휴대폰이 P-256 열쇠 한 쌍을 만들고, 개인 열쇠를 패스키에서만 나오는 값(PRF)으로 잠근다
//   2) 노트북의 phone_key.py가 잠금 열쇠를 그 공개 열쇠로 감싸 lock/devices.json에 넣는다
//   3) Face ID를 통과하면 PRF로 개인 열쇠를 풀고, 그걸로 잠금 열쇠를 푼다
// devices.json은 누구나 받을 수 있지만 그 패스키가 없으면 풀 수 없다.
const PHONE_OPEN_MS = 24 * 60 * 60 * 1000;   // 휴대폰에서 한 번 열면 이만큼 열려 있다
const PRF_SALT = new TextEncoder().encode("changupsil-lock-prf-v1");

const store = mode => new Promise((res, rej) => {
  const o = indexedDB.open("lock", 1);
  o.onupgradeneeded = () => o.result.createObjectStore("k");
  o.onsuccess = () => res(o.result.transaction("k", mode).objectStore("k"));
  o.onerror = rej;
});
const req = r => new Promise((res, rej) => { r.onsuccess = () => { try { res(r.result); } catch (e) { rej(e); } }; r.onerror = () => rej(r.error); });
const readStore = name => store("readonly").then(s => req(s.get(name)));
const putStore = (name, value) => store("readwrite").then(s => req(s.put(value, name)));
const dropStore = name => store("readwrite").then(s => req(s.delete(name)));

const b64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const dec = (key, b) => crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12));
const works = (key, l) => dec(key, b64(l.check)).then(() => true, () => false);
const aesKey = raw => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);

async function hkdf(secret, info, use) {
  const base = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: new TextEncoder().encode(info) }, base, { name: "AES-GCM", length: 256 }, false, [use]);
}
const prfKey = (prf, use) => hkdf(prf, "changupsil-lock-phone-private", use);

const getDevices = () => fetch("/lock/devices.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : []).catch(() => []);
const onPhone = () => matchMedia("(pointer: coarse)").matches;   // 휴대폰에는 기한 없는 열쇠를 남기지 않는다
const canPasskey = () => !!window.PublicKeyCredential && window.top === window;

// 패스키를 확인하고 { id, prf }를 돌려준다
async function askPasskey(ids, signal) {
  const cred = await navigator.credentials.get({ signal, publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, userVerification: "required",
    allowCredentials: ids.map(id => ({ type: "public-key", id: b64(id), transports: ["internal"] })),
    extensions: { prf: { eval: { first: PRF_SALT } } },
  } });
  return { id: b64u(cred.rawId), prf: cred.getClientExtensionResults().prf?.results?.first };
}

// 패스키로 잠금 열쇠(32바이트)를 꺼낸다
async function rawFromPasskey(devices, signal) {
  const { id, prf } = await askPasskey(devices.map(d => d.id), signal);
  const d = devices.find(d => d.id === id);
  if (!d || !prf) throw new Error("no-prf");
  const curve = { name: "ECDH", namedCurve: "P-256" };
  const priv = await crypto.subtle.importKey("pkcs8", await dec(await prfKey(prf, "decrypt"), b64(d.priv)), curve, false, ["deriveBits"]);
  const eph = await crypto.subtle.importKey("raw", b64(d.eph), curve, false, []);
  const shared = await crypto.subtle.deriveBits({ name: "ECDH", public: eph }, priv, 256);
  return dec(await hkdf(shared, "changupsil-lock-device " + id, "decrypt"), b64(d.box));
}

// 서비스 워커를 켜고, 새 판이 있으면 바뀔 때까지 기다린다
async function worker() {
  if (!("serviceWorker" in navigator)) return null;
  const reg = await navigator.serviceWorker.register("/sw.js");
  await reg.update().catch(() => {});
  const next = reg.installing || reg.waiting;
  if (next) await new Promise(r => { next.addEventListener("statechange", () => next.state === "activated" && r()); setTimeout(r, 4000); });
  return (await navigator.serviceWorker.ready).active;
}
// 서비스 워커가 저장된 열쇠로 실제로 풀 수 있는지 물어본다: "ok", "no-key"(열쇠를 못 읽음), "error"(통신 오류나 답 없음)
const askWorker = sw => new Promise(res => {
  const ch = new MessageChannel();
  ch.port1.onmessage = e => res(e.data);
  setTimeout(() => res("error"), 8000);
  sw.postMessage("lock-check", [ch.port2]);
});

// 이 기기의 열쇠를 지우고, 서비스 워커가 메모리에 둔 것도 버리게 한다
async function forgetKey() {
  for (const name of ["key", "raw", "exp"]) await dropStore(name);
  const sw = navigator.serviceWorker?.controller;
  if (sw) await askWorker(sw);
}

// 열쇠를 이 기기에 둔다. forMs가 있으면 그 시간이 지난 뒤 사이트를 열 때 서비스 워커가 지운다
async function remember(raw, forMs) {
  await dropStore("raw");
  if (forMs) await putStore("exp", Date.now() + forMs); else await dropStore("exp");
  await putStore("key", await aesKey(raw));
  const sw = await worker();
  // 서비스 워커가 꺼낼 수 없는 열쇠(CryptoKey)를 못 읽는 사파리가 있다. 기한이 있는 휴대폰에서 그럴 때만 바이트로도 둔다
  if (forMs && sw && await askWorker(sw) === "no-key") await putStore("raw", new Uint8Array(raw));
}
