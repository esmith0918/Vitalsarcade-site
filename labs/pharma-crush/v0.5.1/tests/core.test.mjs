import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCore } from '../core.mjs';
import { stages, saveKeys, phaseFor, creditMatches, awardStage, starsFor, splitSuffix, newlyCompletedGoals } from '../campaign.mjs';

const pool = ['a', 'b', 'c', 'd', 'e'].flatMap(classId => [0, 1].map(n => ({ id: classId + n, classId })));
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const core = createCore({ pool, rng: rng(75) });
const blank = () => Array.from({ length: 32 }, (_, i) => ({ id: 'tile-' + i, classId: String((i % 4 + Math.floor(i / 4)) % 5) }));
const put = (board, indices, classId = 'match') => indices.forEach(i => board[i] = { id: 'matched-' + i, classId });

test('4 × 8 dimensions; edges cannot wrap or move diagonally', () => {
  assert.equal(core.columns, 4); assert.equal(core.rows, 8); assert.equal(core.length, 32);
  for (const [a, b] of [[3, 4], [7, 8], [27, 28], [0, 5], [-1, 0], [28, 32], [0, 0], [1.5, 2]]) assert.equal(core.adjacent(a, b), false);
  for (const [a, b] of [[0, 1], [0, 4], [27, 31], [30, 31]]) assert.equal(core.adjacent(a, b), true);
});
test('horizontal, bottom vertical, four-run and intersection matching; no duplicates', () => {
  for (const indices of [[0, 1, 2], [20, 24, 28], [4, 5, 6, 7], [9, 13, 17, 12, 14]]) {
    const board = blank(); put(board, indices);
    assert.deepEqual(core.matches(board), [...indices].sort((a, b) => a - b));
  }
  const board = blank(); put(board, [2, 3, 4]); assert.deepEqual(core.matches(board), []);
  put(board, [0, 5, 10], 'diagonal'); assert.deepEqual(core.matches(board), []);
});
test('class matching accepts different medication names; valid swap is immutable', () => {
  const board = blank(); put(board, [0, 2, 5]);
  const snapshot = board.slice(), next = core.attempt(board, 1, 5);
  assert.ok(next); assert.deepEqual(core.matches(next), [0, 1, 2]);
  assert.deepEqual(board, snapshot); assert.equal(next[1], board[5]);
  assert.equal(core.attempt(board, 3, 4), null);
  assert.equal(core.attempt(board, 0, 2), null);
  assert.equal(core.attempt(board, 8, 9), null);
});
test('gravity preserves survivor identity and order in every column, and refills the top', () => {
  for (const hits of [[0, 4, 8], [24, 28, 29, 30, 31], [1, 9, 17, 25], Array.from({ length: 32 }, (_, i) => i), []]) {
    const board = blank(), before = board.slice(), result = core.collapse(board, hits);
    assert.equal(result.board.length, 32); assert.ok(result.board.every(Boolean)); assert.deepEqual(board, before);
    for (let x = 0; x < 4; x++) {
      const survivors = board.filter((_, i) => i % 4 === x && !hits.includes(i));
      const column = result.board.filter((_, i) => i % 4 === x);
      assert.deepEqual(column.slice(8 - survivors.length), survivors);
    }
    assert.equal(result.falls.filter(f => f.fresh).length, new Set(hits).size);
  }
  assert.throws(() => core.collapse(blank(), [-1]), /Invalid clear/);
});
test('1,000 seeded boards across every campaign class count start stable and playable', () => {
  for (let seed = 1; seed <= 1000; seed++) {
    const c = createCore({ pool: pool.slice(0, 2 * (3 + seed % 3)), rng: rng(seed) });
    const board = c.generate();
    assert.equal(board.length, 32); assert.equal(c.matches(board).length, 0); assert.ok(c.legalMoves(board).length);
    assert.ok(board.every(m => pool.includes(m)));
  }
});
test('invalid dimensions, insufficient classes and invalid RNG values fail clearly', () => {
  for (const options of [{ columns: 2, pool }, { rows: 2, pool }, { pool: pool.slice(0, 4) }]) assert.throws(() => createCore(options));
  for (const value of [-1, 1, NaN]) assert.throws(() => createCore({ pool, rng: () => value }).generate(), /random/);
});
test('2,000 legal swaps and cascade refills preserve all board invariants', () => {
  const c = createCore({ pool, rng: rng(914) }); let board = c.generate();
  for (let turn = 0; turn < 2000; turn++) {
    const legal = c.legalMoves(board); if (!legal.length) board = c.generate();
    const pair = c.legalMoves(board)[0]; board = c.attempt(board, ...pair); assert.ok(board);
    for (let chain = 0; chain < 40; chain++) {
      const hits = c.matches(board); if (!hits.length) break;
      board = c.collapse(board, hits).board;
      assert.equal(board.length, 32); assert.ok(board.every(m => pool.includes(m)));
    }
    if (c.matches(board).length) board = c.generate();
  }
});
test('campaign preserves budgets, requirements and save-key compatibility', () => {
  assert.deepEqual(stages.map(s => s.moves), [22, 24, 30]);
  assert.deepEqual(stages.map(s => s.goals.map(g => g.need)), [[6, 6, 6], [9, 12], [6, 12, 6]]);
  assert.equal(saveKeys.unlocked, 'pharma-crush-campaign-unlocked');
  assert.equal(saveKeys.stars(2), 'pharma-crush-campaign-stars-2');
  assert.equal(saveKeys.best(1, 'recall'), 'pharma-crush-campaign-best-1-recall');
  assert.equal(saveKeys.large, 'pharma-crush-large-text');
});
test('ordinary stages credit matching effects and cap objectives; Class Blast cannot credit', () => {
  const tiles = Array.from({ length: 9 }, () => ({ classId: 'ace-inhibitors' }));
  assert.deepEqual(creditMatches(stages[0], [0, 0, 0], tiles), [6, 0, 0]);
  assert.deepEqual(creditMatches(stages[1], [0, 0], tiles), [0, 9]);
  assert.deepEqual(creditMatches(stages[0], [3, 0, 0], tiles, { blast: true }), [3, 0, 0]);
});
test('boss only credits the phase active at the start of each clear', () => {
  const tiles = ['beta-blockers', 'arb', 'statins'].flatMap(classId => Array.from({ length: 12 }, () => ({ classId })));
  let progress = [0, 0, 0];
  progress = creditMatches(stages[2], progress, tiles); assert.deepEqual(progress, [6, 0, 0]); assert.equal(phaseFor(stages[2], progress), 1);
  progress = creditMatches(stages[2], progress, tiles); assert.deepEqual(progress, [6, 12, 0]);
  progress = creditMatches(stages[2], progress, tiles); assert.deepEqual(progress, [6, 12, 6]); assert.equal(phaseFor(stages[2], progress), -1);
});
test('objective celebrations identify only fresh completions and cannot repeat or credit a blast', () => {
  assert.deepEqual(newlyCompletedGoals(stages[0], [3, 0, 0], [6, 0, 0]), [0]);
  assert.deepEqual(newlyCompletedGoals(stages[0], [3, 3, 0], [6, 6, 0]), [0, 1]);
  assert.deepEqual(newlyCompletedGoals(stages[0], [6, 6, 0], [6, 6, 3]), []);
  const before = [3, 0, 0];
  const after = creditMatches(stages[0], before, [{ classId: 'ace-inhibitors' }], { blast: true });
  assert.deepEqual(newlyCompletedGoals(stages[0], before, after), []);
});
test('stars, next-stage unlocks and replay awards never downgrade saved progress', () => {
  assert.equal(starsFor(stages[0], 9), 3); assert.equal(starsFor(stages[0], 8), 2); assert.equal(starsFor(stages[0], 3), 1);
  assert.deepEqual(awardStage(0, 12, [0, 0, 0], 0), { medals: [3, 0, 0], unlocked: 1 });
  assert.deepEqual(awardStage(0, 0, [3, 2, 1], 2), { medals: [3, 2, 1], unlocked: 2 });
  assert.equal(awardStage(2, 0, [3, 3, 0], 2).unlocked, 2);
});
test('all cardiovascular names stay complete when suffix typography is applied', async () => {
  const html = await readFile(new URL('../../v0.4.2/index.html', import.meta.url), 'utf8');
  const data = JSON.parse(html.match(/const embeddedData=(.*?);\r?\n/s)[1]);
  const ids = new Set(stages[2].classes), classes = new Map(data.classes.map(c => [c.id, c]));
  const meds = data.medications.filter(m => ids.has(m.classId)); assert.equal(meds.length, 20);
  for (const m of meds) {
    const [prefix, suffix] = splitSuffix(m.genericName, classes.get(m.classId).recognitionHint);
    assert.equal(prefix + suffix, m.genericName); assert.ok(suffix.length >= 4);
    assert.ok(!/\s|\u00ad/.test(prefix + suffix));
  }
  assert.deepEqual(splitSuffix('propranolol', '-olol'), ['propran', 'olol']);
  assert.deepEqual(splitSuffix('exception', '-pril'), ['exception', '']);
});
