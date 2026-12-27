/* Oasis Days — v1.9.9 "Polish": small touches that make the picture feel alive.
 *   - sunlight glints that sweep slowly over the water (the falaj, the channels, the pool)
 *   - soft light shafts in the early morning and the late afternoon on clear days
 *   - a very soft frame (vignette) around the edge of the screen, so the eye rests on the middle
 * Only for the eyes: nothing here changes the game. */
(function (OD) {
  'use strict';
  var Art = OD.Art, TS = OD.TILE;

  /* ---- glints on the water ---- */
  var water0 = Art.water;
  Art.water = function (ctx, tx, ty, time) {
    water0.apply(this, arguments);
    var t = time || 0, X = tx * TS, Y = ty * TS;
    var m = OD.Game && OD.Game.state ? OD.Game.state.minute : 600;
    if (m < 6 * 60 || m > 19 * 60) return;                                     // no sun, no glints
    var cloudy = OD.Weather && OD.Weather.cover && OD.Game.state ? OD.Weather.cover(OD.Game.state.weather) : 0;
    if (cloudy >= 0.8) return;
    // a wide band of light that drifts across the water, diagonally
    var band = ((X * 0.9 + Y * 0.6 - t * 11) % 150 + 150) % 150;
    if (band > 34) return;
    var k = Math.sin(band / 34 * Math.PI), a = 0.22 * k * (1 - cloudy);
    for (var i = 0; i < 3; i++) {
      var h = Art.hash(tx, ty, 990 + i), sx = X + 2 + ((h * 11 + t * (3 + i)) % 11), sy = Y + 4 + i * 3.5 + Math.sin(t * 2 + h * 7) * 0.5;
      ctx.fillStyle = 'rgba(255,252,226,' + (a * (0.6 + 0.4 * Math.sin(t * 3 + h * 9))).toFixed(3) + ')';
      ctx.fillRect(Math.round(sx * 2) / 2, Math.round(sy * 2) / 2, 2 + h * 2.5, 0.5);
    }
  };

  /* ---- light shafts and the vignette (screen pixels, drawn after the light of the day) ---- */
  var vig = null, vigKey = '';
  function vignette(ctx) {
    var W = OD.VIEW_W, H = OD.VIEW_H, key = W + 'x' + H;
    if (vigKey !== key) {
      vigKey = key; vig = document.createElement('canvas'); vig.width = W; vig.height = H;
      var g = vig.getContext('2d'), gr = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.42, W / 2, H * 0.55, Math.max(W, H) * 0.72);
      gr.addColorStop(0, 'rgba(30,16,6,0)'); gr.addColorStop(1, 'rgba(30,16,6,0.2)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    ctx.drawImage(vig, 0, 0, OD.VIEW_W, OD.VIEW_H);
  }
  function shafts(ctx, minute, t) {
    var s = OD.Game.state; if (!s) return;
    var cover = OD.Weather.cover ? OD.Weather.cover(s.weather) : 0;
    if (cover >= 0.5 || s.weather === 'sandstorm' || (OD.Weather.rainy && OD.Weather.rainy())) return;
    var morning = minute >= 6 * 60 && minute < 9 * 60, evening = minute >= 15.5 * 60 && minute < 18.5 * 60;
    if (!morning && !evening) return;
    var k = morning ? Math.sin((minute - 360) / 180 * Math.PI) : Math.sin((minute - 930) / 180 * Math.PI);
    var W = OD.VIEW_W, H = OD.VIEW_H, col = morning ? '255,236,190' : '255,200,140';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 4; i++) {
      var x = (i * 0.28 + 0.02) * W + Math.sin(t * 0.15 + i * 1.7) * 14, w = 26 + (i % 2) * 18, a = (0.1 + 0.04 * Math.sin(t * 0.4 + i)) * k * (1 - cover);
      var gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(' + col + ',' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = gr;
      ctx.beginPath();                                                     // slanted, from the top-left like the sun in the game
      ctx.moveTo(x, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w + H * 0.45, H); ctx.lineTo(x + H * 0.45, H); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  var light0 = OD.Life && OD.Life.drawLight;
  if (light0) OD.Life.drawLight = function (ctx, game, minute, t) {
    light0.apply(this, arguments);
    if (!ctx.canvas || ctx.canvas.id !== 'view' || game.mode !== 'play' || OD.isSelfTest) return;
    shafts(ctx, minute, t);
    vignette(ctx);
  };
  OD.Polish = { shafts: shafts, vignette: vignette };
})(window.OD);
