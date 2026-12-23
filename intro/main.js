const HOVER = 0.36;        // 마우스를 올렸을 때 칸이 커지는 정도
const STIFF = 95, DAMP = 13; // 글자가 늘어나는 탄력
const SCENES = 9, HERO = 1.2, STEP = 1.4; // 첫 화면과 작품 하나의 스크롤 길이(화면 높이의 배)
const END = HERO + SCENES * STEP; // 여기서 다시 글자가 모이고, 그 뒤로 만든 사람이 나온다
const INK = "#0b0b0c", PAPER = "#eef0f1";

// 다 열렸을 때 자모가 서는 자리와 놀 자리(화면 크기의 비율). 작품마다 구도가 다르다. 화면 시점은 움직이지 않는다.
const AT = [
  { letter: [.05, .17, .40, .87], room: [0, 0, .48, 1] },
  { letter: [.60, .06, .35, 1.0], room: [.5, 0, .5, 1] },
  { letter: [.06, .15, .38, .70], room: [0, 0, .49, 1] },
  { letter: [.32, .10, .36, .66], room: [.3, 0, .4, 1] },
  { letter: [.38, -.02, .24, 1.04], room: [.3, 0, .4, 1] },
  { letter: [.58, .30, .36, .61], room: [.5, 0, .5, 1] },
  { letter: [.04, .09, .40, .80], room: [0, 0, 1, 1] },
  { letter: [.64, -.05, .28, 1.10], room: [.5, 0, .5, 1] },
  { letter: [.07, .13, .36, .72], room: [0, 0, .5, 1] },
];
const PHONE = { letter: [.16, .08, .68, .32], room: [0, 0, 1, .43] };
const place = ([x, y, w, h]) => ({ x: x * W, y: y * H, w: w * W, h: h * H });

const canvas = document.getElementById("ink"), g = canvas.getContext("2d");
const lead = document.getElementById("lead");
const links = [...document.querySelectorAll("#cells a")], arts = [...document.querySelectorAll("article")], maker = document.getElementById("maker");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FULL = Array.from({ length: SCENES }, (_, k) => openedAt(k));

let W = 0, H = 0, dpr = 1;
function resize() {
  W = innerWidth; H = document.getElementById("stage").clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr;
}
addEventListener("resize", resize); resize();
// 붓 획 그림과 사진은 첫 화면이 다 뜬 뒤 미리 준비해 스크롤 중에 걸리지 않게 한다
setTimeout(() => { document.querySelectorAll("article img").forEach(img => img.decode().catch(() => {})); const s = place((H > W ? PHONE : AT[6]).letter); inkStrokes(s.w, s.h, H > W ? H * 0.07 : H * 0.15, dpr); }, 1500);

const val = [0, 0, 0, 1, 0, 1, 0, 1, 0].map((_, i) => WORD[i]), vel = Array(9).fill(0);
const open = Array(9).fill(0), hover = Array(9).fill(0), from = Array.from({ length: 9 }, () => ({ x: 0, y: 0 }));
let ptr = null, hovered = -1, lastMove = -9, birth = null, before = 0;
addEventListener("pointermove", e => { ptr = { x: e.clientX, y: e.clientY }; lastMove = performance.now() / 1000; });
const gone = () => { ptr = null; hovered = -1; };
document.documentElement.addEventListener("pointerleave", gone); addEventListener("pointercancel", gone);
addEventListener("pointerup", e => { if (e.pointerType === "touch") gone(); });

links.forEach((a, k) => {
  if (LIGHT[k]) a.classList.add("light");
  a.addEventListener("click", e => { e.preventDefault(); scrollTo({ top: (HERO + k * STEP + STEP * 0.3) * H, behavior: still ? "auto" : "smooth" }); });
  a.addEventListener("focus", () => { hovered = k; lastMove = performance.now() / 1000; });
});

const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };

// 스크롤 위치 → 작품마다 열린 정도. 다음으로 넘어갈 때 잠깐 다시 글자로 모인다.
function scrolled() {
  const y = scrollY / H, o = Array(9).fill(0);
  for (let k = 0; k < SCENES; k++) {
    const at = HERO + k * STEP, rise = smooth((y - at + 0.62) / 0.62), fall = smooth((y - at - STEP + 0.62) / 0.62);
    o[k] = rise * (1 - fall);
  }
  return o;
}

