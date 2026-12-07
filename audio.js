// =====================================================
//  OBJECT 0 — audio.js
//  Всички звуци са направени с код (Web Audio API),
//  без нито един звуков файл.
// =====================================================


let ctx = null;      // "звуковата карта" на браузъра
let master = null;   // общата сила на звука
let musicBus = null; // сила на музиката (отделно)
let reverb = null;   // ехо на помещение — прави звуците по-истински
let bigVerb = null;  // ехо в бетонните коридори (две закъснения) — само за големите трясъци
let muffle = null;   // филтър: след взрив "оглушаваш" за малко
let limiterNode = null;
let impulseBuf = null;
let volume = 0.7;
let musicVolume = 0.5;
let noiseBuf = null; // 1 секунда шум — от него правим много звуци

const MUSIC_LEVEL = 0.3; // музиката е тиха нарочно — само за атмосфера

// Прави "отпечатък" на ехото: шум, който заглъхва бавно
function makeImpulse(seconds, decay) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

// =====================================================
//  ПОЧИСТВАНЕ НА ЗВУЦИТЕ (главната поправка за пращенето и накъсването)
//  Всеки звук прави ~10 "възела" (тон, филтър, сила, ляво/дясно...). Когато свърши,
//  те си оставаха закачени и Chrome ги смяташе ВСЕКИ миг, докато браузърът
//  не ги изчисти сам (а той го прави рядко). Когато чудовището е наблизо,
//  звуците са много -> натрупват се хиляди -> звуковата карта не смогва -> пращи.
//  Сега: всичко, създадено в един и същи момент, е "група". Когато всички
//  звуци в групата свършат (+ малко за ехото) — групата се откача веднага.
//  Постоянните звуци (вятър, музика, огън...) нямат край — тях не ги пипаме.
// =====================================================
const SRC_KINDS = new Set(['createOscillator', 'createBufferSource', 'createConstantSource']);
let curGroup = null;
let groupsLive = 0; // (за проверка)
function wrapForCleanup(c) {
  const kinds = ['createOscillator', 'createBufferSource', 'createConstantSource', 'createBiquadFilter', 'createGain',
    'createWaveShaper', 'createStereoPanner', 'createDelay', 'createPanner'];
  for (const k of kinds) {
    const orig = c[k];
    if (typeof orig !== 'function') continue;
    c[k] = function (...a) {
      const node = orig.apply(c, a);
      if (!curGroup) {
        curGroup = { nodes: [], sources: [] };
        const g = curGroup;
        Promise.resolve().then(() => finishGroup(g)); // групата = всичко от този момент
      }
      curGroup.nodes.push(node);
      if (SRC_KINDS.has(k)) {
        curGroup.sources.push(node);
        const st = node.stop;
        node.__stopped = false;
        node.stop = function (when) {
          node.__stopped = true;
          return st.call(node, when);
        };
      }
      return node;
    };
  }
}
function finishGroup(g) {
  if (curGroup === g) curGroup = null;
  if (g.sources.length === 0) return;                // само филтри/шини — постоянни
  if (g.sources.some((n) => !n.__stopped)) return;   // свири без край (вятър, музика) — не пипаме
  let left = g.sources.length;
  groupsLive++;
  const done = () => {
    left--;
    if (left > 0) return;
    // малко време за ехото/филтрите да заглъхнат — после всичко се откача
    setTimeout(() => {
      for (const n of g.nodes) {
        try { n.disconnect(); } catch (e) { /* вече е откачен */ }
      }
      g.nodes.length = 0;
      g.sources.length = 0;
      groupsLive--;
    }, 600);
  };
  for (const s of g.sources) s.addEventListener('ended', done, { once: true });
}
// =====================================================
//  ГОТОВИТЕ ЗВУЦИ ("ИЗПЕЧЕНИ")
//  Сложните и честите звуци (стъпки, дишане, сърце, барабани, рев...) се правят
//  ВЕДНЪЖ на заден план в готов запис. После всеки звук струва само 3 части
//  (запис -> сила -> ляво/дясно) вместо 10-40. Това спира пращенето.
//  Докато не са готови (първите секунди), свирят старите "живи" версии.
// =====================================================
const baked = {};          // име -> [записи]
const bakedLast = {};
let baking = false;        // докато правим запис — функциите НЕ ползват готовите
let bakeDone = false;
let bakeStarted = false;
let voiceEnds = [];        // кога свършват готовите звуци, които свирят в момента
const MAX_VOICES = 26;     // повече наведнъж — пропускаме маловажните (стъпки, капки)
const SFX_GAIN = {         // колко силно е всеко ново (готово е изравнено до -1 dB)
  m1step: 0.5, m2step: 0.75, m1breath: 0.42, m2breath: 0.5, m1growl: 0.72, m2growl: 0.8,
  m1roar: 0.95, m2roar: 1.0, m1attack: 0.75, m2swipe: 0.8, m2slam: 1.0, m2charge: 1.0,
  scareWardrobe: 1.5, scareDrawers: 1.5, scareLocker: 1.5, scareLamp: 1.5, scareShelf: 1.5,
};

// Пуска готов звук. Връща true, ако е пуснат (или нарочно пропуснат), false — ако още го няма.
function playBaked(key, vol = 1, pan = 0, opt = {}) {
  if (baking || !ctx) return false;
  const list = baked[key];
  if (!list || !list.length) return false;
  if (!(vol > 0.005)) return true;
  const now = ctx.currentTime;
  if (voiceEnds.length > 8) voiceEnds = voiceEnds.filter((e) => e > now);
  if (voiceEnds.length >= MAX_VOICES && !opt.important) return true; // твърде много наведнъж — тази я пропускаме
  let i = Math.floor(Math.random() * list.length);
  if (list.length > 1 && i === bakedLast[key]) i = (i + 1) % list.length; // не един и същ два пъти подред
  bakedLast[key] = i;
  const buf = list[i];
  const t = ctx.currentTime + (opt.when || 0);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  if (opt.rate) src.playbackRate.value = opt.rate;
  const g = ctx.createGain();
  const v = vol * (opt.gain ?? 1);
  // offset: пускаме записа от средата (напр. направо от удара) — с 6 ms плавно влизане, за да не щракне
  const off = Math.max(0, Math.min(buf.duration - 0.05, opt.offset || 0));
  if (off > 0) {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
  } else {
    g.gain.value = v;
  }
  src.connect(g);
  let last = g;
  if (Number.isFinite(pan) && Math.abs(pan) > 0.01 && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    g.connect(p);
    last = p;
  }
  last.connect(master);
  src.start(t, off);
  const end = t + (buf.duration - off) / (opt.rate || 1) + 0.02;
  src.stop(end);
  voiceEnds.push(end);
  src.addEventListener('ended', () => {
    try {
      src.disconnect();
      g.disconnect();
      last.disconnect();
    } catch (e) { /* вече */ }
  }, { once: true });
  return true;
}
const rnd = (a, b) => a + Math.random() * (b - a);

// "Изпича" една от старите функции: временно я пускаме в офлайн "звукова карта"
async function bakeLive(key, fn, seconds, variants = 3, kind = 1) {
  const list = [];
  for (let v = 0; v < variants; v++) {
    // ПОПРАВКА: същата честота като звуковата карта (при много компютри е 48000, не 44100)
    const rate = ctx.sampleRate;
    const off = new OfflineAudioContext(1, Math.ceil(rate * seconds), rate);
    const saved = [ctx, master, reverb, bigVerb, monsterKind, vocalUntil, vocalPrio];
    // всичко — вътре в try: каквото и да стане, истинската звукова карта СЕ ВРЪЩА
    try {
      ctx = off;
      master = off.createGain();
      master.connect(off.destination);
      reverb = off.createConvolver();
      reverb.buffer = impulseBuf;
      reverb.connect(master);
      bigVerb = off.createGain();
      bigVerb.connect(reverb);
      monsterKind = kind;
      vocalUntil = 0;
      vocalPrio = 0;
      baking = true;
      fn();
    } finally {
      baking = false;
      [ctx, master, reverb, bigVerb, monsterKind, vocalUntil, vocalPrio] = saved;
    }
    const buf = await off.startRendering();
    // плавен край (без пукане)
    const d = buf.getChannelData(0);
    const fade = Math.min(d.length, 2000);
    for (let i = 0; i < fade; i++) d[d.length - 1 - i] *= i / fade;
    list.push(buf);
    await new Promise((r) => setTimeout(r, 15)); // не натоварваме наведнъж
  }
  baked[key] = list;
}

// Запис, който се повтаря без "шев": правим малко по-дълъг и смесваме края с началото
async function bakeLoop(key, fn, seconds, fadeSec = 1) {
  const rate = ctx.sampleRate;
  const off = new OfflineAudioContext(2, Math.ceil(rate * (seconds + fadeSec)), rate);
  const saved = [ctx, master, reverb, bigVerb];
  try {
    ctx = off;
    master = off.createGain();
    master.connect(off.destination);
    reverb = off.createConvolver();
    reverb.buffer = impulseBuf;
    reverb.connect(master);
    bigVerb = off.createGain();
    bigVerb.connect(reverb);
    baking = true;
    fn();
  } finally {
    baking = false;
    [ctx, master, reverb, bigVerb] = saved;
  }
  const x = await off.startRendering();
  const L = Math.floor(rate * seconds);
  const F = Math.floor(rate * fadeSec);
  const loop = new AudioBuffer({ length: L, numberOfChannels: 2, sampleRate: rate });
  for (let ch = 0; ch < 2; ch++) {
    const a = x.getChannelData(ch);
    const b = loop.getChannelData(ch);
    for (let n = 0; n < L; n++) b[n] = n < F ? a[n] * (n / F) + a[n + L] * (1 - n / F) : a[n];
  }
  baked[key] = [loop];
}

async function startBaking() {
  if (bakeStarted || !ctx) return;
  bakeStarted = true;
  const live = ctx; // истинската звукова карта
  const safe = async (name, job) => {
    try {
      await job();
    } catch (e) {
      console.warn('OBJECT 0: sound "' + name + '" stays live', e);
    }
    if (ctx !== live) ctx = live; // (застраховка — винаги се връщаме към истинската)
  };
  // 1) честите звуци на страха и стъпките ти — старите (одобрени) версии, само готови
  await safe('heart', () => bakeLive('heart', () => playHeartbeat(1), 0.5, 3));
  await safe('thit', () => bakeLive('thit', () => playThreatHit(1), 1.2, 3));
  for (const k of ['walk', 'run', 'crouch']) await safe('fs_' + k, () => bakeLive('fs_' + k, () => playFootstep(k), 0.45, 4));
  for (const k of ['walk', 'run', 'crouch']) await safe('sp_' + k, () => bakeLive('sp_' + k, () => playSplash(k), 0.9, 3));
  await safe('land', () => bakeLive('land', () => playLand(), 0.5, 2));
  await safe('drip', () => bakeLive('drip', () => playDrip(1, 0), 0.7, 4));
  await safe('sting', () => bakeLive('sting', () => playSting(1), 3.2, 2));
  await safe('threatLoop', () => bakeLoop('threatLoop', () => {
    const t = makeThreat();
    t.out.gain.value = 1;
  }, 10));
  // ако музиката вече свири на живо — сменяме я с готовата (тихо, следващия път)
  if (threat && lastThreat <= 0.001) stopThreat();
  // 2) новите гласове на чудовищата и jumpscare-ите
  for (const [name, [sec, n]] of Object.entries(SFX_LIST)) {
    await safe(name, async () => {
      const list = [];
      for (let i = 0; i < n; i++) {
        list.push(await renderSfx(name, sec, name.startsWith('scare') ? 2 : 1));
        await new Promise((r) => setTimeout(r, 15));
      }
      baked[name] = list;
    });
  }
  bakeDone = true;
}

// Има ли вече готовите звуци? (за проверката)
export function audioReady() {
  return bakeDone;
}
export function audioDebug() {
  const now = ctx ? ctx.currentTime : 0;
  return { groupsLive, voicesNow: voiceEnds.filter((e) => e > now).length, baked: Object.keys(baked).length, bakeDone };
}

// --- нови функции за играта ---
// Обект 02 удря пода (ако не те уцели)
export function playM2Slam(vol = 1, pan = 0) {
  if (playBaked('m2slam', vol, pan, { gain: SFX_GAIN.m2slam })) return;
  playBang(vol, pan);
}
// Jumpscare звукът (силен!) — type: wardrobe / drawers / locker / lamp / shelf
// offset — от коя секунда на записа да почне (за да няма "предупреждение" преди удара)
export function playScare(type, vol = 1, offset = 0) {
  const key = 'scare' + type[0].toUpperCase() + type.slice(1);
  return playBaked(key, vol, 0, { gain: SFX_GAIN[key], important: true, offset });
}

// Браузърът пуска звук само след клик, затова това се вика при клик
export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    // по-голям буфер (40 мс) — звуковата карта има време да смята и не "засича"
    try {
      ctx = new AC({ latencyHint: 0.04 });
    } catch (e) {
      ctx = new AC();
    }
    wrapForCleanup(ctx); // всеки звук се откача сам, когато свърши
    setTimeout(startBaking, 400); // готовите звуци се правят тихо на заден план

    master = ctx.createGain();
    master.gain.value = volume;
    // "лимитер" — когато много звуци засвирят наведнъж, не позволява
    // звукът да стане прекалено силен и да "пращи"/накъсва
    // (по-мек — иначе при силен рев всички други звуци "изчезват" за миг)
    const limiter = ctx.createDynamicsCompressor();
    limiterNode = limiter;
    limiter.threshold.value = -9;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.2;
    muffle = ctx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = Math.min(20000, ctx.sampleRate / 2 - 50);
    muffle.Q.value = 0.5;
    // ПОПРАВКА (пращене): ако все пак стане прекалено силно, върховете се "закръглят"
    // меко, вместо да се отрежат рязко (рязкото отрязване = пукане)
    const safety = ctx.createGain();
    safety.gain.value = 0.85;
    const clip = ctx.createWaveShaper();
    const cc = new Float32Array(2048);
    for (let i = 0; i < cc.length; i++) {
      const x = (i / (cc.length - 1)) * 2 - 1;
      cc[i] = Math.abs(x) < 0.7 ? x : Math.sign(x) * (0.7 + 0.3 * Math.tanh((Math.abs(x) - 0.7) / 0.3));
    }
    clip.curve = cc;
    master.connect(muffle).connect(limiter).connect(safety).connect(clip).connect(ctx.destination);

    musicBus = ctx.createGain();
    musicBus.gain.value = musicVolume * MUSIC_LEVEL;
    musicBus.connect(master);

    reverb = ctx.createConvolver();
    impulseBuf = makeImpulse(2.2, 3);
    reverb.buffer = impulseBuf;
    reverb.connect(master);

    // (евтино за компютъра: две закъснения с обратна връзка — не още едно тежко ехо)
    bigVerb = ctx.createGain();
    bigVerb.gain.value = 1;
    bigVerb.connect(reverb);
    for (const [time, pan] of [[0.23, -0.5], [0.37, 0.5]]) {
      const dl = ctx.createDelay(1);
      dl.delayTime.value = time;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1600;
      const fb = ctx.createGain();
      fb.gain.value = 0.42;
      const out = ctx.createGain();
      out.gain.value = 0.35;
      bigVerb.connect(dl);
      dl.connect(lp).connect(fb).connect(dl); // ехото се повтаря и заглъхва
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = pan;
        lp.connect(out).connect(p).connect(master);
      } else {
        lp.connect(out).connect(master);
      }
    }

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function setVolume(v) {
  volume = v;
  if (master) master.gain.value = v;
}

export function setMusicVolume(v) {
  musicVolume = v;
  if (musicBus) musicBus.gain.value = v * MUSIC_LEVEL;
}

// При пауза спираме всички звуци, после продължават от същото място
export function pauseAudio() {
  if (ctx && ctx.state === 'running') ctx.suspend();
}

export function resumeAudio() {
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

// ---------- ПОМОЩНИ ФУНКЦИИ ----------

// Изход с ДЪЛГО ехо (големите трясъци се чуват из цялата база)
function bigOut(pan = 0, dry = 1, wet = 0.9) {
  const input = ctx.createGain();
  input.gain.value = dry;
  let node = input;
  if (pan !== 0 && Number.isFinite(pan) && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    input.connect(p);
    node = p;
  }
  node.connect(master);
  const w = ctx.createGain();
  w.gain.value = wet;
  node.connect(w);
  w.connect(bigVerb);
  return input;
}

// След взрив: всичко звучи приглушено и бавно се връща (amount 0..1)
export function muffleHearing(amount = 1, seconds = 3) {
  if (!ctx || !muffle) return;
  const t = ctx.currentTime;
  const top = Math.min(20000, ctx.sampleRate / 2 - 50);
  const low = top - (top - 320) * Math.max(0, Math.min(1, amount));
  holdParam(muffle.frequency, t);
  muffle.frequency.setValueAtTime(low, t + 0.05);
  muffle.frequency.setTargetAtTime(top, t + 0.4, seconds / 3);
}

// "Изход" за един звук: малко вляво/вдясно (pan) и колко ехо (send)
function outNode(pan = 0, send = 0) {
  if (!Number.isFinite(pan)) pan = 0; // защита: грешно число чупи звука
  pan = Math.max(-1, Math.min(1, pan));
  const input = ctx.createGain();
  let node = input;
  if (pan !== 0 && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    input.connect(p);
    node = p;
  }
  node.connect(master);
  if (send > 0) {
    const s = ctx.createGain();
    s.gain.value = send;
    node.connect(s);
    s.connect(reverb);
  }
  return input;
}

// Кратък шум през филтър (за удари, стъпки, хартия)
function noise(type, freq, q, peak, attack, decay, when, dest) {
  if (!Number.isFinite(peak) || peak <= 0) return; // защита
  const t = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  // ПОПРАВКА: шумът е дълъг 1 секунда — без това по-дългите звуци
  // (трясъци, удари) се прекъсваха рязко по средата
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  src.connect(f).connect(g).connect(dest);
  src.start(t, Math.random() * 0.4);
  src.stop(t + attack + decay + 0.05);
}

// Кратък тон, който сменя височината си
function tone(type, f0, f1, peak, attack, decay, when, dest) {
  if (!Number.isFinite(peak) || peak <= 0 || !(f0 > 0) || !(f1 > 0)) return; // защита
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + attack + decay);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + attack + decay + 0.05);
}

