// Hindi (Devanagari) lesson data, Bharati Braille.
//
// Source: "Bharti Braille 2.1" (NIEPVD, Jan 2026), Complete Devanagari table, Swarakshar and Vyanjan sections.
// Dot numbers are copied from that table. Entries were read from the PDF text layer and are NOT yet
// checked by a braille expert. Review every cell before any learner relies on this data.

export const LESSONS = [
  {
    id: "hi-1-swarakshar",
    title: "Hindi vowels (swarakshar)",
    items: [
      { char: "अ", name: "a", dots: "1" },
      { char: "आ", name: "aa", dots: "345" },
      { char: "इ", name: "i", dots: "24" },
      { char: "ई", name: "ii", dots: "35" },
      { char: "उ", name: "u", dots: "136" },
      { char: "ऊ", name: "uu", dots: "1256" },
      { char: "ए", name: "e", dots: "15" },
      { char: "ऐ", name: "ai", dots: "34" },
      { char: "ओ", name: "o", dots: "135" },
      { char: "औ", name: "au", dots: "246" },
    ],
  },
  {
    id: "hi-2-vyanjan-a",
    title: "Hindi consonants, first ten",
    items: [
      { char: "क", name: "ka", dots: "13" },
      { char: "ख", name: "kha", dots: "46" },
      { char: "ग", name: "ga", dots: "1245" },
      { char: "घ", name: "gha", dots: "126" },
      { char: "ङ", name: "nga", dots: "346" },
      { char: "च", name: "cha", dots: "14" },
      { char: "छ", name: "chha", dots: "16" },
      { char: "ज", name: "ja", dots: "245" },
      { char: "झ", name: "jha", dots: "356" },
      { char: "ञ", name: "nya", dots: "25" },
    ],
  },
];
