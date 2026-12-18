// 성의 배신자 — 몰래 기사 편과 배신자 편으로 나뉘어, 원정대를 뽑고 투표하고, 원정 성공과 실패를 몰래 내는 정체 숨기기 게임 (5~10명)
// 기사 편은 원정 셋을 성공시키면 이기지만, 그때 암살자가 예언자를 맞히면 뒤집힌다. 원정대 투표가 다섯 번 연달아 부결되면 배신자 편이 이긴다.
// 추가 역할: 퍼시발(예언자 후보 둘을 봄), 모르가나(퍼시발에게 예언자로 보임), 모드레드(예언자에게 안 보임), 오베론(배신자끼리도 서로 모름)
import { esc, shuffle, pick, SEAT, logPush, nameB, rim, jo } from "../lib.js";

const EVIL = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
const SIZE = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5] };
const RN = { seer: "예언자", knight: "기사", percival: "퍼시발", killer: "암살자", spy: "첩자", morgana: "모르가나", mordred: "모드레드", oberon: "오베론" };
const BAD = ["killer", "spy", "morgana", "mordred", "oberon"];
const bad = r => BAD.includes(r);
// 배신자 자리를 채우는 차례. 인원이 늘수록 모드레드, 오베론이 들어온다. 모자라면 첩자
const EVIL_ORDER = ["killer", "morgana", "mordred", "oberon"];
// 내(seat)가 남(p)을 배신자 편이라고 아는가. 배신자끼리는 오베론만 못 보고, 예언자는 모드레드만 못 본다
const seesEvil = (role, my, p) => bad(role[p]) && p !== my && (bad(role[my]) ? role[my] !== "oberon" && role[p] !== "oberon" : role[my] === "seer" && role[p] !== "mordred");
const needFails = (s, q) => s.n >= 7 && q === 3 ? 2 : 1;