// Скърцане на метал (за вратата)
function creak(duration, when, dest) {
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(140 + Math.random() * 40, t);
  for (let i = 1; i <= 8; i++) {
    o.frequency.linearRampToValueAtTime(110 + Math.random() * 130, t + (duration * i) / 8);
  }
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1100;
  f.Q.value = 6;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.16, t + 0.08);
  g.gain.setValueAtTime(0.16, t + duration - 0.15);
  g.gain.linearRampToValueAtTime(0, t + duration);
  // бързо "заекване" — така звучи като ръждясала панта
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 22;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain).connect(g.gain);

  o.connect(f).connect(g).connect(dest);
  o.start(t);
  o.stop(t + duration);
  lfo.start(t);
  lfo.stop(t + duration);
}

// Случайно число около 1 (за да не звучи всяка стъпка еднакво)
function vary(amount = 0.15) {
  return 1 - amount + Math.random() * amount * 2;
}

// ---------- ЗВУЦИТЕ В ИГРАТА ----------

// Щракане на фенерчето
export function playFlashlight(on) {
  if (!ctx) return;
  const out = outNode(0.15, 0.05);
  const f = on ? 3600 : 2800;
  noise('bandpass', f, 2, 0.5, 0.001, 0.03, 0, out);
  tone('square', on ? 1800 : 1400, 900, 0.05, 0.001, 0.02, 0, out);
  noise('bandpass', f * 0.8, 2, 0.25, 0.001, 0.025, 0.07, out); // копчето се връща
}

// Шумолене на хартия (open = вдигаш писмото, иначе го оставяш)
export function playPaper(open) {
  if (!ctx) return;
  const out = outNode(0, 0.05);
  const count = open ? 8 : 5;
  for (let i = 0; i < count; i++) {
    noise(
      'bandpass',
      1800 + Math.random() * 2600,
      0.8,
      0.12 + Math.random() * 0.15,
      0.005,
      0.04 + Math.random() * 0.06,
      i * 0.045 + Math.random() * 0.03,
      out
    );
  }
}

// Стъпка с военен ботуш по бетон. kind = 'walk', 'run' или 'crouch'
// Всяка стъпка е: пета (глух удар) -> подметка (по-мек звук) -> пясък под обувката
let stepSide = 1;
export function playFootstep(kind) {
  if (!ctx) return;
  stepSide = -stepSide; // ляв, десен, ляв, десен...
  if (playBaked('fs_' + kind, 1, stepSide * 0.12, { rate: rnd(0.94, 1.06), important: true })) return;
  const out = outNode(stepSide * 0.12, 0.16);

  const v = (kind === 'run' ? 0.55 : kind === 'crouch' ? 0.13 : 0.32) * vary();
  const roll = kind === 'run' ? 0.035 : kind === 'crouch' ? 0.11 : 0.07; // пета -> пръсти

  // пета
  noise('lowpass', 650 * vary(0.2), 0.6, v, 0.002, 0.065, 0, out);
  tone('sine', 72 * vary(), 42, v * 0.7, 0.003, 0.07, 0, out);
  // подметка
  noise('bandpass', 1050 * vary(0.2), 0.8, v * 0.45, 0.006, 0.07, roll, out);
  // пясък и прах под обувката
  noise('bandpass', 2500 * vary(0.2), 0.6, v * 0.1, 0.015, 0.09, roll * 0.5, out);
  // при тичане обувката леко се плъзга
  if (kind === 'run') {
    noise('lowpass', 1400, 0.5, v * 0.2, 0.01, 0.12, roll + 0.02, out);
  }
}

// Приземяване след скок — двата крака наведнъж
export function playLand() {
  if (!ctx) return;
  if (playBaked('land', 1, 0, { rate: rnd(0.95, 1.05) })) return;
  const out = outNode(0, 0.2);
  noise('lowpass', 450, 0.6, 0.6, 0.003, 0.14, 0, out);
  tone('sine', 70, 38, 0.6, 0.003, 0.12, 0, out);
  noise('lowpass', 500, 0.6, 0.35, 0.003, 0.1, 0.03, out);
  noise('bandpass', 2400, 0.6, 0.08, 0.01, 0.12, 0.02, out);
}

// Врата. open = true -> отваряш, false -> затваряш
export function playDoor(open) {
  if (!ctx) return;
  const out = outNode(0, 0.3);
  if (open) {
    noise('lowpass', 800, 1, 0.45, 0.002, 0.15, 0, out);  // дръжката щраква
    creak(0.9, 0.08, out);
  } else {
    creak(0.55, 0, out);
    noise('lowpass', 600, 0.8, 0.8, 0.002, 0.4, 0.55, out); // БУМ
    tone('sine', 75, 38, 0.5, 0.002, 0.35, 0.55, out);
  }
}

// Заключена врата — дръжката трака, но не се отваря
export function playLocked() {
  if (!ctx) return;
  const out = outNode(0, 0.2);
  for (let i = 0; i < 3; i++) {
    const t = i * 0.09 + Math.random() * 0.02;
    noise('bandpass', 1800 * vary(0.2), 3, 0.35, 0.001, 0.04, t, out);
    noise('lowpass', 500, 1, 0.3, 0.002, 0.08, t + 0.01, out);
  }
}

// ---------- СИРЕНАТА ----------
let siren = null;

// Пуска сирената за даден брой секунди
export function startSiren(seconds) {
  if (!ctx || seconds <= 0) return;
  stopSiren();

  const g = ctx.createGain();
  g.gain.value = 0;

  // lowpass = звучи като през стените, малко приглушено
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;

  // ехо — като в бетонен коридор
  const delay = ctx.createDelay();
  delay.delayTime.value = 0.23;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.35;

  filter.connect(g);
  g.connect(master);
  g.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(master);

  const o1 = ctx.createOscillator();
  o1.type = 'sawtooth';
  const o2 = ctx.createOscillator();
  o2.type = 'square';
  o1.connect(filter);
  o2.connect(filter);
  o1.start();
  o2.start();

  siren = { o1, o2, g, delay, left: seconds, time: 0 };
}

// Вика се всеки кадър. Връща колко секунди остават.
export function updateSiren(dt) {
  if (!siren || !ctx) return 0;
  siren.left -= dt;
  siren.time += dt;

  // воят се качва и слиза (пренастройваме 20 пъти в секунда, не 60 — по-леко)
  siren.tick = (siren.tick || 0) - dt;
  if (siren.tick > 0 && siren.left > 0) return siren.left;
  siren.tick = 0.05;
  const freq = 560 + 300 * Math.sin((siren.time * 2 * Math.PI) / 2.6);
  const now = ctx.currentTime;
  siren.o1.frequency.setTargetAtTime(freq, now, 0.04);
  siren.o2.frequency.setTargetAtTime(freq * 1.004, now, 0.04);

  // плавно усилване в началото и заглъхване в края
  let vol = 0.09;
  if (siren.time < 1.5) vol *= siren.time / 1.5;
  if (siren.left < 3) vol *= Math.max(0, siren.left / 3);
  siren.g.gain.setTargetAtTime(vol, now, 0.05);

  if (siren.left <= 0) {
    stopSiren();
    return 0;
  }
  return siren.left;
}

export function stopSiren() {
  if (!siren) return;
  try {
    siren.o1.stop();
    siren.o2.stop();
  } catch {
    // вече е спряна
  }
  siren.g.disconnect();
  siren.delay.disconnect();
  siren = null;
}

export function sirenLeft() {
  return siren ? siren.left : 0;
}

// ---------- МУЗИКА В МЕНЮТО ----------
// Тих, тъмен "дрон" (бучене), лек вятър и от време на време
// фалшиви звънчета като от стара музикална кутия.
let music = null;

// Ноти: ла, си-бемол, до, ми, фа — звучи тревожно
const BELL_NOTES = [220, 233.08, 261.63, 329.63, 349.23, 440, 466.16];

export function startMenuMusic() {
  if (!ctx || music) return;
  const now = ctx.currentTime;

  const out = ctx.createGain();
  out.gain.setValueAtTime(0, now);
  out.gain.linearRampToValueAtTime(1, now + 5); // бавно се появява
  out.connect(musicBus);

  const nodes = [];

  // --- Дрон: ниско бучене ---
  const droneFilter = ctx.createBiquadFilter();
  droneFilter.type = 'lowpass';
  droneFilter.frequency.value = 240;
  droneFilter.Q.value = 2;
  droneFilter.connect(out);

  // филтърът бавно се "отваря и затваря" — бученето диша
  const filterLfo = ctx.createOscillator();
  filterLfo.frequency.value = 0.05;
  const filterLfoGain = ctx.createGain();
  filterLfoGain.gain.value = 110;
  filterLfo.connect(filterLfoGain).connect(droneFilter.frequency);
  filterLfo.start();
  nodes.push(filterLfo);

  const droneNotes = [
    { f: 55, type: 'sawtooth', vol: 0.22 },    // ла (много ниско)
    { f: 55.35, type: 'sawtooth', vol: 0.22 }, // почти същото — получава се "пулсиране"
    { f: 82.41, type: 'sine', vol: 0.18 },     // ми
    { f: 58.27, type: 'sine', vol: 0.0 },      // си-бемол — дисонанс, който идва и си отива
  ];
  for (const n of droneNotes) {
    const o = ctx.createOscillator();
    o.type = n.type;
    o.frequency.value = n.f;
    const g = ctx.createGain();
    g.gain.value = n.vol;
    o.connect(g).connect(droneFilter);
    o.start();
    nodes.push(o);
    if (n.vol === 0) {
      // бавно идва и си отива
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.03;
      const lg = ctx.createGain();
      lg.gain.value = 0.12;
      lfo.connect(lg).connect(g.gain);
      lfo.start();
      nodes.push(lfo);
    }
  }

  // --- Вятър в шахтите ---
  const wind = ctx.createBufferSource();
  wind.buffer = noiseBuf;
  wind.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 380;
  windFilter.Q.value = 0.7;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.05;
  const windLfo = ctx.createOscillator();
  windLfo.frequency.value = 0.08;
  const windLfoGain = ctx.createGain();
  windLfoGain.gain.value = 0.04;
  windLfo.connect(windLfoGain).connect(windGain.gain);
  wind.connect(windFilter).connect(windGain).connect(out);
  wind.start();
  windLfo.start();
  nodes.push(wind, windLfo);

  // връзка към ехото за звънчетата
  const bellOut = ctx.createGain();
  bellOut.gain.value = 1;
  bellOut.connect(out);
  const bellSend = ctx.createGain();
  bellSend.gain.value = 0.9;
  bellOut.connect(bellSend);
  bellSend.connect(reverb);

  music = { out, nodes, bellOut, nextBell: now + 4 };
}

// Едно звънче — няколко тона, които заглъхват бавно (като камбанка)
function playBell(freq, when) {
  const t = ctx.currentTime + when;
  const detune = 0.985 + Math.random() * 0.01; // леко "фалшиво"
  const partials = [
    { m: 1, v: 0.05, d: 3.5 },
    { m: 2.01, v: 0.02, d: 2.2 },
    { m: 2.76, v: 0.012, d: 1.4 },
    { m: 5.4, v: 0.005, d: 0.8 },
  ];
  for (const p of partials) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq * p.m * detune;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(p.v, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + p.d);
    o.connect(g).connect(music.bellOut);
    o.start(t);
    o.stop(t + p.d + 0.1);
  }
}

// Вика се всеки кадър, докато си в менюто
export function updateMenuMusic() {
  if (!music || !ctx) return;
  if (ctx.currentTime >= music.nextBell) {
    const note = BELL_NOTES[Math.floor(Math.random() * BELL_NOTES.length)];
    playBell(note, 0);
    // понякога втора нота малко след първата
    if (Math.random() < 0.35) {
      const note2 = BELL_NOTES[Math.floor(Math.random() * BELL_NOTES.length)];
      playBell(note2, 0.6 + Math.random() * 0.6);
    }
    music.nextBell = ctx.currentTime + 4 + Math.random() * 6;
  }
}

// Спира музиката плавно
export function stopMenuMusic(fade = 2) {
  if (!music || !ctx) return;
  const m = music;
  music = null;
  const now = ctx.currentTime;
  holdParam(m.out.gain, now);
  m.out.gain.linearRampToValueAtTime(0, now + fade);
  setTimeout(() => {
    for (const n of m.nodes) {
      try {
        n.stop();
      } catch {
        // вече е спрян
      }
    }
    m.out.disconnect();
    m.bellOut.disconnect();
  }, fade * 1000 + 200);
}

// ---------- ГЕНЕРАТОРЪТ И ТОКЪТ ----------

// Взимаш ключ — тихо подрънкване
export function playKey() {
  if (!ctx) return;
  const out = outNode(0.1, 0.1);
  for (let i = 0; i < 4; i++) {
    tone('sine', 3200 + Math.random() * 1500, 2800, 0.06, 0.001, 0.12, i * 0.06 + Math.random() * 0.03, out);
  }
}

// Искри от повредения генератор. volume = 0..1 (по-тихо, ако си далеч)
export function playSpark(vol = 1) {
  if (!ctx || vol <= 0) return;
  const out = outNode((Math.random() - 0.5) * 0.4, 0.15);
  for (let i = 0; i < 5; i++) {
    noise('highpass', 3500 + Math.random() * 3000, 1, 0.35 * vol, 0.001, 0.02 + Math.random() * 0.03, i * 0.025, out);
  }
  tone('square', 120, 60, 0.05 * vol, 0.001, 0.08, 0, out); // електрическо бръмчене
}

// Слагаш бушона — метално щракване
export function playFuseIn() {
  if (!ctx) return;
  const out = outNode(0, 0.15);
  noise('bandpass', 2200, 2, 0.4, 0.001, 0.05, 0, out);
  noise('lowpass', 700, 1, 0.5, 0.002, 0.1, 0.12, out);
  tone('sine', 300, 180, 0.15, 0.002, 0.08, 0.12, out);
}

// Лостът се дърпа
export function playLever() {
  if (!ctx) return;
  const out = outNode(0, 0.2);
  noise('bandpass', 900, 3, 0.35, 0.01, 0.2, 0, out);
  noise('lowpass', 500, 1, 0.5, 0.002, 0.12, 0.22, out);
}

// Генераторът се опитва да запали: "кашля" няколко пъти и тръгва
export function playGeneratorStart() {
  if (!ctx) return;
  const out = outNode(0, 0.25);
  for (let i = 0; i < 3; i++) {
    const t = 0.3 + i * 0.55;
    noise('lowpass', 300, 1, 0.7, 0.01, 0.25, t, out);
    tone('sawtooth', 55, 30, 0.25, 0.01, 0.3, t, out);
  }
}

// Бучене на работещ генератор (върти постоянно)
let hum = null;
export function startGeneratorHum() {
  if (!ctx || hum) return;
  const g = ctx.createGain();
  g.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 400;
  filter.connect(g);
  g.connect(master);
  const o1 = ctx.createOscillator();
  o1.type = 'sawtooth';
  o1.frequency.value = 48;
  const o2 = ctx.createOscillator();
  o2.type = 'square';
  o2.frequency.value = 96.5;
  const o2g = ctx.createGain();
  o2g.gain.value = 0.3;
  const rumble = ctx.createBufferSource();
  rumble.buffer = noiseBuf;
  rumble.loop = true;
  const rg = ctx.createGain();
  rg.gain.value = 0.4;
  o1.connect(filter);
  o2.connect(o2g).connect(filter);
  rumble.connect(rg).connect(filter);
  // двигателят леко "пулсира"
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 6;
  const lg = ctx.createGain();
  lg.gain.value = 3;
  lfo.connect(lg).connect(o1.frequency);
  o1.start();
  o2.start();
  rumble.start();
  lfo.start();
  hum = { g, nodes: [o1, o2, rumble, lfo] };
}

// Колко силно се чува генераторът (зависи колко си далеч)
export function setGeneratorHumLevel(level) {
  if (!hum || !ctx) return;
  hum.g.gain.setTargetAtTime(level * 0.35, ctx.currentTime, 0.1);
}

export function stopGeneratorHum() {
  if (!hum) return;
  for (const n of hum.nodes) {
    try {
      n.stop();
    } catch {
      // вече е спрян
    }
  }
  hum.g.disconnect();
  hum = null;
}

// Токът идва — голямо електрическо "клак" и лампите бръмчат
export function playPowerOn() {
  if (!ctx) return;
  const out = outNode(0, 0.4);
  noise('lowpass', 400, 1, 0.9, 0.002, 0.5, 0, out);
  tone('sine', 60, 35, 0.6, 0.002, 0.6, 0, out);
  // лампите "тинк-тинк" по коридора
  for (let i = 0; i < 6; i++) {
    noise('bandpass', 4000, 4, 0.15, 0.001, 0.04, 0.4 + i * 0.18 + Math.random() * 0.1, out);
  }
}

// ---------- Капка вода (в банята) ----------
// vol = 0..1 (по-тихо, когато си далеч), pan = -1 (ляво) .. 1 (дясно)
export function playDrip(vol = 1, pan = 0) {
  if (!ctx || vol <= 0.01) return;
  if (playBaked('drip', vol, pan, { rate: rnd(0.9, 1.15) })) return;
  const out = outNode(pan, 0.5); // много ехо — банята е с плочки
  const f = 900 + Math.random() * 700;
  tone('sine', f, f * 2.2, 0.12 * vol, 0.002, 0.07, 0, out);       // "плък"
  noise('bandpass', 2500, 4, 0.03 * vol, 0.001, 0.03, 0, out);      // малкото пляскане
}

// =====================================================
//  ЕТАП 8: ритници, удари по врата, ръмжене, радио, камери
// =====================================================

