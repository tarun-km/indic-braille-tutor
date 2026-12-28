// End-to-end check in real Chrome, and the README screenshots.
//   npm install --no-save playwright-core axe-core
//   npm start            (in another terminal)
//   node scripts/browser-check.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const url = process.env.APP_URL || "http://127.0.0.1:8080/";
const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const shots = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));
const browser = await chromium.launch({ channel: "chrome" });
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: "en-IN" };
const problems = [];

async function open(query = "") {
  const ctx = await browser.newContext(phone);
  const page = await ctx.newPage();
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
  await page.goto(url + query);
  return { ctx, page };
}
async function audit(page, name) {
  await page.addScriptTag({ path: axePath });
  const bad = await page.evaluate(() => axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] }).then((r) => r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)));
  bad.forEach((b) => problems.push(`axe ${name}: ${b}`));
  const wide = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll("#app *")].map((e) => Math.ceil(e.getBoundingClientRect().right) - 391)));
  if (wide > 0) problems.push(`${name}: page is ${wide}px too wide: ${await page.evaluate(() => [...document.querySelectorAll("#app *")].filter((e) => e.getBoundingClientRect().right > 391).slice(0, 4).map((e) => `${e.tagName}.${e.className} ${e.textContent.slice(0, 20)}`).join(" / "))}`);
  const small = await page.evaluate(() => [...document.querySelectorAll("button, select, input:not([type=radio])")].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 47.5 || r.width < 47.5; }).map((e) => e.id || e.textContent));
  if (small.length) problems.push(`${name}: small targets ${small}`);
}
const shot = async (page, name, fullPage = false) => {
  // The menu sticks to the bottom of the window; in a full-page picture it would float over the content.
  if (fullPage) await page.addStyleTag({ content: "nav { position: static !important; }" });
  await page.screenshot({ path: `${shots}${name}.png`, fullPage });
};
const button = (page, name) => page.getByRole("button", { name, exact: true });
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("akshar-braille-tutor-v1")));
/** The right dots for the current step, taken from the prompt or from the course data. */
const target = (page) => page.evaluate(async () => {
  const { buildCourse } = await import("./src/braille.js");
  const text = document.querySelector(".glyph").textContent;
  return buildCourse("hi").items.find((i) => i.text === text).cells;
});
async function solve(page, input = "tap") {
  const answers = page.locator(".answer");
  if (await answers.count()) {
    const list = (await page.locator("h1").textContent()).match(/[\d, ]+(?=\.)/)[0].replace(/\D/g, "");
    const names = await page.evaluate(async (key) => {
      const { buildCourse } = await import("./src/braille.js");
      return buildCourse("hi").items.filter((i) => i.kind === "letter" && i.cells.flat().join("") === key).map((i) => i.text);
    }, list);
    await answers.filter({ hasText: new RegExp(`^(${names.join("|")})$`) }).first().click();
  } else {
    for (const cell of await target(page)) {
      if (input === "keys") {
        const k = { 1: "f", 2: "d", 3: "s", 4: "j", 5: "k", 6: "l" };
        for (const d of cell) await page.keyboard.down(k[d]);
        for (const d of cell) await page.keyboard.up(k[d]);
      } else {
        for (const d of cell) await button(page, `Dot ${d}`).click();
        await button(page, "Done").click();
      }
    }
  }
  await button(page, "Next").waitFor();
}

