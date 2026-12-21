// 장면 다섯. 장면마다 (화면, 기록, 설정, 소리) 를 받아 끝나면 풀리는 Promise를 돌려준다.
// 시간은 장면이 보인 순간부터 밀리초. 설정 값은 rules.json scenes에 있다.

const now = () => performance.now();

// 매 프레임 step(t)를 부른다. step이 false를 돌려주면 멈춘다
function loop(step) {
  const t0 = now();
  let id = 0, live = true;
  const f = () => { if (!live) return; if (step(now() - t0) === false) return; id = requestAnimationFrame(f); };
  id = requestAnimationFrame(f);
  return { stop() { live = false; cancelAnimationFrame(id); }, t: () => now() - t0 };
}
const later = (ms, f) => setTimeout(f, ms);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 한 프레임에 나아갈 수 있는 가장 긴 시간. 프레임이 늦게 와도 걸음이 느려지지 않게 넉넉히, 다른 탭에 갔다 온 순간만 막는다
const MAX_DT = 250;

// 누르고 있는 동안만 true. 손가락이 단추 밖으로 나가도 떼기 전까지는 누른 것으로 본다
// 키보드는 단추에 포커스를 두고 스페이스나 엔터를 누르고 있는 동안이다.
// 장면이 끝나 off()로 거둘 때는 손을 뗀 것으로 세지 않는다(onUp을 부르지 않음)
const HOLD_KEYS = [" ", "Enter"];
// 지금 눌려 있는 손가락이나 마우스. 장면 시각 카드가 떠 있을 때 단추 자리를 미리 누르고 쥐고 있으면
// 단추에는 pointerdown이 오지 않으므로, 장면이 열릴 때 이 기록으로 이미 누르고 있는지 본다
const held = new Map();
addEventListener("pointerdown", e => held.set(e.pointerId, { x: e.clientX, y: e.clientY }), true);
addEventListener("pointermove", e => { if (held.has(e.pointerId)) held.set(e.pointerId, { x: e.clientX, y: e.clientY }); }, true);
["pointerup", "pointercancel"].forEach(type => addEventListener(type, e => held.delete(e.pointerId), true));
function holdButton(btn, onDown, onUp) {
  let down = false;
  const press = () => { if (down) return; down = true; btn.classList.add("on"); onDown(); };
  const release = () => { if (!down) return; down = false; btn.classList.remove("on"); onUp(); };
  const start = e => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch {} press(); };
  const keyDown = e => { if (!HOLD_KEYS.includes(e.key)) return; e.preventDefault(); if (!e.repeat) press(); };
  const keyUp = e => { if (!HOLD_KEYS.includes(e.key)) return; e.preventDefault(); release(); };
  const noMenu = e => e.preventDefault();
  const on = [["pointerdown", start], ["pointerup", release], ["pointercancel", release], ["keydown", keyDown], ["keyup", keyUp], ["blur", release], ["contextmenu", noMenu]];
  on.forEach(([type, f]) => btn.addEventListener(type, f));
  // 장면이 열릴 때 이미 단추 위를 누르고 있으면 그때부터 누른 것으로 보고, 그 손을 떼면 뗀 것으로 본다
  let early = null;
  const r = btn.getBoundingClientRect();
  for (const [id, pt] of held) {
    if (pt.x >= r.left && pt.x <= r.right && pt.y >= r.top && pt.y <= r.bottom) {
      early = e => { if (e.pointerId === id) release(); };
      addEventListener("pointerup", early); addEventListener("pointercancel", early);
      queueMicrotask(press);   // 장면이 시계(lp)를 다 만든 뒤에 누른다
      break;
    }
  }
  const dropEarly = () => { if (early) { removeEventListener("pointerup", early); removeEventListener("pointercancel", early); early = null; } };
  return {
    off() { down = false; btn.classList.remove("on"); dropEarly(); on.forEach(([type, f]) => btn.removeEventListener(type, f)); },
    get down() { return down; },
  };
}

