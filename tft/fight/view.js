// 싸움 화면. 계산은 engine.js가 하고 여기서는 기록을 그리고 단추를 잇는다.
import { Fight, runMany, RULES } from './engine.js';
import { ITEMS } from './items.js';
import { buildTeams } from './scenes.js';
import { COLS, ROWS, slotToCell, cellToSlot } from './hex.js';

const root = document.querySelector('#fight-sim');
const $ = sel => root.querySelector(sel);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const [defs, scenes] = await Promise.all(['units', 'scenes'].map(n => fetch(`data/${n}.json`).then(r => r.json())));

const SIDE_COLORS = ['#1d6fb8', '#c8321f'];
const INK = '#14161c', HEX_MINE = '#dfe6ee', HEX_FOE = '#efe0dc';
const HEX = 50, W = COLS * HEX * Math.sqrt(3) + HEX * Math.sqrt(3) / 2 + 12, H = ROWS * HEX * 1.5 + HEX / 2 + 12;
const COMPARE_COUNT = 200;

const faces = {};
for (const key of new Set(Object.values(scenes).flatMap(s => [...s.me, ...s.foe].map(u => u.key).concat(s.variants.flatMap(v => Object.values(v.swap || {}).map(u => u.key)))))) {
  faces[key] = new Image();
  faces[key].onload = () => draw();
  faces[key].src = `img/u/${key}.webp`;
}

let sceneName = 'frontline', variantIndex = 0, teams, patch, fight, time = 0, playing = false, speed = 1, lastStamp = 0;
let selected = null, dragging = null, edited = false, beats = [], shownBeats = new Set();

const center = (c, r) => [6 + HEX * Math.sqrt(3) * (c + .5 + (r & 1) / 2), 6 + HEX * (1 + r * 1.5)];

function hexPath(x, y, size) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) ctx.lineTo(x + size * Math.sin(i * Math.PI / 3), y + size * Math.cos(i * Math.PI / 3));
  ctx.closePath();
}

// 장면 준비
function loadScene(name, variant = 0) {
  sceneName = name;
  variantIndex = variant;
  edited = false;
  ({ teams, patch } = buildTeams(scenes[name], scenes[name].variants[variant]));
  for (const b of root.querySelectorAll('[data-scene]')) b.setAttribute('aria-pressed', b.dataset.scene === name);
  for (const el of root.querySelectorAll('[data-scene-text]')) el.hidden = el.dataset.sceneText !== name;
  const box = $('.variants');
  box.replaceChildren(...scenes[name].variants.map((v, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = v.name;
    b.setAttribute('aria-pressed', i === variant);
    b.onclick = () => loadScene(name, i);
    return b;
  }));
  $('.compare-result').textContent = '';
  select(null);
  rebuild();
}

function rebuild() {
  fight = new Fight(teams, defs, { seed: 1, patch, record: true }).run();
  time = 0;
  playing = false;
  shownBeats = new Set();
  beats = [...root.querySelectorAll(`[data-scene-text="${sceneName}"] [data-on]`)].map(el => ({ el, at: findBeat(el.dataset.on) }));
  for (const b of beats) { b.el.classList.remove('now'); b.el.classList.toggle('missing', b.at === null); }
  $('.caption').textContent = '재생을 누르면 중요한 때마다 멈춰요.';
  $('.seek').max = Math.ceil(fight.t * 10) / 10;
  const who = fight.traits.map(list => list.map(t => `${t.name} ${t.count}`).join(', ') || '없음');
  $('.traits').textContent = `켜진 시너지: 나 ${who[0]} / 상대 ${who[1]}`;
  refresh();
}

// data-on="cast Ahri 1 me" 같은 글을 이 판의 시각으로 바꾼다.
function findBeat(text) {
  const [type, key, n, side] = text.split(' ');
  const ids = new Set(fight.units.filter(u => u.key === key && u.side === (side === 'foe' ? 1 : 0)).map(u => u.id));
  const hits = fight.events.filter(e => ids.has(e.src) && (type === 'jump' ? e.type === 'cast' && fight.units.find(u => u.id === e.tgt).key === 'Jhin' : e.type === type));
  return hits[n - 1]?.t ?? null;
}

