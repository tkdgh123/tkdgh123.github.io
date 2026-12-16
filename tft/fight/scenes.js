// data/scenes.json의 장면 하나에서 고른 변형을 적용해 양 팀 목록을 만든다.
export function buildTeams(scene, variant = {}) {
  const me = scene.me.map(u => {
    const swapped = variant.swap?.[u.key] ? { ...u, items: [], ...variant.swap[u.key] } : u;
    return { ...swapped, ...variant.me?.[u.key] };
  });
  const foe = scene.foe.map(u => ({ ...u, ...variant.foe?.[u.key] }));
  return { teams: [me, foe].map(t => t.map(u => ({ ...u, items: [...u.items] }))), patch: variant.patch || scene.patch };
}
