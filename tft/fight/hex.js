// 7칸 x 8줄 육각 판. 0~3줄이 상대, 4~7줄이 나. 홀수 줄은 반 칸 오른쪽으로 밀려 있다.
export const COLS = 7, ROWS = 8;

export const inBoard = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
export const cellId = (c, r) => r * COLS + c;

export function distance(a, b) {
  const qa = a.c - (a.r - (a.r & 1)) / 2, qb = b.c - (b.r - (b.r & 1)) / 2;
  const dq = qa - qb, dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

const EVEN = [[1, 0], [-1, 0], [0, -1], [-1, -1], [0, 1], [-1, 1]];
const ODD = [[1, 0], [-1, 0], [1, -1], [0, -1], [1, 1], [0, 1]];

// 위쪽 편(side 1)은 방향을 뒤집어 본다. 그래야 양쪽이 판을 돌린 것처럼 똑같이 움직인다.
export function neighbors(cell, side = 0) {
  const list = (cell.r & 1) === side ? EVEN : ODD, flip = side ? -1 : 1;
  return list
    .map(([dc, dr]) => ({ c: cell.c + dc * flip, r: cell.r + dr * flip }))
    .filter(n => inBoard(n.c, n.r));
}

// 롤체지지 배치표의 번호(0이 맨 앞줄 왼쪽, 한 줄에 7칸)를 판의 칸으로 바꾼다.
export function slotToCell(slot, side) {
  const r = Math.floor(slot / COLS), c = slot % COLS;
  return side === 0 ? { c, r: 4 + r } : { c: COLS - 1 - c, r: 3 - r };
}

export const cellToSlot = cell =>
  cell.r >= 4 ? (cell.r - 4) * COLS + cell.c : (3 - cell.r) * COLS + (COLS - 1 - cell.c);

// 사거리 안까지 가는 가장 짧은 길의 첫 칸. 막혀 있으면 null.
export function firstStep(from, to, range, blocked, side) {
  const cameFrom = new Map([[cellId(from.c, from.r), null]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    if (i > 0 && distance(cur, to) <= range) {
      let step = cur;
      while (cameFrom.get(cellId(step.c, step.r)) !== from) step = cameFrom.get(cellId(step.c, step.r));
      return step;
    }
    for (const n of neighbors(cur, side)) {
      const id = cellId(n.c, n.r);
      if (cameFrom.has(id) || blocked.has(id)) continue;
      cameFrom.set(id, cur);
      queue.push(n);
    }
  }
  return null;
}
