/* Oasis Days — v1.9.2 autoplay, v1.9.3 "Watch & Learn": what you see while the demo plays.
 *   - the title screen button "Watch & Learn" (with "See how to farm, sell and grow – then take over"
 *     under it) and the Menu button "Watch & Learn" (the demo farm, or "Play my farm" after a question)
 *   - the first time ever: a short intro card ("This farm plays by itself so you can learn…")
 *   - the panel "Now:": the action in bold and a one-line reason, the six lessons as a progress row
 *     (tap a number to jump to that lesson), today's plan as a checklist, coins today,
 *     speed x1 / x2 / x4, Pause, Step, Take over, Back to my farm
 *   - any key or tap outside the panel asks "Take over?"
 *   - the "Today's lesson" card every morning, and "Demo style" in Settings
 * The demo's brain: bot.js. Its words and lessons: data-bot.js. */
(function (OD) {
  'use strict';
  var UI = OD.UI, Bot = OD.Bot, B = OD.BOT, btn = UI.btn, T = UI.T;
  var $ = function (id) { return document.getElementById(id); };
  function esc(x) { return OD.esc(String(x)); }
  function S() { return OD.Game.state; }
  function camelTxt(x) { var s = S(); return String(x).replace(/\{camel\}/g, s ? s.camel.name : 'the camel'); }

  /* ---------- the panel ---------- */
  var panel = null;
  function build() {
    panel = document.createElement('div'); panel.id = 'bot-panel'; panel.setAttribute('aria-live', 'polite');
    $('world').appendChild(panel);
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-bot]'); if (!b) return;
      var a = b.getAttribute('data-bot'), arg = b.getAttribute('data-arg');
      OD.Audio.play('click');
      if (a === 'speed') Bot.speed = +arg;
      else if (a === 'pause') Bot.paused = !Bot.paused;
      else if (a === 'step') { Bot.paused = true; Bot.step(); }
      else if (a === 'lesson') Bot.goLesson(+arg);
      else if (a === 'ask') Bot.asking = true;
      else if (a === 'yes') { Bot.asking = false; Bot.takeOver(); }
      else if (a === 'keep') Bot.asking = false;
      else if (a === 'mine') Bot.backToMine();
      UI.botRender(true);
    });
  }
  UI.botPanel = function (on) { if (!panel) build(); panel.classList.toggle('show', !!on); document.body.classList.toggle('bot-on', !!on); UI.botRender(true); };
  /* the lesson row: 1-6, ticked when seen, the current one marked */
  function lessonsHtml() {
    var cur = Bot.lessonNow(), L = OD.BOT_LESSONS, note = Bot.note && Date.now() - Bot.note.at < B.noteSeconds * 1000 ? Bot.note : null;
    var row = L.map(function (l) {
      var cls = 'bot-les' + (Bot.learned[l.n] ? ' done' : '') + (cur === l.n ? ' now' : '');
      return '<button type="button" class="' + cls + '" data-bot="lesson" data-arg="' + l.n + '" title="Lesson ' + l.n + ': ' + esc(l.name) + ' (tap to jump there)">' + (Bot.learned[l.n] ? '✓' : l.n) + '</button>';
    }).join('');
    var seen = L.filter(function (l) { return Bot.learned[l.n]; }).length, line;
    if (note) line = '<b>Lesson ' + note.n + ' · ' + esc(L[note.n - 1].name) + '</b><span>' + esc(note.text) + '</span>';
    else if (cur) line = '<b>Lesson ' + cur + ' of ' + L.length + ' · ' + esc(L[cur - 1].name) + '</b><span>' + esc(camelTxt(L[cur - 1].intro)) + '</span>';
    else line = '<b>' + seen + ' of ' + L.length + ' lessons seen</b><span>' + esc(OD.BOT_LESSON_NOTES.all) + '</span>';
    return '<div class="bot-lessons"><span class="bot-les-label">' + T('demoLessons') + ' ' + seen + '/' + L.length + '</span>' + row + '</div><div class="bot-les-line' + (note ? ' note' : '') + '">' + line + '</div>';
  }
  var lastHtml = '';
  UI.botRender = function (force) {
    if (!panel || !Bot.active) return;
    var s = S(); if (!s) return;
    var say = Bot.say || { what: 'Thinking…', why: '' }, earned = s.coins - (Bot.day ? Bot.day.coins0 : s.coins);
    var plan = Bot.plan().map(function (p) { return '<li class="' + (p.done ? 'done' : '') + (p.now ? ' now' : '') + '">' + (p.done ? '✓' : (p.now ? '▸' : '·')) + ' ' + esc(p.text) + '</li>'; }).join('');
    var sp = B.speeds.map(function (n) { return '<button type="button" class="bot-btn' + (Bot.speed === n ? ' on' : '') + '" data-bot="speed" data-arg="' + n + '">x' + n + '</button>'; }).join('');
    // while a window is open the panel becomes one slim bar above it: "Now:" + the action in bold + the reason
    var html = '<div class="bot-head"><span class="bot-badge">▶</span><b>' + T('demoNow') + '</b>' +
      '<span class="bot-head-act"><b>' + esc(say.what) + '</b>' + (say.why ? ' — ' + esc(say.why) : '') + '</span><span class="bot-style">' + esc(B.styles[Bot.style].name) + (Bot.mode === 'own' ? ' · your farm' : ' · ' + T('demoSlot').toLowerCase()) + '</span></div>' +
      '<div class="bot-now"><b>' + esc(say.what) + '</b>' + (say.why ? '<span>' + esc(say.why) + '</span>' : '') + '</div>' +
      lessonsHtml() +
      '<ul class="bot-plan">' + plan + '</ul>' +
      '<div class="bot-coins">Day ' + s.day + ', ' + UI.clockText(s.minute) + ' · coins today <b>' + (earned >= 0 ? '+' : '−') + Math.abs(earned) + '</b> (' + s.coins + ')</div>' +
      (Bot.asking ? '<div class="bot-ask"><b>' + T('demoTake') + '</b><span>' + T('demoTakeQ') + '</span><div class="bot-row"><button type="button" class="bot-btn primary" data-bot="yes">' + T('demoYes') + '</button><button type="button" class="bot-btn" data-bot="keep">' + T('demoKeep') + '</button></div></div>' :
        '<div class="bot-row">' + sp + '<button type="button" class="bot-btn" data-bot="pause">' + (Bot.paused ? '▶ Play' : '❚❚ Pause') + '</button><button type="button" class="bot-btn" data-bot="step">Step</button></div>' +
        '<div class="bot-row"><button type="button" class="bot-btn primary" data-bot="ask">Take over</button><button type="button" class="bot-btn" data-bot="mine">' + (Bot.mode === 'own' ? 'Stop the demo' : 'Back to my farm') + '</button></div>');
    document.body.classList.toggle('modal-open-bot', UI.isOpen());
    if (force || html !== lastHtml) { lastHtml = html; panel.innerHTML = html; }
  };
  setInterval(function () { if (Bot.active) UI.botRender(); }, 200);

  /* ---------- any key or tap (outside the panel) asks "Take over?" ---------- */
  function interrupt(e) {
    if (!Bot.active || OD.Game.mode !== 'play') return;
    var node = e.target && e.target.nodeType ? e.target : null;
    if (panel && node && panel.contains(node)) return;
    if (UI.modal === 'demointro') {                                                     // the intro card: any key or tap starts watching
      if (e.type === 'keydown' || !(node && $('modal').contains(node))) { UI.close(); Bot.intro = false; e.preventDefault(); e.stopImmediatePropagation(); UI.botRender(true); }
      return;
    }
    if (UI.modal === 'demoday' && node && $('modal').contains(node)) return;           // the lesson card's own button
    if (e.type === 'keydown') {
      if (Bot.asking) { if (e.code === 'Enter') { Bot.asking = false; Bot.takeOver(); } else if (e.code === 'Escape') Bot.asking = false; }
      else Bot.asking = true;
    } else if (!Bot.asking) Bot.asking = true;
    e.preventDefault(); e.stopImmediatePropagation();
    UI.botRender(true);
  }
  window.addEventListener('keydown', interrupt, true);
  document.addEventListener('pointerdown', interrupt, true);

  /* ---------- the intro card (the first time only) ---------- */
  UI.openDemoIntro = function () {
    UI.open('demointro', '<h2>' + T('demoWatch') + '</h2><div class="talk small-talk"><span class="bot-badge big">▶</span><div>' +
      '<p class="sub"><b>' + T('demoIntro') + '</b></p>' +
      '<ol class="demo-lessons">' + OD.BOT_LESSONS.map(function (l) { return '<li>' + esc(l.name) + '</li>'; }).join('') + '</ol>' +
      '<p class="sub small">The panel shows each step and why. Tap a lesson number there to jump to it.</p></div></div>' +
      '<div class="row">' + btn('demointrogo', 'demoIntroGo', 'primary') + '</div>');
  };

  /* ---------- the "Today's lesson" card ---------- */
  function list(o, unit) {
    var keys = Object.keys(o).filter(function (k) { return o[k] > 0; });
    if (!keys.length) return 'nothing';
    return keys.map(function (k) { var n = o[k], d = OD.CROPS[k]; return n + ' ' + (k === 'alfalfaFeed' ? 'alfalfa feed' : (d ? (n === 1 ? d.name : d.plural).toLowerCase() : k) + (unit ? (n === 1 ? unit.replace(/s$/, '') : unit) : '')); }).join(', ');
  }
  UI.openBotCard = function (d) {
    var diff = d.coins1 - d.coins0, L = OD.BOT_LESSONS, seen = L.filter(function (l) { return Bot.learned[l.n]; });
    UI.open('demoday', '<h2>' + T('demoDay') + ' · day ' + d.n + '</h2><div class="talk small-talk"><span class="bot-badge big">★</span><div>' +
      '<p class="sub"><b>Harvested:</b> ' + esc(list(d.harvested)) + '</p>' +
      '<p class="sub"><b>Sold:</b> ' + esc(list(d.soldN)) + (d.sold ? ' for ' + d.sold + ' coins' : '') + (d.delivered ? ' · ' + d.delivered + ' order' + (d.delivered > 1 ? 's' : '') + ' delivered' : '') + '</p>' +
      '<p class="sub"><b>Bought:</b> ' + esc(list(d.bought, ' seeds').replace('alfalfa feed seeds', 'alfalfa feed')) + '</p>' +
      '<p class="sub"><b>Coins:</b> ' + d.coins0 + ' → ' + d.coins1 + ' (' + (diff >= 0 ? '+' : '−') + Math.abs(diff) + ')</p>' +
      '<p class="sub"><b>Lessons seen:</b> ' + seen.length + ' of ' + L.length + (seen.length ? ' (' + esc(seen.map(function (l) { return l.name; }).join(', ')) + ')' : '') + '</p></div></div>' +
      '<p class="sub bot-tip"><b>Tip:</b> ' + esc(d.tip) + '</p><div class="row">' + btn('democard', '', 'primary', null, false, null, 'Continue') + '</div>');
  };

  /* ---------- the title screen and the Menu ---------- */
  var openTitle0 = UI.openTitle;
  UI.openTitle = function () {
    if (Bot.active) Bot.stop();
    openTitle0.apply(this, arguments);
    var col = document.querySelector('#modal-box .col'), ref = col && col.querySelector('[data-ui="load"]');
    if (col) {
      var w = document.createElement('div');
      w.innerHTML = btn('demowatch', 'demoWatch') + '<p class="sub small demo-sub">' + T('demoWatchSub') + '</p>';
      var at = ref ? ref.nextSibling : null;
      while (w.firstChild) col.insertBefore(w.firstChild, at);
    }
  };
  var openPause0 = UI.openPause;
  UI.openPause = function () {
    openPause0.apply(this, arguments);
    var col = document.querySelector('#modal-box .col'), ref = col && col.querySelector('[data-ui="ptjournal"], [data-ui="journey"]');
    if (col) { var w = document.createElement('div'); w.innerHTML = btn('demolet', 'demoWatch'); col.insertBefore(w.firstChild, ref ? ref.nextSibling : null); }
  };
  UI.openDemoChoice = function () {
    UI.confirmBack = null;
    UI.open('demochoice', '<h2>' + T('demoWatch') + '</h2><p class="sub">' + T('demoWatchSub') + '. The demo plays with exactly your rules — same energy, time, prices and limits — and walks through 6 short lessons. Any key or tap asks if you want to take over.</p>' +
      '<div class="col">' + btn('democopy', 'demoCopy', 'primary') + '<p class="sub small">It plays on a copy of this farm (the "Demo farm" save). Your farm stays exactly as it is.</p>' +
      btn('demoown', 'demoOwn', 'danger') + '<p class="sub small">It plays on your farm itself, and it is saved as it plays.</p></div>' +
      '<p class="sub small">' + T('demoStyle') + ': <b>' + esc(B.styles[Bot.style].name) + '</b> (change it in Settings).</p><div class="row">' + btn('back', 'back') + '</div>');
  };
  var sound0 = UI.openSound;
  UI.openSound = function () {
    sound0.apply(this, arguments);
    var rows = document.querySelectorAll('#modal-box > .row'), last = rows[rows.length - 1];
    if (!last) return;
    var w = document.createElement('div');
    w.innerHTML = '<h3 class="set-head">' + T('demoStyle') + ' (Watch &amp; Learn)</h3><div class="music-choice demo-style">' + Object.keys(B.styles).map(function (id) {
      return '<button type="button" class="tab' + (Bot.style === id ? ' on' : '') + '" data-ui="demostyle" data-arg="' + id + '">' + esc(B.styles[id].name) + '</button>';
    }).join('') + '</div><p class="sub small">' + esc(B.styles[Bot.style].note) + '</p>';
    while (w.firstChild) last.parentNode.insertBefore(w.firstChild, last);
  };
  UI.openSettings = UI.openSound;

  var click0 = UI.onModalClickRanch;
  UI.onModalClickRanch = function (a, arg) {
    switch (a) {
      case 'demowatch': Bot.watchFromTitle(); return true;
      case 'demolet': UI.openDemoChoice(); return true;
      case 'democopy': Bot.letPlay('copy'); return true;
      case 'demoown':
        UI.open('confirm', '<h2>' + T('demoOwn') + '</h2><p class="sub">' + T('demoOwnQ') + '</p><div class="row">' + btn('demoownyes', 'demoOwnYes', 'danger') + btn('back', 'cancel', 'primary') + '</div>');
        UI.confirmBack = UI.openDemoChoice; return true;
      case 'demoownyes': UI.confirmBack = null; Bot.letPlay('own'); return true;
      case 'demostyle': Bot.setStyle(arg); UI.openSound(); return true;
      case 'democard': UI.close(); Bot.card = null; return true;
      case 'demointrogo': UI.close(); Bot.intro = false; return true;
    }
    return click0 ? click0(a, arg) : false;
  };
})(window.OD);