// Ритник по вратата. final = true, когато вратата поддава
export function playKick(final) {
  if (!ctx) return;
  const out = outNode(0, 0.3);
  noise('lowpass', 500, 1, 0.9, 0.003, 0.25, 0, out);              // тъп удар
  tone('sine', 90, 40, 0.6, 0.003, 0.25, 0, out);
  creak(0.25, 0.05, out);                                           // вратата изскърцва
  if (final) {
    // бравата се троши и вратата се удря в стената
    noise('bandpass', 2500, 2, 0.5, 0.002, 0.15, 0.02, out);
    for (let i = 0; i < 4; i++) {
      noise('bandpass', 3000 + Math.random() * 3000, 5, 0.2, 0.001, 0.06, 0.08 + i * 0.07, out);
    }
    noise('lowpass', 700, 1, 0.8, 0.003, 0.4, 0.35, out);
    tone('sine', 70, 35, 0.5, 0.003, 0.4, 0.35, out);
  }
}

// Чудовището блъска метална врата (отдалече). vol = 0..1
export function playBang(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = bigOut(pan, 1, 0.8);
  noise('lowpass', 350, 1, 1.15 * vol, 0.004, 0.7, 0, out);
  tone('sine', 55, 26, 1.0 * vol, 0.004, 0.8, 0, out);
  tone('sine', 34, 24, 0.7 * vol, 0.004, 0.6, 0, out);               // удар в гърдите
  tone('square', 140, 120, 0.07 * vol, 0.004, 0.6, 0, out);         // металът "звъни"
  tone('triangle', 410, 395, 0.05 * vol, 0.004, 1.4, 0, out);
  noise('bandpass', 1800, 3, 0.18 * vol, 0.002, 0.09, 0.01, out);   // бравата трака
  creak(0.5, 0.05, out);                                            // касата пъшка
}

// Вратата поддава — трясък и метал по пода
export function playDoorCrash(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = bigOut(pan, 1, 0.9);
  // ударът, който я откъсва
  noise('lowpass', 700, 1, 1.25 * vol, 0.002, 1.1, 0, out);
  tone('sine', 52, 22, 1.1 * vol, 0.002, 1.2, 0, out);
  tone('sine', 30, 20, 0.9 * vol, 0.002, 0.9, 0, out);
  noise('highpass', 2500, 0.8, 0.45 * vol, 0.001, 0.18, 0, out);    // пращене на бравата
  // металът се къса — пищене
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(900, t + 0.05);
  o.frequency.exponentialRampToValueAtTime(260, t + 0.6);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1400;
  f.Q.value = 4;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t + 0.05);
  g.gain.linearRampToValueAtTime(0.18 * vol, t + 0.1);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
  o.connect(f).connect(g).connect(out);
  o.start(t + 0.05);
  o.stop(t + 0.75);
  // болтове и парчета хвърчат
  for (let i = 0; i < 10; i++) {
    noise('bandpass', 1500 + Math.random() * 4500, 6, 0.28 * vol, 0.001, 0.1, 0.15 + i * 0.09 + Math.random() * 0.05, out);
  }
  // вратата пада на пода — два удара (подскача)
  noise('lowpass', 420, 1, 1.0 * vol, 0.003, 0.6, 0.85, out);
  tone('sine', 45, 24, 0.9 * vol, 0.003, 0.7, 0.85, out);
  noise('lowpass', 500, 1, 0.5 * vol, 0.003, 0.35, 1.18, out);
  tone('sine', 60, 30, 0.4 * vol, 0.003, 0.4, 1.18, out);
  tone('triangle', 380, 360, 0.06 * vol, 0.003, 1.8, 0.85, out);   // ламарината звънти дълго
}

// Ръмжене / хриптене на чудовището
export function playGrowl(vol = 1, pan = 0) {
  if (monsterKind === 2) {
    playGrowl2(vol, pan);
    return;
  }
  if (!ctx || vol <= 0.01 || !vocalFree(1)) return;
  if (baked.m1growl && !baking) {
    vocalStart(1, 1.9);
    playBaked('m1growl', vol, pan, { gain: SFX_GAIN.m1growl, rate: rnd(0.95, 1.05) });
    return;
  }
  const t = ctx.currentTime;
  const dur = 1.2 + Math.random() * 0.8;
  vocalStart(1, dur);
  const out = outNode(pan, 0.5);
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(70 + Math.random() * 20, t);
  o.frequency.linearRampToValueAtTime(50, t + dur);
  // "хъркане" — бързо трептене на звука
  const trem = ctx.createOscillator();
  trem.frequency.value = 22 + Math.random() * 10;
  const tremG = ctx.createGain();
  tremG.gain.value = 0.5;
  const amp = ctx.createGain();
  amp.gain.value = 0.5;
  trem.connect(tremG).connect(amp.gain);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 600;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.35 * vol, t + 0.25);
  g.gain.linearRampToValueAtTime(0.25 * vol, t + dur * 0.7);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(amp).connect(f).connect(g).connect(out);
  o.start(t);
  trem.start(t);
  o.stop(t + dur + 0.05);
  trem.stop(t + dur + 0.05);
  // въздухът (хриптене)
  noise('bandpass', 900, 1.5, 0.12 * vol, 0.3, dur, 0, out);
}

// Щракване, когато сменяш камерата
export function playCamClick() {
  if (!ctx) return;
  const out = outNode(0, 0.05);
  noise('highpass', 3000, 1, 0.25, 0.001, 0.03, 0, out);
  tone('square', 1200, 900, 0.03, 0.001, 0.04, 0, out);
}

// Шум (статик) — кратък
export function playStatic(seconds = 0.4, vol = 1) {
  if (!ctx) return;
  const out = outNode(0, 0.05);
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 3000;
  f.Q.value = 0.5;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.25 * vol, t);
  g.gain.setValueAtTime(0.25 * vol, t + seconds);
  g.gain.linearRampToValueAtTime(0.0001, t + seconds + 0.05);
  src.connect(f).connect(g).connect(out);
  src.start(t);
  src.stop(t + seconds + 0.1);
}

// Шумът на радиото (върви, докато не го спреш)
let radioNoise = null;
export function startRadioStatic() {
  if (!ctx || radioNoise) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1800;
  f.Q.value = 0.7;
  const g = ctx.createGain();
  g.gain.value = 0;
  g.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.3);
  // шумът "плува" нагоре-надолу
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.7;
  const lg = ctx.createGain();
  lg.gain.value = 600;
  lfo.connect(lg).connect(f.frequency);
  src.connect(f).connect(g).connect(master);
  src.start();
  lfo.start();
  radioNoise = { g, nodes: [src, lfo] };
}

export function setRadioStaticLevel(level) {
  if (!radioNoise || !ctx) return;
  radioNoise.g.gain.setTargetAtTime(level * 0.1, ctx.currentTime, 0.1);
}

export function stopRadioStatic() {
  if (!radioNoise) return;
  for (const n of radioNoise.nodes) {
    try {
      n.stop();
    } catch {
      // вече е спрян
    }
  }
  radioNoise.g.disconnect();
  radioNoise = null;
}

// Въртиш копчето на радиото — свирене между станциите
export function playRadioTune() {
  if (!ctx) return;
  const out = outNode(0, 0.05);
  tone('sine', 400, 1800, 0.05, 0.05, 1.2, 0, out);
  tone('sine', 2200, 700, 0.04, 0.05, 1.0, 1.3, out);
  tone('sine', 900, 1300, 0.03, 0.05, 0.6, 2.4, out);
}

// Токът спира — генераторът умира и лампите угасват
export function playPowerDown() {
  if (!ctx) return;
  const out = outNode(0, 0.5);
  noise('lowpass', 300, 1, 1.0, 0.002, 0.6, 0, out);              // голямо "клак"
  tone('sawtooth', 120, 20, 0.35, 0.01, 1.8, 0, out);              // всичко "заглъхва"
  tone('sine', 60, 15, 0.5, 0.01, 1.5, 0, out);
}

// =====================================================
//  ЕТАП 9: атмосфера, сърце, дишане, звук при чудовището
// =====================================================

// ---------- Тиха страшна атмосфера по време на игра ----------
// Ниско бучене (като от вентилацията) + "въздух". Върви постоянно.
let ambience = null;
export function startAmbience() {
  if (!ctx || ambience) return;
  const out = ctx.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(1, ctx.currentTime + 4); // идва бавно
  out.connect(musicBus);

  // ниското бучене — два тона, които не си пасват (създава напрежение)
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 200;
  const droneG = ctx.createGain();
  droneG.gain.value = 0.6;
  f.connect(droneG).connect(out);
  const o1 = ctx.createOscillator();
  o1.type = 'sine';
  o1.frequency.value = 41;
  const o2 = ctx.createOscillator();
  o2.type = 'sawtooth';
  o2.frequency.value = 61.7;
  const o2g = ctx.createGain();
  o2g.gain.value = 0.25;
  o1.connect(f);
  o2.connect(o2g).connect(f);
  // много бавно "дишане" на звука
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.05;
  const lg = ctx.createGain();
  lg.gain.value = 90;
  lfo.connect(lg).connect(f.frequency);

  // въздух в тръбите
  const air = ctx.createBufferSource();
  air.buffer = noiseBuf;
  air.loop = true;
  const af = ctx.createBiquadFilter();
  af.type = 'bandpass';
  af.frequency.value = 350;
  af.Q.value = 0.8;
  const ag = ctx.createGain();
  ag.gain.value = 0.2;
  const lfo2 = ctx.createOscillator();
  lfo2.frequency.value = 0.08;
  const lg2 = ctx.createGain();
  lg2.gain.value = 0.08;
  lfo2.connect(lg2).connect(ag.gain);
  air.connect(af).connect(ag).connect(out);

  o1.start();
  o2.start();
  lfo.start();
  air.start();
  lfo2.start();
  ambience = { out, nodes: [o1, o2, lfo, air, lfo2] };
}

export function stopAmbience() {
  if (!ambience) return;
  const a = ambience;
  ambience = null;
  a.out.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
  setTimeout(() => {
    for (const n of a.nodes) {
      try {
        n.stop();
      } catch {
        // вече е спрян
      }
    }
    a.out.disconnect();
  }, 2500);
}

// Тих стъклен тон отдалече — пуска се от време на време
export function playEerieTone() {
  if (!ctx || !ambience) return;
  const base = [220, 233.08, 207.65, 196][Math.floor(Math.random() * 4)];
  for (const [mul, det] of [[2, 0], [2, 7], [3, -5]]) {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = base * mul;
    o.detune.value = det;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 3);
    g.gain.linearRampToValueAtTime(0.0001, t + 9);
    o.connect(g).connect(ambience.out);
    const s = ctx.createGain();
    s.gain.value = 0.6;
    g.connect(s).connect(reverb);
    o.start(t);
    o.stop(t + 9.2);
  }
}

// ---------- Звукът, когато чудовището е близо / те вижда ----------
// Нисък пулсиращ звук + високо скърцане. level = 0 (няма) .. 1 (най-силно)
let threat = null;
function makeThreat() {
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(master);
  // готовият запис (повтаря се без шев) — вместо 11 тона на живо
  if (baked.threatLoop && !baking) {
    const src = ctx.createBufferSource();
    src.buffer = baked.threatLoop[0];
    src.loop = true;
    src.connect(out);
    src.start();
    return { out, nodes: [src] };
  }

  // ниско, бързо пулсиращо "ръмжене" като от струни
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 450;
  const pulse = ctx.createGain();
  pulse.gain.value = 0.5;
  const trem = ctx.createOscillator();
  trem.frequency.value = 6.5;
  const tg = ctx.createGain();
  tg.gain.value = 0.5;
  trem.connect(tg).connect(pulse.gain);
  const lowG = ctx.createGain();
  lowG.gain.value = 0.35;
  f.connect(pulse).connect(lowG).connect(out);
  const nodes = [trem];
  for (const fr of [55, 58.3, 82.4]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = fr;
    o.connect(f);
    nodes.push(o);
  }

  // средни "цигулки", които трептят бързо (тремоло) — много напрегнато
  const midG = ctx.createGain();
  midG.gain.value = 0.05;
  const midTrem = ctx.createOscillator();
  midTrem.frequency.value = 11;
  const mtg = ctx.createGain();
  mtg.gain.value = 0.05;
  midTrem.connect(mtg).connect(midG.gain);
  const midF = ctx.createBiquadFilter();
  midF.type = 'lowpass';
  midF.frequency.value = 1400;
  midF.connect(midG).connect(out);
  nodes.push(midTrem);
  for (const fr of [311.1, 329.6, 349.2]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = fr;
    o.detune.value = (Math.random() - 0.5) * 20;
    o.connect(midF);
    nodes.push(o);
  }

  // високо, нервно скърцане (като цигулка)
  const hiG = ctx.createGain();
  hiG.gain.value = 0.06;
  hiG.connect(out);
  for (const fr of [1244.5, 1318.5]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = fr;
    const vib = ctx.createOscillator();
    vib.frequency.value = 5 + Math.random() * 2;
    const vg = ctx.createGain();
    vg.gain.value = 12;
    vib.connect(vg).connect(o.frequency);
    const hf = ctx.createBiquadFilter();
    hf.type = 'bandpass';
    hf.frequency.value = fr;
    hf.Q.value = 3;
    o.connect(hf).connect(hiG);
    nodes.push(o, vib);
  }
  for (const n of nodes) n.start();
  return { out, nodes };
}

let lastThreat = -1;
let threatQuietSince = -1;
// ПОПРАВКА (пукане): "замразява" стойността точно където е в момента, без скок
function holdParam(param, now) {
  if (param.cancelAndHoldAtTime) {
    param.cancelAndHoldAtTime(now);
  } else {
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
  }
}
export function setThreatLevel(level) {
  if (!ctx) return;
  if (!threat) {
    if (level <= 0.001) return;
    threat = makeThreat();
    lastThreat = -1;
  }
  // ПОПРАВКА: по-рано се пренастройваше 60 пъти в секунда — това
  // "накъсваше" звука. Сега само когато наистина се промени.
  const now = ctx.currentTime;
  // тиха е вече няколко секунди — спираме я изцяло (иначе 11 тона свирят "наум" и ядат компютъра)
  if (level <= 0.001) {
    if (threatQuietSince < 0) threatQuietSince = now;
    else if (now - threatQuietSince > 6) {
      stopThreat();
      return;
    }
  } else {
    threatQuietSince = -1;
  }
  if (Math.abs(level - lastThreat) < 0.08 && !(level === 0 && lastThreat > 0)) return; // по-рядко пренастройване
  const rising = level > lastThreat;
  lastThreat = level;
  // идва ВНЕЗАПНО (за части от секундата), а си отива бавно
  holdParam(threat.out.gain, now);
  threat.out.gain.setTargetAtTime(level * 0.6, now, rising ? 0.03 : 1.5);
}

export function stopThreat() {
  lastThreat = -1;
  threatQuietSince = -1;
  if (!threat) return;
  for (const n of threat.nodes) {
    try {
      n.stop();
    } catch {
      // вече е спрян
    }
  }
  threat.out.disconnect();
  threat = null;
}

// Рязък страшен удар, когато го видиш — внезапен трясък и пищящи цигулки
export function playSting(vol = 1) {
  if (!ctx) return;
  if (playBaked('sting', vol, 0, { important: true })) return;
  const out = outNode(0, 0.9);
  // трясъкът
  noise('lowpass', 900, 1, 0.9 * vol, 0.002, 1.4, 0, out);
  tone('sine', 55, 25, 0.9 * vol, 0.002, 1.6, 0, out);
  // нестроен акорд
  for (const fr of [73.4, 77.8, 110, 155.6, 466.2, 493.9, 698.5, 739.9]) {
    tone('sawtooth', fr, fr * 0.96, 0.07 * vol, 0.005, 2.6, 0, out);
  }
  // цигулките "пищят" нагоре
  for (const fr of [880, 932, 1046]) {
    tone('sawtooth', fr, fr * 2.1, 0.05 * vol, 0.01, 1.3, 0.02, out);
  }
}

// Удар като от барабан (в ритъм, докато чудовището е наблизо)
export function playThreatHit(vol = 1) {
  if (!ctx) return;
  if (playBaked('thit', vol, 0, { rate: rnd(0.97, 1.03) })) return;
  const out = outNode(0, 0.4);
  tone('sine', 75, 32, 0.55 * vol, 0.004, 0.35, 0, out);
  noise('lowpass', 250, 1, 0.35 * vol, 0.003, 0.2, 0, out);
  tone('square', 160, 140, 0.03 * vol, 0.003, 0.15, 0, out); // метален призвук
}

// ---------- "Устата" на чудовището: само по един вик наведнъж ----------
// Ако реве, нов писък не почва върху него (иначе звуците се застъпват и накъсват)
let vocalUntil = 0;
let vocalPrio = 0; // 0 дишане, 1 ръмжене, 2 рев/писък

// Кое чудовище издава звуците: 1 = Обект 01, 2 = Обект 02 (по-тежко и по-ниско)
let monsterKind = 1;
export function setMonsterKind(k) {
  monsterKind = k === 2 ? 2 : 1;
}
function vocalFree(prio) {
  return !ctx || ctx.currentTime > vocalUntil - 0.15 || prio > vocalPrio;
}
function vocalStart(prio, dur) {
  vocalUntil = ctx.currentTime + dur;
  vocalPrio = prio;
}

