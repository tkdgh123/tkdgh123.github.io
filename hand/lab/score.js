// 회색 장면 점수. 장면 수와 종류에 상관없이 결말 점수(endings[].pts)를 모아 다섯 축과 유형을 낸다.
// 유형 글은 본 테스트의 types.json을 그대로 쓴다(장면에 묶인 need 조건은 여기서는 보지 않는다).
import { AXES, rank, fill } from "../score.js";

export const FAST_MS = 3000;   // 이보다 빨리 손이 나가면 '바로 움직임'(급함 +1)
const sec = ms => (ms / 1000).toFixed(1);
// 판정 글은 숫자가 0인 문장을 뺀다. 본 테스트와 달리 다 빠지면 빈 글(장면이 그때그때 달라 0이 흔하다)
const verdict = (text, v) => fill(text.split(/(?<=요\.)\s+/).filter(p => !(p.match(/\{(\w+)\}/g) || []).some(m => v[m.slice(1, -1)] === 0)).join(" "), v);

// 한 장면의 결말과 기록으로 축 점수. 빨리 움직이면 급함 +1, 하려다 만 것이 있으면 망설임 +1
function scenePoints(spec, out) {
  const end = spec.endings.find(e => e.id === out.ending) || {};
  const got = Object.fromEntries(AXES.map(a => [a, end.pts?.[a] || 0]));
  if (out.first !== null && out.first < FAST_MS) got.rush += 1;
  if (out.back > 0) got.hesit += 1;
  const max = Object.fromEntries(AXES.map(a => [a, Math.max(0, ...spec.endings.map(e => e.pts?.[a] || 0))]));
  max.rush += 1; max.hesit += 1;
  return { got, max, end };
}

// 결과지 한 줄의 글: [ ]는 값이 없으면 빠지는 부분, {t} 첫 손까지 초, {at} 결말을 정한 초, {n} 누른 횟수, {back} 하려다 만 횟수, {v} 고른 값, {gap} 모자란 초, {del} 지운 글자 수
export function did(spec, out) {
  const end = spec.endings.find(e => e.id === out.ending);
  if (!end) return "";
  const v = { t: out.first === null ? "" : sec(out.first), at: out.at === null ? "" : sec(out.at), n: out.n, back: out.back,
    v: out.value === null ? "" : Number(out.value).toLocaleString("ko-KR"), gap: out.gap === null ? "" : sec(out.gap), del: out.del, typed: out.typed };
  // [ ] 안은 들어갈 값이 0이거나 비면 통째로 뺀다. "[{del}자 지우고 ]" 는 지운 글자가 없으면 안 보인다
  const empty = k => v[k] === 0 || v[k] === "" || v[k] === undefined;
  const kept = end.did.replace(/\[([^\]]*)\]/g, (_, part) => (part.match(/\{(\w+)\}/g) || []).some(m => empty(m.slice(1, -1))) ? "" : part);
  return kept.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
}

export function score(day, types) {
  const sum = Object.fromEntries(AXES.map(a => [a, 0])), max = Object.fromEntries(AXES.map(a => [a, 0]));
  const rows = [];
  for (const { spec, out } of day) {
    const p = scenePoints(spec, out);
    for (const a of AXES) { sum[a] += p.got[a]; max[a] += p.max[a]; }
    // 두드러짐: 결말 점수 중 가장 큰 값 + 빨리 움직임 + 하려다 만 횟수
    const sal = Math.max(0, ...Object.values(p.end.pts || {})) + (out.first !== null && out.first < FAST_MS ? 1 : 0) + out.back;
    rows.push({ id: spec.id, say: did(spec, out), sal, choice: p.end.choice });
  }
  const axes = Object.fromEntries(AXES.map(a => [a, max[a] ? Math.round(sum[a] / max[a] * 100) : 0]));
  const firsts = day.map(d => d.out.first).filter(v => v !== null);
  const v = {
    fast: firsts.filter(t => t < FAST_MS).length,
    none: day.filter(d => d.out.first === null).length,
    give: day.filter(d => (d.spec.endings.find(e => e.id === d.out.ending)?.pts?.give || 0) > 0).length,
    back: day.filter(d => d.out.back > 0).length,
    wait: Math.round(firsts.reduce((a, t) => a + t, 0) / 1000),
    del: day.reduce((a, d) => a + d.out.del, 0),
  };
  const [top, second] = rank(axes);
  const own = types.types.filter(t => t.top === top);
  const type = axes[second] < types.minSecond ? own[0] : own.find(t => t.with.includes(second)) || own[0];
  const best = rows.reduce((b, r) => r.sal > b.sal ? r : b, rows[0]);
  return { axes, type: { name: type.name, text: verdict(type.text, v) }, rows, best };
}
