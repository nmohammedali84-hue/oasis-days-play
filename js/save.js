/* Oasis Days — saving (v1.2.5 "Easy & Safe"): three save slots, autosave, Continue,
 * export / import of a save file, and a friendly warning when the browser cannot save.
 *
 *  Slot 1 uses the same storage key as every older version ("oasisDays.save.v1"), so old
 *  saves simply appear in slot 1. Slots 2 and 3 add ".slot2" / ".slot3". The slot played
 *  last is remembered in "oasisDays.save.v1.last".
 *
 *  Autosave: every CONFIG.autosaveSeconds of play, after every trip between places, after
 *  every sale / order / purchase / mission, and when the page is hidden or closed. A save is
 *  never written in the middle of a story, a chapter scene or the falaj celebration — it
 *  waits until that is over. */
(function (OD) {
  'use strict';
  var C = OD.CONFIG;
  var Save = OD.Save = { pending: null, timer: 0, lastOk: true, writes: 0, lastReason: null, warnShown: false };
  function G() { return OD.Game; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- storage, never throwing (storage can be blocked or full) ---------- */
  Save.key = function (n) { return G().saveKey + (n > 1 ? '.slot' + n : ''); };
  Save.lastKey = function () { return G().saveKey + '.last'; };
  Save.get = function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } };
  Save.set = function (k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  Save.remove = function (k) { try { window.localStorage.removeItem(k); } catch (e) { /* ignore */ } };
  Save.storageOk = function () {
    var k = G().saveKey + '.probe';
    if (!Save.set(k, '1')) return false;
    Save.remove(k);
    return true;
  };

  /* ---------- what each slot holds (for the menus) ---------- */
  Save.info = function (n) {
    var raw = Save.get(Save.key(n));
    if (!raw) return null;
    try {
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object' || !(d.version >= 1)) return { slot: n, broken: true };
      var area = d.version >= 5 && OD.PLACES[d.area] ? d.area : 'farm';
      return { slot: n, day: Math.max(1, d.day | 0), area: area, place: OD.PLACES[area].name, coins: Math.max(0, d.coins | 0),
        savedAt: +d.savedAt || 0, minute: d.version >= 5 && typeof d.minute === 'number' ? d.minute : C.dayStartMinute,
        camel: d.camel && typeof d.camel.name === 'string' ? d.camel.name : '', version: d.version,
        farmer: typeof d.farmerName === 'string' && d.farmerName.trim() ? d.farmerName.trim().slice(0, 16) : OD.CONFIG.farmerName };
    } catch (e) { return { slot: n, broken: true }; }
  };
  Save.all = function () { var a = []; for (var i = 1; i <= C.saveSlots; i++) a.push(Save.info(i)); return a; };
  Save.any = function () { return Save.all().some(function (x) { return x && !x.broken; }); };
  Save.firstEmpty = function () { var a = Save.all(); for (var i = 0; i < a.length; i++) if (!a[i]) return i + 1; return null; };
  /* the latest save: the slot played last, or else the newest one */
  Save.latest = function () {
    var last = +Save.get(Save.lastKey()) || 0, best = null;
    Save.all().forEach(function (x) {
      if (!x || x.broken) return;
      if (x.slot === last) { best = x; last = -1; return; }
      if (last !== -1 && (!best || x.savedAt > best.savedAt)) best = x;
    });
    return best;
  };
  Save.whenText = function (t) {
    if (!t) return 'some time ago';
    var d = new Date(t), now = new Date(), hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (d.toDateString() === now.toDateString()) return 'today ' + hm;
    var y = new Date(now.getTime() - 864e5);
    if (d.toDateString() === y.toDateString()) return 'yesterday ' + hm;
    return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getFullYear() + ', ' + hm;
  };
  Save.infoText = function (x) { return x ? OD.t('slotInfo', { name: x.farmer, day: x.day, place: x.place, coins: x.coins }) : ''; };

  /* ---------- writing ---------- */
  /* everything about the game right now: the state plus where you and the camel stand */
  Save.data = function () {
    var g = G(), d = JSON.parse(JSON.stringify(g.state));
    d.version = OD.SAVE_VERSION;
    d.settings = JSON.parse(JSON.stringify(OD.Audio.settings));
    d.savedAt = Date.now();
    d.slot = g.slot;
    if (g.player) d.pos = { x: Math.round(g.player.x * 10) / 10, y: Math.round(g.player.y * 10) / 10, facing: g.player.facing };
    if (d.camel) d.camel.coming = null;     // a whistle in progress is not kept
    delete d.resume; delete d.upgradedFrom;
    return d;
  };
  Save.write = function (reason) {
    var g = G();
    if (!g.state) return false;
    var raw;
    try { raw = JSON.stringify(Save.data()); } catch (e) { return false; }
    var ok = Save.set(Save.key(g.slot), raw);
    if (ok) Save.set(Save.lastKey(), String(g.slot));
    Save.lastOk = ok; Save.writes++; Save.lastReason = reason || 'save'; Save.lastAt = Date.now();
    Save.log = (Save.log || []).concat(Save.lastReason).slice(-20);     // recent reasons (for the self-test)
    if (ok) { Save.warnShown = false; if (OD.UI.savedBlink && reason !== 'sleep') OD.UI.savedBlink(); }
    else Save.warn();
    return ok;
  };
  /* is this a good moment to save? (not during a story, a scene, a fade or the celebration) */
  Save.safe = function () {
    var g = G(), s = g.state, m = OD.UI.modal;
    if (!s || g.mode !== 'play' || g.cutscene || OD.UI.fading || (OD.Oasis && OD.Oasis.flowAnim)) return false;
    if (!s.storySeen || !s.camelNamed) return false;
    if (m === 'story' || m === 'scene' || m === 'name' || m === 'title' || OD.UI.scene) return false;
    return true;
  };
  /* ask for a save; it is written as soon as it is safe */
  Save.request = function (reason) { Save.pending = reason || 'auto'; };
  Save.update = function (dt) {
    var g = G();
    if (!g.state || g.mode !== 'play') return;
    if (g.canMove()) {
      Save.timer += dt;
      if (Save.timer >= C.autosaveSeconds) { Save.timer = 0; Save.request('timer'); }
    }
    if (Save.pending && Save.safe()) { var r = Save.pending; Save.pending = null; Save.write(r); }
  };
  /* the page is being hidden or closed: save straight away (if it is a good moment) */
  Save.onHide = function (why) { if (Save.safe()) return Save.write(why || 'hide'); return false; };
  Save.bindPage = function () {
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') Save.onHide('hidden'); });
    window.addEventListener('pagehide', function () { Save.onHide('pagehide'); });
  };

  /* ---------- slots ---------- */
  Save.remember = function (n) { Save.set(Save.lastKey(), String(n)); };
  Save.deleteSlot = function (n) {
    Save.remove(Save.key(n));
    if ((+Save.get(Save.lastKey()) || 0) === n) Save.remove(Save.lastKey());
  };

  /* ---------- export / import ---------- */
  Save.fileName = function () { var t = new Date(); return 'oasis-days-save-' + t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()) + '.json'; };
  /* the file's text: the game being played, or (at the title screen) the latest save */
  Save.exportText = function () {
    var g = G(), d = null;
    if (g.state && g.mode === 'play') d = Save.data();
    else {
      var lt = Save.latest();
      if (lt) try { d = JSON.parse(Save.get(Save.key(lt.slot))); } catch (e) { d = null; }
    }
    if (!d) return null;
    return JSON.stringify({ game: 'Oasis Days', kind: 'oasis-days-save', format: 1, exported: new Date().toISOString(), save: d });
  };
  Save.download = function () {
    var txt = Save.exportText();
    if (!txt) return false;
    Save.lastExport = { name: Save.fileName(), text: txt };
    try {
      var blob = new Blob([txt], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = Save.lastExport.name; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
      return true;
    } catch (e) { return false; }
  };
  /* check a file before using it: { data } or { error: text key }. Never throws. */
  Save.parseImport = function (text) {
    try {
      if (typeof text !== 'string' || !text.trim()) return { error: 'importEmpty' };
      if (text.length > 3000000) return { error: 'importTooBig' };
      var obj;
      try { obj = JSON.parse(text); } catch (e) { return { error: 'importNotSave' }; }
      var d = obj && typeof obj === 'object' && obj.kind === 'oasis-days-save' ? obj.save : obj;
      if (!d || typeof d !== 'object' || Array.isArray(d)) return { error: 'importNotSave' };
      if (typeof d.version !== 'number' || d.version < 1) return { error: 'importNotSave' };
      if (d.version > OD.SAVE_VERSION) return { error: 'importNewer' };
      if (typeof d.day !== 'number' || typeof d.coins !== 'number') return { error: 'importNotSave' };
      var keepAudio = JSON.parse(JSON.stringify(OD.Audio.settings)), st = null;
      try { st = G().fromSaveData(JSON.parse(JSON.stringify(d))); } catch (e) { st = null; }
      OD.Audio.setAll(keepAudio);                 // checking a file must not change the sound
      if (!st) return { error: 'importBroken' };
      return { data: d };
    } catch (e) { return { error: 'importBroken' }; }
  };
  Save.importTo = function (n, d) {
    if (!Save.set(Save.key(n), JSON.stringify(d))) { Save.warn(); return false; }
    Save.remember(n);
    return true;
  };

  /* ---------- the "saving is not working" warning ---------- */
  Save.warn = function () {
    if (Save.warnShown) return;
    Save.warnShown = true;
    if (OD.UI.showSaveWarning) OD.UI.showSaveWarning();
  };
})(window.OD);
