import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../core.mjs';
import { planChargeClear, applyCharges, pointsForClear, carryCharges } from '../powers.mjs';
import { stages, creditMatches } from '../campaign.mjs';

const pool = ['a', 'b', 'c', 'd', 'e'].map(classId => ({ id: classId, classId, genericName: 'medication-' + classId }));
const random = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const core = createCore({ pool, rng: random(6) });
const fixture = () => Array.from({ length: 32 }, (_, i) => ({ uid: i, id: 'tile-' + i, genericName: 'name-' + i, classId: String((i % 4 + Math.floor(i / 4)) % 5) }));
const put = (board, indices, classId = 'match') => indices.forEach(i => board[i] = { ...board[i], classId });
const plan = (board, options) => planChargeClear(board, core.groups(board), options);

test('ordinary three-matches keep their complete clear and do not create a charge', () => {
  const board = fixture(); put(board, [0, 1, 2]); const p = plan(board);
  assert.deepEqual(p.matched, [0, 1, 2]); assert.deepEqual(p.cleared, [0, 1, 2]);
  assert.deepEqual(p.charges, []); assert.deepEqual(p.bonus, []);
});
test('a horizontal four-match charges the preferred destination and clears the other three', () => {
  const board = fixture(); put(board, [4, 5, 6, 7]); const before = structuredClone(board);
  const p = plan(board, { preferred: [6, 2] });
  assert.deepEqual(p.charges, [6]); assert.deepEqual(p.cleared, [4, 5, 7]); assert.deepEqual(board, before);
  const next = applyCharges(board, p.charges);
  assert.equal(next[6].charged, true); assert.equal(next[6].genericName, board[6].genericName);
  assert.equal(next[6].uid, board[6].uid); assert.equal(next[6].classId, board[6].classId); assert.deepEqual(board, before);
});
test('vertical four- and five-matches each earn one charge', () => {
  for (const indices of [[0, 4, 8, 12], [1, 5, 9, 13, 17]]) {
    const board = fixture(); put(board, indices); const p = plan(board, { preferred: [indices.at(-1)] });
    assert.equal(p.charges.length, 1); assert.equal(p.charges[0], indices.at(-1)); assert.equal(p.cleared.length, indices.length - 1);
  }
});
test('intersecting runs share one reward; two independent runs each earn one', () => {
  const cross = fixture(); put(cross, [8, 9, 10, 11, 1, 5, 13]); const p = plan(cross);
  assert.equal(p.charges.length, 1); assert.equal(new Set(p.cleared).size, p.cleared.length);
  const separate = fixture(); put(separate, [0, 1, 2, 3], 'first'); put(separate, [20, 21, 22, 23], 'second');
  assert.equal(plan(separate).charges.length, 2);
});
test('matching a charged capsule sweeps its row, with collateral indices kept separate', () => {
  const board = fixture(); put(board, [4, 8, 12]); board[8].charged = true;
  const p = plan(board);
  assert.deepEqual(p.matched, [4, 8, 12]); assert.deepEqual(p.sweptRows, [2]);
  assert.deepEqual(p.bonus, [9, 10, 11]); assert.deepEqual(p.cleared, [4, 8, 9, 10, 11, 12]); assert.deepEqual(p.charges, []);
});
test('multiple charged capsules in one row trigger only one sweep', () => {
  const board = fixture(); put(board, [8, 9, 10, 11]); board[8].charged = true; board[10].charged = true;
  const p = plan(board); assert.deepEqual(p.sweptRows, [2]); assert.deepEqual(p.charges, []); assert.equal(p.cleared.length, 4);
});
test('charges outside a cleared row survive gravity with names and identity intact', () => {
  const board = fixture(); put(board, [4, 8, 12]); board[8].charged = true; board[2].charged = true;
  const p = plan(board), result = core.collapse(board, p.cleared).board;
  const retained = result.find(m => m.uid === 2); assert.ok(retained); assert.equal(retained.charged, true);
  assert.equal(retained.genericName, board[2].genericName); assert.equal(result.some(m => m.uid === 8), false);
});
test('a three-by-three cross without a straight four does not earn a charge', () => {
  const board = fixture(); put(board, [9, 13, 17, 12, 14]);
  assert.equal(core.groups(board).every(g => g.length === 3), true); assert.deepEqual(plan(board).charges, []);
});
test('sweep bonuses cannot credit medication-class objectives', () => {
  const board = fixture(); put(board, [4, 8, 12], 'ace-inhibitors'); board[8].charged = true;
  board[9].classId = 'arb'; board[10].classId = 'arb'; board[11].classId = 'dhp-ccb';
  const p = plan(board), credited = creditMatches(stages[0], [0, 0, 0], p.matched.map(i => board[i]));
  assert.deepEqual(credited, [3, 0, 0]); assert.equal(p.bonus.length, 3);
});
test('score separates normal matches from fifty-point collateral bonuses', () => {
  assert.deepEqual(pointsForClear(3, 3, 1), { match: 300, sweep: 150, total: 450 });
  assert.deepEqual(pointsForClear(4, 0, 2), { match: 800, sweep: 0, total: 800 });
});
test('fresh boards preserve every earned charge without changing fresh medication classes', () => {
  const old = fixture(); old[0].charged = true; old[1].charged = true; old[2].charged = true;
  const fresh = core.generate(), result = carryCharges(old, fresh);
  assert.equal(result.filter(m => m.charged).length, 3); assert.deepEqual(result.map(m => m.classId), fresh.map(m => m.classId));
  assert.equal(fresh.some(m => m.charged), false); assert.equal(core.matches(result).length, 0);
  const allCharged = carryCharges(old.map(m => ({ ...m, charged: true })), fresh);
  assert.equal(allCharged.filter(m => m.charged).length, 32);
});
test('1,000 powered turns preserve board dimensions, charged names and stable refill rules', () => {
  let id = 0; const c = createCore({ pool, rng: random(601), makeTile: m => ({ ...m, uid: ++id }) });
  let board = c.generate(), earned = 0, sweeps = 0;
  for (let turn = 0; turn < 1000; turn++) {
    if (!c.legalMoves(board).length) board = carryCharges(board, c.generate());
    const pair = c.legalMoves(board)[0]; board = c.attempt(board, ...pair);
    for (let chain = 0; chain < 24; chain++) {
      const groups = c.groups(board); if (!groups.length) break;
      const p = planChargeClear(board, groups, { preferred: pair });
      earned += p.charges.length; sweeps += p.sweptRows.length;
      board = c.collapse(applyCharges(board, p.charges), p.cleared).board;
      assert.equal(board.length, 32); assert.ok(board.every(m => m && pool.some(p => p.id === m.id && p.genericName === m.genericName && p.classId === m.classId)));
      assert.equal(new Set(board.map(m => m.uid)).size, 32);
    }
    if (c.matches(board).length || !c.legalMoves(board).length) board = carryCharges(board, c.generate());
    assert.equal(c.matches(board).length, 0); assert.ok(c.legalMoves(board).length);
  }
  assert.ok(earned > 0); assert.ok(sweeps > 0);
});
