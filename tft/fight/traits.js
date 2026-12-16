// 싸움 장면의 기물로 켤 수 있는 시너지. at은 단계를 여는 인원, 값은 롤체지지 19.2.
const stepOf = (n, at) => at.filter(a => a <= n).pop();

export const TRAITS = {
  Bodyguard: { name: '경호대', at: [2, 4, 6], apply({ step, members, team, f }) {
    const own = { 2: 22, 4: 55, 6: 105 }[step];
    for (const u of team) f.buff(u, { armor: 15, mr: 15 });
    for (const u of members) f.buff(u, { armor: own, mr: own });
    let ended = false;
    f.onDeath(() => {
      if (ended || members.some(u => u.alive)) return;
      ended = true;
      for (const u of team) if (u.alive) f.buff(u, { armor: -15, mr: -15 });
    });
  } },
  EDM: { name: 'EDM', at: [2], apply({ members }) { for (const u of members) u.edm = true; } },
  Classical: { name: '클래식', at: [2, 4, 6], apply({ step, members, f }) {
    const old = f.patch === '19.1c', side = members[0].side;
    const amp = { 2: .08, 4: .20, 6: old ? .35 : .38 }[step], healPct = old ? .10 : .08;
    for (const u of members) f.buff(u, { amp });
    f.charmWeakens[side] = .10;
    let charmedSeconds = 0;
    f.everySecond(() => {
      charmedSeconds += f.foesOf(members[0]).filter(e => e.until.charm > f.t).length;
      while (charmedSeconds >= 6) { charmedSeconds -= 6; for (const u of members) f.buff(u, { amp: .01 }); }
    });
    if (step >= 4) f.onDeath(dead => {
      if (dead.side === side || dead.until.charm <= f.t) return;
      for (const u of members) if (u.alive) f.heal(u, u.maxHp * healPct);
    });
  } },
  Frontman: { name: '프론트맨', at: [2, 4, 6], apply({ step, members, team, f }) {
    const [before, after] = { 2: [.15, .25], 4: [.22, .40], 6: [.35, .60] }[step];
    for (const u of team) f.growHp(u, 100);
    for (const u of members) { f.growHp(u, u.maxHp * before); u.growOnFirstCast = after - before; }
  } },
  Jazz: { name: '재즈', at: [2, 3, 4], apply({ step, members, team, f, activeCount }) {
    const each = (step >= 3 ? .015 : .01) * activeCount;
    for (const u of team) {
      const mine = step >= 4 && members.includes(u) ? each * 1.5 : each;
      f.growHp(u, u.maxHp * mine);
      f.buff(u, { amp: mine });
    }
  } },
  Arcanist: { name: '비전 마법사', at: [2, 4, 6], apply({ step, members, team, f }) {
    const [all, own] = { 2: [.12, .25], 4: [.18, .50], 6: [.35, .80] }[step];
    for (const u of team) f.buff(u, { ap: members.includes(u) ? own : all });
  } },
  Encore: { name: '앙코르', at: [2, 4], apply({ step, members }) { for (const u of members) u.encore = step >= 4 ? .50 : .25; } },
  Choreographer: { name: '안무가', at: [2, 3, 4, 5], apply({ step, members, team, f }) {
    const [shield, amp] = { 2: [150, .06], 3: [225, .09], 4: [375, .13], 5: [550, .18] }[step];
    for (const u of team) {
      const times = members.includes(u) ? 2 : 1, inFrontRows = u.side === 0 ? u.r <= 5 : u.r >= 2;
      if (inFrontRows) f.shield(u, shield * times, 60); else f.buff(u, { amp: amp * times });
    }
  } },
  KDA: { name: 'K/DA', at: [3, 5], countStars: true, apply({ step, members, f }) {
    for (const u of members) { u.maxMana *= .92; if (step >= 5) f.shield(u, u.maxHp * .12, 8); }
  } },
  Juggernaut: { name: '전쟁기계', at: [2, 4, 6], apply({ step, members }) {
    const range = { 2: [.18, .25], 4: [.28, .35], 6: [.35, .48] }[step];
    for (const u of members) u.drByMissingHp = range;
  } },
  Swiftstriker: { name: '신속타격대', at: [2, 3, 4, 5], apply({ step, members, team, f }) {
    const each = { 2: .05, 3: .08, 4: .15, 5: .22 }[step];
    for (const u of team) f.buff(u, { as: .10 });
    let stacks = 0;
    f.everySecond(sec => {
      if (sec % 2 || stacks >= 5) return;
      stacks++;
      for (const u of members) f.buff(u, { as: each });
    });
  } },
  Heartsteel: { name: 'HEARTSTEEL', at: [1], apply({ members, team, f }) {
    if (members.some(u => u.key === 'KSante')) for (const u of team) f.buff(u, { armor: 8, mr: 8 });
    if (members.some(u => u.key === 'Alune')) for (const u of team) f.buff(u, { ap: .07 });
  } },
};

export function activeTraits(units, defs) {
  const out = [];
  for (const [key, trait] of Object.entries(TRAITS)) {
    const members = units.filter(u => defs[u.key].traits.includes(key));
    const count = trait.countStars ? members.reduce((s, u) => s + u.star, 0) : new Set(members.map(u => u.key)).size;
    const step = stepOf(count, trait.at);
    if (step) out.push({ key, name: trait.name, count, step, members });
  }
  return out;
}
