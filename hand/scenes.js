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
  return {
    off() { down = false; btn.classList.remove("on"); on.forEach(([type, f]) => btn.removeEventListener(type, f)); },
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
      rec.e[act]++;
      if (rec.e.kind === null) { rec.e.kind = act; rec.e.first = Math.round(t - cfg.runnerAt); } // 사람이 보이기 전에 누르면 음수
      if (act === "open") {
        if (closedAt !== null && t > cfg.runnerArriveAt + 400) return; // 다 닫힌 뒤엔 그대로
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
// 하겠다는 말. 같은 낱말이 들어가도 거절, 물음, 남에게 미루는 말은 뺀다("저는 안 할게요", "제가 할까요", "누가 하겠어요")
const VOLUNTEER = /저요|제가|저 ?할|할게|할께|하겠|맡을|맡겠|할 ?수 ?있|해 ?볼게|해 ?볼께|할래|해 ?드릴/;
const NOT_VOLUNTEER = /안 ?(할|하|맡|해)|못|어려|힘들|누가|까요|글쎄|모르|아닌|싫/;
const isVolunteer = text => VOLUNTEER.test(text) && !NOT_VOLUNTEER.test(text);
export function chat(root, rec, cfg, snd, notes) {
  return new Promise(done => {
    const list = root.querySelector("#msgs"), form = root.querySelector("#typebar"), say = root.querySelector("#say");
    const leave = root.querySelector("#leave"), unread = list.querySelector(".unread");
    const timed = [...list.querySelectorAll(".m[data-at]")];
    const thanks = list.querySelector(".thanks");
    timed.forEach(li => li.hidden = true);
    // 지운 말: 글이 줄어들기 시작할 때마다 직전 글을 모아 두고, 끝에 보낸 말에 들어 있지 않은 가장 긴 것을 고른다
    let prev = "", growing = true, peaks = [], sentTexts = [], ending = null;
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
    };
    const finish = () => {
      if (ending === "done") return;
      ending = "done";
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
      if (!v || ending === "done") return;
      const t = Math.round(lp.t());
      if (rec.c.sentAt === null) rec.c.sentAt = t;
      sentTexts.push(v);
      const li = document.createElement("li");
      li.className = "m me";
      li.append(Object.assign(document.createElement("p"), { textContent: v }));
      list.append(li);
      list.scrollTop = list.scrollHeight;
      say.value = ""; prev = ""; growing = true;
      snd("send");
      if (isVolunteer(v) && !rec.c.vol) {
        rec.c.vol = true;
        later(900, () => { thanks.hidden = false; list.append(thanks); list.scrollTop = list.scrollHeight; snd("msg"); });
        endIn(cfg.endAfterVolunteerMs);
      }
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
        if (li.hidden && t >= +li.dataset.at * 1000) {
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

/* 4. 소나기: 누르고 있으면 집으로 뛰고, 떼면 처마 밑으로 돌아온다. 비는 stopAt에 그친다 */
export function rain(root, rec, cfg, snd) {
  return new Promise(done => {
    const walker = root.querySelector("#walker"), btn = root.querySelector("#runBtn"), cv = root.querySelector("#drops");
    const ctx = cv.getContext("2d");
    let p = 0, last = 0, wasOut = false;
    const hold = holdButton(btn, () => {
      if (rec.r.runAt === null) rec.r.runAt = Math.round(lp.t());
    }, () => {
      if (p > 0.05 && p < 1) rec.r.backs++;
    });
    // 빗줄기: 화면 크기에 맞춰 다시 그리는 짧은 선들
    const drops = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), v: 0.9 + Math.random() * 0.6 }));
    const fit = () => { const b = cv.getBoundingClientRect(); cv.width = b.width * devicePixelRatio; cv.height = b.height * devicePixelRatio; };
    fit();
    addEventListener("resize", fit);
    snd("rain", true);
    let stopped = false;
    const lp = loop(t => {
      const dt = Math.min(MAX_DT, t - last); last = t;
      if (hold.down && p < 1) p = Math.min(1, p + dt / cfg.homeMs);
      else if (!hold.down && p > 0 && p < 1) p = Math.max(0, p - dt / cfg.homeMs * cfg.backSpeed);
      walker.style.setProperty("--p", p.toFixed(3));
      walker.classList.toggle("moving", hold.down && p < 1 || !hold.down && p > 0 && p < 1);
      walker.classList.toggle("back", !hold.down && p > 0 && p < 1);
      // 처마 밑(1인칭)에 있는 동안은 안 보이고, 뛰어나가면 내 모습이 골목에 보인다
      walker.classList.toggle("out", p > 0 || hold.down);
      wasOut = p > 0;
      // 비의 세기: stopAt 4초 전부터 줄어 stopAt에 0
      const amount = clamp((cfg.stopAt - t) / 4000, 0, 1);
      if (amount === 0 && !stopped) { stopped = true; snd("rain", false); root.classList.add("dry"); }
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (amount > 0) {
        ctx.strokeStyle = "rgba(210,220,235,.55)";
        ctx.lineWidth = 1.2 * devicePixelRatio;
        ctx.beginPath();
        const n = Math.round(drops.length * amount), H = cv.height, W = cv.width;
        for (let i = 0; i < n; i++) {
          const d = drops[i];
          d.y += d.v * dt / 700; if (d.y > 1) { d.y -= 1; d.x = Math.random(); }
          const x = d.x * W, y = d.y * H;
          ctx.moveTo(x, y); ctx.lineTo(x - 3 * devicePixelRatio, y + 18 * devicePixelRatio);
        }
        ctx.stroke();
      }
      if (p >= 1 && !rec.r.home) { rec.r.home = true; later(1000, end); }
      if (t >= cfg.lengthMs && !rec.r.home) { end(); return false; }
      if (rec.r.home) return true;
    });
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      lp.stop(); hold.off(); removeEventListener("resize", fit);
      snd("rain", false);
      done();
    };
  });
}

/* 5. 막차: 누르고 있으면 계단을 내려가고, 떼면 멈춘다. 문은 doorMin~doorMax 사이에 닫힌다 */
export function train(root, rec, cfg, snd) {
  return new Promise(done => {
    const btn = root.querySelector("#goBtn");
    const doorAt = cfg.doorMinMs + Math.random() * (cfg.doorMaxMs - cfg.doorMinMs);
    let p = 0, last = 0, over = false;
    const hold = holdButton(btn, () => {
      if (!over && rec.t.startAt === null) rec.t.startAt = Math.round(lp.t());
    }, () => {
      if (p > 0.02 && p < 1 && !over) rec.t.stops++;
    });
    const lp = loop(t => {
      const dt = Math.min(MAX_DT, t - last); last = t;
      if (!over && hold.down) p = Math.min(1, p + dt / cfg.stairsMs);
      root.style.setProperty("--p", p.toFixed(3));
      if (!over && t > doorAt - 2500 && !root.classList.contains("closing")) {
        root.classList.add("closing");
        snd("doors");
      }
      if (!over && p >= 1) {
        over = true; rec.t.boarded = true;
        root.classList.add("boarded");
        later(cfg.endAfterMs, end);
      }
      if (!over && t >= doorAt) {
        over = true;
        if (rec.t.startAt !== null) rec.t.gap = Math.round((1 - p) * cfg.stairsMs);
        root.classList.add("missed");
        later(cfg.endAfterMs, end);
      }
    });
    const end = () => { lp.stop(); hold.off(); done(); };
  });
}
