// 싸움 계산. 화면과 떨어져 있어서 node에서도 그대로 돈다.
import { distance, neighbors, firstStep, cellId, slotToCell } from './hex.js';
import { ITEMS } from './items.js';
import { SKILLS } from './skills.js';
import { TRAITS, activeTraits } from './traits.js';

export const RULES = {
  ticksPerSec: 30,
  maxSec: 45,
  snapshotTicks: 3,
  critChance: .25,
  critMult: 1.4,
  shred: .30,
  burnPerSec: .01,
  wound: .33,
  weaken: .10,
  // 아래는 세트 19 확정값을 못 찾아 정한 값
  overtimeSec: 30, overtimeDamage: 2, overtimeAttackSpeed: 2, overtimeHeal: .34,
  moveSecPerHex: .33,
  castSec: .5,
  manaLockSec: 1,
  projectileSecPerHex: .05,
  tankManaBefore: .01, tankManaAfter: .03, tankManaCap: 42.5,
};

const ROLES = {
  Tank: { front: true, attackMana: 5 },
  Fighter: { front: true, attackMana: 10 },
  Reaper: { front: true, attackMana: 10 },
  Carry: { attackMana: 10 },
  Caster: { attackMana: 7, regen: 2 },
  Specialist: { attackMana: 0 },
};
const roleOf = name => ROLES[Object.keys(ROLES).find(k => name.endsWith(k))];

export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function makeUnit(spec, side, id, def) {
  const i = spec.star - 1, skill = SKILLS[spec.key], items = (spec.items || []).filter(Boolean).map(k => ITEMS[k]);
  const m = { ad: 0, ap: 0, as: 0, crit: 0, amp: 0, vamp: 0, dr: 0, armor: 0, mr: 0, regen: 0, precise: 0,
    healBoost: 0, manaMul: 0, adMul: 0, apMul: 0, tankAmp: 0, startMana: 0, hp: 0, hpPct: 0 };
  for (const it of items) for (const [k, v] of Object.entries(it.stats)) m[k] += v;
  const maxHp = (def.hp[i] + m.hp) * (1 + m.hpPct);
  const u = {
    id, key: spec.key, name: def.name, side, star: spec.star, role: roleOf(def.role), isTank: def.role.endsWith('Tank'),
    ...slotToCell(spec.slot, side), range: def.range, maxHp, hp: maxHp, maxMana: def.mana[1], mana: def.mana[0] + m.startMana,
    m, items, skill, shields: [], alive: true, target: null, attackIn: 0,
    until: { stun: 0, charm: 0, burn: 0, shred: 0, sunder: 0, weaken: 0, hidden: 0, cast: 0, manaLock: 0, move: 0 },
    casts: 0, dealt: 0, taken: 0, soaked: 0, firstCast: null, diedAt: null, fired: new Set(),
    maceStacks: 0, krakenStacks: 0, titanStacks: 0,
  };
  u.ap = () => (1 + m.ap) * (1 + m.apMul);
  u.adBonus = () => (1 + m.ad + m.as * (skill.attackSpeedToAd || 0)) * (1 + m.adMul);
  u.attackDamage = () => def.ad[i] * u.adBonus();
  u.attackSpeed = () => def.as * (skill.attackSpeedToAd ? 1 : 1 + m.as);
  return u;
}

