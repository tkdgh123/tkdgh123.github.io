// 화면 순서: 첫 화면, 장면 다섯, 결과지. 주소에 ?r=가 있으면 친구 맞히기, ?scene=3이면 그 장면 하나만(시험용).
import { elev, chat, chick, rain, train } from "./scenes.js";
import { blankRec, score, pack, unpack } from "./score.js";
import { fillResult } from "./result.js";
import { saveCard } from "./card.js";
import { runGuess } from "./guess.js";
import * as stat from "./stat.js";

const $ = id => document.getElementById(id);
const IMG_WAIT_MS = 8000;
// 규칙 파일을 못 받으면 시작 단추에 다시 불러 달라고 적고 멈춘다
const [rules, types] = await Promise.all(["rules.json", "types.json"].map(f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); })))
  .catch(e => { $("start").textContent = "불러오지 못했어요. 새로고침해 주세요"; throw e; });
const q = new URLSearchParams(location.search);

const ORDER = [["elev", elev], ["chat", chat], ["chick", chick], ["rain", rain], ["train", train]];
const show = id => document.querySelectorAll(".screen").forEach(s => s.hidden = s.id !== id);

// 소리: sound/이름.mp3. 처음엔 꺼져 있고 첫 화면에서 켤 수 있다. 파일이 없으면 조용히 넘어간다
const SOUND_NAMES = ["button", "ding", "msg", "send", "plate", "rain", "splash", "doorlock", "doors", "depart", "ride"];
const sounds = {};
let soundOn = false;
const audio = name => sounds[name] ||= Object.assign(new Audio(`sound/${name}.mp3`), { preload: "auto" });
// 아이폰 사파리는 손으로 누른 순간에 한 번 재생해 본 소리만 나중에 혼자 재생한다. 시작 단추를 누를 때 소리를 다 깨워 둔다
function unlockSounds() {
  for (const name of SOUND_NAMES) {
    const a = audio(name);
    a.muted = true;
    a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; }, () => { a.muted = false; });
  }
}
function snd(name, loopOn, { rate = 1, vol = 1 } = {}) {
  if (!soundOn) return;
  const a = audio(name);
  if (loopOn === false) { a.pause(); return; }
  a.loop = loopOn === true;
  a.playbackRate = rate; a.volume = vol;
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
  // 친구 링크는 시간을 0.1초 단위로 담는다. 내 결과도 같은 기록으로 매겨야 친구 화면의 판정과 똑같다
  const sent = unpack(pack(rec));
  const s = score(sent, rules, types);
  show("result");
  fillResult({ s, rec: sent, scenes: rules.scenes, counts: null, erased: notes.erased, th: rules.th });
  window.scrollTo(0, 0);
  window.__done = { rec, s };
  // 숫자를 먼저 보내고 나서 읽어야 내 선택까지 들어간 비율이 나온다
  const link = location.origin + location.pathname + "?r=" + pack(rec);
  setActs(link);
  window.__link = link;
  if (!only) await stat.send(s.choices);
  const counts = await stat.read();
  fillResult({ s, rec: sent, scenes: rules.scenes, counts, erased: notes.erased, th: rules.th });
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
    if (how === "saved") toast("결과 이미지를 저장했어요.");
  };
  $("shareGuess").onclick = async () => {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: document.title, text: "내 손이 뭘 했는지 맞혀 봐", url: link }); return; } catch { return; }
    }
    try { await navigator.clipboard.writeText(link); toast("링크를 복사했어요. 친구한테 보내 보세요."); }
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
      fillResult({ s, rec: friendRec, scenes: rules.scenes, counts: null, erased: null, th: rules.th, friend: true });
      window.scrollTo(0, 0);
      fillResult({ s, rec: friendRec, scenes: rules.scenes, counts: await stat.read(), erased: null, th: rules.th, friend: true });
    },
    onTry: () => { location.href = location.pathname; },
  });
} else {
  show("intro");
  tickFeeds();
  $("soundOn").addEventListener("change", e => { soundOn = e.target.checked; });
  // ?scene=1~5면 그 장면만(시험용, 숫자를 보내지 않음). 없는 장면 번호면 시작하지 않는다
  const only = q.has("scene") ? ORDER[+q.get("scene") - 1]?.[0] : null;
  $("start").addEventListener("click", () => {
    if ($("start").disabled) return;
    $("start").disabled = true;   // 두 번 눌러 판이 둘 도는 것을 막는다
    if (soundOn) unlockSounds();
    play(only);
  }, { once: true });
  // 장면 그림을 다 받기 전에 시작하면 장면 시계가 먼저 흘러간다. 그림을 받을 때까지(길어도 8초) 잠가 둔다
  if (only !== undefined) {
    const imgs = [...document.querySelectorAll(".scene img")].map(i => i.decode().catch(() => {}));
    await Promise.race([Promise.all(imgs), new Promise(r => setTimeout(r, IMG_WAIT_MS))]);
    $("start").disabled = false;
  } else {
    $("start").textContent = "없는 장면 번호예요";
  }
}

// 첫 화면 카메라 시각이 초 단위로 흘러간다(멈춘 그림이 아니라 지금 녹화 중인 화면처럼)
function tickFeeds() {
  const times = [...document.querySelectorAll("#intro .ts time")];
  const t0 = performance.now();
  const tick = () => {
    if ($("intro").hidden) return;
    const sec = Math.floor((performance.now() - t0) / 1000) % 60;
    for (const t of times) t.textContent = `${t.dataset.from}:${String(sec).padStart(2, "0")}`;
    setTimeout(tick, 1000 - (performance.now() - t0) % 1000);
  };
  tick();
}
