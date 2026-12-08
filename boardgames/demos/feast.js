// 설명 그림 대본: 곳간 채우기 (조각 줄에서 가져와 곳간에 놓기, 창문 둘레 덮기)
const GOLD = "#e0b43a", BLUE = "#4a9fd0", WOOD = "#96673f", EMPTY = "rgba(255,255,255,.12)", WINDOW = "#cfeaf5";
const S = 18, X0 = 41, Y0 = 59;               // 곳간 칸 크기와 (0,0)칸 가운데
const at = (r, c) => [X0 + S * c, Y0 + S * r];
const RING = [[0, 3], [0, 4], [0, 5], [1, 3], [1, 5], [2, 3]];   // 첫 창문 둘레에 이미 놓인 여섯 칸
const isWin = (r, c) => (r === 1 && c === 4) || (r === 4 && c === 1);
// 조각 하나: 칸마다 작은 네모, 칸 좌표는 [행, 열]
const piece = (id, color, cells, x, y, s = 15) => cells.map(([r, c], i) => [id + i, "box", { x: x + s * c, y: y + s * r, w: s - 1, h: s - 1, c: color, cls: "cell", z: 6 }]);
const moveTo = (id, cells, pos) => cells.map(([r, c], i) => ["mv", id + i, ...at(pos[0] + r, pos[1] + c)]);

const T4 = [[0, 0], [1, 0], [2, 0], [1, 1]];           // 줄에 놓여 있을 때 모양
const T4_FLAT = [[0, 0], [0, 1], [0, 2], [1, 1]];      // 돌려서 곳간에 놓은 모양
const L3 = [[0, 0], [0, 1], [1, 1]];

export default {
  init: [
    ...Array.from({ length: 36 }, (_, i) => { const r = i / 6 | 0, c = i % 6; return [`b${r}${c}`, "box", { x: at(r, c)[0], y: at(r, c)[1], w: S - 1, h: S - 1, c: isWin(r, c) ? WINDOW : RING.some(q => q[0] === r && q[1] === c) ? GOLD : EMPTY, cls: "cell" }]; }),
    ["l1", "txt", { x: 232, y: 28, t: "작은 조각 일꾼 1", s: 9 }],
    ...piece("s", GOLD, L3, 196, 50), ...piece("d", BLUE, [[0, 0], [0, 1]], 246, 50),
    ["l2", "txt", { x: 232, y: 86, t: "큰 조각 일꾼 2", s: 9 }],
    ...piece("t", BLUE, T4, 196, 108), ...piece("o", GOLD, [[0, 0], [0, 1], [1, 0], [1, 1]], 246, 108)
  ],
  steps: [
    { say: "조각 줄에서 하나를 가져와요. 작은 조각은 일꾼 1개, 큰 조각은 일꾼 2개예요", ops: [
      [["hl", "s0"], ["hl", "s1"], ["hl", "s2"], ["hl", "d0"], ["hl", "d1"]],
      [["hl", "t0"], ["hl", "t1"], ["hl", "t2"], ["hl", "t3"], ["hl", "o0"], ["hl", "o3"]]] },
    { say: "돌리고 뒤집어서 곳간 빈 자리에 맞춰 놓아요", ops: [
      ["pop", "t0", "돌리기", null, [196, 160, 1]],
      [...moveTo("t", T4_FLAT, [4, 2]), ["mv", "t0", ...at(4, 2), { z: 7 }]]] },
    { say: "장작 패기는 1칸 조각 둘을 받아요. 구멍 난 빈칸을 메우기 좋아요", ops: [
      ["add", "w0", "box", { x: 250, y: 172, w: 16, h: 16, c: WOOD, cls: "cell", z: 6 }], ["add", "w1", "box", { x: 274, y: 172, w: 16, h: 16, c: WOOD, cls: "cell", z: 6 }],
      [["mv", "w0", ...at(5, 2)], ["mv", "w1", ...at(5, 4)]]] },
    { say: "창문이 비어 있고 둘레 여덟 칸이 모두 덮이면 +4점이에요. 빈칸은 하나에 -1점이에요", ops: [
      moveTo("s", L3, [2, 4]), ["hl", "b14"], ["pop", "b14", "+4", "#ffe066", [at(1, 4)[0], at(1, 4)[1] - 14]]] }
  ]
};