async function learner() {
  // 1. A new learner: welcome, then the whole first session, by tapping.
  const { ctx, page } = await open();
  await audit(page, "welcome");
  await shot(page, "01-welcome");
  await button(page, "Start").click();
  await audit(page, "home-new");
  await button(page, "Start practice").click();
  const count = async () => Number((await page.locator(".bar span").textContent()).match(/of (\d+)/)[1]);
  assert.equal(await count(), 12);
  for (let i = 0; i < 12; i++) { await solve(page); await button(page, "Next").click(); }
  assert.match(await page.locator(".score").textContent(), /6 of 6/);
  await button(page, "Back to home").click();

  // 2. Second session, by keyboard, with one mistake on purpose.
  await button(page, "Start practice").click();
  assert.match(await page.locator("h1").textContent(), /अ is dot 1/);
  await page.keyboard.down("s"); await page.keyboard.up("s");
  assert.match(await page.locator(".feedback").textContent(), /Not quite\. Missing: dot 1\. Not needed: dot 3\./);
  await audit(page, "practice-mistake");
  let sawRead = false;
  while (!(await page.locator(".score").count())) {
    if (!sawRead && (await page.locator(".answer").count())) { sawRead = true; await audit(page, "practice-read"); }
    await solve(page, "keys");
    assert.equal(await page.evaluate(() => document.activeElement.id), "next");
    await page.keyboard.press("Enter");
}
assert.ok(sawRead);
await audit(page, "finish");
await button(page, "Back to home").click();

// 3. Progress survives a reload, and the app opens with no network.
const before = await saved(page);
assert.ok(before.progress.cards["hi:अ"].write.right > 0 && before.progress.cards["hi:अ"].read.right > 0);
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload();
await ctx.setOffline(true);
await page.reload();
assert.equal(await page.locator("h1").textContent(), "Today");
assert.deepEqual((await saved(page)).progress, before.progress);
await ctx.setOffline(false);

// 4. Chord mode with real multi-touch: three fingers down, answer on the last lift.
await button(page, "Settings").click();
await page.getByRole("switch", { name: "Press all dots together" }).click();
await button(page, "Lessons").click();
await page.locator(".row").nth(2).click();
const cdp = await ctx.newCDPSession(page);
const wanted = (await target(page))[0];
const points = [];
for (const d of wanted) { const b = await page.locator(`#dot-${d}`).boundingBox(); points.push({ x: b.x + b.width / 2, y: b.y + b.height / 2, id: d }); }
for (let i = 1; i <= points.length; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points.slice(0, i) });
assert.equal(await page.locator('.dot[aria-pressed="true"]').count(), wanted.length);
await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
await button(page, "Next").waitFor();
await ctx.close();
}

async function demoScreens() {
  // 5. Demo progress: screenshots, and it must never overwrite the learner's own.
  const demo = await open("?demo=1");
  const d = demo.page;
  await audit(d, "home-demo"); await shot(d, "02-home");
  await button(d, "Lessons").click(); await audit(d, "lessons"); await shot(d, "03-lessons");
  await d.locator(".row").nth(4).click(); 
  while (await d.locator(".answer").count()) { await solve(d); await button(d, "Next").click(); }
  await button(d, "Dot 1").click(); await button(d, "Dot 3").click();
  await shot(d, "04-practice-write");
  await button(d, "Dot 5").click(); await button(d, "Done").click();
  await shot(d, "05-practice-feedback");
  await audit(d, "practice-write");
  while (!(await d.locator(".answer").count())) { await solve(d); await button(d, "Next").click(); }
  await shot(d, "06-practice-read");
  await button(d, "Stop").click(); await shot(d, "07-finish"); await button(d, "Back to home").click();
  assert.deepEqual((await saved(d))?.progress?.cards ?? {}, {});
  await button(d, "Sheets").click();
  await d.locator("#sheet-lesson").selectOption("4");
  await audit(d, "sheets");
  await shot(d, "08-sheets", true);
  const [brf] = await Promise.all([d.waitForEvent("download"), button(d, "Save embosser file (BRF)").click()]);
  assert.equal(brf.suggestedFilename(), "braille-hi-lesson-4.brf");
  await button(d, "Settings").click(); await audit(d, "settings");
  await shot(d, "09-settings", true);

  await demo.ctx.close();
}

// 6. Every language, dark colours and the largest text still fit and pass.
async function largeText(ui) {
  const { ctx, page: d } = await open("?demo=1");
  await d.locator("nav button").nth(3).click();
  await d.locator(`input[name="ui"][value="${ui}"]`).check({ force: true });
  await d.locator('input[name="size"][value="3"]').check({ force: true });
  await d.locator("#set-dark").click();
  for (const tab of [1, 2, 3, 0]) { await d.locator("nav button").nth(tab).click(); await audit(d, `${ui} largest dark tab ${tab}`); }
  if (ui === "ta") await shot(d, "10-home-tamil-dark-large");
  await d.locator(".hero .btn").click();
  await audit(d, `${ui} largest dark practice`);
  await ctx.close();
}

// The parts use separate browser profiles, so they can run side by side.
const results = await Promise.allSettled([learner(), demoScreens(), largeText("en"), largeText("hi"), largeText("ta")]);
for (const x of results) if (x.status === "rejected") problems.push(String(x.reason?.message || x.reason).slice(0, 500));
await browser.close();

console.log(problems.length ? problems.join("\n") : "Browser check passed.");
process.exitCode = problems.length ? 1 : 0;