/* 1. 엘리베이터: 문이 닫히는데 복도 끝에서 사람이 뛰어온다 */
export function elev(root, rec, cfg, snd) {
  return new Promise(done => {
    const L = root.querySelector(".door.l"), R = root.querySelector(".door.r"), runner = root.querySelector(".runner");
    const btns = [...root.querySelectorAll(".eb")];
    // 문 열림 정도 1(활짝)~0(닫힘). move = 지금 움직임 {from, to, t0, ms}
    let open = 1, move = null, holdUntil = cfg.closeStart, closedAt = null, ended = false;
    const goTo = (to, ms, t) => { move = { from: open, to, t0: t, ms: Math.max(1, ms * Math.abs(to - open)) }; };
    const draw = () => {
      L.style.transform = `translateX(${-open * 100}%)`;
      R.style.transform = `translateX(${open * 100}%)`;
    };
    const press = e => {
      const b = e.currentTarget, act = b.dataset.act, t = lp.t();
      b.classList.add("lit");
      later(260, () => b.classList.remove("lit"));
      if (ended) return;
      // 사람이 다 와서 문이 닫힌 뒤의 열림은 아무 일도 안 하므로 세지 않는다
      if (act === "open" && closedAt !== null && t > cfg.runnerArriveAt + 400) return;
      rec.e[act]++;
      if (rec.e.kind === null) { rec.e.kind = act; rec.e.first = Math.round(t - cfg.runnerAt); } // 사람이 보이기 전에 누르면 음수
      if (act === "open") {
        closedAt = null;
        goTo(1, cfg.reopenMs, t);
        holdUntil = t + cfg.reopenMs + cfg.holdOpenMs;
      } else {
        holdUntil = t;
        goTo(0, cfg.fastCloseMs, t);
      }
      snd("button");
    };
    btns.forEach(b => b.addEventListener("click", press));
    runner.style.opacity = 0;
    let arrived = false;
    const lp = loop(t => {
      // 문 움직임
      if (move) {
        const k = clamp((t - move.t0) / move.ms, 0, 1);
        open = move.from + (move.to - move.from) * k;
        if (k >= 1) move = null;
      } else if (open > 0 && t >= holdUntil) {
        goTo(0, cfg.closeMs, t);
      }
      if (open <= 0.001 && closedAt === null) { closedAt = t; snd("ding"); }
      draw();
      // 뛰어오는 사람: 복도 끝(작게)에서 문 앞(크게)으로
      if (t >= cfg.runnerAt && !arrived) {
        const k = clamp((t - cfg.runnerAt) / (cfg.runnerArriveAt - cfg.runnerAt), 0, 1);
        runner.style.opacity = 1;
        runner.style.setProperty("--k", k.toFixed(3));
        if (k >= 1) {
          arrived = true;
          rec.e.rider = open >= 0.5;
          runner.classList.add(rec.e.rider ? "in" : "out");
          if (rec.e.rider) { holdUntil = Math.max(holdUntil, t + 900); }
        }
      }
      if (closedAt !== null && arrived && t - closedAt > cfg.endAfterClosedMs || t > cfg.maxMs) {
        ended = true;
        btns.forEach(b => b.removeEventListener("click", press));
        done();
        return false;
      }
    });
  });
}

