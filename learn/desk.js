// 공부 칸 첫 화면: 이 기기에서 연 공부 화면(frame/last.js가 적어 둔 "learn:recent")으로 '이어서 하기'를 채우고,
// 다가오는 시험의 접수까지 남은 날을 세요. 기록이 없으면 HTML에 적힌 시작 화면이 그대로 남아요.
(() => {
  // 주소 첫 마디로 어느 갈래인지 정해요
  const AREAS = [[/^f\d+\//, "논문"], [/^game\//, "게임"], [/^play\//, "코드 놀이터"], [/^cert\//, "자격증"], [/^a1\//, "코드 기초"]];
  const areaOf = path => (AREAS.find(([re]) => re.test(path)) || [, "공부 칸"])[1];

  const ago = at => {
    const min = Math.round((Date.now() - at) / 60000);
    if (min < 2) return "방금";
    if (min < 60) return `${min}분 전`;
    if (min < 60 * 24) return `${Math.round(min / 60)}시간 전`;
    const days = Math.round(min / (60 * 24));
    if (days === 1) return "어제";
    if (days < 7) return `${days}일 전`;
    const d = new Date(at);
    return `${d.getMonth() + 1}월 ${d.getDate()}일`;
  };

  let recent = [];
  try { recent = JSON.parse(localStorage.getItem("learn:recent")) || []; } catch { recent = []; }
  // 같은 사이트의 다른 페이지가 이 목록을 건드려도 공부 칸 안쪽 화면으로만 가게 걸러요
  recent = recent.filter(item => item && typeof item.path === "string" && /^[\w-]+(\/[\w-]+)*\.html$/.test(item.path) && typeof item.title === "string" && typeof item.at === "number");

  if (recent.length) {
    const [last, ...before] = recent;
    const now = document.querySelector(".resume .now");
    now.querySelector(".pick a").textContent = last.title;
    now.querySelector(".pick a").href = last.path;
    const when = ago(last.at);
    now.querySelector(".where").textContent = `${areaOf(last.path)}, ${when === "방금" || when === "어제" ? when : when + "에"} 연 화면`;
    const go = now.querySelector(".button");
    go.textContent = "이어 하기";
    go.href = last.path;

    const list = document.getElementById("recent");
    const row = document.getElementById("recent-row").content;
    for (const item of before.slice(0, 4)) {
      const li = row.cloneNode(true);
      li.querySelector("a").textContent = item.title;
      li.querySelector("a").href = item.path;
      li.querySelector(".meta").textContent = `${areaOf(item.path)}, ${ago(item.at)}`;
      list.append(li);
    }
    // 그 전에 연 화면이 있으면 제목을 바꾸고, 없으면 시작점 셋을 다른 갈래 추천으로 남겨요
    document.getElementById("recent-h").textContent = before.length ? "최근에 연 화면" : "다른 갈래도 해 봐요";
  }

  // 접수까지 남은 날 (한국 시간 자정 기준)
  const day = s => new Date(`${s}T00:00:00+09:00`);
  const today = day(new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10));
  for (const li of document.querySelectorAll(".exams li[data-from]")) {
    const from = day(li.dataset.from), to = day(li.dataset.to);
    const left = li.querySelector(".left");
    const days = Math.round((from - today) / 86400000);
    if (days > 0) left.textContent = `접수까지 ${days}일`;
    else if (today <= to) { left.textContent = "지금 접수 중"; left.classList.add("open"); }
    else left.textContent = "이번 회 접수는 끝났어요";
  }
})();
