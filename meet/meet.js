// 조건 단추를 누르면 그 조건을 모두 가진 곳만 남긴다.
// 조건은 각 장소 article의 data-free, data-solo, data-young, data-weekly 속성으로 적혀 있다.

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

  // 맞는 곳이 하나도 없는 갈래에는 안내 한 줄을 보인다.
  document.querySelectorAll('.chapter').forEach(chapter => {
    const left = chapter.querySelectorAll('.place:not(.place-warn):not([hidden])').length;
    const empty = chapter.querySelector('.empty');
    empty.hidden = left > 0;
  });
}

chips.forEach(chip => {
  chip.addEventListener('click', () => {
    const on = chip.getAttribute('aria-pressed') === 'true';
    chip.setAttribute('aria-pressed', String(!on));
    applyFilter();
  });
});

// 화면에 들어오는 칸을 아래에서 살짝 올리며 보인다. 스크립트가 없으면 처음부터 다 보인다.
const REVEAL_SELECTOR = '.chapter-head > *, .place, .mosaic > *, .stats-notes, .poster li, .weak-list > div, .band';

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      seen.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  document.querySelectorAll(REVEAL_SELECTOR).forEach((el, i) => {
    el.classList.add('rise');
    el.style.setProperty('--delay', (i % 4) * 70 + 'ms');
    seen.observe(el);
  });

  // 갈래 탭을 눌러 한 번에 건너뛰면 지나친 칸은 관찰자에 안 잡힌다. 화면 위로 지나간 칸도 같이 보인다.
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      document.querySelectorAll('.rise:not(.in)').forEach(el => {
        if (el.getBoundingClientRect().top < innerHeight) {
          el.classList.add('in');
          seen.unobserve(el);
        }
      });
      ticking = false;
    });
  }, { passive: true });
}
