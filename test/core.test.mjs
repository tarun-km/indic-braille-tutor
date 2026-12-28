import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "../src/core.js";
import { buildCourse } from "../src/braille.js";
import { sheetSvg, sheetBrf } from "../src/sheets.js";
import { STRINGS } from "../src/strings.js";

const course = buildCourse("hi");
const T = "2026-12-28";
const letter = (t) => course.items.find((i) => i.id === "hi:" + t);
const seeded = () => { let s = 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

test("feedback names missing dots, extra dots and the letter pressed instead", () => {
  const r = C.checkCell([1, 3], [3, 1, 4], course.items);
  assert.deepEqual([r.correct, r.missing, r.extra, r.confusedWith.text], [false, [], [4], "म"]);
  assert.equal(C.checkCell([1, 3], [3, 1]).correct, true);
  assert.deepEqual(C.checkCell([1, 3], [1]).missing, [3]);
});

test("reviews space out across days, not within one day, and reset on a mistake", () => {
  let p = C.record(C.emptyProgress(), "x", "write", true, T);
  p = C.record(p, "x", "write", true, T);
  assert.equal(p.cards.x.write.box, 1);
  assert.equal(p.cards.x.write.due, "2026-12-29");
  p = C.record(p, "x", "write", true, "2026-12-29");
  assert.equal(p.cards.x.write.due, "2026-12-31");
  p = C.record(p, "x", "write", false, "2026-12-31");
  assert.equal(p.cards.x.write.box, 0);
  assert.equal(p.cards.x.write.due, "2026-12-31");
});

test("record does not change its input", () => {
  const p = C.emptyProgress();
  C.record(p, "x", "read", true, T);
  assert.deepEqual(p, C.emptyProgress());
});

test("first session teaches the six dots; the next brings new letters", () => {
  const s = C.buildSession(course, C.emptyProgress(), T, { rng: seeded() });
  assert.deepEqual([...new Set(s.map((x) => x.item.kind))], ["dot"]);
  assert.equal(s.filter((x) => x.type === "learn").length, 6);
  let p = C.emptyProgress();
  for (const i of course.lessons[0].items) p = C.record(p, i.id, "write", true, T);
  const s2 = C.buildSession(course, p, T, { rng: seeded() });
  assert.deepEqual(s2.filter((x) => x.type === "learn").map((x) => x.item.text), ["अ", "आ", "इ", "ई"]);
  assert.ok(s2.some((x) => x.type === "read"));
});

test("a long gap brings reviews only, capped, with no new letters", () => {
  const p = C.demoProgress(course, T);
  const s = C.buildSession(course, p, "2027-03-01", { rng: seeded() });
  assert.equal(s.length, 12);
  assert.ok(s.every((x) => x.type !== "learn"));
});

test("a mistake comes back later, at most twice", () => {
  let steps = [1, 2, 3, 4, 5, 6].map((n) => ({ type: "write", item: n }));
  steps = C.requeue(steps, 0);
  assert.equal(steps[4].item, 1);
  steps = C.requeue(steps, 4);
  const last = steps.findLastIndex((s) => s.item === 1);
  assert.equal(steps[last].retry, 2);
  assert.equal(C.requeue(steps, last).length, steps.length);
});

test("reading choices include the answer once and no look-alike with the same cell", () => {
  const c = C.readChoices(letter("क"), course.items, seeded());
  assert.equal(c.length, 4);
  assert.equal(c.filter((x) => x.text === "क").length, 1);
  assert.equal(new Set(c.map((x) => JSON.stringify(x.cells))).size, 4);
});

test("streak survives until the end of today, and dates cross month and year ends", () => {
  let p = C.emptyProgress();
  for (const d of ["2026-12-30", "2026-12-31", "2027-01-01"]) p = C.record(p, "x", "write", true, d);
  assert.equal(C.streak(p, "2027-01-01"), 3);
  assert.equal(C.streak(p, "2027-01-02"), 3);
  assert.equal(C.streak(p, "2027-01-03"), 0);
});

test("accuracy is per skill, recent, and null when there is no data", () => {
  let p = C.record(C.emptyProgress(), "x", "read", true, T);
  p = C.record(p, "x", "read", false, T);
  assert.equal(C.accuracy(p, "read", T), 0.5);
  assert.equal(C.accuracy(p, "write", T), null);
  assert.equal(C.accuracy(p, "read", "2027-02-01"), null);
});

test("reminder is a valid daily calendar event", () => {
  const ics = C.reminderIcs("07:30", "Practice, braille", new Date(2026, 11, 28));
  assert.match(ics, /DTSTART:20261228T073000\r\n/);
  assert.match(ics, /RRULE:FREQ=DAILY/);
  assert.match(ics, /SUMMARY:Practice\\, braille/);
});

test("mirrored sheet is the exact flip of the normal one", () => {
  const xs = (svg) => [...svg.matchAll(/cx="([\d.]+)"/g)].map((m) => Number(m[1]));
  const a = xs(sheetSvg([letter("क")])), b = xs(sheetSvg([letter("क")], { mirror: true }));
  a.forEach((x, i) => assert.ok(Math.abs(x + b[i] - 148) < 0.02));
});

test("embosser lines fit 40 cells and pages fit 25 lines", () => {
  const brf = sheetBrf(course.items);
  for (const page of brf.trimEnd().split("\f")) {
    const lines = page.trimEnd().split("\r\n");
    assert.ok(lines.length <= 25);
    for (const l of lines) assert.ok(l.length <= 40, l);
  }
});

test("all languages have the same strings and placeholders", () => {
  const holes = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
  for (const lang of Object.keys(STRINGS)) {
    assert.deepEqual(Object.keys(STRINGS[lang]).sort(), Object.keys(STRINGS.en).sort(), lang);
    for (const k of Object.keys(STRINGS.en)) assert.equal(holes(STRINGS[lang][k]), holes(STRINGS.en[k]), `${lang}.${k}`);
  }
});
