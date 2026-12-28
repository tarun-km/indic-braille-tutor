// Practice sheets: SVG for printing, BRF for embossers. No DOM, no network.
import { cellBrf } from "./braille.js";

// Millimetres. "standard" follows usual braille spacing; "large" is for beginners and hand-made sheets.
const SIZES = {
  standard: { dot: 2.5, cell: 6, line: 10, r: 0.75 },
  large: { dot: 5, cell: 13, line: 21, r: 1.4 },
};
const WIDTH = 180;

/**
 * One line per item, repeated across the page. `mirror` flips each line so that pressing the dots from the
 * printed side with a pen raises them the right way round on the other side.
 */
export function sheetSvg(items, { size = "large", mirror = false } = {}) {
  const z = SIZES[size];
  const labelW = 32;
  const usable = WIDTH - labelW;
  const rows = items.map((item, row) => {
    const width = item.cells.length * z.cell;
    const times = Math.max(1, Math.floor((usable + z.cell) / (width + z.cell)));
    const dots = [];
    for (let n = 0; n < times; n++) {
      item.cells.forEach((cell, c) => {
        for (const d of cell) {
          const x = n * (width + z.cell) + c * z.cell + (d > 3 ? z.dot : 0) + z.r;
          const y = row * z.line + ((d - 1) % 3) * z.dot + z.r + 1;
          dots.push(`<circle cx="${(mirror ? usable - x : x).toFixed(2)}" cy="${y.toFixed(2)}" r="${z.r}"/>`);
        }
      });
    }
    return `<g>${dots.join("")}</g><text x="${usable + 3}" y="${row * z.line + z.dot * 2}" font-size="5">${item.text}</text>`;
  });
  const h = items.length * z.line + 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}mm" height="${h}mm" viewBox="0 0 ${WIDTH} ${h}" aria-hidden="true">${rows.join("")}</svg>`;
}

/** Embosser file: 40 cells a line, 25 lines a page. Each item is repeated across one line. */
export function sheetBrf(items) {
  const lines = items.map((item) => {
    const word = item.cells.map(cellBrf).join("");
    return Array(Math.max(1, Math.floor(41 / (word.length + 1)))).fill(word).join(" ");
  });
  const spaced = lines.flatMap((l) => [l, ""]).slice(0, -1);
  const pages = [];
  for (let i = 0; i < spaced.length; i += 25) pages.push(spaced.slice(i, i + 25).join("\r\n"));
  return pages.join("\r\n\f") + "\r\n";
}
