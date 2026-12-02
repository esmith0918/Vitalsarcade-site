// "Find this structure" quiz logic. Pure rules: no DOM, no rendering.
// Any body system can reuse it by passing a different list of targets.

export const POINTS = [100, 50, 25];   // by attempt number (1st, 2nd, 3rd)
export const MAX_ATTEMPTS = 3;

function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class FindQuiz {
  /** @param {{id:string}[]} targets  @param {number} length questions per round */
  constructor(targets, length = 6, rng = Math.random) {
    if (!targets.length) throw new Error('Quiz needs at least one target');
    this.rng = rng;
    this.queue = this.#buildQueue(targets.map((t) => t.id), length);
    this.index = -1;
    this.score = 0; this.streak = 0; this.bestStreak = 0;
    this.firstTry = 0; this.missed = new Set(); this.history = [];
    this.current = null;
  }

  // Randomized, evenly covers every target, never asks the same one twice in a row.
  #buildQueue(ids, length) {
    const q = [];
    while (q.length < length) {
      let batch = shuffle([...ids], this.rng);
      if (q.length && ids.length > 1 && batch[0] === q[q.length - 1]) batch.push(batch.shift());
      q.push(...batch);
    }
    return q.slice(0, length);
  }

  get total() { return this.queue.length; }
  get finished() { return this.index >= this.queue.length; }

  next() {
    this.index++;
    this.current = this.finished ? null
      : { targetId: this.queue[this.index], attempts: 0, hintUsed: false, done: false, wrong: new Set() };
    return this.current;
  }

  useHint() { if (this.current && !this.current.done) this.current.hintUsed = true; }

  /** @returns {{result:'correct'|'wrong'|'revealed'|'ignored', points:number, attemptsLeft:number}} */
  answer(id) {
    const c = this.current;
    if (!c || c.done) return { result: 'ignored', points: 0, attemptsLeft: 0 };
    // Tapping the same wrong structure again costs nothing and earns nothing.
    if (c.wrong.has(id)) return { result: 'ignored', points: 0, attemptsLeft: MAX_ATTEMPTS - c.attempts };
    c.attempts++;
    if (id === c.targetId) {
      let points = POINTS[c.attempts - 1] ?? 0;
      if (c.hintUsed) points = Math.floor(points / 2);
      c.done = true;
      this.score += points;
      if (c.attempts === 1 && !c.hintUsed) { this.firstTry++; this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak); }
      else { this.streak = 0; this.missed.add(c.targetId); }
      this.history.push({ targetId: c.targetId, attempts: c.attempts, points });
      return { result: 'correct', points, attemptsLeft: 0 };
    }
    c.wrong.add(id);
    this.streak = 0;
    this.missed.add(c.targetId);
    if (c.attempts >= MAX_ATTEMPTS) {
      c.done = true;
      this.history.push({ targetId: c.targetId, attempts: c.attempts, points: 0 });
      return { result: 'revealed', points: 0, attemptsLeft: 0 };
    }
    return { result: 'wrong', points: 0, attemptsLeft: MAX_ATTEMPTS - c.attempts };
  }

  summary() {
    return { score: this.score, total: this.total, firstTry: this.firstTry,
      accuracy: Math.round((this.firstTry / this.total) * 100),
      bestStreak: this.bestStreak, missed: [...this.missed] };
  }
}
