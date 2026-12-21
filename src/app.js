// Browser glue for the practice slice. All decisions live in core.js.
import { LESSONS } from "./lessons.js";
import { buildLesson, checkAnswer, nextItem, recordAttempt, accuracy, KEY_TO_DOT } from "./core.js";

const STORAGE_KEY = "akshar-tutor-stats-v1";

const lessons = LESSONS.map(buildLesson);
const els = {
  lesson: document.getElementById("lesson"),
  target: document.getElementById("target"),
  stats: document.getElementById("stats"),
  feedback: document.getElementById("feedback"),
  dots: [...document.querySelectorAll(".dot")],
};

let stats = loadStats();
let current = null;
let pressed = new Set();

for (const [i, l] of lessons.entries()) {
  const opt = document.createElement("option");
  opt.value = String(i);
  opt.textContent = l.title;
  els.lesson.appendChild(opt);
}

function loadStats() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveStats() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Storage may be unavailable (private mode); progress then lasts only for this page.
  }
}

function speak(text) {
  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "hi-IN";
    speechSynthesis.speak(u);
  }
}

function setPressed(dot, on) {
  if (on) pressed.add(dot);
  else pressed.delete(dot);
  const btn = els.dots.find((b) => Number(b.dataset.dot) === dot);
  if (btn) btn.setAttribute("aria-pressed", String(on));
}

function clearDots() {
  for (const d of [...pressed]) setPressed(d, false);
}

function showStats() {
  const pct = Math.round(accuracy(stats) * 100);
  const tries = Object.values(stats).reduce((n, s) => n + s.right + s.wrong, 0);
  els.stats.textContent = `Attempts: ${tries}. Accuracy: ${pct}%.`;
}

function pickNext() {
  const lesson = lessons[Number(els.lesson.value)];
  current = nextItem(lesson.items, stats);
  clearDots();
  els.target.textContent = current.char;
  els.feedback.textContent = "";
  speak(`${current.name}. Enter the dots, then press Enter.`);
  showStats();
}

function check() {
  if (!current) return;
  const result = checkAnswer(current, [...pressed]);
  stats = recordAttempt(stats, current.char, result.correct);
  saveStats();
  if (result.correct) {
    els.feedback.textContent = `Correct: ${current.char}, ${current.name}.`;
    speak("Correct");
  } else {
    els.feedback.textContent = `Not quite. The dots for ${current.char} are ${current.dots.join(", ")}.`;
    speak(`Not quite. Dots ${current.dots.join(", ")}`);
  }
  showStats();
}

els.dots.forEach((btn) =>
  btn.addEventListener("click", () => {
    const d = Number(btn.dataset.dot);
    setPressed(d, !pressed.has(d));
  })
);
document.getElementById("check").addEventListener("click", check);
document.getElementById("clear").addEventListener("click", clearDots);
document.getElementById("next").addEventListener("click", pickNext);
document.getElementById("hear").addEventListener("click", () => current && speak(current.name));
els.lesson.addEventListener("change", pickNext);

document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "SELECT") return;
  const k = e.key.toLowerCase();
  if (KEY_TO_DOT[k]) {
    const d = KEY_TO_DOT[k];
    setPressed(d, !pressed.has(d));
    e.preventDefault();
  } else if (e.key === "Enter") {
    check();
  } else if (e.key === "Backspace") {
    clearDots();
  } else if (k === "h") {
    current && speak(current.name);
  } else if (k === "n") {
    pickNext();
  }
});

pickNext();
