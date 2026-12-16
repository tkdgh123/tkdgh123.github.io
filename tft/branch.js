// 가지 그림과 시간표, 기물 거르기. 글과 그림은 모두 index.html에 있고 여기서는 보이고 흐리게만 한다.
const all = (sel, from = document) => [...from.querySelectorAll(sel)];

// 가지 그림: 시작이나 덱을 누르면 이어진 선만 남는다.
const map = document.querySelector('#branch-map');
function follow(id) {
  for (const line of all('.road', map)) line.classList.toggle('off', id !== null && line.dataset.from !== id && line.dataset.to !== id);
  for (const end of all('.end', map)) {
    const linked = id === null || end.dataset.id === id || all('.road:not(.off)', map).some(l => l.dataset.from === end.dataset.id || l.dataset.to === end.dataset.id);
    end.classList.toggle('off', !linked);
    end.setAttribute('aria-pressed', end.dataset.id === id);
  }
  for (const note of all('#branch-notes [data-for]')) note.hidden = note.dataset.for !== (id ?? 'none');
}
let following = null;
for (const end of all('.end', map)) {
  const pick = () => { following = following === end.dataset.id ? null : end.dataset.id; follow(following); };
  end.addEventListener('click', pick);
  end.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
}
follow(null);

// 시간표: 가진 기물과 아이템을 고르면 많이 쓰는 덱부터 위로 온다.
const table = document.querySelector('#timetable'), rows = all('.act', table), have = new Set();
const uses = (row, key) => row.dataset.units.split(' ').includes(key) || row.dataset.items.split(' ').includes(key);
function sortRows() {
  const counted = rows.map((row, i) => ({ row, i, n: [...have].filter(k => uses(row, k)).length }));
  if (have.size) counted.sort((a, b) => b.n - a.n || a.i - b.i);
  for (const { row, n } of counted) {
    row.classList.toggle('off', have.size > 0 && n === 0);
    row.querySelector('.match').textContent = have.size ? `${have.size}개 중 ${n}개 써요` : '';
    table.append(row);
  }
  for (const img of all('.act [data-key]', table)) img.classList.toggle('mine', have.has(img.dataset.key));
  document.querySelector('#have-clear').hidden = have.size === 0;
}
for (const b of all('#have button[data-key]')) b.addEventListener('click', () => {
  if (!have.delete(b.dataset.key)) have.add(b.dataset.key);
  b.setAttribute('aria-pressed', have.has(b.dataset.key));
  sortRows();
});
document.querySelector('#have-clear').addEventListener('click', () => {
  have.clear();
  for (const b of all('#have button[data-key]')) b.setAttribute('aria-pressed', false);
  sortRows();
});

// 레벨별 판: 내 레벨을 누르면 세 덱에서 그 레벨만 남는다.
const levelButtons = all('#level-pick button');
for (const b of levelButtons) b.addEventListener('click', () => {
  const reading = all('#steps .plan').findLast(plan => plan.getBoundingClientRect().top < innerHeight / 2);
  for (const other of levelButtons) other.setAttribute('aria-pressed', other === b);
  for (const step of all('#steps .step')) step.hidden = b.dataset.level !== '' && step.dataset.level !== b.dataset.level;
  // 위쪽 레벨이 접히면 보던 덱이 화면 밖으로 밀려서 그 덱으로 돌려놓는다.
  if (reading) (b.dataset.level ? reading.querySelector('.step:not([hidden])') : reading).scrollIntoView({ behavior: 'instant' });
});

// 기물 거르기
const filter = document.querySelector('#unit-filter'), units = all('#units .unit'), groups = all('#units .cost');
function applyFilter() {
  const role = filter.elements.role.value, words = filter.elements.find.value.trim().replace(/\s/g, '');
  for (const u of units) u.hidden = (role !== '' && u.dataset.role !== role) || (words !== '' && !u.dataset.find.includes(words));
  for (const g of groups) g.hidden = !g.querySelector('.unit:not([hidden])');
  document.querySelector('#unit-none').hidden = units.some(u => !u.hidden);
}
filter.addEventListener('input', applyFilter);
filter.addEventListener('submit', e => e.preventDefault());
