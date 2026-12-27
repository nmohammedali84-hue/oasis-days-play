/* Oasis Days — v4.5 "The Living Oasis", part 3: softer movement (no new sprites, no change to the rules).
 *   START / ARRIVE  animals and neighbours speed up over a moment and slow down on the last steps,
 *                   instead of jumping to full speed and stopping dead
 *   TURN            an animal does not flip left / right many times a second when its goal is straight above it
 *   SETTLE          the picture changes softly between states: an animal stands a moment before it lies
 *                   down or starts to eat; at night the herd lies down one after another, not all at once
 *   FIRST STEP      the farmer's first step is a touch slower (he leans into the walk)
 * The flock on its way through the gate keeps its exact old speed (its route needs it): it only gets TURN and SETTLE.
 * Edit the numbers in OD.MOTION. With "reduce motion" nothing here changes how far anybody walks. */
(function (OD) {
  'use strict';
  OD.MOTION = {
    accel: 0.35,        // seconds until an animal walks at full speed
    arrive: 7,          // pixels before the goal where it starts to slow down
    slow: 0.4,          // the slowest it gets (1 = full speed)
    turnHold: 0.45,     // seconds between two left / right flips
    turnMin: 1.2,       // the goal must be this many pixels to the side before it turns
    settle: { sleep: 0.7, eat: 0.4, walk: 0.1, idle: 0.15 },   // seconds a new state must last before the picture follows
    stagger: 0.45,      // seconds between one animal lying down and the next
    firstStep: 0.14, firstSpeed: 0.55   // the farmer: seconds of the soft start, and the speed it starts from
  };
  var M = OD.Motion = {}, C = OD.MOTION;
  function now() { return OD.Game ? OD.Game.time || 0 : 0; }
  /* the speed factor (slow..1) for something walking to a goal d pixels away; call it every step it walks */
  M.ease = function (P, d, dt) {
    var t = now();
    if (P.mLast === undefined || t - P.mLast > 0.25 || t < P.mLast) P.mRamp = 0;      // it stood still: start again
    P.mLast = t; P.mRamp = Math.min(1, (P.mRamp || 0) + dt / C.accel);
    var k = P.mRamp * P.mRamp * (3 - 2 * P.mRamp), near = Math.min(1, d / C.arrive);
    return Math.max(C.slow, Math.min(C.slow + (1 - C.slow) * k, C.slow + (1 - C.slow) * near));
  };
  /* left or right, without flicker */
  M.face = function (P, dx) {
    var t = now(), want = dx < 0 ? 'left' : 'right';
    if (want === P.facing || Math.abs(dx) < C.turnMin) return P.facing;
    if (P.mTurn !== undefined && t >= P.mTurn && t - P.mTurn < C.turnHold) return P.facing;
    P.mTurn = t; P.facing = want; return want;
  };
  /* the state to draw: follows P.mode after a short settle; n = the animal's number in its herd (for the stagger) */
  M.shown = function (P, n) {
    var t = now(), m = P.mode;
    if (P.mShow === undefined || t < (P.mSince || 0)) { P.mShow = m; P.mWant = m; P.mSince = t; return m; }
    if (m !== P.mWant) { P.mWant = m; P.mSince = t; }
    if (P.mShow === m) return m;
    var hold = (C.settle[m] === undefined ? 0.15 : C.settle[m]) + (m === 'sleep' ? (n || 0) % 5 * C.stagger : 0);
    if (t - P.mSince >= hold) { P.mShow = m; return m; }
    if (m === 'sleep' || m === 'eat' || P.mShow === 'sleep') return 'idle';          // it stands a moment first
    return P.mShow;
  };
  /* the farmer's soft first step: the speed factor for this frame */
  M.firstStep = function (p, moving, dt) {
    if (!moving) { p.mStep = 0; return 1; }
    p.mStep = Math.min(1, (p.mStep || 0) + dt / C.firstStep);
    return C.firstSpeed + (1 - C.firstSpeed) * p.mStep;
  };
})(window.OD);
