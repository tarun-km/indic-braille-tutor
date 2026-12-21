import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDots, dotsKey, buildLesson, checkAnswer, nextItem, recordAttempt, accuracy, KEY_TO_DOT } from "../src/core.js";
import { LESSONS } from "../src/lessons.js";

test("parseDots sorts and rejects bad dots", () => {
  assert.deepEqual(parseDots("1346"), [1, 3, 4, 6]);
  assert.deepEqual(parseDots("31"), [1, 3]);
  assert.throws(() => parseDots("17"));
  assert.throws(() => parseDots("0"));
});

test("dotsKey ignores order and duplicates", () => {
  assert.equal(dotsKey([4, 1, 1]), "14");
});

test("checkAnswer compares sets, not order", () => {
  const target = { dots: [1, 3] };
  assert.equal(checkAnswer(target, [3, 1]).correct, true);
  assert.equal(checkAnswer(target, [1]).correct, false);
  assert.equal(checkAnswer(target, [1, 2, 3]).correct, false);
});

test("every lesson entry parses to valid dots", () => {
  for (const raw of LESSONS) {
    const lesson = buildLesson(raw);
    for (const item of lesson.items) {
      assert.ok(item.dots.length >= 1 && item.dots.length <= 6, `${item.char} has dots ${item.dots}`);
    }
  }
});

test("lesson cells are unique within each lesson", () => {
  for (const raw of LESSONS) {
    const keys = raw.items.map((i) => dotsKey(parseDots(i.dots)));
    assert.equal(new Set(keys).size, keys.length, `duplicate cell in ${raw.id}`);
  }
});

test("nextItem prefers unseen items, then the weakest", () => {
  const items = [{ char: "a" }, { char: "b" }];
  assert.equal(nextItem(items, {}).char, "a");
  const stats = { a: { right: 3, wrong: 0 }, b: { right: 0, wrong: 2 } };
  assert.equal(nextItem(items, stats).char, "b");
});

test("recordAttempt and accuracy do not mutate and count correctly", () => {
  const s0 = {};
  const s1 = recordAttempt(s0, "अ", true);
  const s2 = recordAttempt(s1, "अ", false);
  assert.deepEqual(s0, {});
  assert.deepEqual(s2, { "अ": { right: 1, wrong: 1 } });
  assert.equal(accuracy(s2), 0.5);
  assert.equal(accuracy({}), 0);
});

test("home-row keys map to dots 1-6 in braille order", () => {
  assert.deepEqual(KEY_TO_DOT, { f: 1, d: 2, s: 3, j: 4, k: 5, l: 6 });
});
