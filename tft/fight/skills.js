// 기물마다 스킬 하나. 수치는 롤체지지 19.2의 [1성, 2성, 3성].
const at = (u, triple) => triple[u.star - 1];
const ap = (u, triple) => at(u, triple) * u.ap();
const ad = (u, triple) => at(u, triple) * u.adBonus();
const aliveOrNearest = (u, t, f) => f.canHit(t) ? t : f.nearest(u, 1)[0];

// 19.2에서 바뀐 값은 두 벌을 두고 싸움의 patch로 고른다.
export const PATCHED = {
  jaxLaser: { '19.1c': [50, 75, 115], '19.2': [42, 63, 100] },
  seraphine: { '19.1c': [550, 825, 1160], '19.2': [520, 780, 1150] },
  lillia: { '19.1c': [305, 375, 575], '19.2': [330, 400, 600] },
  ksante: { '19.1c': [550, 650, 800], '19.2': [600, 700, 850] },
  thresh: { '19.1c': [320, 440, 1500], '19.2': [340, 475, 1500] },
};
const patched = (f, name) => PATCHED[name][f.patch];

// 설명에 숫자가 안 적혀 있어 정한 값
export const ASSUMED = { jaxAttackSpeedPerCast: .20 };

export const SKILLS = {
  Jax: {
    cast(u, t, f) {
      const dealt = f.hurt(u, t, ap(u, [200, 300, 480]), 'magic', { skill: true });
      f.heal(u, dealt * .20);
      f.buff(u, { as: ASSUMED.jaxAttackSpeedPerCast });
      if (u.edm) for (const e of f.nearest(u, 2)) f.hurt(u, e, ap(u, patched(f, 'jaxLaser')), 'magic', { skill: true });
    },
  },
  Seraphine: {
    castSec: 2.5,
    cast(u, t, f) {
      const waves = 10, total = ap(u, patched(f, 'seraphine'));
      for (let i = 0; i < waves; i++) f.after(i * .25, () => {
        const target = aliveOrNearest(u, t, f);
        if (u.alive && target) f.hurt(u, target, total / waves, 'magic', { skill: true });
      });
      const threeStars = f.units.filter(x => x.side === u.side && x.star === 3).length;
      if (threeStars >= 1) for (const e of f.enemiesWithin(u, t, 2)) if (e !== t) f.hurt(u, e, ap(u, [20, 30, 45]), 'magic', { skill: true });
      if (threeStars >= 4) f.after(2.5, () => {
        if (u.alive) for (const e of f.foesOf(u)) f.hurt(u, e, ap(u, [45, 68, 100]), 'magic', { skill: true });
      });
    },
  },
  Nasus: {
    cast(u, t, f) {
      for (let s = 1; s <= 5; s++) f.after(s, () => {
        if (!u.alive) return;
        f.heal(u, ap(u, [100, 130, 225]));
        for (const a of f.alliesWithin(u, 2)) f.heal(a, ap(u, [20, 30, 50]));
        for (const e of f.enemiesWithin(u, u, 2)) {
          f.hurt(u, e, ap(u, [30, 45, 70]), 'magic', { skill: true });
          if (e.maxHp < u.maxHp) f.mark(e, 'charm', 1.1);
        }
      });
    },
  },
  Leona: {
    cast(u, t, f) {
      f.shield(u, ap(u, [625, 775, 1500]), 4);
      for (let i = 0; i < 7; i++) f.after(i * .1, () => {
        const near = f.enemiesWithin(u, u, 2), e = near[i % near.length];
        if (!e) return;
        f.hurt(u, e, ap(u, [50, 75, 1500]), 'magic', { skill: true });
        f.buff(e, { mr: -4 });
      });
    },
  },
  KSante: {
    cast(u, t, f) {
      f.shield(u, ap(u, patched(f, 'ksante')), 4);
      f.stun(t, 1.25);
      f.hurt(u, t, ad(u, [150, 225, 360]), 'physical', { skill: true });
      for (const e of f.enemiesWithin(u, u, 1)) e.target = u;
    },
  },
  Lillia: {
    cast(u, t, f) {
      f.heal(u, ap(u, patched(f, 'lillia')));
      for (const e of f.enemiesWithin(u, t, 1)) {
        f.hurt(u, e, ap(u, [120, 180, 270]), 'magic', { skill: true });
        f.mark(e, 'weaken', 5);
      }
    },
  },
  Kennen: {
    flatBlock: u => 7 + ap(u, [6, 9, 14]),
    second(u, f) { for (const e of f.enemiesWithin(u, u, 1)) f.hurt(u, e, ap(u, [12, 18, 30]), 'magic', { skill: true }); },
  },
  Vi: {
    castSec: 1.5,
    cast(u, t, f) {
      f.shield(u, ap(u, [300, 400, 2500]), 2);
      for (const a of f.alliesWithin(u, 2).slice(0, 2)) f.shield(a, ap(u, [125, 165, 215]), 2);
      const punches = u.edm ? 6 : 5;
      for (let i = 0; i < punches; i++) f.after(i * 1.5 / punches, () => {
        const target = aliveOrNearest(u, t, f);
        if (!u.alive || !target) return;
        let dealt = f.hurt(u, target, ad(u, [130, 200, 8000]), 'physical', { skill: true });
        for (const e of f.enemiesWithin(u, u, 2)) if (e !== target) dealt += f.hurt(u, e, ad(u, [35, 55, 500]), 'physical', { skill: true });
        if (u.edm) f.heal(u, dealt * .15);
      });
    },
  },
  Jhin: {
    attackSpeedToAd: .8,
    attack(u, t, f) {
      u.shot = (u.shot || 0) + 1;
      const inSequence = (u.shot - 1) % 4 + 1, lastSequence = u.shot > 12, fourth = inSequence === 4;
      if (u.shot === 13) u.range = 99;
      const violins = lastSequence ? 3 : inSequence;
      const main = fourth ? ad(u, [80, 120, 744]) + ap(u, [14, 21, 104]) : u.attackDamage();
      const hits = lastSequence ? [t, ...f.behind(u, t)] : [t];
      hits.forEach((e, i) => {
        const left = .4 ** i;
        f.hurt(u, e, main * left, 'physical', { attack: true });
        f.hurt(u, e, violins * ad(u, [25, 38, 124]) * left, 'physical', { attack: true });
        f.mark(e, 'charm', 4);
      });
      if (fourth) f.note(u, `${u.shot / 4}번째 강화 공격`);
    },
  },
  Thresh: {
    second(u, f, sec) {
      if (sec % 6) return;
      const far = f.foesOf(u).filter(e => e.until.charm <= f.t).sort((a, b) => f.gap(u, b) - f.gap(u, a))[0];
      if (far) f.mark(far, 'charm', 12);
    },
    cast(u, t, f) {
      f.heal(u, ap(u, patched(f, 'thresh')));
      f.buff(u, { dr: .15 }, 3);
      const held = f.nearest(u, 3), part = ap(u, [50, 75, 1000]) / 3;
      for (let s = 1; s <= 3; s++) f.after(s, () => {
        for (const e of held) if (u.alive && e.alive) {
          e.maxHp -= part;
          e.hp = Math.min(e.hp, e.maxHp);
          f.growHp(u, part);
        }
      });
    },
  },
  Galio: {
    cast(u, t, f) {
      f.shield(u, u.maxHp * .10 + ap(u, [300, 350, 550]), 4);
      const top = f.foesOf(u).sort((a, b) => b.dealt - a.dealt)[0];
      if (!top) return;
      f.hurt(u, top, ap(u, [120, 180, 300]), 'magic', { skill: true });
      f.stun(top, 1);
    },
  },
  Vladimir: {
    start(u, f) { f.buff(u, { vamp: at(u, [.30, .30, 1]) }); },
    second(u, f) {
      for (const e of f.foesOf(u)) if (['burn', 'shred', 'sunder', 'weaken'].some(k => e.until[k] > f.t)) f.mark(e, 'charm', 1.1);
    },
    cast(u, t, f) {
      for (const e of f.nearest(u, 3)) { f.hurt(u, e, ap(u, [110, 165, 1500]), 'magic', { skill: true }); f.mark(e, 'charm', 3); }
      if (u.casts % at(u, [5, 5, 1])) return;
      f.note(u, '샹들리에');
      for (const e of f.foesOf(u)) {
        const keep = Math.max(.1, 1 - .1 * f.gap(e, { c: 3, r: 3 }));
        f.hurt(u, e, ap(u, [400, 640, 9999]) * keep, 'magic', { skill: true });
      }
    },
  },
  Lucian: {
    cast(u, t, f) {
      const shot = ad(u, [90, 135, 205]) + ap(u, [8, 12, 18]);
      const powers = u.encore ? [1, 1, u.encore] : [1, 1];
      powers.forEach((power, i) => f.after(i * .15, () => {
        const e = aliveOrNearest(u, t, f);
        if (e) f.hurt(u, e, shot * power, 'physical', { skill: true });
      }));
    },
  },
  Mel: {
    cast(u, t, f) {
      const targets = f.nearest(u, 3), each = Math.floor(at(u, [30, 30, 60]) / Math.max(1, targets.length));
      for (const e of targets) {
        let sum = 0;
        for (let i = 0; i < each; i++) sum += ap(u, [19, 29, 200]) * (1 + .05 * Math.floor(i / 3));
        f.hurt(u, e, sum, 'magic', { skill: true });
      }
    },
  },
  Ahri: {
    start(u) { u.fires = 6; u.flow = false; },
    cast(u, t, f) {
      const each = ap(u, [27, 40, 400]);
      if (u.flow) {
        f.hurt(u, t, ap(u, [235, 350, 2000]), 'magic', { skill: true });
        const around = f.enemiesWithin(u, t, 2);
        for (const e of around) f.hurt(u, e, each * u.fires / around.length, 'magic', { skill: true });
      } else {
        f.hurt(u, t, each * u.fires, 'magic', { skill: true });
      }
      u.flow = !u.flow;
      u.fires = Math.min(14, u.fires + at(u, [2, 2, 4]));
    },
  },
  Locke: {
    start(u) { u.marks = new Map(); },
    ampAgainst: (u, t) => .15 * (u.marks.get(t.id) || 0),
    attack(u, t, f) {
      f.hurt(u, t, u.attackDamage(), 'physical', { attack: true });
      f.hurt(u, t, ap(u, [50, 75, 500]), 'magic', { attack: true, noCrit: true });
    },
    pick(u, f) { return f.enemiesWithin(u, u, 4).filter(e => f.canHit(e)).sort((a, b) => f.gap(u, b) - f.gap(u, a))[0]; },
    cast(u, t, f) {
      f.hurt(u, t, 3 * ap(u, [15, 22, 400]), 'magic', { skill: true });
      u.marks.set(t.id, (u.marks.get(t.id) || 0) + 3);
      f.jumpNextTo(u, t);
      f.hurt(u, t, ap(u, [125, 185, 2500]), 'magic', { skill: true });
      u.target = t;
      f.note(u, `${t.name} 옆으로 순간이동`);
    },
  },
  Garen: {
    below: { at: .35, run(u, f) { f.shield(u, u.soaked * .40, 4); f.note(u, '신스웨이브 보호막'); } },
    cast(u, t, f) {
      f.heal(u, u.maxHp * .12 + ap(u, [375, 435, 1500]));
      for (const e of [t, ...f.behind(u, t)]) { f.hurt(u, e, ad(u, [70, 105, 1500]), 'physical', { skill: true }); f.mark(e, 'weaken', 4); }
    },
  },
  Zac: {
    castSec: 2,
    cast(u, t, f) {
      f.buff(u, { dr: at(u, [.15, .15, .50]) }, 2);
      f.heal(u, u.maxHp * .12 + ap(u, [475, 525, 1500]));
      f.after(2, () => {
        const target = aliveOrNearest(u, t, f);
        if (!u.alive || !target) return;
        f.jumpNextTo(u, target);
        for (const e of f.enemiesWithin(u, target, 1)) { f.hurt(u, e, ap(u, [250, 375, 3500]), 'magic', { skill: true }); f.stun(e, .5); }
      });
    },
  },
};
