// 안개 바다 항해 자료. 규칙서의 지도, 카드 구성, 인원표를 그대로 옮긴 값이라 게임 로직과 화면이 같이 읽는다.
// 지도는 육각 칸(꼭짓점이 좌우인 납작한 육각형). c는 세로 줄(가운데 0), r은 반 칸 높이 단위의 층이다.
// 칸 위치 x = 1.5R * c, y = -(√3/2 R) * r. 화살표 R(서쪽, 북서), Y(북쪽), B(동쪽, 북동)는 [도착, 보급선을 넘는지]로 적는다.
// 가장자리 칸은 북서나 북동 칸이 없어서 화살표 두 개가 같은 칸을 가리키는 곳이 있다(규칙서 그림 그대로).

const arrows = (R, Y, B) => ({ R, Y, B });
const to = (id, sup = false) => [id, sup];

export const ZONE = { P: "ZP", S: "ZS", C: "ZC" };               // 해적 만, 선원 항구, 크라켄

const QUICK_NODES = {
  S:   { c: 0,  r: 0, p: arrows(to("n11"), to("n22"), to("n12")) },
  n11: { c: -1, r: 1, p: arrows(to("n21"), to("n31"), to("n22")) },
  n12: { c: 1,  r: 1, p: arrows(to("n22"), to("n32"), to("n23")) },
  n21: { c: -2, r: 2, p: arrows(to("n41"), to("n41"), to("n31")) },
  n22: { c: 0,  r: 2, p: arrows(to("n31"), to("n31"), to("n32")) },
  n23: { c: 2,  r: 2, p: arrows(to("n32"), to("n43"), to("n43")) },
  n31: { c: -1, r: 3, act: "cabin", p: arrows(to("n41"), to("n52"), to("n42")) },
  n32: { c: 1,  r: 3, act: "cabin", p: arrows(to("n42"), to("n53"), to("n43")) },
  n41: { c: -2, r: 4, act: "cabin", p: arrows(to("n51"), to("n61"), to("n52")) },
  n42: { c: 0,  r: 4, p: arrows(to("n52"), to("n62"), to("n53")) },
  n43: { c: 2,  r: 4, p: arrows(to("n53"), to("n63"), to("n54")) },
  n51: { c: -3, r: 5, p: arrows(to(ZONE.P), to("n61"), to("n61")) },
  n52: { c: -1, r: 5, p: arrows(to("n61"), to("n71"), to("n62")) },
  n53: { c: 1,  r: 5, p: arrows(to("n62"), to("n72"), to("n63")) },
  n54: { c: 3,  r: 5, p: arrows(to("n63"), to("n63"), to(ZONE.S)) },
  n61: { c: -2, r: 6, p: arrows(to(ZONE.P), to("n71"), to("n71")) },
  n62: { c: 0,  r: 6, p: arrows(to("n71"), to("n81"), to("n72")) },
  n63: { c: 2,  r: 6, p: arrows(to("n72"), to("n72"), to(ZONE.S)) },
  n71: { c: -1, r: 7, act: "feed", p: arrows(to(ZONE.P), to(ZONE.P), to("n81")) },
  n72: { c: 1,  r: 7, act: "feed", p: arrows(to("n81"), to(ZONE.S), to(ZONE.S)) },
  n81: { c: 0,  r: 8, p: arrows(to(ZONE.P), to(ZONE.C), to(ZONE.S)) }
};

