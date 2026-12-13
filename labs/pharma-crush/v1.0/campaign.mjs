// A connection is a natural class match. Each target advances once per player turn.
const vascular = ['ace-inhibitors', 'arb', 'dhp-ccb'];
const heart = ['beta-blockers', ...vascular];
const all = [...heart, 'statins'];
const ace = need => ({ label: 'Reduce angiotensin II formation', short: 'Less Ang II', ids: ['ace-inhibitors'], need });
const arb = need => ({ label: 'Block AT1 receptors', short: 'Block AT1', ids: ['arb'], need });
const ccb = need => ({ label: 'Reduce calcium entry in arteries', short: 'Less Ca entry', ids: ['dhp-ccb'], need });
const beta = need => ({ label: 'Beta receptor blockade', short: 'Beta blockade', ids: ['beta-blockers'], need });
const vessels = need => ({ label: 'Vascular relaxation', short: 'Relax vessels', ids: vascular, need });
const lipid = need => ({ label: 'Reduce cholesterol synthesis', short: 'Chol synthesis', ids: ['statins'], need });
export const chapters = [
  { name: 'Artery Relay', subtitle: 'Make room to flow.', color: '#39f4a1' },
  { name: 'Heart Circuit', subtitle: 'Find a steadier rhythm.', color: '#55c9f4' },
  { name: 'Full Circulation', subtitle: 'Bring every connection together.', color: '#ffd166' },
  { name:'Neon Encore', subtitle:'Three remixes. Five families.', color:'#ff86dc' }
];
export const stages = [
  { id: 'first-flow', chapter: 0, name: 'First Flow', moves: 12, classes: vascular, goals: [ace(2), arb(1), ccb(1)], brief: 'Three families. Different names. Find your first connections.' },
  { id: 'receptor-relay', chapter: 0, name: 'Receptor Relay', moves: 14, classes: vascular, goals: [ace(3), arb(3), ccb(2)], brief: 'Keep all three effects moving. Cascades make the score soar.' },
  { id: 'artery-checkpoint', chapter: 0, name: 'Open the Arteries', moves: 16, classes: vascular, sequential: true, goals: [ace(2), arb(2), ccb(2)], brief: 'A three-phase checkpoint. Complete one effect before the next.' },
  { id: 'heart-starter', chapter: 1, name: 'Heart Starter', moves: 14, classes: heart, goals: [beta(3), vessels(3)], brief: 'Meet the beta blockers. Their names often end in -olol.' },
  { id: 'steady-rhythm', chapter: 1, name: 'Steady Rhythm', moves: 16, classes: heart, goals: [beta(4), vessels(4)], brief: 'Connect beta blockade and vessel relaxation. Build a rhythm.' },
  { id: 'heart-checkpoint', chapter: 1, name: 'In the Groove', moves: 16, classes: heart, sequential: true, goals: [beta(3), vessels(3)], brief: 'Two effects, in sequence. Save your best moves for each phase.' },
  { id: 'lipid-link', chapter: 2, name: 'The Lipid Link', moves: 18, classes: all, goals: [lipid(3), vessels(3), beta(2)], brief: 'Statins join the tray. Connect their -statin suffix to cholesterol synthesis.' },
  { id: 'cross-connections', chapter: 2, name: 'Cross Connections', moves: 20, classes: all, goals: [beta(4), vessels(4), lipid(4)], brief: 'Five classes in one tray. Plan the next connection and let the score cascade.' },
  { id: 'grand-circulation', chapter: 2, name: 'Grand Circulation', moves: 24, classes: all, sequential: true, goals: [beta(3), vessels(4), lipid(3)], brief: 'Three phases. Bring every connection together.' },
  {id:'pulse-pair',chapter:3,name:'Pulse Pair',moves:18,classes:all,goals:[beta(4),lipid(4)],brief:'Alternate between two targets. Save charged rows for a fresh tray.'},
  {id:'prism-path',chapter:3,name:'Prism Path',moves:21,classes:all,goals:[ace(3),arb(3),ccb(3)],brief:'Find three vessel classes while five families compete for space.'},
  {id:'neon-encore',chapter:3,name:'Neon Encore',moves:25,classes:all,sequential:true,goals:[lipid(3),beta(3),vessels(5)],brief:'Start with statins, then beta blockers. Finish with five vessel connections.'}
].map((s, i) => ({ ...s, icon: String(i + 1).padStart(2, '0') }));
export const saveKeys = Object.freeze({
  unlocked: 'pharma-crush-v1-unlocked', stars: i => 'pharma-crush-v1-stars-' + i,
  best: (i, mode) => 'pharma-crush-v1-best-' + i + '-' + mode,
  selected: 'pharma-crush-v1-selected', migrated: 'pharma-crush-v1-migrated',
  tutorial: 'pharma-crush-v1-tutorial', run: 'pharma-crush-v1-run',
  total: 'pharma-crush-total', large: 'pharma-crush-large-text',
  motion: 'pharma-crush-reduced-motion', sound: 'pharma-crush-sound'
});
export const phaseFor = (stage, progress) => stage.goals.findIndex((g, i) => (progress[i] || 0) < g.need);
export const createTurn = (stage, progress) => ({ phase: phaseFor(stage, progress), credited: new Set() });
export function creditMatches(stage, progress, tiles, { blast = false, turn = createTurn(stage, progress) } = {}) {
  const next = [...progress];
  if (blast) return next;
  const ids = new Set(tiles.map(t => t.classId));
  stage.goals.forEach((g, i) => {
    if (stage.sequential && i !== turn.phase || turn.credited.has(i)) return;
    if (g.ids.some(id => ids.has(id))) {
      next[i] = Math.min(g.need, (next[i] || 0) + 1);
      turn.credited.add(i);
    }
  });
  return next;
}
export function newlyCompletedGoals(stage, before, after) {
  return stage.goals.flatMap((g, i) => (before[i] || 0) < g.need && (after[i] || 0) >= g.need ? [i] : []);
}
export const starsFor = (stage, moves) => moves >= Math.ceil(stage.moves * .4) ? 3 : moves >= Math.ceil(stage.moves * .15) ? 2 : 1;
export function awardStage(stageIndex, moves, medals, unlocked) {
  const next = [...medals];
  next[stageIndex] = Math.max(next[stageIndex] || 0, starsFor(stages[stageIndex], moves));
  return { medals: next, unlocked: Math.max(unlocked, Math.min(stages.length - 1, stageIndex + 1)) };
}
export function migrateCampaign(oldUnlocked, oldMedals) {
  const medals = stages.map(() => 0);
  oldMedals.slice(0, 3).forEach((n, i) => { medals[i * 3] = Math.max(0, Math.min(3, Math.floor(Number(n) || 0))); });
  return { medals, unlocked: oldMedals[2] > 0 ? 8 : Math.max(0, Math.min(2, Math.floor(Number(oldUnlocked) || 0))) * 3 };
}
export function splitSuffix(name, hint) {
  const suffix = (hint || '').replace(/^-/, '');
  return suffix && name.toLowerCase().endsWith(suffix.toLowerCase())
    ? [name.slice(0, -suffix.length), name.slice(-suffix.length)] : [name, ''];
}
export function validateRun(value, medications) {
  if (!value || value.version !== 1 || !Number.isInteger(value.stageIndex) || !stages[value.stageIndex]) return null;
  const s = stages[value.stageIndex], medMap = new Map(medications.map(m => [m.id, m]));
  if (!['guided', 'recall'].includes(value.mode) || !Array.isArray(value.board) || value.board.length !== 32) return null;
  if (!Array.isArray(value.progress) || value.progress.length !== s.goals.length) return null;
  const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  if (!integer(value.moves, s.moves) || !value.moves || !integer(value.score, 1e9)) return null;
  if (!value.progress.every((n, i) => integer(n, s.goals[i].need)) || phaseFor(s, value.progress) < 0) return null;
  if (s.sequential && value.progress.some((n, i) => n > 0 && value.progress.slice(0, i).some((v, j) => v < s.goals[j].need))) return null;
  if (!value.board.every(t => t && medMap.has(t.id) && s.classes.includes(medMap.get(t.id).classId))) return null;
  for (const [key, max] of Object.entries({ charge: 12, hints: 3, scans: 2, maxChain: 24, cleared: 1e6, rowSweeps: 1e5, chargesMade: 1e5 })) if (!integer(value[key], max)) return null;
  return { ...value, board: value.board.map(t => ({ ...medMap.get(t.id), charged: t.charged === true })), progress: [...value.progress] };
}
