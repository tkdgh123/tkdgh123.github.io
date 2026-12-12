// 조건 단추를 누르면 그 조건을 모두 가진 곳만 남긴다.
// 조건은 각 곳 article의 data-free, data-solo, data-young, data-weekly 속성으로 적혀 있다.
// 화면을 움직이는 효과는 두지 않는다.

const chips = document.querySelectorAll('.chip');
const places = document.querySelectorAll('.place:not(.place-warn)');
const count = document.getElementById('count');

function chosenNeeds() {
  return [...chips].filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.dataset.need);
}

function applyFilter() {
  const needs = chosenNeeds();
  let shown = 0;
  places.forEach(place => {
    const fits = needs.every(need => place.hasAttribute('data-' + need));
    place.hidden = !fits;
    if (fits) shown++;
  });
  count.textContent = shown;

  document.querySelectorAll('.chapter').forEach(chapter => {
    const left = chapter.querySelectorAll('.place:not(.place-warn):not([hidden])').length;
    // 맞는 곳이 하나도 없는 갈래에는 안내 한 줄을 보인다.
    chapter.querySelector('.empty').hidden = left > 0;
    // 갈래 상자와 갈래 제목 옆의 곳 수도 같이 바꾼다.
    document.querySelectorAll(`[data-left="${chapter.id}"]`).forEach(n => { n.textContent = left; });
    document.querySelector(`.group[href="#${chapter.id}"]`).classList.toggle('none', left === 0);
  });
}

chips.forEach(chip => {
  chip.addEventListener('click', () => {
    const on = chip.getAttribute('aria-pressed') === 'true';
    chip.setAttribute('aria-pressed', String(!on));
    applyFilter();
  });
});
