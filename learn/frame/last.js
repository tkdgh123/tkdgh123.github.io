// 공부 화면을 열면 이 기기에 "최근에 연 화면"으로 적어 둬요. 공부 칸 첫 화면의 '이어서 하기'가 이 목록을 읽어요.
// 쓰는 법: 공부 화면마다 <script src="(상대 경로)/frame/last.js" defer></script> 한 줄. 목록 화면(index.html)에는 넣지 않아요.
// 적는 곳은 이 브라우저의 localStorage "learn:recent" 하나예요. 어디로도 보내지 않아요.
(() => {
  const KEY = "learn:recent";
  const KEEP = 6;   // 몇 개까지 기억할지

  // 주소에서 공부 칸 안쪽 경로만 남겨요 (예: f4/pass3.html). 첫 화면은 이 경로 앞에 아무것도 안 붙이고 바로 이어요.
  const path = location.pathname.split("/learn/")[1];
  if (!path) return;

  let list = [];
  try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch { list = []; }
  list = list.filter(item => item.path !== path);
  list.unshift({ path, title: document.title, at: Date.now() });
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, KEEP))); } catch { /* 저장이 막힌 브라우저면 그냥 넘어가요 */ }
})();
