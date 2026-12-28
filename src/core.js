// Teaching logic: feedback, spaced review, daily session, statistics. No DOM, no network.

/** Days to wait after reaching each box. Box 0 means "practise again today". */
export const INTERVALS = [0, 1, 2, 4, 8, 16];
export const KNOWN_BOX = 3;
export const SESSION_MINUTES = 10;

export const KEY_TO_DOT = { f: 1, d: 2, s: 3, j: 4, k: 5, l: 6 };

export const cellKey = (dots) => [...new Set(dots)].sort((a, b) => a - b).join("");

/** Local calendar day, "YYYY-MM-DD". Local, not UTC, so a late-evening session counts for that day. */
export function dayKey(date) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}
export function addDays(day, n) {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

/** Compare one pressed cell with the target. Says what is missing, extra, and which letter it was instead. */
export function checkCell(target, pressed, letters = []) {
  const want = new Set(target);
  const got = new Set(pressed);
  const key = cellKey(pressed);
  const correct = cellKey(target) === key;
  return {
    correct,
    missing: [...want].filter((d) => !got.has(d)).sort(),
    extra: [...got].filter((d) => !want.has(d)).sort(),
    confusedWith: correct
      ? null
      : letters.find((i) => i.kind === "letter" && i.cells.length === 1 && cellKey(i.cells[0]) === key) || null,
  };
}

export const emptyProgress = () => ({ version: 1, cards: {}, days: {} });
const emptyTrack = () => ({ box: 0, due: "", right: 0, wrong: 0 });

/** Record a result. skill is "write" or "read". Returns new progress; the input is not changed. */
export function record(progress, id, skill, correct, today) {
  const card = progress.cards[id] || {};
  const t = card[skill] || emptyTrack();
  // At most one promotion a day: repeats inside one sitting are not long-term memory.
  const promoted = t.last === today ? t.box : Math.min(t.box + 1, INTERVALS.length - 1);
  const box = correct ? Math.max(promoted, 1) : 0;
  const next = {
    box,
    due: addDays(today, INTERVALS[box]),
    last: correct ? today : t.last,
    right: t.right + (correct ? 1 : 0),
    wrong: t.wrong + (correct ? 0 : 1),
  };
  const day = progress.days[today] || {};
  const tally = day[skill] || { right: 0, wrong: 0 };
  const field = correct ? "right" : "wrong";
  return {
    ...progress,
    cards: { ...progress.cards, [id]: { ...card, [skill]: next } },
    days: { ...progress.days, [today]: { ...day, [skill]: { ...tally, [field]: tally[field] + 1 } } },
  };
}

/** Letters are written and read; dots and words are only written. */
export const skillsFor = (item) => (item.kind === "letter" ? ["write", "read"] : ["write"]);

export const isStarted = (progress, item) => Boolean(progress.cards[item.id]?.write);

/** The first lesson with an item the learner has not met yet, or null when all are met. */
export const currentLesson = (course, progress) =>
  course.lessons.find((l) => l.items.some((i) => !isStarted(progress, i))) || null;

function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Today's steps: due reviews first (weakest first, at most maxReviews), then new items.
 * New items wait while many reviews are due, so a learner who missed a week is not flooded.
 * With `lesson`, practise just that lesson.
 */
export function buildSession(course, progress, today, { rng = Math.random, maxNew = 4, maxReviews = 12, lesson = null } = {}) {
  const step = (type, item) => ({ type, item });
  if (lesson) {
    const fresh = lesson.items.filter((i) => !isStarted(progress, i));
    return [
      ...fresh.map((i) => step("learn", i)),
      ...shuffle(lesson.items.flatMap((i) => skillsFor(i).map((s) => step(s, i))), rng),
    ];
  }
  const due = course.items
    .flatMap((i) => skillsFor(i).map((s) => ({ i, s, t: progress.cards[i.id]?.[s] })))
    .filter((x) => x.t && x.t.due <= today)
    .sort((a, b) => a.t.box - b.t.box || (a.t.due < b.t.due ? -1 : 1));
  const reviews = due.slice(0, maxReviews).map((x) => step(x.s, x.i));
  const current = currentLesson(course, progress);
  const cap = current?.kind === "dot" ? 6 : maxNew;
  const fresh = current && due.length < maxReviews ? current.items.filter((i) => !isStarted(progress, i)).slice(0, cap) : [];
  return [
    ...shuffle(reviews, rng),
    ...fresh.map((i) => step("learn", i)),
    ...shuffle(fresh.flatMap((i) => skillsFor(i).map((s) => step(s, i))), rng),
  ];
}

/** After a mistake, ask the same thing again a few steps later, at most twice. */
export function requeue(steps, at) {
  const s = steps[at];
  const tries = (s.retry || 0) + 1;
  if (tries > 2) return steps;
  const pos = Math.min(at + 4, steps.length);
  return [...steps.slice(0, pos), { ...s, retry: tries }, ...steps.slice(pos)];
}

const distance = (a, b) => {
  const x = new Set(a.cells.flat()), y = new Set(b.cells.flat());
  return [...x].filter((d) => !y.has(d)).length + [...y].filter((d) => !x.has(d)).length;
};
/** Four choices for a reading question: the answer plus the letters it is easiest to confuse with. */
export function readChoices(item, pool, rng = Math.random, count = 4) {
  const key = JSON.stringify(item.cells);
  const others = shuffle(pool.filter((p) => p.kind === "letter" && JSON.stringify(p.cells) !== key), rng)
    .sort((a, b) => distance(item, a) - distance(item, b));
  return shuffle([item, ...others.slice(0, count - 1)], rng);
}

/** Days in a row with practice. Today not being done yet does not break the streak. */
export function streak(progress, today) {
  let day = progress.days[today] ? today : addDays(today, -1);
  let n = 0;
  while (progress.days[day]) { n++; day = addDays(day, -1); }
  return n;
}

/** Share correct for a skill over the last `span` days, or null when there is nothing to report. */
export function accuracy(progress, skill, today, span = 7) {
  let right = 0, total = 0;
  for (let i = 0; i < span; i++) {
    const t = progress.days[addDays(today, -i)]?.[skill];
    if (t) { right += t.right; total += t.right + t.wrong; }
  }
  return total ? right / total : null;
}

export function lettersKnown(course, progress) {
  const letters = course.items.filter((i) => i.kind === "letter");
  const known = letters.filter((i) => (progress.cards[i.id]?.write?.box || 0) >= KNOWN_BOX);
  return { known: known.length, total: letters.length };
}

/** Repeatable made-up progress for demonstrations: 12 days of practice with a few weak letters. */
export function demoProgress(course, today) {
  let p = emptyProgress();
  const pool = course.items.slice(0, 26);
  for (let back = 12; back >= 1; back--) {
    const day = addDays(today, -back);
    const met = pool.slice(0, Math.min(pool.length, 6 + (12 - back) * 2));
    met.forEach((item, n) => {
      for (const s of skillsFor(item)) {
        const t = p.cards[item.id]?.[s];
        if (!t || t.due <= day) p = record(p, item.id, s, (n * 7 + back * 3) % 11 !== 0, day);
      }
    });
  }
  return p;
}

/** A calendar file with a daily reminder. Phone calendars ring it without our app running. */
export function reminderIcs(time, title, now) {
  const [h, m] = time.split(":");
  const d = dayKey(now).replaceAll("-", "");
  const esc = title.replace(/([\\;,])/g, "\\$1");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Akshar Braille Tutor//EN", "BEGIN:VEVENT",
    "UID:daily-practice@akshar-braille-tutor", `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART:${d}T${h}${m}00`, "DURATION:PT10M", "RRULE:FREQ=DAILY", `SUMMARY:${esc}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", `DESCRIPTION:${esc}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
