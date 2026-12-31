/* Oasis Days — v4.5 "The Living Oasis", part 4: the sound of each place and each hour (all made by the game, no files).
 *   WIND    stronger on the open dunes of the path and up on the terraces, softer between the village walls and under the palms
 *   WAVES   at the coast: slow swells of soft noise, rolling in and out
 *   BIRDS   a few more chirps where birds live (most in the palm grove) on top of the morning birds of life.js and
 *           golden.js; fewer through the day, none at night or in a storm
 * (The brook of the falaj and the spring is golden.js: it is louder the closer you stand. No second water layer here.)
 * Walking to another place fades the old sounds out and the new ones in (OD.AMBIENCE.fade seconds). Night crickets,
 * rain and the campfire stay as they were (audio.js). Edit the numbers in OD.AMBIENCE. */
(function (OD) {
  'use strict';
  var A = OD.Audio;
  OD.AMBIENCE = {
    fade: 1.1,                                   // seconds (time constant) of the fade between places
    wind: { farm: 1, path: 1.5, village: 0.7, falaj: 0.8, grove: 0.6, coast: 1.2, terraces: 1.6, dunes: 1.7, plain: 1.4, ruins: 1.2 },
    waves: { coast: 1 },
    birds: { farm: 0.8, path: 0.5, village: 0.5, falaj: 0.8, grove: 1, coast: 0.3, terraces: 0.6, dunes: 0.1, plain: 0.15, ruins: 0.3 },
    dawn: [5.5, 9], dayBirds: 0.25, dusk: 17.5,  // the chorus hours; how much is left through the day; the hour the birds go quiet
    vol: { waves: 0.16 },                        // layer loudness at level 1
    chirpEvery: [3, 12]                          // seconds between chirps at level 1 and near level 0
  };
  var Amb = OD.Ambience = { level: { wind: 1, waves: 0, birds: 0 }, chirps: 0 }, C = OD.AMBIENCE;
  /* how much of each sound belongs to a place at a minute of the day in a weather (pure: the tests call it) */
  Amb.mix = function (area, minute, weather) {
    var h = ((minute % 1440) + 1440) % 1440 / 60, storm = weather === 'sandstorm', heavy = weather === 'heavyRain', light = weather === 'lightRain';
    var time = h >= C.dawn[0] && h < C.dawn[1] ? 1 : (h >= C.dawn[1] && h < C.dusk ? C.dayBirds : 0);
    return {
      wind: C.wind[area] === undefined ? 1 : C.wind[area],
      waves: C.waves[area] || 0,
      birds: storm || heavy ? 0 : (C.birds[area] || 0) * time * (light ? 0.5 : 1)
    };
  };
  function noiseBuf(ac) {
    var b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0), s = 12345;
    for (var i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; }
    return b;
  }
  /* the looping layer, built on any audio context (the live one, or a silent one for the tests) */
  Amb.build = function (ac, out) {
    var buf = noiseBuf(ac), L = {};
    function layer(type, f, q, offset) {
      var src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      var flt = ac.createBiquadFilter(); flt.type = type; flt.frequency.value = f; flt.Q.value = q;
      var swell = ac.createGain(), g = ac.createGain(); g.gain.value = 0;
      src.connect(flt); flt.connect(swell); swell.connect(g); g.connect(out); src.start(0, offset);
      return { gain: g, swell: swell, filter: flt };
    }
    L.waves = layer('lowpass', 620, 0.4, 0.3); L.waves.swell.gain.value = 0.25;
    return L;
  };
  /* one wave: the swell rises, breaks a little brighter, and pulls back */
  Amb.wave = function (L, t, len) {
    var s = L.waves.swell.gain, f = L.waves.filter.frequency;
    s.cancelScheduledValues(t); s.setTargetAtTime(1, t, len * 0.22); s.setTargetAtTime(0.22, t + len * 0.5, len * 0.3);
    f.cancelScheduledValues(t); f.setTargetAtTime(1100, t, len * 0.25); f.setTargetAtTime(520, t + len * 0.5, len * 0.3);
  };
  var upd0 = A.update;
  A.update = function (dt, game) {
    var r = upd0.apply(this, arguments);
    if (!A.started || !A.ac || !A.bus) return r;
    var playing = game.state && game.mode === 'play', s = game.state;
    var m = playing ? Amb.mix(s.area, s.minute, s.weather) : { wind: 1, waves: 0, birds: 0 };
    Amb.level = m;
    try {
      if (!Amb.live) { Amb.live = Amb.build(A.ac, A.bus.amb); Amb.waveT = 0; Amb.chirpT = 2; }
      var t = A.ac.currentTime, L = Amb.live;
      if (Amb.set !== m.waves) { Amb.set = m.waves; L.waves.gain.gain.setTargetAtTime(m.waves * C.vol.waves, t, C.fade); }      // only when it changes
      if (m.waves > 0 && (Amb.waveT -= dt) <= 0) { var len = 5 + Math.random() * 3.5; Amb.waveT = len; Amb.wave(L, t, len); }
      if (m.birds > 0.01 && (Amb.chirpT -= dt) <= 0) {
        Amb.chirpT = (C.chirpEvery[1] + (C.chirpEvery[0] - C.chirpEvery[1]) * m.birds) * (0.6 + Math.random() * 0.8);
        if (!A.settings.muted && A.settings.sfx > 0) { var g = A.ac.createGain(); g.gain.value = 0.5 + Math.random() * 0.5; g.connect(A.bus.amb); A.SFX.chirp(A.ac, g, t + 0.02); Amb.chirps++; }
      }
    } catch (e) { Amb.error = String(e); /* never let sound break the game */ }
    return r;
  };
  /* for the self-test: two seconds of the waves in a silent context; is there real sound, and silence at level 0? */
  Amb.renderCheck = function () {
    var Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Off) return Promise.resolve({ ok: false, detail: 'no OfflineAudioContext' });
    function run(which) {
      var ac = new Off(1, 22050 * 2, 22050), L = Amb.build(ac, ac.destination);
      if (which) { L[which].gain.gain.value = C.vol[which]; if (which === 'waves') Amb.wave(L, 0, 1.6); }
      return ac.startRendering().then(function (b) { var d = b.getChannelData(0), sum = 0; for (var i = 0; i < d.length; i++) sum += d[i] * d[i]; return Math.sqrt(sum / d.length); });
    }
    return Promise.all([run('waves'), run(null)]).then(function (v) {
      return { ok: v[0] > 0.005 && v[0] < 0.06 && v[1] === 0, waves: v[0], silent: v[1] };       // real sound, never loud (the music is about 0.03 here)
    });
  };
})(window.OD);
