// 롤체지지 19.2 아이템 값. stats는 기본 능력치, 나머지는 효과.
// ad, ap, as, crit, amp, vamp, dr은 비율(0.35 = 35%), hp, armor, mr, regen은 그대로 더한다.
export const ITEMS = {
  IronWill: { name: '가고일 돌갑옷', kind: '탱커', stats: { hp: 100, armor: 25, mr: 25 },
    perAttacker: 10 },
  WarmogsArmor: { name: '워모그의 갑옷', kind: '탱커', stats: { hp: 550, hpPct: .18 } },
  Crownguard: { name: '크라운가드', kind: '탱커', stats: { hp: 150, ap: .10, armor: 20, healBoost: .20 },
    start(u, f) { f.shield(u, u.maxHp * .20, 8); } },
  Fimbulwinter: { name: '수호자의 맹세', kind: '탱커', stats: { armor: 25, mr: 25, regen: 1, startMana: 20 },
    below: { at: .40, run(u, f) { f.gainMana(u, 15); f.shield(u, u.maxHp * .20, 4); } } },
  Redemption: { name: '정령의 형상', kind: '탱커', stats: { hp: 300, dr: .10, regen: 2 },
    second(u, f) { f.heal(u, (u.maxHp - u.hp) * .02); } },
  SteraksGage: { name: '스테락의 도전', kind: '탱커', stats: { hp: 300, ad: .45 },
    below: { at: .60, run(u, f) { f.shield(u, u.maxHp * .40, 4, true); } } },
  Evenshroud: { name: '저녁갑주', kind: '탱커', stats: { mr: 20, hp: 250 },
    start(u, f) { f.buff(u, { armor: 15, mr: 15 }, 15); },
    second(u, f) { for (const e of f.enemiesWithin(u, u, 2)) f.mark(e, 'sunder', 1.2); } },
  SunfireCape: { name: '태양불꽃 망토', kind: '탱커', stats: { hp: 150, armor: 20, hpPct: .08 },
    second(u, f, sec) {
      if (sec % 2) return;
      const e = f.enemiesWithin(u, u, 2).sort((a, b) => a.until.burn - b.until.burn)[0];
      if (e) f.burn(u, e, 10);
    } },
  SpearofShojin: { name: '쇼진의 창', kind: '마나', stats: { ad: .18, ap: .18, regen: 1 },
    attack(u, t, f) { f.gainMana(u, 5); } },
  BlueSentinel: { name: '푸른 파수꾼', kind: '마나', stats: { ad: .15, ap: .15, regen: 6, startMana: 10 } },
  AdaptiveHelm: { name: '적응형 투구', kind: '마나', stats: { mr: 20, regen: 3, manaMul: .15 },
    start(u, f) { f.buff(u, u.role.front ? { armor: 35, mr: 35 } : { ad: .10, ap: .10 }); } },
  ArcaneGauntlet: { name: '보석 건틀릿', kind: '주문력', stats: { ap: .35, crit: .35, precise: 1 } },
  Guardbreaker: { name: '타격대의 철퇴', kind: '주문력', stats: { hp: 150, as: .10, crit: .20, amp: .10 },
    crit(u, f) { if (u.maceStacks < 4) { u.maceStacks++; f.buff(u, { amp: .05 }, 5, () => u.maceStacks--); } } },
  RabadonsDeathcap: { name: '라바돈의 죽음모자', kind: '주문력', stats: { ap: .60, apMul: .15 } },
  LudensEcho: { name: '대천사의 지팡이', kind: '주문력', stats: { ap: .30, regen: 1 },
    second(u, f, sec) { if (sec % 5 === 0) f.buff(u, { ap: .20 }); } },
  VoidStaff: { name: '공허의 지팡이', kind: '주문력', stats: { ap: .35, as: .15, regen: 1 },
    hit(u, t, f) { f.mark(t, 'shred', 5); } },
  Morellonomicon: { name: '모렐로노미콘', kind: '주문력', stats: { hp: 150, ap: .20, regen: 1 },
    hit(u, t, f) { f.burn(u, t, 10); } },
  InfinityEdge: { name: '무한의 대검', kind: '공격력', stats: { ad: .35, crit: .35, precise: 1 } },
  LastWhisper: { name: '최후의 속삭임', kind: '공격력', stats: { ad: .15, as: .20, crit: .20 },
    hit(u, t, f) { f.mark(t, 'sunder', 3); } },
  LordsEdge: { name: '죽음의 검', kind: '공격력', stats: { ad: .60, adMul: .15 } },
  GiantSlayer: { name: '거인 학살자', kind: '공격력', stats: { ad: .15, ap: .15, as: .15, amp: .15, tankAmp: .15 } },
  GuinsoosRageblade: { name: '구인수의 격노검', kind: '공격력', stats: { ap: .10, as: .10 },
    second(u, f) { f.buff(u, { as: .07 }); } },
  RunaansHurricane: { name: '크라켄의 분노', kind: '공격력', stats: { ad: .10, mr: 20, as: .10 },
    attack(u, t, f) {
      if (u.krakenStacks >= 15) return;
      f.buff(u, { ad: .035 });
      if (++u.krakenStacks === 15) f.buff(u, { as: .15 });
    } },
  Bloodthirster: { name: '피바라기', kind: '전사', stats: { ad: .15, ap: .15, mr: 20, vamp: .20 },
    below: { at: .50, run(u, f) { f.shield(u, u.maxHp * .25, 60); f.buff(u, { vamp: .15 }); } } },
  TitansResolve: { name: '거인의 결의', kind: '전사', stats: { armor: 20, as: .10 },
    attack(u, t, f) { addTitanStack(u, f); }, struck(u, f) { addTitanStack(u, f); } },
  HandofJustice: { name: '정의의 손길', kind: '전사', stats: { crit: .20, regen: 1, ad: .18, ap: .18, vamp: .12 },
    start(u, f) { f.buff(u, { ad: .18, ap: .18 }); },
    below: { at: .50, run(u, f) { f.buff(u, { ad: -.18, ap: -.18, vamp: .12 }); } } },
  GuardianAngel: { name: '밤의 끝자락', kind: '전사', stats: { ad: .10, ap: .10, armor: 20, as: .15 },
    below: { at: .40, run(u, f) { f.hide(u, 1); f.heal(u, (u.maxHp - u.hp) * .15); } } },
};

function addTitanStack(u, f) {
  if (u.titanStacks >= 25) return;
  f.buff(u, { ad: .02, ap: .02 });
  if (++u.titanStacks === 25) f.growHp(u, u.maxHp * .15);
}