// 시간
function frameAt(t) {
  const perFrame = RULES.snapshotTicks / RULES.ticksPerSec, f = Math.min(t / perFrame, fight.frames.length - 1), i = Math.floor(f);
  return [fight.frames[i], fight.frames[Math.min(i + 1, fight.frames.length - 1)], f - i];
}

function loop(stamp) {
  if (!playing) return;
  const next = Math.min(fight.t, time + (stamp - (lastStamp ?? stamp)) / 1000 * speed);
  lastStamp = stamp;
  const beat = beats.filter(b => b.at !== null && !shownBeats.has(b) && b.at <= next).sort((a, b) => a.at - b.at)[0];
  if (beat) {
    time = beat.at;
    shownBeats.add(beat);
    showBeat(beat);
    playing = false;
  } else {
    time = next;
    if (time >= fight.t) { playing = false; $('.caption').textContent = resultText(); }
  }
  refresh();
  if (playing) requestAnimationFrame(loop);
}

function showBeat(beat) {
  for (const b of beats) b.el.classList.toggle('now', b === beat);
  $('.caption').textContent = `${beat.at.toFixed(1)}초. ${beat.el.textContent.trim()}`;
}

const resultText = () => {
  const left = fight.units.filter(u => u.alive).length;
  return fight.winner < 0 ? '45초 안에 안 끝나 비겼어요.' : `${fight.t.toFixed(1)}초, ${fight.winner === 0 ? '내가' : '상대가'} ${left}명 남기고 이겼어요.`;
};

function togglePlay() {
  if (time >= fight.t) { time = 0; shownBeats = new Set(); }
  playing = !playing;
  if (playing) { lastStamp = null; select(null); requestAnimationFrame(loop); }
  refresh();
}

function seek(t) {
  time = Math.max(0, Math.min(fight.t, t));
  playing = false;
  shownBeats = new Set(beats.filter(b => b.at !== null && b.at <= time));
  const last = [...shownBeats].sort((a, b) => b.at - a.at)[0];
  if (last) showBeat(last);
  else { for (const b of beats) b.el.classList.remove('now'); $('.caption').textContent = '싸움이 시작되는 때예요.'; }
  refresh();
}

function refresh() {
  $('.play').textContent = playing ? '멈춤' : time > 0 && time < fight.t ? '이어서' : '재생';
  $('.seek').value = time;
  $('.clock').textContent = `${time.toFixed(1)}초 / ${fight.t.toFixed(1)}초`;
  draw();
  drawBars();
}

// 판 그리기
function draw() {
  if (!fight) return;
  const scale = canvas.width / W;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, W, H);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const [x, y] = center(c, r);
    hexPath(x, y, HEX - 2);
    ctx.fillStyle = r < 4 ? HEX_FOE : HEX_MINE;
    ctx.fill();
  }
  const [a, b, mix] = frameAt(time);
  const spot = i => {
    if (dragging?.id === fight.units[i].id) return [dragging.x, dragging.y];
    const [x0, y0] = center(a[i].c, a[i].r), [x1, y1] = center(b[i].c, b[i].r);
    return [x0 + (x1 - x0) * mix, y0 + (y1 - y0) * mix];
  };
  drawShots(spot);
  fight.units.forEach((u, i) => { if (a[i].alive) drawUnit(u, a[i], ...spot(i)); });
}

