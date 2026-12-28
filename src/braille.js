// Bharati braille data and translation. No DOM, no network.
//
// Source of every cell: "Bharti Braille 2.1" (NIEPVD, Government of India, January 2026), complete
// Devanagari and Tamil tables. test/braille.test.mjs checks them against Liblouis as a second source.
// DRAFT: the lesson order and word lists still need review by a braille teacher.

const cells = (spec) => spec.split("-").map((c) => [...c].map(Number));
const table = (text) =>
  Object.fromEntries(text.trim().split(/\s+/).map((pair) => {
    const [char, spec] = pair.split("=");
    return [char, spec];
  }));

const DEVANAGARI = {
  vowels: table(`अ=1 आ=345 इ=24 ई=35 उ=136 ऊ=1256 ऋ=5-1235 ए=15 ऐ=34 ऑ=1346 ओ=135 औ=246`),
  signs: table(`ा=345 ि=24 ी=35 ु=136 ू=1256 ृ=5-1235 े=15 ै=34 ॉ=1346 ो=135 ौ=246 ँ=3 ं=56 ः=6`),
  consonants: table(`क=13 ख=46 ग=1245 घ=126 ङ=346 च=14 छ=16 ज=245 झ=356 ञ=25 ट=23456 ठ=2456 ड=1246
    ढ=123456 ण=3456 त=2345 थ=1456 द=145 ध=2346 न=1345 प=1234 फ=124 ब=12 भ=45 म=134 य=13456 र=1235
    ल=123 ळ=456 व=1236 श=146 ष=12346 स=234 ह=125`),
  // Two-part letters that have their own cell instead of the usual nukta or conjunct rule.
  special: { "क्ष": "12345", "ज्ञ": "156", "ड़": "12456", "ढ़": "5-12456" },
  virama: "्",
  nukta: "़",
};

const TAMIL = {
  vowels: table(`அ=1 ஆ=345 இ=24 ஈ=35 உ=136 ஊ=1256 எ=26 ஏ=15 ஐ=34 ஒ=1346 ஓ=135 ஔ=246`),
  signs: table(`ா=345 ி=24 ீ=35 ு=136 ூ=1256 ெ=26 ே=15 ை=34 ொ=1346 ோ=135 ௌ=246 ஃ=6`),
  consonants: table(`க=13 ங=346 ச=14 ஜ=245 ஞ=25 ட=23456 ண=3456 த=2345 ந=1345 ன=56 ப=1234 ம=134 ய=13456
    ர=1235 ற=12456 ல=123 ள=456 ழ=12356 வ=1236 ஷ=12346 ஸ=234 ஹ=125`),
  special: { "க்ஷ": "12345" },
  virama: "்",
  nukta: null,
};

export const SCRIPTS = { hi: DEVANAGARI, ta: TAMIL };

/**
 * Translate a word to a list of cells, each a sorted list of dots, by the joining rules in the standard:
 * halant (dot 4) and nukta (dot 5) go BEFORE their consonant, and a full vowel after a bare
 * consonant is separated from it by dot 1.
 */
export function toCells(text, lang) {
  const s = SCRIPTS[lang];
  // NFD splits ड़ into ड + nukta but also splits Tamil two-part vowel signs; NFC keeps those joined.
  const src = lang === "hi" ? text.normalize("NFD") : text.normalize("NFC");
  const special = Object.entries(s.special).map(([k, v]) => [lang === "hi" ? k.normalize("NFD") : k, v]);
  const out = [];
  let afterBareConsonant = false;
  for (let i = 0; i < src.length; ) {
    const sp = special.find(([k]) => src.startsWith(k, i));
    const ch = src[i];
    if (sp || s.consonants[ch]) {
      let spec = sp ? sp[1] : s.consonants[ch];
      i += sp ? sp[0].length : 1;
      if (s.nukta && src[i] === s.nukta) { spec = "5-" + spec; i++; }
      const halant = src[i] === s.virama;
      if (halant) { spec = "4-" + spec; i++; }
      out.push(...cells(spec));
      afterBareConsonant = !halant;
      continue;
    }
    if (s.vowels[ch]) {
      if (afterBareConsonant) out.push([1]);
      out.push(...cells(s.vowels[ch]));
    } else if (s.signs[ch]) {
      out.push(...cells(s.signs[ch]));
    } else {
      throw new Error(`No braille cell for "${ch}" in "${text}"`);
    }
    afterBareConsonant = false;
    i++;
  }
  return out;
}

