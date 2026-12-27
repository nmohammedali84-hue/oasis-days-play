/* Oasis Days — v3.9 "Safe & Suitable": the fixes from the 2026-12-12 attack test on our own files
 * (od-tests/security). A save file is untrusted: it may be edited by hand or come from someone else.
 *   CLEAN IN    every save is cleaned before it is read: no "__proto__" / "constructor" style keys or
 *               values (they passed table lookups and locked the farm), lists and maps cut to real sizes
 *               (25,000 animals froze the page), orders rebuilt from known fields (HTML could be injected)
 *   CLAMP OUT   after reading, numbers are put back in their real ranges (no negative or endless coins,
 *               day 0, energy -500 ...), and camel / animal names go through the kind-name filter
 *   IMPORT      at most 500 KB, a dry run of the farm before it is written to a slot
 *   KIDS        the grown-ups check has 5 mixed answers and a 30 s wait after 2 wrong ones; a save can
 *               switch Little Farmers mode on but never off; the name filter also catches look-alike
 *               letters, spaced-out words, Arabic-script insults, links and direction-flip characters
 *   SHOP        buying or selling a zero / negative / broken amount does nothing; a day cannot end twice at once */
(function (OD) {
  'use strict';
  var Safe = OD.Safe = { MAX_IMPORT: 500000, MAX_LIST: 300, MAX_KEYS: 1500, MAX_DEPTH: 12 };
  var PROTO = {};                                             // "x in PROTO" = a name every object inherits
  function bad(k) { return typeof k === 'string' && (k in PROTO); }
  function own(o, k) { return !!o && typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); }
  Safe.own = own;
  function int(v, lo, hi, def) { v = +v; if (!isFinite(v)) v = def === undefined ? lo : def; return Math.max(lo, Math.min(hi, Math.floor(v))); }
  Safe.int = int;

  /* ---------- clean a save before reading ---------- */
  function walk(v, depth) {
    if (v === null || typeof v === 'boolean') return v;
    if (typeof v === 'number') return isFinite(v) ? Math.max(-1e15, Math.min(1e15, v)) : 0;
    if (typeof v === 'string') return bad(v) ? '' : (v.length > 400 ? v.slice(0, 400) : v);
    if (typeof v !== 'object' || depth > Safe.MAX_DEPTH) return null;
    if (Array.isArray(v)) return v.slice(0, Safe.MAX_LIST).map(function (x) { return walk(x, depth + 1); });
    var out = {}, n = 0;
    Object.keys(v).some(function (k) {
      if (bad(k)) return false;
      if (++n > Safe.MAX_KEYS) return true;
      out[k] = walk(v[k], depth + 1);
      return false;
    });
    return out;
  }
  Safe.clean = function (d) {
    var c = walk(d, 0);
    if (!c || typeof c !== 'object' || Array.isArray(c)) return c;
    if (Array.isArray(c.orders)) c.orders = c.orders.slice(0, 20).filter(function (o) { return o && typeof o === 'object' && own(OD.PEOPLE, o.who) && own(OD.CROPS, o.crop); }).map(function (o) {
      // only known fields, in their own order, numbers in range (a good order comes back unchanged)
      var NUM = { id: [0, 1e9], qty: [1, 99], days: [0, 99], due: [0, 1e6], reward: [0, 5000], posted: [0, 1e6] }, out = {};
      Object.keys(o).forEach(function (k) {
        if (k === 'who' || k === 'crop') out[k] = o[k];
        else if (k === 'taken' || k === 'rare') out[k] = !!o[k];
        else if (NUM[k]) { var v = +o[k]; out[k] = isFinite(v) ? Math.max(NUM[k][0], Math.min(NUM[k][1], k === 'qty' || k === 'id' ? Math.floor(v) : v)) : NUM[k][0]; }
      });
      if (out.qty === undefined) out.qty = 1; if (out.reward === undefined) out.reward = 0;
      return out;
    });
    if (Array.isArray(c.pickups)) c.pickups = c.pickups.slice(0, 80);
    if (c.ranch && Array.isArray(c.ranch.animals)) c.ranch.animals = c.ranch.animals.slice(0, 30);
    if (!own(OD.Areas, c.area)) c.area = 'farm';
    if (!own(OD.WEATHER, c.weather)) delete c.weather;
    if (!own(OD.WEATHER, c.forecast)) delete c.forecast;
    if (!own(OD.CROPS, c.special)) delete c.special;
    if (!own(OD.CROPS, c.seedType)) delete c.seedType;
    if (c.camel && !own(OD.Areas, c.camel.area)) delete c.camel.area;
    [c.plots, c.fields && c.fields.falaj].forEach(function (st) {
      if (st && typeof st === 'object') Object.keys(st).forEach(function (k) { var p = st[k]; if (!/^\d{1,3},\d{1,3}$/.test(k) || !p || typeof p !== 'object') delete st[k]; else if (p.crop && !own(OD.CROPS, p.crop.type)) p.crop = null; });
    });
    return c;
  };
  /* ---------- put numbers back in their real ranges after reading ---------- */
  function counts(o, hi) { if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (typeof o[k] === 'number' || o[k] === null) o[k] = int(o[k], 0, hi || 9999); }); }
  Safe.clamp = function (s) {
    if (!s) return s;
    var G = OD.Game;
    s.day = int(s.day, 1, 100000, 1); s.coins = int(s.coins, 0, 9999999); s.xp = int(s.xp, 0, 10000000);
    try { s.energy = Math.max(0, Math.min(G.energyMax(s), +s.energy || 0)); s.water = int(s.water, 0, G.capacity(s)); } catch (e) { s.energy = Math.max(0, Math.min(100, +s.energy || 0)); }
    s.manure = int(s.manure, 0, 9999); s.trough = int(s.trough, 0, OD.CONFIG.troughCapacity || 10);
    [s.seeds, s.bag, s.store, s.food, s.materials, s.camel && s.camel.bags, s.ranch && s.ranch.items, s.world && s.world.items, s.world && s.world.crafts].forEach(function (o) { counts(o); });
    counts(s.stats, 1e9);
    if (s.ranch) s.ranch.firewood = int(s.ranch.firewood, 0, 999);
    if (s.coop) { s.coop.eggs = int(s.coop.eggs, 0, 999); s.coop.sold = int(s.coop.sold, 0, 1e9); }
    if (s.grove) s.grove.jars = int(s.grove.jars, 0, 1e6);
    if (s.terraces) { s.terraces.honey = int(s.terraces.honey, 0, 9999); s.terraces.tank = int(s.terraces.tank, 0, OD.TERRACES.tank); }
    if (s.coast) ['trips', 'dives', 'deepest'].forEach(function (k) { s.coast[k] = int(s.coast[k], 0, 1e6); });
    if (s.camel) { s.camel.name = Safe.kindName(s.camel.name, OD.CONFIG.camelName); s.camel.manure = int(s.camel.manure, 0, 99); }
    if (s.farmerName !== undefined) s.farmerName = Safe.kindName(s.farmerName, OD.CONFIG.farmerName);
    if (s.ranch && Array.isArray(s.ranch.animals)) s.ranch.animals.forEach(function (a) { a.name = Safe.kindName(a.name, (OD.RANCH.kinds[a.kind] || {}).name || 'Friend'); });
    return s;
  };

  /* ---------- kind names ---------- */
  var LOOK = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y', 'і': 'i', 'ѕ': 's', 'ſ': 's', 'к': 'k', 'м': 'm', 'т': 't', 'в': 'b', 'н': 'h', '@': 'a', '$': 's', '0': 'o', '1': 'i', '!': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', 'v': 'u' };
  var EXTRA = ['fuck', 'fuk', 'phuck', 'shit', 'bitch', 'cunt', 'porn', 'whore', 'slut', 'penis', 'vagina', 'nazi', 'hitler', 'xxx'];      // refused anywhere in a name
  var WHOLE = ['ass', 'kill', 'sex', 'nude', 'drug', 'die', 'dick', 'cock'];                // refused as a whole word (so "Skill" is fine)
  var ARABIC = ['كلب', 'حمار', 'غبي', 'قحب', 'شرموط', 'زب', 'كس', 'خرا', 'طيز', 'لعن', 'حقير', 'تافه', 'منيوك', 'عاهر'];
  var BIDI = /[​-‏‪-‮⁠-⁩﻿]/g;
  Safe.kindName = function (text, fallback) {
    var v = String(text === undefined || text === null ? '' : text).replace(BIDI, '').replace(/[<>{}\[\]\\`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!v) return fallback;
    var norm = v; try { norm = v.normalize('NFKC'); } catch (e) {}
    var low = norm.toLowerCase(), flat = low.split('').map(function (ch) { return LOOK[ch] || ch; }).join('').replace(/[^a-z؀-ۿ]/g, '');
    var flatU = low.split('').map(function (ch) { return ch === 'v' ? 'v' : (LOOK[ch] || ch); }).join('').replace(/[^a-z]/g, '');
    var priv = /\d{3,}/.test(low.replace(/\s/g, '')) || /@|www|http|:\/\/|\.(com|net|org|ae|ly|io|me|co|gg|tv|app|xyz)\b|\b(insta|snap|tiktok|telegram|whatsapp|discord)\b/i.test(low);
    var rude = EXTRA.some(function (w) { return flat.indexOf(w) >= 0 || flatU.indexOf(w) >= 0; }) || ARABIC.some(function (w) { return low.replace(/[\sـ]/g, '').indexOf(w) >= 0; }) ||
      WHOLE.some(function (w) { return flat === w || low.split('').map(function (ch) { return LOOK[ch] || ch; }).join('').split(/[^a-z]+/).indexOf(w) >= 0; });
    return priv || rude ? fallback : v;
  };
  if (OD.Kids) {
    var clean0 = OD.Kids.cleanName;
    OD.Kids.cleanName = function (text, fallback) {
      var r = clean0.call(this, text, fallback);
      if (r === fallback) return r;
      var k = Safe.kindName(r, fallback);
      if (k === fallback && OD.UI && OD.UI.toast) OD.UI.toast('plain', { t: 'Please pick a kind name (no numbers, e-mails or rude words).' }, 'warn');
      return k;
    };
    /* the grown-ups check: 5 answers in mixed order, a wait after 2 wrong ones */
    Safe.gateWrong = 0; Safe.gateUntil = 0; Safe.GATE_WAIT = 30000;
    OD.Kids.gate = function (why, then) {
      if (!OD.Kids.on()) return then();
      if (Date.now() < Safe.gateUntil) { if (OD.UI) OD.UI.toast('plain', { t: 'Please wait a little, then ask a grown-up.' }, 'warn'); return; }
      var a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4), ok = a * b, set = {}; set[ok] = true;
      var deltas = [a, -a, b, -b, 10, -10, 1, -1, a + b, -(a + b)].sort(function () { return Math.random() - 0.5; });
      for (var i = 0; i < deltas.length && Object.keys(set).length < 5; i++) if (ok + deltas[i] > 0) set[ok + deltas[i]] = true;
      var opts = Object.keys(set).map(Number).sort(function () { return Math.random() - 0.5; });
      var box = document.createElement('div'); box.id = 'parent-gate';
      box.innerHTML = '<div class="pg-box" role="dialog" aria-label="For grown-ups"><b>For grown-ups</b><p>' + OD.esc(why) + '</p><p class="pg-q">What is ' + a + ' × ' + b + '?</p>' +
        '<div class="pg-row">' + opts.map(function (n) { return '<button type="button" class="btn" data-pg="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="btn pg-cancel" data-pg="x">Cancel</button></div>';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) {
        var v = e.target.getAttribute && e.target.getAttribute('data-pg'); if (!v) return;
        box.parentNode.removeChild(box);
        if (v === String(ok)) { Safe.gateWrong = 0; then(); }
        else if (v !== 'x') {
          if (++Safe.gateWrong >= 2) { Safe.gateWrong = 0; Safe.gateUntil = Date.now() + Safe.GATE_WAIT; }
          if (OD.UI) OD.UI.toast('plain', { t: 'Ask a grown-up to help with this one.' }, 'warn');
        }
      });
    };
  }

  /* ---------- reading a save: clean in, clamp out; a save never switches Little Farmers off ---------- */
  var from0 = OD.Game.fromSaveData;
  OD.Game.fromSaveData = function (d) {
    var little = !!(OD.Audio && OD.Audio.settings && OD.Audio.settings.little);
    var s = from0.call(this, Safe.clean(d));
    if (little && OD.Audio && !OD.Audio.settings.little) OD.Audio.set('little', true);
    return Safe.clamp(s);
  };
  /* ---------- import: small files only, cleaned, and a dry run before any slot is written ---------- */
  var parse0 = OD.Save.parseImport;
  OD.Save.parseImport = function (text) {
    if (typeof text === 'string' && text.length > Safe.MAX_IMPORT) return { error: 'importTooBig' };
    var r = parse0.apply(this, arguments);
    if (!r || r.error) return r;
    try {
      var c = Safe.clean(r.data), keepAudio = JSON.parse(JSON.stringify(OD.Audio.settings));
      var st = OD.Game.fromSaveData(JSON.parse(JSON.stringify(c)));
      OD.Audio.setAll(keepAudio);
      var A = st && own(OD.Areas, st.area) ? OD.Areas[st.area] : null;
      if (!A || typeof A.get !== 'function' || !own(OD.WEATHER, st.weather) || !own(OD.WEATHER, st.forecast)) return { error: 'importBroken' };
      A.get(0, 0);
      c.coins = st.coins; c.day = st.day;                        // the stored file carries the clamped basics too
      return { data: c };
    } catch (e) { return { error: 'importBroken' }; }
  };

  /* ---------- shop and day guards ---------- */
  function amount(n) { n = Math.floor(+n); return isFinite(n) && n >= 1 && n <= 9999 ? n : 0; }
  ['buySeed', 'buyFood'].forEach(function (f) { var g0 = OD.Game[f]; if (g0) OD.Game[f] = function (id, n) { n = amount(n); if (!n || !own(f === 'buySeed' ? OD.CROPS : OD.FOODS, id)) return false; return g0.call(this, id, n); }; });
  ['buyFeed'].forEach(function (f) { var g0 = OD.Game[f]; if (g0) OD.Game[f] = function (n) { n = amount(n); if (!n) return false; return g0.call(this, n); }; });
  var take0 = OD.Inv.take;
  OD.Inv.take = function (o, crop, n) { n = Math.floor(+n); if (!isFinite(n) || n <= 0 || !o) return 0; return take0.call(this, o, crop, n); };
  var end0 = OD.Game.endDay;
  OD.Game.endDay = function () { if (OD.UI && OD.UI.fading) return false; return end0.apply(this, arguments); };
})(window.OD);