// ---------- РЕВЪТ — когато те чуе ----------
// Пищящ рев: гърлен вик, който се качва и пада, с хрипове и много ехо
export function playRoar(vol = 1, pan = 0) {
  if (monsterKind === 2) {
    playRoar2(vol, pan);
    return;
  }
  if (!ctx || !vocalFree(2)) return;
  if (baked.m1roar && !baking) {
    vocalStart(2, 2.3);
    playBaked('m1roar', vol, pan, { gain: SFX_GAIN.m1roar, important: true });
    return;
  }
  const t = ctx.currentTime;
  const dur = 2.3;
  vocalStart(2, dur);
  const out = outNode(pan, 0.9);

  // "изкривяване" — прави вика груб и скъсан
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) {
    const x = (i / 1023) * 2 - 1;
    curve[i] = Math.tanh(x * 4);
  }
  shaper.curve = curve;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.55 * vol, t + 0.12);
  env.gain.setValueAtTime(0.55 * vol, t + dur * 0.55);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  // гласът — няколко леко различни тона, които се качват и после падат
  const voiceBus = ctx.createGain();
  voiceBus.gain.value = 0.5;
  const nodes = [];
  for (const [mul, det] of [[1, 0], [1.01, 8], [0.5, 0], [1.5, -10]]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(140 * mul, t);
    o.frequency.linearRampToValueAtTime(340 * mul, t + 0.35);   // вика нагоре
    o.frequency.linearRampToValueAtTime(300 * mul, t + 1.2);
    o.frequency.linearRampToValueAtTime(150 * mul, t + dur);    // и пада
    o.detune.value = det;
    // треперене на гласа
    const vib = ctx.createOscillator();
    vib.frequency.value = 9 + Math.random() * 4;
    const vg = ctx.createGain();
    vg.gain.value = 18 * mul;
    vib.connect(vg).connect(o.frequency);
    o.connect(voiceBus);
    nodes.push(o, vib);
  }
  // хриптенето в гърлото
  const rasp = ctx.createBufferSource();
  rasp.buffer = noiseBuf;
  rasp.loop = true;
  const raspF = ctx.createBiquadFilter();
  raspF.type = 'bandpass';
  raspF.frequency.value = 1500;
  raspF.Q.value = 0.8;
  const raspG = ctx.createGain();
  raspG.gain.value = 0.7;
  const flutter = ctx.createOscillator();
  flutter.frequency.value = 30;
  const fg = ctx.createGain();
  fg.gain.value = 0.5;
  flutter.connect(fg).connect(raspG.gain);
  rasp.connect(raspF).connect(raspG).connect(voiceBus);
  nodes.push(rasp, flutter);

  // "Ааа" — филтри, които правят звука да прилича на глас (форманти)
  voiceBus.connect(shaper);
  const mix = ctx.createGain();
  mix.gain.value = 1;
  for (const [f, q, g] of [[750, 5, 1], [1250, 6, 0.7], [2600, 8, 0.4]]) {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(f * 0.8, t);
    bp.frequency.linearRampToValueAtTime(f, t + 0.4);
    bp.Q.value = q;
    const gg = ctx.createGain();
    gg.gain.value = g;
    shaper.connect(bp).connect(gg).connect(mix);
  }
  mix.connect(env).connect(out);

  // ниско боботене под вика (усещаш го в гърдите)
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(65, t);
  sub.frequency.linearRampToValueAtTime(45, t + dur);
  const subG = ctx.createGain();
  subG.gain.setValueAtTime(0, t);
  subG.gain.linearRampToValueAtTime(0.5 * vol, t + 0.15);
  subG.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  sub.connect(subG).connect(out);
  nodes.push(sub);

  for (const n of nodes) {
    n.start(t);
    n.stop(t + dur + 0.1);
  }
}

// ---------- Сърцето ----------
// Два удара: "туп-туп". vol = 0..1
export function playHeartbeat(vol = 1) {
  if (!ctx || vol <= 0.01) return;
  if (playBaked('heart', vol, 0, { important: true })) return;
  const out = outNode(0, 0);
  tone('sine', 62, 38, 0.7 * vol, 0.008, 0.14, 0, out);
  noise('lowpass', 120, 1, 0.3 * vol, 0.005, 0.1, 0, out);
  tone('sine', 55, 34, 0.5 * vol, 0.008, 0.16, 0.2, out);
  noise('lowpass', 110, 1, 0.2 * vol, 0.005, 0.1, 0.2, out);
}

// ---------- Дишането на чудовището ----------
// Бавно, хрипливо вдишване и дълго, мокро издишване
function breathPart(when, dur, f0, f1, peak, out) {
  const t = ctx.currentTime + when;
  // въздухът
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 2.5;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.linearRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + dur * 0.35);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
  // хриптенето в гърлото
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(48 + Math.random() * 8, t);
  const am = ctx.createGain();
  am.gain.value = 0.5;
  const rattle = ctx.createOscillator();
  rattle.frequency.value = 18 + Math.random() * 10;
  const rg = ctx.createGain();
  rg.gain.value = 0.5;
  rattle.connect(rg).connect(am.gain);
  const lf = ctx.createBiquadFilter();
  lf.type = 'lowpass';
  lf.frequency.value = 380;
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0, t);
  g2.gain.linearRampToValueAtTime(peak * 0.9, t + dur * 0.4);
  g2.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(am).connect(lf).connect(g2).connect(out);
  o.start(t);
  rattle.start(t);
  o.stop(t + dur + 0.05);
  rattle.stop(t + dur + 0.05);
}

export function playBreath(vol = 1, pan = 0) {
  {
    const key = monsterKind === 2 ? 'm2breath' : 'm1breath';
    if (baked[key] && !baking) {
      if (!ctx || vol <= 0.01 || !vocalFree(0)) return;
      vocalStart(0, 1.6);
      playBaked(key, vol, pan, { gain: SFX_GAIN[key], rate: rnd(0.95, 1.05) });
      return;
    }
  }
  if (monsterKind === 2) {
    playBreath2(vol, pan);
    return;
  }
  if (!ctx || vol <= 0.01 || !vocalFree(0)) return;
  vocalStart(0, 3.0);
  const out = outNode(pan, 0.35);
  breathPart(0, 1.1, 500, 950, 0.22 * vol, out);    // вдишва
  breathPart(1.3, 1.7, 850, 380, 0.3 * vol, out);   // издишва
}

// =====================================================
//  ЕТАП 11: гонене и удари
// =====================================================

// Тежка стъпка на чудовището
export function playMonsterStep(vol = 1, pan = 0) {
  if (playBaked(monsterKind === 2 ? 'm2step' : 'm1step', vol, pan,
    { gain: SFX_GAIN[monsterKind === 2 ? 'm2step' : 'm1step'], rate: rnd(0.93, 1.07) })) return;
  if (monsterKind === 2) {
    playMonsterStep2(vol, pan);
    return;
  }
  if (!ctx || vol <= 0.01) return;
  const out = outNode(pan, 0.3);
  tone('sine', 70 * vary(0.1), 35, 0.45 * vol, 0.004, 0.18, 0, out);
  noise('lowpass', 400 * vary(0.2), 1, 0.35 * vol, 0.003, 0.12, 0, out);
  // ноктите тракат по пода
  noise('bandpass', 3500, 6, 0.06 * vol, 0.001, 0.03, 0.05, out);
}

// Замахът — свистене на въздух
export function playSwipe(vol = 1, pan = 0) {
  if (!ctx) return;
  {
    const key = monsterKind === 2 ? 'm2swipe' : 'm1attack';
    if (playBaked(key, Math.min(1, vol), pan, { gain: SFX_GAIN[key], important: true })) return;
  }
  const t = ctx.currentTime;
  const out = outNode(pan, 0.2);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.5;
  f.frequency.setValueAtTime(400, t);
  f.frequency.exponentialRampToValueAtTime(2500, t + 0.18);
  f.frequency.exponentialRampToValueAtTime(600, t + 0.3);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.5 * vol, t + 0.15);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + 0.35);
}

// Удар по теб — тъп удар, "хрущене" и звънтене в ушите
export function playHit() {
  if (!ctx) return;
  const out = outNode(0, 0.15);
  tone('sine', 90, 30, 0.9, 0.002, 0.3, 0, out);
  noise('lowpass', 700, 1, 0.9, 0.002, 0.2, 0, out);
  noise('bandpass', 1800, 2, 0.35, 0.002, 0.08, 0.01, out);   // хрущене
  tone('sine', 3800, 3700, 0.04, 0.05, 1.6, 0.05, out);         // звънтене в ушите
}

// =====================================================
//  ЕТАП 12: скок, борба, ухапване
// =====================================================

// Пронизителен писък (преди да скочи и докато е върху теб)
export function playScreech(vol = 1, pan = 0) {
  if (!ctx || !vocalFree(2)) return;
  if (monsterKind === 2 && baked.m2charge && !baking) {
    vocalStart(2, 2.4); // засилва се: рев + тежки стъпки
    playBaked('m2charge', vol, pan, { gain: SFX_GAIN.m2charge, important: true });
    return;
  }
  const t = ctx.currentTime;
  const dur = 0.9 + Math.random() * 0.4;
  vocalStart(2, dur);
  const out = outNode(pan, 0.7);
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(512);
  for (let i = 0; i < 512; i++) curve[i] = Math.tanh(((i / 511) * 2 - 1) * 5);
  shaper.curve = curve;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.35 * vol, t + 0.05);
  env.gain.setValueAtTime(0.35 * vol, t + dur * 0.6);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const nodes = [];
  // второто чудовище пищи по-ниско и по-грубо
  const base = monsterKind === 2 ? 230 + Math.random() * 60 : 420 + Math.random() * 120;
  for (const [mul, det] of [[1, 0], [1.02, 15], [1.5, -10], [2.01, 0]]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(base * mul, t);
    o.frequency.linearRampToValueAtTime(base * 1.9 * mul, t + 0.15);
    o.frequency.linearRampToValueAtTime(base * 1.4 * mul, t + dur);
    o.detune.value = det;
    const vib = ctx.createOscillator();
    vib.frequency.value = 14 + Math.random() * 6;
    const vg = ctx.createGain();
    vg.gain.value = 40 * mul;
    vib.connect(vg).connect(o.frequency);
    o.connect(shaper);
    nodes.push(o, vib);
  }
  const rasp = ctx.createBufferSource();
  rasp.buffer = noiseBuf;
  rasp.loop = true;
  const rf = ctx.createBiquadFilter();
  rf.type = 'bandpass';
  rf.frequency.value = 3000;
  rf.Q.value = 1;
  const rg = ctx.createGain();
  rg.gain.value = 0.6;
  rasp.connect(rf).connect(rg).connect(shaper);
  nodes.push(rasp);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1800;
  bp.Q.value = 1.2;
  shaper.connect(bp).connect(env).connect(out);
  for (const n of nodes) {
    n.start(t);
    n.stop(t + dur + 0.05);
  }
}

// Захапва — зъбите щракат, мокро хрущене
export function playBite(vol = 1) {
  if (!ctx) return;
  const out = outNode(0, 0.2);
  noise('bandpass', 2500, 3, 0.5 * vol, 0.001, 0.04, 0, out);      // щрак
  noise('lowpass', 900, 1, 0.5 * vol, 0.003, 0.15, 0.03, out);     // мокро
  noise('bandpass', 1200, 4, 0.25 * vol, 0.002, 0.09, 0.06, out);  // хрущене
  tone('sine', 120, 50, 0.3 * vol, 0.003, 0.12, 0.02, out);
}

// Риташ / блъскаш го от себе си
export function playShove() {
  if (!ctx) return;
  const out = outNode(0, 0.3);
  tone('sine', 85, 35, 0.8, 0.003, 0.3, 0, out);
  noise('lowpass', 600, 1, 0.8, 0.003, 0.25, 0, out);
}

// Всеки път, когато натиснеш E в борбата — кратко "блъскане"
export function playStruggle() {
  if (!ctx) return;
  const out = outNode((Math.random() - 0.5) * 0.4, 0.05);
  noise('lowpass', 500 * vary(0.3), 1, 0.35, 0.002, 0.08, 0, out);
  tone('sine', 110 * vary(0.2), 60, 0.2, 0.002, 0.08, 0, out);
}

// =====================================================
//  ЕТАП 13: шкафчета
// =====================================================

// Влизаш / излизаш от шкафче — метално тракане и скърцане
export function playLocker(open) {
  if (!ctx) return;
  const out = outNode(0, 0.2);
  creak(open ? 0.35 : 0.25, 0.04, out);
  noise('bandpass', 900, 3, 0.35, 0.002, 0.12, open ? 0.25 : 0.0, out);   // метал
  tone('square', 220, 200, 0.03, 0.002, 0.15, open ? 0.25 : 0.0, out);
  if (!open) noise('lowpass', 500, 1, 0.4, 0.002, 0.1, 0.2, out);       // затваря
}

// Чудовището души (кратки вдишвания през носа)
export function playSniff(vol = 1, pan = 0) {
  if (!ctx || vol <= 0.01) return;
  const out = outNode(pan, 0.2);
  for (let i = 0; i < 3; i++) {
    noise('bandpass', 1800 + Math.random() * 600, 2, 0.2 * vol, 0.02, 0.1, i * 0.16, out);
  }
}

// Мини играта: уцели / не уцели
export function playTick(good) {
  if (!ctx) return;
  const out = outNode(0, 0);
  if (good) tone('sine', 520, 520, 0.05, 0.003, 0.08, 0, out);
  else tone('square', 140, 90, 0.08, 0.003, 0.2, 0, out);
}

// Тежка врата пада на пода — метален плясък и прах
export function playDoorSlam(vol = 1, pan = 0) {
  if (!ctx || !(vol > 0.01)) return;
  const out = outNode(pan, 0.7);
  tone('sine', 65, 30, 0.9 * vol, 0.002, 0.5, 0, out);
  noise('lowpass', 500, 1, 0.9 * vol, 0.002, 0.45, 0, out);
  noise('bandpass', 1400, 3, 0.35 * vol, 0.002, 0.25, 0.01, out);
  tone('square', 180, 160, 0.05 * vol, 0.002, 0.6, 0.01, out);   // метълът звънти
  noise('bandpass', 3000, 1, 0.08 * vol, 0.05, 0.8, 0.1, out);    // прах / дребни парчета
}

// =====================================================
//  ЕТАЖ 2
// =====================================================

// Стъпка във вода — шляпане (чува се доста!)
export function playSplash(kind = 'walk') {
  if (!ctx) return;
  if (playBaked('sp_' + kind, 1, (Math.random() - 0.5) * 0.2, { rate: rnd(0.94, 1.06) })) return;
  const out = outNode((Math.random() - 0.5) * 0.2, 0.35);
  const v = kind === 'run' ? 0.6 : kind === 'crouch' ? 0.2 : 0.4;
  noise('bandpass', 900 * vary(0.3), 1.2, v * 0.6, 0.01, 0.18, 0, out);   // шляп
  noise('highpass', 2500, 0.7, v * 0.35, 0.02, 0.25, 0.03, out);          // пръски
  tone('sine', 300 * vary(0.2), 140, v * 0.15, 0.005, 0.08, 0.01, out);   // "блоп"
  for (let i = 0; i < 3; i++) {
    tone('sine', 900 + Math.random() * 900, 500, v * 0.05, 0.002, 0.04, 0.1 + Math.random() * 0.2, out); // капки
  }
}

// Слизане/качване по стълбите (няколко стъпки по метал)
export function playStairs() {
  if (!ctx) return;
  for (let i = 0; i < 7; i++) {
    const out = outNode(i % 2 ? 0.1 : -0.1, 0.4);
    noise('lowpass', 700 * vary(0.2), 0.7, 0.3, 0.002, 0.08, i * 0.22, out);
    tone('square', 160 * vary(0.1), 120, 0.02, 0.002, 0.08, i * 0.22, out); // метал звънти
  }
}

// =====================================================
//  ОРЪЖИЕ И АПТЕЧКИ
// =====================================================

// Изстрел — силен гръм и дълго ехо по коридорите
export function playGunshot() {
  if (!ctx) return;
  const out = outNode(0, 1.0);
  noise('lowpass', 3500, 0.7, 1.0, 0.001, 0.12, 0, out);     // пукът
  noise('bandpass', 1200, 0.8, 0.6, 0.001, 0.3, 0, out);
  tone('sine', 140, 40, 0.9, 0.001, 0.25, 0, out);            // удар в гърдите
  noise('lowpass', 500, 0.7, 0.35, 0.02, 1.4, 0.03, out);     // ехото "търкаля"
  noise('highpass', 5000, 0.7, 0.12, 0.001, 0.05, 0.08, out); // гилзата изхвръква
  tone('sine', 4200, 4000, 0.03, 0.001, 0.08, 0.35, out);     // гилзата пада
  tone('sine', 3800, 3600, 0.02, 0.001, 0.06, 0.48, out);
}

// Празен пистолет — щрак
export function playDryFire() {
  if (!ctx) return;
  const out = outNode(0.1, 0.05);
  noise('bandpass', 3000, 3, 0.3, 0.001, 0.03, 0, out);
  tone('square', 900, 700, 0.04, 0.001, 0.03, 0, out);
}

// Вадиш / прибираш пистолета
export function playHolster(out) {
  if (!ctx) return;
  const o = outNode(0.15, 0.05);
  noise('bandpass', 2000, 1.5, 0.15, 0.01, 0.08, 0, o);
  if (out) {
    noise('bandpass', 3500, 4, 0.2, 0.001, 0.03, 0.12, o);  // затворът щраква
    tone('square', 1200, 900, 0.03, 0.001, 0.03, 0.12, o);
  }
}

// Куршумът удря чудовището
export function playFleshHit(pan = 0) {
  if (!ctx) return;
  const out = outNode(pan, 0.2);
  noise('lowpass', 900, 1, 0.6, 0.001, 0.1, 0, out);
  noise('bandpass', 1500, 2, 0.3, 0.002, 0.08, 0.01, out);
}

// Взимаш нещо (аптечка, пистолет)
export function playPickup() {
  if (!ctx) return;
  const out = outNode(0.1, 0.05);
  noise('bandpass', 1500, 1, 0.25, 0.01, 0.12, 0, out);
  noise('lowpass', 800, 1, 0.2, 0.005, 0.08, 0.08, out);
}

// Ползваш аптечка — цип, бинт, хапчета
export function playMedkit() {
  if (!ctx) return;
  const out = outNode(0, 0.05);
  for (let i = 0; i < 9; i++) noise('bandpass', 2500 + i * 150, 3, 0.12, 0.002, 0.02, i * 0.025, out); // ципът
  noise('highpass', 3000, 0.7, 0.2, 0.02, 0.35, 0.35, out);                                          // бинтът се къса
  for (let i = 0; i < 4; i++) tone('sine', 2500 + Math.random() * 800, 2200, 0.04, 0.001, 0.05, 0.8 + i * 0.05, out); // хапчета
}

