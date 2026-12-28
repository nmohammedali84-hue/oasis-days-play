/* Oasis Days — the windows for saving (v1.2.5 "Easy & Safe"): the title screen (Continue,
 * New game, Load, Settings), the 3 save slots, delete / replace questions, export and import
 * of a save file, the "Saved ✓" sign and the "saving is not working" warning.
 * The saving itself is in save.js. */
(function (OD) {
  'use strict';
  var UI = OD.UI, Save = OD.Save;
  var T = UI.T, btn = UI.btn, title = UI.title;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------------- title screen ---------------- */
  UI.openTitle = function () {
    var G = OD.Game;
    G.mode = 'title';
    document.body.classList.add('at-title');
    UI.hideSpeech();
    UI.confirmBack = null;
    var lt = Save.latest(), any = Save.any();
    var info = lt ? '<div class="sub small">' + T('continueInfo', { day: lt.day, place: lt.place, coins: lt.coins }) + ' · ' + T('slotName', { n: lt.slot }) + '</div>' : '';
    UI.open('title',
      '<canvas id="title-logo" class="title-logo" width="560" height="150" aria-label="Oasis Days"></canvas>' +
      '<p class="sub">' + T('subtitle') + '</p>' +
      '<div class="col">' +
      (lt ? btn('continue', 'continueAs', 'primary', null, false, { name: lt.farmer }, OD.t('continueAs', { name: lt.farmer }) + ' · Day ' + lt.day + ' · ' + lt.place) + info : '') +
      btn('new', 'newGame', lt ? '' : 'primary') +
      btn('load', 'loadBtn', '', null, !any) +
      btn('sound', 'settings') + btn('look', 'lookBtn') + btn('help', 'howTo') +
      '</div>' + (Save.storageOk() ? '' : '<p class="sub small warnline">⚠ ' + T('storageWarn') + '</p>') +
      '<p class="sub small version">v' + OD.esc(OD.VERSION) + '</p>');
    if (OD.Art.drawLogo) OD.Art.drawLogo($('title-logo'));
  };

  /* ---------------- New game: two names, then straight into the first empty slot ---------------- */
  UI.openNewGame = function () {
    UI.confirmBack = null;
    UI.open('newgame', title('newGameTitle') +
      '<div class="talk">' + UI.portrait('player') + '<div class="name-form">' +
      '<label class="name-row"><span>' + T('farmerNameQ') + '</span><input type="text" id="farmer-name" maxlength="16" value="" placeholder="' + T('farmerNamePh') + '" autocomplete="off" spellcheck="false"></label>' +
      '<label class="name-row"><span>' + T('camelNameQ') + '</span><input type="text" id="camel-name" maxlength="16" value="' + OD.esc(OD.CONFIG.camelName) + '" autocomplete="off" spellcheck="false"></label>' +
      '</div></div><div class="row">' + btn('startnew', 'startFarm', 'primary') + btn('back', 'back') + '</div>');
    var f = $('farmer-name'); if (f) f.focus();
  };
  function readNames() {
    var f = $('farmer-name'), c = $('camel-name');
    return { farmer: (f ? f.value.trim().slice(0, 16) : '') || OD.CONFIG.farmerName, camel: (c ? c.value.trim().slice(0, 16) : '') || OD.CONFIG.camelName };
  }
  function startFarm(n, names, story) {
    var G = OD.Game;
    UI.close();
    G.slot = n;
    G.start(null);
    var s = G.state;
    s.farmerName = OD.Kids.cleanName(names.farmer, OD.CONFIG.farmerName); s.camel.name = OD.Kids.cleanName(names.camel, OD.CONFIG.camelName);
    s.camelNamed = true; s.storySeen = !story;
    Save.remember(n);
    if (story) UI.openStory(0, 'new'); else UI.finishStart('fresh');
  }
  UI.startFarm = startFarm;
  /* v1.5: New game starts at once — a fresh farm in a new save, the intro story, then play.
   * Older farms are kept (up to CONFIG.saveSlots); only when all are full you pick one to remove. */
  UI.newFarm = function () {
    var free = Save.firstEmpty(), names = { farmer: OD.CONFIG.farmerName, camel: OD.CONFIG.camelName };
    if (free) startFarm(free, names, true); else UI.openReplace(names);
  };
  /* all three slots are full: pick a farm to replace */
  UI.openReplace = function (names) {
    UI.newNames = names;
    var rows = '';
    Save.all().forEach(function (x, i) {
      var n = i + 1, txt = x && !x.broken ? OD.t('replaceInfo', { name: x.farmer, day: x.day, coins: x.coins }) : OD.t('slotBroken');
      rows += '<div class="slot-row" data-slot="' + n + '"><div class="slot-n">' + n + '</div><div class="slot-body"><div class="slot-name">' + T('slotName', { n: n }) + '</div><b>' + OD.esc(txt) + '</b>' +
        (x && !x.broken ? '<span class="small">' + OD.esc(x.place) + ' · ' + T('slotPlayed', { when: Save.whenText(x.savedAt) }) + '</span>' : '') +
        '</div><div class="slot-acts">' + btn('replacepick', 'replaceThis', 'danger', n) + '</div></div>';
    });
    UI.open('replace', title('replaceTitle') + '<div class="slot-list">' + rows + '</div><div class="row">' + btn('back', 'cancel', 'primary') + '</div>');
  };
  UI.openReplaceConfirm = function (n) {
    var x = Save.info(n), info = x && !x.broken ? OD.t('replaceInfo', { name: x.farmer, day: x.day, coins: x.coins }) : OD.t('slotBroken');
    UI.confirmKind = 'replacefarm'; UI.confirmSlot = n;
    UI.confirmBack = function () { UI.openReplace(UI.newNames); };
    UI.open('confirm', title('replaceThis') + '<p class="sub">' + T('confirmReplaceFarm', { info: info }) + '</p>' +
      '<div class="row">' + btn('confirmyes', 'yesReplaceFarm', 'danger', n) + btn('back', 'cancel', 'primary') + '</div>');
  };

  /* ---------------- the three save slots ---------------- */
  /* mode: 'new' (choose a slot for a new game), 'load', or 'import' (where the file goes) */
  UI.openSlots = function (mode) {
    UI.slotMode = mode;
    UI.confirmBack = null;
    var G = OD.Game, rows = '';
    // v1.5: Load lists only your farms, the most recently played first
    var list = Save.all().map(function (x, i) { return { x: x, n: i + 1 }; });
    if (mode === 'load') list = list.filter(function (o) { return o.x; }).sort(function (a, b) { return ((b.x.savedAt || 0) - (a.x.savedAt || 0)) || (a.n - b.n); });
    list.forEach(function (o) {
      var x = o.x, n = o.n, cur = G.mode === 'play' && G.slot === n, body, act;
      if (!x) body = '<span class="slot-empty">' + T('slotEmpty') + '</span>';
      else if (x.broken) body = '<span class="late">' + T('slotBroken') + '</span>';
      else body = '<b>' + OD.esc(Save.infoText(x)) + '</b><span class="small">' + T('slotPlayed', { when: Save.whenText(x.savedAt) }) +
        (x.camel ? ' · ' + OD.esc(x.camel) : '') + (cur ? ' · <b>' + T('slotCurrent') + '</b>' : '') + '</span>';
      if (mode === 'load') act = btn('slotload', 'loadBtn', 'primary', n, !x || x.broken) + (x ? btn('slotdel', 'deleteSlot', 'danger', n) : '');
      else act = btn('slotpick', x ? 'replaceSlot' : (mode === 'import' ? 'importHere' : 'useSlot'), x ? '' : 'primary', n);
      rows += '<div class="slot-row' + (x ? '' : ' empty') + '" data-slot="' + n + '"><div class="slot-n">' + n + '</div>' +
        '<div class="slot-body"><div class="slot-name">' + T('slotName', { n: n }) + '</div>' + body + '</div><div class="slot-acts">' + act + '</div></div>';
    });
    var head = { 'new': 'slotTitleNew', load: 'slotTitleLoad', 'import': 'slotTitleImport' }[mode];
    UI.open('slots', title(head) + (mode === 'new' && G.mode === 'play' ? '<p class="sub small">' + T('newGameSlotNote') + '</p>' : '') +
      '<div class="slot-list">' + rows + '</div><div class="row">' + btn('back', 'back') + '</div>');
  };
  /* "are you sure?" before deleting or replacing a slot */
  UI.openSlotConfirm = function (kind, n) {
    var x = Save.info(n), info = x && !x.broken ? Save.infoText(x) : OD.t('slotBroken');
    UI.confirmKind = kind; UI.confirmSlot = n;
    UI.confirmBack = function () { UI.openSlots(UI.slotMode); };
    UI.open('confirm', title(kind === 'delete' ? 'deleteSlot' : 'replaceSlot') +
      '<p class="sub">' + T(kind === 'delete' ? 'confirmDelete' : 'confirmReplace', { n: n, info: info }) + '</p>' +
      '<div class="row">' + btn('confirmyes', kind === 'delete' ? 'yesDelete' : 'yesReplace', 'danger', n) + btn('back', 'cancel', 'primary') + '</div>');
  };
  var openConfirmNew = UI.openConfirmNew;
  UI.openConfirmNew = function () { UI.confirmBack = null; UI.confirmKind = 'new'; openConfirmNew(); };

  /* start or load a slot */
  function useSlot(n) {
    var G = OD.Game;
    if (UI.slotMode === 'import') {
      if (!Save.importTo(n, UI.importData)) return;
      UI.importData = null;
      UI.toast('importOk', { n: n }, 'good');
      loadSlot(n);
      return;
    }
    UI.close();
    G.slot = n;
    G.start(null);
    UI.openStory(0, 'new');
  }
  function loadSlot(n) {
    var G = OD.Game, ls = G.loadSaved(n);
    if (!ls) { UI.toast('importBroken', null, 'warn'); return false; }
    G.slot = n;
    Save.remember(n);
    G.start(ls);
    if (!ls.storySeen) UI.openStory(0, 'continue');
    else if (!ls.camelNamed) UI.openNameCamel('continue');
    else UI.finishStart('continue');
    return true;
  }
  UI.loadSlot = loadSlot;

  /* ---------------- export / import ---------------- */
  UI.importText = function (text) {
    var r = Save.parseImport(text);
    if (r.error) {
      OD.Audio.play('nope');
      UI.open('importfail', title('importFailTitle') + '<p class="sub">' + T(r.error) + '</p><div class="row">' + btn('back', 'back', 'primary') + '</div>');
      return r;
    }
    UI.importData = r.data;
    var free = Save.firstEmpty();                    // v1.5: an imported farm becomes a new farm in the list
    if (free && Save.importTo(free, r.data)) { UI.importData = null; UI.toast('importOk', { n: free }, 'good'); loadSlot(free); return r; }
    UI.openSlots('import');
    return r;
  };

  /* ---------------- "Saved ✓" sign and the storage warning ---------------- */
  UI.savedBlink = function () {
    var el = $('autosave');
    if (!el) return;
    el.textContent = OD.t('savedTick');
    el.classList.add('show');
    clearTimeout(UI.savedTimer);
    UI.savedTimer = setTimeout(function () { el.classList.remove('show'); }, 1400);
  };
  UI.showSaveWarning = function () {
    var w = $('save-warn');
    if (!w) return;
    $('save-warn-text').textContent = OD.t('storageWarn');
    w.classList.add('show');
  };
  UI.hideSaveWarning = function () { var w = $('save-warn'); if (w) w.classList.remove('show'); };

  UI.initSave = function () {
    var f = $('import-file');
    f.addEventListener('change', function () {
      var file = f.files && f.files[0];
      if (!file) return;
      if (file.size > 3000000) { UI.importText('x'.repeat(3000001)); return; }
      var rd = new FileReader();
      rd.onload = function () { UI.importText(String(rd.result || '')); };
      rd.onerror = function () { UI.importText(''); };
      rd.readAsText(file);
    });
    $('save-warn-export').addEventListener('click', function () {
      OD.Kids.gate('Save a copy of the farm as a file?', function () { var ok = Save.download(); UI.toast(ok ? 'exported' : 'nothingToExport', null, ok ? 'good' : 'warn'); });
    });
    $('save-warn-close').addEventListener('click', UI.hideSaveWarning);
    if (!Save.storageOk()) Save.warn();
  };

  /* ---------------- buttons (called first from UI.onModalClick) ---------------- */
  UI.onModalClickSave = function (a, arg) {
    var G = OD.Game, n = +arg;
    switch (a) {
      case 'continue': var lt = Save.latest(); if (lt) loadSlot(lt.slot); return true;
      case 'new': UI.newFarm(); return true;            // v1.5: no questions — a fresh farm at once
      case 'newgame': case 'newyes':      // from the menu: the current farm is saved first and kept in Load
        if (G.mode === 'play' && Save.safe()) Save.write('switch');
        UI.newFarm(); return true;
      case 'startnew':
        var names = readNames(), free = Save.firstEmpty();
        if (free) startFarm(free, names, true); else UI.openReplace(names);
        return true;
      case 'replacepick': OD.Kids.gate('Replace farm ' + n + '?', function () { Save.deleteSlot(n); startFarm(n, UI.newNames || { farmer: OD.CONFIG.farmerName, camel: OD.CONFIG.camelName }, true); }); return true;   // the one question when all farms are full
      case 'load': UI.openSlots('load'); return true;
      case 'slotload': loadSlot(n); return true;
      case 'slotdel': OD.Kids.gate('Delete farm ' + n + '?', function () { UI.openSlotConfirm('delete', n); }); return true;
      case 'slotpick': if (Save.info(n)) UI.openSlotConfirm('replace', n); else useSlot(n); return true;
      case 'confirmyes':
        if (UI.confirmKind === 'delete') { Save.deleteSlot(n); UI.toast('slotDeleted', { n: n }, 'good'); UI.openSlots('load'); }
        else if (UI.confirmKind === 'replacefarm') OD.Kids.gate('Replace farm ' + n + '?', function () { UI.confirmBack = null; Save.deleteSlot(n); startFarm(n, UI.newNames || { farmer: OD.CONFIG.farmerName, camel: OD.CONFIG.camelName }); });
        else useSlot(n);
        return true;
      case 'savenow':
        var ok = Save.write('manual'), m = $('save-msg');
        if (m) { m.textContent = ok ? OD.t('savedTick') : OD.t('storageWarnTitle'); m.className = 'save-msg show' + (ok ? '' : ' bad'); }
        if (ok) UI.toast('savedTick', null, 'good');
        return true;
      case 'export': OD.Kids.gate('Save a copy of the farm as a file?', function () { var okx = Save.download(); UI.toast(okx ? 'exported' : 'nothingToExport', null, okx ? 'good' : 'warn'); }); return true;
      case 'import': OD.Kids.gate('Load a farm from a file?', function () { var f = $('import-file'); f.value = ''; f.click(); }); return true;
      case 'title':                       // Main menu: save first
        if (G.mode === 'play' && Save.safe()) Save.write('menu');
        UI.close(); UI.openTitle(); return true;
    }
    return false;
  };
})(window.OD);
