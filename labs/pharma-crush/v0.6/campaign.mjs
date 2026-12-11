// Keep v0.4.2's objectives, move budgets, unlock order, and save keys.
export const stages = [
  { id: 'artery', name: 'Artery Relay', icon: '01', moves: 22,
    classes: ['ace-inhibitors', 'arb', 'dhp-ccb'],
    goals: [
      { label: 'Reduce angiotensin II formation', ids: ['ace-inhibitors'], need: 6 },
      { label: 'Block AT1 receptors', ids: ['arb'], need: 6 },
      { label: 'Reduce calcium entry in arteries', ids: ['dhp-ccb'], need: 6 }
    ] },
  { id: 'heart', name: 'Heart Circuit', icon: '02', moves: 24,
    classes: ['beta-blockers', 'ace-inhibitors', 'arb', 'dhp-ccb'],
    goals: [
      { label: 'Beta receptor blockade', ids: ['beta-blockers'], need: 9 },
      { label: 'Vascular relaxation', ids: ['ace-inhibitors', 'arb', 'dhp-ccb'], need: 12 }
    ] },
  { id: 'boss', name: 'Circulation Challenge', icon: '03', moves: 30,
    classes: ['beta-blockers', 'ace-inhibitors', 'arb', 'dhp-ccb', 'statins'],
    goals: [
      { label: 'Beta receptor blockade', ids: ['beta-blockers'], need: 6 },
      { label: 'Vascular relaxation', ids: ['ace-inhibitors', 'arb', 'dhp-ccb'], need: 12 },
      { label: 'Reduce cholesterol synthesis', ids: ['statins'], need: 6 }
    ] }
];
export const saveKeys = Object.freeze({
  unlocked: 'pharma-crush-campaign-unlocked',
  stars: i => 'pharma-crush-campaign-stars-' + i,
  best: (i, mode) => 'pharma-crush-campaign-best-' + i + '-' + mode,
  total: 'pharma-crush-total',
  large: 'pharma-crush-large-text',
  motion: 'pharma-crush-reduced-motion',
  sound: 'pharma-crush-sound'
});
export const phaseFor = (stage, progress) => stage.goals.findIndex((g, i) => (progress[i] || 0) < g.need);
export function newlyCompletedGoals(stage, before, after) {
  return stage.goals.flatMap((g, i) => (before[i] || 0) < g.need && (after[i] || 0) >= g.need ? [i] : []);
}
export function creditMatches(stage, progress, tiles, { blast = false } = {}) {
  const next = [...progress];
  if (blast) return next; // A free Class Blast never substitutes for mechanism objectives.
  const active = phaseFor(stage, progress);
  stage.goals.forEach((g, i) => {
    if (stage.id === 'boss' && i !== active) return;
    next[i] = Math.min(g.need, (next[i] || 0) + tiles.filter(m => g.ids.includes(m.classId)).length);
  });
  return next;
}
export const starsFor = (stage, moves) => moves >= Math.ceil(stage.moves * .4) ? 3 : moves >= Math.ceil(stage.moves * .15) ? 2 : 1;
export function awardStage(stageIndex, moves, medals, unlocked) {
  const next = [...medals];
  next[stageIndex] = Math.max(next[stageIndex] || 0, starsFor(stages[stageIndex], moves));
  return { medals: next, unlocked: Math.max(unlocked, Math.min(stages.length - 1, stageIndex + 1)) };
}
export function splitSuffix(name, hint) {
  const suffix = (hint || '').replace(/^-/, '');
  return suffix && name.toLowerCase().endsWith(suffix.toLowerCase())
    ? [name.slice(0, -suffix.length), name.slice(-suffix.length)] : [name, ''];
}