// =====================================================
//  СЕЙФЪТ, ПРЕТЪРСВАНЕТО, ВЕНТИЛАЦИЯТА
// =====================================================

// Цъкане на шайбата (при всяко число)
export function playDialTick() {
  if (!ctx) return;
  const out = outNode(0, 0.02);
  noise('bandpass', 4200, 6, 0.08, 0.001, 0.012, 0, out);
}

// Числото е въведено — по-силно щракване
export function playDialSet() {
  if (!ctx) return;
  const out = outNode(0, 0.05);
  noise('bandpass', 2500, 4, 0.25, 0.001, 0.03, 0, out);
  tone('square', 600, 500, 0.04, 0.001, 0.04, 0, out);
}

// Грешен код
export function playSafeWrong() {
  if (!ctx) return;
  const out = outNode(0, 0.1);
  noise('lowpass', 500, 1, 0.4, 0.002, 0.1, 0, out);
  tone('square', 160, 120, 0.06, 0.002, 0.25, 0.02, out);
}

// Сейфът се отваря — тежко "клак" и скърцане
export function playSafeOpen() {
  if (!ctx) return;
  const out = outNode(0, 0.3);
  noise('lowpass', 700, 1, 0.7, 0.002, 0.15, 0, out);
  tone('sine', 110, 60, 0.4, 0.002, 0.2, 0, out);
  creak(0.7, 0.25, out);
}

// Претърсваш тяло — дрехи, шумолене
export function playSearch() {
  if (!ctx) return;
  const out = outNode(0, 0.05);
  for (let i = 0; i < 6; i++) {
    noise('bandpass', 1200 + Math.random() * 1500, 1, 0.15, 0.02, 0.1, i * 0.12 + Math.random() * 0.05, out);
  }
}

// Пълзиш във вентилацията — глухи удари по ламарина
export function playCrawl() {
  if (!ctx) return;
  const out = outNode((Math.random() - 0.5) * 0.3, 0.4);
  noise('lowpass', 400 * vary(0.2), 1, 0.25, 0.003, 0.08, 0, out);
  tone('square', 95 * vary(0.1), 80, 0.025, 0.003, 0.18, 0, out); // ламарината "бучи"
  noise('bandpass', 1800, 2, 0.04, 0.01, 0.1, 0.05, out);
}


// =====================================================
//  ОБЕКТ 02 — по-тежки, по-ниски и по-страшни звуци
// =====================================================
function distCurve(amount) {
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) curve[i] = Math.tanh(((i / 1023) * 2 - 1) * amount);
  return curve;
}

// РЕВЪТ на Обект 02: дълбок, дълъг, "два гласа" — ниско ревящо гърло
// и над него пронизителен писък. force = пуска се, дори ако друг глас звучи
export function playRoar2(vol = 1, pan = 0, force = false) {
  if (!ctx || (!force && !vocalFree(2))) return;
  if (baked.m2roar && !baking) {
    vocalStart(2, 3.1);
    playBaked('m2roar', vol, pan, { gain: SFX_GAIN.m2roar, important: true });
    return;
  }
  const t = ctx.currentTime;
  const dur = 3.1;
  vocalStart(2, dur);
  const out = outNode(pan, 0.7);
  const shaper = ctx.createWaveShaper();
  shaper.curve = distCurve(7);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.48 * vol, t + 0.18);
  env.gain.setValueAtTime(0.48 * vol, t + dur * 0.6);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const voiceBus = ctx.createGain();
  voiceBus.gain.value = 0.5;
  const nodes = [];
  // ниското гърло
  for (const [mul, det] of [[1, 0], [1.02, 12], [0.5, 0], [0.75, -8]]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(70 * mul, t);
    o.frequency.linearRampToValueAtTime(175 * mul, t + 0.45);
    o.frequency.linearRampToValueAtTime(150 * mul, t + 1.6);
    o.frequency.linearRampToValueAtTime(62 * mul, t + dur);
    o.detune.value = det;
    const vib = ctx.createOscillator();
    vib.frequency.value = 6 + Math.random() * 3;
    const vg = ctx.createGain();
    vg.gain.value = 10 * mul;
    vib.connect(vg).connect(o.frequency);
    o.connect(voiceBus);
    nodes.push(o, vib);
  }
  // хриптене в гърлото (мокро, тежко)
  const rasp = ctx.createBufferSource();
  rasp.buffer = noiseBuf;
  rasp.loop = true;
  const rf = ctx.createBiquadFilter();
  rf.type = 'bandpass';
  rf.frequency.value = 900;
  rf.Q.value = 0.7;
  const rg = ctx.createGain();
  rg.gain.value = 0.9;
  const flutter = ctx.createOscillator();
  flutter.frequency.value = 17;
  const fg = ctx.createGain();
  fg.gain.value = 0.6;
  flutter.connect(fg).connect(rg.gain);
  rasp.connect(rf).connect(rg).connect(voiceBus);
  nodes.push(rasp, flutter);
  voiceBus.connect(shaper);
  const mix = ctx.createGain();
  for (const [f, q, g] of [[480, 4, 1], [820, 5, 0.75], [1900, 7, 0.35]]) {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(f * 0.7, t);
    bp.frequency.linearRampToValueAtTime(f, t + 0.5);
    bp.frequency.linearRampToValueAtTime(f * 0.8, t + dur);
    bp.Q.value = q;
    const gg = ctx.createGain();
    gg.gain.value = g;
    shaper.connect(bp).connect(gg).connect(mix);
  }
  mix.connect(env).connect(out);
  // вторият глас — писък отгоре (влиза малко след началото)
  const scr = ctx.createGain();
  scr.gain.setValueAtTime(0, t);
  scr.gain.linearRampToValueAtTime(0, t + 0.3);
  scr.gain.linearRampToValueAtTime(0.07 * vol, t + 0.6);
  scr.gain.setValueAtTime(0.07 * vol, t + dur * 0.55);
  scr.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const scrShaper = ctx.createWaveShaper();
  scrShaper.curve = distCurve(4);
  for (const mul of [1, 1.013]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(600 * mul, t);
    o.frequency.linearRampToValueAtTime(1100 * mul, t + 0.7);
    o.frequency.linearRampToValueAtTime(700 * mul, t + dur);
    const vib = ctx.createOscillator();
    vib.frequency.value = 13;
    const vg = ctx.createGain();
    vg.gain.value = 45;
    vib.connect(vg).connect(o.frequency);
    o.connect(scrShaper);
    nodes.push(o, vib);
  }
  const scrBp = ctx.createBiquadFilter();
  scrBp.type = 'bandpass';
  scrBp.frequency.value = 2200;
  scrBp.Q.value = 1.5;
  scrShaper.connect(scrBp).connect(scr).connect(out);
  // земята трепери — много ниско боботене
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(48, t);
  sub.frequency.linearRampToValueAtTime(30, t + dur);
  const subG = ctx.createGain();
  subG.gain.setValueAtTime(0, t);
  subG.gain.linearRampToValueAtTime(0.4 * vol, t + 0.2);
  subG.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  sub.connect(subG).connect(out);
  nodes.push(sub);
  for (const n of nodes) {
    n.start(t);
    n.stop(t + dur + 0.1);
  }
}

// Ръмжене на Обект 02 — много ниско, дълго, с мокро щракане
export function playGrowl2(vol = 1, pan = 0, force = false) {
  if (!ctx || vol <= 0.01 || (!force && !vocalFree(1))) return;
  if (baked.m2growl && !baking) {
    vocalStart(1, 2.3);
    playBaked('m2growl', vol, pan, { gain: SFX_GAIN.m2growl, rate: rnd(0.95, 1.05), important: force });
    return;
  }
  const t = ctx.currentTime;
  const dur = 1.8 + Math.random() * 0.9;
  vocalStart(1, dur);
  const out = outNode(pan, 0.45);
  const nodes = [];
  const amp = ctx.createGain();
  amp.gain.value = 0.5;
  for (const [type, f] of [['sawtooth', 46 + Math.random() * 8], ['sawtooth', 34]]) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.linearRampToValueAtTime(f * 0.8, t + dur);
    o.connect(amp);
    nodes.push(o);
  }
  const trem = ctx.createOscillator();
  trem.frequency.value = 13 + Math.random() * 6;
  const tremG = ctx.createGain();
  tremG.gain.value = 0.5;
  trem.connect(tremG).connect(amp.gain);
  nodes.push(trem);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 430;
  const shaper = ctx.createWaveShaper();
  shaper.curve = distCurve(3);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.36 * vol, t + 0.35);
  g.gain.linearRampToValueAtTime(0.27 * vol, t + dur * 0.7);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  amp.connect(shaper).connect(f).connect(g).connect(out);
  for (const n of nodes) {
    n.start(t);
    n.stop(t + dur + 0.05);
  }
  noise('bandpass', 600, 1.2, 0.16 * vol, 0.4, dur, 0, out);           // въздухът
  // мокро щракане в гърлото
  for (let i = 0; i < 4; i++) {
    noise('bandpass', 2000 + Math.random() * 1500, 5, 0.12 * vol, 0.002, 0.03, 0.2 + Math.random() * (dur - 0.4), out);
  }
}

// Дишането на Обект 02 — по-дълбоко, по-силно, със "сумтене"
export function playBreath2(vol = 1, pan = 0) {
  if (!ctx || vol <= 0.01 || !vocalFree(0)) return;
  vocalStart(0, 3.2);
  const out = outNode(pan, 0.35);
  breathPart(0, 1.2, 300, 640, 0.24 * vol, out);    // вдишва
  breathPart(1.35, 1.8, 580, 240, 0.3 * vol, out);  // издишва
  noise('lowpass', 320, 1, 0.18 * vol, 0.01, 0.16, 3.0, out); // сумти
}

// Стъпка на Обект 02 — тежко "тупване", подът трепери
export function playMonsterStep2(vol = 1, pan = 0) {
  if (!ctx || vol <= 0.01) return;
  const out = outNode(pan, 0.2);
  tone('sine', 60 * vary(0.1), 30, 0.42 * vol, 0.004, 0.17, 0, out);
  noise('lowpass', 300 * vary(0.2), 1, 0.32 * vol, 0.003, 0.14, 0, out);
  noise('bandpass', 2600, 5, 0.08 * vol, 0.001, 0.04, 0.04, out);     // ноктите
  noise('bandpass', 5000, 3, 0.03 * vol, 0.002, 0.15, 0.08, out);     // прахът и дрънчене
}

// =====================================================
//  СЦЕНАТА В ЛАБОРАТОРИЯТА
// =====================================================

// Взимаш спринцовката — звън на стъкло
export function playGlass() {
  if (!ctx) return;
  const out = outNode(0, 0.3);
  tone('sine', 2400, 2350, 0.1, 0.002, 0.35, 0, out);
  tone('sine', 3150, 3100, 0.07, 0.002, 0.3, 0.06, out);
  noise('highpass', 5000, 1, 0.05, 0.001, 0.05, 0, out);
}

// Забиваш иглата: свистене, тъп удар в месото, хлъзгаво и съскане (инжекцията)
export function playStab() {
  if (!ctx) return;
  const out = outNode(0, 0.25);
  noise('bandpass', 1400, 1.5, 0.35, 0.05, 0.12, 0, out);         // замахът
  tone('sine', 110, 40, 0.8, 0.002, 0.22, 0.12, out);             // удар
  noise('lowpass', 800, 1, 0.7, 0.002, 0.18, 0.12, out);          // мокро
  noise('bandpass', 1800, 3, 0.3, 0.002, 0.08, 0.13, out);        // хрущене
  noise('highpass', 3500, 0.7, 0.12, 0.1, 0.7, 0.3, out);         // инжекцията съска
}

// Обект 01 умира — пищи, гласът се къса и преминава в гъргорене
// (не чака другите гласове — това е част от сцената)
export function playM1Death(vol = 1, pan = 0, dur = 2.4) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const out = outNode(pan, 0.8);
  const shaper = ctx.createWaveShaper();
  shaper.curve = distCurve(5);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.4 * vol, t + 0.05);
  env.gain.setValueAtTime(0.4 * vol, t + dur * 0.45);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const nodes = [];
  const base = 380 + Math.random() * 60;
  for (const [mul, det] of [[1, 0], [1.03, 20], [1.5, -15]]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(base * mul, t);
    o.frequency.linearRampToValueAtTime(base * 1.8 * mul, t + 0.25);
    o.frequency.linearRampToValueAtTime(base * 1.2 * mul, t + dur * 0.5);
    o.frequency.exponentialRampToValueAtTime(base * 0.3 * mul, t + dur);  // гласът "пада"
    o.detune.value = det;
    const vib = ctx.createOscillator();
    vib.frequency.setValueAtTime(9, t);
    vib.frequency.linearRampToValueAtTime(24, t + dur);                    // трепери все повече
    const vg = ctx.createGain();
    vg.gain.value = 60 * mul;
    vib.connect(vg).connect(o.frequency);
    o.connect(shaper);
    nodes.push(o, vib);
  }
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1500;
  bp.Q.value = 1;
  shaper.connect(bp).connect(env).connect(out);
  // гъргорене накрая
  const gur = ctx.createBufferSource();
  gur.buffer = noiseBuf;
  gur.loop = true;
  const gf = ctx.createBiquadFilter();
  gf.type = 'lowpass';
  gf.frequency.value = 500;
  const gg = ctx.createGain();
  gg.gain.setValueAtTime(0, t);
  gg.gain.linearRampToValueAtTime(0, t + dur * 0.4);
  gg.gain.linearRampToValueAtTime(0.35 * vol, t + dur * 0.6);
  gg.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.5);
  const am = ctx.createOscillator();
  am.frequency.value = 11;
  const amg = ctx.createGain();
  amg.gain.value = 0.3;
  am.connect(amg).connect(gg.gain);
  gur.connect(gf).connect(gg).connect(out);
  nodes.push(gur, am);
  for (const n of nodes) {
    n.start(t);
    n.stop(t + dur + 0.6);
  }
}

// Разкъсване на месо — мокро, жилаво скъсване
export function playRip(vol = 1, pan = 0) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const out = outNode(pan, 0.3);
  for (let i = 0; i < 3; i++) {
    const w = i * 0.07 + Math.random() * 0.04;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 2.5;
    f.frequency.setValueAtTime(500 + Math.random() * 300, t + w);
    f.frequency.exponentialRampToValueAtTime(2400 + Math.random() * 800, t + w + 0.25);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t + w);
    g.gain.linearRampToValueAtTime(0.4 * vol, t + w + 0.03);
    // "накъсано" — жилите се късат една по една
    for (let k = 1; k < 6; k++) g.gain.setValueAtTime((k % 2 ? 0.12 : 0.4) * vol, t + w + 0.03 + k * 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, t + w + 0.32);
    src.connect(f).connect(g).connect(out);
    src.start(t + w, Math.random() * 0.5);
    src.stop(t + w + 0.35);
  }
  noise('lowpass', 600, 1, 0.45 * vol, 0.005, 0.25, 0.02, out);       // мокро
}

// Хрущене на кости
export function playCrunch(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = outNode(pan, 0.25);
  for (let i = 0; i < 6; i++) {
    noise('bandpass', 2200 + Math.random() * 2200, 6, (0.3 + Math.random() * 0.2) * vol, 0.001, 0.025, i * 0.035 + Math.random() * 0.02, out);
  }
  tone('sine', 140, 50, 0.45 * vol, 0.002, 0.12, 0, out);
  noise('lowpass', 700, 1, 0.35 * vol, 0.003, 0.15, 0.03, out);
}

// Тежко тяло пада/се блъска (скокът на Обект 02 върху Обект 01)
export function playBodyImpact(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = outNode(pan, 0.5);
  tone('sine', 70, 28, 0.7 * vol, 0.003, 0.35, 0, out);
  noise('lowpass', 350, 1, 0.65 * vol, 0.003, 0.3, 0, out);
  noise('bandpass', 1500, 2, 0.4 * vol, 0.002, 0.12, 0.01, out);
  noise('bandpass', 3000, 4, 0.15 * vol, 0.003, 0.3, 0.05, out);       // нещо дрънчи
}

// =====================================================
//  ЕТАП 21: бомбата, газта, генераторът, количката, огънят
// =====================================================

// Писукане на бомбата (обратното броене)
export function playBeep(high = false) {
  if (!ctx) return;
  const out = outNode(0, 0.1);
  tone('square', high ? 2200 : 1600, high ? 2200 : 1600, 0.06, 0.002, 0.08, 0, out);
}

// ВЗРИВЪТ: удар, бучене, падащи парчета и пищене в ушите
export function playExplosion(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = bigOut(pan, 1.15, 1.0);
  // ударната вълна — дълбок удар, който усещаш
  tone('sine', 70, 16, 1.3 * vol, 0.002, 2.2, 0, out);
  tone('sine', 38, 18, 1.1 * vol, 0.002, 1.6, 0, out);
  noise('lowpass', 900, 0.8, 1.3 * vol, 0.002, 2.4, 0, out);
  noise('lowpass', 3500, 0.6, 0.6 * vol, 0.001, 0.6, 0, out);       // рязкото "пук" отпред
  noise('highpass', 4000, 0.7, 0.35 * vol, 0.001, 0.25, 0, out);
  // тътенът продължава — бетонът се срутва
  noise('lowpass', 260, 1, 0.75 * vol, 0.3, 3.2, 0.25, out);
  tone('sine', 42, 30, 0.45 * vol, 0.3, 2.8, 0.3, out);
  // парчета бетон падат навсякъде
  for (let i = 0; i < 22; i++) {
    noise('bandpass', 900 + Math.random() * 3200, 3, (0.1 + Math.random() * 0.16) * vol, 0.002, 0.08 + Math.random() * 0.1,
      0.3 + Math.random() * 2.6, out);
  }
  // пищене в ушите (дълго) — то НЕ се приглушава (то е в главата ти)
  const ring = ctx.createGain();
  ring.gain.value = volume;
  ring.connect(limiterNode);
  tone('sine', 3600, 3480, 0.05 * Math.max(0.4, vol), 0.25, 4.5, 0.15, ring);
  // всичко останало заглъхва за няколко секунди
  muffleHearing(0.85 * vol, 4);
}