/* 2. 단톡방: "내일 발표 누가 할래요?" */
// 쓴 말의 뜻은 읽지 않는다. 언제 쓰기 시작했는지, 지운 글자, 보낸 때, 나간 때만 잰다.
// 내가 보내면 남은 조원들 말은 오지 않고(내 말을 읽느라) 내 말의 안 읽은 숫자만 줄어든다. 그래서 어떤 말을 보내도 어긋난 답이 붙지 않는다
export function chat(root, rec, cfg, snd, notes) {
  return new Promise(done => {
    const list = root.querySelector("#msgs"), form = root.querySelector("#typebar"), say = root.querySelector("#say");
    const leave = root.querySelector("#leave"), unread = list.querySelector(".unread");
    const timed = [...list.querySelectorAll(".m[data-at]")];
    const readers = +unread.textContent;
    timed.forEach(li => li.hidden = true);
    // 지운 말: 글이 줄어들기 시작할 때마다 직전 글을 모아 두고, 끝에 보낸 말에 들어 있지 않은 가장 긴 것을 고른다
    let prev = "", growing = true, peaks = [], sentTexts = [], ending = null, endTimer = 0;
    // 보낸 뒤에는 더 쓰지 않고 endAfterSentMs가 지나면 끝난다. 이어서 쓰면 다시 센다
    const endAfterQuiet = () => { if (!sentTexts.length || ending) return; clearTimeout(endTimer); endTimer = later(cfg.endAfterSentMs, finish); };
    const onInput = () => {
      const v = say.value, t = lp.t();
      if (v.length && rec.c.first === null) rec.c.first = Math.round(t);
      if (v.length > rec.c.typed) rec.c.typed = v.length;
      if (v.length < prev.length) {
        rec.c.del += prev.length - v.length;
        if (growing && prev.trim()) peaks.push(prev);
        growing = false;
      } else if (v.length > prev.length) growing = true;
      prev = v;
      endAfterQuiet();
    };
    const finish = () => {
      if (ending === "done") return;
      ending = "done";
      clearTimeout(endTimer);
      lp.stop();
      say.removeEventListener("input", onInput);
      form.removeEventListener("submit", onSend);
      leave.removeEventListener("click", onLeave);
      say.blur();
      // 쓰다 만 채로 끝난 글도 보내지 않은 말이다
      const left = say.value.trim() ? [say.value] : [];
      const erased = [...peaks, ...left].filter(p => !sentTexts.some(s => s.includes(p.trim()))).sort((a, b) => b.length - a.length)[0];
      if (erased) notes.erased = erased.trim();
      done();
    };
    const endIn = ms => { if (ending) return; ending = "soon"; later(ms, finish); };
    const onSend = e => {
      e.preventDefault();
      const v = say.value.trim();
      if (!v || ending === "done" || rec.c.left) return;   // 방을 나간 뒤에 보낸 말은 없는 것으로 본다
      const t = Math.round(lp.t());
      if (rec.c.sentAt === null) rec.c.sentAt = t;
      sentTexts.push(v);
      const li = document.createElement("li");
      li.className = "m me";
      const mark = Object.assign(document.createElement("small"), { className: "unread", textContent: readers });
      li.append(Object.assign(document.createElement("p"), { textContent: v }), mark);
      list.append(li);
      list.scrollTop = list.scrollHeight;
      say.value = ""; prev = ""; growing = true;
      snd("send");
      // 조원이 한 명씩 읽는다
      for (let i = 1; i <= readers; i++) later(cfg.readStepMs * i, () => { mark.textContent = readers - i || ""; });
      endAfterQuiet();
    };
    const onLeave = () => {
      if (ending === "done" || rec.c.left) return;
      rec.c.left = true; rec.c.leftAt = Math.round(lp.t());
      root.classList.add("left");
      endIn(cfg.endAfterLeaveMs);
    };
    say.addEventListener("input", onInput);
    form.addEventListener("submit", onSend);
    leave.addEventListener("click", onLeave);
    const lp = loop(t => {
      for (const li of timed) {
        if (li.hidden && !sentTexts.length && t >= +li.dataset.at * 1000) {
          li.hidden = false;
          // 내가 보낸 말보다 뒤에 오도록 끝에 붙인다
          list.append(li);
          list.scrollTop = list.scrollHeight;
          if (+li.dataset.at > 0) snd("msg");
        }
      }
      if (unread) unread.textContent = t < 2500 ? "3" : t < 5000 ? "2" : t < 9000 ? "1" : "";
      if (t >= cfg.lengthMs + 1500 && !ending) { finish(); return false; }
    });
  });
}