export default {
  id: "castle", name: "성의 배신자", color: "#5b6b7a", min: 5, max: 10, time: "30분", solo: 6,
  sub: "몰래 기사 편과 배신자 편으로 나뉘어 원정대를 뽑고 투표해요. 퍼시발, 모르가나 같은 역할이 더해져요",
  setup(n, rng) {
    const e = EVIL[n], evil = Array.from({ length: e }, (_, i) => EVIL_ORDER[i] ?? "spy");
    const roles = ["seer", "percival", ...Array(n - e - 2).fill("knight"), ...evil];
    shuffle(roles, rng);
    return { n, role: roles, leader: Math.floor(rng() * n), q: 0, res: [], rejects: 0, phase: "pick", team: [], votes: {}, lastVote: null, cards: {}, lastQuest: null, win: null, killed: null, log: [] };
  },
  view(s, seat) {
    const my = s.role[seat];
    const sees = s.role.map((r, p) => {
      if (s.phase === "end" || p === seat) return r;
      if (my && seesEvil(s.role, seat, p)) return "evil";
      if (my === "percival" && (r === "seer" || r === "morgana")) return "seer?";
      return null;
    });
    return { n: s.n, leader: s.leader, q: s.q, res: s.res, rejects: s.rejects, phase: s.phase, team: s.team, voted: Object.keys(s.votes).map(Number), lastVote: s.lastVote,
      played: Object.keys(s.cards).map(Number), lastQuest: s.lastQuest, win: s.win, killed: s.killed, log: s.log, sees, size: SIZE[s.n], fails2: s.n >= 7, myVote: s.votes[seat], turn: this.turn(s) };
  },
  turn(s) {
    switch (s.phase) {
      case "pick": return [s.leader];
      case "vote": return [...Array(s.n).keys()].filter(p => !(p in s.votes));
      case "quest": return s.team.filter(p => !(p in s.cards));
      case "kill": return [s.role.indexOf("killer")];
    }
    return [];
  },
  apply(s, seat, a) {
    if (s.phase === "pick") {
      if (seat !== s.leader || a.t !== "team") throw new Error("대장이 원정대를 고르는 중이에요");
      const t = [...new Set(a.team)].filter(p => p >= 0 && p < s.n);
      if (t.length !== SIZE[s.n][s.q]) throw new Error(`원정대는 ${SIZE[s.n][s.q]}명이에요`);
      s.team = t; s.votes = {}; s.phase = "vote"; logPush(s, { k: "team", s: seat, team: t }); return;
    }
    if (s.phase === "vote") {
      if (a.t !== "vote" || seat in s.votes) throw new Error("이미 투표했어요");
      s.votes[seat] = !!a.yes;
      if (Object.keys(s.votes).length < s.n) return;
      const yes = Object.values(s.votes).filter(Boolean).length, pass = yes * 2 > s.n;
      s.lastVote = { team: s.team, votes: { ...s.votes }, pass };
      logPush(s, { k: "vote", yes, no: s.n - yes, pass });
      if (pass) { s.rejects = 0; s.cards = {}; s.phase = "quest"; return; }
      s.rejects++;
      if (s.rejects >= 5) { s.win = "evil"; s.why = "투표 다섯 번 부결"; s.phase = "end"; return; }
      s.leader = (s.leader + 1) % s.n; s.phase = "pick"; s.team = []; return;
    }
    if (s.phase === "quest") {
      if (a.t !== "quest" || !s.team.includes(seat) || seat in s.cards) throw new Error("원정대만 카드를 내요");
      if (!a.ok && !bad(s.role[seat])) throw new Error("기사 편은 성공만 낼 수 있어요");
      s.cards[seat] = !!a.ok;
      if (Object.keys(s.cards).length < s.team.length) return;
      const fails = Object.values(s.cards).filter(x => !x).length, ok = fails < needFails(s, s.q);
      s.res.push(ok); s.lastQuest = { q: s.q, fails, ok }; logPush(s, { k: "quest", q: s.q, fails, ok });
      s.q++; s.team = []; s.cards = {};
      const wins = s.res.filter(Boolean).length, losses = s.res.length - wins;
      if (losses >= 3) { s.win = "evil"; s.why = "원정 세 번 실패"; s.phase = "end"; return; }
      if (wins >= 3) { s.phase = "kill"; return; }
      s.leader = (s.leader + 1) % s.n; s.phase = "pick"; return;
    }
    if (s.phase === "kill") {
      if (s.role[seat] !== "killer" || a.t !== "kill" || !(a.p >= 0 && a.p < s.n) || seesEvil(s.role, seat, a.p) || a.p === seat) throw new Error("암살자가 기사 편으로 보이는 한 명을 골라요");
      s.killed = a.p; s.win = s.role[a.p] === "seer" ? "evil" : "good"; s.why = s.win === "evil" ? "암살자가 예언자를 맞힘" : "예언자를 지켜 냄";
      s.phase = "end"; logPush(s, { k: "kill", s: seat, p: a.p, hit: s.win === "evil" }); return;
    }
    throw new Error("지금은 할 수 없어요");
  },
  over(s) {
    if (s.phase !== "end") return null;
    const won = p => (s.win === "evil") === bad(s.role[p]);
    const o = [...Array(s.n).keys()].sort((a, b) => won(b) - won(a));
    return { text: `${s.win === "evil" ? "배신자 편" : "기사 편"} 승리 (${s.why})`, rank: o.map(p => [p, `${RN[s.role[p]]}, ${won(p) ? "이김" : "짐"}`]) };
  },
  bot(s, seat, rng) {
    const d = { delay: 1200 + rng() * 1200 }, r = s.role[seat], evil = bad(r);
    // 봇도 내 자리에서 보이는 것만 안다
    const knownEvil = p => seesEvil(s.role, seat, p);
    // 실패한 원정에 갔던 사람을 의심
    const sus = Array(s.n).fill(0);
    s.log.forEach(x => { if (x.k === "quest" && !x.ok) { const t = s.log.find(y => y.k === "team" && s.log.indexOf(y) > s.log.indexOf(x)); t?.team.forEach(p => sus[p]++); } });
    if (s.phase === "pick") {
      const size = SIZE[s.n][s.q], others = [...Array(s.n).keys()].filter(p => p !== seat);
      let team;
      if (evil || r === "seer") team = [seat, ...shuffle(others.filter(p => !knownEvil(p)), rng)].slice(0, size);
      else team = [seat, ...others.sort((a, b) => sus[a] - sus[b] + (rng() - .5))].slice(0, size);
      return { ...d, a: { t: "team", team } };
    }
    if (s.phase === "vote") {
      const hasBad = s.team.some(knownEvil);
      let yes;
      if (evil) yes = hasBad || s.team.includes(seat) || s.rejects >= 3;
      else if (r === "seer") yes = !hasBad || s.rejects >= 4;
      else yes = s.team.includes(seat) || s.team.reduce((a, p) => a + sus[p], 0) === 0 || s.rejects >= 4;
      if (rng() < .1) yes = !yes;
      return { ...d, a: { t: "vote", yes } };
    }
    if (s.phase === "quest") return { ...d, a: { t: "quest", ok: !evil || (s.q === 0 && rng() < .4) } };
    if (s.phase === "kill") { const cand = [...Array(s.n).keys()].filter(p => p !== seat && !knownEvil(p)); return { ...d, a: { t: "kill", p: pick(cand, rng) } }; }
  },
  css: true,
  render(el, v, me, send, ui) {
    const n = ui.names, my = v.turn.includes(me), myR = v.sees[me];
    if (v.phase !== "pick" || !my) UI.team = [];
    if (v.phase !== "kill" || !my) UI.kill = null;
    const size = v.size[Math.min(v.q, 4)], picking = v.phase === "pick" && my, killing = v.phase === "kill" && my;
    const team = picking ? UI.team : v.team;
    let say;
    if (v.phase === "end") say = "판이 끝났어요";
    else if (v.phase === "pick") say = my ? `원정대 ${size}명을 골라요. 사람을 눌러요 (나도 넣을 수 있어요)` : `대장 ${esc(n[v.leader])}${jo(esc(n[v.leader]), "이/가")} 원정대를 고르는 중`;
    else if (v.phase === "vote") say = v.myVote != null ? "투표했어요. 다른 사람을 기다려요" : "이 원정대에 찬성하나요?";
    else if (v.phase === "quest") say = my ? "원정 카드를 몰래 내요" : "원정대가 카드를 내는 중";
    else say = my ? "기사 편이 원정 셋을 성공했어요. 예언자로 보이는 사람을 눌러요" : "암살자가 예언자를 찾는 중";
    // 역할 카드(그림은 art/role-*.webp, 없으면 색 바탕): 기사 편 good, 배신자 bad, 예언자 seer, 암살자 assassin
    const RI = { knight: "good", percival: "good", spy: "bad", morgana: "bad", mordred: "bad", oberon: "bad", seer: "seer", "seer?": "seer", killer: "assassin", evil: "bad" };
    const rc = (r, cls = "") => `<span class="rcd ${cls} r-${r === "seer?" ? "cand" : r}" style="background-image:url(art/role-${RI[r]}.webp)"><b>${r === "evil" ? "배신자 편" : r === "seer?" ? "예언자?" : RN[r]}</b></span>`;
    const rcBack = `<span class="rcd back"></span>`;
    const seat = p => {
      const sr = v.sees[p], inT = team.includes(p), lv = v.lastVote;
      return `${sr ? rc(sr, "mini") : rcBack}
        <span class="ctok">${p === v.leader ? `<i class="lead">대장</i>` : ""}${inT ? `<i class="inq" style="--s:${SEAT[p]}" data-k="q${p}"></i>` : ""}${v.phase === "vote" && v.voted.includes(p) ? `<i class="vd">투표함</i>` : ""}${v.phase === "quest" && v.played.includes(p) ? `<i class="vd">냄</i>` : ""}${lv && v.phase !== "vote" ? `<i class="vt ${lv.votes[p] ? "y" : "n"}${v.phase === "pick" ? " old" : ""}">${lv.votes[p] ? "찬성" : "반대"}</i>` : ""}</span>`;
    };
    const stamp = i => v.res[i] === true ? "성공" : v.res[i] === false ? "실패" : "";
    const rim0 = rim(v, me, ui, seat).replace('class="rim"', `class="rim${v.n > 6 ? " many" : ""}"`);
    const tl = team.length ? team.map(p => `<b style="--s:${SEAT[p]}">${esc(n[p])}</b>`).join("") : `<em>아직 없어요</em>`;
    const elig = p => killing && !(v.sees[p] === "evil" || bad(v.sees[p] || "")) && p !== me;
    el.innerHTML = `<div class="castlet">
      <p class="say">${say}</p>
      ${rim0}
      <div class="cmid mid">
        <div class="cboard">
          <div class="cq">${v.size.map((k, i) => `<span class="qs ${v.res[i] === true ? "ok" : v.res[i] === false ? "no" : i === v.q && v.phase !== "end" ? "now" : ""}"><b>${stamp(i) || k}</b><small>${stamp(i) ? k + "명" : v.fails2 && i === 3 ? "실패 둘" : "명"}</small></span>`).join("")}</div>
          <div class="crj"><span>부결</span>${[0, 1, 2, 3, 4].map(i => `<i class="${i < v.rejects ? "on" : ""}${i === 4 ? " last" : ""}"></i>`).join("")}<em>${v.rejects}/5</em></div>
        </div>
        <div class="cteam"><small>${v.phase === "pick" ? (picking ? `내가 고른 원정대 ${team.length}/${size}` : "대장이 고르는 중") : "이번 원정대"}</small><div>${tl}</div></div>
        ${v.lastQuest ? `<p class="cnote">지난 원정은 실패 카드 ${v.lastQuest.fails}장으로 ${v.lastQuest.ok ? "성공" : "실패"}</p>` : ""}
      </div>
      <div class="acts">
        ${picking ? `<button class="selfb${UI.team.includes(me) ? " on" : ""}">${UI.team.includes(me) ? "나를 뺄래요" : "나도 넣을래요"}</button><button class="go" ${UI.team.length === size ? "" : "disabled"}>이 ${UI.team.length}명으로 가요</button>` : ""}
        ${v.phase === "vote" && v.myVote == null && me >= 0 ? `<button class="vcard y" data-yes="1"><b>찬성</b></button><button class="vcard n" data-yes="0"><b>반대</b></button>` : ""}
        ${v.phase === "quest" && my ? `<button class="vcard y" data-ok="1"><b>성공</b></button>${bad(myR) ? `<button class="vcard n" data-ok="0"><b>실패</b></button>` : ""}` : ""}
        ${killing ? `<button class="go kill" ${UI.kill != null ? "" : "disabled"}>${UI.kill != null ? esc(n[UI.kill]) + jo(n[UI.kill], "을/를") + " 지목" : "지목할 사람을 눌러요"}</button>` : ""}
      </div>
      ${me >= 0 && myR ? `<div class="myseat cmy" style="--s:${SEAT[me]}">${rc(myR, "me")}<div class="mt"><b>${esc(n[me])}${me === v.leader ? " (대장)" : ""}</b><span>${ROLE_HINT[myR]}</span></div></div>` : ""}
      <ol class="log">${v.log.map(x => `<li>${line(x, n)}</li>`).join("")}</ol>
    </div>`;
    const re = () => this.render(el, v, me, send, ui);
    const toggle = p => { UI.team = UI.team.includes(p) ? UI.team.filter(x => x !== p) : UI.team.length < size ? [...UI.team, p] : UI.team; re(); };
    el.querySelectorAll(".rim .tseat").forEach(t => {
      const p = +t.dataset.p;
      if (team.includes(p) || UI.kill === p) t.classList.add("in");
      if (picking) { t.classList.add("tgt"); t.onclick = () => toggle(p); }
      if (elig(p)) { t.classList.add("tgt"); t.onclick = () => { UI.kill = p; re(); }; }
    });
    el.querySelector(".selfb")?.addEventListener("click", () => toggle(me));
    el.querySelector(".go:not(.kill)")?.addEventListener("click", () => { const team = UI.team; UI.team = []; send({ t: "team", team }); });
    el.querySelectorAll("[data-yes]").forEach(b => b.onclick = () => send({ t: "vote", yes: b.dataset.yes === "1" }));
    el.querySelectorAll("[data-ok]").forEach(b => b.onclick = () => send({ t: "quest", ok: b.dataset.ok === "1" }));
    el.querySelector(".kill")?.addEventListener("click", () => { const p = UI.kill; UI.kill = null; send({ t: "kill", p }); });
  }
};
const UI = { team: [], kill: null };
const ROLE_HINT = {
  seer: "배신자 편이 누군지 알아요(모드레드만 빼고). 들키지 않게 도와요",
  percival: "예언자 후보 둘이 보여요. 하나는 모르가나예요. 진짜 예언자를 지켜요",
  knight: "원정 셋을 성공시켜요",
  killer: "원정을 망치거나, 끝에 예언자를 맞혀요",
  spy: "원정을 몰래 망쳐요",
  morgana: "퍼시발에게 예언자로 보여요. 퍼시발을 속여요",
  mordred: "예언자에게 안 보여요. 숨어서 원정을 망쳐요",
  oberon: "다른 배신자를 몰라요. 그들도 나를 몰라요. 혼자 원정을 망쳐요"
};
function line(x, n) {
  switch (x.k) {
    case "team": return `${nameB(n, x.s)}의 원정대: ${x.team.map(p => esc(n[p])).join(", ")}`;
    case "vote": return `투표 찬성 ${x.yes}, 반대 ${x.no}: ${x.pass ? "통과" : "부결"}`;
    case "quest": return `${x.q + 1}번째 원정 ${x.ok ? "성공" : "실패"} (실패 카드 ${x.fails})`;
    case "kill": return `암살자 ${nameB(n, x.s)}${jo(nameB(n, x.s), "이/가")} ${esc(n[x.p])}${jo(esc(n[x.p]), "을/를")} 지목, ${x.hit ? "예언자였어요" : "예언자가 아니었어요"}`;
  }
  return "";
}