const LONG_NODES = {
  S:    { c: 0,  r: 0,  p: arrows(to("n11"), to("n21"), to("n12")) },
  n11:  { c: -1, r: 1,  p: arrows(to("n31"), to("n31"), to("n21")) },
  n12:  { c: 1,  r: 1,  p: arrows(to("n21"), to("n32"), to("n32")) },
  n21:  { c: 0,  r: 2,  p: arrows(to("n31"), to("n42"), to("n32")) },
  n31:  { c: -1, r: 3,  act: "cabin", p: arrows(to("n41"), to("n51"), to("n42")) },
  n32:  { c: 1,  r: 3,  act: "cabin", p: arrows(to("n42"), to("n52"), to("n43")) },
  n41:  { c: -2, r: 4,  act: "cabin", p: arrows(to("n61", true), to("n61", true), to("n51")) },
  n42:  { c: 0,  r: 4,  act: "cabin", p: arrows(to("n51"), to("n51"), to("n52")) },
  n43:  { c: 2,  r: 4,  p: arrows(to("n52"), to("n63", true), to("n63", true)) },
  n51:  { c: -1, r: 5,  p: arrows(to("n61", true), to("n72", true), to("n62")) },
  n52:  { c: 1,  r: 5,  p: arrows(to("n62"), to("n73", true), to("n63", true)) },
  n61:  { c: -2, r: 6,  p: arrows(to("n71"), to("n81"), to("n72")) },
  n62:  { c: 0,  r: 6,  act: "tongue", p: arrows(to("n72", true), to("n82", true), to("n73", true)) },
  n63:  { c: 2,  r: 6,  p: arrows(to("n73"), to("n83"), to("n74")) },
  n71:  { c: -3, r: 7,  p: arrows(to(ZONE.P), to("n81"), to("n81")) },
  n72:  { c: -1, r: 7,  act: "flog", p: arrows(to("n81"), to("n91"), to("n82")) },
  n73:  { c: 1,  r: 7,  act: "flog", p: arrows(to("n82"), to("n92"), to("n83")) },
  n74:  { c: 3,  r: 7,  p: arrows(to("n83"), to("n83"), to(ZONE.S)) },
  n81:  { c: -2, r: 8,  p: arrows(to(ZONE.P), to("n91"), to("n91")) },
  n82:  { c: 0,  r: 8,  p: arrows(to("n91"), to("n101"), to("n92")) },
  n83:  { c: 2,  r: 8,  p: arrows(to("n92"), to("n92"), to(ZONE.S)) },
  n91:  { c: -1, r: 9,  act: "feed", p: arrows(to(ZONE.P), to(ZONE.P), to("n101")) },
  n92:  { c: 1,  r: 9,  act: "feed", p: arrows(to("n101"), to(ZONE.S), to(ZONE.S)) },
  n101: { c: 0,  r: 10, act: "feed", p: arrows(to(ZONE.P), to(ZONE.C), to(ZONE.S)) }
};

// 항로 카드 더미. 노랑 북쪽, 파랑 동쪽, 빨강 서쪽. kind: drunk 만취, mermaid 인어, telescope 망원경, armed 무장, disarm 무장 해제, uprising 교단 봉기
const deck = (list) => list.flatMap(([color, kind, n]) => Array.from({ length: n }, () => ({ color, kind })));
const QUICK_DECK = deck([["Y", "uprising", 5], ["B", "drunk", 3], ["B", "disarm", 2], ["R", "drunk", 5], ["R", "mermaid", 2], ["R", "telescope", 2]]);
const LONG_DECK = deck([["Y", "uprising", 6], ["B", "drunk", 4], ["B", "disarm", 2], ["R", "drunk", 5], ["R", "mermaid", 2], ["R", "telescope", 2], ["R", "armed", 2]]);

export const MAPS = {
  quick: { id: "quick", name: "빠른 항해", nodes: QUICK_NODES, start: "S", deck: QUICK_DECK, supply: false, cabin: 3, feed: 2, flog: 0, tongue: 0, rows: 10, cols: [-3, 3] },
  long:  { id: "long",  name: "긴 항해",   nodes: LONG_NODES,  start: "S", deck: LONG_DECK,  supply: true,  cabin: 4, feed: 3, flog: 2, tongue: 1, rows: 11, cols: [-3, 3] }
};

// 인원에 따라 기본 지도: 5~7명 빠른 항해, 8명 이상 긴 항해. 방장이 7명일 때 바꿀 수 있다.
export const mapFor = (n) => (n >= 8 ? "long" : "quick");

