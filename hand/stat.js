// 모두의 비율. 장면마다 고른 갈래(1~3)만 +1 한다. 쓴 글, 시간, 기기 정보는 보내지 않는다.
// 문서 handstat/{장면}{갈래} 의 n 하나. 규칙(~/fbtest/games.live.rules, 배포본)이 +1만 허락한다.
// 데칼코마니와 같은 게임 프로젝트 changupsil-games. 키는 브라우저용 공개 키다.
const BASE = "https://firestore.googleapis.com/v1/projects/changupsil-games/databases/(default)/documents";
const KEY = "AIzaSyDV8DhPAFyWoOHUanZ6RLLWuvZZzWB2hjg";
// 실제 주소에서만 센다. 노트북 시험은 ?emu로 에뮬레이터에 붙인다
const EMU = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has("emu");
const LIVE = location.hostname === "tkdgh123.github.io" || EMU;
const URL0 = EMU ? "http://127.0.0.1:8080/v1/projects/changupsil-games/databases/(default)/documents" : BASE;
// 숫자를 보내고 읽는 데 이보다 오래 걸리면 비율 없이 결과지를 둔다
const NET_WAIT_MS = 6000;
const DOC = "projects/changupsil-games/databases/(default)/documents/handstat/";

export async function send(ch) {
  if (!LIVE) return false;
  const writes = Object.entries(ch).map(([k, v]) => ({
    transform: { document: DOC + k + v, fieldTransforms: [{ fieldPath: "n", increment: { integerValue: "1" } }] },
  }));
  try {
    const r = await fetch(`${URL0}:commit?key=${KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ writes }), signal: AbortSignal.timeout(NET_WAIT_MS) });
    return r.ok;
  } catch { return false; }
}

// { e1: 12, e2: 3, ... } 또는 못 읽으면 null
export async function read() {
  try {
    const r = await fetch(`${URL0}/handstat?key=${KEY}&pageSize=50`, { signal: AbortSignal.timeout(NET_WAIT_MS) });
    if (!r.ok) return null;
    const j = await r.json(), out = {};
    for (const d of j.documents || []) out[d.name.split("/").pop()] = +(d.fields?.n?.integerValue || 0);
    return out;
  } catch { return null; }
}

// 장면 k에서 갈래 v를 고른 비율(0~1). 표본이 너무 적으면 null
export function ratio(counts, k, v, minTotal = 10) {
  if (!counts) return null;
  const total = [1, 2, 3].reduce((a, i) => a + (counts[k + i] || 0), 0);
  return total >= minTotal ? (counts[k + v] || 0) / total : null;
}
