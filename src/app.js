// Screens and input. Teaching decisions live in core.js, words in strings.js.
import { buildCourse } from "./braille.js";
import * as C from "./core.js";
import { sheetSvg, sheetBrf } from "./sheets.js";
import { STRINGS } from "./strings.js";
import { speak, hush, hasVoice, playDots, buzz } from "./speech.js";

const KEY = "akshar-braille-tutor-v1";
const root = document.getElementById("app");
const live = document.getElementById("live");
const courses = { hi: buildCourse("hi"), ta: buildCourse("ta") };

// ---------- saved state ----------
const DEFAULTS = {
  ready: false, ui: "en", braille: "hi", voice: "app", rate: "normal",
  chord: false, keys: true, size: 1, dark: false, reminder: "08:00",
};
let settings = { ...DEFAULTS };
let progress = C.emptyProgress();
let demo = null; // demo progress is never saved over the learner's own
let saveOk = true;
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved) {
    settings = { ...DEFAULTS, ...saved.settings };
    if (saved.progress?.version === 1) progress = saved.progress;
  } else {
    const nav = navigator.language.slice(0, 2);
    if (STRINGS[nav]) settings.ui = nav;
    if (courses[nav]) settings.braille = nav;
  }
} catch { saveOk = false; }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ settings, progress })); saveOk = true; }
  catch { saveOk = false; }
}
const today = () => C.dayKey(new Date());
const course = () => courses[settings.braille];
const shown = () => demo || progress;
function setProgress(p) { if (demo) demo = p; else { progress = p; save(); } }

// ---------- text ----------
function t(key, vars = {}) {
  return STRINGS[settings.ui][key].replace(/\{(\w+)\}/g, (_, k) => vars[k]);
}
const lookup = (key, char) =>
  STRINGS[settings.ui][key].split(";").map((p) => p.split("=")).find(([k]) => k === char)?.[1];

/** A sign with no sound of its own is spoken by name, in the app language. */
function spokenItem(item) {
  const name = item.kind === "dot" ? item.text : lookup("signNames", item.text);
  return name ? { text: name, lang: settings.ui } : { text: item.text, lang: item.lang };
}
const itemLabel = (item) => {
  const name = lookup("signNames", item.text);
  return name ? `${item.text} (${name})` : item.text;
};
const dotsText = (cells) =>
  cells.map((c) => t(c.length === 1 ? "dot" : "dots", { list: c.join(", ") })).join(t("then"));

/** Fill a string whose {letter} is an item: gives the screen text and the pieces to speak. */
function phrase(key, item, vars = {}) {
  const [before, after = ""] = t(key, { ...vars, letter: "\u0001" }).split("\u0001");
  const text = before + (item ? itemLabel(item) : "") + after;
  const parts = item ? [{ text: before, lang: settings.ui }, spokenItem(item), { text: after, lang: settings.ui }] : [{ text, lang: settings.ui }];
  return { text, parts: parts.filter((p) => /[\p{L}\p{N}]/u.test(p.text)) };
}
const plain = (text) => ({ text, parts: [{ text, lang: settings.ui }] });
const join = (...ps) => ({ text: ps.map((p) => p.text).join(" "), parts: ps.flatMap((p) => p.parts) });

const rate = () => ({ slow: 0.7, normal: 1, fast: 1.4 })[settings.rate];
/** Speak through one channel only, so a screen reader and the app never talk over each other. */
function say(p) {
  if (settings.voice === "app") speak(p.parts, rate());
  else { live.textContent = ""; setTimeout(() => { live.textContent = p.text; }, 60); }
}