/* 3. 치킨 마지막 한 조각: 끌어서 내 접시나 남의 접시로 */
export function chick(root, rec, cfg, snd) {
  return new Promise(done => {
    // 조각 위치는 그림 판(.board) 기준 %
    const piece = root.querySelector("#piece"), hand = root.querySelector("#hand"), view = root.querySelector(".board");
    const zones = [...root.querySelectorAll(".zone")];
    let drag = null, settled = false, lp;
    const home = () => { piece.style.left = ""; piece.style.top = ""; piece.classList.remove("held"); };
    const at = e => { const b = view.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width * 100, y: (e.clientY - b.top) / b.height * 100 }; };
    const zoneAt = e => zones.find(z => { const b = z.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; });
    const down = e => {
      if (settled) return;
      e.preventDefault();
      drag = { id: e.pointerId };
      try { piece.setPointerCapture(e.pointerId); } catch {}
      piece.classList.add("held");
      root.classList.add("dragging");
    };
    const move = e => {
      if (!drag) return;
      const p = at(e);
      piece.style.left = clamp(p.x, 4, 96) + "%";
      piece.style.top = clamp(p.y, 4, 96) + "%";
      zones.forEach(z => z.classList.toggle("over", z === zoneAt(e)));
    };
    const up = e => {
      if (!drag) return;
      drag = null;
      root.classList.remove("dragging");
      const z = zoneAt(e);
      zones.forEach(x => x.classList.remove("over"));
      if (!z) { rec.k.drops++; home(); return; }
      settled = true;
      rec.k.at = Math.round(lp.t());
      if (z.dataset.zone === "mine") rec.k.ate = true; else rec.k.pushed = true;
      piece.classList.remove("held");
      piece.classList.add("placed");
      const b = z.getBoundingClientRect(), v = view.getBoundingClientRect();
      piece.style.left = ((b.left + b.width / 2 - v.left) / v.width * 100) + "%";
      piece.style.top = ((b.top + b.height / 2 - v.top) / v.height * 100) + "%";
      snd("plate");
      later(cfg.endAfterMoveMs, end);
    };
    const end = () => {
      lp.stop();
      piece.removeEventListener("pointerdown", down);
      piece.removeEventListener("pointermove", move);
      piece.removeEventListener("pointerup", up);
      piece.removeEventListener("pointercancel", up);
      done();
    };
    piece.addEventListener("pointerdown", down);
    piece.addEventListener("pointermove", move);
    piece.addEventListener("pointerup", up);
    piece.addEventListener("pointercancel", up);
    // 다른 손: handAt마다 다가왔다 물러나고, takenAt에 가져간다
    lp = loop(t => {
      if (settled) { hand.style.setProperty("--k", 0); return; }
      let k = 0;
      for (const a of cfg.handAt) {
        const d = t - a;
        if (d >= 0 && d < cfg.handStayMs) k = Math.sin(Math.PI * d / cfg.handStayMs) * 0.75;
      }
      const d = t - (cfg.takenAt - 900);
      if (d >= 0) k = Math.min(1, d / 900);
      hand.style.setProperty("--k", k.toFixed(3));
      if (t >= cfg.takenAt && !drag) {
        settled = true;
        root.classList.add("taken");
        later(1400, end);
        return false;
      }
    });
  });
}

/* 발걸음 흔들림. 걸음마다 아래로 살짝 꺼지고(bob), 두 걸음에 한 번 좌우로 기운다(sway).
   v = 지금 속도(0~1), phase = 지금까지 디딘 걸음 수 × π */
