// Voice, dot sounds and vibration. Each part fails silently: practice must work without any of them.
const BCP = { en: "en-IN", hi: "hi-IN", ta: "ta-IN" };
const synth = globalThis.speechSynthesis;

function voiceFor(lang) {
  const all = synth?.getVoices() || [];
  const same = all.filter((v) => v.lang.toLowerCase().startsWith(lang));
  // Prefer voices on the device, so practice works offline.
  return same.find((v) => v.localService) || same[0] || null;
}

/** true or false once the voice list is known; null while the browser has not said. */
export function hasVoice(lang) {
  if (!synth) return false;
  return synth.getVoices().length ? Boolean(voiceFor(lang)) : null;
}

/** Speak parts in order, each in its own language: [{ text, lang }]. Replaces anything being said. */
export function speak(parts, rate = 1) {
  if (!synth) return;
  synth.cancel();
  for (const { text, lang } of parts) {
    if (!text.trim()) continue;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = BCP[lang];
    const v = voiceFor(lang);
    if (v) u.voice = v;
    u.rate = rate;
    synth.speak(u);
  }
}
export const hush = () => synth?.cancel();

let ctx = null;
function tone(freq, pan, at, length = 0.13) {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.15, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  let out = osc.connect(gain);
  if (ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    out = out.connect(p);
  }
  out.connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length);
}
const ROW = [784, 587, 392]; // top row high, bottom row low

/** One tone per dot: left column in the left ear, right column in the right ear. */
export function playDots(dots) {
  try {
    ctx ||= new AudioContext();
    ctx.resume();
    dots.forEach((d, i) => tone(ROW[(d - 1) % 3], d > 3 ? 0.9 : -0.9, ctx.currentTime + 0.02 + i * 0.1));
  } catch { /* no audio */ }
}
export function buzz(ok) {
  try { navigator.vibrate?.(ok ? 40 : [80, 60, 80]); } catch { /* no vibration */ }
}