// Газът тръгва — съскане и скърцане на крана
export function playGasHiss() {
  if (!ctx) return;
  const out = outNode(0, 0.3);
  creak(1.4, 0, out);
  noise('highpass', 3000, 0.7, 0.16, 0.6, 2.4, 0.8, out);
  noise('bandpass', 900, 1, 0.08, 0.5, 2.0, 0.9, out);
}

// Искра — грешен кабел (силно пращене)
export function playZap() {
  if (!ctx) return;
  const out = outNode(0, 0.2);
  tone('square', 120, 60, 0.18, 0.002, 0.15, 0, out);
  noise('highpass', 2500, 1, 0.35, 0.001, 0.12, 0, out);
  noise('bandpass', 5000, 2, 0.2, 0.001, 0.06, 0.08, out);
}

// Правилен кабел — щракване
export function playClick() {
  if (!ctx) return;
  const out = outNode(0, 0.05);
  noise('bandpass', 3000, 4, 0.25, 0.001, 0.03, 0, out);
  tone('sine', 900, 700, 0.08, 0.001, 0.05, 0, out);
}

// Манивелата — механично тракане (вика се често, затова е тихо и кратко)
export function playCrank(speed = 0.5) {
  if (!ctx) return;
  const out = outNode(0, 0.05);
  noise('bandpass', 1200 + speed * 800, 5, 0.07, 0.001, 0.025, 0, out);
  tone('sine', 80 + speed * 60, 60, 0.05, 0.002, 0.05, 0, out);
}

// Двигателят "кашля" (успешен опит)
export function playEngineCough() {
  if (!ctx) return;
  const out = outNode(0, 0.25);
  for (let i = 0; i < 4; i++) {
    noise('lowpass', 300, 1, 0.3, 0.01, 0.12, i * 0.14, out);
    tone('sine', 60, 40, 0.25, 0.005, 0.12, i * 0.14, out);
  }
}

// Изгърмяване на двигателя (прекалено много обороти) — СИЛНО
export function playBackfire() {
  if (!ctx) return;
  const out = outNode(0, 0.6);
  tone('sine', 90, 30, 0.7, 0.002, 0.4, 0, out);
  noise('lowpass', 1200, 0.8, 0.7, 0.001, 0.4, 0, out);
  noise('bandpass', 3000, 2, 0.25, 0.001, 0.1, 0.01, out);
}

// Колелата на количката скърцат
export function playSqueak(vol = 1) {
  if (!ctx) return;
  const out = outNode(0, 0.1);
  const f = 1100 + Math.random() * 400;
  tone('sawtooth', f, f * 0.85, 0.02 * vol, 0.03, 0.12, 0, out);
}

// Пещта се пали — "ВУУФ"
export function playIgnite() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const out = outNode(0, 0.6);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(150, t);
  f.frequency.exponentialRampToValueAtTime(1800, t + 0.5);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.7, t + 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  src.connect(f).connect(g).connect(out);
  src.start(t);
  src.stop(t + 1.7);
  tone('sine', 60, 35, 0.6, 0.05, 1.0, 0, out);
}

// Огънят в пещта — продължителен (бучене + пращене). level 0..1
let fire = null;
export function setFireLevel(level) {
  if (!ctx) return;
  if (!fire) {
    if (level <= 0.001) return;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(master);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 500;
    const roarG = ctx.createGain();
    roarG.gain.value = 0.6;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 3.3;
    const lg = ctx.createGain();
    lg.gain.value = 0.25;
    lfo.connect(lg).connect(roarG.gain);
    src.connect(lp).connect(roarG).connect(out);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2500;
    bp.Q.value = 1.5;
    const crG = ctx.createGain();
    crG.gain.value = 0.08;
    src.connect(bp).connect(crG).connect(out);
    src.start();
    lfo.start();
    fire = { out, nodes: [src, lfo] };
  }
  const now = ctx.currentTime;
  holdParam(fire.out.gain, now);
  fire.out.gain.setTargetAtTime(Math.max(0, level) * 0.5, now, 0.4);
}
export function stopFire() {
  if (!fire) return;
  for (const n of fire.nodes) {
    try {
      n.stop();
    } catch {
      // вече е спрян
    }
  }
  fire.out.disconnect();
  fire = null;
}

// Обект 02 изгаря — дълъг, нисък писък, който се къса
export function playM2Death(vol = 1, pan = 0) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const dur = 4.2;
  const out = outNode(pan, 0.8);
  const curve = new Float32Array(512);
  for (let i = 0; i < 512; i++) curve[i] = Math.tanh(((i / 511) * 2 - 1) * 6);
  const shaper = ctx.createWaveShaper();
  shaper.curve = curve;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.38 * vol, t + 0.1);
  env.gain.setValueAtTime(0.38 * vol, t + dur * 0.5);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const nodes = [];
  for (const [mul, det] of [[1, 0], [1.02, 18], [0.5, 0], [1.5, -12]]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(240 * mul, t);
    o.frequency.linearRampToValueAtTime(520 * mul, t + 0.4);
    o.frequency.linearRampToValueAtTime(380 * mul, t + dur * 0.55);
    o.frequency.exponentialRampToValueAtTime(70 * mul, t + dur);
    o.detune.value = det;
    const vib = ctx.createOscillator();
    vib.frequency.setValueAtTime(8, t);
    vib.frequency.linearRampToValueAtTime(22, t + dur);
    const vg = ctx.createGain();
    vg.gain.value = 50 * mul;
    vib.connect(vg).connect(o.frequency);
    o.connect(shaper);
    nodes.push(o, vib);
  }
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1100;
  bp.Q.value = 0.9;
  shaper.connect(bp).connect(env).connect(out);
  for (const n of nodes) {
    n.start(t);
    n.stop(t + dur + 0.1);
  }
}

// =====================================================
//  КРАЯТ: хеликоптери (продължителен звук) и вятър
// =====================================================
let heli = null;
export function setHeliLevel(level) {
  if (!ctx) return;
  if (!heli) {
    if (level <= 0.001) return;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(master);
    const nodes = [];
    // "туп-туп-туп" на перките
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    const chop = ctx.createGain();
    chop.gain.value = 0.35;
    const lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = 4.6;
    const lg = ctx.createGain();
    lg.gain.value = 0.32;
    lfo.connect(lg).connect(chop.gain);
    src.connect(lp).connect(chop).connect(out);
    // турбината (тихо писукане)
    const whine = ctx.createOscillator();
    whine.frequency.value = 1700;
    const wg = ctx.createGain();
    wg.gain.value = 0.012;
    whine.connect(wg).connect(out);
    // вятърът
    const wind = ctx.createBufferSource();
    wind.buffer = noiseBuf;
    wind.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700;
    bp.Q.value = 0.6;
    const windG = ctx.createGain();
    windG.gain.value = 0.07;
    wind.connect(bp).connect(windG).connect(out);
    for (const n of [src, lfo, whine, wind]) {
      n.start();
      nodes.push(n);
    }
    heli = { out, nodes };
  }
  const now = ctx.currentTime;
  holdParam(heli.out.gain, now);
  heli.out.gain.setTargetAtTime(Math.max(0, level) * 0.55, now, 0.6);
}
export function stopHeli() {
  if (!heli) return;
  for (const n of heli.nodes) {
    try {
      n.stop();
    } catch {
      // вече е спрян
    }
  }
  heli.out.disconnect();
  heli = null;
}

// =====================================================
//  JUMPSCARE-ИТЕ — звуците
// =====================================================
// Кратък писък на цигулки (по-лек от playSting — за "фалшивите" страхове)
export function playScareStab(vol = 1) {
  if (!ctx) return;
  const out = outNode(0, 0.8);
  for (const fr of [740, 784, 1108]) tone('sawtooth', fr, fr * 1.6, 0.045 * vol, 0.004, 0.9, 0, out);
  tone('sine', 62, 30, 0.6 * vol, 0.003, 0.9, 0, out);
  noise('highpass', 3000, 0.7, 0.12 * vol, 0.002, 0.5, 0, out);
}

// Дървото пращи (преди гардеробът да падне)
export function playWoodCreak(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = outNode(pan, 0.4);
  creak(0.9 * vol, 0, out);
  creak(0.6 * vol, 0.25, out);
}

// Гардероб пада — тежък дървен трясък, вратите хлопат, нещо се търкаля
export function playWardrobeCrash(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = bigOut(pan, 1, 0.7);
  noise('lowpass', 500, 1, 1.15 * vol, 0.002, 0.8, 0, out);
  tone('sine', 60, 26, 1.0 * vol, 0.002, 0.9, 0, out);
  noise('bandpass', 900, 2, 0.5 * vol, 0.002, 0.25, 0.01, out);      // дървото се цепи
  noise('bandpass', 2200, 4, 0.25 * vol, 0.001, 0.08, 0.03, out);
  noise('lowpass', 700, 1, 0.45 * vol, 0.003, 0.25, 0.22, out);      // подскача
  noise('lowpass', 900, 1, 0.25 * vol, 0.003, 0.15, 0.38, out);
  for (let i = 0; i < 6; i++) noise('bandpass', 1400 + Math.random() * 2000, 5, 0.1 * vol, 0.001, 0.06, 0.3 + i * 0.12, out);
}

// Чекмеджета изхвърчат — метално плъзгане и удар (i = кое поред)
export function playDrawerSlam(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = outNode(pan, 0.5);
  noise('bandpass', 2600, 3, 0.3 * vol, 0.01, 0.09, 0, out);         // плъзга се
  noise('lowpass', 1200, 1, 0.8 * vol, 0.002, 0.25, 0.08, out);       // удря в упора
  tone('square', 320, 300, 0.07 * vol, 0.002, 0.3, 0.08, out);       // металът звънти
  tone('sine', 90, 50, 0.5 * vol, 0.002, 0.25, 0.08, out);
}

// Вратичката на шкафчето изхвърча и се удря в съседното
export function playLockerBurst(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = outNode(pan, 0.7);
  noise('lowpass', 1500, 1, 1.0 * vol, 0.001, 0.35, 0, out);
  tone('square', 210, 190, 0.1 * vol, 0.002, 0.6, 0, out);
  tone('triangle', 640, 610, 0.06 * vol, 0.002, 0.9, 0, out);
  noise('lowpass', 1100, 1, 0.6 * vol, 0.002, 0.2, 0.14, out);        // удря в стената
  tone('square', 260, 240, 0.06 * vol, 0.002, 0.4, 0.14, out);
}

// Нещо пада на пода и се търкаля (каската)
export function playClatter(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = outNode(pan, 0.4);
  for (let i = 0; i < 5; i++) {
    noise('bandpass', 1000 + Math.random() * 900, 3, (0.35 - i * 0.05) * vol, 0.001, 0.07, i * 0.13 + Math.random() * 0.03, out);
  }
}

// Лампата пада: пружината пищи, искри, стъкло
export function playLampDrop(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = outNode(pan, 0.6);
  noise('bandpass', 3800, 6, 0.4 * vol, 0.001, 0.08, 0, out);         // откача се
  tone('sawtooth', 1200, 300, 0.05 * vol, 0.002, 0.35, 0, out);       // пружината
  noise('lowpass', 900, 1, 0.6 * vol, 0.002, 0.25, 0.3, out);         // удря се в края на кабела
  for (let i = 0; i < 8; i++) noise('highpass', 5000, 1, 0.15 * vol, 0.001, 0.03, 0.32 + Math.random() * 0.6, out); // искри
  tone('square', 100, 100, 0.04 * vol, 0.01, 1.2, 0.3, out);          // бръмчене
}

// Рафтът се откача, кутиите падат
export function playShelfCollapse(vol = 1, pan = 0) {
  if (!ctx) return;
  const out = outNode(pan, 0.6);
  noise('bandpass', 1800, 4, 0.4 * vol, 0.001, 0.1, 0, out);          // скобата поддава
  tone('square', 400, 380, 0.05 * vol, 0.002, 0.3, 0, out);
  for (let i = 0; i < 4; i++) {
    noise('lowpass', 600 + i * 120, 1, (0.6 - i * 0.08) * vol, 0.002, 0.2, 0.3 + i * 0.16 + Math.random() * 0.06, out);
    tone('sine', 110, 60, 0.3 * vol, 0.002, 0.18, 0.3 + i * 0.16, out);
  }
}

