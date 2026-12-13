import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stages, chapters, saveKeys, phaseFor, createTurn, creditMatches, awardStage, starsFor, newlyCompletedGoals, migrateCampaign, validateRun } from '../campaign.mjs';
const meds = JSON.parse((await readFile(new URL('../../v0.4.2/index.html', import.meta.url), 'utf8')).match(/const embeddedData=(.*?);\r?\n/s)[1]).medications;
const tiles = ['ace-inhibitors', 'arb', 'dhp-ccb', 'beta-blockers', 'statins'].flatMap(classId => Array.from({ length: 12 }, () => ({ classId })));

test('twelve stages form four chapters using only the existing cardiovascular medication set', () => {
  assert.equal(chapters.length, 4); assert.equal(stages.length, 12);
  assert.equal(new Set(stages.map(s => s.id)).size, 12);
  assert.deepEqual(stages.filter(s => s.sequential).map(s => s.icon), ['03', '06', '09', '12']);
  for (const s of stages) {
    assert.ok(s.goals.every(g => g.need > 0 && g.ids.every(id => s.classes.includes(id))));
    assert.ok(s.moves > Math.max(...s.goals.map(g => g.need)));
    assert.ok(meds.some(m => s.classes.includes(m.classId)));
  }
});
test('long cascades credit each target once per turn, while a new move can advance it again', () => {
  const s = stages[1], turn = createTurn(s, [0, 0, 0]); let progress = [0, 0, 0];
  for (let cascade = 0; cascade < 24; cascade++) progress = creditMatches(s, progress, tiles, { turn });
  assert.deepEqual(progress, [1, 1, 1]);
  assert.deepEqual(creditMatches(s, progress, tiles), [2, 2, 2]);
  assert.deepEqual(creditMatches(s, progress, tiles, { blast: true }), progress);
});
test('a phase is fixed for the entire player turn; no cascade can skip a checkpoint', () => {
  const s = stages[8]; let progress = [2, 0, 0]; const turn = createTurn(s, progress);
  for (let i = 0; i < 24; i++) progress = creditMatches(s, progress, tiles, { turn });
  assert.deepEqual(progress, [3, 0, 0]);
  assert.deepEqual(creditMatches(s, progress, tiles), [3, 1, 0]);
  assert.deepEqual(newlyCompletedGoals(s, [2, 0, 0], progress), [0]);
});
test('all twelve wins unlock in order, keep replay stars, and end at stage twelve', () => {
  let medals = stages.map(() => 0), unlocked = 0;
  stages.forEach((s, i) => {
    const award = awardStage(i, Math.ceil(s.moves * .4), medals, unlocked);
    medals = award.medals; unlocked = award.unlocked;
    assert.equal(medals[i], 3); assert.equal(unlocked, Math.min(11, i + 1));
    assert.equal(starsFor(s, Math.ceil(s.moves * .15)), 2); assert.equal(starsFor(s, 0), 1);
    assert.deepEqual(awardStage(i, 0, medals, unlocked).medals, medals);
  });
  assert.equal(medals.reduce((a, b) => a + b), 36);
});
test('legacy progression imports at chapter starts without inventing medals for new stages', () => {
  assert.deepEqual(migrateCampaign(0, [0, 0, 0]), { unlocked: 0, medals: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
  assert.deepEqual(migrateCampaign(1, [3, 0, 0]), { unlocked: 3, medals: [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
  assert.deepEqual(migrateCampaign(2, [3, 2, 1]), { unlocked: 8, medals: [3, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 0] });
  assert.equal(saveKeys.unlocked, 'pharma-crush-v1-unlocked');
  assert.equal(saveKeys.large, 'pharma-crush-large-text');
});
test('saved runs reconstruct canonical names, preserve charges and reject damaged saves', () => {
  const board = Array.from({ length: 32 }, (_, i) => ({ id: meds.filter(m => stages[0].classes.includes(m.classId))[i % 12].id, charged: i === 2 }));
  const valid = { version: 1, stageIndex: 0, mode: 'recall', board, progress: [1, 0, 0], moves: 9, score: 1200, charge: 6, hints: 2, scans: 1, maxChain: 3, cleared: 12, rowSweeps: 1, chargesMade: 1 };
  const result = validateRun(valid, meds); assert.ok(result); assert.equal(result.board[2].charged, true); assert.ok(result.board.every(m => m.genericName));
  for (const bad of [{ moves: -1 }, { moves: 100 }, { moves: 0 }, { score: Infinity }, { stageIndex: 12 }, { mode: 'other' }, { board: board.slice(1) }, { board: board.map(m => ({ ...m, id: 'unknown' })) }, { progress: [2, 1, 1] }, { hints: 4 }, { progress: [1.5, 0, 0] }]) assert.equal(validateRun({ ...valid, ...bad }, meds), null);
  assert.equal(validateRun({ ...valid, stageIndex: 2, progress: [0, 1, 0] }, meds), null);
});
