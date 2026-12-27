/* Oasis Days — v4.8 "The Season Fair": the fair board's one window (phone landscape first).
 *   before the fair   when it is, your best show crop so far, what your camel would score today
 *   on the day        the same, and one button: Show them to the judges
 *   after             both contests with all four entries in order, your ribbon and gift
 *   always            every ribbon you have won
 * Rules: fair.js. */
(function (OD) {
  'use strict';
  var FU = OD.FairUI = {}, UI = OD.UI;
  function F() { return OD.Fair; }
  function cfg() { return OD.FAIR; }
  function e(t) { return OD.esc(t); }
  function pl(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function ribbonIcon(id) { return '<canvas class="icon" data-icon="ribbon_' + id + '" width="16" height="16"></canvas>'; }
  var KINDS = ['carrot', 'watermelon', 'dates', 'pumpkin', 'camel'];
  function kindName(k) { return k === 'camel' ? 'Camel beauty show' : k === 'dates' ? 'Date bunch' : OD.CROPS[k].name; }
  function cropWord(sh) { return sh.word; }

  /* the two contests before the judging */
  function entries(s) {
    var sh = F().show(s), b = F().best(s), pts = F().camelScore(s), c = s.camel, tips = [];
    if (c.fedDay !== s.day) tips.push('feed her'); if (c.petDay !== s.day) tips.push('pet her');
    return '<div class="shop-row">' + UI.icon(sh.crop) + '<div class="name">' + e(sh.title) +
      '<span class="small">' + (b ? 'Your best this season. Every ' + e(cropWord(sh)) + ' you pick is measured.' : 'Pick a ' + e(cropWord(sh)) + ' this season to enter. Every one you pick is measured.') +
      (OD.CROPS[sh.crop].tree ? '' : ' Rich soil grows bigger ones.') + '</span></div>' + (b ? '<b class="fair-num">' + b + ' ' + sh.unit + '</b>' : '') + '</div>' +
      '<div class="shop-row"><canvas class="fair-camel" data-portrait="camel" width="64" height="64"></canvas><div class="name">' + e(cfg().camel.title) +
      '<span class="small">What ' + e(c.name) + ' would get today, of 100. ' + (tips.length ? (F().isDay(s) ? 'For more points: ' + tips.join(' and ') + ' today.' : 'For more points on the fair day: ' + tips.join(' and ') + ' that day.') : 'She is fed and petted today.') + ' A happy camel shines.</span></div>' +
      '<b class="fair-num">' + pl(pts, 'point', 'points') + '</b></div>';
  }
  /* both contests after the judging: all four entries in order */
  function results(s) {
    var f = F().get(s), h = '';
    F().results(s).forEach(function (c) {
      var mine = f.last.res.filter(function (q) { return q.id === c.id; })[0], rows = F().rivals(s, c.id).map(function (q) { return { name: q.name, v: q.v, me: false }; });
      rows.sort(function (a, b) { return b.v - a.v; });
      if (mine && mine.rank >= 0) rows.splice(mine.rank, 0, { name: c.id === 'camel' ? s.camel.name : 'You', v: mine.v, me: true });      // the place you were given
      h += '<div class="fair-col"><h3 class="stand-h">' + e(c.title) + '</h3>';
      if (!mine || mine.rank < 0) h += '<p class="sub small">You had none to show this season. Next year!</p>';
      rows.forEach(function (q, i) {
        var rb = cfg().ribbons[Math.min(i, cfg().ribbons.length - 1)];
        h += '<div class="shop-row fair-row' + (q.me ? ' me' : '') + '">' + ribbonIcon(rb.id) + '<div class="name">' + e(q.name) + '<span class="small">' + e(rb.place) + (q.me ? ' · ' + e(rb.name) + ': +' + rb.coins + ' coins' + (c.id === 'show' && rb.id === 'gold' && !OD.CROPS[c.kind].tree ? ' and ' + cfg().goldSeeds + ' seeds' : '') : '') + '</span></div>' +
          '<b class="fair-num">' + q.v + ' ' + e(c.unit) + '</b></div>';
      });
      h += '</div>';
    });
    return '<div class="fair-cols">' + h + '</div>';
  }
  function wall(s) {
    var h = '', any = false;
    KINDS.forEach(function (k) {
      var got = cfg().ribbons.filter(function (rb) { return F().count(s, k, rb.id) > 0; }); if (!got.length) return; any = true;
      h += '<div class="fair-kind"><b>' + e(kindName(k)) + '</b>' + got.map(function (rb) { return '<span class="fair-rb" title="' + e(rb.name) + '">' + ribbonIcon(rb.id) + '× ' + F().count(s, k, rb.id) + '</span>'; }).join('') + '</div>';
    });
    return '<h3 class="stand-h">Your ribbons' + (any ? ' (' + F().total(s) + ')' : '') + '</h3>' + (any ? '<div class="fair-wall">' + h + '</div>' : '<p class="sub small">No ribbons yet. They will hang here for good.</p>');
  }

  FU.open = function () {
    var s = OD.Game.state, f = F().get(s), x = OD.Season.of(s), left = F().daysLeft(s), done = F().done(s) && f.last && f.last.key === F().key(s), h;
    if (done) h = '<p class="sub">The judges have looked at everything. ' + (F().lastList(s).length ? '<b>You won: ' + e(F().lastList(s).join(', ')) + '.</b> ' : '') + 'The next fair is next season.</p>' + results(s);
    else if (left === 0) h = '<p class="sub"><b>The fair is today!</b> Three neighbours have brought their best too.</p>' + entries(s) +
      '<div class="row">' + UI.btn('fairjudge', '', 'primary', null, false, null, 'Show them to the judges') + '</div>';
    else if (left > 0) h = '<p class="sub">The fair is on day ' + cfg().day + ' of every season: in ' + pl(left, 'day', 'days') + '. If you cannot come, Uncle Saeed shows your things for you.</p>' + entries(s);
    else h = '<p class="sub">This season\'s fair is over. The next one is on day ' + cfg().day + ' of next season.</p>';
    UI.open('fair', '<h2>The Season Fair <span class="fair-season">' + e(x.short) + '</span></h2>' + h + wall(s) + '<div class="row">' + UI.btn('close', 'close') + '</div>');
    return 'fair';
  };

  var extra0 = UI.onModalClickExtra;
  UI.onModalClickExtra = function (a, arg) {
    if (a === 'fairjudge') { var s = OD.Game.state; if (F().isDay(s)) F().judge(s, false); FU.open(); return true; }
    return extra0 ? extra0(a, arg) : false;
  };
})(window.OD);
