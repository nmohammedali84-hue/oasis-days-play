/* Oasis Days — all sound, made in code with the Web Audio API (no audio files).
 *
 *  OD.Audio.play('dig')            one sound effect (see SFX below for the names)
 *  OD.Audio.set('music', 0.5)      volumes 0..1: 'music', 'sfx'; 'muted' true/false;
 *                                  'track': 'auto' | 'morning' | 'afternoon' | 'night' | 'off'
 *  OD.Audio.update(dt, game)       wind, crickets, rain, sandstorm, and which track plays
 *
 * Browsers only allow sound after the player presses a key or taps, so nothing
 * starts until then. Music: a slow oud-like plucked melody (Karplus-Strong string)
 * with a light hand drum and warm pads — three tracks: Morning Palms, Falaj Breeze
 * and Desert Stars, chosen by time of day or by the player (Menu > Sound). */
(function (OD) {
  'use strict';

  var A = OD.Audio = {
    ac: null,
    started: false,
    settings: { music: 0.6, sfx: 0.8, muted: false, track: 'auto' },
    bus: null,
    music: null
  };
  try {
    var saved = JSON.parse(localStorage.getItem(OD.CONFIG.settingsKey) || 'null');
    if (saved) A.settings = { music: num(saved.music, 0.6), sfx: num(saved.sfx, 0.8), muted: !!saved.muted,
      track: /^(auto|morning|afternoon|night|souq|grove|terraces|coast|festival|off)$/.test(saved.track) ? saved.track : 'auto',
      realTime: !!saved.realTime, closeCam: closeCamFrom(saved), smallHero: true, little: saved.little === true, rich: saved.rich !== false };   // v1.7.2: these two were lost on reload before
  } catch (e) { /* ignore */ }
  function num(v, d) { return typeof v === 'number' && v >= 0 && v <= 1 ? v : d; }
  /* v1.9.5 "True Scale": the closer camera is OFF by default; settings and saves from before 1.9.5 switch it OFF once */
  function closeCamFrom(s) { return !!(s && s.smallHero && s.closeCam === true); }      // v1.9.6: settings from 1.9.5 and older turn it off once more
  A.closeCamFrom = closeCamFrom;

  /* ---------------- building blocks ---------------- */
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function noiseBuf(ac) {
    if (!ac.__odNoise) {
      var len = ac.sampleRate * 2, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      ac.__odNoise = b;
    }
    return ac.__odNoise;
  }
  function env(g, t, a, peak, dur) {
    g.gain.value = 0;      // v5.7: silent until its time: the first grain of a noise could slip out at full strength, a hard click
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  /* a simple oscillator note: {type, f, f2, dur, a, peak, lp} */
  function tone(ac, out, t, o) {
    t = Math.max(0, t);
    var osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.slide || o.dur));
    env(g, t, o.a || 0.005, o.peak || 0.2, o.dur);
    osc.connect(g);
    if (o.lp) { var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); f.connect(out); }
    else g.connect(out);
    osc.start(t); osc.stop(t + o.dur + 0.05);
  }
  /* filtered noise: {type, f, f2, q, dur, a, peak} */
  function noise(ac, out, t, o) {
    t = Math.max(0, t);
    var src = ac.createBufferSource(), flt = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf(ac);
    flt.type = o.type || 'lowpass';
    flt.frequency.setValueAtTime(o.f || 1000, t);
    if (o.f2) flt.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
    flt.Q.value = o.q || 0.7;
    env(g, t, o.a || 0.004, o.peak || 0.2, o.dur);
    src.connect(flt); flt.connect(g); g.connect(out);
    src.start(t, Math.random() * 1.4); src.stop(t + o.dur + 0.05);
  }
  /* plucked string (Karplus-Strong), cached per note: sounds like an oud */
  function pluckBuf(ac, midi) {
    var cache = ac.__odPluck || (ac.__odPluck = {});
    if (cache[midi]) return cache[midi];
    /* v5.7: the string rings for `ring` seconds (deep ones longer) and has died away when its recording ends (the deep ones were cut off after 1.8 s, the high ones were gone at once);
     * every pick is equally strong; the small error of a whole number of samples is put right by the playing speed (high notes were up to a third of a half tone too low) */
    var sr = ac.sampleRate, f = mtof(midi), w = 2 * Math.PI * f / sr, ring = A.ringTime(f), rho = Math.pow(10, -3 / (f * ring)), S = 0.5, loss = rho / Math.cos(w / 2);
    if (loss > 0.9999) { loss = 0.9999; var q = (1 - Math.pow(rho / loss, 2)) / (2 * (1 - Math.cos(w))); S = (1 - Math.sqrt(Math.max(0, 1 - 4 * q))) / 2; }
    var N = Math.max(2, Math.round(sr / f - S)), len = Math.floor(sr * ring), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0), i, last = 0, mean = 0, pow = 0;
    for (i = 0; i < N; i++) { var r = Math.random() * 2 - 1; last = last * 0.55 + r * 0.45; d[i] = last; mean += last / N; } // soft pick
    for (i = 0; i < N; i++) { d[i] -= mean; pow += d[i] * d[i] / N; }
    for (i = 0; i < N; i++) d[i] *= 0.31 / Math.sqrt(pow || 1);
    for (i = N; i < len; i++) d[i] = loss * ((1 - S) * d[i - N] + S * (i > N ? d[i - N - 1] : 0));
    for (i = 0; i < 400 && i < len; i++) d[len - 1 - i] *= i / 400;      // the very end: silence, never a click
    b.__speed = f * (N + S) / sr;
    cache[midi] = b;
    return b;
  }
  A.ringTime = function (f) { return Math.max(1.2, Math.min(3.6, 3.6 * Math.sqrt(220 / f))); };
  function pluck(ac, out, t, midi, vol, dur) {
    t = Math.max(0, t);
    var src = ac.createBufferSource(), g = ac.createGain(), lp = ac.createBiquadFilter();
    src.buffer = pluckBuf(ac, midi); src.playbackRate.value = src.buffer.__speed;
    lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.5;
    dur = dur || 1.4;
    g.gain.value = 0; g.gain.setValueAtTime(vol, t);
    g.gain.setTargetAtTime(0.0001, t + dur * 0.6, dur * 0.25);
    src.connect(lp); lp.connect(g); g.connect(out);
    src.start(t); src.stop(t + dur + 0.6);
  }
  /* frame drum: 'D' = deep dum in the centre, 'T' = bright tek at the rim (with jingles) */
  function daf(ac, out, t, kind, vol, jingle) {
    if (kind === 'D') {
      tone(ac, out, t, { f: 96, f2: 52, dur: 0.38, peak: 0.55 * vol, slide: 0.25 });
      noise(ac, out, t, { f: 320, dur: 0.07, peak: 0.12 * vol });
    } else {
      noise(ac, out, t, { type: 'bandpass', f: 1900, q: 1.3, dur: 0.07, peak: 0.28 * vol });
      tone(ac, out, t, { f: 240, f2: 190, dur: 0.06, peak: 0.08 * vol });
    }
    if (jingle) noise(ac, out, t + 0.005, { type: 'highpass', f: 6500, dur: 0.2, peak: 0.04 * vol, a: 0.003 });
  }

  /* ---------------- sound effects ---------------- */
  var R = Math.random;
  /* v5.7: the part of a dull thud that a phone speaker can play (it has nothing below about 350 Hz) */
  function body(ac, o, t, f, dur, peak) { noise(ac, o, t, { type: 'bandpass', f: f, q: 1.1, dur: dur, peak: peak * 1.8, a: 0.002 }); }
  var SFX = {
    dig: function (ac, o, t) {
      tone(ac, o, t, { f: 120, f2: 45, dur: 0.18, peak: 0.36 });
      noise(ac, o, t, { f: 900, f2: 220, dur: 0.16, peak: 0.4 });
      body(ac, o, t, 620, 0.1, 0.3);
      noise(ac, o, t + 0.03, { type: 'bandpass', f: 2600, q: 1, dur: 0.07, peak: 0.14 });
    },
    water: function (ac, o, t) {
      noise(ac, o, t, { type: 'bandpass', f: 1900, f2: 800, q: 0.8, dur: 0.42, peak: 0.22, a: 0.03 });
      for (var i = 0; i < 4; i++) tone(ac, o, t + 0.05 + i * 0.07 + R() * 0.03, { f: 900 + R() * 700, f2: 1600 + R() * 600, dur: 0.06, peak: 0.05 });
    },
    refill: function (ac, o, t) {
      noise(ac, o, t, { type: 'bandpass', f: 600, q: 0.7, dur: 0.6, peak: 0.08, a: 0.05 });
      for (var i = 0; i < 8; i++) { var f = 240 + i * 70 + R() * 60; tone(ac, o, t + i * 0.06 + R() * 0.02, { f: f, f2: f * 1.9, dur: 0.07, peak: 0.11 }); }
    },
    seed: function (ac, o, t) {
      tone(ac, o, t, { type: 'triangle', f: 480, f2: 1150, dur: 0.08, peak: 0.2 });
      tone(ac, o, t + 0.05, { f: 1500, dur: 0.05, peak: 0.05 });
    },
    harvest: function (ac, o, t) {
      noise(ac, o, t, { type: 'highpass', f: 2800, dur: 0.07, peak: 0.12 });
      pluck(ac, o, t + 0.02, 67, 0.45, 0.6);
      pluck(ac, o, t + 0.09, 74, 0.3, 0.6);
    },
    coinSell: function (ac, o, t) {
      tone(ac, o, t, { type: 'triangle', f: 1568, dur: 0.22, peak: 0.13 });
      tone(ac, o, t + 0.07, { type: 'triangle', f: 2093, dur: 0.35, peak: 0.13 });
      tone(ac, o, t + 0.07, { f: 4186, dur: 0.15, peak: 0.03 });
    },
    coinBuy: function (ac, o, t) {
      tone(ac, o, t, { type: 'triangle', f: 2093, dur: 0.18, peak: 0.11 });
      tone(ac, o, t + 0.08, { type: 'triangle', f: 1397, dur: 0.28, peak: 0.11 });
    },
    nope: function (ac, o, t) {
      tone(ac, o, t, { type: 'square', f: 330, f2: 300, dur: 0.11, peak: 0.07, lp: 1100 });
      tone(ac, o, t + 0.12, { type: 'square', f: 247, f2: 225, dur: 0.16, peak: 0.07, lp: 1100 });
    },
    step: function (ac, o, t) {
      noise(ac, o, t, { f: 380 + R() * 300, dur: 0.05, peak: 0.045 });
    },
    chime: function (ac, o, t) {
      [74, 78, 81, 86].forEach(function (m, i) {
        tone(ac, o, t + i * 0.15, { f: mtof(m), dur: 1.3, peak: 0.11, a: 0.004 });
        tone(ac, o, t + i * 0.15, { f: mtof(m) * 2.76, dur: 0.4, peak: 0.025 });
      });
    },
    click: function (ac, o, t) { tone(ac, o, t, { f: 1250, dur: 0.035, peak: 0.07 }); },
    eat: function (ac, o, t) {
      for (var i = 0; i < 3; i++) noise(ac, o, t + i * 0.13, { type: 'bandpass', f: 1100 + R() * 500, q: 1.5, dur: 0.06, peak: 0.16 });
      tone(ac, o, t + 0.45, { type: 'triangle', f: 660, f2: 990, dur: 0.15, peak: 0.08 });
    },
    rest: function (ac, o, t) {
      [62, 66, 69].forEach(function (m, i) { pluck(ac, o, t + i * 0.22, m, 0.3, 1.4); });
      noise(ac, o, t, { type: 'bandpass', f: 400, q: 0.5, dur: 1.2, peak: 0.05, a: 0.4 });
    },
    talk: function (ac, o, t) {
      tone(ac, o, t, { type: 'triangle', f: 520 + R() * 120, dur: 0.06, peak: 0.07 });
      tone(ac, o, t + 0.08, { type: 'triangle', f: 640 + R() * 120, dur: 0.07, peak: 0.06 });
    },
    order: function (ac, o, t) {
      pluck(ac, o, t, 69, 0.35, 0.8); pluck(ac, o, t + 0.12, 74, 0.35, 1);
    },
    celebrate: function (ac, o, t) {
      [62, 66, 69, 74, 78, 81, 86].forEach(function (m, i) { pluck(ac, o, t + i * 0.11, m, 0.45, 1.6); });
      ['D', 'T', 'T', 'D', 'T', 'T', 'T', 'D'].forEach(function (k, i) { daf(ac, o, t + 0.9 + i * 0.13, k, 0.8, true); });
      tone(ac, o, t + 1.95, { f: mtof(86), dur: 2, peak: 0.08 });
    },
    /* v1.1 */
    rock: function (ac, o, t) {
      noise(ac, o, t, { type: 'bandpass', f: 1800, q: 2, dur: 0.06, peak: 0.3 });
      noise(ac, o, t + 0.09, { type: 'bandpass', f: 1300, q: 2, dur: 0.07, peak: 0.25 });
      tone(ac, o, t, { f: 140, f2: 70, dur: 0.15, peak: 0.3 }); body(ac, o, t, 700, 0.09, 0.28);
    },
    clear: function (ac, o, t) {
      noise(ac, o, t, { type: 'highpass', f: 2200, dur: 0.18, peak: 0.12, a: 0.02 });
      noise(ac, o, t + 0.05, { f: 500, dur: 0.1, peak: 0.15 });
    },
    manure: function (ac, o, t) {
      noise(ac, o, t, { f: 400, f2: 120, dur: 0.22, peak: 0.25 });
      tone(ac, o, t, { f: 210, f2: 80, dur: 0.18, peak: 0.15 }); body(ac, o, t, 520, 0.16, 0.28);
    },
    weed: function (ac, o, t) {
      noise(ac, o, t, { type: 'highpass', f: 2600, dur: 0.12, peak: 0.14 });
      tone(ac, o, t + 0.1, { type: 'triangle', f: 380, f2: 760, dur: 0.07, peak: 0.12 });
    },
    store: function (ac, o, t) {
      tone(ac, o, t, { type: 'triangle', f: 170, f2: 120, dur: 0.14, peak: 0.25 });
      noise(ac, o, t, { f: 700, dur: 0.08, peak: 0.1 }); body(ac, o, t, 560, 0.12, 0.32);
    },
    load: function (ac, o, t) {
      daf(ac, o, t, 'D', 0.5, false);
      tone(ac, o, t + 0.08, { f: 1760, dur: 0.25, peak: 0.05 }); tone(ac, o, t + 0.14, { f: 2350, dur: 0.25, peak: 0.04 });
    },
    travel: function (ac, o, t) { noise(ac, o, t, { type: 'bandpass', f: 300, f2: 1600, q: 0.8, dur: 0.45, peak: 0.12, a: 0.15 }); },
    camel: function (ac, o, t) {
      var osc = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), f = ac.createBiquadFilter();
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(105, t); osc.frequency.linearRampToValueAtTime(80, t + 0.5);
      lfo.frequency.value = 9; lg.gain.value = 8; lfo.connect(lg); lg.connect(osc.frequency);
      f.type = 'lowpass'; f.frequency.value = 900;
      env(g, t, 0.06, 0.14, 0.55);
      osc.connect(f); f.connect(g); g.connect(o);
      osc.start(t); lfo.start(t); osc.stop(t + 0.6); lfo.stop(t + 0.6);
    },
    pet: function (ac, o, t) { SFX.camel(ac, o, t); [74, 78].forEach(function (m, i) { tone(ac, o, t + 0.3 + i * 0.12, { f: mtof(m), dur: 0.4, peak: 0.06 }); }); },
    whistle: function (ac, o, t) {
      tone(ac, o, t, { f: 1300, f2: 1900, dur: 0.22, peak: 0.12, slide: 0.15 });
      tone(ac, o, t + 0.28, { f: 1900, f2: 1400, dur: 0.3, peak: 0.12 });
    },
    pickup: function (ac, o, t) { pluck(ac, o, t, 74, 0.3, 0.5); pluck(ac, o, t + 0.08, 81, 0.3, 0.6); },
    map: function (ac, o, t) { for (var i = 0; i < 3; i++) noise(ac, o, t + i * 0.07, { type: 'bandpass', f: 3200, q: 1, dur: 0.06, peak: 0.07 }); },
    hoof: function (ac, o, t) { noise(ac, o, t, { f: 300 + R() * 120, dur: 0.07, peak: 0.09 }); body(ac, o, t, 480 + R() * 120, 0.05, 0.1); },
    /* ---- v1.7 "Fire, Flock & Sound": every action has its own sound ---- */
    levelup: function (ac, o, t) { [60, 64, 67, 72, 76].forEach(function (m, i) { pluck(ac, o, t + i * 0.09, m + 12, 0.32, 1.1); }); tone(ac, o, t + 0.45, { f: mtof(84), dur: 0.7, peak: 0.08 }); },
    mission: function (ac, o, t) { [67, 71, 74, 79].forEach(function (m, i) { pluck(ac, o, t + i * 0.11, m, 0.34, 1.2); }); daf(ac, o, t + 0.44, 'D', 0.6, true); },
    pour: function (ac, o, t) { for (var i = 0; i < 6; i++) noise(ac, o, t + i * 0.07, { type: 'bandpass', f: 900 + R() * 600, q: 1.4, dur: 0.12, peak: 0.12 }); noise(ac, o, t + 0.45, { f: 500, dur: 0.18, peak: 0.12 }); },
    grow: function (ac, o, t) { [79, 83, 86, 91].forEach(function (m, i) { tone(ac, o, t + i * 0.08, { f: mtof(m), dur: 0.6, peak: 0.05, a: 0.01 }); }); },
    bag: function (ac, o, t) { noise(ac, o, t, { f: 700, f2: 300, dur: 0.12, peak: 0.22 }); tone(ac, o, t + 0.02, { f: 260, f2: 170, dur: 0.1, peak: 0.12 }); body(ac, o, t, 800, 0.1, 0.2); },
    stepSand: function (ac, o, t) { noise(ac, o, t, { type: 'bandpass', f: 1300 + R() * 500, q: 0.6, dur: 0.07, peak: 0.06 }); },
    stepWood: function (ac, o, t) { tone(ac, o, t, { f: 230 + R() * 40, f2: 160, dur: 0.07, peak: 0.12 }); noise(ac, o, t, { type: 'bandpass', f: 1100, q: 2, dur: 0.04, peak: 0.06 }); },
    stepStone: function (ac, o, t) { noise(ac, o, t, { type: 'highpass', f: 2600, dur: 0.035, peak: 0.07 }); tone(ac, o, t, { f: 520 + R() * 80, dur: 0.03, peak: 0.04 }); },
    door: function (ac, o, t) { tone(ac, o, t, { type: 'sawtooth', f: 210, f2: 150, dur: 0.35, peak: 0.05, lp: 900 }); tone(ac, o, t + 0.33, { f: 95, f2: 60, dur: 0.16, peak: 0.26 }); body(ac, o, t + 0.33, 480, 0.13, 0.34); },
    chew: function (ac, o, t) { for (var i = 0; i < 4; i++) noise(ac, o, t + i * 0.16, { type: 'bandpass', f: 650 + R() * 200, q: 1.2, dur: 0.07, peak: 0.12 }); },
    bleat: function (ac, o, t) { voice(ac, o, t, { f: 430, f2: 400, dur: 0.6, vib: 18, rate: 22, formant: 1100, peak: 0.16 }); },
    moo: function (ac, o, t) { voice(ac, o, t, { f: 150, f2: 112, dur: 1.0, vib: 3, rate: 5, formant: 520, peak: 0.24 }); },
    snort: function (ac, o, t) { noise(ac, o, t, { type: 'bandpass', f: 480, q: 0.9, dur: 0.28, peak: 0.3, a: 0.02 }); tone(ac, o, t, { f: 85, f2: 60, dur: 0.25, peak: 0.18 }); body(ac, o, t, 760, 0.24, 0.2); noise(ac, o, t + 0.3, { type: 'bandpass', f: 520, dur: 0.18, peak: 0.16 }); },
    crackle: function (ac, o, t) { for (var i = 0; i < 5; i++) noise(ac, o, t + R() * 0.4, { type: 'highpass', f: 2200 + R() * 2000, dur: 0.012 + R() * 0.02, peak: 0.08 + R() * 0.1, a: 0.001 }); noise(ac, o, t, { f: 300, dur: 0.4, peak: 0.03, a: 0.1 }); },
    fire: function (ac, o, t) { noise(ac, o, t, { f: 250, f2: 2400, dur: 0.6, peak: 0.26, a: 0.12 }); SFX.crackle(ac, o, t + 0.3); },
    /* ---- v1.8.1 "Life Around the Farm": birds, crows, an owl at night, a lamb ---- */
    chirp: function (ac, o, t) {          // two or three quick high notes of a small desert bird
      var n = 2 + Math.floor(R() * 2), b = 2600 + R() * 900;
      for (var i = 0; i < n; i++) tone(ac, o, t + i * 0.09, { type: 'triangle', f: b + i * 260, f2: b + 700 + i * 200, dur: 0.05, peak: 0.035, slide: 0.04 });
    },
    owl: function (ac, o, t) {            // a soft low "hoo ... hoo-hoo"
      [0, 0.55, 0.8].forEach(function (d, i) { tone(ac, o, t + d, { f: 410 - i * 12, f2: 360 - i * 10, dur: i ? 0.22 : 0.38, peak: 0.06, a: 0.06, lp: 900 }); });
    },
    caw: function (ac, o, t) {            // a crow's rough "caw"
      voice(ac, o, t, { f: 520, f2: 380, dur: 0.26, vib: 40, rate: 55, formant: 1350, peak: 0.1 });
      noise(ac, o, t, { type: 'bandpass', f: 1500, q: 2, dur: 0.22, peak: 0.04 });
    },
    flap: function (ac, o, t) { for (var i = 0; i < 4; i++) noise(ac, o, t + i * 0.06, { type: 'bandpass', f: 700 + R() * 300, q: 0.8, dur: 0.05, peak: 0.08 }); },
    lamb: function (ac, o, t) { voice(ac, o, t, { f: 620, f2: 590, dur: 0.4, vib: 24, rate: 26, formant: 1500, peak: 0.1 }); },
    /* ---------- v1.9 "Oasis Pastimes" (original) ---------- */
    ptStart: function (ac, o, t) {        // a pastime begins: two rising oud notes over a soft frame-drum dum
      daf(ac, o, t, 'D', 0.5, false); pluck(ac, o, t + 0.02, 62, 0.3, 0.8); pluck(ac, o, t + 0.16, 69, 0.3, 1.0);
    },
    ptWin: function (ac, o, t) {          // a good result: a bright little phrase with jingles
      [69, 73, 76, 81].forEach(function (m, i) { pluck(ac, o, t + i * 0.09, m, 0.3, 1.0); });
      daf(ac, o, t + 0.36, 'T', 0.5, true); daf(ac, o, t + 0.5, 'D', 0.5, false);
    },
    ptFinish: function (ac, o, t) {       // the end of a pastime: a calm falling phrase
      [72, 69, 67, 62].forEach(function (m, i) { pluck(ac, o, t + i * 0.12, m, 0.26, 1.1); });
    },
    falconCry: function (ac, o, t) {      // a falcon's high, thin "kee-kee"
      for (var i = 0; i < 3; i++) tone(ac, o, t + i * 0.16, { type: 'triangle', f: 2300, f2: 1750, dur: 0.12, peak: 0.07, slide: 0.1 });
      noise(ac, o, t, { type: 'bandpass', f: 3200, q: 3, dur: 0.4, peak: 0.02 });
    },
    cheer: function (ac, o, t) {          // a small crowd cheering: many voices of noise, rising and falling
      noise(ac, o, t, { type: 'bandpass', f: 900, f2: 1400, q: 0.7, dur: 1.1, peak: 0.16, a: 0.18 });
      for (var i = 0; i < 6; i++) voice(ac, o, t + R() * 0.4, { f: 280 + R() * 260, f2: 360 + R() * 300, dur: 0.5, vib: 12, rate: 7, formant: 900 + R() * 500, peak: 0.03 });
      daf(ac, o, t + 0.2, 'T', 0.4, true);
    },
    sizzle: function (ac, o, t) {         // a dumpling dropped into hot oil
      noise(ac, o, t, { type: 'highpass', f: 3500, dur: 0.9, peak: 0.1, a: 0.02 });
      for (var i = 0; i < 8; i++) noise(ac, o, t + R() * 0.8, { type: 'highpass', f: 5000 + R() * 2000, dur: 0.015, peak: 0.06, a: 0.001 });
    },
    gahwa: function (ac, o, t) {          // pouring coffee from the dallah into a small cup
      noise(ac, o, t, { type: 'bandpass', f: 1400, f2: 2200, q: 2.2, dur: 0.8, peak: 0.1, a: 0.05 });
      for (var i = 0; i < 5; i++) tone(ac, o, t + 0.1 + i * 0.13, { f: 1100 + i * 90, f2: 1500 + i * 90, dur: 0.05, peak: 0.03 });
    },
    lure: function (ac, o, t) { noise(ac, o, t, { type: 'bandpass', f: 600, f2: 1400, q: 1.2, dur: 0.3, peak: 0.08, a: 0.1 }); }     // the lure whooshing round
  };
  SFX.step = SFX.stepSand;
  /* v5.7: how loud each sound plays (measured, as a phone speaker gives it): what you do is clear, big moments do not jump out, small talk can be heard */
  A.LEVEL = { celebrate: 0.7, mission: 0.85, hoof: 2.2, stepWood: 1.8, talk: 1.9, click: 1.6, step: 1.6, stepSand: 1.6, stepStone: 1.2, chew: 2.2, flap: 2.2, lure: 2.2, map: 1.6, pour: 1.9, gahwa: 1.8, travel: 1.9, caw: 1.5, eat: 1.5 };
  /* an animal voice: a buzzy tone with vibrato through a mouth-like filter */
  function voice(ac, out, t, o) {
    t = Math.max(0, t);
    var osc = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), f = ac.createBiquadFilter();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(o.f, t); osc.frequency.linearRampToValueAtTime(o.f2, t + o.dur);
    lfo.frequency.value = o.rate; lg.gain.value = o.vib; lfo.connect(lg); lg.connect(osc.frequency);
    f.type = 'bandpass'; f.frequency.value = o.formant; f.Q.value = 1.6;
    env(g, t, 0.05, o.peak, o.dur);
    osc.connect(f); f.connect(g); g.connect(out);
    osc.start(t); lfo.start(t); osc.stop(t + o.dur + 0.05); lfo.stop(t + o.dur + 0.05);
  }
  A.SFX = SFX; A.pluck = pluck; A.pluckBuf = pluckBuf;

  /* ---------------- music: three calm original tracks ----------------
   * Each track: a slow oud-like plucked melody (Karplus-Strong string), a light hand drum,
   * and warm pads (soft detuned waves through a low-pass filter, slow attack and release).
   * Melodies are composed in 16-bar sections (A B A' C) from small motifs and re-made every
   * section, with a quiet pad-only interlude every third section, so they never loop. */
  var TRACKS = {
    // Morning Palms — maqam Rast-like (no quarter tones) on D, gentle and bright
    morning: { name: 'Morning Palms', bpm: 72, root: 62, padRoot: 50, scale: [0, 2, 4, 5, 7, 9, 10],
      chords: [0, 3, 4, 0, 5, 3, 4, 0], drum: ['D', 0, 0, 0, 'T', 0, 0, 0], drumVol: 0.24, melVol: 0.34, padVol: 0.045,
      rhythms: [[1, 0, 0, 0, 1, 0, 1, 0], [1, 0, 1, 0, 1, 0, 0, 0], [1, 0, 0, 1, 0, 0, 1, 0], [1, 1, 0, 0, 1, 0, 0, 0], [0, 0, 1, 0, 1, 0, 1, 0]] },
    // Falaj Breeze — maqam Kurd on A, flowing like water in the channel
    afternoon: { name: 'Falaj Breeze', bpm: 64, root: 57, padRoot: 45, scale: [0, 1, 3, 5, 7, 8, 10],
      chords: [0, 5, 3, 4, 0, 3, 6, 0], drum: ['D', 0, 0, 'T', 0, 0, 'T', 0], drumVol: 0.2, melVol: 0.32, padVol: 0.05,
      rhythms: [[1, 0, 1, 0, 1, 0, 1, 0], [1, 0, 0, 1, 0, 1, 0, 0], [1, 0, 1, 1, 0, 0, 1, 0], [1, 0, 0, 0, 1, 0, 1, 0]] },
    // Desert Stars — maqam Hijaz on D, slow and sparse under the night sky
    night: { name: 'Desert Stars', bpm: 52, root: 62, padRoot: 38, scale: [0, 1, 4, 5, 7, 8, 10],
      chords: [0, 0, 3, 4, 0, 5, 4, 0], drum: ['D', 0, 0, 0, 0, 0, 'T', 0], drumVol: 0.14, melVol: 0.28, padVol: 0.065,
      rhythms: [[1, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0, 1, 0], [1, 0, 0, 1, 0, 0, 0, 0]] }
  };
  A.TRACKS = TRACKS;
  function pick(a) { return a[Math.floor(R() * a.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function degMidi(root, scale, d) { var o = Math.floor(d / 7), i = ((d % 7) + 7) % 7; return root + o * 12 + scale[i]; }
  function makeBar(th, start) {
    var rh = pick(th.rhythms), deg = start, bar = [];
    for (var i = 0; i < 8; i++) {
      if (!rh[i]) { bar.push(null); continue; }
      deg = clamp(deg + pick([-2, -1, -1, 0, 1, 1, 2]), -1, 8);
      bar.push({ deg: deg, orn: R() < 0.08 });
    }
    return bar;
  }
  function vary(bar) {
    return bar.map(function (n) {
      if (!n) return R() < 0.06 ? { deg: 2, orn: false } : null;
      if (R() < 0.3) return { deg: clamp(n.deg + pick([-1, 1, 2]), -1, 8), orn: n.orn };
      if (R() < 0.08) return null;
      return { deg: n.deg, orn: n.orn };
    });
  }
  function rest() { return [null, null, null, null, null, null, null, null]; }
  function cadence(from) { var a = clamp(from, 1, 4); return [{ deg: a }, null, null, { deg: a - 1, orn: true }, null, null, { deg: 0 }, null]; }
  /* 16 bars: phrase A (4), B (4), A' (4), C ending (4); every third section only pads and drum */
  function makeSection(th, n) {
    if (n % 3 === 2) { var e = []; for (var k = 0; k < 16; k++) e.push(k % 4 === 0 ? [{ deg: pick([0, 2, 4]) }, null, null, null, null, null, null, null] : rest()); return { bars: e, sparse: true }; }
    var a1 = makeBar(th, pick([0, 2, 4])), a2 = makeBar(th, 4), b1 = makeBar(th, pick([3, 5])), b2 = makeBar(th, 2), c1 = makeBar(th, pick([1, 4]));
    var A = [a1, a2, vary(a1), rest()], B = [b1, b2, vary(b1), cadence(3)], A2 = [vary(a1), vary(a2), a1, rest()], Cc = [c1, vary(c1), vary(a2), cadence(2)];
    return { bars: A.concat(B, A2, Cc), sparse: false };
  }
  /* a warm pad chord: two slightly detuned soft waves per note, slow swell and fade */
  function pad(ac, out, t, midis, dur, vol) {
    var f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'lowpass'; f.frequency.value = 850; f.Q.value = 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(1.8, dur * 0.4));
    g.gain.setValueAtTime(vol, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.5);
    f.connect(g); g.connect(out);
    midis.forEach(function (m) {
      [-6, 6].forEach(function (cents) {
        var o = ac.createOscillator();
        o.type = 'triangle'; o.frequency.value = mtof(m); o.detune.value = cents;
        o.connect(f); o.start(t); o.stop(t + dur + 1.6);
      });
    });
  }
  function MusicPlayer(ac, out) {
    this.ac = ac; this.out = out;
    this.track = 'morning'; this.want = 'morning';
    this.step = 0; this.next = ac.currentTime + 0.1; this.sectionN = 0;
    this.section = makeSection(TRACKS.morning, 0);
    this.notes = 0;
  }
  MusicPlayer.prototype.scheduleUntil = function (until) {
    var ac = this.ac;
    if (this.next < ac.currentTime - 0.2) this.next = ac.currentTime + 0.05; // after a pause
    while (this.next < until) {
      var th = TRACKS[this.track], sd = 60 / th.bpm / 2, t = this.next, K = th.gain || 1;
      var barI = Math.floor(this.step / 8), s = this.step % 8, bars = this.section.bars;
      var note = bars[barI][s];
      if (note) {
        var len = 1; while (s + len < 8 && !bars[barI][s + len]) len++;
        if (note.orn) pluck(ac, this.out, t - 0.06, degMidi(th.root, th.scale, note.deg + 1), th.melVol * 0.4 * K, 0.3);
        pluck(ac, this.out, t + (R() - 0.5) * 0.02, degMidi(th.root, th.scale, note.deg), K * th.melVol * (0.8 + R() * 0.3) * (this.section.sparse ? 0.7 : 1), len * sd + 0.9);
        this.notes++;
      }
      if (s === 0 && barI % 2 === 0) {
        var ch = th.chords[(barI / 2) % th.chords.length];
        pad(ac, this.out, t, [degMidi(th.padRoot, th.scale, ch), degMidi(th.padRoot, th.scale, ch + 2), degMidi(th.padRoot, th.scale, ch + 4)], sd * 16, th.padVol * K);
        pluck(ac, this.out, t, degMidi(th.padRoot, th.scale, ch), th.melVol * 0.4 * K, 2.6);   // soft bass note
        this.notes++;
      }
      var d = th.drum[s];
      if (d && !(this.section.sparse && d === 'T')) daf(ac, this.out, t, d, th.drumVol * K * (0.8 + R() * 0.3), false);
      this.next += sd;
      this.step++;
      var eve = this.want && /Eve$/.test(this.want) !== /Eve$/.test(this.track);      // v5.6: the evening is only a minute long: into it and out of it at the next chord (two bars)
      if (this.step >= bars.length * 8 || eve && this.step % 16 === 0) { // section over: maybe change track, compose the next one
        this.step = 0; this.sectionN++;
        this.track = this.want;
        this.section = makeSection(TRACKS[this.track], this.sectionN);
      }
    }
  };
  /* switch at the next bar (used when the player picks a track) */
  MusicPlayer.prototype.switchNow = function (track) {
    if (this.track === track) return;
    this.want = track; this.track = track; this.step = 0; this.sectionN++;
    this.section = makeSection(TRACKS[track], this.sectionN);
  };
  A.MusicPlayer = MusicPlayer;
  /* which track plays: the player's choice, or by time of day */
  A.trackFor = function (minute) {
    var pickT = A.settings.track || 'auto';
    if (pickT === 'off') return null;
    if (pickT !== 'auto') return pickT;
    var m = minute % (24 * 60);
    if (m >= 6 * 60 && m < 12 * 60) return 'morning';
    if (m >= 12 * 60 && m < 18 * 60) return 'afternoon';
    return 'night';
  };

  /* v5.7: the music plays in a small room: a soft echo of 0.9 s, a little different left and right */
  A.ROOM = { secs: 0.9, wet: 0.5 };
  A.musicBus = function (ac, out) {
    var g = ac.createGain(), cv = ac.createConvolver(), lp = ac.createBiquadFilter(), wet = ac.createGain(), len = Math.floor(ac.sampleRate * A.ROOM.secs), b = ac.createBuffer(2, len, ac.sampleRate);
    for (var c = 0; c < 2; c++) for (var d = b.getChannelData(c), i = Math.floor(ac.sampleRate * 0.012); i < len; i++) d[i] = (R() * 2 - 1) * Math.pow(10, -3 * i / len);
    cv.buffer = b; lp.type = 'lowpass'; lp.frequency.value = 2400; wet.gain.value = A.ROOM.wet;
    g.connect(out); g.connect(lp); lp.connect(cv); cv.connect(wet); wet.connect(out); return g;
  };

  /* ---------------- live audio graph ---------------- */
  function build() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    var ac = A.ac = new Ctx();
    var master = ac.createGain(), music = ac.createGain(), sfx = ac.createGain(), amb = ac.createGain();
    var comp = ac.createDynamicsCompressor();
    var room = A.musicBus(ac, master); music.connect(room); sfx.connect(master); amb.connect(master); master.connect(comp); comp.connect(ac.destination);
    A.bus = { master: master, music: music, sfx: sfx, amb: amb };
    // wind: looping noise through a slowly wandering band-pass filter
    var src = ac.createBufferSource(); src.buffer = noiseBuf(ac); src.loop = true;
    var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.6;
    var wind = ac.createGain(); wind.gain.value = 0;
    src.connect(bp); bp.connect(wind); wind.connect(amb); src.start();
    A.wind = { gain: wind, filter: bp, gust: 0 };
    // rain: another noise loop, higher and softer
    var rsrc = ac.createBufferSource(); rsrc.buffer = noiseBuf(ac); rsrc.loop = true;
    var rf = ac.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 2400; rf.Q.value = 0.5;
    var rain = ac.createGain(); rain.gain.value = 0;
    rsrc.connect(rf); rf.connect(rain); rain.connect(amb); rsrc.start(0, 0.7);
    A.rain = rain;
    A.cricketT = 0;
    A.music = new MusicPlayer(ac, music);
    applyVolumes(true);
    A.timer = setInterval(function () {
      if (A.ac && A.ac.state === 'running' && A.settings.music > 0 && !A.settings.muted && A.music.want) A.music.scheduleUntil(A.ac.currentTime + 0.5);
    }, 60);
    return true;
  }
  function applyVolumes(now) {
    if (!A.bus) return;
    var t = A.ac.currentTime, k = now ? 0.001 : 0.05, s = A.settings;
    A.bus.master.gain.setTargetAtTime(s.muted ? 0 : 1, t, k);
    A.bus.music.gain.setTargetAtTime(s.music * 0.52, t, k);
    A.bus.sfx.gain.setTargetAtTime(s.sfx, t, k);
    A.bus.amb.gain.setTargetAtTime(s.sfx * 0.8, t, k);
  }
  /* the first key press / tap turns sound on */
  A.unlock = function () {
    if (!A.ac) { if (!build()) return; }
    if (A.ac.state === 'suspended') A.ac.resume();
    A.started = true;
  };
  ['keydown', 'pointerdown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function () { A.unlock(); }, { capture: true, passive: true });
  });
  /* v1.7: a small "Sound on" button while the browser still blocks sound (tap it, or press any key) */
  setInterval(function () {
    var h = document.getElementById('sound-hint');
    if (h) h.classList.toggle('show', !A.running() && !A.settings.muted);
  }, 500);
  document.addEventListener('click', function (e) { if (e.target && e.target.id === 'sound-hint') { A.unlock(); if (A.ac && A.ac.resume) A.ac.resume(); } });

  A.levelled = function (ac, out, name) { var k = A.LEVEL[name], g; if (!k) return out; g = ac.createGain(); g.gain.value = k; g.connect(out); return g; };
  A.log = []; A.unknown = []; A.heard = {};
  A.play = function (name, opt) {
    // v1.7 sound audit: every name must be a real sound; the self-test reads these lists
    if (!SFX[name]) { if (A.unknown.indexOf(name) < 0) A.unknown.push(name); return; }
    A.log.push(name); if (A.log.length > 80) A.log.shift();
    A.heard[name] = (A.heard[name] || 0) + 1;
    if (!A.started || !A.ac || A.settings.muted || A.settings.sfx <= 0) return;
    try { SFX[name](A.ac, A.levelled(A.ac, A.bus.sfx, name), A.ac.currentTime + 0.01, opt); } catch (e) { /* never let sound break the game */ }
  };
  var TRACK_CHOICES = { auto: 1, morning: 1, afternoon: 1, night: 1, souq: 1, grove: 1, terraces: 1, coast: 1, festival: 1, off: 1 };   // v2.9.1 the place tunes too
  A.set = function (key, value) {
    if (key === 'muted') A.settings.muted = !!value;
    else if (key === 'realTime') A.settings.realTime = !!value;        // v1.5: follow the real UAE time
    else if (key === 'rich') A.settings.rich = !!value;                   // v3.5 rich light and shadows
    else if (key === 'closeCam') { A.settings.closeCam = !!value; A.settings.smallHero = true; }   // the closer camera x1.5 (v1.9.5: off by default)
    else if (key === 'little') { A.settings.little = !!value; if (OD.Kids) OD.Kids.apply(); }       // v2.0: Little Farmers mode
    else if (key === 'track') {
      A.settings.track = TRACK_CHOICES[value] ? value : 'auto';
      if (A.music && value !== 'auto' && value !== 'off') A.music.switchNow(value);
    } else A.settings[key] = Math.max(0, Math.min(1, +value || 0));
    applyVolumes(false);
    try { localStorage.setItem(OD.CONFIG.settingsKey, JSON.stringify(A.settings)); } catch (e) { /* ignore */ }
  };
  A.setAll = function (s) {
    if (!s) return;
    A.settings = { music: num(s.music, A.settings.music), sfx: num(s.sfx, A.settings.sfx), muted: !!s.muted,
      track: TRACK_CHOICES[s.track] ? s.track : (A.settings.track || 'auto'), realTime: !!s.realTime, closeCam: closeCamFrom(s), smallHero: true, rich: s.rich === undefined ? A.settings.rich !== false : s.rich !== false, little: s.little === undefined ? !!A.settings.little : s.little === true };
    applyVolumes(false);
    try { localStorage.setItem(OD.CONFIG.settingsKey, JSON.stringify(A.settings)); } catch (e) { /* ignore */ }
  };

  /* wind by day, crickets at night, rain and sandstorm sounds, and which track to play */
  A.update = function (dt, game) {
    if (!A.started || !A.ac) return;
    var playing = game.state && game.mode === 'play';
    var minute = playing ? game.state.minute : 10 * 60;
    var night = Math.min(1, OD.Render.darkness(minute) / 0.5);
    var t = A.ac.currentTime, w = playing ? game.state.weather : 'sunny';
    var want = A.trackFor(minute);
    A.music.want = want;
    if (want && A.music.track !== want && A.music.notes === 0) A.music.switchNow(want);
    var storm = w === 'sandstorm';
    var place = playing && OD.Ambience ? OD.Ambience.mix(game.state.area, minute, w).wind : 1;      // v4.5: more wind on the dunes and the terraces, less between walls
    A.wind.gain.gain.setTargetAtTime(storm ? 0.22 : (0.02 + 0.075 * (1 - night)) * place, t, 1.5);
    A.rain.gain.setTargetAtTime(w === 'heavyRain' ? 0.11 : (w === 'lightRain' ? 0.04 : 0), t, 1.5);
    A.wind.gust -= dt;
    if (A.wind.gust <= 0) { A.wind.gust = 1.5 + R() * 2.5; A.wind.filter.frequency.setTargetAtTime(storm ? 500 + R() * 900 : 220 + R() * 520, t, 1.2); }
    if (night > 0.35 && !OD.Weather.rainy(w) && !storm) {
      A.cricketT -= dt;
      if (A.cricketT <= 0) { A.cricketT = 0.25 + R() * 0.9; cricket(A.ac, A.bus.amb, t + 0.02, 0.035 * night); }
    }
    // v1.7: the campfire crackles (louder when you are close)
    var near = playing && OD.Ranch ? OD.Ranch.fireNear() : 0;
    if (near > 0.05) {
      A.fireT = (A.fireT || 0) - dt;
      if (A.fireT <= 0) { A.fireT = 0.25 + R() * 0.45; var fg = A.ac.createGain(); fg.gain.value = 0.25 + near * 0.9; fg.connect(A.bus.amb); SFX.crackle(A.ac, fg, t + 0.02); }
    }
  };
  /* is sound running? (browsers may block it until the first key press or tap) */
  A.running = function () { return !!(A.ac && A.ac.state === 'running' && A.started); };
  function cricket(ac, out, t, vol) {
    var osc = ac.createOscillator(), g = ac.createGain();
    osc.frequency.value = 4100 + R() * 500;
    g.gain.setValueAtTime(0, t);
    for (var i = 0; i < 3; i++) { var q = t + i * 0.045; g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(vol, q + 0.005); g.gain.setValueAtTime(vol, q + 0.018); g.gain.linearRampToValueAtTime(0, q + 0.027); }
    osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.2);
  }

  /* For the self-test: render every effect and a few seconds of both music themes in an
   * offline (silent) audio context and measure that real sound comes out. */
  A.renderCheck = function () {
    var Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Off) return Promise.resolve({ ok: false, detail: 'no OfflineAudioContext' });
    var names = Object.keys(SFX), gap = 1.0, sr = 22050;
    var ac = new Off(1, Math.ceil(sr * gap * names.length + sr), sr);
    names.forEach(function (n, i) { SFX[n](ac, ac.destination, 0.02 + i * gap); });
    var p1 = ac.startRendering().then(function (buf) {
      var d = buf.getChannelData(0), peaks = {};
      names.forEach(function (n, i) {
        var a = Math.floor((0.02 + i * gap) * sr), b = Math.floor((0.02 + i * gap + 0.9) * sr), pk = 0;
        for (var k = a; k < b; k++) pk = Math.max(pk, Math.abs(d[k]));
        peaks[n] = +pk.toFixed(3);
      });
      return peaks;
    });
    function musicCheck(track) {
      // 12 seconds: the slow night track can open with a quiet, sparse phrase
      var mac = new Off(1, sr * 13, sr), mp = new MusicPlayer(mac, mac.destination);
      mp.track = mp.want = track; mp.section = makeSection(TRACKS[track], 0);
      mp.next = 0.05; mp.scheduleUntil(12);
      return mac.startRendering().then(function (buf) {
        var d = buf.getChannelData(0), sum = 0, peak = 0;
        for (var k = 0; k < d.length; k++) { sum += d[k] * d[k]; peak = Math.max(peak, Math.abs(d[k])); }
        return { name: TRACKS[track].name, bpm: TRACKS[track].bpm, notes: mp.notes, rms: +Math.sqrt(sum / d.length).toFixed(4), peak: +peak.toFixed(3) };
      });
    }
    // v1.7: the background sounds too — wind, rain, crickets and the campfire
    function ambCheck() {
      var aac = new Off(1, sr * 3, sr), out = {}, k;
      function loop(f, q) { var s2 = aac.createBufferSource(); s2.buffer = noiseBuf(aac); s2.loop = true; var b = aac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; var g = aac.createGain(); g.gain.value = 0.1; s2.connect(b); b.connect(g); return { src: s2, g: g }; }
      var parts = { wind: loop(420, 0.6), rain: loop(2400, 0.5) }, gains = {};
      Object.keys(parts).forEach(function (n) { gains[n] = aac.createGain(); parts[n].g.connect(gains[n]); gains[n].connect(aac.destination); });
      parts.wind.src.start(0); parts.wind.src.stop(0.7); parts.rain.src.start(0.8, 0.7); parts.rain.src.stop(1.5);
      for (k = 0; k < 3; k++) cricket(aac, aac.destination, 1.6 + k * 0.2, 0.05);
      SFX.crackle(aac, aac.destination, 2.4);
      return aac.startRendering().then(function (buf) {
        var d = buf.getChannelData(0);
        [['wind', 0, 0.7], ['rain', 0.8, 1.5], ['crickets', 1.6, 2.3], ['crackle', 2.4, 2.95]].forEach(function (seg) {
          var pk = 0; for (var q = Math.floor(seg[1] * sr); q < Math.floor(seg[2] * sr); q++) pk = Math.max(pk, Math.abs(d[q]));
          out[seg[0]] = +pk.toFixed(3);
        });
        return out;
      });
    }
    return Promise.all([p1, musicCheck('morning'), musicCheck('afternoon'), musicCheck('night'), ambCheck()]).then(function (r) {
      var silent = Object.keys(r[0]).filter(function (n) { return r[0][n] < 0.005; });
      var tracks = r.slice(1, 4), amb = r[4];
      Object.keys(amb).forEach(function (n) { if (amb[n] < 0.005) silent.push(n); });
      return { ok: !silent.length && tracks.every(function (x) { return x.rms > 0.002 && x.notes >= 4 && x.peak < 1; }),
        sfx: r[0], ambient: amb, silent: silent, tracks: tracks };
    });
  };
})(window.OD);
