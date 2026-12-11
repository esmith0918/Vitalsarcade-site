import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createCore } from '../core.mjs';
import { stages, createTurn, creditMatches, phaseFor, starsFor } from '../campaign.mjs';
import { planChargeClear, applyCharges, carryCharges } from '../powers.mjs';
const data = JSON.parse((await readFile(new URL('../../v0.4.2/index.html', import.meta.url), 'utf8')).match(/const embeddedData=(.*?);\r?\n/s)[1]);
const random = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const report = [];
for (const [index, stage] of stages.entries()) {
  const row = { stage: index + 1, name: stage.name, runs: 80, strategicWins: 0, randomWins: 0, averageTurns: 0, threeStars: 0, fastest: 99 };
  for (const strategy of ['strategic', 'random']) for (let seed = 1; seed <= row.runs; seed++) {
    const rng = random(seed * 1901 + index * 176), core = createCore({ pool: data.medications.filter(m => stage.classes.includes(m.classId)), rng });
    let board = core.generate(), progress = stage.goals.map(() => 0), turns = 0;
    while (phaseFor(stage, progress) >= 0 && turns < stage.moves) {
      const moves = core.legalMoves(board), phase = phaseFor(stage, progress);
      const pair = strategy === 'random' ? moves[Math.floor(rng() * moves.length)] : moves.map(pair => {
        const next = core.attempt(board, ...pair), ids = new Set(core.matches(next).map(i => next[i].classId));
        let value = 0;
        stage.goals.forEach((g, i) => { if ((!stage.sequential || i === phase) && progress[i] < g.need && g.ids.some(id => ids.has(id))) value += 10 + 1 / (g.need - progress[i]); });
        return { pair, value: value + core.matches(next).length * .01 };
      }).sort((a, b) => b.value - a.value)[0].pair;
      board = core.attempt(board, ...pair); turns++;
      const turn = createTurn(stage, progress);
      for (let chain = 0; chain < 24; chain++) {
        const groups = core.groups(board); if (!groups.length) break;
        const plan = planChargeClear(board, groups, { preferred: chain ? [] : pair });
        progress = creditMatches(stage, progress, plan.matched.map(i => board[i]), { turn });
        board = core.collapse(applyCharges(board, plan.charges), plan.cleared).board;
      }
      if (core.matches(board).length || !core.legalMoves(board).length) board = carryCharges(board, core.generate());
    }
    const won = phaseFor(stage, progress) < 0;
    if (strategy === 'strategic') {
      row.strategicWins += Number(won); row.averageTurns += turns; row.fastest = Math.min(row.fastest, turns);
      row.threeStars += Number(won && starsFor(stage, stage.moves - turns) === 3);
    } else row.randomWins += Number(won);
  }
  row.averageTurns = Math.round(row.averageTurns / row.runs * 10) / 10;
  assert.ok(row.strategicWins >= row.runs * .7, 'Unfair stage: ' + stage.name);
  assert.ok(row.fastest >= Math.max(...stage.goals.map(g => g.need)), 'Single cascade bypassed targets');
  report.push(row);
}
console.table(report);
console.log('1,440 seeded campaign runs checked. Strategy reads immediate matches; it does not peek at refills.');