// ---------- DOM ----------
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (["value", "checked", "innerHTML"].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
const btn = (label, onclick, cls = "", props = {}) => h("button", { type: "button", class: `btn ${cls}`, onclick, ...props }, label);
const cellSvg = (dots, cls = "cell") => {
  const c = [1, 2, 3, 4, 5, 6].map((d) => {
    const on = dots.includes(d);
    return `<circle cx="${d > 3 ? 28 : 12}" cy="${12 + ((d - 1) % 3) * 16}" r="${on ? 6 : 2.5}" class="${on ? "on" : "off"}"/>`;
  });
  return h("span", { class: cls, "aria-hidden": "true", innerHTML: `<svg viewBox="0 0 40 56">${c.join("")}</svg>` });
};
function download(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  h("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

let view = "home";
function show(next, focus = true) {
  view = next;
  document.documentElement.lang = settings.ui;
  document.documentElement.dataset.size = settings.size;
  document.documentElement.dataset.theme = settings.dark ? "dark" : "light";
  document.title = `${t({ home: "home", practice: "practice", welcome: "welcomeTitle", finish: "finished" }[next] || next)} - ${t("appName")}`;
  const body = SCREENS[next]();
  const tabs = ["home", "lessons", "sheets", "settings"];
  root.replaceChildren(
    ...(demo && next !== "practice" ? [h("p", { class: "banner" }, t("demoOn"), btn(t("demoExit"), () => { demo = null; show("home"); }, "small"))] : []),
    h("main", { class: `screen ${next}` }, body),
    ...(tabs.includes(next) ? [h("nav", { "aria-label": t("nav") }, tabs.map((v) =>
      h("button", { type: "button", "aria-current": v === next ? "page" : undefined, onclick: () => { hush(); show(v); } }, t(v))))] : []),
  );
  if (focus) { root.querySelector("h1")?.focus({ preventScroll: true }); scrollTo(0, 0); }
}
const h1 = (text, cls = "") => h("h1", { tabindex: "-1", class: cls }, text);

// Without a screen reader, the app names each control as it gets focus.
root.addEventListener("focusin", (e) => {
  if (settings.voice !== "app" || !e.target.matches("button, select, input")) return;
  if (!e.target.matches(":focus-visible")) return;
  const lang = e.target.lang || settings.ui;
  speak([{ text: e.target.getAttribute("aria-label") || e.target.labels?.[0]?.innerText || e.target.innerText, lang }], rate());
});

// ---------- form controls ----------
function choice(legend, name, options, value, onpick) {
  return h("fieldset", { class: "choice" }, h("legend", {}, legend), h("div", { class: "options" }, options.map(([v, label, lang]) =>
    h("label", { lang }, h("input", { type: "radio", name, value: v, checked: v === value, onchange: () => onpick(v) }), h("span", {}, label)))));
}
function toggle(label, help, checked, onpick, id) {
  return h("div", { class: "toggle" },
    h("label", { for: id }, label),
    h("input", { type: "checkbox", role: "switch", id, checked, "aria-describedby": help ? `${id}-help` : undefined, onchange: (e) => onpick(e.target.checked) }),
    help && h("p", { id: `${id}-help`, class: "help" }, help));
}
/** Change a setting and redraw, keeping focus on the same control. */
function set(key, value) {
  settings = { ...settings, [key]: value };
  save();
  const a = document.activeElement;
  const sel = a?.id ? `#${a.id}` : a?.name ? `[name="${a.name}"]:checked` : null;
  const y = scrollY;
  show(view, false);
  if (sel) root.querySelector(sel)?.focus({ preventScroll: true });
  scrollTo(0, y);
}
const uiChoice = () => choice(t("chooseUi"), "ui", Object.keys(STRINGS).map((l) => [l, STRINGS[l].langName, l]), settings.ui, (v) => set("ui", v));
const brailleChoice = () => choice(t("chooseBraille"), "braille", [["hi", t("brailleHi")], ["ta", t("brailleTa")]], settings.braille, (v) => set("braille", v));
const voiceChoice = (legend, app, reader) => choice(legend, "voice", [["app", t(app)], ["reader", t(reader)]], settings.voice, (v) => set("voice", v));
function voiceWarning() {
  const lang = settings.braille;
  return hasVoice(lang) === false && h("p", { class: "note" }, t("voiceMissing", { lang: t(lang === "hi" ? "brailleHi" : "brailleTa") }));
}

// ---------- screens ----------
const stat = (label, value) => h("div", { class: "stat" }, h("dt", {}, label), h("dd", {}, value));
const pct = (skill) => {
  const a = C.accuracy(shown(), skill, today());
  return a === null ? t("noData") : t("percent", { n: Math.round(a * 100) });
};
const lessonTitle = (l) => (l.index ? `${t("lessonNo", { n: l.index })}: ${t(l.key)}` : t(l.key));

const SCREENS = {
  welcome: () => [
    h("p", { class: "eyebrow" }, t("appName")),
    h1(t("welcomeTitle"), "big"),
    h("p", { class: "lead" }, t("tagline")),
    uiChoice(), brailleChoice(), voiceChoice(t("readerQ"), "readerNo", "readerYes"),
    btn(t("start"), () => {
      settings.ready = true; save(); show("home");
      say(plain(`${t("tagline")} ${t("startToday")}.`));
    }, "primary huge"),
    h("p", { class: "note" }, t("draft")),
  ],

  home: () => {
    const p = shown();
    const steps = C.buildSession(course(), p, today());
    const k = C.lettersKnown(course(), p);
    return [
      h("p", { class: "eyebrow" }, t("appName")),
      h1(t("today"), "big"),
      steps.length
        ? h("section", { class: "card hero" },
            h("div", { class: "peek", "aria-hidden": "true" }, [...new Set(steps.map((s) => s.item))].slice(0, 4).map((i) => cellSvg(i.cells[0]))),
            h("p", {}, t("todayPlan", { n: steps.length })),
            btn(t("startToday"), () => startSession(steps), "dark huge"))
        : h("section", { class: "card hero" }, h("p", {}, t("allDone")), btn(t("lessons"), () => show("lessons"), "dark huge")),
      h("dl", { class: "stats" },
        stat(t("streak"), String(C.streak(p, today()))),
        stat(t("known"), t("knownValue", { n: k.known, total: k.total })),
        stat(t("writeAcc"), pct("write")),
        stat(t("readAcc"), pct("read"))),
      !saveOk && h("p", { class: "note", role: "alert" }, t("saveFailed")),
      voiceWarning(),
      h("p", { class: "note" }, t("draft")),
    ];
  },

  lessons: () => [
    h1(t("lessons"), "big"),
    h("ol", { class: "list" }, course().lessons.map((l) => {
      const met = l.items.filter((i) => C.isStarted(shown(), i)).length;
      return h("li", {}, h("button", { type: "button", class: met === l.items.length ? "row met" : "row", onclick: () => startSession(C.buildSession(course(), shown(), today(), { lesson: l })) },
        h("span", { class: "row-title" }, lessonTitle(l)),
        h("span", { class: "row-chars", lang: l.kind === "dot" ? undefined : settings.braille }, l.items.map((i) => i.text).join("  ")),
        h("span", { class: "row-meta" }, t("lessonMet", { n: met, total: l.items.length }))));
    })),
  ],

  practice: () => practiceScreen(),
  finish: () => finishScreen(),

  sheets: () => {
    const lessons = course().lessons.filter((l) => l.kind !== "dot");
    const l = lessons.find((x) => x.index === sheet.lesson) || lessons[0];
    const redraw = (k, v) => { sheet[k] = v; set("ui", settings.ui); };
    return [
      h1(t("sheets"), "big"),
      h("p", { class: "lead" }, t("sheetsIntro")),
      h("label", { class: "field", for: "sheet-lesson" }, t("sheetLesson"),
        h("select", { id: "sheet-lesson", onchange: (e) => redraw("lesson", Number(e.target.value)) },
          lessons.map((x) => h("option", { value: String(x.index), selected: x === l }, `${lessonTitle(x)} (${x.items.map((i) => i.text).join(" ")})`)))),
      choice(t("sheetSize"), "sheet-size", [["large", t("sizeLarge")], ["standard", t("sizeStandard")]], sheet.size, (v) => redraw("size", v)),
      toggle(t("sheetMirror"), t("sheetMirrorHelp"), sheet.mirror, (v) => redraw("mirror", v), "sheet-mirror"),
      h("div", { class: "actions" },
        btn(t("print"), () => print(), "primary"),
        btn(t("downloadBrf"), () => download(`braille-${settings.braille}-lesson-${l.index}.brf`, "text/plain", sheetBrf(l.items)))),
      h("section", { class: "paper", "aria-label": t("preview") },
        h("p", { class: "paper-title" }, lessonTitle(l)),
        h("p", { class: "sr" }, t("sheetSummary", { n: l.items.length, list: l.items.map(itemLabel).join(", ") })),
        h("div", { innerHTML: sheetSvg(l.items, sheet) })),
    ];
  },

  settings: () => [
    h1(t("settings"), "big"),
    uiChoice(), brailleChoice(), voiceChoice(t("voice"), "voiceApp", "voiceReader"),
    choice(t("speed"), "rate", ["slow", "normal", "fast"].map((v) => [v, t(v)]), settings.rate, (v) => set("rate", v)),
    btn(t("testVoice"), () => { speak([{ text: t("tagline"), lang: settings.ui }, { text: course().items[6].text, lang: settings.braille }], rate()); playDots([1, 2, 3, 4, 5, 6]); }),
    voiceWarning(),
    toggle(t("chord"), t("chordHelp"), settings.chord, (v) => set("chord", v), "set-chord"),
    toggle(t("keys"), null, settings.keys, (v) => set("keys", v), "set-keys"),
    choice(t("textSize"), "size", [1, 2, 3].map((n) => [n, t(`size${n}`)]), settings.size, (v) => set("size", v)),
    toggle(t("dark"), null, settings.dark, (v) => set("dark", v), "set-dark"),
    h("label", { class: "field", for: "set-reminder" }, t("reminder"),
      h("input", { type: "time", id: "set-reminder", value: settings.reminder, onchange: (e) => { if (e.target.value) { settings.reminder = e.target.value; save(); } } })),
    btn(t("addReminder"), () => download("braille-reminder.ics", "text/calendar", C.reminderIcs(settings.reminder, `${t("appName")}: ${t("startToday")}`, new Date()))),
    h("p", { class: "help" }, t("reminderHelp")),
    h("h2", {}, t("data")),
    h("p", { class: "help" }, t("dataHelp")),
    btn(t("showDemo"), () => { demo = C.demoProgress(course(), today()); show("home"); }),
    resetting
      ? h("div", { class: "card confirm" }, h("p", { id: "sure" }, t("resetSure")),
          h("div", { class: "actions" },
            btn(t("cancel"), () => { resetting = false; show("settings"); }, "", { id: "reset-cancel", "aria-describedby": "sure" }),
            btn(t("resetYes"), () => { resetting = false; demo = null; progress = C.emptyProgress(); save(); show("home"); say(plain(t("resetDone"))); }, "danger")))
      : btn(t("reset"), () => { resetting = true; show("settings", false); document.getElementById("reset-cancel").focus(); }, "danger"),
  ],
};
let resetting = false;
const sheet = { lesson: 1, size: "large", mirror: false };

// ---------- practice ----------
let s = null; // the running session

function startSession(steps) {
  if (!steps.length) return show("home");
  s = { steps, at: 0, began: Date.now(), right: 0, total: 0, weak: [] };
  openStep();
}
function openStep() {
  const step = s.steps[s.at];
  Object.assign(s, { step, cell: 0, clean: true, pressed: new Set(), state: "ask", feedback: null, choices: null });
  if (step.type === "read") {
    const met = course().items.filter((i) => i.kind === "letter" && C.isStarted(shown(), i));
    const lesson = course().lessons.find((l) => l.items.includes(step.item));
    s.choices = C.readChoices(step.item, met.length >= 6 ? met : course().lessons.slice(1, lesson.index + 2).flatMap((l) => l.items));
  }
  show("practice"); // focuses the prompt heading, which a screen reader reads out by itself
  if (settings.voice === "app") announce();
  else dotSounds();
}
function promptPhrase() {
  const { step } = s;
  const { item } = step;
  const vars = { dots: dotsText(item.cells) };
  if (step.type === "read") return phrase("readPrompt", null, vars);
  if (item.kind === "dot") {
    const p = phrase("dotPrompt", item);
    return s.at === 0 ? join(plain(t("cellIntro")), p) : p;
  }
  const p = phrase(step.type === "learn" ? "learnPrompt" : "writePrompt", item, vars);
  const m = item.kind === "word" && lookup("meanings", item.text);
  return m ? { text: `${p.text} (${m})`, parts: [...p.parts, { text: m, lang: settings.ui }] } : p;
}
function announce() {
  const p = s.feedback || promptPhrase();
  say(p);
  dotSounds();
}
function dotSounds() {
  if (s.step.type !== "write" && s.state === "ask") playDots(s.step.item.cells[s.cell]);
}
function mark(correct) {
  const { step } = s;
  if (step.type === "learn") return;
  if (!step.retry) { s.total++; if (correct) s.right++; }
  if (!correct && !s.weak.includes(step.item)) s.weak.push(step.item);
  setProgress(C.record(shown(), step.item.id, step.type, correct, today()));
  if (!correct) s.steps = C.requeue(s.steps, s.at);
}
function submitCell() {
  if (s.state !== "ask") return;
  const { item, type } = s.step;
  const pressed = [...s.pressed].sort();
  if (!pressed.length) { s.feedback = plain(t("noDots")); refresh(); return say(s.feedback); }
  const target = item.cells[s.cell];
  const r = C.checkCell(target, pressed, course().items);
  s.pressed.clear();
  buzz(r.correct);
  if (!r.correct) {
    s.clean = false;
    const bits = [plain(t("notQuite"))];
    // Name the letter pressed only if the learner has met it; otherwise it is noise.
    if (item.kind !== "dot" && r.confusedWith && C.isStarted(shown(), r.confusedWith)) bits.push(phrase("thatWas", r.confusedWith));
    if (r.missing.length) bits.push(plain(t("missing", { dots: dotsText([r.missing]) })));
    if (r.extra.length) bits.push(plain(t("extra", { dots: dotsText([r.extra]) })));
    bits.push(plain(t("tryNow", { dots: dotsText([target]) })));
    s.feedback = { ...join(...bits), tone: "bad" };
  } else if (s.cell + 1 < item.cells.length) {
    s.cell++;
    s.feedback = join(plain(t("correct")), plain(t("cellOf", { n: s.cell + 1, total: item.cells.length })));
    if (type === "learn") s.feedback = join(s.feedback, plain(t("tryNow", { dots: dotsText([item.cells[s.cell]]) })));
  } else {
    mark(s.clean);
    s.state = "done";
    s.feedback = { ...(item.kind === "dot" ? plain(t("correct")) : phrase("correctWas", item, { dots: dotsText(item.cells) })), tone: "good" };
  }
  refresh();
  say(s.feedback);
}
function pickLetter(item) {
  const right = item === s.step.item;
  buzz(right);
  mark(right);
  s.state = "done";
  s.feedback = right
    ? { ...join(plain(t("correct")), phrase("answerWas", s.step.item)), tone: "good" }
    : { ...join(plain(t("notQuite")), phrase("answerWas", s.step.item)), tone: "bad" };
  refresh();
  say(s.feedback);
}
/** Redraw the step. Focus stays on the control in use, or moves to Next when the step is over. */
function refresh() {
  const id = document.activeElement?.id;
  show("practice", false);
  (s.state === "done" ? document.getElementById("next") : (id && document.getElementById(id)) || root.querySelector("h1"))?.focus({ preventScroll: true });
}
function nextStep() {
  s.at++;
  if (s.at >= s.steps.length || Date.now() - s.began > C.SESSION_MINUTES * 60000) return endSession();
  openStep();
}
function endSession() {
  hush();
  heldKeys.clear(); chordDots.clear();
  show("finish");
  say(plain([t("finished"), finishText()].join(". ")));
}
const finishText = () => (s.total ? t("finishedScore", { right: s.right, total: s.total }) : t("finishedEmpty"));

function finishScreen() {
  return [
    h1(t("finished"), "big"),
    h("section", { class: "card hero" }, h("p", { class: "score" }, finishText()),
      s.weak.length > 0 && h("p", {}, t("weakList", { list: s.weak.map(itemLabel).join(", ") })),
      btn(t("backHome"), () => { hush(); show("home"); }, "dark huge")),
  ];
}

function practiceScreen() {
  const { step, state } = s;
  const { item } = step;
  const p = promptPhrase();
  const revealCells = step.type !== "write" || state === "done";
  return [
    h("header", { class: "bar" },
      btn(t("stop"), endSession, "small"),
      h("span", {}, t("stepOf", { n: s.at + 1, total: s.steps.length })),
      btn(t("repeat"), announce, "small", { id: "repeat" })),
    h("progress", { max: s.steps.length, value: s.at, "aria-hidden": "true" }),
    h("section", { class: `card prompt ${s.feedback?.tone || ""}` },
      h("p", { class: "eyebrow" }, t(step.type)),
      h("div", { class: "glyphs", "aria-hidden": "true" },
        (step.type !== "read" || state === "done") && h("span", { class: "glyph", lang: item.lang }, item.text),
        revealCells && h("span", { class: "cells" }, item.cells.map((c) => cellSvg(c)))),
      h1(p.text[0].toUpperCase() + p.text.slice(1), "prompt-text"),
      s.feedback && h("p", { class: "feedback" }, s.feedback.text)),
    state === "done"
      ? btn(t("next"), nextStep, "dark next", { id: "next" })
      : step.type === "read"
        ? h("div", { class: "answers" }, s.choices.map((c) => btn(c.text, () => pickLetter(c), "answer", { lang: spokenItem(c).lang, "aria-label": spokenItem(c).text })))
        : dotPad(),
  ];
}

function dotPad() {
  const chord = settings.chord;
  const dotBtn = (d) => h("button", {
    type: "button", class: "dot", id: `dot-${d}`, "data-dot": d, "aria-pressed": String(s.pressed.has(d)), "aria-label": t("padDot", { n: d }),
    onclick: (e) => { if (!chord || e.detail === 0) flip(d); },
  }, h("span", { "aria-hidden": "true" }, String(d)));
  // DOM order 1-6 is the reading order for a screen reader; CSS places 4-6 in the right column.
  const pad = h("div", { class: "pad", role: "group", "aria-label": t("pad") }, [1, 2, 3, 4, 5, 6].map(dotBtn));
  if (chord) wireChord(pad);
  return h("div", { class: "pad-wrap" }, pad, h("div", { class: "actions" },
    btn(t("clear"), () => { s.pressed.clear(); refresh(); }, "", { id: "clear" }),
    btn(t("done"), submitCell, "primary", { id: "done" })));
}
function paint() {
  for (const b of root.querySelectorAll(".dot")) b.setAttribute("aria-pressed", String(s.pressed.has(Number(b.dataset.dot))));
}
function flip(d) {
  if (s.pressed.has(d)) s.pressed.delete(d);
  else { s.pressed.add(d); playDots([d]); }
  paint();
}

// Chords: collect every dot touched, answer when the last finger lifts.
const chordDots = new Set();
function chordDown(d) {
  if (!chordDots.size) s.pressed.clear();
  chordDots.add(d);
  s.pressed.add(d);
  playDots([d]);
  paint();
}
function wireChord(pad) {
  const fingers = new Set();
  pad.classList.add("chord");
  pad.addEventListener("pointerdown", (e) => {
    const d = Number(e.target.closest(".dot")?.dataset.dot);
    if (!d) return;
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    fingers.add(e.pointerId);
    chordDown(d);
  });
  pad.addEventListener("pointerup", (e) => {
    if (fingers.delete(e.pointerId) && !fingers.size) { chordDots.clear(); submitCell(); }
  });
  pad.addEventListener("pointercancel", (e) => {
    if (fingers.delete(e.pointerId) && !fingers.size) { chordDots.clear(); s.pressed.clear(); paint(); }
  });
}

const heldKeys = new Set();
addEventListener("keydown", (e) => {
  if (view !== "practice" || e.ctrlKey || e.altKey || e.metaKey) return;
  const d = settings.keys && C.KEY_TO_DOT[e.key.toLowerCase()];
  if (d && s.state === "ask" && s.step.type !== "read") {
    e.preventDefault();
    if (!e.repeat) { heldKeys.add(d); chordDown(d); }
  } else if (e.key === " " && !e.target.matches("button, input, select")) {
    e.preventDefault();
    announce();
  }
});
addEventListener("keyup", (e) => {
  const d = C.KEY_TO_DOT[e.key.toLowerCase()];
  if (d && heldKeys.delete(d) && !heldKeys.size) { chordDots.clear(); submitCell(); }
});
// A key released while another window has focus never reports back.
addEventListener("blur", () => { heldKeys.clear(); chordDots.clear(); if (s && view === "practice") { s.pressed.clear(); paint(); } });

globalThis.speechSynthesis?.addEventListener?.("voiceschanged", () => { if (view === "home" || view === "settings") set("ui", settings.ui); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
if (new URLSearchParams(location.search).has("demo")) { settings.ready = true; demo = C.demoProgress(course(), today()); }
show(settings.ready ? "home" : "welcome");