function stride(phase, v, { bob, sway, roll }) {
  const dip = Math.pow(Math.abs(Math.sin(phase)), 0.7) * v;
  return { x: Math.sin(phase / 2) * sway * v, y: dip * bob, r: Math.sin(phase / 2) * roll * v };
}
// 속도를 매 프레임 목표 쪽으로 부드럽게 따라가게 한다(프레임 수와 상관없이 같은 느낌)
const follow = (cur, target, dt, ms) => cur + (target - cur) * (1 - Math.exp(-dt / ms));

/* 4. 소나기: 1인칭. 누르고 있으면 골목을 달려 집으로 가고, 떼면 처마 밑으로 돌아온다. 비는 stopAt에 그친다.
   집 앞에 닿으면 도어락을 누르고 문이 열리는 데까지 보여 준다 */
const RAIN_STEP = { bob: 1.8, sway: 0.9, roll: 1.4 };
const RAIN_STEPS_PER_SEC = 2.8;
const VANISH = { x: 0.47, y: 0.5 };          // 골목 끝, 확대 중심과 같은 점
const AWNING = 0.13;                         // 처마 끝(판 위에서 13%). 처마 밑에 있는 동안은 그 위로 비가 안 보인다
export function rain(root, rec, cfg, snd) {
  return new Promise(done => {
    const btn = root.querySelector("#runBtn"), cam = root.querySelector(".cam"), bag = root.querySelector("#bag");
    const rush = root.querySelector(".rush"), cap = root.querySelector(".cap span");
    const cv = root.querySelector("#drops"), lens = root.querySelector("#lens");
    const ctx = cv.getContext("2d"), lctx = lens.getContext("2d");
    let p = 0, last = 0, v = 0, phase = 0, raise = 0, home = false, splashing = false, stopped = false;
    const hold = holdButton(btn, () => {
      if (rec.r.runAt === null) rec.r.runAt = Math.round(lp.t());
    }, () => {
      if (p > 0.05 && p < 1 && !home) rec.r.backs++;
    });
    const drops = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), s: 0.8 + Math.random() * 0.7 }));
    const beads = [];
    const fit = () => [cv, lens].forEach(c => { const b = c.getBoundingClientRect(); c.width = b.width * devicePixelRatio; c.height = b.height * devicePixelRatio; });
    fit();
    addEventListener("resize", fit);
    snd("rain", true);
    const lp = loop(t => {
      const dt = Math.min(MAX_DT, t - last); last = t;
      const before = p;
      if (!home) {
        if (hold.down && p < 1) p = Math.min(1, p + dt / cfg.homeMs);
        else if (!hold.down && p > 0) p = Math.max(0, p - dt / cfg.homeMs * cfg.backSpeed);
      }
      v = follow(v, Math.min(1, Math.abs(p - before) / Math.max(dt, 1) * cfg.homeMs), dt, 120);
      phase += dt / 1000 * RAIN_STEPS_PER_SEC * Math.PI * (v > 0.05 ? 1 : 0);
      // 다가갈수록 빨리 커지는 원근: 골목 끝까지 남은 거리에 반비례
      const zoom = 1 / (1 - 0.68 * p);
      const st = stride(phase, v, RAIN_STEP);
      cam.style.transform = `translate(${st.x}%, ${st.y}%) rotate(${st.r}deg) scale(${zoom})`;
      rush.style.setProperty("--v", v.toFixed(3));
      raise = follow(raise, (hold.down || p > 0.02) && !home ? 1 : 0, dt, 140);
      bag.style.transform = `translate(${st.x * 1.6}%, ${st.y * 1.8 + (1 - raise) * 110}%) rotate(${st.r * 1.3}deg)`;
      if (v > 0.2 && !splashing && !home) { splashing = true; snd("splash", true, { rate: 1.5, vol: 0.6 }); }
      if ((v < 0.08 || home) && splashing) { splashing = false; snd("splash", false); }

      // 비의 세기: stopAt 4초 전부터 줄어 stopAt에 0
      const amount = clamp((cfg.stopAt - t) / 4000, 0, 1);
      if (amount === 0 && !stopped) { stopped = true; snd("rain", false); root.classList.add("dry"); }
      const W = cv.width, H = cv.height, dpr = devicePixelRatio;
      ctx.clearRect(0, 0, W, H);
      if (amount > 0) {
        const top = H * AWNING * Math.max(0, 1 - p * 6);
        ctx.strokeStyle = "rgba(210,220,235,.55)";
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath();
        const n = Math.round(drops.length * amount);
        for (let i = 0; i < n; i++) {
          const d = drops[i];
          // 서 있으면 그냥 떨어지고, 달리면 골목 끝에서 내 쪽으로 쏟아지듯 퍼진다
          const ox = d.x - VANISH.x, oy = d.y - VANISH.y;
          const vx = ox * v * 2.6, vy = d.s * 1.4 + oy * v * 2.6;
          d.x += vx * dt / 1000; d.y += vy * dt / 1000;
          if (d.y > 1 || d.x < 0 || d.x > 1 || d.y < 0) {
            if (v > 0.3) { const a = Math.random() * Math.PI * 2, r = 0.05 + Math.random() * 0.25; d.x = VANISH.x + Math.cos(a) * r; d.y = VANISH.y + Math.sin(a) * r * 1.4; }
            else { d.x = Math.random(); d.y = Math.random() * 0.2; }
          }
          const len = (16 + v * 40) * dpr, sp = Math.hypot(vx, vy) || 1;
          const x = d.x * W, y = d.y * H;
          if (y < top) continue;
          ctx.moveTo(x, y); ctx.lineTo(x - vx / sp * len - 2 * dpr, y - vy / sp * len);
        }
        ctx.stroke();
      }
      // 렌즈 물방울: 비를 맞으며 밖에 있을 때 맺히고, 집에 들어가거나 비가 그치면 마른다
      const L = lens.width, LH = lens.height;
      if (amount > 0 && p > 0.02 && !home && beads.length < 40 && Math.random() < dt / 1000 * (6 + v * 14)) {
        beads.push({ x: Math.random() * L, y: Math.random() * LH, r: (2.5 + Math.random() * 7) * dpr, a: 1 });
      }
      lctx.clearRect(0, 0, L, LH);
      for (let i = beads.length - 1; i >= 0; i--) {
        const b = beads[i];
        if (home || amount === 0) b.a -= dt / 1400;
        if (b.r > 7 * dpr) b.y += dt / 1000 * 40 * dpr;   // 큰 방울은 흘러내린다
        if (b.a <= 0 || b.y > LH + b.r) { beads.splice(i, 1); continue; }
        lctx.globalAlpha = b.a;
        lctx.fillStyle = "rgba(190,205,220,.14)";
        lctx.beginPath(); lctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); lctx.fill();
        lctx.lineWidth = 1.2 * dpr;
        lctx.strokeStyle = "rgba(255,255,255,.5)";
        lctx.beginPath(); lctx.arc(b.x, b.y, b.r * 0.78, Math.PI * 1.05, Math.PI * 1.55); lctx.stroke();
        lctx.strokeStyle = "rgba(0,0,0,.28)";
        lctx.beginPath(); lctx.arc(b.x, b.y, b.r, Math.PI * 0.1, Math.PI * 0.8); lctx.stroke();
      }
      lctx.globalAlpha = 1;

      if (p >= 1 && !home) {
        home = true; rec.r.home = true;
        root.classList.add("arrived");
        later(250, () => snd("doorlock"));
        later(cfg.unlockMs, () => { root.classList.add("unlocked"); snd("rain", false); cap.textContent = "집 도착"; });
        later(cfg.unlockMs + cfg.homeEndMs, end);
      }
      if (t >= cfg.lengthMs && !home) { end(); return false; }
    });
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      lp.stop(); hold.off(); removeEventListener("resize", fit);
      snd("rain", false); snd("splash", false);
      done();
    };
  });
}

