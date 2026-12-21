// 화면 순서: 첫 화면, 장면 다섯, 결과지. 주소에 ?r=가 있으면 친구 맞히기, ?scene=3이면 그 장면 하나만(시험용).
import { elev, chat, chick, rain, train } from "./scenes.js";
import { blankRec, score, pack, unpack } from "./score.js";
import { fillResult } from "./result.js";
import { saveCard } from "./card.js";
import { runGuess } from "./guess.js";
import * as stat from "./stat.js";

const $ = id => document.getElementById(id);
const [rules, types] = await Promise.all(["rules.json", "types.json"].map(f => fetch(f).then(r => r.json())));
const q = new URLSearchParams(location.search);

const ORDER = [["elev", elev], ["chat", chat], ["chick", chick], ["rain", rain], ["train", train]];
const show = id => document.querySelectorAll(".screen").forEach(s => s.hidden = s.id !== id);

// 소리: sound/이름.mp3. 처음엔 꺼져 있고 첫 화면에서 켤 수 있다. 파일이 없으면 조용히 넘어간다
const sounds = {};
let soundOn = false;
function snd(name, loopOn) {
  if (!soundOn) return;
  const a = sounds[name] ||= Object.assign(new Audio(`sound/${name}.mp3`), { preload: "auto" });
  if (loopOn === false) { a.pause(); return; }
  a.loop = loopOn === true;
  a.currentTime = 0;
  a.play().catch(() => {});
}

// 장면 사이 시각 카드(장면 머리의 시각을 그대로 쓴다)
async function clock(sec) {
  const card = $("clockcard");
  card.querySelector("span").textContent = sec.querySelector(".cap time").textContent;
  card.hidden = false;
  await new Promise(r => setTimeout(r, 900));
  card.hidden = true;
}

async function play(only) {
  const rec = blankRec(), notes = {};
  window.__rec = rec; // 화면 시험에서 읽는다
  for (const [id, run] of ORDER) {
    if (only && id !== only) continue;
    const sec = $(id);
    await clock(sec);
    show(id);
    await run(sec, rec, rules.scenes[id], snd, notes);
  }
  const s = score(rec, rules, types);
  show("result");
  fillResult({ s, counts: null, erased: notes.erased, th: rules.th });
  window.scrollTo(0, 0);
  window.__done = { rec, s };
  // 숫자를 먼저 보내고 나서 읽어야 내 선택까지 들어간 비율이 나온다
  const link = location.origin + location.pathname + "?r=" + pack(rec);
  setActs(link);
  window.__link = link;
  if (!only) await stat.send(s.choices);
  const counts = await stat.read();
  fillResult({ s, counts, erased: notes.erased, th: rules.th });
}

let toastTimer = 0;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("on"), 2400);
}

function setActs(link) {
  $("saveCard").onclick = async () => {
    const how = await saveCard($("paper"));
    if (how === "saved") toast("결과지 그림을 받았어요.");
  };
  $("shareGuess").onclick = async () => {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: document.title, text: "내 손이 뭘 했는지 맞혀 봐", url: link }); return; } catch { return; }
    }
    try { await navigator.clipboard.writeText(link); toast("링크를 복사했어요. 친구에게 보내 주세요."); }
    catch { prompt("이 링크를 복사해 주세요", link); }
  };
  $("again").onclick = () => { location.href = location.pathname; };
}

// 친구 맞히기
const packed = q.get("r");
const friendRec = packed && unpack(packed);
if (friendRec) {
  const s = score(friendRec, rules, types);
  show("guess");
  runGuess(s.choices, {
    onSee: async () => {
      show("result");
      $("acts").classList.add("friend");
      fillResult({ s, counts: null, erased: null, th: rules.th, friend: true });
      window.scrollTo(0, 0);
      fillResult({ s, counts: await stat.read(), erased: null, th: rules.th, friend: true });
    },
    onTry: () => { location.href = location.pathname; },
  });
} else {
  show("intro");
  $("soundOn").addEventListener("change", e => { soundOn = e.target.checked; });
  $("start").addEventListener("click", () => play(q.get("scene") && ORDER[+q.get("scene") - 1]?.[0]));
  $("start").disabled = false; // 그림 파일과 규칙을 다 받기 전에는 눌러도 아무 일이 없으므로 잠가 둔다
}
