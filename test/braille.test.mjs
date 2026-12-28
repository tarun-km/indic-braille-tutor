import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SCRIPTS, toCells, buildCourse, cellBrf, cellChar } from "../src/braille.js";

const liblouis = JSON.parse(readFileSync(new URL("./fixtures/liblouis-cells.json", import.meta.url), "utf8")).cells;
const spec = (text, lang) => toCells(text, lang).map((c) => c.join("")).join("-");

test("every cell agrees with Liblouis, an independent copy of the standard", () => {
  for (const [lang, s] of Object.entries(SCRIPTS)) {
    let checked = 0;
    for (const [ch, dots] of Object.entries({ ...s.vowels, ...s.signs, ...s.consonants })) {
      if (!liblouis[lang][ch]) continue;
      assert.equal(dots, liblouis[lang][ch], `${lang} ${ch}`);
      checked++;
    }
    assert.ok(checked >= 30, `${lang}: only ${checked} cells compared`);
  }
});

test("joining rules: the worked examples printed in the standard", () => {
  assert.equal(spec("क्", "hi"), "4-13");
  assert.equal(spec("क़", "hi"), "5-13");
  assert.equal(spec("कई", "hi"), "13-1-35");
  assert.equal(spec("क़्", "hi"), "4-5-13");
  assert.equal(spec("க்", "ta"), "4-13");
  assert.equal(spec("கஈ", "ta"), "13-1-35");
});

test("letters with their own cell do not follow the general rule", () => {
  assert.equal(spec("क्ष", "hi"), "12345");
  assert.equal(spec("क्ष्", "hi"), "4-12345");
  assert.equal(spec("ज्ञ", "hi"), "156");
  assert.equal(spec("त्र", "hi"), "4-2345-1235");
  assert.equal(spec("ड़", "hi"), "12456");
  assert.equal(spec("\u095C", "hi"), "12456", "single-code form");
  assert.equal(spec("ढ़", "hi"), "5-12456");
});

test("vowel signs follow the consonant; no dot 1 after a sign or halant", () => {
  assert.equal(spec("पानी", "hi"), "1234-345-1345-35");
  assert.equal(spec("हिंदी", "hi"), "125-24-56-145-35");
  assert.equal(spec("भाई", "hi"), "45-345-35");
  assert.equal(spec("அம்மா", "ta"), "1-4-134-134-345");
});

test("Tamil two-part vowel signs work in both Unicode forms", () => {
  assert.equal(spec("கொ", "ta"), "13-1346");
  assert.equal(spec("க\u0BC6\u0BBE", "ta"), "13-1346");
});

test("unknown characters fail loudly instead of teaching something wrong", () => {
  assert.throws(() => toCells("a", "hi"), /No braille cell/);
});

test("course covers every letter once with valid cells", () => {
  for (const lang of ["hi", "ta"]) {
    const c = buildCourse(lang);
    assert.equal(new Set(c.items.map((i) => i.id)).size, c.items.length);
    for (const i of c.items) for (const cell of i.cells) assert.ok(cell.length && cell.every((d) => d >= 1 && d <= 6), i.id);
    const taught = new Set(c.items.filter((i) => i.kind === "letter").map((i) => i.text));
    const missing = Object.keys(SCRIPTS[lang].consonants).filter((ch) => !taught.has(ch));
    assert.deepEqual(missing, lang === "hi" ? ["ळ"] : []); // ळ is Marathi, not Hindi
  }
});

test("words use only cells already taught by that point", () => {
  for (const lang of ["hi", "ta"]) {
    const known = new Set(["1"]);
    for (const l of buildCourse(lang).lessons) {
      if (l.kind === "letter") l.items.forEach((i) => i.cells.forEach((c) => known.add(c.join(""))));
      if (l.kind === "word") for (const i of l.items) for (const c of i.cells) assert.ok(known.has(c.join("")), `${i.text} uses untaught ${c}`);
    }
  }
});

test("braille ASCII and Unicode match the codes printed in the standard", () => {
  const cases = { 345: ">", 24: "I", 35: "9", 1256: "\\", 34: "/", 246: "[", 46: ".", 126: "<", 346: "+", 16: "*", 356: "0",
    25: "3", 23456: ")", 2456: "W", 1246: "$", 123456: "=", 3456: "#", 1456: "?", 2346: "!", 45: "^", 146: "%", 12346: "&", 56: ";", 12456: "]" };
  for (const [d, a] of Object.entries(cases)) assert.equal(cellBrf([...d].map(Number)), a, d);
  assert.equal(cellChar([1, 3]), "⠅");
});
