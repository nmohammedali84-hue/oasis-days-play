/* Oasis Days — v2.0 "Kids Safe": safe and simple for children.
 *
 * SAFETY (always on)
 *   - nothing leaves the device by itself (a farm photo only through the device's own Share window): no account, no ads, no chat, no tracking, no links out of the game
 *     (index.html also has a Content-Security-Policy so the page can load nothing from other sites)
 *   - names (farmer, camel) are cleaned: no rude words, no phone numbers, e-mails or web addresses
 *
 * LITTLE FARMERS MODE (Settings, off by default; saved with the settings)
 *   - crops never wilt or die: forgotten crops only wait ("thirsty") until they get water
 *   - every action costs half the energy; at 02:00 the farmer goes to bed happily (no passing out)
 *   - the yellow guide arrow and the tips stay on every day (water, harvest, the camel, bedtime)
 *   - bigger buttons and text
 *   - a friendly break reminder every 40 minutes of play (rest your eyes, stretch, drink water)
 *   - a grown-ups check (a small sum) before sharing or saving a picture / Export / Import / deleting a farm / turning the mode off
 * Only one rule for grown-ups: the sum is easy for a parent and hard for a 4-year-old to guess. */
(function (OD) {
  'use strict';
  var Kids = OD.Kids = { BREAK_MIN: 40, played: 0, nextBreak: 40 * 60 };

  Kids.on = function () { return !!(OD.Audio && OD.Audio.settings && OD.Audio.settings.little); };
  Kids.apply = function () { document.body.classList.toggle('kids', Kids.on()); };

  /* ---------- names: kind words only ---------- */
  // strong words are refused anywhere inside a name; the others only as whole words (so "Michelle" or "Skill" are fine)
  var STRONG = ['fuck', 'shit', 'bitch', 'cunt', 'porn', 'whore', 'slut', 'penis', 'vagina', 'nazi', 'sharmoot', 'gahba', 'qahba'];
  var WORDS = ['ass', 'sex', 'dick', 'cock', 'pussy', 'bastard', 'kill', 'die', 'dead', 'stupid', 'idiot', 'dumb', 'damn', 'hell', 'crap',
    'boob', 'nude', 'naked', 'drug', 'weed', 'gun', 'kalb', 'hmar', 'himar', 'zibb', 'kuss', 'khara', 'tiz'];
  Kids.cleanName = function (text, fallback) {
    var v = String(text || '').replace(/[<>{}\[\]\\`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!v) return fallback;
    var low = v.toLowerCase(), flat = low.replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/[^a-z\u0600-\u06ff]/g, '');
    var looksPrivate = /\d{3,}/.test(v.replace(/\s/g, '')) || /@|www|http|\.com|\.net|\.ae/i.test(low);   // phone numbers, e-mails, links
    var rude = STRONG.some(function (w) { return flat.indexOf(w) >= 0; }) ||
      WORDS.some(function (w) { return new RegExp('(^|[^a-z])' + w + '([^a-z]|$)').test(low.replace(/0/g, 'o')); });
    if (looksPrivate || rude) { if (OD.UI && OD.UI.toast) OD.UI.toast('plain', { t: 'Please pick a kind name in English letters (A to Z).' }, 'warn'); return fallback; }
    return v;
  };

  /* ---------- the grown-ups check ---------- */
  Kids.gate = function (why, then) {
    if (!Kids.on()) return then();
    var a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4), ok = a * b, opts = [ok, ok + a, ok - b].sort(function () { return Math.random() - 0.5; });
    var box = document.createElement('div');
    box.id = 'parent-gate';
    box.innerHTML = '<div class="pg-box" role="dialog" aria-label="For grown-ups"><b>For grown-ups</b><p>' + OD.esc(why) + '</p><p class="pg-q">What is ' + a + ' × ' + b + '?</p>' +
      '<div class="pg-row">' + opts.map(function (n) { return '<button type="button" class="btn" data-pg="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn pg-cancel" data-pg="x">Cancel</button></div>';
    document.body.appendChild(box);                                   // fixed over the whole window, always centred
    box.addEventListener('click', function (e) {
      var v = e.target.getAttribute && e.target.getAttribute('data-pg'); if (!v) return;
      box.parentNode.removeChild(box);
      if (v === String(ok)) then();
      else if (v !== 'x' && OD.UI) OD.UI.toast('plain', { t: 'Ask a grown-up to help with this one.' }, 'warn');
    });
  };

  /* ---------- the guide arrow and the tips every day (Little Farmers) ---------- */
  var tip0 = OD.Tutorial.tip;
  OD.Tutorial.tip = function (game) {
    var r = tip0.apply(this, arguments), s = game.state, p = game.player;
    if (r || !Kids.on() || !s || !p || s.tipsOff || s.day === 1 || s.area !== 'farm') return r;
    var plots = Object.keys(s.plots).map(function (k) { return s.plots[k]; }), item = OD.HOTBAR[s.selected], key = null;
    var crops = plots.filter(function (pl) { return pl.crop; });
    if (crops.some(function (pl) { return OD.cropRipe(pl.crop); })) key = 'tipHarvest';
    else if (crops.some(function (pl) { return !pl.wet && !OD.cropRipe(pl.crop); })) key = s.water <= 0 ? 'tipRefill' : (item.id === 'can' ? 'tipWater' : 'tipPickCan');
    else if (s.camel.fedDay !== s.day) key = 'tipCamel';
    else if (s.minute >= 20 * 60) key = 'tipSleep';
    if (!key) return null;
    return { key: key, vars: Object.assign({ use: OD.isTouch ? 'tap USE' : 'press Space', camel: s.camel.name, pickCan: OD.isTouch ? 'tap the can in the bar at the bottom' : 'press ' + ((OD.slotIndex('can') + 1) % 10) }) };
  };

  /* ---------- break reminder ---------- */
  setInterval(function () {
    var G = OD.Game;
    if (!Kids.on() || !G || G.mode !== 'play' || document.hidden || (OD.UI && OD.UI.isOpen && OD.UI.isOpen())) return;
    Kids.played++;
    if (Kids.played >= Kids.nextBreak) {
      Kids.nextBreak = Kids.played + Kids.BREAK_MIN * 60;
      if (OD.UI && OD.UI.speak) OD.UI.speak('hessa', 'You have been farming for ' + Kids.BREAK_MIN + ' minutes! Time to rest your eyes, stretch your arms and drink some water. Your farm will wait for you.');
      if (OD.Audio) OD.Audio.play('chime');
    }
  }, 1000);

  document.addEventListener('DOMContentLoaded', Kids.apply);
  if (document.readyState !== 'loading') Kids.apply();
})(window.OD);