function frame(ms) {
  requestAnimationFrame(frame);
  const now = ms / 1000, dt = Math.min(0.033, now - before || 0.016); before = now;
  birth ??= now;
  const foot = parseFloat(getComputedStyle(lead).height), o = scrolled(), sum = o.reduce((a, b) => a + b, 0), word = Math.max(0, 1 - sum);
  const margin = Math.max(14, Math.min(24, W * 0.015));

  // 손을 안 대면 글자가 스스로 한 칸씩 벌어졌다 오므라든다
  const idle = !still && scrollY < H * END && now - lastMove > 2.6 && now - birth > 2.2, self = Math.floor((now - birth) / 1.9) * 4 % 9;
  const pick = idle ? self : hovered;

  const goal = WORD.map((b, i) => {
    let v = b * word; for (let k = 0; k < 9; k++) v += FULL[k][i] * o[k];
    if (pick >= 0) v += (FULL[pick][i] - b) * HOVER * word * (1 - Math.min(1, sum * 2));
    return sum > 1 ? v / sum : v;
  });
  for (let i = 0; i < 9; i++) {
    vel[i] += ((goal[i] - val[i]) * STIFF - vel[i] * DAMP) * dt; val[i] += vel[i] * dt;
    if (still) { val[i] = goal[i]; vel[i] = 0; }
  }

  const big = Math.max(...o), pad = margin * word;
  const close = smooth((scrollY / H - END - 0.05) / 0.75);
  const box = { x: pad, y: pad, w: W - pad * 2, h: mix(H - pad - Math.max(foot * word, pad), H * (H > W ? 0.4 : 0.42), close) };
  const cells = cellRects(val, box), tall = H > W;
  const weight = Math.min(box.w, box.h * 1.7) * (tall ? 0.115 : 0.062) * (tall ? 1 : mix(1, 1.12, close));

  if (ptr && word > 0.6 && !idle) hovered = cells.findIndex(c => ptr.x >= c.x && ptr.x < c.x + c.w && ptr.y >= c.y && ptr.y < c.y + c.h);

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);

  const gap = Math.max(4, margin * 0.42), grow = smooth((now - birth) / 1.1);
  cells.forEach((c, k) => {
    const want = Math.max(k === pick && word > 0.5 ? 1 : 0, 0);
    hover[k] += (want - hover[k]) * (1 - Math.exp(-dt * (want ? 6 : 8)));
    if (want && hover[k] < 0.03) from[k] = ptr && !idle ? { x: (ptr.x - c.x) / c.w, y: (ptr.y - c.y) / c.h } : { x: 0.5, y: 0.5 };
    open[k] = o[k];
    const a = Math.min(1, Math.max(hover[k], smooth(o[k] * 2.2)));

    const a0 = links[k];
    a0.style.transform = `translate(${c.x}px,${c.y}px)`; a0.style.width = c.w + "px"; a0.style.height = c.h + "px";
    a0.style.opacity = Math.min(1, hover[k] * 1.4 - 0.4) * Math.max(0, 1 - o[k] * 5); a0.style.visibility = c.w > 24 && c.h > 24 && word > 0.4 ? "visible" : "hidden";
    if (c.w < 1.5 || c.h < 1.5) return;

    // 다 열리면 글자는 왼쪽(폰은 위쪽)으로 물러나고 소개가 옆에 선다
    const spot = tall ? PHONE : AT[k], stage = place(spot.letter);
    const e = smooth((o[k] - 0.35) / 0.65);
    let r = mixRect(inset(c, gap), stage, e);
    // 이름표가 앉을 자리를 비운다
    const tag = hover[k] * (1 - e) * Math.min(52, c.h * 0.2); r = { ...r, h: r.h - tag * (k === 6 ? 1.5 : 1) };
    const t = mix(weight, tall ? H * 0.07 : H * 0.15, e) * (0.12 + 0.88 * grow);

    g.save(); g.beginPath(); g.rect(c.x, c.y, c.w, c.h); g.clip();
    if (a < 0.995) { g.fillStyle = INK; DRAW[k](g, r, t); }
    if (a > 0.004) {
      const fx = c.x + from[k].x * c.w, fy = c.y + from[k].y * c.h;
      const far = Math.max(Math.hypot(fx - c.x, fy - c.y), Math.hypot(c.x + c.w - fx, fy - c.y), Math.hypot(fx - c.x, c.y + c.h - fy), Math.hypot(c.x + c.w - fx, c.y + c.h - fy));
      if (a < 0.995) { g.beginPath(); g.arc(fx, fy, far * a, 0, 7); g.clip(); }
      g.fillStyle = GROUND[k]; g.fillRect(c.x - 1, c.y - 1, c.w + 2, c.h + 2);
      const inCell = ptr && ptr.x >= c.x && ptr.x < c.x + c.w && ptr.y >= c.y && ptr.y < c.y + c.h ? ptr : null;
      const play = place(spot.room);
      const room = mixRect(c, play, e); room.h -= tag;
      PLAY[k](g, k === 8 ? { ...room, h: room.h + tag } : room, r, t, a, still ? 3.7 : now, inCell, dt, c, { ...stage, t: tall ? H * 0.07 : H * 0.15, scale: dpr });
    }
    g.restore();
  });

  lead.style.opacity = word > 0.6 && close < 0.1 ? 1 : 0;
  maker.classList.toggle("on", close > 0.8);
  // 칸이 화면을 거의 다 덮은 뒤에 글을 올려 남은 획과 겹치지 않게 한다
  arts.forEach((el, k) => el.classList.toggle("on", o[k] > 0.86 && cells[k].w * cells[k].h > W * H * 0.96));
}
requestAnimationFrame(frame);