/** Unicode braille character for one cell. */
export const cellChar = (dots) => String.fromCodePoint(0x2800 + dots.reduce((n, d) => n | (1 << (d - 1)), 0));

// North American Braille ASCII, in order of the dot bitmask. Embossers read this.
const ASCII = " A1B'K2L@CIF/MSP\"E3H9O6R^DJG>NTQ,*5<-U8V.%[$+X!&;:4\\0Z7(_?W]#Y)=";
export const cellBrf = (dots) => ASCII[dots.reduce((n, d) => n | (1 << (d - 1)), 0)];

const group = (key, kind, list) => ({ key, kind, list: list.split(" ") });

// Lesson order. `key` names a title in strings.js.
const COURSE = {
  hi: [
    group("vowels", "letter", "अ आ इ ई"),
    group("vowels", "letter", "उ ऊ ए ऐ"),
    group("vowels", "letter", "ओ औ ऋ"),
    group("consonants", "letter", "क ख ग घ"),
    group("consonants", "letter", "च छ ज झ"),
    group("words", "word", "आज एक चख"),
    group("consonants", "letter", "ट ठ ड ढ ण"),
    group("consonants", "letter", "त थ द ध न"),
    group("words", "word", "दाद तीन जूता नाक"),
    group("consonants", "letter", "प फ ब भ म"),
    group("consonants", "letter", "य र ल व"),
    group("words", "word", "घर नमक पानी चाय कमल दवा"),
    group("consonants", "letter", "श ष स ह"),
    group("extras", "letter", "ं ँ ः ्"),
    group("extras", "letter", "ड़ ढ़ क्ष ज्ञ ङ ञ"),
    group("words", "word", "हिंदी सड़क बस्ता माँ कई नमस्ते"),
  ],
  ta: [
    group("vowels", "letter", "அ ஆ இ ஈ"),
    group("vowels", "letter", "உ ஊ எ ஏ"),
    group("vowels", "letter", "ஐ ஒ ஓ ஔ"),
    group("consonants", "letter", "க ங ச ஞ"),
    group("consonants", "letter", "ட ண த ந"),
    group("consonants", "letter", "ப ம ய ர"),
    group("extras", "letter", "் ஃ"),
    group("words", "word", "படம் மரம் பணம் தாய்"),
    group("consonants", "letter", "ல வ ழ ள"),
    group("consonants", "letter", "ற ன"),
    group("words", "word", "பால் வீடு தமிழ் அம்மா அப்பா"),
    group("extras", "letter", "ஜ ஷ ஸ ஹ"),
  ],
};

function makeItem(lang, kind, text) {
  const s = SCRIPTS[lang];
  const alone = text === s.virama ? [[4]] : toCells(text, lang);
  return { id: `${lang}:${text}`, kind, text, lang, cells: alone };
}

/** The whole course: lesson 0 teaches the six dot positions, then letters and words. */
export function buildCourse(lang) {
  const dots = [1, 2, 3, 4, 5, 6].map((d) => ({ id: `dot:${d}`, kind: "dot", text: String(d), lang, cells: [[d]] }));
  const lessons = [{ index: 0, key: "cell", kind: "dot", items: dots }];
  for (const g of COURSE[lang]) {
    lessons.push({ index: lessons.length, key: g.key, kind: g.kind, items: g.list.map((t) => makeItem(lang, g.kind, t)) });
  }
  return { lang, lessons, items: lessons.flatMap((l) => l.items) };
}
