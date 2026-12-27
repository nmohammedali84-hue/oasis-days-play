/* Oasis Days — v5.0.2 "In Your Pocket": nicer hands on a phone.
 *   THUMB STICK  Settings > Play > "Thumb stick". A round pad takes the place of the four arrows: slide a thumb
 *                any way and the farmer walks that way (8 directions; it holds the same keys as the arrows).
 *   BUZZ         a very short buzz with a few sounds of your own work (harvest, water, dig, sell ...). Only on
 *                phones that can buzz; Settings > Play > "Light buzz" turns it off.
 *   FULL SCREEN  Settings > Play > "Full screen" hides the browser's bars (where the browser can do it).
 *   HOME SCREEN  manifest.webmanifest + sw.js: on a web address that starts with https the game can be added to
 *                the home screen and then also opens with no internet (sw.js keeps a copy of the files).
 * All three choices are saved on this device only (like Easy hands). */
(function (OD) {
  'use strict';
  var T = OD.Touch = { buzzed: [], swAsked: false }, KEY = 'oasisDays.', DIRS = ['up', 'down', 'left', 'right'];
  function get(k, dflt) { try { var v = localStorage.getItem(KEY + k); return v === null ? dflt : v === 'on'; } catch (e) { return dflt; } }
  function put(k, on) { try { localStorage.setItem(KEY + k, on ? 'on' : 'off'); } catch (e) {} }

  /* ---------- the thumb stick ---------- */
  var el = null, knob = null, finger = null;      // finger: the one touch that holds the stick
  T.DEAD = 0.22; T.REACH = 0.56;                 // parts of the pad's half width: no step inside DEAD, the knob stops at REACH
  T.stickOn = function () { return get('stick', false); };
  T.setStick = function (on) { put('stick', on); T.apply(); };
  T.apply = function () { release(); document.body.classList.toggle('stick', T.stickOn()); };
  /* which arrows a thumb at (dx, dy) from the middle holds; r = half the pad's width */
  T.dirsFor = function (dx, dy, r) {
    var want = { up: false, down: false, left: false, right: false };
    if (!(r > 0) || Math.sqrt(dx * dx + dy * dy) < r * T.DEAD) return want;
    var s = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8;      // 0 right, 2 down, 4 left, 6 up
    want.right = s === 7 || s === 0 || s === 1; want.down = s >= 1 && s <= 3; want.left = s >= 3 && s <= 5; want.up = s >= 5;
    return want;
  };
  function hold(want) { DIRS.forEach(function (d) { if (OD.Input.held[d] !== want[d]) OD.Input.setHeld(d, want[d]); }); }
  function release() { if (!el) return; finger = null; hold(T.dirsFor(0, 0, 1)); knob.style.transform = ''; el.classList.remove('held'); }
  function lift(e) { if (e.pointerId === finger) release(); }
  function onMove(e) {
    var r = el.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
    var d = Math.sqrt(dx * dx + dy * dy), k = d > R * T.REACH ? R * T.REACH / d : 1;
    knob.style.transform = 'translate(' + Math.round(dx * k) + 'px,' + Math.round(dy * k) + 'px)';
    hold(T.dirsFor(dx, dy, R));
  }
  T.bind = function () {
    var pad = document.querySelector('#touch .dpad'); if (!pad || el) return;
    el = document.createElement('div'); el.id = 'stick'; el.setAttribute('aria-label', 'thumb stick');
    knob = document.createElement('i'); el.appendChild(knob); pad.appendChild(el);
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault(); if (finger !== null) return;      // a second finger on the pad changes nothing
      finger = e.pointerId; el.classList.add('held');
      if (el.setPointerCapture) try { el.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      onMove(e);
    });
    el.addEventListener('pointermove', function (e) { if (e.pointerId === finger) { e.preventDefault(); onMove(e); } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { el.addEventListener(n, lift); });
    window.addEventListener('blur', release);
    T.apply();
  };

  /* ---------- a light buzz with your own work ---------- */
  T.BUZZ = { harvest: 18, water: 12, pour: 12, dig: 12, seed: 10, weed: 12, clear: 12, pickup: 10, coinSell: 20, coinBuy: 15, levelup: [20, 50, 30] };
  T.GAP = 120;                                    // ms: never two buzzes closer than this
  var lastBuzz = -1e9;
  T.canBuzz = function () { return typeof navigator.vibrate === 'function'; };
  T.buzzOn = function () { return get('buzz', true); };
  T.setBuzz = function (on) { put('buzz', on); };
  T.vibe = function (p) { try { navigator.vibrate(p); } catch (e) { /* a phone that says no */ } };
  T.buzz = function (name) {
    var p = T.BUZZ[name], now = performance.now();
    if (!p || !T.canBuzz() || !T.buzzOn() || now - lastBuzz < T.GAP) return false;
    if (OD.Bot && OD.Bot.active) return false;          // Watch & Learn: the helper's work is not yours
    lastBuzz = now; T.buzzed.push(name); if (T.buzzed.length > 40) T.buzzed.shift();
    T.vibe(p); return true;
  };
  T.quiet = function () { lastBuzz = -1e9; };     // the self-test: the next buzz is not held back
  var play0 = OD.Audio.play;
  OD.Audio.play = function (name) { var r = play0.apply(this, arguments); T.buzz(name); return r; };

  /* ---------- full screen ---------- */
  T.canFull = function () { var d = document.documentElement; return !!(d.requestFullscreen && document.fullscreenEnabled); };
  T.isFull = function () { return !!document.fullscreenElement; };
  T.setFull = function (on, box) {
    try {
      var p = on ? document.documentElement.requestFullscreen() : (T.isFull() ? document.exitFullscreen() : null);
      if (p && p.catch) p.catch(function () { if (box) box.checked = T.isFull(); });
    } catch (e) { if (box) box.checked = T.isFull(); }
  };

  /* ---------- Settings > Play ---------- */
  function row(k, on, text) { return '<label class="check-row"><input type="checkbox" data-set="' + k + '"' + (on ? ' checked' : '') + '> ' + text + '</label>'; }
  T.settingsHtml = function () {
    return (OD.isTouch ? row('stick', T.stickOn(), 'Thumb stick in place of the four arrows') : '') +
      (OD.isTouch && T.canBuzz() ? row('buzz', T.buzzOn(), 'Light buzz when you work (on phones that can buzz)') : '') +
      (T.canFull() ? row('full', T.isFull(), 'Full screen (hides the browser bars)') : '');
  };
  T.onSet = function (k, box) {
    if (k === 'stick') T.setStick(box.checked);
    else if (k === 'buzz') { T.setBuzz(box.checked); if (box.checked) { T.quiet(); T.buzz('harvest'); } }
    else if (k === 'full') T.setFull(box.checked, box);
    else return false;
    return true;
  };

  /* ---------- the home screen: keep a copy for playing with no internet ---------- */
  T.wantsApp = function () {
    var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]app\b/.test(location.search);     // ?app: try it on this computer
    return 'serviceWorker' in navigator && !OD.isSelfTest && (location.protocol === 'https:' || local);
  };
  T.files = function () {
    var here = location.origin, list = [location.href.split('#')[0]];
    ['index.html', 'manifest.webmanifest', 'assets/icon-192.png', 'assets/icon-512.png'].forEach(function (f) { list.push(new URL(f, location.href).href); });      // what the home screen opens
    performance.getEntriesByType('resource').forEach(function (r) { if (r.name.indexOf(here + '/') === 0 && list.indexOf(r.name) < 0) list.push(r.name); });
    return list;
  };
  T.startApp = function () {
    if (!T.wantsApp()) return;
    T.swAsked = true;
    navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
      setTimeout(function () { if (reg.active) reg.active.postMessage({ cache: T.files() }); }, 4000);      // after the pictures have come
    }).catch(function () { /* no copy: the game still plays from the web */ });
  };

  window.addEventListener('load', function () { T.bind(); T.startApp(); });
})(window.OD);
