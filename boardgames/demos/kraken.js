// 설명 그림 대본: 안개 바다 항해. 빠른 항해 지도 전체를 작게 깔고, 한 라운드(팀, 충성 시험, 항로 카드, 배 이동, 끝)를 차례로 보여 준다.
import { MAPS, BOARD_ART, zoneCells } from "../g/kraken-data.js";
import { placeXY } from "../g/kraken-board.js";

const A = "art/kraken/";
const MAP = MAPS.quick, ART = BOARD_ART.quick;
const SQ3 = Math.sqrt(3) / 2;
const SCALE = 0.15;                                  // 판 그림 픽셀을 설명 칸(320x200)으로 줄이는 비율
const MAP_TOP = 22, MAP_TOP_ROW = ART.oy - SQ3 * ART.R * 10;   // 판에서 가장 위 칸(크라켄 칸) 중심이 놓이는 설명 칸 y
const sx = X => 160 + (X - ART.ox) * SCALE;
const sy = Y => MAP_TOP + (Y - MAP_TOP_ROW) * SCALE;
const at = id => { const [x, y] = placeXY("quick", id); return [sx(x), sy(y)]; };
const cellAt = (c, r) => [sx(ART.ox + 1.5 * ART.R * c), sy(ART.oy - SQ3 * ART.R * r)];
const HEX_W = 2 * ART.R * 0.98 * SCALE, HEX_H = HEX_W * 277 / 320;

// 원작 판처럼 바다 칸은 모두 같은 그림, 승리 구역 칸만 색이 다르다
const ZONE_HEX = { ZP: "hex-pirate", ZS: "hex-sailor", ZC: "hex-sea" };
const hexes = [
  ...Object.keys(MAP.nodes).map(id => { const [x, y] = at(id); return [`h${id}`, "img", { x, y, w: HEX_W, h: HEX_H, src: `${A}hex-sea.webp`, z: 2 }]; }),
  ...Object.entries(zoneCells(MAP)).flatMap(([z, cells]) => cells.map(([c, r], i) => { const [x, y] = cellAt(c, r); return [`z${z}${i}`, "img", { x, y, w: HEX_W, h: HEX_H, src: `${A}${ZONE_HEX[z]}.webp`, z: 2 }]; }))
];
const SEAL_W = 24;
const seals = [["ZP", "seal-pirate"], ["ZS", "seal-sailor"], ["ZC", "seal-kraken"]].map(([z, f]) => [`s${z}`, "img", { x: at(z)[0], y: at(z)[1], w: SEAL_W, h: SEAL_W, src: `${A}${f}.webp`, z: 3 }]);

const crew = [["선장", 40], ["부선장", 100], ["항해사", 160], ["선원", 220], ["선원", 280]];
const PEOPLE_Y = 166, CARD = [26, 35];
const people = crew.flatMap(([t, x], i) => [
  [`p${i}`, "card", { x, y: PEOPLE_Y, w: CARD[0], h: CARD[1], img: `${A}ch-back.webp`, z: 6 }],
  [`n${i}`, "txt", { x, y: PEOPLE_Y + 23, t, s: 9 }]
]);
const [shipX, shipY] = at("S");

export default {
  init: [
    ["sea", "box", { x: 160, y: 80, w: 316, h: 156, c: "#173a63" }],
    ...hexes, ...seals,
    ["ship", "img", { x: shipX, y: shipY - 9, w: 22, h: 22, src: `${A}ship.webp`, z: 8 }],
    ...people,
    ["cap", "img", { x: 33, y: PEOPLE_Y - 13, w: 16, h: 16, src: `${A}badge-cap.webp`, z: 7 }]
  ],
  steps: [
    {
      say: "선장이 부선장과 항해사를 정해요. 선장은 자기 자신을 못 골라요",
      ops: [["tap", "p0"],
        [["add", "blt", "img", { x: 93, y: PEOPLE_Y - 13, w: 16, h: 16, src: `${A}badge-lt.webp`, z: 7 }], ["add", "bnav", "img", { x: 153, y: PEOPLE_Y - 13, w: 16, h: 16, src: `${A}badge-nav.webp`, z: 7 }]],
        ["hl", "p1"], ["hl", "p2"]]
    },
    {
      say: "충성 시험이에요. 선장 말고 모두가 총을 몰래 내고, 합이 3자루 이상이면 반란이 성공해요",
      ops: [
        [["add", "g1", "img", { x: 100, y: 145, w: 22, h: 14, src: `${A}gun.webp`, z: 9 }], ["add", "g2", "img", { x: 160, y: 145, w: 22, h: 14, src: `${A}gun.webp`, z: 9 }], ["add", "g3", "img", { x: 220, y: 145, w: 22, h: 14, src: `${A}gun.webp`, z: 9 }], ["add", "g4", "img", { x: 280, y: 145, w: 22, h: 14, src: `${A}gun.webp`, z: 9 }]],
        [["mv", "g1", 148, 118], ["mv", "g2", 160, 118], ["mv", "g3", 172, 118], ["mv", "g4", 184, 118]],
        ["pop", "g2", "합 4, 반란 성공", "#ffe066", [160, 98]],
        [["del", "g1"], ["del", "g2"], ["del", "g3"], ["del", "g4"]]]
    },
    {
      say: "반란이 없으면 선장과 부선장이 카드를 한 장씩 일지에 넣어요. 항해사가 그중 한 장을 골라요",
      ops: [
        ["add", "book", "img", { x: 160, y: 136, w: 40, h: 31, src: `${A}logbook-closed.webp`, z: 9 }],
        [["add", "c1", "img", { x: 40, y: 145, w: 20, h: 28, src: `${A}nav-red.webp`, z: 10 }], ["add", "c2", "img", { x: 100, y: 145, w: 20, h: 28, src: `${A}nav-blue.webp`, z: 10 }]],
        [["mv", "c1", 154, 136], ["mv", "c2", 166, 136]],
        [["del", "c1"], ["del", "c2"]],
        ["mv", "book", 160, 136, { r: 8, t: 140 }], ["mv", "book", 160, 136, { r: -8, t: 140 }], ["mv", "book", 160, 136, { r: 6, t: 140 }], ["mv", "book", 160, 136, { r: 0, t: 140 }],
        ["mv", "book", 160, 145], ["tap", "p2"], ["del", "book"],
        ["add", "pick", "img", { x: 160, y: 128, w: 24, h: 34, src: `${A}nav-blue.webp`, z: 10 }]]
    },
    {
      say: "고른 색 화살표대로 배가 한 칸 가요. 파랑은 동쪽, 빨강은 서쪽, 노랑은 북쪽이에요",
      ops: [["hl", "hn12"], ["mv", "pick", 160, 150], ["del", "pick"], ["mv", "ship", at("n12")[0], at("n12")[1] - 9], ["pop", "ship", "동쪽으로 한 칸", "#9ff0a8", [at("n12")[0], at("n12")[1] - 24]]]
    },
    {
      say: "배가 해적 만이나 선원 항구, 크라켄에 닿으면 그 편이 이겨요",
      ops: [["hl", "sZP"], ["hl", "sZS"], ["hl", "sZC"], ["pop", "sZP", "해적", "#ffb4a8", [at("ZP")[0], at("ZP")[1] + 22]], ["pop", "sZS", "선원", "#9fd8ff", [at("ZS")[0], at("ZS")[1] + 22]], ["pop", "sZC", "교단", "#ffe066", [at("ZC")[0], at("ZC")[1] + 22]]]
    }
  ]
};
