// Rectangular match-three rules. No DOM or browser dependencies.
export function createCore({ columns = 4, rows = 8, pool, rng = Math.random, makeTile = m => m }) {
  const length = columns * rows;
  if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns < 3 || rows < 3 ||
      !Array.isArray(pool) || pool.some(m => !m?.classId) || new Set(pool.map(m => m.classId)).size < 3) {
    throw new Error('A board needs at least three rows, columns, and medication classes.');
  }
  const randomIndex = n => {
    const value = rng();
    if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error('Invalid random value.');
    return Math.floor(value * n);
  };
  const pick = choices => makeTile(choices[randomIndex(choices.length)]);
  const adjacent = (a, b) => Number.isInteger(a) && Number.isInteger(b) &&
    a >= 0 && b >= 0 && a < length && b < length &&
    Math.abs(a % columns - b % columns) + Math.abs(Math.floor(a / columns) - Math.floor(b / columns)) === 1;

  function groups(board) {
    const found = [];
    const scan = line => {
      for (let start = 0; start < line.length;) {
        let end = start + 1;
        const id = board[line[start]]?.classId;
        while (id && end < line.length && board[line[end]]?.classId === id) end++;
        if (id && end - start >= 3) found.push(line.slice(start, end));
        start = end;
      }
    };
    for (let y = 0; y < rows; y++) scan(Array.from({ length: columns }, (_, x) => y * columns + x));
    for (let x = 0; x < columns; x++) scan(Array.from({ length: rows }, (_, y) => y * columns + x));
    return found;
  }
  const matches = board => [...new Set(groups(board).flat())].sort((a, b) => a - b);
  const swap = (board, a, b) => {
    const next = board.slice();
    [next[a], next[b]] = [next[b], next[a]];
    return next;
  };
  function attempt(board, a, b) {
    if (!adjacent(a, b) || !board[a] || !board[b] || board[a].classId === board[b].classId) return null;
    const next = swap(board, a, b);
    return matches(next).some(i => i === a || i === b) ? next : null;
  }
  function legalMoves(board) {
    const result = [];
    for (let a = 0; a < length; a++) for (const b of [a + 1, a + columns]) {
      if (attempt(board, a, b)) result.push([a, b]);
    }
    return result;
  }
  function generate() {
    for (let tries = 0; tries < 200; tries++) {
      const board = [];
      for (let i = 0; i < length; i++) {
        const choices = pool.filter(m =>
          !(i % columns >= 2 && board[i - 1].classId === m.classId && board[i - 2].classId === m.classId) &&
          !(i >= columns * 2 && board[i - columns].classId === m.classId && board[i - columns * 2].classId === m.classId));
        board.push(pick(choices));
      }
      if (legalMoves(board).length) return board;
    }
    throw new Error('Unable to generate a playable board.');
  }
  function collapse(board, hits) {
    const removed = new Set(hits);
    if ([...removed].some(i => !Number.isInteger(i) || i < 0 || i >= length)) throw new Error('Invalid clear index.');
    const next = new Array(length), falls = [];
    for (let x = 0; x < columns; x++) {
      const survivors = [];
      for (let y = 0; y < rows; y++) {
        const from = y * columns + x;
        if (!removed.has(from) && board[from]) survivors.push({ tile: board[from], from });
      }
      const gap = rows - survivors.length;
      for (let y = 0; y < gap; y++) {
        const to = y * columns + x;
        next[to] = pick(pool);
        falls.push({ to, distance: gap, fresh: true });
      }
      survivors.forEach(({ tile, from }, i) => {
        const to = (gap + i) * columns + x;
        next[to] = tile;
        if (to !== from) falls.push({ to, distance: (to - from) / columns, fresh: false });
      });
    }
    return { board: next, falls };
  }
  return Object.freeze({ columns, rows, length, adjacent, groups, matches, swap, attempt, legalMoves, generate, collapse });
}
