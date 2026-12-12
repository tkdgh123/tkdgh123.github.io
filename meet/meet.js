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
    // 위에 붙는 갈래 책갈피에도 남은 곳 수를 적는다
    const tabCount = document.querySelector(`[data-left="${chapter.id}"]`);
    tabCount.textContent = left;
    tabCount.parentElement.classList.toggle('none', left === 0);
  });
}

chips.forEach(chip => {
  chip.addEventListener('click', () => {
    const on = chip.getAttribute('aria-pressed') === 'true';
    chip.setAttribute('aria-pressed', String(!on));
    applyFilter();
  });
});

// 첫 화면 책갈피: 누르면 그 갈래 미리 보기를 펼친다. 스크립트가 없으면 그 갈래로 바로 내려간다.
const binderTabs = document.querySelectorAll('.btab');
binderTabs.forEach(tab => {
  tab.addEventListener('click', event => {
    event.preventDefault();
    binderTabs.forEach(t => {
      const open = t === tab;
      if (open) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      document.getElementById('page-' + t.dataset.page).hidden = !open;
    });
  });
});

// 위에 붙는 갈래 책갈피: 지금 읽는 갈래를 표시한다
const indexTabs = document.querySelectorAll('.itab');
if ('IntersectionObserver' in window) {
  const reading = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      indexTabs.forEach(t => {
        if (t.hash === '#' + entry.target.id) t.setAttribute('aria-current', 'location');
        else t.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('.chapter').forEach(chapter => reading.observe(chapter));
}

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
