// Pure logic for the braille practice slice. No DOM, no network: runs offline and is unit-testable.

/** Parse a dot-number string such as "1346" into a sorted array [1, 3, 4, 6]. */
export function parseDots(spec) {
  const dots = [...String(spec)].map(Number);
  if (dots.some((d) => !Number.isInteger(d) || d < 1 || d > 6)) {
    throw new Error(`Invalid dot spec: ${spec}`);
  }
  return [...new Set(dots)].sort((a, b) => a - b);
}

/** Canonical key for a set of dots, so order and duplicates do not matter. */
export function dotsKey(dots) {
  return [...new Set(dots)].sort((a, b) => a - b).join("");
}

/** Build the lesson list from raw data. Each item: { char, name, dots }. */
export function buildLesson(lesson) {
  return {
    ...lesson,
    items: lesson.items.map((item) => ({ ...item, dots: parseDots(item.dots) })),
  };
}

/** Check one attempt: the learner's pressed dots against the target cell. */
export function checkAnswer(target, pressedDots) {
  const correct = dotsKey(target.dots) === dotsKey(pressedDots);
  return { correct, expected: dotsKey(target.dots), got: dotsKey(pressedDots) };
}

/**
 * Pick the next item to practise. Items the learner has missed most often
 * come first; ties keep lesson order. `stats` maps char -> { right, wrong }.
 */
export function nextItem(items, stats = {}) {
  const score = (item) => {
    const s = stats[item.char] || { right: 0, wrong: 0 };
    const tries = s.right + s.wrong;
    return tries === 0 ? Infinity : s.right / tries; // unseen first, then weakest
  };
  return items.reduce((best, item) => (best === null || score(item) < score(best) ? item : best), null);
}

/** Record one attempt. Returns a new stats object (no mutation). */
export function recordAttempt(stats, char, correct) {
  const s = stats[char] || { right: 0, wrong: 0 };
  return {
    ...stats,
    [char]: correct ? { ...s, right: s.right + 1 } : { ...s, wrong: s.wrong + 1 },
  };
}

/** Share of correct answers across all items, 0..1. */
export function accuracy(stats) {
  const vals = Object.values(stats);
  const right = vals.reduce((n, s) => n + s.right, 0);
  const total = vals.reduce((n, s) => n + s.right + s.wrong, 0);
  return total === 0 ? 0 : right / total;
}

/** Map keyboard keys to dots (home-row layout, like a Perkins-style keyboard). */
export const KEY_TO_DOT = { f: 1, d: 2, s: 3, j: 4, k: 5, l: 6 };