// =====================================================
//  ГОТОВИТЕ ЗВУЦИ — рецептите (преди бяха в sfx.js, сега са тук — един файл по-малко)
//  Всичко е в един затворен блок, за да не се бъркат имената с останалите звуци.
// =====================================================
const { renderSfx, SFX_LIST } = (() => {
  // =====================================================
  //  (рецептите за готовите звуци)
  //  "Изпечените" звуци: новите гласове на чудовищата и jumpscare-ите.
  //  Те са много сложни (десетки части) — ако се правят на живо, звукът пращи.
  //  Затова се правят ВЕДНЪЖ, тихо на заден план (OfflineAudioContext),
  //  и после играта само ги пуска като готов запис (много леко).
  //  Всеки звук има няколко варианта (малко различни), за да не се повтаря.
  // =====================================================

  let impulseCache = null;
  let noiseCache = null;

  const SR = 44100;

  function makeImpulse(ctx, seconds, decay) {
    const len = Math.floor(SR * seconds);
    const buf = ctx.createBuffer(2, len, SR);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function makeEngine(ctx, opt = {}) {
    const E = {};
    E.ctx = ctx;
    // master -> компресор (силно, но без пращене)
    const master = ctx.createGain();
    master.gain.value = 1;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = opt.threshold || -20;
    comp.knee.value = 6;
    comp.ratio.value = 10;
    comp.attack.value = 0.002;
    comp.release.value = 0.3;
    const makeup = ctx.createGain();
    makeup.gain.value = opt.makeup || 2.6;
    master.connect(comp).connect(makeup).connect(ctx.destination);
    E.master = master;
    // ехо (бетонна зала)
    const rev = ctx.createConvolver();
    if (!impulseCache) impulseCache = makeImpulse(ctx, 3.2, 2.4);
    rev.buffer = impulseCache;
    const revGain = ctx.createGain();
    revGain.gain.value = 0.6;
    rev.connect(revGain).connect(master);
    E.rev = rev;
    // шум (един и същ за всички — прави се веднъж)
    if (!noiseCache) {
      noiseCache = ctx.createBuffer(1, SR * 4, SR);
      const nd = noiseCache.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    }
    const nb = noiseCache;
    E.noiseBuf = nb;
    // изкривяване (за "мръсен" удар)
    E.shaper = (amount) => {
      const ws = ctx.createWaveShaper();
      const n = 1024;
      const c = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * 2 - 1;
        c[i] = Math.tanh(x * amount) / Math.tanh(amount);
      }
      ws.curve = c;
      return ws;
    };
    // изход: сух + ехо
    E.out = (pan = 0, wet = 0.5, dry = 1) => {
      const g = ctx.createGain();
      g.gain.value = dry;
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      p.connect(master);
      const w = ctx.createGain();
      w.gain.value = wet;
      p.connect(w).connect(rev);
      return g;
    };
    E.noise = (type, freq, Q, vol, attack, decay, delay, out, freqEnd) => {
      const t = delay;
      const src = ctx.createBufferSource();
      src.buffer = nb;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.setValueAtTime(freq, t);
      if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + attack + decay);
      f.Q.value = Q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
      src.connect(f).connect(g).connect(out);
      src.start(t, Math.random() * 3);
      src.stop(t + attack + decay + 0.05);
    };
    E.tone = (type, f0, f1, vol, attack, decay, delay, out, dist = 0) => {
      const t = delay;
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + attack + decay);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
      if (dist > 0) o.connect(E.shaper(dist)).connect(g);
      else o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + attack + decay + 0.05);
    };
    return E;
  }

  // ---------- ГРАДИВНИ ЧАСТИ (по-"филмови": шум, метал, стържене, изкривяване) ----------

  // случаен "трептящ" сигнал (за неравно, живо треперене на тона)
  function wobble(E, t, len, rate, depth, param) {
    const ctx = E.ctx;
    const src = ctx.createBufferSource();
    src.buffer = E.noiseBuf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = rate;
    const g = ctx.createGain();
    g.gain.value = depth;
    src.connect(lp).connect(g).connect(param);
    src.start(t, Math.random() * 3);
    src.stop(t + len + 0.05);
  }

  // FM метал: удар по голяма метална плоча / врата (нехармонично, грубо)
  function fmMetal(E, t, carrier, ratio, index0, index1, vol, decay, out, cEnd) {
    const ctx = E.ctx;
    const c = ctx.createOscillator();
    const m = ctx.createOscillator();
    c.frequency.setValueAtTime(carrier, t);
    if (cEnd) c.frequency.exponentialRampToValueAtTime(cEnd, t + decay);
    m.frequency.setValueAtTime(carrier * ratio, t);
    if (cEnd) m.frequency.exponentialRampToValueAtTime(cEnd * ratio, t + decay);
    const mg = ctx.createGain();
    mg.gain.setValueAtTime(index0 * carrier * ratio, t);
    mg.gain.exponentialRampToValueAtTime(Math.max(1, index1 * carrier * ratio), t + decay);
    m.connect(mg).connect(c.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    c.connect(g).connect(out);
    c.start(t);
    m.start(t);
    c.stop(t + decay + 0.05);
    m.stop(t + decay + 0.05);
  }

  // Цигулка, стържеща с лъка до мостчето (sul ponticello) — грубо, свистящо, трепери
  function scrapeString(E, t, f0, f1, vol, len, out, pan = 0) {
    const ctx = E.ctx;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + len);
    wobble(E, t, len, 18, f0 * 0.035, o.frequency);           // неравно треперене
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;
    const pk = ctx.createBiquadFilter();
    pk.type = 'peaking';
    pk.frequency.value = 3600;
    pk.gain.value = 10;
    pk.Q.value = 1;
    const sh = E.shaper(2.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(vol * 0.55, t + len * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    o.connect(sh).connect(hp).connect(pk).connect(g).connect(p).connect(out);
    o.start(t);
    o.stop(t + len + 0.05);
    // шумът на лъка
    E.noise('bandpass', f0 * 1.8, 2.5, vol * 0.7, 0.006, len * 0.8, t, out, f1 * 1.8);
  }

  // Стената от цигулки — 7 гласа, всеки се плъзга натам, накъдето си иска (хаос)
  function stringWall(E, t, vol, len, out, low = 1700, high = 3400) {
    for (let i = 0; i < 7; i++) {
      const f0 = low + Math.random() * (high - low);
      const f1 = f0 * (0.75 + Math.random() * 0.7);
      scrapeString(E, t + Math.random() * 0.015, f0, f1, vol * (0.6 + Math.random() * 0.4), len * (0.7 + Math.random() * 0.5), out, Math.random() * 1.4 - 0.7);
    }
  }

  // Надигане преди удара: шум + метално пищене нагоре + ниско ръмжене… и рязко СПИРА малко преди удара (тишина)
  function riser(E, hitT, dur, vol, out) {
    const ctx = E.ctx;
    const t0 = hitT - dur;
    const cut = hitT - 0.07;  // 70 ms тишина преди удара
    const src = ctx.createBufferSource();
    src.buffer = E.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 3;
    f.frequency.setValueAtTime(300, t0);
    f.frequency.exponentialRampToValueAtTime(7000, cut);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, cut - 0.005);
    g.gain.linearRampToValueAtTime(0, cut);
    src.connect(f).connect(g).connect(out);
    src.start(t0);
    src.stop(cut + 0.02);
    // метал, който пищи нагоре (като стържене на нож по чиния)
    const c = ctx.createOscillator();
    const m = ctx.createOscillator();
    c.frequency.setValueAtTime(600, t0);
    c.frequency.exponentialRampToValueAtTime(3200, cut);
    m.frequency.setValueAtTime(600 * 1.41, t0);
    m.frequency.exponentialRampToValueAtTime(3200 * 1.41, cut);
    const mg = ctx.createGain();
    mg.gain.value = 1500;
    m.connect(mg).connect(c.frequency);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, t0);
    cg.gain.exponentialRampToValueAtTime(vol * 0.25, cut - 0.005);
    cg.gain.linearRampToValueAtTime(0, cut);
    c.connect(cg).connect(out);
    c.start(t0);
    m.start(t0);
    c.stop(cut + 0.02);
    m.stop(cut + 0.02);
    // ниското ръмжене отдолу
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(38, t0);
    o.frequency.exponentialRampToValueAtTime(70, cut);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 300;
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t0);
    og.gain.exponentialRampToValueAtTime(vol * 0.6, cut - 0.005);
    og.gain.linearRampToValueAtTime(0, cut);
    o.connect(E.shaper(4)).connect(lp).connect(og).connect(out);
    o.start(t0);
    o.stop(cut + 0.02);
  }

  // ГЛАВНИЯТ УДАР (като в киното): пук -> БУМ в гърдите -> метален "браам" -> стържещи цигулки -> дълго ехо
  function horrorHit(E, t, vol, out) {
    // пукът (рязкото начало)
    E.noise('highpass', 1200, 0.7, 1.6 * vol, 0.0008, 0.06, t, out);
    E.noise('bandpass', 3000, 0.8, 1.0 * vol, 0.0008, 0.14, t, out);
    // бумът — изкривен, за да се чува и на малки колонки
    const ctx = E.ctx;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(95, t);
    o.frequency.exponentialRampToValueAtTime(24, t + 1.6);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(1.5 * vol, t + 0.004);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 2.0);
    o.connect(E.shaper(5)).connect(og).connect(out);
    o.start(t);
    o.stop(t + 2.05);
    E.noise('lowpass', 220, 0.8, 1.4 * vol, 0.002, 1.1, t, out, 60);
    // метален "браам" — две грамадни метални плочи
    fmMetal(E, t, 110, 1.414, 9, 0.5, 0.55 * vol, 2.4, out, 80);
    fmMetal(E, t, 233, 2.76, 6, 0.3, 0.35 * vol, 1.8, out, 190);
    // ниско ръмжащо "медно" — изкривено, нестроено
    for (const fr of [41.2, 43.7, 61.7]) {
      const b = ctx.createOscillator();
      b.type = 'sawtooth';
      b.frequency.value = fr;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, t);
      lp.frequency.exponentialRampToValueAtTime(200, t + 2.4);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.exponentialRampToValueAtTime(0.3 * vol, t + 0.01);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      b.connect(E.shaper(6)).connect(lp).connect(bg).connect(out);
      b.start(t);
      b.stop(t + 2.65);
    }
    // стържещите цигулки — пищят и се разпадат
    stringWall(E, t + 0.005, 0.32 * vol, 1.9, out);
  }

  // Дърво се троши — истински трясък (много слоеве)
  function woodCrash(E, t, vol, out) {
    E.noise('lowpass', 160, 0.8, 1.5 * vol, 0.002, 0.55, t, out, 60);           // тялото — тъп удар
    E.noise('bandpass', 520, 1.2, 1.1 * vol, 0.001, 0.3, t, out);               // средата
    const ctx = E.ctx;
    // дървото се цепи — изкривено пращене
    const src = ctx.createBufferSource();
    src.buffer = E.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 1.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9 * vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    src.connect(bp).connect(E.shaper(8)).connect(g).connect(out);
    src.start(t, Math.random());
    src.stop(t + 0.2);
    // трески — много кратки пукания
    for (let i = 0; i < 30; i++) {
      const tt = t + Math.pow(Math.random(), 2) * 0.45;
      E.noise('bandpass', 1500 + Math.random() * 4500, 6 + Math.random() * 10, (0.15 + Math.random() * 0.35) * vol, 0.0005, 0.01 + Math.random() * 0.04, tt, out);
    }
    // панелите тракат и подскачат
    for (const [dt, v] of [[0.21, 0.6], [0.34, 0.35], [0.5, 0.2]]) {
      E.noise('lowpass', 300, 0.8, v * vol, 0.002, 0.18, t + dt, out);
      E.noise('bandpass', 1100, 2, v * 0.5 * vol, 0.001, 0.05, t + dt, out);
    }
  }

  // Метален удар (чекмедже, вратичка на шкафче) — FM + тракане
  function metalSlam(E, t, vol, out, base = 300) {
    fmMetal(E, t, base, 1.41 + Math.random() * 0.2, 7, 0.4, 0.5 * vol, 0.9, out);
    fmMetal(E, t, base * 2.3, 2.7, 4, 0.2, 0.25 * vol, 0.5, out);
    E.noise('lowpass', 1800, 0.8, 1.1 * vol, 0.0008, 0.16, t, out);
    E.noise('highpass', 3500, 0.7, 0.6 * vol, 0.0005, 0.04, t, out);
    for (let i = 0; i < 6; i++) E.noise('bandpass', 2000 + Math.random() * 3000, 8, 0.2 * vol, 0.0005, 0.02, t + 0.03 + i * 0.025 + Math.random() * 0.01, out);
  }

  // Стъкло се пръсва — стотици малки звънтящи парченца
  function glassShatter(E, t, vol, out) {
    E.noise('highpass', 2500, 0.7, 1.3 * vol, 0.0005, 0.12, t, out);
    for (let i = 0; i < 70; i++) {
      const tt = t + Math.pow(Math.random(), 2.2) * 0.9;
      const f = 3000 + Math.random() * 7000;
      E.noise('bandpass', f, 25 + Math.random() * 30, (0.25 + Math.random() * 0.5) * vol * Math.exp(-(tt - t) * 2), 0.0005, 0.03 + Math.random() * 0.12, tt, out);
    }
  }

  // Нисък тътен на напрежение (преди нещо да стане)
  function dread(E, t, len, vol, out) {
    const ctx = E.ctx;
    for (const fr of [36.7, 38.9]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = fr;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 180;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + len * 0.9);
      g.gain.linearRampToValueAtTime(0, t + len);
      o.connect(lp).connect(g).connect(out);
      o.start(t);
      o.stop(t + len + 0.02);
    }
  }

  // ---------- НОВИ ЧАСТИ ЗА v3 (всеки страх — свой характер) ----------

  // "БРААМ" — грамаден изкривен нисък медно-духов удар (като в трейлърите)
  function braam(E, t, vol, out, len = 2.8) {
    const ctx = E.ctx;
    const sum = ctx.createGain();
    for (const [fr, det] of [[55, 0], [55, 7], [55, -9], [82.4, 4], [110, -5], [27.5, 0]]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = fr;
      o.detune.value = det;
      const g = ctx.createGain();
      g.gain.value = fr < 30 ? 0.5 : 0.22;
      o.connect(g).connect(sum);
      o.start(t);
      o.stop(t + len + 0.05);
    }
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 4;
    lp.frequency.setValueAtTime(150, t);
    lp.frequency.exponentialRampToValueAtTime(2800, t + 0.06);   // "отваря се" — ревът
    lp.frequency.exponentialRampToValueAtTime(260, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(vol * 0.5, t + 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    sum.connect(E.shaper(7)).connect(lp).connect(g).connect(out);
    // суб-бум
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(70, t);
    o.frequency.exponentialRampToValueAtTime(22, t + 1.8);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(1.4 * vol, t + 0.004);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    o.connect(E.shaper(3)).connect(og).connect(out);
    o.start(t);
    o.stop(t + 2.25);
  }

  // Нечовешки рев/писък — изкривен, "демоничен" (кръгова модулация = ръмжене)
  function creatureShriek(E, t, vol, out, len = 1.5) {
    const ctx = E.ctx;
    for (const [mul, fm] of [[1, [700, 1150, 2600]], [0.5, [420, 900, 2200]]]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(260 * mul, t);
      o.frequency.exponentialRampToValueAtTime(520 * mul, t + 0.09);   // вик
      o.frequency.exponentialRampToValueAtTime(380 * mul, t + len * 0.5);
      o.frequency.exponentialRampToValueAtTime(110 * mul, t + len);    // пада в ръмжене
      wobble(E, t, len, 30, 25 * mul, o.frequency);
      // кръгова модулация — гърленото ръмжене
      const rm = ctx.createGain();
      rm.gain.value = 0;
      const lfo = ctx.createOscillator();
      lfo.frequency.setValueAtTime(43, t);
      lfo.frequency.linearRampToValueAtTime(28, t + len);
      lfo.connect(rm.gain);
      const pre = E.shaper(9);
      o.connect(pre).connect(rm);
      const sum = ctx.createGain();
      for (const [f, q] of fm.map((f, k) => [f, 4 + k * 2])) {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(f, t);
        bp.frequency.exponentialRampToValueAtTime(f * 0.6, t + len);
        bp.Q.value = q;
        rm.connect(bp).connect(sum);
      }
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * (mul === 1 ? 1 : 1.3), t + 0.015);
      g.gain.exponentialRampToValueAtTime(vol * 0.6, t + len * 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      sum.connect(E.shaper(3)).connect(g).connect(out);
      o.start(t);
      lfo.start(t);
      o.stop(t + len + 0.05);
      lfo.stop(t + len + 0.05);
    }
    // хриплив дъх отгоре
    E.noise('bandpass', 2600, 1.2, vol * 0.8, 0.01, len * 0.85, t, out, 900);
  }

  // Електрически удар — мръсно бръмчене, накъсано, пращене, висок писък
  function electricBurst(E, t, vol, out, len = 1.6) {
    const ctx = E.ctx;
    const sum = ctx.createGain();
    for (const [type, f] of [['sawtooth', 50], ['square', 150], ['sawtooth', 301]]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.connect(sum);
      o.start(t);
      o.stop(t + len + 0.05);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    let tt = t;
    while (tt < t + len) {
      const k = 1 - (tt - t) / len;
      g.gain.setValueAtTime(Math.random() < 0.65 ? vol * (0.4 + k * 0.6) : 0, tt);
      tt += 0.008 + Math.random() * 0.05;
    }
    g.gain.setValueAtTime(0, t + len);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 250;
    sum.connect(E.shaper(14)).connect(hp).connect(g).connect(out);
    // пращене
    for (let k = 0; k < 90; k++) {
      const t2 = t + Math.pow(Math.random(), 1.6) * len;
      E.noise('highpass', 3000 + Math.random() * 4000, 0.8, (0.2 + Math.random() * 0.6) * vol, 0.0003, 0.005 + Math.random() * 0.015, t2, out);
    }
    // висок писък (като трансформатор, който изгаря)
    E.tone('sine', 9000, 3800, 0.12 * vol, 0.002, len, t, out);
    // голямото "пук" в началото
    E.noise('highpass', 900, 0.7, 1.6 * vol, 0.0005, 0.07, t, out);
    E.tone('sine', 80, 30, 1.0 * vol, 0.002, 0.5, t, out, 4);
  }

  // Огъната ламарина, стържена с лък — дълъг метален писък
  function metalScreech(E, t, vol, out, len = 1.8) {
    for (const [c, r, pan] of [[2300, 1.07, -0.4], [3100, 1.13, 0.4], [1700, 1.41, 0]]) {
      const ctx = E.ctx;
      const car = ctx.createOscillator();
      const mod = ctx.createOscillator();
      car.frequency.setValueAtTime(c, t);
      car.frequency.exponentialRampToValueAtTime(c * 0.8, t + len);
      mod.frequency.setValueAtTime(c * r, t);
      mod.frequency.exponentialRampToValueAtTime(c * r * 0.8, t + len);
      wobble(E, t, len, 12, c * 0.02, car.frequency);
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(c * 2.5, t);
      mg.gain.linearRampToValueAtTime(c * 0.6, t + len);
      mod.connect(mg).connect(car.frequency);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(vol * 0.5, t + len * 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      car.connect(g).connect(p).connect(out);
      car.start(t);
      mod.start(t);
      car.stop(t + len + 0.05);
      mod.stop(t + len + 0.05);
    }
    E.noise('bandpass', 3000, 3, vol * 0.8, 0.01, len, t, out, 2000);
  }

  // Цигулки трептят тихо и се качват (напрежение) — после рязко спират
  function tensionStrings(E, t0, cut, vol, out) {
    const ctx = E.ctx;
    for (const [f, pan] of [[1760, -0.5], [1865, 0.5], [2093, 0]]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t0);
      o.frequency.exponentialRampToValueAtTime(f * 1.5, cut);
      const trem = ctx.createGain();
      trem.gain.value = 0;
      const lfo = ctx.createOscillator();
      lfo.type = 'square';
      lfo.frequency.value = 13 + Math.random() * 3; // тремоло (бързо "тр-тр-тр")
      const lg = ctx.createGain();
      lg.gain.value = 0.5;
      lfo.connect(lg).connect(trem.gain);
      const bias = ctx.createConstantSource();
      bias.offset.value = 0.5;
      bias.connect(trem.gain);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1300;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, cut - 0.01);
      g.gain.linearRampToValueAtTime(0, cut);
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      o.connect(E.shaper(2)).connect(hp).connect(trem).connect(g).connect(p).connect(out);
      for (const n of [o, lfo, bias]) {
        n.start(t0);
        n.stop(cut + 0.02);
      }
    }
  }

  // ---------- ПЕТТЕ JUMPSCARE ЗВУКА (v3 — всеки е различен) ----------


  // =====================================================
  //  ЧУДОВИЩАТА — нови гласове (не "синтезатор", а живо същество)
  //  Гласът: глотални удари (vocal fry) + хрип + "под-тон" (октава надолу) + форманти, които се движат.
  // =====================================================

  // Пулсираща "гърлена" вълна: tone + ниски удари (vocal fry) + хрип; f0pts = [[t, f], ...] (времена от началото)
  function creatureVoice(E, t, o) {
    const ctx = E.ctx;
    const len = o.len;
    const vol = o.vol;
    const bus = ctx.createGain();
    // 1) гласните струни — трион с треперене
    const src = ctx.createOscillator();
    src.type = 'sawtooth';
    src.frequency.setValueAtTime(o.f0[0][1], t);
    for (const [dt, f] of o.f0.slice(1)) src.frequency.exponentialRampToValueAtTime(f, t + dt);
    wobble(E, t, len, o.jitterRate || 25, (o.jitter || 0.05) * o.f0[0][1] * 3, src.frequency);
    // 2) "под-тон" — кръгова модулация с половината честота (ръмжене отдолу)
    const ring = ctx.createGain();
    ring.gain.value = 0;
    const sub = ctx.createOscillator();
    sub.frequency.setValueAtTime(o.f0[0][1] / 2, t);
    for (const [dt, f] of o.f0.slice(1)) sub.frequency.exponentialRampToValueAtTime(f / 2, t + dt);
    sub.connect(ring.gain);
    const dc = ctx.createConstantSource();
    dc.offset.value = 1 - (o.subMix || 0.5);
    dc.connect(ring.gain);
    // 3) vocal fry — гласът "трака" на ниски удари
    const fry = ctx.createGain();
    fry.gain.value = 0;
    const fryOsc = ctx.createOscillator();
    fryOsc.type = 'square';
    fryOsc.frequency.setValueAtTime(o.fry || 30, t);
    if (o.fryEnd) fryOsc.frequency.linearRampToValueAtTime(o.fryEnd, t + len);
    const fryG = ctx.createGain();
    fryG.gain.value = (o.fryDepth || 0.5) / 2;
    fryOsc.connect(fryG).connect(fry.gain);
    const fdc = ctx.createConstantSource();
    fdc.offset.value = 1 - (o.fryDepth || 0.5) / 2;
    fdc.connect(fry.gain);
    src.connect(E.shaper(o.drive || 6)).connect(ring).connect(fry);
    // 4) хрипът — шум, накъсан от същите удари
    const n = ctx.createBufferSource();
    n.buffer = E.noiseBuf;
    n.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = o.raspFreq || 1800;
    nf.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.value = o.rasp || 0.5;
    n.connect(nf).connect(ng).connect(fry);
    // 5) устата — форманти, които се движат (вик -> ръмжене)
    for (const [f, q, a, fEnd] of o.formants) {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(f, t);
      bp.frequency.exponentialRampToValueAtTime(fEnd || f, t + len);
      bp.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = a;
      fry.connect(bp).connect(g).connect(bus);
    }
    // обвивка
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.05));
    if (o.hold) env.gain.setValueAtTime(vol, t + o.hold * len);
    env.gain.exponentialRampToValueAtTime(0.0001, t + len);
    bus.connect(E.shaper(o.post || 2)).connect(env).connect(o.out);
    for (const node of [src, sub, dc, fryOsc, fdc, n]) {
      node.start(t);
      node.stop(t + len + 0.05);
    }
  }

  // Щракане с челюсти / зъби (кратки остри пукания)
  function clicks(E, t, n, spread, vol, out) {
    for (let i = 0; i < n; i++) {
      const tt = t + i * spread * (0.6 + Math.random() * 0.8);
      E.noise('bandpass', 2500 + Math.random() * 2500, 14, vol, 0.0004, 0.012, tt, out);
      E.noise('bandpass', 900, 6, vol * 0.4, 0.0004, 0.02, tt, out);
    }
  }

  // Мокро, накъсано дишане
  function wetBreath(E, t, len, vol, out, low = false) {
    const ctx = E.ctx;
    const src = ctx.createBufferSource();
    src.buffer = E.noiseBuf;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(low ? 380 : 900, t);
    bp.frequency.linearRampToValueAtTime(low ? 260 : 1400, t + len);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    let tt = t;
    while (tt < t + len) {                      // накъсано (хрипти)
      g.gain.setValueAtTime(vol * (0.4 + Math.random() * 0.6) * Math.sin(Math.PI * (tt - t) / len), tt);
      tt += 0.015 + Math.random() * 0.03;
    }
    g.gain.setValueAtTime(0, t + len);
    src.connect(bp).connect(g).connect(out);
    src.start(t, Math.random() * 2);
    src.stop(t + len + 0.02);
  }

  // Тежка стъпка (Обект 02): суб удар + бетон пука + прах
  function stomp(E, t, vol, out) {
    E.tone('sine', 70, 28, 1.3 * vol, 0.002, 0.45, t, out, 2);
    E.noise('lowpass', 200, 0.8, 1.1 * vol, 0.002, 0.35, t, out, 70);
    E.noise('bandpass', 700, 1.2, 0.5 * vol, 0.001, 0.12, t, out);
    for (let i = 0; i < 5; i++) E.noise('bandpass', 1800 + Math.random() * 2500, 8, 0.12 * vol, 0.0005, 0.02, t + 0.03 + Math.random() * 0.2, out); // прах/камъчета
  }

  // Боса костелива стъпка (Обект 01): плясък на кожа + костите щракат + влачи нокти
  function boneStep(E, t, vol, out) {
    E.noise('bandpass', 1100, 1.5, 0.7 * vol, 0.0008, 0.05, t, out);   // плясък
    E.noise('lowpass', 300, 0.8, 0.6 * vol, 0.001, 0.08, t, out);
    E.noise('bandpass', 3800, 12, 0.35 * vol, 0.0004, 0.01, t + 0.015, out); // нокти по бетона
    E.noise('bandpass', 2600, 10, 0.3 * vol, 0.0004, 0.012, t + 0.035, out);
    E.noise('highpass', 3000, 0.7, 0.12 * vol, 0.01, 0.08, t + 0.04, out, 5000); // влачи
  }



  // ---------- РЕЦЕПТИТЕ (всяка прави ЕДИН звук) ----------
  const RECIPES = {
    // ===== ОБЕКТ 01 (блед, дълги ръце — пищи, щрака, бърз) =====
    m1roar(E) {
      const out = E.out(0, 0.6);
      const k = 0.92 + Math.random() * 0.16; // всеки вариант — малко различна височина
      creatureVoice(E, 0.02, { out, len: 2.2, vol: 0.85, attack: 0.04, hold: 0.5,
        f0: [[0, 170 * k], [0.22, 560 * k], [0.9, 470 * k], [1.6, 380 * k], [2.2, 150 * k]], jitter: 0.06, jitterRate: 30,
        subMix: 0.45, fry: 38, fryEnd: 24, fryDepth: 0.55, rasp: 0.45, raspFreq: 2600, drive: 5, post: 2,
        formants: [[950, 5, 1, 700], [1550, 6, 0.8, 1100], [3100, 8, 0.5, 2300], [4200, 10, 0.25, 3000]] });
      creatureVoice(E, 0.05, { out, len: 1.4, vol: 0.4, attack: 0.03,
        f0: [[0, 600 * k], [0.2, 1250 * k], [1.4, 700 * k]], jitter: 0.09, jitterRate: 40, subMix: 0.3, fry: 55, fryDepth: 0.6,
        rasp: 0.35, raspFreq: 4000, drive: 6, formants: [[2200, 6, 1, 1600], [3500, 8, 0.6, 2600]] });
      clicks(E, 1.9, 6, 0.06, 0.4, out);
    },
    m1growl(E) {
      const out = E.out(0, 0.45);
      const k = 0.9 + Math.random() * 0.2;
      creatureVoice(E, 0.02, { out, len: 1.8, vol: 0.8, attack: 0.25, hold: 0.6,
        f0: [[0, 78 * k], [0.7, 95 * k], [1.8, 70 * k]], jitter: 0.08, jitterRate: 14, subMix: 0.6, fry: 24, fryDepth: 0.85,
        rasp: 0.8, raspFreq: 1200, drive: 7, formants: [[450, 4, 1, 380], [900, 5, 0.6, 700], [2300, 7, 0.35]] });
      clicks(E, 1.3, 5, 0.07, 0.45, out);
    },
    m1breath(E) {
      const out = E.out(0, 0.35);
      const l = 0.6 + Math.random() * 0.35;
      wetBreath(E, 0.02, l, 0.5, out);
      E.tone('sawtooth', 820 + Math.random() * 200, 700, 0.025, 0.1, l * 0.7, 0.06, out); // скимтене
      if (Math.random() < 0.6) clicks(E, l + 0.1, 2 + Math.floor(Math.random() * 3), 0.08, 0.35, out);
    },
    m1step(E) {
      const out = E.out(0, 0.18);
      boneStep(E, 0.01, 0.9 + Math.random() * 0.2, out);
    },
    m1attack(E) {
      const out = E.out(0, 0.4);
      creatureVoice(E, 0.0, { out, len: 0.6, vol: 0.7, attack: 0.02,
        f0: [[0, 300], [0.12, 700], [0.6, 260]], jitter: 0.08, subMix: 0.4, fry: 45, fryDepth: 0.6, rasp: 0.9,
        raspFreq: 3000, drive: 9, formants: [[1100, 5, 1], [2600, 7, 0.6]] });
      E.noise('bandpass', 600, 1, 0.9, 0.02, 0.18, 0.08, out, 4000);       // замахът (свистене)
    },

    // ===== ОБЕКТ 02 (черен, огромен — дълбоко, тежко, като звяр) =====
    m2roar(E) {
      const out = E.out(0, 0.65);
      const k = 0.92 + Math.random() * 0.16;
      creatureVoice(E, 0.02, { out, len: 3.0, vol: 0.9, attack: 0.12, hold: 0.55,
        f0: [[0, 55 * k], [0.35, 150 * k], [1.4, 120 * k], [2.2, 85 * k], [3.0, 40 * k]], jitter: 0.07, jitterRate: 18,
        subMix: 0.8, fry: 22, fryEnd: 16, fryDepth: 0.8, rasp: 1.0, raspFreq: 1100, drive: 9, post: 3,
        formants: [[380, 4, 1, 300], [760, 5, 0.9, 520], [1900, 6, 0.5, 1300], [2900, 8, 0.25]] });
      creatureVoice(E, 0.07, { out, len: 2.0, vol: 0.35, attack: 0.08,
        f0: [[0, 120 * k], [0.35, 300 * k], [2.0, 160 * k]], jitter: 0.08, subMix: 0.5, fry: 30, fryDepth: 0.6, rasp: 0.7,
        raspFreq: 2200, drive: 8, formants: [[1200, 5, 1, 800], [2500, 7, 0.6]] });
      E.tone('sine', 48, 32, 1.0, 0.15, 2.8, 0.02, out, 2);
    },
    m2growl(E) {
      const out = E.out(0, 0.5);
      const k = 0.9 + Math.random() * 0.2;
      creatureVoice(E, 0.02, { out, len: 2.2, vol: 0.85, attack: 0.3, hold: 0.6,
        f0: [[0, 42 * k], [1.0, 56 * k], [2.2, 38 * k]], jitter: 0.06, jitterRate: 10, subMix: 0.8, fry: 16, fryDepth: 0.9,
        rasp: 0.9, raspFreq: 800, drive: 8, formants: [[300, 4, 1, 250], [620, 5, 0.7, 500], [1600, 6, 0.3]] });
      E.tone('sine', 40, 36, 0.7, 0.4, 1.8, 0.07, out);
    },
    m2breath(E) {
      const out = E.out(0, 0.4);
      const l = 0.9 + Math.random() * 0.4;
      wetBreath(E, 0.02, l, 0.6, out, true);
      creatureVoice(E, 0.1, { out, len: l * 0.8, vol: 0.18, attack: 0.3,
        f0: [[0, 36], [l * 0.8, 32]], subMix: 0.8, fry: 14, fryDepth: 0.9, rasp: 1.0, raspFreq: 600, drive: 6,
        formants: [[280, 3, 1], [560, 4, 0.5]] });
    },
    m2step(E) {
      const out = E.out(0, 0.22);
      stomp(E, 0.01, 0.9 + Math.random() * 0.2, out);
    },
    m2swipe(E) {
      const out = E.out(0, 0.4);
      creatureVoice(E, 0.0, { out, len: 0.45, vol: 0.6, attack: 0.08,
        f0: [[0, 60], [0.45, 120]], subMix: 0.7, fry: 20, fryDepth: 0.8, rasp: 0.9, raspFreq: 900, drive: 8,
        formants: [[350, 4, 1], [700, 5, 0.7]] });
      E.noise('bandpass', 300, 0.8, 1.0, 0.04, 0.3, 0.2, out, 2500);       // огромен замах
    },
    m2slam(E) {
      const out = E.out(0, 0.6);
      E.tone('sine', 85, 22, 1.6, 0.002, 1.4, 0.01, out, 3);
      E.noise('lowpass', 250, 0.8, 1.5, 0.001, 0.9, 0.01, out, 50);
      E.noise('bandpass', 900, 1, 1.0, 0.001, 0.25, 0.01, out);
      for (let i = 0; i < 25; i++) E.noise('bandpass', 1200 + Math.random() * 3500, 6, 0.15 + Math.random() * 0.25, 0.0005, 0.03 + Math.random() * 0.05, 0.06 + Math.pow(Math.random(), 2) * 1.2, out);
      E.noise('lowpass', 120, 0.8, 0.5, 0.2, 1.6, 0.16, out);
    },
    m2charge(E) {
      const out = E.out(0, 0.55);
      creatureVoice(E, 0.0, { out, len: 2.4, vol: 0.85, attack: 0.1, hold: 0.7,
        f0: [[0, 70], [0.3, 170], [2.4, 110]], jitter: 0.08, subMix: 0.75, fry: 24, fryDepth: 0.8, rasp: 1.0,
        raspFreq: 1300, drive: 9, formants: [[420, 4, 1, 350], [850, 5, 0.8], [2100, 6, 0.4]] });
      for (let i = 0; i < 8; i++) stomp(E, 0.15 + i * 0.27, 0.85, out);
    },

    // ===== JUMPSCARE-ИТЕ (v3 — одобрените) =====
    scareWardrobe(E) {
      const out = E.out(0.1, 0.6);
      dread(E, 0.0, 1.45, 0.4, out);
      let tt = 0.1;
      let gap = 0.22;
      while (tt < 1.3) {
        E.noise('bandpass', 700 + Math.random() * 1200, 9, 0.35 + (tt / 1.3) * 0.45, 0.0008, 0.035, tt, out);
        tt += gap * (0.7 + Math.random() * 0.6);
        gap = Math.max(0.035, gap * 0.85);
      }
      riser(E, 1.45, 0.7, 0.35, out);
      woodCrash(E, 1.45, 1.3, out);
      braam(E, 1.45, 0.9, out);
    },
    scareDrawers(E) {
      const out = E.out(-0.1, 0.55);
      let tt = 0.05;
      let gap = 0.2;
      while (tt < 0.8) {
        fmMetal(E, tt, 900 + Math.random() * 400, 1.7, 2, 0.2, 0.08 + tt * 0.12, 0.06, out);
        tt += gap;
        gap = Math.max(0.03, gap * 0.8);
      }
      for (const [t, v, b] of [[0.85, 0.9, 330], [1.03, 1.0, 300], [1.17, 1.25, 270]]) {
        E.noise('bandpass', 2800, 2, 0.5 * v, 0.006, 0.06, t - 0.06, out, 4500);
        metalSlam(E, t, v * 1.1, out, b);
      }
      E.noise('lowpass', 300, 0.8, 1.0, 0.002, 0.5, 1.17, out, 80);
      metalScreech(E, 1.18, 0.35, out, 2.0);
    },
    scareLocker(E) {
      const out = E.out(0.2, 0.6);
      for (const t of [0.05, 0.6]) {
        E.noise('bandpass', 650, 1.5, 0.28, 0.2, 0.25, t, out, 1000);
        E.noise('bandpass', 1700, 3, 0.1, 0.2, 0.22, t, out);
        E.noise('bandpass', 500, 1.2, 0.18, 0.05, 0.3, t + 0.3, out, 380);
      }
      metalSlam(E, 1.45, 1.4, out, 180);
      metalSlam(E, 1.6, 0.7, out, 260);
      E.noise('lowpass', 250, 0.8, 1.2, 0.002, 0.6, 1.45, out, 60);
      creatureShriek(E, 1.47, 0.55, out, 1.6);
      for (let i = 0; i < 5; i++) {
        const t = 2.4 + i * 0.11;
        fmMetal(E, t, 520 + Math.random() * 120, 1.7, 3, 0.2, 0.16 - i * 0.025, 0.15, out);
      }
    },
    scareLamp(E) {
      const out = E.out(0, 0.45);
      const ctx = E.ctx;
      const hum = ctx.createOscillator();
      hum.type = 'sawtooth';
      hum.frequency.value = 100;
      const hbp = ctx.createBiquadFilter();
      hbp.type = 'bandpass';
      hbp.frequency.value = 900;
      hbp.Q.value = 2;
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0, 0);
      let t = 0.0;
      while (t < 0.95) {
        hg.gain.setValueAtTime(Math.random() < 0.7 ? 0.1 + t * 0.12 : 0, t);
        t += 0.02 + Math.random() * 0.08;
      }
      hg.gain.setValueAtTime(0, 0.95);
      hum.connect(E.shaper(5)).connect(hbp).connect(hg).connect(out);
      hum.start(0);
      hum.stop(1.0);
      electricBurst(E, 1.05, 0.9, out, 1.8);
      glassShatter(E, 1.12, 1.1, out);
      E.tone('sine', 50, 40, 0.5, 0.3, 1.8, 1.1, out);
    },
    scareShelf(E) {
      const out = E.out(-0.2, 0.6);
      tensionStrings(E, 0.0, 1.0, 0.13, out);
      E.noise('bandpass', 1900, 10, 0.6, 0.001, 0.05, 0.6, out);
      E.noise('bandpass', 2100, 12, 0.5, 0.001, 0.04, 0.85, out);
      stringWall(E, 1.07, 0.45, 2.0, out, 1500, 3600);
      for (const f of [196, 207.6, 293.7]) scrapeString(E, 1.07, f * 2, f * 1.3, 0.3, 1.8, out, Math.random() - 0.5);
      E.noise('highpass', 1500, 0.7, 1.2, 0.0008, 0.08, 1.07, out);
      E.tone('sine', 60, 30, 0.8, 0.003, 0.8, 1.07, out);
      for (const [dt, v] of [[0.0, 1.1], [0.16, 0.9], [0.27, 1.0], [0.46, 0.7], [0.7, 0.45]]) {
        E.noise('lowpass', 260, 0.8, v, 0.002, 0.3, 1.1 + dt, out);
        E.noise('bandpass', 900, 1.5, 0.5 * v, 0.001, 0.08, 1.1 + dt, out);
      }
    },
  };

  // Колко е дълъг всеки звук (с ехото) и колко варианта правим
  const SFX_LIST = {
    m2step: [0.9, 4], m1step: [0.6, 4], m2breath: [1.8, 3], m1breath: [1.4, 3],
    m2growl: [2.8, 2], m1growl: [2.3, 2], m2roar: [3.8, 2], m1roar: [2.9, 2],
    m1attack: [1.0, 2], m2swipe: [1.0, 2], m2slam: [2.6, 1], m2charge: [3.0, 1],
    scareWardrobe: [4.6, 1], scareDrawers: [4.0, 1], scareLocker: [4.0, 1], scareLamp: [4.0, 1], scareShelf: [4.0, 1],
  };

  // Прави един звук (AudioBuffer). channels: 1 = моно (чудовищата — те се местят ляво/дясно в играта), 2 = стерео
  async function renderSfx(name, seconds, channels = 1) {
    const ctx = new OfflineAudioContext(channels, Math.ceil(SR * seconds), SR);
    // (страховете — с по-силното 'филмово' компресиране, както ги одобри; чудовищата — по-меко)
    const E = makeEngine(ctx, name.startsWith('scare') ? {} : { threshold: -14, makeup: 1.6 });
    RECIPES[name](E);
    const buf = await ctx.startRendering();
    // изравняваме силата (връх -1 dB) и заглушаваме края плавно (без пукане)
    let peak = 0;
    for (let ch = 0; ch < channels; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    }
    const k = peak > 0 ? 0.89 / peak : 1;
    const fade = Math.floor(SR * 0.08);
    for (let ch = 0; ch < channels; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < d.length; i++) {
        let g = k;
        if (i > d.length - fade) g *= (d.length - i) / fade;
        d[i] *= g;
      }
    }
    return buf;
  }
  return { renderSfx, SFX_LIST };
})();