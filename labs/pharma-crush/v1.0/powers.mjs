// Arcade rewards only. Collateral sweep clears are separate from medication-class matches.
export function planChargeClear(board, groups, { columns = 4, preferred = [] } = {}) {
  if (!Number.isInteger(columns) || columns < 3 || board.length % columns) throw Error('Invalid power board dimensions.');
  const matched = [...new Set(groups.flat())].sort((a, b) => a - b);
  if (matched.some(i => !Number.isInteger(i) || i < 0 || i >= board.length || !board[i])) throw Error('Invalid matched capsule.');
  const matchedSet = new Set(matched);
  const triggered = matched.filter(i => board[i].charged);
  const sweptRows = [...new Set(triggered.map(i => Math.floor(i / columns)))].sort((a, b) => a - b);
  const sweptRowSet = new Set(sweptRows), clearSet = new Set(matched);
  for (const row of sweptRows) for (let x = 0; x < columns; x++) clearSet.add(row * columns + x);

  // Overlapping straight runs share one reward. Separate matches can each earn one.
  const components = [];
  for (const group of groups) {
    let component = { indices: new Set(group), lines: [group] };
    for (let i = components.length - 1; i >= 0; i--) {
      if ([...components[i].indices].some(index => component.indices.has(index))) {
        for (const index of components[i].indices) component.indices.add(index);
        component.lines.push(...components[i].lines); components.splice(i, 1);
      }
    }
    components.push(component);
  }
  const charges = [];
  for (const component of components) {
    if (!component.lines.some(line => line.length >= 4) || [...component.indices].some(i => board[i].charged)) continue;
    const longest = [...component.lines].sort((a, b) => b.length - a.length || a[0] - b[0])[0];
    const candidates = [...preferred, longest[Math.floor((longest.length - 1) / 2)], ...[...component.indices].sort((a, b) => a - b)];
    const index = candidates.find(i => component.indices.has(i) && !sweptRowSet.has(Math.floor(i / columns)));
    if (index !== undefined) { charges.push(index); clearSet.delete(index); }
  }
  const cleared = [...clearSet].sort((a, b) => a - b);
  const bonus = cleared.filter(i => !matchedSet.has(i));
  return { matched, cleared, bonus, charges, triggered, sweptRows };
}

export function applyCharges(board, indices) {
  const next = board.slice();
  for (const i of indices) next[i] = { ...next[i], charged: true };
  return next;
}

export function pointsForClear(matchedCount, bonusCount, chain) {
  return { match: matchedCount * 100 * chain, sweep: bonusCount * 50 * chain,
    total: (matchedCount * 100 + bonusCount * 50) * chain };
}

export function carryCharges(previous, fresh) {
  const charges = previous.filter(m => m.charged);
  if (charges.length > fresh.length) throw Error('Not enough capsules to carry charges.');
  const next = fresh.map(m => ({ ...m, charged: false }));
  for (const charge of charges) {
    let index = next.findIndex(m => !m.charged && m.classId === charge.classId);
    if (index < 0) index = next.findIndex(m => !m.charged);
    next[index] = { ...next[index], charged: true };
  }
  return next;
}