export class Fight {
  // setup: [내 기물 목록, 상대 기물 목록]. 기물 하나는 { key, star, slot, items }
  constructor(setup, defs, { seed = 1, patch = '19.2', record = false } = {}) {
    Object.assign(this, { defs, patch, t: 0, timers: [], secondHooks: [], deathHooks: [], charmWeakens: [0, 0], events: [] });
    this.random = seededRandom(seed);
    this.frames = record ? [] : null;
    this.units = setup.flatMap((team, side) => team.map((s, n) => makeUnit(s, side, side * 20 + n, defs[s.key])));
    this.traits = [0, 1].map(side => {
      const team = this.units.filter(u => u.side === side), active = activeTraits(team, defs);
      for (const a of active) TRAITS[a.key].apply({ ...a, team, f: this, activeCount: active.length });
      return active;
    });
    for (const u of this.units) {
      for (const it of u.items) it.start?.(u, this);
      u.skill.start?.(u, this);
    }
    // 같은 순간에 움직이는 순서가 한쪽에 유리하지 않게 섞는다.
    this.order = this.units.map(u => [this.random(), u]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  }

  // 찾기
  gap(a, b) { return distance(a, b); }
  foesOf(u) { return this.units.filter(x => x.side !== u.side && x.alive); }
  get overtime() { return this.t >= RULES.overtimeSec; }
  canHit(t) { return !!t?.alive && t.until.hidden <= this.t; }
  nearest(u, n) {
    return this.foesOf(u).filter(e => this.canHit(e)).map(e => [distance(u, e) + this.random() * .01, e])
      .sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
  }
  enemiesWithin(u, center, hexes) { return this.foesOf(u).filter(e => distance(center, e) <= hexes); }
  alliesWithin(u, hexes) {
    return this.units.filter(a => a.side === u.side && a.alive && a !== u && distance(u, a) <= hexes)
      .sort((a, b) => distance(u, a) - distance(u, b));
  }
  // u에서 t를 지나 뒤로 3칸까지, 좌우 한 칸 안에 선 적
  behind(u, t) {
    const x = cell => cell.c + (cell.r & 1) / 2, dx = x(t) - x(u), dr = t.r - u.r, far = distance(u, t);
    return this.foesOf(u).filter(e => {
      if (e === t || distance(t, e) > 3 || distance(u, e) <= far) return false;
      const off = Math.abs(dx * (e.r - u.r) - dr * (x(e) - x(u))) / Math.hypot(dx, dr);
      return off < .7;
    });
  }

  // 걸기
  after(sec, run) { this.timers.push({ at: this.t + sec, run }); }
  everySecond(run) { this.secondHooks.push(run); }
  onDeath(run) { this.deathHooks.push(run); }
  note(u, text) { this.events.push({ t: this.t, type: 'note', src: u.id, text }); }
  buff(u, change, sec, ended) {
    for (const k in change) u.m[k] += change[k];
    if (sec) this.after(sec, () => { for (const k in change) u.m[k] -= change[k]; ended?.(); });
  }
  growHp(u, amount) { u.maxHp += amount; u.hp += amount; }
  mark(u, kind, sec) { u.until[kind] = Math.max(u.until[kind], this.t + sec); }
  burn(src, u, sec) { this.mark(u, 'burn', sec); u.burnedBy = src; }
  hide(u, sec) { this.mark(u, 'hidden', sec); }
  stun(u, sec) { if (u.alive) this.mark(u, 'stun', sec); }
  shield(u, amount, sec, decays) {
    const left = amount * (1 + u.m.healBoost) * (this.overtime ? RULES.overtimeHeal : 1);
    u.shields.push({ left, until: this.t + sec, drain: decays ? left / sec / RULES.ticksPerSec : 0 });
  }
  heal(u, amount) {
    if (!u.alive || amount <= 0) return;
    const wounded = u.until.burn > this.t ? 1 - RULES.wound : 1, late = this.overtime ? RULES.overtimeHeal : 1;
    const got = Math.min(u.maxHp - u.hp, amount * (1 + u.m.healBoost) * wounded * late);
    u.hp += got;
    u.soaked += got;
  }
  gainMana(u, amount) {
    if (u.until.manaLock <= this.t && u.skill.cast) u.mana += amount * (1 + u.m.manaMul);
  }
  jumpNextTo(u, t) {
    const to = neighbors(t, u.side).filter(n => !this.units.some(x => x.alive && x !== u && x.c === n.c && x.r === n.r))
      .sort((a, b) => distance(u, a) - distance(u, b))[0];
    if (to) { u.c = to.c; u.r = to.r; }
  }

  resist(t, physical) {
    const attackers = t.items.some(i => i.perAttacker) ? this.units.filter(x => x.alive && x.target === t).length : 0;
    let value = this.defs[t.key][physical ? 'armor' : 'mr'] + (physical ? t.m.armor : t.m.mr);
    for (const it of t.items) value += (it.perAttacker || 0) * attackers;
    if (t.until[physical ? 'sunder' : 'shred'] > this.t) value *= 1 - RULES.shred;
    return Math.max(0, value);
  }

  // 피해 한 번. 돌려주는 값은 방어력과 감소를 거친 뒤의 피해.
  hurt(src, t, raw, type, { attack = false, skill = false, noCrit = false } = {}) {
    if (!t.alive || raw <= 0) return 0;
    let dmg = raw, crit = false;
    if (!noCrit && (attack || (skill && src.m.precise))) {
      crit = this.random() < RULES.critChance + src.m.crit;
      if (crit) dmg *= RULES.critMult + .10 * Math.max(0, src.m.precise - 1);
    }
    dmg *= 1 + src.m.amp + (t.isTank ? src.m.tankAmp : 0) + (src.skill.ampAgainst?.(src, t) || 0);
    if (src.until.weaken > this.t) dmg *= 1 - RULES.weaken;
    if (src.until.charm > this.t) dmg *= 1 - this.charmWeakens[t.side];
    if (this.overtime) dmg *= RULES.overtimeDamage;
    const before = dmg;
    if (type !== 'true') {
      dmg *= 100 / (100 + this.resist(t, type === 'physical'));
      let dr = t.m.dr;
      if (t.drByMissingHp) dr += t.drByMissingHp[0] + (t.drByMissingHp[1] - t.drByMissingHp[0]) * (1 - t.hp / t.maxHp);
      dmg *= 1 - Math.min(.9, dr);
      if (t.skill.flatBlock) dmg = Math.max(0, dmg - t.skill.flatBlock(t));
    }
    const dealt = dmg;
    for (const s of t.shields) { const eaten = Math.min(s.left, dmg); s.left -= eaten; dmg -= eaten; t.soaked += eaten; }
    t.hp -= dmg;
    t.taken += dealt;
    src.dealt += dealt;
    if (t.isTank) this.gainMana(t, Math.min(RULES.tankManaCap, before * RULES.tankManaBefore + dealt * RULES.tankManaAfter));
    if (src.m.vamp > 0) this.heal(src, dealt * src.m.vamp);
    if (attack || skill) {
      for (const it of src.items) { it.hit?.(src, t, this); if (crit) it.crit?.(src, this); }
      for (const it of t.items) it.struck?.(t, this);
      if (this.frames) this.events.push({ t: this.t, type: skill ? 'skill' : 'hit', src: src.id, tgt: t.id, amount: dealt, magic: type === 'magic', crit });
    }
    this.checkHealth(t);
    return dealt;
  }

  checkHealth(u) {
    for (const holder of [...u.items, u.skill]) {
      const b = holder.below;
      if (b && u.hp > 0 && u.hp <= u.maxHp * b.at && !u.fired.has(b)) { u.fired.add(b); b.run(u, this); }
    }
    if (u.hp > 0 || !u.alive) return;
    u.alive = false;
    u.hp = 0;
    u.diedAt = this.t;
    this.events.push({ t: this.t, type: 'death', src: u.id });
    for (const run of this.deathHooks) run(u);
  }

  tick() {
    const before = Math.floor(this.t + 1e-6);
    this.t += 1 / RULES.ticksPerSec;
    const due = this.timers.filter(x => x.at <= this.t + 1e-6);
    if (due.length) {
      this.timers = this.timers.filter(x => x.at > this.t + 1e-6);
      for (const x of due) x.run();
    }
    const sec = Math.floor(this.t + 1e-6);
    if (sec > before) this.second(sec);
    for (const u of this.order) if (u.alive) this.act(u);
  }

  second(sec) {
    for (const run of this.secondHooks) run(sec);
    for (const u of this.order) {
      if (!u.alive) continue;
      const regen = (u.role.regen || 0) + u.m.regen;
      if (regen) this.gainMana(u, regen);
      for (const it of u.items) it.second?.(u, this, sec);
      u.skill.second?.(u, this, sec);
      if (u.until.burn > this.t) this.hurt(u.burnedBy, u, u.maxHp * RULES.burnPerSec, 'true');
    }
  }

  act(u) {
    u.attackIn -= 1 / RULES.ticksPerSec;
    for (const s of u.shields) s.left = Math.max(0, s.left - s.drain);
    u.shields = u.shields.filter(s => s.until > this.t && s.left > 0);
    if (Math.max(u.until.stun, u.until.cast, u.until.move) > this.t) return;
    if (!this.canHit(u.target) || distance(u, u.target) > u.range) u.target = this.nearest(u, 1)[0] || null;
    if (!u.target) return;
    if (distance(u, u.target) <= u.range) {
      if (u.skill.cast && u.mana >= u.maxMana) this.cast(u);
      else if (u.attackIn <= 0) this.attack(u);
      return;
    }
    const taken = new Set(this.units.filter(x => x.alive && x !== u).map(x => cellId(x.c, x.r)));
    const step = firstStep({ c: u.c, r: u.r }, u.target, u.range, taken, u.side);
    if (step) { u.c = step.c; u.r = step.r; this.mark(u, 'move', RULES.moveSecPerHex); }
  }

  attack(u) {
    const t = u.target;
    u.attackIn = 1 / (u.attackSpeed() * (this.overtime ? RULES.overtimeAttackSpeed : 1));
    const land = () => {
      if (!t.alive) return;
      if (u.skill.attack) u.skill.attack(u, t, this);
      else this.hurt(u, t, u.attackDamage(), 'physical', { attack: true });
    };
    if (u.range > 1) this.after(distance(u, t) * RULES.projectileSecPerHex, land); else land();
    this.gainMana(u, u.role.attackMana);
    for (const it of u.items) it.attack?.(u, t, this);
  }

  cast(u) {
    const t = u.skill.pick?.(u, this) || u.target, sec = u.skill.castSec || RULES.castSec;
    u.mana = 0;
    u.casts++;
    u.firstCast ??= this.t;
    this.mark(u, 'cast', sec);
    this.mark(u, 'manaLock', sec + RULES.manaLockSec);
    this.events.push({ t: this.t, type: 'cast', src: u.id, tgt: t.id, n: u.casts });
    u.skill.cast(u, t, this);
    if (u.growOnFirstCast) { this.growHp(u, u.maxHp * u.growOnFirstCast); u.growOnFirstCast = 0; }
  }

  snapshot() {
    this.frames.push(this.units.map(u => ({
      c: u.c, r: u.r, hp: u.hp, maxHp: u.maxHp, shield: u.shields.reduce((s, x) => s + x.left, 0),
      mana: u.mana, maxMana: u.maxMana, alive: u.alive, target: u.target?.id ?? null,
      stun: u.until.stun > this.t, charm: u.until.charm > this.t, cast: u.until.cast > this.t, dealt: u.dealt, taken: u.taken,
    })));
  }

  run() {
    this.winner = -1;
    for (let n = 0; n <= RULES.maxSec * RULES.ticksPerSec; n++) {
      if (this.frames && n % RULES.snapshotTicks === 0) this.snapshot();
      const alive = [0, 1].map(side => this.units.some(u => u.side === side && u.alive));
      if (!alive[0] || !alive[1]) { this.winner = alive[0] ? 0 : alive[1] ? 1 : -1; break; }
      this.tick();
    }
    if (this.frames) this.snapshot();
    return this;
  }
}

// 같은 판을 씨앗만 바꿔 여러 번. 45초 안에 안 끝난 판은 비긴 판으로 센다.
export function runMany(setup, defs, count, { seed = 1, patch } = {}) {
  let win = 0, draw = 0, sec = 0;
  const mean = new Map();
  for (let i = 0; i < count; i++) {
    const f = new Fight(setup, defs, { patch, seed: seed + i * 7919 }).run();
    if (f.winner === 0) win++; else if (f.winner < 0) draw++;
    sec += f.t / count;
    for (const u of f.units) {
      const a = mean.get(u.id) || { casts: 0, dealt: 0, lived: 0 };
      a.casts += u.casts / count;
      a.dealt += u.dealt / count;
      a.lived += (u.diedAt ?? f.t) / count;
      mean.set(u.id, a);
    }
  }
  return { win, draw, count, sec, units: mean };
}
