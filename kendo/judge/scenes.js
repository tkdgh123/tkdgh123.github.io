// 판정 시험대의 장면 단추가 쓰는 값. turn은 화면에서 치는 방향(0이면 왼쪽에서 오른쪽)이에요.
export const toAxis = (turn) => 180 + turn;   // judge.js는 본부석을 위에 두고 재서 반 바퀴 돌려요

export const BASE = {
  part: "men", spirit: 0.9, shout: true, leadMs: 43, leanDeg: 8, tipCm: 30, offCm: 2, edgeDeg: 5, zanshinSec: 1.2,
  counter: false, chance: "rising", turn: 0, axisDeg: toAxis(0), accidental: false, pinned: false, guardAfter: false, celebrate: false,
};

const at = (turn) => ({ turn, axisDeg: toAxis(turn) });

export const SCENES = {
  clean:     {},
  silent:    { shout: false },
  tip:       { tipCm: 9, chance: "none" },
  late:      { leadMs: 170, leanDeg: 22, chance: "none" },
  split:     { spirit: 0.8, tipCm: 18, edgeDeg: 10, offCm: 4, chance: "none", ...at(121) },
  counter:   { part: "do", counter: true, chance: "countered", spirit: 0.75, zanshinSec: 0.45, edgeDeg: 9, offCm: 3, ...at(-150) },
  oneEye:    { part: "kote", spirit: 0.85, offCm: 1.5, chance: "rising" },
  celebrate: { celebrate: true },
};
