/* Oasis Days — things that move around the farm.
 *
 * Every entity has:  x, y (feet position in world pixels), update(dt, game), draw(ctx, time)
 * The game keeps them in OD.Game.entities, updates each one every frame and draws
 * them sorted by y so things lower on screen appear in front.
 *
 * Adding an animal later (falcon, camel…) = write a new class here with the same
 * three members, then in Game.start():  game.entities.push(new OD.Camel(x, y));
 * A camel could reuse OD.Entity.moveWithCollision() to walk around solid tiles;
 * a falcon in the sky can ignore collisions and simply draw last (big y). */
(function (OD) {
  'use strict';
  var TS = OD.TILE;

  OD.Entity = {
    /* Move a box (half-width hw, from y-top to y+bottom) through the map, pixel by pixel,
     * stopping at solid tiles. Returns true if it moved at all. */
    blocked: function (nx, ny, box) {
      var x0 = Math.floor((nx - box.hw) / TS), x1 = Math.floor((nx + box.hw - 0.01) / TS);
      var y0 = Math.floor((ny - box.top) / TS), y1 = Math.floor((ny + box.bottom - 0.01) / TS);
      for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) if (OD.Map.solid(tx, ty)) return true;
      return false;
    },
    moveWithCollision: function (e, dx, dy, box) {
      var B = OD.Entity.blocked;
      var sx = e.x, sy = e.y;
      var steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.5) || 1;
      for (var i = 0; i < steps; i++) {
        var nx = e.x + dx / steps; if (!B(nx, e.y, box)) e.x = nx;
        var ny = e.y + dy / steps; if (!B(e.x, ny, box)) e.y = ny;
      }
      // corner help: walking straight into an edge that is almost lined up with a gap
      // (a footbridge, the tent door) slides the walker sideways into the gap
      if (e.x === sx && e.y === sy && (!dx !== !dy)) {
        var len = Math.abs(dx || dy), sgn = (dx || dy) > 0 ? 1 : -1;
        for (var off = 1; off <= 7; off++) {
          for (var side = -1; side <= 1; side += 2) {
            var ox = dx ? 0 : side * off, oy = dy ? 0 : side * off;
            if (!B(e.x + ox, e.y + oy, box) && !B(e.x + ox + (dx ? sgn : 0), e.y + oy + (dy ? sgn : 0), box)) {
              var step = Math.min(len, off);
              e.x += dx ? 0 : side * step; e.y += dy ? 0 : side * step;
              return true;
            }
          }
        }
      }
      return e.x !== sx || e.y !== sy;
    }
  };

  var VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  /* ---------------- the farmer ---------------- */
  function Player(tx, ty) {
    this.kind = 'player';
    this.x = tx * TS + TS / 2;
    this.y = ty * TS + 12;
    this.facing = 'down';
    this.walkT = 0;      // walk animation clock
    this.moving = false;
    this.actT = 0;       // >0 while a tool swing animation plays
    this.box = { hw: 5, top: 3, bottom: 1 };
  }
  Player.prototype.placeAt = function (tx, ty, facing) {
    this.x = tx * TS + TS / 2; this.y = ty * TS + 12; this.facing = facing || 'down';
  };
  Player.prototype.tile = function () {
    return { x: Math.floor(this.x / TS), y: Math.floor((this.y - 3) / TS) };
  };
  /* the tile the farmer is facing — tools act here */
  Player.prototype.target = function () {
    var t = this.tile(), v = VEC[this.facing];
    return { x: t.x + v[0], y: t.y + v[1] };
  };
  Player.prototype.update = function (dt, game) {
    var h = OD.Input.held, dx = 0, dy = 0;
    if (game.canMove()) {
      if (h.left) dx -= 1; if (h.right) dx += 1;
      if (h.up) dy -= 1; if (h.down) dy += 1;
    }
    this.moving = !!(dx || dy);
    if (this.moving) {
      // face the most recently pressed direction that is still held
      var ord = OD.Input.order;
      for (var i = ord.length - 1; i >= 0; i--) { if (h[ord[i]]) { this.facing = ord[i]; break; } }
      if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
      var riding = game.state && game.state.camel.riding;
      // v1.6: Mezyona has front and back views too, so she faces all four ways
      this.camelFacing = OD.Sprites && OD.Sprites.ready ? this.facing : (dx ? (dx < 0 ? 'left' : 'right') : (this.camelFacing || 'left'));
      // riding: faster, depending on the camel's condition (see camelTiers in data.js)
      var sp = OD.CONFIG.walkSpeed * TS * dt * (riding ? OD.Camel.tier(game.state.camel).speed : 1);
      if (OD.Motion) sp *= OD.Motion.firstStep(this, true, dt);    // v4.5: a soft first step
      var moved = OD.Entity.moveWithCollision(this, dx * sp, dy * sp, this.box);
      var f0 = Math.floor(this.walkT * 8) % 4;
      this.walkT += dt;
      var f1 = Math.floor(this.walkT * 8) % 4;
      if (moved && f1 !== f0 && (f1 === 1 || f1 === 3)) OD.Audio.play(riding ? 'hoof' : Player.surface(this));   // quiet footsteps (v1.7: sand, wood or stone)
    } else {
      this.walkT = 0; this.mStep = 0;
    }
    if (this.actT > 0) this.actT = Math.max(0, this.actT - dt * 4);
  };
  Player.prototype.draw = function (ctx, time, game) {
    var frame = this.moving ? Math.floor(this.walkT * 8) % 4 : -1;     // -1 = standing (idle breathing)
    var slot = game.state ? OD.HOTBAR[game.state.selected] : null;
    var c = game.state && game.state.camel;
    if (c && c.riding) {
      var cf = this.camelFacing || 'left';
      var me = this, drawCamel = function () { OD.Art.camel(ctx, me.x, me.y, cf, Math.max(0, frame), { rider: true, moving: me.moving, blanket: OD.Camel.blanket(c), bags: OD.Inv.total(c.bags) > 0 }); };
      // seen from the front the farmer sits behind her neck: draw the farmer first
      if (cf === 'down' && OD.Sprites && OD.Sprites.ready) { OD.Art.rider(ctx, this.x, this.y, cf); drawCamel(); }
      else { drawCamel(); OD.Art.rider(ctx, this.x, this.y, cf); }
      return;
    }
    OD.Art.player(ctx, this.x, this.y, this.facing, frame, slot ? slot.id : null, this.actT);
  };
  /* what the farmer walks on: wood (bridges, the barn), stone (village, valley, rocks) or sand */
  Player.surface = function (p) {
    var t = p.tile(), T = OD.MapT, k = OD.Map.get(t.x, t.y);
    if (k === T.BRIDGE || k === T.GATE || k === T.JETTY) return 'stepWood';
    if (OD.Map.id === 'village' || OD.Map.id === 'falaj' || k === T.ROCK) return 'stepStone';
    return 'stepSand';
  };
  OD.Player = Player;
})(window.OD);