function drawShots(spot) {
  const index = new Map(fight.units.map((u, i) => [u.id, i]));
  for (const e of fight.events) {
    const age = time - e.t;
    if (age < 0 || age > .25 || (e.type !== 'hit' && e.type !== 'skill')) continue;
    const [x0, y0] = spot(index.get(e.src)), [x1, y1] = spot(index.get(e.tgt));
    ctx.strokeStyle = SIDE_COLORS[fight.units[index.get(e.src)].side];
    ctx.globalAlpha = 1 - age / .25;
    ctx.lineWidth = e.type === 'skill' ? 7 : 2.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawUnit(u, s, x, y) {
  const size = HEX * .74;
  hexPath(x, y, size + 5);
  ctx.fillStyle = s.cast ? INK : SIDE_COLORS[u.side];
  ctx.fill();
  ctx.save();
  hexPath(x, y, size);
  ctx.clip();
  if (faces[u.key].complete) ctx.drawImage(faces[u.key], x - size, y - size, size * 2, size * 2);
  if (s.stun) { ctx.fillStyle = 'rgba(20,22,28,.6)'; ctx.fillRect(x - size, y - size, size * 2, size * 2); }
  ctx.restore();
  if (selected === u.id) { hexPath(x, y, size + 8); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); }
  ctx.font = '700 15px "Pretendard Variable", Pretendard, sans-serif';
  ctx.textAlign = 'center';
  if (s.stun) { ctx.fillStyle = '#fff'; ctx.fillText('기절', x, y + 5); }
  const left = x - 34, top = y + 24, full = Math.max(s.maxHp, s.hp + s.shield);
  ctx.fillStyle = INK;
  ctx.fillRect(left - 2, top - 2, 72, 18);
  ctx.fillStyle = '#39a35b';
  ctx.fillRect(left, top, 68 * s.hp / full, 8);
  ctx.fillStyle = '#f4f6f8';
  ctx.fillRect(left + 68 * s.hp / full, top, 68 * s.shield / full, 8);
  if (s.maxMana) { ctx.fillStyle = '#5aa9ea'; ctx.fillRect(left, top + 10, 68 * Math.min(1, s.mana / s.maxMana), 4); }
  ctx.fillStyle = INK;
  ctx.fillRect(x - 12, y - size - 6, 24, 17);
  ctx.fillStyle = '#fff';
  ctx.font = '700 13px "Pretendard Variable", Pretendard, sans-serif';
  ctx.fillText(`${u.star}성`, x, y - size + 7);
}

// 피해량과 버틴 시간
function drawBars() {
  const [now] = frameAt(time), most = Math.max(1, ...fight.units.map(u => u.dealt));
  const rows = fight.units.map((u, i) => ({ u, dealt: now[i].dealt, lived: Math.min(time, u.diedAt ?? fight.t) }));
  for (const [side, box] of [[0, $('.bars-me')], [1, $('.bars-foe')]]) {
    const list = rows.filter(r => r.u.side === side);
    if (box.children.length !== list.length) box.replaceChildren(...list.map(() => document.createElement('li')));
    list.forEach((r, i) => {
      const li = box.children[i];
      if (li.dataset.key !== r.u.key) {
        li.dataset.key = r.u.key;
        li.innerHTML = `<img src="img/u/${r.u.key}.webp" width="28" height="28" alt=""><span class="who">${r.u.name}</span><span class="bar"><i></i></span><b></b><em></em>`;
      }
      li.querySelector('i').style.width = `${r.dealt / most * 100}%`;
      li.querySelector('b').textContent = Math.round(r.dealt).toLocaleString('ko-KR');
      li.querySelector('em').textContent = `${r.lived.toFixed(1)}초`;
    });
  }
}

// 자리와 아이템 바꾸기
const specOf = id => teams[id >= 20 ? 1 : 0][id % 20];

function select(id) {
  selected = id;
  const panel = $('.editor');
  panel.hidden = id === null;
  if (id === null) return draw();
  const spec = specOf(id);
  $('.editor-name').textContent = `${id >= 20 ? '상대' : '내'} ${defs[spec.key].name} ${spec.star}성`;
  root.querySelectorAll('.editor select').forEach((sel, i) => { sel.value = spec.items[i] || ''; });
  draw();
}

function changed() {
  edited = true;
  for (const b of root.querySelectorAll('.variants button')) b.setAttribute('aria-pressed', false);
  rebuild();
  $('.compare-result').textContent = '바꿨어요. 200판 비교를 누르면 처음 판과 견줘요.';
}

function moveUnit(id, cell) {
  const side = id >= 20 ? 1 : 0;
  if ((cell.r >= 4 ? 0 : 1) !== side) return;
  const slot = cellToSlot(cell), spec = specOf(id), other = teams[side].find(u => u.slot === slot);
  if (slot === spec.slot) return;
  if (other) other.slot = spec.slot;
  spec.slot = slot;
  changed();
}

function cellAt(event) {
  const box = canvas.getBoundingClientRect(), x = (event.clientX - box.left) * W / box.width, y = (event.clientY - box.top) * H / box.height;
  let best = null;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const [cx, cy] = center(c, r), d = Math.hypot(x - cx, y - cy);
    if (!best || d < best.d) best = { c, r, d };
  }
  return { cell: best.d < HEX ? best : null, x, y };
}

