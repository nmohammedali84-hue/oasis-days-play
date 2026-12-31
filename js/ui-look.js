/* Oasis Days — v1.6 "Pixel Craft": the farmer's look window.
 * Opened from Settings (changes this farm's farmer) or, optionally, from the title screen
 * (sets the look for new farms; New game never asks). Skin tone (6), hair style (4) and colour
 * (5), shirt colour (6), hat on / off — palette swaps on the same sprites (see js/sprites.js). */
(function (OD) {
  'use strict';
  var UI = OD.UI, T = UI.T, btn = UI.btn, title = UI.title, D = OD.SPRITE_DATA, L = D.look;
  var TXT = { lookBtn: 'Farmer look', lookTitle: 'Your farmer\'s look', lookNoteTitle: 'This look is used for every new farm. You can change it later in Settings.',
    lookNoteGame: 'Only changes how your farmer looks. It is saved with this farm.', lookSkin: 'Skin tone', lookHairStyle: 'Hair style', lookHair: 'Hair colour',
    lookShirt: 'Shirt colour', lookHat: 'Straw hat', lookHatOn: 'On', lookHatOff: 'Off', lookChange: 'Change your farmer\'s look' };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
  function hex(id) { return OD.Sprites.hex[id]; }

  UI.openLook = function (from) {
    UI.lookFrom = from || UI.lookFrom || 'settings';
    var v = UI.lookFrom === 'title' ? OD.Look.saved() : OD.Look.current();
    function swatches(group, list, cur, colourOf) {
      return '<div class="look-row"><span class="lbl">' + T('look' + group) + '</span><div class="swatches">' + list.map(function (o, i) {
        var id = o.id !== undefined ? o.id : i, on = String(cur) === String(group === 'Skin' ? i : id);
        return '<button type="button" class="swatch' + (on ? ' on' : '') + '" data-ui="look" data-arg="' + { Skin: 'skin', Hair: 'hair', Shirt: 'shirt' }[group] + ':' + (group === 'Skin' ? i : id) + '" title="' + OD.esc(o.name) + '" aria-label="' + OD.esc(o.name) + '" style="background:' + colourOf(o) + '"></button>';
      }).join('') + '</div></div>';
    }
    var rows =
      swatches('Skin', L.skin.options, v.skin, function (o) { return hex(o.ramp[2]); }) +
      '<div class="look-row"><span class="lbl">' + T('lookHairStyle') + '</span><div class="swatches">' + L.hairStyle.options.map(function (o) {
        return '<button type="button" class="tab' + (v.hairStyle === o.id ? ' on' : '') + '" data-ui="look" data-arg="hairStyle:' + o.id + '">' + OD.esc(o.name) + '</button>';
      }).join('') + '</div></div>' +
      swatches('Hair', L.hair.options, v.hair, function (o) { return hex(o.ramp[1]); }) +
      swatches('Shirt', L.shirt.options.filter(function (o) { return !OD.Decor || OD.Decor.shirtOpen(o.id) || o.id === v.shirt; }), v.shirt, function (o) { return hex(o.ramp[2]); }) +
      '<div class="look-row"><span class="lbl">' + T('lookHat') + '</span><div class="swatches">' +
        '<button type="button" class="tab' + (v.hat ? ' on' : '') + '" data-ui="look" data-arg="hat:1">' + T('lookHatOn') + '</button>' +
        '<button type="button" class="tab' + (!v.hat ? ' on' : '') + '" data-ui="look" data-arg="hat:0">' + T('lookHatOff') + '</button></div></div>';
    UI.open('look', title('lookTitle') + '<p class="sub small">' + T(UI.lookFrom === 'title' ? 'lookNoteTitle' : 'lookNoteGame') + '</p>' +
      '<div class="look-wrap"><div class="look-preview"><canvas id="look-preview" width="384" height="96"></canvas><canvas id="look-face" width="64" height="64"></canvas></div><div class="look-rows">' + rows + '</div></div>' +
      '<div class="row">' + btn('lookback', 'back', 'primary') + '</div>');
    UI.drawLookPreview();
  };
  /* the preview: the farmer in four directions, breathing; and the portrait */
  UI.drawLookPreview = function () {
    var c = document.getElementById('look-preview');
    if (!c || UI.modal !== 'look') return;
    var g = c.getContext('2d'), v = UI.lookFrom === 'title' ? OD.Look.saved() : OD.Look.current(), f = Math.floor(performance.now() / 250) % 4;
    g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 192, 48);      // v5.0: the farmer has twice the detail, so the picture is drawn at 2x (every picture pixel shows)
    if (OD.Sprites.ready) ['down', 'right', 'up', 'left'].forEach(function (d, i) { OD.Look.drawFarmer(g, v, 'idle_' + d, f, i * 48 + 24, 46); });      // v1.8: 48 x 48 hero frames
    var face = document.getElementById('look-face');
    if (face && !face.dataset.k) { face.dataset.k = 1; OD.Art.portrait(face.getContext('2d'), 'player'); }
    requestAnimationFrame(function () { setTimeout(UI.drawLookPreview, 120); });
  };
  UI.setLook = function (part, value) {
    var s = OD.Game.state, fromTitle = UI.lookFrom === 'title', v = fromTitle ? OD.Look.saved() : OD.Look.current();
    v = Object.assign({}, v);
    if (part === 'skin') v.skin = +value; else if (part === 'hat') v.hat = value === '1' || value === true; else v[part] = value;
    v = OD.Look.clean(v);
    OD.Look.remember(v);                         // also the look for the next new farm
    OD.Look.forget(v);
    if (!fromTitle && s) { s.look = v; if (OD.Save) OD.Save.request('look'); }
    return v;
  };
  UI.onModalClickLook = function (a, arg) {
    if (a === 'look') {
      if (UI.modal === 'look') { var p = String(arg).split(':'); UI.setLook(p[0], p[1]); }
      else UI.openLook(OD.Game.mode === 'title' ? 'title' : 'settings');
      UI.openLook(); return true;
    }
    if (a === 'lookback') { if (UI.lookFrom === 'title' || OD.Game.mode === 'title') UI.openTitle(); else UI.openSound(); return true; }
    return false;
  };
})(window.OD);