// 화살표 색마다 칸 안에서 움직이는 방향(칸 좌표 변화). 도착 칸이 그 자리에 없으면(가장자리) 화살표가 가리키는 칸으로 간다.
export const DIR = { R: [-1, 1], Y: [0, 2], B: [1, 1] };

// 승리 구역 칸. 화살표가 구역을 가리키는 칸의 기하 위치를 모은다(그림에서 구역을 칠하는 데 쓴다).
export function zoneCells(map) {
  const out = { [ZONE.P]: [], [ZONE.S]: [], [ZONE.C]: [] };
  const seen = new Set();
  for (const [id, n] of Object.entries(map.nodes)) {
    for (const k of ["R", "Y", "B"]) {
      const z = n.p[k][0];
      if (!out[z]) continue;
      const cell = [n.c + DIR[k][0], n.r + DIR[k][1]];
      const key = z + cell.join(",");
      if (!seen.has(key)) { seen.add(key); out[z].push(cell); }
    }
  }
  return out;
}

// 진영 구성(원작 인원표). [선원, 해적, 교단장, 신도]. 5명은 선원 3 해적 1 또는 선원 2 해적 2 중 무작위.
export const CREW = {
  5: [[3, 1, 1, 0], [2, 2, 1, 0]],
  6: [[3, 2, 1, 0]],
  7: [[4, 2, 1, 0]],
  8: [[4, 3, 1, 0]],
  9: [[5, 3, 1, 0]],
  10: [[5, 4, 1, 0]],
  11: [[5, 4, 1, 1]]
};
export const MUTINY_NEED = (n) => (n <= 7 ? 3 : n <= 9 ? 4 : 5);          // 반란이 성공하는 총 수(처음 인원 기준)
export const OFF_DUTY = (n) => (n <= 6 ? ["nav"] : n <= 8 ? ["lt", "nav"] : ["cap", "lt", "nav"]); // 항해가 끝난 뒤 푯말을 받는 자리
export const GUNS_EACH = 3, GUNS_TOTAL = 40;