const unitAtStart = cell => cell && fight.units.find(u => {
  const at = slotToCell(specOf(u.id).slot, u.side);
  return at.c === cell.c && at.r === cell.r;
});

canvas.addEventListener('pointerdown', e => {
  if (time > 0) return;
  const { cell, x, y } = cellAt(e), unit = unitAtStart(cell);
  if (!unit) {
    if (selected !== null && cell) moveUnit(selected, cell);
    return select(null);
  }
  if (selected !== null && selected !== unit.id && (selected >= 20) === (unit.id >= 20)) {
    moveUnit(selected, cell);
    return select(null);
  }
  select(unit.id);
  dragging = { id: unit.id, x, y, from: [x, y] };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  const { x, y } = cellAt(e);
  Object.assign(dragging, { x, y });
  draw();
});
canvas.addEventListener('pointerup', e => {
  if (!dragging) return;
  const { cell, x, y } = cellAt(e), { id, from } = dragging;
  dragging = null;
  if (cell && Math.hypot(x - from[0], y - from[1]) > HEX * .6) { moveUnit(id, cell); select(null); }
  else draw();
});
canvas.addEventListener('pointercancel', () => { dragging = null; draw(); });

root.querySelectorAll('.editor select').forEach((sel, i) => {
  const groups = Object.groupBy(Object.entries(ITEMS), ([, it]) => it.kind);
  sel.append(new Option('빈 칸', ''));
  for (const [kind, list] of Object.entries(groups)) {
    const g = document.createElement('optgroup');
    g.label = kind;
    for (const [key, it] of list) g.append(new Option(it.name, key));
    sel.append(g);
  }
  sel.onchange = () => {
    const id = selected, spec = specOf(id);
    spec.items[i] = sel.value;
    changed();
    select(id);
  };
});

// 처음 판과 지금 판을 같은 씨앗으로 200판씩
async function compare() {
  const out = $('.compare-result'), button = $('.compare');
  const first = buildTeams(scenes[sceneName], scenes[sceneName].variants[0]);
  const sides = [first, { teams: structuredClone(teams), patch }], score = [];
  const label = edited ? '내가 바꾼 판' : scenes[sceneName].variants[variantIndex].name, firstName = scenes[sceneName].variants[0].name;
  button.disabled = true;
  for (const s of sides) {
    let win = 0, draws = 0;
    for (let i = 0; i < COMPARE_COUNT; i += 10) {
      const m = runMany(s.teams, defs, 10, { patch: s.patch, seed: 1 + i * 7919 });
      win += m.win;
      draws += m.draw;
      out.textContent = `계산 중 ${score.length * COMPARE_COUNT + i + 10} / ${COMPARE_COUNT * 2}판`;
      await new Promise(r => setTimeout(r));
    }
    score.push({ win, draws });
  }
  button.disabled = false;
  const say = s => `${COMPARE_COUNT}판 중 ${s.win}승${s.draws ? ` ${s.draws}무` : ''}`;
  out.textContent = !edited && variantIndex === 0
    ? `${firstName}: ${say(score[0])}. 자리나 아이템을 바꾸면 옆에 견줘 줘요.`
    : `${firstName}: ${say(score[0])}. ${label}: ${say(score[1])}.`;
}

$('.play').onclick = togglePlay;
$('.back').onclick = () => seek(time - 3);
$('.restart').onclick = () => seek(0);
$('.slow').onclick = e => { speed = speed === 1 ? .5 : 1; e.currentTarget.setAttribute('aria-pressed', speed === .5); };
$('.seek').oninput = e => seek(+e.target.value);
$('.compare').onclick = compare;
$('.reset').onclick = () => loadScene(sceneName, 0);
for (const b of root.querySelectorAll('[data-scene]')) b.onclick = () => loadScene(b.dataset.scene);

function resize() {
  const width = canvas.clientWidth, ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = width * ratio;
  canvas.height = width * ratio * H / W;
  draw();
}
canvas.style.aspectRatio = `${W} / ${H}`;
new ResizeObserver(resize).observe(canvas);
loadScene('frontline');
