// =====================================================
//  OBJECT 0 — sfx.js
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
export const SFX_LIST = {
  m2step: [0.9, 4], m1step: [0.6, 4], m2breath: [1.8, 3], m1breath: [1.4, 3],
  m2growl: [2.8, 2], m1growl: [2.3, 2], m2roar: [3.8, 2], m1roar: [2.9, 2],
  m1attack: [1.0, 2], m2swipe: [1.0, 2], m2slam: [2.6, 1], m2charge: [3.0, 1],
  scareWardrobe: [4.6, 1], scareDrawers: [4.0, 1], scareLocker: [4.0, 1], scareLamp: [4.0, 1], scareShelf: [4.0, 1],
};

// Прави един звук (AudioBuffer). channels: 1 = моно (чудовищата — те се местят ляво/дясно в играта), 2 = стерео
export async function renderSfx(name, seconds, channels = 1) {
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