// Timed "find it fast" rules. Pure logic: no DOM, no rendering.
// The clock is passed in, so tests can control time.

export const SCORING = {
  base: 100,            // every correct find
  speedMax: 75,         // extra for speed, scaled by time left. Kept below base so accuracy matters more
  streakStep: 10,       // +10 per consecutive correct find...
  streakCap: 50,        // ...capped
  wrongTapSeconds: 1.5, // each wrong tap burns clock time and scores nothing
};

function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export class BlitzRound {
  /** level: { targets: string[], seconds_per_question, questions } */
  constructor(level, now = () => performance.now(), rng = Math.random) {
    if (!level.targets?.length) throw new Error('Level needs targets');
    this.level = level; this.now = now; this.rng = rng;
    this.limitMs = level.seconds_per_question * 1000;
    this.queue = [];
    while (this.queue.length < level.questions) {
      const batch = shuffle([...level.targets], rng);
      if (this.queue.length && batch.length > 1 && batch[0] === this.queue.at(-1)) batch.push(batch.shift());
      this.queue.push(...batch);
    }
    this.queue.length = level.questions;
    this.index = -1; this.score = 0; this.streak = 0; this.bestStreak = 0;
    this.correct = 0; this.wrongTaps = 0; this.findTimes = []; this.missed = new Set();
    this.current = null;
  }

  get total() { return this.queue.length; }
  get finished() { return this.index >= this.queue.length; }

  next() {
    this.index++;
    this.current = this.finished ? null
      : { targetId: this.queue[this.index], start: this.now(), penaltyMs: 0, done: false, wrong: new Set() };
    return this.current;
  }

  /** Milliseconds left on the current question (0 when out). */
  timeLeft() {
    const c = this.current; if (!c || c.done) return 0;
    return Math.max(0, this.limitMs - (this.now() - c.start) - c.penaltyMs);
  }

  /** Call every frame. Returns a 'timeout' result once, when the clock hits zero. */
  tick() {
    const c = this.current;
    if (!c || c.done || this.timeLeft() > 0) return null;
    c.done = true; this.streak = 0; this.missed.add(c.targetId);
    return { result: 'timeout', points: 0 };
  }

  answer(id) {
    const c = this.current;
    if (!c || c.done || !id) return { result: 'ignored', points: 0 };
    if (this.tick()) return { result: 'timeout', points: 0 };
    if (id === c.targetId) {
      const left = this.timeLeft();
      const speed = Math.round(SCORING.speedMax * (left / this.limitMs));
      const streakBonus = Math.min(SCORING.streakCap, this.streak * SCORING.streakStep);
      const points = SCORING.base + speed + streakBonus;
      c.done = true; this.score += points; this.correct++;
      this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.findTimes.push(this.now() - c.start);
      return { result: 'correct', points, speed, streakBonus };
    }
    if (c.wrong.has(id)) return { result: 'ignored', points: 0 };   // same wrong spot twice: no extra penalty
    c.wrong.add(id); this.wrongTaps++; this.streak = 0; this.missed.add(c.targetId);
    c.penaltyMs += SCORING.wrongTapSeconds * 1000;
    const timedOut = this.tick();
    return { result: timedOut ? 'timeout' : 'wrong', points: 0 };
  }

  summary() {
    const avg = this.findTimes.length ? this.findTimes.reduce((a, b) => a + b, 0) / this.findTimes.length : null;
    return { score: this.score, correct: this.correct, total: this.total,
      accuracy: this.correct / this.total, bestStreak: this.bestStreak, wrongTaps: this.wrongTaps,
      avgFindSeconds: avg == null ? null : Math.round(avg / 100) / 10, missed: [...this.missed] };
  }
}

/* ---------- Leaderboard: this device only (localStorage) ---------- */
const LB_KEY = (game, level) => `vitalsarcade.${game}.blitz.${level}.top`;
const UNLOCK_KEY = (game) => `vitalsarcade.${game}.blitz.unlocked`;
const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };

export function readBoard(game, level) {
  return safe(() => JSON.parse(localStorage.getItem(LB_KEY(game, level)) || '[]'), []);
}
/** Where a score would land (0-based), or -1 if it would not make the top 10. */
export function boardRank(game, level, s) {
  const b = readBoard(game, level);
  const i = b.findIndex((e) => s.score > e.score || (s.score === e.score && (s.avgFindSeconds ?? 99) < (e.avgFindSeconds ?? 99)));
  return i === -1 ? (b.length < 10 ? b.length : -1) : i;
}
export function saveToBoard(game, level, entry) {
  const b = readBoard(game, level);
  b.push(entry);
  b.sort((a, c) => c.score - a.score || (a.avgFindSeconds ?? 99) - (c.avgFindSeconds ?? 99));
  b.length = Math.min(b.length, 10);
  safe(() => localStorage.setItem(LB_KEY(game, level), JSON.stringify(b)));
  return b;
}
export function readUnlocked(game) { return safe(() => Number(localStorage.getItem(UNLOCK_KEY(game)) || 1), 1); }
export function unlockUpTo(game, n) {
  if (n > readUnlocked(game)) safe(() => localStorage.setItem(UNLOCK_KEY(game), String(n)));
}
/** Initials only: 1 to 3 letters or digits. Keeps the board clean and holds no personal data. */
export function cleanInitials(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'YOU'; }
