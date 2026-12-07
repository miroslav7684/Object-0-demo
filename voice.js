// =====================================================
//  OBJECT 0 — voice.js
//  Гласът на героя и субтитрите отдолу на екрана.
//  Ако в папка voice/ има записан файл за репликата (mp3),
//  се пуска той. Ако няма — браузърът "чете" текста на глас.
// =====================================================

const synth = window.speechSynthesis || null;
const subtitleEl = document.getElementById('subtitle');

let voice = null;          // избраният глас (Василев)
let radioVoice = null;     // друг глас — за човека по радиото
let volume = 0.7;
let subtitlesOn = true;
let hideTimer = null;

// ---------- Записани реплики (voice/*.mp3) ----------
const files = new Map();   // текст на репликата -> { audio, ok }
let current = null;        // записът, който звучи в момента

// game.js ни казва кой текст в кой файл е: { 'Oh shit...': 'wake', ... }
export function registerVoiceFiles(map) {
  for (const [text, name] of Object.entries(map)) {
    const audio = new Audio('voice/' + name + '.mp3');
    audio.preload = 'auto';
    const entry = { audio, ok: false };
    // файлът го има и може да се пусне
    audio.addEventListener('canplaythrough', () => { entry.ok = true; }, { once: true });
    // няма такъв файл — ще говори браузърът
    audio.addEventListener('error', () => { entry.ok = false; }, { once: true });
    files.set(text, entry);
  }
}

function stopCurrent() {
  if (current) {
    current.pause();
    current.currentTime = 0;
    current.onended = null;
    current = null;
  }
}

// Търсим мъжки английски глас. Различните компютри имат различни гласове.
function pickVoice() {
  if (!synth) return;
  const voices = synth.getVoices();
  const english = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
  const maleNames = ['david', 'mark', 'guy', 'george', 'daniel', 'alex', 'fred', 'male', 'ryan', 'thomas'];
  voice =
    english.find((v) => maleNames.some((n) => v.name.toLowerCase().includes(n))) ||
    english[0] ||
    voices[0] ||
    null;
  // за радиото — някой друг английски глас (ако има)
  radioVoice = english.find((v) => v !== voice) || voice;
}

if (synth) {
  pickVoice();
  // в Chrome гласовете се зареждат малко по-късно
  synth.onvoiceschanged = pickVoice;
}

export function setVoiceVolume(v) {
  volume = v;
}

export function setSubtitles(on) {
  subtitlesOn = on;
  if (!on) subtitleEl.classList.remove('show');
}

// Героят казва нещо. С { radio: true } — говори човекът по радиото.
// С { speaker: 'ZHEKOV' } — говори някой друг (името излиза в субтитрите).
export function say(text, opts = {}) {
  // субтитри
  clearTimeout(hideTimer);
  if (subtitlesOn) {
    const label = opts.radio ? 'RADIO: ' : opts.speaker ? opts.speaker + ': ' : '';
    subtitleEl.textContent = label + text;
    subtitleEl.classList.add('show');
  }
  // колко време да стоят субтитрите (ако гласът не проработи)
  const words = text.split(' ').length;
  const fallbackMs = 1500 + words * 380;
  hideTimer = setTimeout(hideSubtitle, fallbackMs);

  // спира каквото е говорил преди
  stopCurrent();
  if (synth) synth.cancel();
  if (volume <= 0) return;

  // има ли записан файл за тази реплика?
  const entry = files.get(text);
  if (entry && entry.ok) {
    current = entry.audio;
    current.currentTime = 0;
    current.volume = Math.min(1, volume * (opts.radio ? 0.75 : 1));
    current.onended = () => {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hideSubtitle, 600);
      current = null;
    };
    current.play().catch(() => {});
    return;
  }

  if (!synth) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  if (opts.radio) {
    if (radioVoice) u.voice = radioVoice;
    u.rate = 1.0;
    u.pitch = 1.1;
    u.volume = volume * 0.7; // по-тихо — идва отдалече
  } else if (opts.speaker) {
    // друг човек — друг глас (докато не запишеш истинските)
    if (radioVoice) u.voice = radioVoice;
    u.rate = opts.rate || 1.05;
    u.pitch = opts.pitch || 1.0;
    u.volume = volume;
  } else {
    if (voice) u.voice = voice;
    u.rate = 0.92;   // малко по-бавно — уморен, уплашен
    u.pitch = 0.75;  // по-нисък глас
    u.volume = volume;
  }
  u.onend = () => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideSubtitle, 600);
  };
  synth.speak(u);
}

function hideSubtitle() {
  subtitleEl.classList.remove('show');
}

// При пауза гласът спира и после продължава
export function pauseVoice() {
  if (current) current.pause();
  if (synth && synth.speaking) synth.pause();
}

export function resumeVoice() {
  if (current) current.play().catch(() => {});
  if (synth && synth.paused) synth.resume();
}

export function stopVoice() {
  stopCurrent();
  if (synth) synth.cancel();
  clearTimeout(hideTimer);
  hideSubtitle();
}