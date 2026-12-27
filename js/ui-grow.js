/* Oasis Days — v5.0 "The Village Grows": one window for every site (phone landscape first).
 *   the project being built   its picture, the stage, what it still needs, what you have, one button: Give what I have
 *   a later project           what will stand here, and what comes first
 *   a finished building       what it gives you (the new well: one button, Drink)
 *   always                    the three projects and where each one stands
 * Rules: grow.js. */
(function (OD) {
  'use strict';
  var GU = OD.GrowUI = {}, UI = OD.UI;
  function Gr() { return OD.Grow; }
  function cfg() { return OD.GROW; }
  function e(t) { return OD.esc(t); }
  function iconOf(kind) { return UI.icon(kind === 'coins' ? 'coin' : kind); }
  function thing(kind) { var w = kind === 'coins' ? 'coins' : kind === 'stone' ? 'stones' : kind === 'wood' ? 'palm wood' : OD.CROPS[kind].plural; return w.charAt(0).toUpperCase() + w.slice(1); }
  function pic(id, stage) { return '<canvas class="grow-pic" data-grow="' + id + '" data-stage="' + stage + '" width="128" height="112"></canvas>'; }

  function building(s, id) {
    var p = Gr().project(id), n = Gr().stage(s, id), st = Gr().stageDef(s), h = '';
    h += '<div class="grow-top">' + pic(id, n) + '<div><div class="grow-step">Step ' + (n + 1) + ' of ' + p.stages.length + ': ' + e(st.name) + '</div><p class="sub">' +
      (Gr().ready(s) ? 'Everything is here. The neighbours build it tonight.' : Gr().started(s) ? 'The neighbours build it the night everything is here. They bring a little every morning.' :
        'The neighbours build it the night everything is here. Give something and they bring a little too.') + '</p></div></div>';
    h += '<div class="grow-needs">';
    Gr().needs(s).forEach(function (q) {
      h += '<div class="shop-row' + (q.left ? '' : ' grow-full') + '">' + iconOf(q.kind) + '<div class="name">' + e(thing(q.kind)) +
        '<span class="small">' + (q.left ? 'You have ' + q.have + (q.kind === 'coins' || q.kind === 'stone' || q.kind === 'wood' ? '' : ' with you') + '.' : 'All here.') + '</span></div>' +
        '<b class="fair-num">' + q.given + ' / ' + q.need + '</b></div>';
    });
    h += '</div>';
    if (!Gr().ready(s)) h += '<div class="row">' + UI.btn('growgive', '', 'primary', null, !Gr().canGive(s), null, 'Give what I have') + '</div>';
    return h;
  }
  function later(s, id) {
    var p = Gr().project(id), first = Gr().project(Gr().cur(s));
    return '<div class="grow-top">' + pic(id, 0) + '<div><div class="grow-step">Not begun yet</div><p class="sub">The village hopes to build ' + e(p.name.toLowerCase()) + ' here. First comes ' + e(first.name.toLowerCase()) + '.</p></div></div>';
  }
  function finished(s, id) {
    var p = Gr().project(id), h = '<div class="grow-top">' + pic(id, p.stages.length) + '<div><div class="grow-step">Finished</div><p class="sub">You and the neighbours built this. ' + e(p.perk) + '</p></div></div>';
    if (id === 'well') h += '<div class="row">' + UI.btn('growdrink', '', 'primary', null, !Gr().canDrink(s), null, Gr().canDrink(s) ? 'Drink' : 'You had your drink today') + '</div>';
    return h;
  }
  function all(s) {
    var cur = Gr().cur(s), h = '<div class="grow-list"><b>' + Gr().count(s) + ' of ' + cfg().order.length + ' built:</b>';
    cfg().order.forEach(function (id) {
      var p = Gr().project(id), done = Gr().built(s, id);
      h += '<span class="grow-item' + (done ? ' done' : id === cur ? ' now' : '') + '">' + e(p.name) + ': ' + (done ? 'built' : id === cur ? 'step ' + (Gr().stage(s, id) + 1) + ' of ' + p.stages.length : 'later') + '</span>';
    });
    return h + '</div>';
  }

  GU.open = function (id) {
    var s = OD.Game.state, p = Gr().project(id); if (!p) return null;
    Gr().get(s); GU.id = id;
    var body = Gr().built(s, id) ? finished(s, id) : id === Gr().cur(s) ? building(s, id) : later(s, id);
    UI.open('grow', '<h2>' + e(p.name) + '</h2>' + body + all(s) + '<div class="row">' + UI.btn('close', 'close') + '</div>');
    Array.prototype.forEach.call(document.querySelectorAll('#modal-box canvas.grow-pic'), function (cv) { OD.GrowArt.picture(cv, cv.getAttribute('data-grow'), +cv.getAttribute('data-stage')); });
    return 'grow';
  };

  var extra0 = UI.onModalClickExtra;
  UI.onModalClickExtra = function (a, arg) {
    if (a === 'growgive') { Gr().give(); GU.open(GU.id); return true; }
    if (a === 'growdrink') { Gr().drink(); GU.open(GU.id); return true; }
    return extra0 ? extra0(a, arg) : false;
  };
})(window.OD);
