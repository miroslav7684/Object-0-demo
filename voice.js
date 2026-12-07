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
// ВАЖНО за GitHub Pages: там главни/малки букви СА РАЗЛИЧНИ!
// На Windows "FindCaptain.mp3" и "findCaptain.mp3" са един и същ файл, в GitHub — НЕ.
// Затова пробваме няколко варианта на името и пишем в конзолата (F12) кой файл липсва.
const files = new Map();   // текст на репликата -> { audio, ok, failed }
let current = null;        // записът, който звучи в момента
let voicePaused = false;
const report = { total: 0, found: 0, wrongCase: [], missing: [] };

function tryNext(entry) {
  if (entry.i >= entry.urls.length) {
    entry.failed = true;
    report.missing.push('voice/' + entry.name + '.mp3');
    settle();
    return;
  }
  entry.audio.src = entry.urls[entry.i++];
  entry.audio.load();
}

function settle() {
  if (report.found + report.missing.length < report.total) return;
  console.info('[voice] намерени ' + report.found + ' от ' + report.total + ' записа');
  if (report.wrongCase.length) {
    console.warn('[voice] тези файлове са с грешни главни/малки букви (работят, но е добре да ги преименуваш):\n' + report.wrongCase.join('\n'));
  }
  if (report.missing.length) {
    console.warn('[voice] ЛИПСВАТ (за тях говори браузърът):\n' + report.missing.join('\n'));
  }
}

// game.js ни казва кой текст в кой файл е: { 'Oh shit...': 'wake', ... }
export function registerVoiceFiles(map) {
  for (const [text, name] of Object.entries(map)) {
    const low = name.toLowerCase();
    const urls = [...new Set([
      'voice/' + name + '.mp3', 'voice/' + low + '.mp3',
      'Voice/' + name + '.mp3', 'Voice/' + low + '.mp3',
    ])];
    const audio = new Audio();
    audio.preload = 'auto';
    const entry = { audio, name, urls, i: 0, ok: false, failed: false };
    // файлът го има и може да се пусне
    audio.addEventListener('canplaythrough', () => {
      if (entry.ok) return;
      entry.ok = true;
      report.found++;
      if (entry.i > 1) report.wrongCase.push(audio.src.split('/').slice(-2).join('/') + '  →  трябва да е voice/' + name + '.mp3');
      settle();
    });
    // няма такъв файл — пробваме следващото име; ако никое не става — говори браузърът
    audio.addEventListener('error', () => { if (!entry.ok && !entry.failed) tryNext(entry); });
    files.set(text, entry);
    report.total++;
    tryNext(entry);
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
  voicePaused = false;
  if (synth) synth.cancel();
  if (volume <= 0) return;

  // има ли записан файл за тази реплика?
  // (пускаме го, дори ако още се зарежда — в интернет това е по-бавно, отколкото на компютъра)
  const entry = files.get(text);
  if (entry && !entry.failed && (entry.ok || entry.i > 0)) {
    const a = entry.audio;
    current = a;
    try { a.currentTime = 0; } catch (e) { /* още няма данни — почва от началото */ }
    a.volume = Math.min(1, volume * (opts.radio ? 0.75 : 1));
    a.onended = () => {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hideSubtitle, 600);
      current = null;
    };
    a.play().catch(() => {
      // спряхме го ние (нова реплика / пауза) — нищо не правим
      if (current !== a || voicePaused) return;
      // файлът не става — говори браузърът
      {
        current.onended = null;
        current = null;
        speakSynth(text, opts);
      }
    });
    return;
  }
  speakSynth(text, opts);
}

// Браузърът чете текста на глас (ако няма записан файл)
function speakSynth(text, opts) {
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
  voicePaused = true;
  if (current) current.pause();
  if (synth && synth.speaking) synth.pause();
}

export function resumeVoice() {
  voicePaused = false;
  if (current) current.play().catch(() => {});
  if (synth && synth.paused) synth.resume();
}

export function stopVoice() {
  stopCurrent();
  if (synth) synth.cancel();
  clearTimeout(hideTimer);
  hideSubtitle();
}