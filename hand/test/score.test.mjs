// 행동 묶음 10가지를 넣어 유형과 결과지 줄이 생각한 대로 나오는지 본다.
// 돌리기: node hand/test/score.test.mjs
import { readFileSync } from "node:fs";
import { blankRec, score, pack, unpack } from "../score.js";

const rules = JSON.parse(readFileSync(new URL("../rules.json", import.meta.url)));
const types = JSON.parse(readFileSync(new URL("../types.json", import.meta.url)));

const make = f => { const r = blankRec(); f(r); return r; };
const people = {
  "서두르는 사람": [r => {
    Object.assign(r.e, { first: 300, kind: "close", close: 3 });
    Object.assign(r.c, { first: 1500, typed: 8, sentAt: 4000, vol: false });
    Object.assign(r.k, { ate: true, at: 2500 });
    Object.assign(r.r, { runAt: 800, home: true });
    Object.assign(r.t, { startAt: 400, boarded: true });
  }, "생각보다 손이 먼저인 사람"],
  "착한 급한 사람": [r => {
    Object.assign(r.e, { first: 500, kind: "open", open: 1 });
    Object.assign(r.c, { first: 1000, typed: 6, sentAt: 2500, vol: true });
    Object.assign(r.k, { pushed: true, at: 2000 });
    Object.assign(r.r, { runAt: 900, home: true });
    Object.assign(r.t, { startAt: 300, boarded: true });
  }, "문 잡아 주는 사람"],
  "양보하고 망설이는 사람": [r => {
    Object.assign(r.e, { first: 2000, kind: "open", open: 1 });
    Object.assign(r.c, { first: 9000, typed: 14, del: 12, sentAt: 24000, vol: true });
    Object.assign(r.k, { drops: 1, pushed: true, at: 13000 });
    Object.assign(r.r, { runAt: 9000, backs: 1, home: true });
    Object.assign(r.t, { startAt: 1500, stops: 1, boarded: true });
  }, null],
  "아무것도 안 하는 사람": [r => {}, "다음 차 타면 되지 하는 사람"],
  "나가는 사람": [r => {
    Object.assign(r.c, { first: null, left: true, leftAt: 3000 });
    Object.assign(r.t, { startAt: 2500, boarded: false, gap: 600 });
  }, null],
  "눈치 보는 사람": [r => {
    Object.assign(r.e, { first: 1800, kind: "open", open: 1 });
    Object.assign(r.c, { first: 21000, typed: 9, sentAt: 23000 });
    Object.assign(r.k, { ate: true, at: 13000 });
    Object.assign(r.r, { runAt: 10000, home: true });
    Object.assign(r.t, { startAt: 2000, boarded: true });
  }, null],
  "지우는 사람": [r => {
    Object.assign(r.e, { first: 1000, kind: "close", close: 1, open: 1 });
    Object.assign(r.c, { first: 5000, typed: 20, del: 20 });
    Object.assign(r.k, { drops: 3 });
    Object.assign(r.r, { runAt: 5000, backs: 2 });
    Object.assign(r.t, { startAt: 2000, stops: 2, gap: 1500 });
  }, null],
  "빨리 하고 고치는 사람": [r => {
    Object.assign(r.e, { first: 300, kind: "close", close: 1, open: 1 });
    Object.assign(r.c, { first: 1000, typed: 12, del: 10, sentAt: 6000 });
    Object.assign(r.k, { drops: 2, ate: true, at: 4000 });
    Object.assign(r.r, { runAt: 1000, backs: 1, home: true });
    Object.assign(r.t, { startAt: 500, stops: 1, boarded: true });
  }, null],
  "기다렸다 들어가는 사람": [r => {
    Object.assign(r.e, { first: 2500, kind: "open", open: 1 });
    Object.assign(r.c, { first: 10000, typed: 5, sentAt: 21000, vol: false });
    Object.assign(r.k, { ate: true, at: 7000 });
    Object.assign(r.r, { runAt: 9000, home: true });
    Object.assign(r.t, { startAt: 1500, boarded: true });
  }, null],
  "그냥 서 있는 급한 사람": [r => {
    Object.assign(r.e, { first: 200, kind: "close", close: 1 });
    Object.assign(r.t, { startAt: 200, boarded: true });
  }, null],
};

let bad = 0;
const seen = new Set();
for (const [who, [f, want]] of Object.entries(people)) {
  const r = make(f), s = score(r, rules, types);
  seen.add(s.type.name);
  const ok = !want || s.type.name === want;
  if (!ok) bad++;
  console.log(`${ok ? "ok " : "NO "} ${who.padEnd(14)} ${s.type.name}  ${JSON.stringify(s.axes)}`);
  console.log(`     ${s.type.text}`);
  console.log(`     한 줄(${s.best}): ${s.rows[s.best].say}  갈래 ${JSON.stringify(s.choices)}`);
  for (const k of "eckrt") if (!s.rows[k].say || /\{|undefined|NaN/.test(s.rows[k].say)) { bad++; console.log("     빈 줄 또는 덜 채운 줄", k, s.rows[k].say); }
  if (/\{|undefined|NaN/.test(s.type.text)) { bad++; console.log("     덜 채운 판정 글"); }
  const back = unpack(pack(r));
  if (JSON.stringify(score(back, rules, types)) !== JSON.stringify(s)) { bad++; console.log("     링크로 옮기면 결과가 달라짐", pack(r)); }
}
console.log(`\n나온 유형 ${seen.size}가지, 실패 ${bad}`);
process.exit(bad ? 1 : 0);
