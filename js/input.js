/* Oasis Days — keyboard and touch input.
 * held: directions currently pressed.  actions: one-shot commands queued for the game. */
(function (OD) {
  'use strict';

  var Input = OD.Input = {
    held: { up: false, down: false, left: false, right: false },
    order: [],      // most recent direction last (decides facing on diagonals)
    actions: [],
    setHeld: function (dir, on) {
      Input.held[dir] = on;
      Input.order = Input.order.filter(function (d) { return d !== dir; });
      if (on) Input.order.push(dir);
    },
    push: function (a) { Input.actions.push(a); },
    take: function () { var a = Input.actions; Input.actions = []; return a; },
    clear: function () {
      Object.keys(Input.held).forEach(function (k) { Input.held[k] = false; });
      Input.order = []; Input.actions = [];
    }
  };

  var DIRS = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right'
  };
  var ACTS = {
    Space: 'action', Enter: 'action', NumpadEnter: 'action', KeyJ: 'action', KeyZ: 'action',
    KeyQ: 'prev', KeyE: 'next', Escape: 'menu', KeyP: 'menu', KeyM: 'map',
    Digit1: 'slot0', Digit2: 'slot1', Digit3: 'slot2', Digit4: 'slot3', Digit5: 'slot4', Digit6: 'slot5',
    Digit7: 'slot6', Digit8: 'slot7', Digit9: 'slot8', Digit0: 'slot9',
    Tab: 'pouch'                    // v1.8.2: the seed pouch
  };

  window.addEventListener('keydown', function (e) {
    if (OD.UI && OD.UI.isOpen()) { OD.UI.onKey(e); return; }
    var d = DIRS[e.code], a = ACTS[e.code];
    if (d) { if (!e.repeat) Input.setHeld(d, true); e.preventDefault(); }
    else if (a) { if (!e.repeat) Input.push(a); e.preventDefault(); }
  });
  window.addEventListener('keyup', function (e) {
    var d = DIRS[e.code];
    if (d) Input.setHeld(d, false);
  });
  window.addEventListener('blur', function () { Input.clear(); });

  /* Touch / mouse buttons: elements with data-dir hold a direction, data-act sends a command. */
  Input.bindTouch = function (root) {
    root.querySelectorAll('[data-dir]').forEach(function (el) {
      var dir = el.getAttribute('data-dir');
      function on(e) { e.preventDefault(); el.classList.add('held'); Input.setHeld(dir, true); if (el.setPointerCapture) try { el.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } }
      function off() { el.classList.remove('held'); Input.setHeld(dir, false); }
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('lostpointercapture', off);
    });
    root.querySelectorAll('[data-act]').forEach(function (el) {
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        el.classList.add('held');
        if (OD.UI && OD.UI.isOpen()) {
          if (el.getAttribute('data-act') === 'menu') OD.UI.dismiss(false);   // MENU closes the open window
          return;
        }
        Input.push(el.getAttribute('data-act'));
      });
      function up() { el.classList.remove('held'); }
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    });
    root.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };
})(window.OD);