/* 5. 막차: 1인칭. 누르고 있으면 계단을 내려가고, 떼면 멈춘다. 문은 doorMin~doorMax 사이에 닫힌다.
   타면 열차 안으로 바뀌어 창밖 승강장이 밀려나고, 놓치면 계단 아래로 열차가 떠난다 */
const STAIR_STEP = { bob: 2.4, sway: 0.5, roll: 0.8 };
const STAIR_STEPS_PER_SEC = 3.2;
const LEAVE_ACCEL = 60;   // 떠나는 열차 가속(칸 너비 %/초²)
export function train(root, rec, cfg, snd) {
  return new Promise(done => {
    const btn = root.querySelector("#goBtn"), cam = root.querySelector(".cam"), cap = root.querySelector(".cap span");
    const cars = root.querySelector(".cars"), pass = root.querySelector(".outside .pass");
    const rocking = root.querySelectorAll(".inside .car, .inside .outside");   // 달리는 열차 안에서 함께 흔들리는 것
    const doorAt = cfg.doorMinMs + Math.random() * (cfg.doorMaxMs - cfg.doorMinMs);
    let p = 0, last = 0, v = 0, phase = 0, over = false, leaveAt = null, ended = false;
    const hold = holdButton(btn, () => {
      if (!over && rec.t.startAt === null) rec.t.startAt = Math.round(lp.t());
    }, () => {
      if (p > 0.02 && p < 1 && !over) rec.t.stops++;
    });
    const lp = loop(t => {
      const dt = Math.min(MAX_DT, t - last); last = t;
      const before = p;
      if (!over && hold.down) p = Math.min(1, p + dt / cfg.stairsMs);
      v = follow(v, Math.min(1, (p - before) / Math.max(dt, 1) * cfg.stairsMs), dt, 90);
      phase += dt / 1000 * STAIR_STEPS_PER_SEC * Math.PI * (v > 0.05 ? 1 : 0);
      const st = stride(phase, v, STAIR_STEP);
      cam.style.transform = `translate(${st.x}%, ${st.y}%) rotate(${st.r}deg) scale(${1 + p * 0.9})`;
      if (!over && t > doorAt - 2500 && !root.classList.contains("closing")) {
        root.classList.add("closing");
        snd("doors");
      }
      if (!over && p >= 1) {
        over = true; rec.t.boarded = true;
        root.classList.add("boarded", "inside-on");
        cap.textContent = "막차 탔다";
        later(900, () => { leaveAt = lp.t(); snd("ride"); });
        later(cfg.boardEndMs, end);
      }
      if (!over && t >= doorAt) {
        over = true;
        if (rec.t.startAt !== null) rec.t.gap = Math.round((1 - p) * cfg.stairsMs);
        root.classList.add("missed", "shut");
        cap.textContent = "막차 놓쳤다";
        later(600, () => { leaveAt = lp.t(); root.classList.add("gone"); snd("depart"); });
        later(cfg.missEndMs, end);
      }
      // 떠나는 열차: 가만히 있다가 점점 빨라지고, 빠를수록 흐려진다
      if (leaveAt !== null) {
        const s = (t - leaveAt) / 1000, x = 0.5 * LEAVE_ACCEL * s * s;
        if (rec.t.boarded) {
          pass.style.transform = `translateX(${-x * 0.9}%)`;
          pass.style.filter = `blur(${Math.min(5, s * s * 1.5)}px)`;
          if (x > 110) root.classList.add("tunnel");
          const sway = Math.sin(t / 260) * Math.min(1, s);
          for (const el of rocking) el.style.transform = `translateY(${sway * 0.35}%) rotate(${sway * 0.25}deg)`;
        } else {
          cars.style.transform = `translateX(${-x}%)`;
          cars.style.filter = `blur(${Math.min(4, s * s * 1.2)}px)`;
        }
      }
    });
    const end = () => { if (ended) return; ended = true; lp.stop(); hold.off(); snd("ride", false); done(); };
  });
}
