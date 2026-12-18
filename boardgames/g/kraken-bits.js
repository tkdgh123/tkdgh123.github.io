// 안개 바다 항해: 화면(kraken.js)과 연출(kraken-fx.js)이 같이 쓰는 그림 이름표와 작은 조각 HTML.
import { CHAR_ART, NAV_KO } from "./kraken-data.js";

export const ART = "art/kraken/";
export const NAV_IMG = { B: "nav-blue", R: "nav-red", Y: "nav-yellow" };
export const KIND_IMG = { drunk: "ic-drunk", mermaid: "ic-mermaid", telescope: "ic-telescope", armed: "ic-armed", disarm: "ic-disarmed", uprising: "ic-cult" };
export const CHIP_IMG = { sailor: "chip-sailor", pirate: "chip-pirate", cult: "chip-cult", cultist: "chip-cultist" };
export const TOKEN_IMG = { cabin: "t-cabin", flog: "t-flog", tongue: "t-tongue", feed: "t-feed" };
export const RIT_IMG = { convert: "rit-convert", stash: "rit-guns", search: "rit-search" };
export const DIR_KO = { B: "동쪽", R: "서쪽", Y: "북쪽" };
export const COLOR_KO = { B: "파랑", R: "빨강", Y: "노랑" };
export const TEAM_KO = { sailor: "선원", pirate: "해적", cult: "교단" };
export const TEAM_OF = { sailor: "sailor", pirate: "pirate", cult: "cult", cultist: "cult" };
export const GOAL_KO = {
  sailor: "배를 동쪽 선원 항구로 보내요. 파랑 카드가 우리 편이에요.",
  pirate: "배를 서쪽 해적 만으로 보내요. 빨강 카드가 우리 편이에요. 해적끼리는 서로 알아요.",
  cult: "배를 북쪽 크라켄에게 보내요. 노랑 카드가 우리 편이에요. 내가 바쳐져도 교단이 이겨요.",
  cultist: "교단장을 도와요. 배를 북쪽 크라켄에게 보내요. 노랑 카드가 우리 편이에요."
};

export const img = (name, cls = "", alt = "") => `<img class="${cls}" src="${ART}${name}.webp" alt="${alt}" draggable="false">`;
export const cardTxt = c => c.kind ? NAV_KO[c.kind] : DIR_KO[c.color];
export const cardLong = c => `${COLOR_KO[c.color]} ${DIR_KO[c.color]}${c.kind ? ", " + NAV_KO[c.kind] : ""}`;
// 항로 카드 한 장(모든 곳에서 같은 모양): 방향 색 그림 위, 위쪽 두 모서리에 효과 아이콘, 아래 띠에 "동쪽, 만취"
export const navCard = (c, k = "", cls = "") => `<span class="nv nv-${c.color} ${cls}" ${k ? `data-k="${k}"` : ""} title="${cardLong(c)}">${img(NAV_IMG[c.color], "nv-art")}${c.kind ? `<i class="nv-kind l">${img(KIND_IMG[c.kind])}</i><i class="nv-kind r">${img(KIND_IMG[c.kind])}</i>` : ""}<b class="nv-txt">${DIR_KO[c.color]}${c.kind ? ", " + NAV_KO[c.kind] : ""}</b></span>`;
export const charThumb = (id, cls = "") => `<span class="chart ${cls}">${id ? img("ch-" + CHAR_ART[id], "chart-img") : img("ch-back", "chart-img")}</span>`;