// 캐릭터 카드 22장. win: 쓸 수 있는 때. 한 번 쓰면 공개된 채로 놓이고 다시 쓸 수 없다(스승, 사주꾼이 다시 뒤집어 주면 가능).
//  any 언제든, appoint 선장이 팀을 정하기 전, team 팀이 정해진 뒤 반란 총을 내기 전, shown 총이 공개된 직후,
//  draw 항로 카드를 뽑기 전, yellow 노란 카드가 나온 차례, start 게임 시작(선장 카드)
// tgt: none, p1 한 명, p2 두 명, cl 선장이나 부선장 한 명, used 이미 쓴 캐릭터 카드를 가진 한 명, p3 두 명 + 받는 한 명
export const CHARS = [
  { id: "agitator",   ko: "선동가",   win: "team",    tgt: "p2",   text: "팀이 정해진 뒤: 두 명을 고르세요. 그 둘은 다음 반란에서 총을 한 자루 이상 내야 해요. 선장이나 음유시인이 고른 사람을 고르면 소용없어요." },
  { id: "archivist",  ko: "기록관",   win: "draw",    tgt: "cl",   text: "항로 카드를 뽑기 전: 선장이나 부선장 한 명을 고르세요. 그 사람은 받은 카드 둘을 버리고 새로 둘을 뽑을 수 있어요." },
  { id: "bosun",      ko: "갑판장",   win: "draw",    tgt: "none", text: "항로 카드를 뽑기 전: 부선장 배지와 항해사 배지를 서로 바꿔요." },
  { id: "captain",    ko: "선장",     win: "start",   tgt: "none", text: "게임 시작에 공개해요. 내가 첫 선장이에요. 항해 일지를 받고 이 카드를 버린 뒤 캐릭터 카드를 한 장 더 받아요." },
  { id: "cook",       ko: "요리장",   win: "team",    tgt: "none", text: "팀이 정해진 뒤: 선장 자리를 시계 방향으로 이력 카드가 가장 적은 다음 사람에게 넘겨요. 새 선장이 팀을 새로 정해요." },
  { id: "consultant", ko: "자문관",   win: "appoint", tgt: "none", text: "선장이 팀을 정하기 전: 다음 부선장은 내가 정해요. 그 뒤 선장이 항해사를 정해요." },
  { id: "collector",  ko: "빚쟁이",   win: "team",    tgt: "p1t",  text: "팀이 정해진 뒤: 팀 안의 한 명을 고르세요. 그 사람은 팀의 다른 두 사람에게 총을 한 자루씩 줘야 해요." },
  { id: "equalizer",  ko: "조정자",   win: "team",    tgt: "none", text: "팀이 정해진 뒤: 다음 반란은 총 한 자루만 모아도 성공해요. 한 사람이 낼 수 있는 총은 한 자루까지예요." },
  { id: "gunslinger", ko: "총잡이",   win: "any",     tgt: "none", text: "언제든: 보급 창고에서 총 두 자루를 내 것으로 가져와요." },
  { id: "gunsmith",   ko: "총포공",   win: "any",     tgt: "none", text: "총 한 자루를 버리고 이 카드를 공개해요. 공개된 동안 반란이 성공하면 쓴 총 가운데 한 자루를 늘 돌려받아요." },
  { id: "herbalist",  ko: "약초꾼",   win: "appoint", tgt: "p1",   text: "선장이 팀을 정하기 전: 비번 푯말 하나를 다른 사람에게 옮겨요. 그 사람이 대신 쉬어요." },
  { id: "instigator", ko: "사주꾼",   win: "shown",   tgt: "p1",   text: "총이 공개된 직후: 한 명을 고르세요. 그 사람은 가진 총을 모두 이번 반란에 더할 수 있어요. 거절하면 반란이 끝난 뒤 내 카드를 다시 뒤집어 놓고, 나중에 또 쓸 수 있어요. 선장은 고를 수 없어요." },
  { id: "kleptomaniac", ko: "도벽꾼", win: "any",     tgt: "p1",   text: "언제든: 한 명을 골라 그 사람의 총 한 자루를 훔쳐 와요." },
  { id: "lookout",    ko: "망꾼",     win: "any",     tgt: "none", text: "언제든: 항로 카드 더미 맨 위 카드를 봐요. 뒤집어 버리거나 그대로 둘 수 있어요." },
  { id: "strategist", ko: "책략가",   win: "shown",   tgt: "none", text: "총이 공개된 직후: 내가 새 선장이 되지 못하면, 공개한 총을 반란이 끝난 뒤 돌려받아요." },
  { id: "mentor",     ko: "스승",     win: "any",     tgt: "used", text: "언제든: 이미 캐릭터 카드를 쓴 한 명을 고르세요. 그 카드를 다시 뒤집어 놓아 한 번 더 쓸 수 있게 해요." },
  { id: "minstrel",   ko: "음유시인", win: "team",    tgt: "p2",   text: "팀이 정해진 뒤: 두 명을 고르세요. 그 둘은 다가오는 반란에 끼지 못해요." },
  { id: "peacemaker", ko: "중재자",   win: "shown",   tgt: "p1",   text: "총이 공개된 직후: 한 명을 고르세요. 그 사람은 낸 총을 모두 돌려받고 이번 반란에는 세지 않아요." },
  { id: "rabble",     ko: "소요꾼",   win: "shown",   tgt: "none", text: "총이 공개된 직후: 이번 반란은 필요한 총 수의 절반(올림)만 모아도 성공해요." },
  { id: "smuggler",   ko: "밀수꾼",   win: "draw",    tgt: "cl",   text: "항로 카드를 뽑기 전: 선장이나 부선장 한 명을 고르세요. 그 사람은 카드를 둘 대신 셋 뽑아요." },
  { id: "spiritualist", ko: "영매",   win: "yellow",  tgt: "p3",   text: "노란 항로 카드가 나온 차례에: 두 명을 고르세요. 둘은 내가 정한 한 명에게 총을 한 자루씩 줘야 해요." },
  { id: "troublemaker", ko: "말썽꾼", win: "shown",   tgt: "p1",   text: "총이 공개된 직후: 한 명을 고르세요. 그 사람이 낸 총은 한 자루가 두 자루로 세어져요." }
];
export const CHAR_BY_ID = Object.fromEntries(CHARS.map(c => [c.id, c]));

