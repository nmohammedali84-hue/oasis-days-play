/* Oasis Days — start-up, screen fitting and the main loop. */
(function (OD) {
  'use strict';

  var STAGE_W = OD.VIEW_W * 3, STAGE_H = 800, TOUCH_PAD = 210;      // v1.9.5: wider on wide screens (more tiles)
  var canvas, ctx, stage, wrap;
  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  var params = new URLSearchParams(location.search);
  var selfTest = !!OD.SelfTest && (params.has('selftest') || params.has('self-test') || /self-?test/.test(location.hash));   // v5.0.3: the public copy has no test
  if (params.has('touch')) isTouch = true;
  OD.isTouch = isTouch;
  OD.isSelfTest = selfTest;                      // v1.7.2: the self-test plays at the old camera distance

  /* v2.3 "Full Screen": the stage takes the window's shape (the view gets wider or narrower), so the game
     fills the whole page; on phones the arrow pad and buttons float over the edges of the picture */
  function setViewW(vw) {
    if (vw === OD.VIEW_W && canvas.width === vw * OD.RES) return;
    OD.VIEW_W = vw; OD.VIEW_TILES_W = Math.floor(vw / OD.TILE); STAGE_W = vw * 3;
    canvas.width = vw * OD.RES; canvas.height = OD.VIEW_H * OD.RES; ctx.imageSmoothingEnabled = false;
    ['stage', 'hud-top', 'world', 'view', 'bubbles'].forEach(function (id) { var e = document.getElementById(id); if (e) e.style.width = STAGE_W + 'px'; });
    (OD.viewResize || []).forEach(function (f) { try { f(); } catch (e) {} });
    if (OD.Render && OD.Render.snapCamera && OD.Game && OD.Game.state && OD.Map) try { OD.Render.snapCamera(); } catch (e) {}
  }
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var portrait = h > w;
    var availH = h - (isTouch && portrait ? TOUCH_PAD : 0);
    if (!selfTest) setViewW(OD.viewWFor(w, availH));
    document.documentElement.style.setProperty('--padk', '1');
    var k = Math.min(w / STAGE_W, availH / STAGE_H);
    stage.style.transform = 'scale(' + k + ')';
    wrap.style.width = Math.floor(STAGE_W * k) + 'px';
    wrap.style.height = Math.floor(STAGE_H * k) + 'px';
    wrap.style.marginTop = Math.max(0, Math.floor((availH - STAGE_H * k) / 2)) + 'px';
    document.body.classList.toggle('portrait', portrait);
    document.body.classList.toggle('phone-land', isTouch && !portrait && h < 560);   // v2.2: bigger HUD text on phones held sideways
  }

  function boot() {
    if (window.top !== window.self && !selfTest && !/\.itch\.zone$/.test(location.hostname)) {   // itch.io plays games in its own frame      // v5.0.3: inside another site's frame: offer the game's own page only
      var a = document.createElement('a'); a.href = location.href; a.target = '_top'; a.textContent = 'Open Oasis Days'; a.className = 'btn primary';
      a.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:99'; document.body.innerHTML = ''; document.body.appendChild(a); return;
    }
    canvas = document.getElementById('view');
    canvas.width = OD.VIEW_W * OD.RES; canvas.height = OD.VIEW_H * OD.RES;   // 2x pixels for fine detail
    ['stage', 'hud-top', 'world', 'view', 'bubbles'].forEach(function (id) { var e = document.getElementById(id); if (e) e.style.width = STAGE_W + 'px'; });   // v1.9.5
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    stage = document.getElementById('stage');
    wrap = document.getElementById('wrap');
    document.body.classList.toggle('touch', isTouch);
    OD.Input.bindTouch(document.getElementById('touch'));
    OD.UI.init();
    OD.UI.initSave();
    OD.Save.bindPage();          // save when the page is hidden or closed
    window.addEventListener('resize', fit);
    fit();

    // v1.6: the sprite sheets (PNG). The game can start before they arrive (older drawings
    // stand in for a moment); the self-test waits for them.
    if (selfTest) {
      OD.Game.saveKey = OD.CONFIG.saveKey + '.selftest';
      OD.Sprites.load(function () { OD.SelfTest.run(); });
    } else {
      OD.Sprites.load();
      OD.UI.openTitle();
    }

    var lastT = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
      lastT = now;
      // the self-test may run the game a little faster while walking (never in normal play)
      var steps = OD.testSpeed && OD.Game.state && !OD.Game.state.camel.riding ? OD.testSpeed : 1;
      for (var i = 0; i < steps; i++) OD.Game.update(dt);
      if (OD.Life) OD.Life.update(dt, OD.Game);          // birds, butterflies, dust, smoke, clouds (v1.3)
      ctx.setTransform(OD.RES, 0, 0, OD.RES, 0, 0);
      ctx.imageSmoothingEnabled = false;
      OD.Render.draw(ctx, OD.Game);
      OD.UI.updateHud(OD.Game);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.OD);
