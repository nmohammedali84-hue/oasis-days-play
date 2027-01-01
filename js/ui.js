/* Oasis Days — the screen around the game: HUD (time, weather, coins, energy, water, bag),
 * hotbar, toasts, first-day tips, Uncle Saeed's morning speech, place names on arrival,
 * and the general menus: title, story, camel naming, how to play, pause, map, sound,
 * restoration, tent and talks. Shops, storehouse, camel, house, task board and tool box
 * are in ui-places.js. Menus pause the clock. */
(function (OD) {
  'use strict';
  var C = OD.CONFIG, Inv = OD.Inv;
  var $ = function (id) { return document.getElementById(id); };

  var UI = OD.UI = { modal: null, shopTab: 'orders', houseTab: 'advice', fading: false, helpPage: 0, helpFrom: 'title', storyPage: 0, storyFrom: 'new', qty: 1 };
  var el = UI.el = {};
  var last = {};

  UI.init = function () {
    ['hud-day', 'hud-clock', 'hud-sun', 'hud-coins', 'energy-fill', 'energy-num', 'water-fill', 'water-num',
      'hotbar', 'item-label', 'hint', 'toasts', 'modal', 'modal-box', 'fade', 'hud-coin-icon', 'tip', 'tip-text',
      'speech', 'speech-face', 'speech-name', 'speech-text', 'banner', 'hud-weather', 'hud-forecast', 'hud-bag',
      'hud-level', 'xp-fill', 'hud-xp', 'hud-name'].forEach(function (id) { el[id] = $(id); });
    UI.initTracker();
    el['hud-coin-icon'].appendChild(OD.Art.iconCanvas('coin'));
    el.wToday = OD.Art.weatherCanvas('sunny'); el.wTomorrow = OD.Art.weatherCanvas('sunny');
    el['hud-weather'].appendChild(el.wToday); el['hud-forecast'].appendChild(el.wTomorrow);
    document.querySelectorAll('[data-t]').forEach(function (n) { n.innerHTML = OD.html(n.getAttribute('data-t')); });
    buildHotbar();
    // a click / tap on the dark area outside the window closes it (it must start there too,
    // so dragging a slider out of the window does not close anything)
    var downOutside = false;
    el.modal.addEventListener('pointerdown', function (e) { downOutside = e.target === el.modal; });
    el.modal.addEventListener('click', function (e) {
      if (e.target === el.modal) { if (downOutside && !(UI.keepOpen && UI.keepOpen())) UI.dismiss(false); downOutside = false; return; }
      UI.onModalClick(e);
    });
    el.modal.addEventListener('input', onModalInput);
    el.modal.addEventListener('change', onModalInput);
    $('btn-menu').addEventListener('click', function () { if (OD.Game.mode === 'play' && !UI.isOpen()) { OD.Audio.play('click'); UI.openPause(); } });
    $('btn-map').addEventListener('click', function () { if (OD.Game.mode === 'play' && !UI.isOpen()) UI.openMap(); });
    $('tip-close').addEventListener('click', function () { if (OD.Game.state) OD.Game.state.tipsOff = true; });
    $('speech-close').addEventListener('click', function () { UI.hideSpeech(); });
  };

  /* ---------------- HUD ---------------- */
  function setText(id, v) { if (last[id] !== v) { last[id] = v; el[id].textContent = v; } }
  function setHTML(id, v) { if (last[id] !== v) { last[id] = v; el[id].innerHTML = v; } }
  function setWidth(id, v) { if (last[id] !== v) { last[id] = v; el[id].style.width = v; } }

  UI.clockText = function (minute) {
    var m = Math.floor(minute / 10) * 10, h = Math.floor(m / 60) % 24, mm = m % 60;
    return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm;
  };

  var tipSeen = { id: null };
  UI.TIP_MS = 6000;
  UI.updateHud = function (game) {
    var s = game.state;
    if (!s) return;
    setText('hud-day', OD.Season ? OD.Season.label(s) : OD.t('day') + ' ' + s.day);      // "Winter, day 3"
    el['hud-day'].title = OD.t('day') + ' ' + s.day;
    setText('hud-clock', UI.clockText(s.minute));
    // the sun from 05:30 to 19:00, the moon at night (the weather icon is separate)
    // under a grey sky (overcast, rain, storm) the sun is hidden behind the clouds
    var hr = (s.minute % 1440) / 60, night = !(hr >= OD.SUN_HOURS.rise && hr < OD.SUN_HOURS.set);
    var hidden = !night && OD.Weather.cover && OD.Weather.cover(s.weather) >= 0.85;
    setText('hud-sun', night ? '☾' : (hidden ? '☁' : '☀'));
    var setting = !night && !hidden && OD.Golden && OD.Golden.hour && OD.Golden.hour(s.minute) > 0;   // v2.2 the golden hour
    el['hud-sun'].className = night ? 'moon' : (hidden ? 'cloudy' : (setting ? 'sun setting' : 'sun'));
    el['hud-sun'].title = night ? 'Night' : (hidden ? 'Day (the sun is behind the clouds)' : (setting ? 'Golden hour (the sun is setting)' : 'Day'));
    if (last.w !== s.weather + night) { last.w = s.weather + night; OD.Art.weatherIcon(el.wToday.getContext('2d'), s.weather, night); el['hud-weather'].title = OD.WEATHER[s.weather].name; }
    if (last.f !== s.forecast) { last.f = s.forecast; OD.Art.weatherIcon(el.wTomorrow.getContext('2d'), s.forecast); el['hud-forecast'].title = OD.t('forecastTomorrow', { w: OD.WEATHER[s.forecast].name }); }
    setText('hud-coins', String(s.coins));
    var emax = OD.Game.energyMax();
    setWidth('energy-fill', (100 * s.energy / emax).toFixed(1) + '%');
    setText('energy-num', Math.ceil(s.energy) + '/' + emax);
    var lv = OD.Level.level(s), nx = OD.Level.next(s), base = OD.Level.info(lv).xp;
    setText('hud-level', OD.t('level', { n: lv }));
    setText('hud-name', s.farmerName || C.farmerName);
    setWidth('xp-fill', (nx ? 100 * (s.xp - base) / (nx - base) : 100).toFixed(1) + '%');
    setText('hud-xp', nx ? OD.t('xpLabel', { xp: s.xp, next: nx }) : OD.t('xpMax', { xp: s.xp }));
    UI.updateTracker(game);
    el['energy-fill'].classList.toggle('low', s.energy < 20);
    var cap = OD.Game.capacity();
    setWidth('water-fill', (100 * s.water / cap).toFixed(1) + '%');
    setText('water-num', s.water + '/' + cap);
    var bagText = OD.t('bagLabel') + ' ' + Inv.total(s.bag) + '/' + Inv.bagCap(s);
    if (Inv.camelHere(s)) bagText += ' · ' + s.camel.name + ' ' + Inv.total(s.camel.bags) + '/' + Inv.camelCap(s);
    setText('hud-bag', bagText);
    var open = UI.isOpen() || game.mode !== 'play' || game.cutscene;
    var hint = OD.Game.contextAction();
    var key = OD.isTouch ? 'USE' : 'Space';
    setHTML('hint', hint && !open ? '<b class="key">' + key + '</b> ' + OD.html(hint) : '');
    el.hint.classList.toggle('show', !!hint && !open);
    var tip = open ? null : OD.Tutorial.tip(game);
    // v2.2: a tip steps aside after 6 seconds or once the farmer moves / acts; a NEW tip shows again
    if (tip) {
      var tipId = tip.key + JSON.stringify(tip.vars || {}), p = game.player, now = performance.now();
      if (tipId !== tipSeen.id) tipSeen = { id: tipId, t: now, x: p ? p.x : 0, y: p ? p.y : 0, uses: OD.Game.useCount || 0 };
      var acted = (p && Math.abs(p.x - tipSeen.x) + Math.abs(p.y - tipSeen.y) > 12) || (OD.Game.useCount || 0) > tipSeen.uses;
      if (acted || now - tipSeen.t > UI.TIP_MS) tip = null;
    }
    setHTML('tip-text', tip ? '<b>' + OD.html('tip') + ':</b> ' + OD.html(tip.key, tip.vars) : '');
    el.tip.classList.toggle('show', !!tip);
    el.speech.classList.toggle('hidden-by-menu', open);
  };

  /* ---------------- hotbar ---------------- */
  function buildHotbar() {
    el.hotbar.innerHTML = '';
    OD.HOTBAR.forEach(function (slot, i) {
      var b = document.createElement('button');
      b.className = 'slot ' + slot.kind; b.type = 'button'; b.setAttribute('data-slot', i);
      b.innerHTML = '<span class="num">' + (i < 10 ? (i + 1) % 10 : '') + '</span><span class="count"></span>';
      var ic = slot.kind === 'manure' ? manureIcon() : OD.Art.iconCanvas(slot.id, { seed: slot.kind === 'seed' });
      b.insertBefore(ic, b.firstChild);
      b.title = OD.itemName(slot);
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (OD.Game.mode === 'play' && !UI.isOpen()) OD.Game.select(i);
      });
      el.hotbar.appendChild(b);
    });
  }
  function manureIcon() {
    var c = document.createElement('canvas'); c.width = 16; c.height = 16; c.className = 'icon';
    var x = c.getContext('2d');
    OD.Art.rect(x, 2, 9, 12, 5, '#5e3f24'); OD.Art.rect(x, 4, 6, 8, 4, '#6e4a2c'); OD.Art.rect(x, 6, 4, 4, 2, '#7d5a38');
    OD.Art.rect(x, 1, 13, 14, 2, '#8a6a44');
    return c;
  }
  UI.refreshHotbar = function () {
    var s = OD.Game.state;
    if (!s) return;
    var slots = el.hotbar.children;
    OD.HOTBAR.forEach(function (slot, i) {
      var b = slots[i];
      b.classList.toggle('sel', i === s.selected);
      var cnt = b.querySelector('.count'), n = null;
      if (slot.kind === 'seed') {
        n = s.seeds[slot.id];
        // v1.5: the one seed slot shows the seed you chose (press its number again to switch)
        var sc = b.querySelector('canvas');
        // v1.8.2: redrawn once the sprite sheets are loaded (the seed packet pictures come from them)
        var ck = slot.id + (OD.Sprites && OD.Sprites.ready ? '+' : '');
        if (sc && sc.getAttribute('data-crop') !== ck) { var sx = sc.getContext('2d'); sx.clearRect(0, 0, sc.width, sc.height); OD.Art.icon(sx, slot.id, { seed: true }); sc.setAttribute('data-crop', ck); b.title = OD.t('seedPouch') + ': ' + OD.itemName(slot); }
        b.classList.toggle('offseason', !!OD.Season && !OD.Season.inSeason(slot.id) && !(OD.Shade && OD.Shade.extra(s, slot.id, OD.Season.id(s))));
      }
      if (slot.kind === 'food') n = s.food[slot.id];
      if (slot.kind === 'manure') n = s.manure;
      if (slot.kind === 'compost') n = s.compost || 0;      // v4.2
      if (slot.kind === 'scarecrow') n = s.ranch && s.ranch.items ? s.ranch.items.scarecrow || 0 : 0;     // v1.8.1
      cnt.textContent = n === null ? '' : n;
      b.classList.toggle('empty', n !== null && n <= 0);
      if (slot.id === 'can') {
        var big = s.tools.can > 0, c = b.querySelector('canvas');
        if (c.getAttribute('data-big') !== String(big)) { OD.Art.icon(c.getContext('2d'), 'can', { big: big }); c.setAttribute('data-big', String(big)); }
      }
    });
    var cur = OD.HOTBAR[s.selected];
    var label = cur.kind === 'seed' ? OD.esc(OD.t('seedPick', { seed: OD.itemName(cur), n: s.seeds[cur.id] || 0 })) +
      (OD.Season && !OD.Season.inSeason(cur.id) && OD.Shade && OD.Shade.extra(s, cur.id, OD.Season.id(s)) ? ' · ' + OD.esc(OD.t('shadeOnly')) :
      OD.Season && !OD.Season.inSeason(cur.id) ? ' · <span class="late">' + OD.esc(OD.t('waitingSeason', { list: OD.Season.listFor(cur.id) })) + '</span>' : '') : OD.esc(OD.itemName(cur));
    if (label !== last.itemLabel) {
      last.itemLabel = label;
      el['item-label'].innerHTML = label;
      el['item-label'].classList.add('show');
      clearTimeout(UI.labelTimer);
      UI.labelTimer = setTimeout(function () { el['item-label'].classList.remove('show'); }, 2200);
    }
  };

  /* ---------------- toasts, speech, place names ---------------- */
  UI.toast = function (key, vars, kind) {
    var d = document.createElement('div'), v = vars || {};
    if (OD.Game.state && v.camel === undefined) v = Object.assign({ camel: OD.Game.state.camel.name }, v);
    d.className = 'toast ' + (kind || '');
    d.innerHTML = OD.html(key, v);
    el.toasts.appendChild(d);
    if (kind === 'warn') OD.Audio.play('nope');
    while (el.toasts.children.length > 4) el.toasts.removeChild(el.toasts.firstChild);
    setTimeout(function () { d.classList.add('out'); }, 2600);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 3100);
  };
  UI.speak = function (who, text) {
    var p = OD.PEOPLE[who];
    el['speech-face'].innerHTML = '';
    el['speech-face'].appendChild(OD.Art.portraitCanvas(who));
    el['speech-name'].textContent = p.name;
    el['speech-text'].textContent = text;
    el.speech.classList.add('show');
    UI.speechMore();                                          // v2.3: a "more" mark when the talk is longer than the box
    UI.speechText = text;
    clearTimeout(UI.speechTimer);
    UI.speechTimer = setTimeout(UI.hideSpeech, 22000);
  };
  UI.speechMore = function () {
    var b = el.speech.querySelector('.speech-body'); if (!b) return;
    var more = b.scrollHeight - b.scrollTop - b.clientHeight > 4;
    el.speech.classList.toggle('more', more);
    if (!b.moreBound) { b.moreBound = true; b.addEventListener('scroll', UI.speechMore); }
  };
  UI.hideSpeech = function () { el.speech.classList.remove('show'); };
  UI.banner = function (name) {
    el.banner.textContent = name;
    el.banner.classList.add('show');
    UI.bannerText = name;
    clearTimeout(UI.bannerTimer);
    UI.bannerTimer = setTimeout(function () { el.banner.classList.remove('show'); }, 2000);
  };

  /* ---------------- modal helpers (shared with ui-places.js) ---------------- */
  UI.isOpen = function () { return UI.modal !== null; };
  /* every window except the title screen gets a close button (×) in its top-right corner */
  var X_BUTTON = '<button type="button" class="x-close" data-ui="x" aria-label="Close" title="Close (Esc)">×</button>';
  var lastWin = null;
  UI.open = function (name, html) {
    UI.modal = name;
    OD.Input.clear();
    var fresh = lastWin !== name || name === 'help' || name === 'story'; lastWin = name;   // v4.6.1: a new window, or a new page of the help or the story
    el.modal.setAttribute('data-win', name);
    document.body.classList.toggle('win-big', name !== 'pt');      // the games with a moving picture keep their own size on a phone
    el['modal-box'].className = 'panel modal-' + name;
    el['modal-box'].innerHTML = (name === 'title' ? '' : X_BUTTON) + html;
    el.modal.classList.add('show');
    if (fresh) el.modal.scrollTop = 0;       // v4.6.1: a tall window on a phone starts at its top; redrawing the same window keeps its place
    paintCanvases();
    var first = el['modal-box'].querySelector('input[type=text]') || el['modal-box'].querySelector('button.primary:not([disabled])') || el['modal-box'].querySelector('button:not([disabled]):not(.x-close)');
    if (first) first.focus({ preventScroll: true });
  };
  var open = UI.open;
  function paintCanvases() {
    el['modal-box'].querySelectorAll('canvas[data-icon]').forEach(function (c) {
      OD.Art.icon(c.getContext('2d'), c.getAttribute('data-icon'), { seed: !!c.getAttribute('data-seed'), big: !!c.getAttribute('data-big') });
    });
    el['modal-box'].querySelectorAll('canvas[data-portrait]').forEach(function (c) {
      var w = c.getAttribute('data-portrait');
      if (w === 'camel') OD.Art.camelPortrait(c.getContext('2d')); else OD.Art.portrait(c.getContext('2d'), w);
    });
    el['modal-box'].querySelectorAll('canvas[data-weather]').forEach(function (c) { OD.Art.weatherIcon(c.getContext('2d'), c.getAttribute('data-weather')); });
  }
  UI.close = function () {
    UI.modal = null;
    lastWin = null; document.body.classList.remove('win-big');
    el.modal.classList.remove('show');
    el['modal-box'].innerHTML = '';
    OD.Input.clear();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  };
  UI.backToMenu = function () { if (OD.Game.mode === 'title') UI.openTitle(); else UI.openPause(); };
  /* a "Back" button: one step back (to the menu it came from) */
  UI.back = function () {
    var m = UI.modal;
    if (m === 'title' || m === 'name') return;
    if (m === 'story') { UI.storyDone(); return; }
    if (m === 'help') { leaveHelp(); return; }
    if (m === 'talk') { UI.talkOk(); return; }
    if (m === 'scene') { UI.sceneNext(); return; }
    if (m === 'confirm') { if (UI.confirmBack) UI.confirmBack(); else UI.backToMenu(); return; }
    if (m === 'slots' && UI.slotsBack) { UI.slotsBack(); return; }
    if (m === 'sound' || m === 'settings' || m === 'restore' || m === 'slots' || m === 'importfail' || m === 'newgame' || m === 'replace') { UI.backToMenu(); return; }
    UI.close();
  };
  /* the × button, Esc, or a click / tap outside the window: close it and go straight back to
   * the game, exactly where you were. Start-up windows (story, naming, first How to play)
   * finish the start instead; at the title screen you return to the title. A confirm
   * question only closes with its × (as "Cancel"), never with Esc or a click outside. */
  UI.dismiss = function (fromX) {
    var m = UI.modal, G = OD.Game;
    if (!m || m === 'title') return false;
    if (m === 'confirm') { if (fromX) UI.back(); return !!fromX; }
    if (m === 'story') { if (UI.storyFrom === 'replay') UI.close(); else UI.storyDone(); return true; }
    if (m === 'name') { if (UI.nameFrom === 'rename') UI.close(); else UI.nameDone(); return true; }
    if (m === 'help' && UI.helpFrom !== 'pause') { leaveHelp(); return true; }
    if (m === 'scene') { UI.scene = null; UI.close(); return true; }
    if (m === 'talk') { UI.talkThen = null; UI.close(); return true; }
    if (G.mode === 'title') { UI.openTitle(); return true; }
    UI.close();
    return true;
  };
  function withCamel(v) { var s = OD.Game.state; return Object.assign({ camel: s ? s.camel.name : C.camelName }, v || {}); }
  var T = UI.T = function (key, vars) { return OD.html(key, withCamel(vars)); };
  var btn = UI.btn = function (action, key, cls, arg, disabled, vars, label) {
    return '<button type="button" class="btn ' + (cls || '') + '" data-ui="' + action + '"' + (arg !== undefined && arg !== null ? ' data-arg="' + arg + '"' : '') + (disabled ? ' disabled' : '') + '>' + (label !== undefined ? OD.esc(label) : T(key, vars)) + '</button>';
  };
  var title = UI.title = function (key, vars) { return '<h2>' + T(key, vars) + '</h2>'; };
  var icon = UI.icon = function (id, seed) { return '<canvas class="icon" data-icon="' + id + '"' + (seed ? ' data-seed="1"' : '') + ' width="16" height="16"></canvas>'; };
  var portrait = UI.portrait = function (who) { return '<canvas class="portrait" data-portrait="' + who + '" width="64" height="64"></canvas>'; };
  var bar = UI.bar = function (frac, cls) { return '<div class="pbar ' + (cls || '') + '"><div style="width:' + Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%"></div></div>'; };
  UI.priceTag = function (n) { return '<span class="price"><canvas class="icon tiny" data-icon="coin" width="16" height="16"></canvas>' + n + '</span>'; };
  UI.qtyBar = function () {
    return '<div class="qty"><span>' + T('qty') + ':</span>' + [1, 5, 'all'].map(function (q) {
      return '<button type="button" class="tab' + (UI.qty === q ? ' on' : '') + '" data-ui="qty" data-arg="' + q + '">' + (q === 'all' ? T('qtyAll') : '×' + q) + '</button>';
    }).join('') + '</div>';
  };
  UI.qtyN = function (max) { return UI.qty === 'all' ? Math.max(0, max) : Math.min(UI.qty, Math.max(0, max)); };

  /* ---------------- title, story, naming ---------------- */
  UI.openTitle = function () {
    OD.Game.mode = 'title';
    document.body.classList.add('at-title');
    UI.hideSpeech();
    var saved = OD.Game.loadSaved();
    var info = saved ? '<div class="sub small">' + T('continueInfo', { day: saved.day, coins: saved.coins }) + '</div>' : '';
    open('title',
      '<h1 class="game-title">' + T('title') + '</h1>' +
      '<p class="sub">' + T('subtitle') + '</p>' +
      '<div class="col">' +
      (saved ? btn('continue', 'continueGame', 'primary') + info : '') +
      btn('new', 'newGame', saved ? '' : 'primary') +
      btn('help', 'howTo') + btn('sound', 'sound') +
      '</div><p class="sub small version">v' + OD.VERSION + '</p>');
  };
  /* from: 'new' | 'continue' (a save made before v1.1) | 'replay' (menu, progress unchanged) */
  UI.openStory = function (page, from) {
    if (from) UI.storyFrom = from;
    UI.storyPage = page || 0;
    var n = OD.STORY.length, lastPage = UI.storyPage === n - 1;
    var dots = OD.STORY.map(function (x, i) { return '<span class="dot' + (i === UI.storyPage ? ' on' : '') + '"></span>'; }).join('');
    var endKey = UI.storyFrom === 'replay' ? 'close' : 'startFarming';
    open('story', '<canvas id="story-canvas" width="160" height="90"></canvas>' +
      '<p class="story-text">' + OD.esc(OD.STORY[UI.storyPage]) + '</p><div class="dots">' + dots + '</div>' +
      (UI.storyFrom === 'replay' ? '<p class="sub small">' + T('storyReplayNote') + '</p>' : '') +
      '<div class="row">' + (lastPage ? '' : btn('storydone', 'skipStory')) +
      btn(lastPage ? 'storydone' : 'storynext', lastPage ? endKey : 'next', 'primary') + '</div>');
    var c = $('story-canvas'), ctx = c.getContext('2d'), page0 = UI.storyPage;
    (function anim() {
      if (UI.modal !== 'story' || UI.storyPage !== page0 || !c.isConnected) return;
      OD.Art.story(ctx, page0, OD.Game.time);
      requestAnimationFrame(anim);
    })();
  };
  UI.storyDone = function () {
    var s = OD.Game.state, from = UI.storyFrom;
    if (from === 'replay') { UI.openPause(); return; }
    if (s) s.storySeen = true;
    if (s && !s.camelNamed) { UI.openNameCamel(from); return; }
    UI.finishStart(from);
  };
  UI.finishStart = function (from) {
    var s = OD.Game.state;
    // v1.5: after the intro story a new farm starts at once (How to play is in the menus)
    UI.close();
    if (s.upgradedFrom) UI.toast('backupMade', { v: OD.SAVE_VERSION }, 'good');
    OD.Save.request('start');
    // Continue in the middle of a day: back exactly where you were
    if (from === 'continue' && OD.Game.resumed && s.minute > C.dayStartMinute + 5) {
      UI.toast('welcomeBack', { day: s.day, time: UI.clockText(s.minute), place: OD.PLACES[s.area].name }, 'good');
      return;
    }
    UI.toast('goodMorning', { day: s.day }, 'good');
    UI.speak('saeed', OD.Weather.saying(s) + ' ' + OD.Oasis.morningHint(s));
  };
  UI.openNameCamel = function (from) {
    UI.nameFrom = from;
    var s = OD.Game.state;
    // an old save continued for the first time also asks the farmer's name (v1.3)
    var farmer = from === 'rename' ? '' : '<label class="name-row"><span>' + T('farmerNameQ') + '</span><input type="text" id="farmer-name" maxlength="16" value="' +
      OD.esc(s.farmerName && s.farmerName !== C.farmerName ? s.farmerName : '') + '" placeholder="' + T('farmerNamePh') + '" autocomplete="off" spellcheck="false"></label>';
    open('name', '<div class="talk">' + portrait('camel') + '<div>' + title('nameCamelTitle') + farmer + '<p class="talk-text">' + T('nameCamelQ') + '</p>' +
      '<input type="text" id="camel-name" maxlength="16" value="' + OD.esc(s.camel.name || C.camelName) + '" autocomplete="off" spellcheck="false"></div></div>' +
      '<div class="row">' + btn('namedone', 'nameCamelOk', 'primary') + '</div>');
    var inp = $('camel-name'); if (inp) inp.select();
  };
  UI.nameDone = function () {
    var s = OD.Game.state, inp = $('camel-name'), v = inp ? inp.value.trim().slice(0, 16) : '', fin = $('farmer-name');
    if (fin) s.farmerName = fin.value.trim() ? OD.Kids.cleanName(fin.value, s.farmerName || C.farmerName) : C.farmerName;          // v2.0: kind names only; v5.0.3 review 3: a refused one keeps the old name
    s.camel.name = v ? OD.Kids.cleanName(v, s.camel.name || C.camelName) : C.camelName;
    s.camelNamed = true;
    OD.Audio.play('camel');
    if (UI.nameFrom === 'rename') { UI.openCamel(); return; }
    UI.finishStart(UI.nameFrom);
  };

  /* ---------------- How to play: seven short pages ---------------- */
  function helpPages() {
    var E = C.energyCost, crops = '', weather = '';
    // v1.8.2: the crop list grouped by the season each crop starts in, then the fruit trees
    var cropRow = function (c) {
      var d = OD.CROPS[c];
      return '<tr><td>' + icon(c, true) + icon(c) + ' ' + OD.esc(d.name) + '</td><td>' + OD.esc((d.tree ? 'fruits: ' : '') + OD.Season.listFor(c)) + '</td>' +
        '<td>' + (d.rare ? 'rare' : d.seedPrice) + '</td><td>' + OD.cropTotalDays(c) + '</td><td>' + d.sellPrice + '</td>' +
        '<td>' + (d.regrow ? 'again every ' + d.regrow + ' days' : 'one harvest') + (d.rare ? ' · from Rashid' : '') + (d.feed && !d.animalFeed ? ' · camel food' : '') + (d.animalFeed ? ' · feeds sheep and cows' : '') +
        (d.sellsSeeds ? ' · you sell the seeds' : '') + (d.small ? ' · small harvests' : '') + (d.tough ? ' · tough' : '') + (d.pollinate ? ' · pollinate in ' + OD.Season.nameOf(d.pollinate) : '') + '</td></tr>';
    };
    var listed = {};
    OD.SEASONS.forEach(function (x) {
      var list = OD.CROP_ORDER.filter(function (c) { var d = OD.CROPS[c]; return !listed[c] && !d.tree && (d.seasons || ['winter']).indexOf(x.id) >= 0; });
      list.forEach(function (c) { listed[c] = true; });
      if (list.length) crops += '<tr class="grp"><th colspan="6">' + OD.esc(x.name) + '</th></tr>' + list.map(cropRow).join('');
    });
    var trees = OD.CROP_ORDER.filter(function (c) { return OD.CROPS[c].tree; });
    crops += '<tr class="grp"><th colspan="6">Fruit trees (live all year, fruit in their season)</th></tr>' + trees.map(cropRow).join('');
    var what = { sunny: 'A normal day.', partly: 'Clouds drift by with sun between them. A normal day.', overcast: 'A grey sky, no rain. A normal day.',
      hot: 'Water every crop twice: once, then again after 12:00.',
      lightRain: 'Waters all crops for free.', windy: 'Dust blows and the palms sway. A normal day.', fog: 'Fog in the morning; it lifts by 10:00.',
      heavyRain: 'Dark clouds, lightning, heavy rain. Waters all crops; the two rows next to the falaj lose 1 day of growth tonight unless a drainage ditch is near.',
      sandstorm: 'Hard to see. Tonight sand covers a few field tiles (clear with the hoe). Keep your camel in her shelter.' };
    function pct(sid, w) {
      var t = OD.SEASON_WEATHER[sid], tot = Object.keys(t).reduce(function (a, k) { return a + t[k]; }, 0);
      return Math.round(100 * (t[w] || 0) / tot) + '%';
    }
    OD.WEATHER_ORDER.forEach(function (w) {
      weather += '<tr><td><canvas class="icon" data-weather="' + w + '" width="16" height="16"></canvas> ' + OD.WEATHER[w].name + '</td>' +
        OD.SEASONS.map(function (x) { return '<td>' + pct(x.id, w) + '</td>'; }).join('') + '<td>' + what[w] + '</td></tr>';
    });
    var seasonRows = OD.SEASONS.map(function (x, i) {
      var grow = OD.CROP_ORDER.filter(function (c) { var d = OD.CROPS[c]; return !d.rare && (d.tree ? (d.fruitSeasons || []).indexOf(x.id) >= 0 : (d.seasons || []).indexOf(x.id) >= 0); })
        .map(function (c) { return OD.CROPS[c].name; }).join(', ');
      return '<tr><td><b>' + OD.esc(x.name) + '</b><br><span class="small">days ' + (i * OD.SEASON_DAYS + 1) + '–' + ((i + 1) * OD.SEASON_DAYS) + '</span></td><td>' + OD.esc(x.note) + '</td><td>' + OD.esc(grow) + '</td></tr>';
    }).join('');
    var foods = Object.keys(OD.FOODS).map(function (f) { var x = OD.FOODS[f]; return x.name + ' (' + x.price + ' coins, +' + x.energy + ')'; }).join(' and ');
    var tw = C.travelMinutes;
    return [
      { title: 'Controls', body:
        '<table class="help-table"><tr><th></th><th>Keyboard</th><th>Phone / tablet</th></tr>' +
        '<tr><td>Walk / ride</td><td><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></td><td>the arrow pad</td></tr>' +
        '<tr><td>Use / talk / ride</td><td><kbd>Space</kbd> (or <kbd>Enter</kbd>, <kbd>J</kbd>)</td><td>the big <b>USE</b> button</td></tr>' +
        '<tr><td>Choose item</td><td><kbd>1</kbd>–<kbd>0</kbd> or <kbd>Q</kbd> / <kbd>E</kbd>, or click the bar</td><td><b>ITEM</b> button, or tap the bar</td></tr>' +
        '<tr><td>Seed pouch</td><td><kbd>Tab</kbd>, or press <kbd>4</kbd> again</td><td>tap the seed pouch again</td></tr>' +
        '<tr><td>Map</td><td><kbd>M</kbd></td><td><b>MAP</b> button</td></tr>' +
        '<tr><td>Menu</td><td><kbd>Esc</kbd> or <kbd>P</kbd></td><td><b>MENU</b> button</td></tr></table>' +
        '<p class="note">You always act on the tile <b>in front</b> of you (white corners). The label above the item bar says what <b>Use</b> will do. Menus pause the clock. Close any window with its <b>×</b>, with <kbd>Esc</kbd>, or by tapping outside it.</p>' },
      { title: 'A day of a farmer', body:
        '<table class="help-table day"><tr><td>06:00</td><td>Wake up. Uncle Saeed tells you today\'s weather and tomorrow\'s forecast (icons in the top bar).</td></tr>' +
        '<tr><td>06:30</td><td>Camel care: feed her alfalfa, fill her water trough with the can, pet her, collect her manure.</td></tr>' +
        '<tr><td>07:00</td><td>Farm work: clear new land, dig, add manure, plant, water, pull weeds, harvest.</td></tr>' +
        '<tr><td>11:00</td><td>Put the harvest in the storehouse and load it onto your camel.</td></tr>' +
        '<tr><td>12:00</td><td>Ride along the Oasis Path and rest under the ghaf tree (+' + C.ghafRestEnergy + ' energy).</td></tr>' +
        '<tr><td>13:00</td><td>Souq Village: sell, fill orders, buy seeds, visit Hessa\'s stand and Uncle Saeed.</td></tr>' +
        '<tr><td>16:00</td><td>Ride home. On hot days, water every crop a second time.</td></tr>' +
        '<tr><td>19:00</td><td>Bring your camel back to her shelter.</td></tr>' +
        '<tr><td>21:00</td><td>Sleep in the tent: a new day starts and the game is saved.</td></tr></table>' },
      { title: 'Farming, step by step', body:
        '<p class="steps">Clear land (weeds ' + E.clearWeeds + ', rocks ' + E.clearRock + ') → dig (' + E.hoe + ') → manure (' + E.manure + ', optional) → plant (' + E.plant + ') → water (' + E.water + ') → pull weeds (' + E.pullWeed + ') → harvest (' + E.harvest + ') → storehouse → load the camel → souq</p>' +
        '<p class="note">Crops grow one day each night <b>they were watered</b>. Dry days: thirsty → stops growing → wilted → dead only after ' + C.neglect.dead + ' dry days in a row (date palms ' + C.neglect.dead * 2 + '). Watering brings them back. Weeds halve growth. Manure takes 1 day off the first growing period.</p>' +
        '<p class="note"><b>The seed pouch</b> (one slot in the item bar) holds all your seeds. Press it again or <kbd>Tab</kbd> to open it: your seeds grouped by season, the ones that grow now first. The seed you choose stays chosen. The souq sells the seeds of <b>this season and the next</b> (saplings any time); Rashid\'s caravan sometimes brings rare seeds of other seasons.</p>' +
        '<p class="note"><b>Garden beds</b> (v4.1): the fields are divided into beds of about 3 × 3 tiles. The first seed planted in a bed chooses its crop (shown on its sign). In a <b>tidy bed</b> (one crop only) the can waters every thirsty plant and one pick takes every ripe plant, at the normal water and energy per plant. A <b>full</b> tidy bed picked all at once gives +' + OD.BEDS.bonusExtra + ' crop every ' + OD.Beds.nth(OD.BEDS.bonusEvery) + ' time. The hoe on an empty bed wipes its sign.</p>' +
        '<p class="note"><b>Good soil</b> (v4.2): fill at least half of a bed with a different <b>kind</b> of crop each season (leafy, fruit, root, bean, grain) and its soil gets richer; the same crop two seasons in a row tires it. Rich soil gives +1 crop every time you pick the whole bed, good soil every ' + OD.Beds.nth(OD.SOIL.goodEvery) + ' time; in tired soil a new crop needs ' + OD.SOIL.tiredDays + ' more day. The <b>compost pit</b> by the camel shelter turns ' + OD.SOIL.pitManure + ' manure and ' + OD.SOIL.pitGreens + ' greens (weeds or spare crops) into compost in ' + OD.SOIL.pitDays + ' days: use it on a bed for one step richer soil.</p>' +
        '<table class="help-table crops"><tr><th>Crop</th><th>Season</th><th>Seed</th><th>Days</th><th>Sells</th><th></th></tr>' + crops + '</table>' },
      { title: 'Seasons and the sky', body:
        '<p class="note">A year has <b>4 seasons of ' + OD.SEASON_DAYS + ' days</b>. A new farm starts on <b>Winter, day 1</b> (top bar). Each crop grows only in its seasons: out of season it rests and waits, and the seed shop and the field ask before you buy or plant. Trees (date palm, mango, fig, pomegranate, lemon, lime, guava, banana, papaya) live all year and give fruit only in their season (lime a little in every season). Saplings are 20% cheaper in Autumn, the best time to plant trees.</p>' +
        '<table class="help-table seasons"><tr><th>Season</th><th>What it is like</th><th>Grows / fruits</th></tr>' + seasonRows + '</table>' +
        '<ul class="help"><li><b>Pollinate</b> your grown date palms in Spring: face a palm and press Use. A pollinated palm gives a double harvest of rutab in Summer.</li>' +
        '<li><b>Prices</b>: crops sold out of their season fetch 25% more; seeds bought out of season cost 30% more. The souq also has seasonal goods at seasonal prices.</li>' +
        '<li><b>The light follows the clock</b>: dawn 05:30–07:00, full daylight 07:00–17:00, golden sunset 17:00–19:00, night 19:00–05:30. Clouds and rain only make the day a little greyer.</li>' +
        '<li>Settings → <b>Match my real time (UAE)</b> makes the game clock follow the real time in the UAE.</li></ul>' },
      { title: 'Your camel, the storehouse and travel', body:
        '<ul class="help"><li><b>Your camel</b> lives in the shelter on the farm. Press Use next to her to ride, feed, pet or rename her. Riding is about twice as fast.</li>' +
        '<li>Feed her <b>alfalfa</b> once a day (grow it, or buy feed at the souq) and keep her <b>water trough</b> filled with the can. Pet her daily for hearts. A cared-for camel is faster and carries more; a hungry one is slower and carries less — she never refuses.</li>' +
        '<li>Every morning she leaves <b>manure</b> by her shelter — collect it for your soil.</li>' +
        '<li><b>Bag</b>: ' + C.bagCapacity + ' items on foot. The <b>storehouse</b> holds everything; when your bag is full, harvests go straight there. Nothing is ever lost.</li>' +
        '<li><b>Three places</b>: the Farm, the Oasis Path and the Souq Village. Walk off the edge by a signpost. Each trip costs ' + tw.walk + ' minutes on foot, ' + tw.ride + ' riding (time, not energy). Press <b>M</b> for the map; whistle there to call your camel.</li></ul>' },
      { title: 'Desert weather', body:
        '<p class="note">The first ' + OD.CALM_DAYS + ' days of a new farm are clear, and there are never two hazardous days (hot &amp; humid, thunderstorm, sandstorm) in a row. Rain only falls from a cloudy sky. Each morning Uncle Saeed tells you today\'s weather and tomorrow\'s; the two icons in the top bar show the same. The chance of each weather depends on the season:</p>' +
        '<table class="help-table weather"><tr><th>Weather</th>' + OD.SEASONS.map(function (x) { return '<th>' + OD.esc(x.name.split(' ')[0]) + '</th>'; }).join('') + '<th>What it does</th></tr>' + weather + '</table>' },
      { title: 'Energy, food and sleep', body:
        '<ul class="help"><li><b>Energy</b> (orange bar): farm work uses some. Walking, riding, feeding and loading are free.</li>' +
        '<li><b>Food</b>: ' + foods + ' at Hessa\'s stand in the Souq Village. Eat from the item bar, up to ' + C.foodPerDay + ' a day. Dates also fall on the Oasis Path sometimes.</li>' +
        '<li><b>Ghaf tree</b> on the Oasis Path: rest in its shade, +' + C.ghafRestEnergy + ' energy once a day (takes an hour).</li>' +
        '<li><b>Sleep</b> in the tent: new day, full energy, crops grow, the game is <b>saved</b>. Still outside at 02:00? You wake with only ' + C.passOutEnergy + ' energy.</li></ul>' },
      { title: 'Life in the oasis', body:
        '<ul class="help"><li><b>Souq stall</b> (Uncle Saeed): orders, selling, seeds (a cheaper seed every day), alfalfa feed and palm wood. <b>Obaid\'s forge</b> next to it: better tools.</li>' +
        '<li><b>Hessa\'s stand</b>: mint tea and dates. <b>Uncle Saeed\'s house</b>: advice, stories and the <b>Falaj</b> tab. <b>Rashid\'s caravan</b> (some days): rare goods and big orders.</li>' +
        '<li><b>Orders</b> pay more than selling. Take one, grow the crops, deliver from your bag or your camel\'s saddlebags.</li>' +
        '<li><b>Oasis Restoration</b> (Menu) has 5 goals. First, <b>clear the falaj</b>: bring ' + OD.Oasis.listNeed(OD.GOALS[0].need) + ' to Uncle Saeed at his house in the Souq Village (Falaj tab). Coins, tomatoes and mint can be brought separately, a little at a time.</li>' +
        '<li>On the farm, the <b>task board</b> lists today\'s jobs and the <b>tool box</b> explains your tools.</li></ul>' },
      { title: 'The journey, levels and tools', body:
        '<ul class="help"><li>The game is a <b>journey through 5 lands</b>. Menu → <b>Journey</b> shows each land\'s missions, your progress and stars (one for each optional star mission).</li>' +
        '<li>The <b>mission tracker</b> on the right shows your next 3 missions (tap ▾ to hide it). Finish all main missions of a land for a story scene, a reward, and the next land.</li>' +
        '<li><b>Farmer level</b> (1–10, top bar): XP from clearing land, harvests, orders, repairs and missions. Each level adds a bonus: more energy, faster riding, a bigger bag or cheaper seeds.</li>' +
        '<li><b>Tools</b>: hoe (palm-wood → iron → fine iron), can (small → large → falaj bucket), bag (cloth → Sadu → large Sadu). Buy them at Obaid\'s forge or earn them in chapters.</li>' +
        '<li><b>Land 2, The Falaj</b> (north of the Oasis Path, after Land 1): plots A–D drink by <b>water turns</b> — A 06–09, B 09–12, C 12–15, D 15–18. During its turn a plot is watered for you, once its channel is repaired. Bring stones, palm wood and coins to repair the broken sections. Khalfan, the falaj keeper, explains everything.</li>' +
        '<li><b>Land 4, The Mountain Terraces</b> (north of the Palm Grove, after Land 3): mend the stone walls (' + OD.TERRACES.walls.w1.stones + ' to ' + OD.TERRACES.walls.w4.stones + ' stones), plant fig and pomegranate trees in the pits above them and open the gate of the rain tank: one pull waters every terrace. A dry tree only waits. Break the boulders in the wadi before the next thunderstorm.</li></ul>' },
      { title: 'A living oasis: people and fun', body:
        '<ul class="help"><li><b>People have days</b>: they wake, walk to work, eat, sit in the <b>majlis</b> in the evening and go home. In a sandstorm everyone stays inside. Juma and Moza farm small fields on the Oasis Path.</li>' +
        '<li><b>Friendship</b> (5 hearts each): talk to someone once a day, and give one gift a day. After the first try you see what they love. Every heart brings a small reward — coins, seeds, a recipe, a story or a discount.</li>' +
        '<li><b>Activities</b> (Menu → Activities) are all <b>optional</b>, short and can be closed any time: the <b>pastimes</b> (see "Oasis pastimes"), cooking (milky mint tea with milk from your cows) and Sadu weaving with wool from your own sheep in your tent, stories on storyteller days, little finds while hoeing, and stargazing at night. Cooking and weaving have quick versions.</li>' +
        '<li><b>Surprises</b> every 2-3 days — a rare caravan, a wedding, a lost goat, a storyteller. Uncle Saeed tells you in the morning. Menu → Journey shows your friends, collection and records.</li></ul>' },
      { title: 'Animals, the barn and the campfire', body:
        '<ul class="help"><li>The farm is bigger now: walk right past the camel shelter to the <b>animal area</b>, and down through the gap in the south fence to the <b>new fields</b>. The view follows you.</li>' +
        '<li><b>Sheep pen</b> (2 sheep to start): every day put alfalfa feed or hay in the <b>feed trough</b> (1 per animal) and fill the <b>water trough</b> with the can (1 per animal). Fed and watered sheep give <b>wool</b> every 3 days (every 2 when very happy). Sell wool, or spin it into thread for Sadu weaving.</li>' +
        '<li><b>The fence is closed</b> (v1.9.6): the gates of the pen and the barn yard stay locked and the animals never leave. The feed trough, the water trough and the <b>wool basket</b> (in the barn yard the <b>milk pail</b>) sit on the fence: stand outside and press Use on them. Face the fence to pet an animal right behind it, or to reach the barn.</li>' +
        '<li><b>The barn (hadheera)</b>: bring ' + OD.RANCH.barn.coins + ' coins and ' + OD.RANCH.barn.wood + ' palm wood to the building site in the barn yard. Then 2 cows and a bull move in. Cows give <b>milk</b> every day they were fed and watered — make <b>laban</b> (1 milk) or <b>cheese</b> (2 milk) in the barn. The <b>bull pulls a plough</b>: 3 times a day, the hoe tills a 3 × 3 square at once for ' + OD.RANCH.plough.energy + ' energy.</li>' +
        '<li>Each animal has a name, <b>hearts</b> and a daily "petted" check: face it and press Use. Happy animals (80+) give twice as much. Animals never die — neglected ones are only sad and give nothing. Buy more animals and hay at the souq (Goods tab); sell products in the Sell tab.</li>' +
        '<li><b>Campfire</b> by the tent: pick up <b>dry palm fronds</b> under the palms (firewood). After 19:00, light the fire with ' + OD.RANCH.fire.wood + ' firewood. On some nights Uncle Saeed, Hessa and other neighbours come and sit with you. Sit by the fire (Use) for a story or a riddle, +' + OD.RANCH.fire.energy + ' energy, and sometimes a small gift.</li></ul>' },
      // v1.8.1 "Life Around the Farm"
      { title: 'Life around the farm', body: (function () {
        var FA = OD.FAUNA, fl = FA.flock, cn = OD.esc(OD.Game.state ? OD.Game.state.camel.name : C.camelName), hh = function (h) { return String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.round(h % 1 * 60)).padStart(2, '0'); };
        return '<ul class="help"><li><b>The flock</b>: your sheep lead a small flock with some of Uncle Saeed\'s sheep and their lambs. ' + (OD.RANCH.gateOpen || OD.RANCH.grazeOut ? 'At ' + hh(fl.outHour) + ' the pen gate swings open for them, they walk out and graze by ' + cn + '\'s shelter, heads down, and the gate closes behind them (it never opens for you: the troughs and the wool basket sit on the fence).' : '<b>The pen is closed</b>: from ' + hh(fl.outHour) + ' they graze INSIDE the pen, heads down, and never leave it. The gate stays locked (Use on it says "The gate is closed."); the feed trough, the water trough and the wool basket sit on the fence, so you look after them from outside, and you can pet a sheep over the fence.') + ' Lambs hop after their mothers. They step gently away from you, then let you come close to pet them. At sunset (' + hh(fl.backHour) + ') they are home in the pen and sleep in a cluster. In rain or a sandstorm they stay in the pen and huddle. "Call them" in the pen window still brings your sheep to you.</li>' +
          '<li><b>' + cn + ' on her own</b>: when you are not riding her she rests by her shelter, sitting and chewing. Every so often she stands up, walks to the feeder and eats, drinks at her water trough, looks around and sits down again. On sunny and hot days she rests in the shade of the palm from ' + hh(FA.camel.shade.from) + ' to ' + hh(FA.camel.shade.to) + '; in heavy rain or a sandstorm she stays by her shelter, the cows stand close under the barn wall (in the midday heat too) and the hens stay in the coop. Hungry or thirsty, she gets up more often and grunts. She never leaves the farm and comes when you whistle. (Feeding and the water in the trough still count only when you do them.)</li>' +
          '<li><b>Birds</b>: sparrows and doves hop and peck in little flocks and fly up together when you come close, off in a loose V (birds flying low throw a shadow). A tall white-grey <b>heron</b> stands by the falaj and the pool in the daytime and flies off when you come close. Birds of prey circle slowly high over the oasis in the daytime — watch their shadows pass. Many chirps in the morning; at night only a few doves stay and an owl calls. In rain and sandstorms the birds hide.</li>' +
          '<li><b>Crows and the scarecrow</b>: ' + FA.crows.count[0] + '-' + FA.crows.count[1] + ' crows circle over the fields and try to come down. A <b>scarecrow</b> keeps them out of ' + FA.crows.scareTiles + ' tiles around it: they caw, turn away and land on fence posts, palm tops and rocks instead. Without a scarecrow near a field they land on the field edge and walk about. <b>Crows never eat or damage your crops</b> — they are only part of farm life.</li>' +
          '<li>Your farm starts with one scarecrow. Use it to open its window: <b>make another</b> from ' + FA.scarecrow.cost.wood + ' palm wood + ' + FA.scarecrow.cost.cloth + ' old cloth (Uncle Saeed sells old cloth for ' + FA.scarecrow.clothPrice + ' coins, Goods tab). Choose the <b>scarecrow</b> in the item bar and use it on open ground to set it up; use it on a scarecrow to pick it up again.</li></ul>';
      })() },
      // v1.9 "Oasis Pastimes"
      { title: 'Oasis pastimes', body: (function () {
        var P = OD.PASTIME, F = OD.FALCON2, R = OD.RACE2, HG = OD.HAGGLE2, L = OD.LUQ, TR = OD.TREASURE2;
        return '<p class="note">Short, <b>optional</b> pastimes around the farm. Each takes under two minutes, pays its reward <b>once a day</b> (play again just for fun), and you can stop any time with <kbd>Esc</kbd> or × without losing anything. They open <b>one by one</b>, and a villager tells you when. Menu → <b>Pastimes</b> lists them all (locked ones say "Coming soon" with a hint).</p>' +
          '<table class="help-table"><tr><th>Pastime</th><th>When and where</th><th>How to play</th><th>Reward</th></tr>' +
          '<tr><td><b>Souq haggling</b><br><span class="small">day ' + P.haggle.unlockDay + '</span></td><td>Souq stall, Sell tab, with a full basket (' + HG.basket + ' of one crop)</td><td>Pick a trader, then answer polite, firm or with a joke. Watch the patience face. Accept any time.</td><td>Up to +' + Math.round(HG.maxBonus * 100) + '% (never less than the normal price)</td></tr>' +
          '<tr><td><b>Falconry</b><br><span class="small">day ' + P.falconry.unlockDay + '</span></td><td>The perch at the desert edge (Oasis Path, top right), 06:00–18:30</td><td><b>Hold</b> to swing the lure, <b>let go</b> when ' + F.name + ' is in the glowing ring. ' + F.rounds + ' rounds, combo x1–x3.</td><td>Coins; falcon level 1–5; level 5: a perch on your farm</td></tr>' +
          '<tr><td><b>Majlis riddles</b><br><span class="small">day ' + P.riddles.unlockDay + '</span></td><td>The majlis rug in the village, 18:30–21:30</td><td>One riddle a night, 3 answers, a gentle hint; a wrong answer gets a second try.</td><td>Friendship, coins, and on the 1st, 3rd, 5th and 7th right answer an old map piece</td></tr>' +
          '<tr><td><b>Camel race</b><br><span class="small">day ' + P.race.unlockDay + '</span></td><td>The race board in the village, Fridays 15:00–19:00</td><td>Tap <kbd>←</kbd> <kbd>→</kbd> in turn with the drum; watch stamina; <kbd>Space</kbd> dashes on green straights.</td><td>' + R.prizes.slice(0, 3).join(' / ') + ' coins and a trophy</td></tr>' +
          '<tr><td><b>Luqaimat &amp; gahwa</b><br><span class="small">day ' + P.luqaimat.unlockDay + '</span></td><td>The frying stand by Hessa\'s tea stand, Thursdays 09:00–17:00</td><td>Scoop each dumpling when golden; hold to pour the gahwa and let go at the line.</td><td>' + L.platePrice + '–' + (L.platePrice + 15) + ' coins a plate, ' + L.plates + ' plates</td></tr>' +
          '<tr><td><b>Old treasures</b><br><span class="small">after the first map piece</span></td><td>Where the map pieces show (Pastimes → Map)</td><td>Choose the <b>shovel</b> in the item bar, face the X and press Use. Wrong spots tell you which way to go.</td><td>' + TR.coinsPerFind + ' coins a find, the Oasis Museum shelf in your tent</td></tr></table>' +
          '<p class="note">On a phone every pastime has big buttons; you can also hold or tap the picture. Your <b>tent</b> has a <b>Shelf &amp; museum</b> button: the four old treasures with their stories, your race trophies and the falconry badge.</p>';
      })() },
      // v1.9.2 autoplay, v1.9.3 "Watch & Learn"
      { title: 'Watch & Learn', body:
        '<p class="note"><b>Watch &amp; Learn</b>: the farm plays by itself so you can learn — see how to farm, sell and grow, then take over. The demo uses exactly your rules: it walks, chooses items, presses Use and clicks the same buttons — same energy, clock, prices and limits.</p>' +
        '<ul class="help"><li>Title screen → <b>Watch &amp; Learn</b>: the demo plays a <b>copy</b> of your latest farm (the "Demo farm" save). Menu → <b>Watch &amp; Learn</b>: the demo farm (a copy of this farm), or <b>Play my farm</b> (after a question) on your farm itself.</li>' +
        '<li><b>6 lessons</b>, shown as a progress row on the panel: 1 Plant &amp; water, 2 Harvest, 3 Care for the camel, 4 Sell at the souq, 5 Orders pay more, 6 Bring the water back. A lesson gets a tick once the demo has shown it. <b>Tap a number</b> to jump to that lesson; when it cannot be shown right now (nothing ripe yet, the souq is closed) the panel says why.</li>' +
        '<li>The demo’s day: water every crop first, care for the camel, pull weeds, harvest, plant only in-season seeds (regrowing crops while money is low, then the best coins per day, always 4-6 alfalfa), dig or clear land when it has more seeds than plots, the souq once a day (orders first, then selling, then seeds), rest under the ghaf when tired, and sleep before midnight.</li>' +
        '<li>The panel <b>"Now:"</b> shows each step: the action in <b>bold</b> and a one-line reason (“Water first: crops only grow on watered days.”), today’s plan as a checklist and the coins earned today. Buttons: speed <b>x1 / x2 / x4</b>, <b>Pause</b>, <b>Step</b> (one action), <b>Take over</b>, <b>Back to my farm</b>.</li>' +
        '<li><b>Any key or tap</b> asks "Take over?" — yes, and you play on from where the demo stopped.</li>' +
        '<li>Every morning the card <b>Today’s lesson</b> shows what was harvested, sold and bought, the coins before and after, the lessons seen and one tip.</li>' +
        '<li>Settings → <b>Demo style</b>: Careful (keeps savings), Fast money (spends on the best crops), Restoration first (brings coins and crops to Uncle Saeed’s goal).</li></ul>' },
      { title: 'Saving, slots and backups', body:
        '<ul class="help"><li><b>' + T('savedOnDevice') + '</b> No account or password is needed.</li><li>Your game <b>saves by itself</b>: every minute of play, every time you travel, after every sale, order or mission, and when you close or hide the page. You can close the page any time. Menu → <b>Save</b> saves right now.</li>' +
        '<li><b>Continue</b> on the title screen puts you back exactly where you were: same day, time, place and spot.</li>' +
        '<li><b>New game</b> starts a fresh farm at once and saves it as a new farm; your older farms are kept. <b>Load</b> lists up to ' + C.saveSlots + ' farms, the most recently played first, and lets you delete one. <b>Continue</b> opens the farm you played last. Only when ' + C.saveSlots + ' farms exist does New game ask which old farm to remove.</li>' +
        '<li>Your farmer is called "' + C.farmerName + '" and your camel "' + C.camelName + '" — rename both in Settings (and the camel at her shelter).</li>' +
        '<li><b>Move your game to another computer:</b> Settings → <b>Export save</b> downloads a small file (oasis-days-save-date.json). Copy it to the other computer, open Oasis Days there, go to Settings → <b>Import save</b> and pick the file. It is also a good backup.</li>' +
        '<li>If your browser blocks saving (private windows sometimes do), the game warns you — use Export save to keep your game safe.</li></ul>' }
    ];
  }
  UI.openHelp = function (page, from) {
    if (from) UI.helpFrom = from;
    var pages = helpPages();
    UI.helpPage = Math.max(0, Math.min(pages.length - 1, page || 0));
    var p = pages[UI.helpPage], lastPage = UI.helpPage === pages.length - 1;
    var dots = pages.map(function (x, i) { return '<span class="dot' + (i === UI.helpPage ? ' on' : '') + '"></span>'; }).join('');
    var buttons = btn('helpprev', 'back');
    if (!lastPage) buttons += btn('helpnext', 'next', 'primary');
    else buttons += btn('helpdone', UI.helpFrom === 'start' ? 'startFarming' : 'close', 'primary');
    if (UI.helpFrom === 'start' && !lastPage) buttons += btn('helpdone', 'skip');
    open('help', '<h2>' + T('howTo') + ' · ' + OD.esc(p.title) + '</h2><div class="dots">' + dots + '</div>' +
      '<div class="help-body">' + p.body + '</div><div class="row">' + buttons + '</div>');
  };
  function leaveHelp() {
    if (UI.helpFrom === 'title') UI.openTitle();
    else if (UI.helpFrom === 'pause') UI.openPause();
    else { var s = OD.Game.state; UI.close(); OD.Save.request('start'); UI.toast('goodMorning', { day: s.day }, 'good'); UI.speak('saeed', OD.Weather.saying(s) + ' ' + OD.Oasis.morningHint(s)); }
  }
  UI.leaveHelp = leaveHelp;

  /* ---------------- pause menu, new game, sleep ---------------- */
  UI.openPause = function () {
    var s = OD.Game.state, away = s && !s.camel.riding && s.camel.area !== s.area;
    open('pause', title('paused') +
      '<div class="col">' + btn('close', 'resume', 'primary') + btn('savenow', 'saveBtn') +
      btn('journey', 'journey') + btn('ptjournal', 'pastimesBtn') + btn('activities', 'activitiesBtn') + btn('map', 'map') +
      (away ? btn('whistle', 'whistle') : '') +
      btn('restore', 'restoration') + btn('story', 'story') + btn('sound', 'settings') +
      btn('help', 'howTo') + btn('newgame', 'newGame') + btn('title', 'mainMenu') +
      '</div><div class="save-msg" id="save-msg"></div><p class="sub small">' + T('mainMenuNote') + '</p>');
  };
  UI.openConfirmNew = function () {
    open('confirm', title('newGame') + '<p class="sub">' + T('newGameQ') + '</p><div class="row">' +
      btn('newyes', 'newGameYes', 'danger') + btn('back', 'cancel', 'primary') + '</div>');
  };
  UI.openSleep = function () {
    // v1.4: the tent is also your kitchen, your loom and your window to the stars
    var s = OD.Game.state, night = s && (s.minute >= OD.STAR_HOURS.from * 60 || s.minute < (OD.STAR_HOURS.to - 24) * 60);
    open('sleep', title('sleepTitle') + '<p class="sub">' + T('sleepQ') + '</p>' +
      '<div class="row">' + btn('sleep', 'sleepYes', 'primary') + btn('close', 'sleepNo') + '</div>' +
      (s && s.world ? '<div class="row tent-row">' + btn('act', 'cookBtn', '', 'cooking') + btn('act', 'weaveBtn', '', 'weaving') +
        btn('act', 'starsBtn', '', 'stars', !night || s.world.starNight === s.day) + (OD.Pastimes ? btn('ptshelf', 'shelfBtn') : '') + '</div>' : ''));     // v1.9: the shelf (museum, trophies, badge)
  };

  /* ---------------- map of the three places ---------------- */
  UI.openMap = function () {
    var s = OD.Game.state, order = ['farm', 'path', 'village'];
    function card(id) {
      return '<div class="map-place' + (s.area === id ? ' here' : '') + '" data-place="' + id + '"><div class="map-name">' + OD.esc(OD.PLACES[id].name) + '</div><div class="map-thumb"></div>' +
        (s.area === id ? '<div class="map-you">● ' + T('mapYou') + '</div>' : '') +
        ((s.camel.area === id || (s.camel.riding && s.area === id)) ? '<div class="map-camel">■ ' + OD.esc(s.camel.name) + '</div>' : '') + '</div>';
    }
    // Land 2: the Falaj valley lies north of the Oasis Path
    var falajOpen = OD.Chapters.unlocked('falaj', s), groveOpen = OD.Chapters.unlocked('grove', s);
    // v2.4 Land 3: the Palm Grove lies north of the Falaj
    var html = '<div class="map-top"><div class="map-peak">' + (OD.Chapters.unlocked('terraces', s) ? card('terraces') : '<div class="map-place locked"><div class="map-name">' + OD.esc(OD.PLACES.terraces.name) + '</div><div class="map-lockbox">🔒 ' +
      T('locked', { prev: OD.LANDS[2].name }) + '</div></div>') + '<div class="map-arrow up">⇄</div>' + (groveOpen ? card('grove') : '<div class="map-place locked"><div class="map-name">' + OD.esc(OD.PLACES.grove.name) + '</div><div class="map-lockbox">🔒 ' +
      T('locked', { prev: OD.LANDS[1].name }) + '</div></div>') + '</div><div class="map-arrow v">⇅</div>' + (falajOpen ? card('falaj') : '<div class="map-place locked"><div class="map-name">' + OD.esc(OD.PLACES.falaj.name) + '</div><div class="map-lockbox">🔒 ' +
      T('locked', { prev: OD.LANDS[0].name }) + '</div></div>') + '<div class="map-arrow v">⇅</div></div><div class="map-row">';
    order.forEach(function (id, i) {
      html += card(id);
      if (i < 2) html += '<div class="map-arrow">⇄</div>';
    });
    html += '</div><div class="map-top"><div class="map-arrow v">⇅</div>' + (OD.Chapters.unlocked('coast', s) ? card('coast') : '<div class="map-place locked"><div class="map-name">' + OD.esc(OD.PLACES.coast.name) + '</div><div class="map-lockbox">🔒 ' +
      T('locked', { prev: OD.LANDS[0].name }) + '</div></div>') + '</div>';      // v4.0 Land 5
    var away = !s.camel.riding && s.camel.area !== s.area;
    open('map', title('mapTitle') + html + '<p class="sub small">' + T('mapNote', { walk: C.travelMinutes.walk, ride: C.travelMinutes.ride }) + '</p>' +
      '<div class="row">' + (away ? btn('whistle', 'whistle') : '') + (OD.Map3D ? btn('map3d', '', '', null, false, null, '3D view') : '') + btn('close', 'close', 'primary') + '</div>');
    el['modal-box'].querySelectorAll('.map-place[data-place]').forEach(function (div) {
      var id = div.getAttribute('data-place'), th = OD.Render.thumb(OD.Areas[id], 0.6), cx = th.getContext('2d');
      var k = th.width / (OD.Areas[id].w * 16);           // v1.7: places have different sizes
      if (s.camel.area === id && !s.camel.riding) { cx.fillStyle = '#ffd25a'; cx.fillRect(s.camel.x * k - 5, (s.camel.y - 10) * k - 4, 10, 8); cx.strokeStyle = '#3b2a1e'; cx.strokeRect(s.camel.x * k - 5, (s.camel.y - 10) * k - 4, 10, 8); }
      if (s.area === id && OD.Game.player) {
        var p = OD.Game.player; cx.fillStyle = '#e0402a'; cx.beginPath(); cx.arc(p.x * k, (p.y - 6) * k, 6, 0, 7); cx.fill();
        cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.stroke();
      }
      div.querySelector('.map-thumb').appendChild(th);
    });
    OD.Audio.play('map');
  };

  /* ---------------- sound: music choice, volumes, mute ---------------- */
  UI.openSound = function () {
    var s = OD.Audio.settings;
    function slider(k, label) {
      var v = Math.round(s[k] * 100);
      return '<label class="slider-row"><span class="lbl">' + T(label) + '</span>' +
        '<input type="range" min="0" max="100" step="5" value="' + v + '" data-set="' + k + '"><span class="val" data-val="' + k + '">' + v + '%</span></label>';
    }
    var tracks = [['auto', 'musicAuto'], ['morning', 'trackMorning'], ['afternoon', 'trackAfternoon'], ['night', 'trackNight'], ['souq', 'trackSouq'], ['grove', 'trackGrove'], ['terraces', 'trackTerraces'], ['coast', 'trackCoast'], ['festival', 'trackFestival'], ['off', 'musicOff']];
    var choice = '<div class="music-choice"><span class="lbl">' + T('musicChoice') + '</span>' + tracks.map(function (tr) {
      return '<button type="button" class="tab' + ((s.track || 'auto') === tr[0] ? ' on' : '') + '" data-ui="track" data-arg="' + tr[0] + '">' + T(tr[1]) + '</button>';
    }).join('') + '</div>';
    open('sound', title('settings') + '<h3 class="set-head">' + T('sound') + '</h3>' + choice + slider('music', 'musicVol') + slider('sfx', 'sfxVol') +
      '<label class="check-row"><input type="checkbox" data-set="muted"' + (s.muted ? ' checked' : '') + '> ' + T('mute') + '</label>' +
      '<p class="sub small">' + T('soundNote') + '</p>' +
      // v1.5: the clock can follow the real time in the UAE (off by default)
      '<h3 class="set-head">Clock</h3><label class="check-row"><input type="checkbox" data-set="realTime"' + (s.realTime ? ' checked' : '') + '> ' + T('realTime') + '</label>' +
      '<p class="sub small">' + T('realTimeNote') + '</p>' +
      // v1.7.2: the closer camera
      '<h3 class="set-head">Play</h3><label class="check-row"><input type="checkbox" data-set="easyHands"' + (!OD.Easy || OD.Easy.on() ? ' checked' : '') + '> Easy hands (SPACE picks the right tool by itself)</label>' + (OD.Lessons ? OD.Lessons.settingsHtml() : '') + (OD.Touch ? OD.Touch.settingsHtml() : '') +
      '<h3 class="set-head">Camera</h3><label class="check-row"><input type="checkbox" data-set="closeCam"' + (s.closeCam === true ? ' checked' : '') + '> Closer camera (x1.5: a bigger farmer, fewer tiles)</label>' +
      '<label class="check-row"><input type="checkbox" data-set="rich"' + (s.rich !== false ? ' checked' : '') + '> Rich light and shadows (turn off on a slow device)</label>' +
      '<p class="sub small">Turn it off to see more of the place at once.</p>' +
      // v1.5: rename the farmer and the camel
      (OD.Game.state && OD.Game.mode === 'play' ? '<h3 class="set-head">' + T('renameTitle') + '</h3><div class="row rename-row">' +
        '<label class="name-row"><span>' + T('farmerNameQ') + '</span><input type="text" id="set-farmer" maxlength="16" value="' + OD.esc(OD.Game.state.farmerName || '') + '" placeholder="A to Z" autocomplete="off" spellcheck="false"></label>' +
        '<label class="name-row"><span>' + T('camelNameQ') + '</span><input type="text" id="set-camel" maxlength="16" value="' + OD.esc(OD.Game.state.camel.name || '') + '" placeholder="A to Z" autocomplete="off" spellcheck="false"></label>' +
        btn('renames', '', 'primary', null, false, null, 'Save names') + '</div>' : '') +
      // v1.6: the farmer's look (skin, hair, shirt, hat)
      '<h3 class="set-head">' + T('lookTitle') + '</h3><div class="row">' + btn('look', 'lookChange') + '</div>' +
      // v2.0 "Kids Safe": Little Farmers mode + what the game does (and never does) with data
      '<h3 class="set-head">Little Farmers (for children)</h3><label class="check-row"><input type="checkbox" data-set="little"' + (s.little ? ' checked' : '') + '> Little Farmers mode: easy and gentle</label>' +
      '<p class="sub small">Crops never wilt, half the tiredness, no passing out, the yellow arrow every day, bigger buttons and a break reminder every 40 minutes. Turning it off, sharing or saving a picture, exporting, importing and deleting farms need a grown-up.</p>' +
      '<h3 class="set-head">Privacy &amp; safety</h3><p class="sub small privacy-note">Oasis Days collects nothing. No account, no ads, no chat, no tracking and no links out of the game. Your farm and your names are saved only on this device. A farm photo goes to somebody only when you press Share and choose who; there is no name on it.</p>' +
      // save backup: move the game to another computer (save.js / ui-save.js)
      '<h3 class="set-head">' + T('backupTitle') + '</h3><div class="row backup-row">' + btn('export', 'exportSave', 'primary') + btn('import', 'importSave') + '</div>' +
      '<p class="sub small">' + T('backupNote') + '</p><div class="row">' + btn('back', 'back') + '</div>');
  };
  UI.openSettings = UI.openSound;
  function onModalInput(e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-set');
    if (!k) return;
    if (k === 'muted') OD.Audio.set('muted', e.target.checked);
    else if (k === 'realTime') OD.Audio.set('realTime', e.target.checked);
    else if (k === 'little') {                        // v2.0: switching it on is free, switching it off needs a grown-up
      if (e.target.checked) OD.Audio.set('little', true);
      else { e.target.checked = true; OD.Kids.gate('Turn Little Farmers mode off?', function () { OD.Audio.set('little', false); UI.openSound(); }); }
    }
    else if (OD.Lessons && OD.Lessons.onSet(k, e.target)) { /* v5.1: camel lessons (lessons.js) */ }
    else if (OD.Touch && OD.Touch.onSet(k, e.target)) { /* v5.0.2: thumb stick, buzz, full screen (touch.js) */ }
    else if (k === 'easyHands') { if (OD.Easy) OD.Easy.set(e.target.checked); UI.refreshHotbar(); }
    else if (k === 'rich') { OD.Audio.set('rich', e.target.checked); if (OD.Depth) OD.Depth.slow = 0; }
    else if (k === 'closeCam') { OD.Audio.set('closeCam', e.target.checked); if (OD.Render.snapCamera && OD.Game.mode === 'play') OD.Render.snapCamera(); }
    else {
      OD.Audio.set(k, e.target.value / 100);
      var v = el['modal-box'].querySelector('[data-val="' + k + '"]');
      if (v) v.textContent = e.target.value + '%';
      if (k === 'sfx' && e.type === 'change') OD.Audio.play('click');
    }
    if (OD.Game.state) OD.Game.state.settings = JSON.parse(JSON.stringify(OD.Audio.settings));
  }

  /* ---------------- Oasis Restoration panel ---------------- */
  UI.openRestore = function () {
    var s = OD.Game.state, rows = '';
    OD.GOALS.forEach(function (g, i) {
      var done = s && s.restore.done[g.id], p = s ? OD.Oasis.progress(s, g.id) : 0, status, extra = '';
      if (g.soon) status = '<span class="soon">' + T('comingSoon') + '</span>';
      else if (done) status = '<span class="done">' + T('goalDone') + '</span>';
      else {
        status = '<span class="pct">' + Math.round(p * 100) + '%</span>';
        extra = '<div class="need">' + T('stillNeeded', { need: OD.Oasis.listNeed(OD.Oasis.remaining(s, g.id)) || '—' }) + ' ' + T('deliverAt') + '</div>';
      }
      rows += '<div class="goal' + (g.soon ? ' soon' : '') + (done ? ' done' : '') + '"><div class="goal-n">' + (i + 1) + '</div>' +
        '<div class="goal-main"><div class="goal-title">' + OD.esc(g.title) + status + '</div><div class="goal-desc">' + OD.esc(g.desc) + '</div>' +
        bar(g.soon ? 0 : p, done ? 'full' : '') + extra + '</div></div>';
    });
    open('restore', title('restoration') + '<p class="sub small">' + T('restoreIntro') + '</p>' + rows +
      '<div class="row">' + btn('back', 'back', 'primary') + '</div>');
  };

  /* ---------------- a villager talks, then `then()` runs ---------------- */
  UI.openTalk = function (who, text, then) {
    var p = OD.PEOPLE[who];
    UI.talkThen = then || null;
    OD.Audio.play('talk');
    open('talk', '<div class="talk">' + portrait(who) + '<div><div class="talk-name">' + OD.esc(p.name) +
      ' <span class="small">' + OD.esc(p.role) + '</span></div><p class="talk-text">“' + OD.esc(String(text).replace(/\{camel\}/g, OD.Game.state ? OD.Game.state.camel.name : C.camelName)) + '”</p></div></div>' +
      '<div class="row">' + btn('talkok', 'ok', 'primary') + '</div>');
  };
  UI.talkOk = function () { var f = UI.talkThen; UI.talkThen = null; UI.close(); if (f) f(); };

  /* keyboard inside menus: arrows move between buttons (and change sliders), Space/Enter press,
   * Esc goes back; in the camel's name box typing works normally and Enter confirms */
  UI.onKey = function (e) {
    var act = document.activeElement;
    if (act && act.tagName === 'INPUT' && act.type === 'text') {
      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        // the button next to the box (Settings: "Save names"), otherwise the main button
        var row = act.closest('.row'), p = (row && row.querySelector('button.primary')) || el['modal-box'].querySelector('button.primary');
        if (p) p.click();
      }
      if (e.code === 'Escape') { e.preventDefault(); act.blur(); if (!e.repeat) UI.dismiss(false); }
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat) UI.dismiss(false); return; }
    if (e.code === 'KeyM' && UI.modal === 'map') { e.preventDefault(); UI.close(); return; }
    if (act && act.type === 'range' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) return;
    var nav = { ArrowDown: 1, ArrowRight: 1, KeyS: 1, KeyD: 1, ArrowUp: -1, ArrowLeft: -1, KeyW: -1, KeyA: -1 }[e.code];
    var list = Array.prototype.slice.call(el['modal-box'].querySelectorAll('button:not([disabled]):not(.x-close), input:not([type=file])'));
    if (!list.length) return;
    if (nav) {
      e.preventDefault();
      var i = list.indexOf(act);
      i = i < 0 ? 0 : (i + nav + list.length) % list.length;
      list[i].focus({ preventScroll: true });
    } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyJ') {
      e.preventDefault();
      if (e.repeat) return;
      var f = list.indexOf(act) >= 0 ? act : list[0];
      if (f.type === 'range') return;
      f.click();
    }
  };

  /* fade to black while the night passes */
  UI.fadeScale = 1;    // the self-test makes fades shorter
  UI.fadeSleep = function (cb) {
    var k = UI.fadeScale, P = OD.Game.player;
    UI.fading = true;
    UI.hideSpeech();
    if (P) P.sleeping = true;                    // v1.6: the farmer lies down on the bedroll while the screen fades
    el.fade.classList.remove('quick');
    el.fade.classList.add('on');
    setTimeout(function () {
      cb();
      if (P) P.sleeping = false;
      setTimeout(function () { el.fade.classList.remove('on'); UI.fading = false; }, 350 * k);
    }, 750 * k);
  };
  /* quick fade when walking to another place */
  UI.fadeTravel = function (cb) {
    var k = UI.fadeScale;
    UI.fading = true;
    el.fade.classList.add('quick', 'on');
    setTimeout(function () {
      cb();
      setTimeout(function () { el.fade.classList.remove('on'); setTimeout(function () { el.fade.classList.remove('quick'); UI.fading = false; }, 200 * k); }, 60 * k);
    }, 260 * k);
  };
})(window.OD);
