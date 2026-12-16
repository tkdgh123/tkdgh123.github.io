// 뽑기: 상점을 실제처럼 한 칸씩 열어 보기를 1만 번. 세트 19 19.1c 값.
export const ODDS = { // 레벨별 1코부터 5코까지 나올 확률(%)
  3: [75, 25, 0, 0, 0], 4: [55, 30, 15, 0, 0], 5: [45, 33, 20, 2, 0], 6: [30, 40, 25, 5, 0], 7: [16, 30, 43, 10, 1],
  8: [15, 20, 32, 30, 3], 9: [10, 17, 25, 33, 15], 10: [5, 10, 20, 40, 25], 11: [1, 2, 12, 50, 35],
};
export const COPIES = [30, 25, 18, 10, 9]; // 기물 하나가 공용 주머니에 든 장수
export const KINDS = [15, 18, 16, 22, 19]; // 비용별 기물 종류(해금 기물 포함)
export const OPEN_KINDS = [14, 11, 12, 13, 8]; // 처음부터 상점에 나오는 종류
const SLOTS = 5, ROLL_COST = 2, TRIALS = 10000;

// 2성과 3성을 처음 채운 때의 리롤 횟수를 시도마다 돌려준다.
export function simulate({ level, cost, have, taken, kinds, othersTaken }, maxRolls, trials = TRIALS, random = Math.random) {
  const odds = ODDS[level][cost - 1] / 100, size = COPIES[cost - 1];
  const twoStar = [], threeStar = [];
  for (let n = 0; n < trials; n++) {
    let mine = have, left = size - taken - have;
    const others = Math.max(0, (kinds - 1) * size - othersTaken);
    let two = have >= 3 ? 0 : Infinity, three = have >= 9 ? 0 : Infinity;
    for (let roll = 1; roll <= maxRolls && three === Infinity; roll++) {
      for (let s = 0; s < SLOTS; s++) {
        if (left > 0 && random() < odds * left / (left + others)) {
          mine++;
          left--;
          if (mine === 3) two = roll;
          if (mine === 9) { three = roll; break; }
        }
      }
    }
    twoStar.push(two);
    threeStar.push(three);
  }
  return { twoStar, threeStar };
}

export const chanceBy = (list, rolls) => list.filter(r => r <= rolls).length / list.length;

if (globalThis.document) {
  const form = document.querySelector('#roll-form'), chart = document.querySelector('#roll-chart'), out = document.querySelector('#roll-result');
  const MAX_GOLD = 120, W = 640, H = 300, LEFT = 62, RIGHT = 60, TOP = 16, BOTTOM = 48;
  const x = gold => LEFT + (W - LEFT - RIGHT) * gold / MAX_GOLD, y = p => TOP + (H - TOP - BOTTOM) * (1 - p);
  const value = name => +form.elements[name].value;
  const percent = p => `${(p * 100).toFixed(p > 0 && p < .1 ? 1 : 0)}%`;
  let runs;

  function read() {
    const cost = value('cost');
    return { level: value('level'), cost, have: value('have'), taken: value('taken'), kinds: value('kinds'), othersTaken: value('others') };
  }

  function update() {
    const input = read(), gold = value('gold');
    for (const o of form.querySelectorAll('output')) o.textContent = form.elements[o.htmlFor.value].value;
    if (ODDS[input.level][input.cost - 1] === 0) {
      out.textContent = `${input.level}레벨 상점에는 ${input.cost}코가 나오지 않아요.`;
      chart.toggleAttribute('hidden', true);
      runs = null;
      return;
    }
    chart.toggleAttribute('hidden', false);
    runs = simulate(input, MAX_GOLD / ROLL_COST);
    const line = list => Array.from({ length: MAX_GOLD / ROLL_COST + 1 }, (_, r) => `${r ? 'L' : 'M'}${x(r * ROLL_COST).toFixed(1)} ${y(chanceBy(list, r)).toFixed(1)}`).join('');
    chart.querySelector('.line-2').setAttribute('d', line(runs.twoStar));
    chart.querySelector('.line-3').setAttribute('d', line(runs.threeStar));
    const end2 = y(chanceBy(runs.twoStar, MAX_GOLD / ROLL_COST)), end3 = y(chanceBy(runs.threeStar, MAX_GOLD / ROLL_COST));
    chart.querySelector('.name-2').setAttribute('y', end2 + 5);
    chart.querySelector('.name-3').setAttribute('y', Math.max(end3 + 5, end2 + 24));
    showGold(gold);
  }

  function showGold(gold) {
    const rolls = Math.floor(gold / ROLL_COST), two = chanceBy(runs.twoStar, rolls), three = chanceBy(runs.threeStar, rolls);
    out.textContent = `리롤에 ${gold}골드를 쓰면 2성 ${percent(two)}, 3성 ${percent(three)}예요.`;
    const at = chart.querySelector('.now');
    at.setAttribute('x1', x(gold));
    at.setAttribute('x2', x(gold));
    for (const [name, p] of [['.dot-2', two], ['.dot-3', three]]) {
      chart.querySelector(name).setAttribute('cx', x(gold));
      chart.querySelector(name).setAttribute('cy', y(p));
    }
  }

  form.addEventListener('input', e => {
    if (e.target.name === 'cost') {
      form.elements.kinds.max = KINDS[value('cost') - 1];
      form.elements.kinds.value = OPEN_KINDS[value('cost') - 1];
    }
    if (e.target.name === 'gold' && runs) {
      form.querySelector('output[for="gold"]').textContent = value('gold');
      return showGold(value('gold'));
    }
    update();
  });
  form.addEventListener('submit', e => e.preventDefault());
  for (const b of document.querySelectorAll('[data-roll]')) b.addEventListener('click', () => {
    const set = JSON.parse(b.dataset.roll);
    form.elements.kinds.max = KINDS[set.cost - 1];
    for (const k in set) form.elements[k].value = set[k];
    update();
  });
  chart.addEventListener('pointermove', e => {
    if (!runs) return;
    const box = chart.getBoundingClientRect(), gold = Math.round(((e.clientX - box.left) * W / box.width - LEFT) / (W - LEFT - RIGHT) * MAX_GOLD / 2) * 2;
    form.elements.gold.value = Math.max(0, Math.min(MAX_GOLD, gold));
    form.querySelector('output[for="gold"]').textContent = form.elements.gold.value;
    showGold(+form.elements.gold.value);
  });
  update();
}