// 교단 의식 카드 5장. 항로 카드 "교단 봉기"가 나올 때마다 뒤집힌 더미에서 무작위로 한 장 공개한다.
export const RITUALS = ["convert", "convert", "convert", "stash", "search"];
export const RITUAL_KO = {
  convert: { name: "개종", text: "교단장이 한 명을 몰래 신도로 만들어요. 선실 수색이나 채찍질을 받은 사람은 안 돼요." },
  stash: { name: "총 보급", text: "교단장이 보급 창고의 총 세 자루를 원하는 사람들에게 몰래 나눠 줘요." },
  search: { name: "선실 수색", text: "교단장이 지금 항해 팀(선장, 부선장, 항해사)의 진영을 몰래 봐요." }
};

export const FACTION_KO = { sailor: "선원", pirate: "해적", cult: "교단장", cultist: "신도" };
export const ACT_KO = { cabin: "선실 수색", flog: "채찍질", tongue: "입막음", feed: "크라켄에게 바치기" };
export const NAV_KO = { drunk: "만취", mermaid: "인어", telescope: "망원경", armed: "무장", disarm: "무장 해제", uprising: "교단 봉기" };
// 항로 카드 효과를 한 줄로(카드 공개 장면의 설명)
export const NAV_HOW = {
  drunk: "선장이 취해서 선장 자리가 다음 사람에게 넘어가요",
  mermaid: "선장이 고른 사람이 버린 카드 세 장을 몰래 봐요",
  telescope: "선장이 고른 사람이 더미 맨 위 카드를 몰래 보고 버릴지 정해요",
  armed: "항해사가 창고에서 총 한 자루를 받아요",
  disarm: "항해사가 총 한 자루를 잃어요",
  uprising: "교단 의식 카드 한 장이 펼쳐져요"
};

// 판 그림(art/kraken/board-*.webp)의 좌표계. 칸 중심 x = ox + 1.5R*c, y = oy - (√3/2)R*r, 단위는 그림 픽셀.
// 원작 판처럼 육각 칸 밭이 판 너비 거의 전부를 채우고, 맨 위 크라켄 칸이 그림 속 크라켄 바로 아래(물보라)에 오게 R과 oy를 맞췄다.
// 승리 구역도 칸이다: 해적 칸은 왼쪽 위 해안, 선원 칸은 오른쪽 위 해안, 크라켄 칸은 맨 위 가운데(zoneCells).
export const BOARD_ART = {
  quick: { src: "art/kraken/board-quick.webp", w: 1500, h: 1500, R: 93, ox: 750, oy: 1409 },
  long:  { src: "art/kraken/board-long.webp",  w: 1500, h: 1500, R: 80, ox: 750, oy: 1421 },
};

// 캐릭터 카드 그림 번호(art/kraken/ch-NN.webp). 번호 순서는 ftk-notes/art-brief.md D절이고 CHARS 배열 순서와 다르다.
export const CHAR_ART = {
  agitator: "01", archivist: "02", bosun: "03", captain: "04", cook: "05", consultant: "06", collector: "07", equalizer: "08",
  gunslinger: "09", gunsmith: "10", herbalist: "11", instigator: "12", kleptomaniac: "13", lookout: "14", strategist: "15", mentor: "16",
  minstrel: "17", peacemaker: "18", rabble: "19", smuggler: "20", spiritualist: "21", troublemaker: "22"
};
