/* Oasis Days — v2.9 "Music of Places": every place has its own tune by day (all original, composed by the game
 * itself like the other tracks: an oud-like string, a hand drum and soft pads in a maqam-flavoured scale):
 *   Souq Village   "Souq Morning"   maqam Bayati-like on D, a little faster, busy drum
 *   Palm Grove     "Shade of Palms" maqam Nahawand-like on G, slow and warm
 *   The Coast      "Song of the Dhow" a sea song: a slow pull on the rope and a double hand clap
 *   The Terraces   "Echo of the Peaks" high and thin: a far flute-like line, a few soft drums (v4.3)
 *   The Falaj      "Falaj Breeze"   (the old afternoon tune, now the valley's own)
 *   Farm and Path  morning / afternoon tunes as before
 * At night every place plays "Desert Stars". On a festival day the decorated village plays "Festival Daf".
 * Only when the music choice is "auto"; picking a track in Settings still wins. A new place switches the tune at once. */
(function (OD) {
  'use strict';
  var A = OD.Audio, T = A.TRACKS;
  T.souq = { name: 'Souq Morning', bpm: 84, root: 62, padRoot: 50, scale: [0, 1, 3, 5, 7, 8, 10],   // v2.9.1 Bayati colour: the low second
    chords: [0, 3, 4, 0, 6, 3, 4, 0], drum: ['D', 0, 'T', 0, 'D', 'T', 0, 'T'], drumVol: 0.26, melVol: 0.34, padVol: 0.04,
    rhythms: [[1, 0, 1, 0, 1, 1, 0, 0], [1, 1, 0, 1, 0, 0, 1, 0], [1, 0, 1, 1, 0, 1, 0, 0], [0, 1, 1, 0, 1, 0, 1, 0]] };
  T.grove = { name: 'Shade of Palms', bpm: 60, root: 55, padRoot: 43, scale: [0, 2, 3, 5, 7, 8, 11],
    chords: [0, 5, 3, 4, 0, 3, 4, 0], drum: ['D', 0, 0, 0, 0, 0, 'T', 0], drumVol: 0.16, melVol: 0.3, padVol: 0.06,
    rhythms: [[1, 0, 0, 0, 1, 0, 0, 0], [1, 0, 1, 0, 0, 0, 1, 0], [1, 0, 0, 1, 0, 0, 0, 0], [0, 0, 1, 0, 1, 0, 0, 0]] };
  T.coast = { name: 'Song of the Dhow', bpm: 76, root: 60, padRoot: 48, scale: [0, 2, 4, 5, 7, 9, 10],
    chords: [0, 0, 3, 0, 4, 3, 0, 0], drum: ['D', 0, 0, 'T', 'D', 0, 'T', 'T'], drumVol: 0.24, melVol: 0.32, padVol: 0.055,
    rhythms: [[1, 0, 0, 1, 1, 0, 0, 0], [1, 0, 1, 0, 1, 0, 0, 0], [0, 0, 1, 1, 0, 0, 1, 0], [1, 0, 0, 0, 1, 1, 0, 0]] };
  T.terraces = { name: 'Echo of the Peaks', gain: 0.78, bpm: 66, root: 64, padRoot: 52, scale: [0, 2, 4, 7, 9, 11, 14],
    chords: [0, 3, 1, 4, 0, 4, 3, 0], drum: ['D', 0, 0, 0, 'T', 0, 0, 0], drumVol: 0.14, melVol: 0.28, padVol: 0.065,
    rhythms: [[1, 0, 0, 1, 0, 0, 0, 0], [0, 0, 1, 0, 1, 0, 0, 1], [1, 0, 1, 0, 0, 0, 0, 0], [0, 1, 0, 0, 1, 0, 0, 0]] };
  T.desert = { name: 'Caravan Road', bpm: 58, root: 57, padRoot: 45, scale: [0, 1, 4, 5, 7, 8, 10],
    chords: [0, 0, 3, 1, 0, 3, 1, 0], drum: ['D', 0, 0, 'T', 0, 0, 'D', 0], drumVol: 0.18, melVol: 0.28, padVol: 0.065,
    rhythms: [[1, 0, 0, 1, 0, 0, 1, 0], [1, 0, 0, 0, 0, 1, 0, 0], [0, 0, 1, 0, 1, 0, 0, 0], [1, 0, 1, 0, 0, 0, 0, 0]] };      // v5.4 the desert trips
  T.festival = { name: 'Festival Daf', bpm: 100, root: 62, padRoot: 50, scale: [0, 2, 4, 5, 7, 9, 10],
    chords: [0, 4, 3, 4, 0, 5, 4, 0], drum: ['D', 'T', 'T', 'D', 'T', 'T', 'D', 'T'], drumVol: 0.3, melVol: 0.34, padVol: 0.035,
    rhythms: [[1, 1, 0, 1, 1, 0, 1, 0], [1, 0, 1, 1, 0, 1, 1, 0], [1, 1, 1, 0, 1, 0, 1, 0]] };

  OD.TEXT.trackSouq = 'Souq Morning'; OD.TEXT.trackGrove = 'Shade of Palms'; OD.TEXT.trackFestival = 'Festival Daf';
  var NIGHT_FROM = 19 * 60, NIGHT_TO = 6 * 60;
  /* the tune for a place at a minute (null = keep the old time-of-day choice) */
  OD.placeTrack = function (area, minute, festival) {
    var m = minute % (24 * 60);
    if (m >= NIGHT_FROM || m < NIGHT_TO) return area === 'village' && festival ? 'festival' : 'night';
    if (area === 'village') return festival ? 'festival' : 'souq';
    if (area === 'grove') return 'grove';
    if (area === 'coast') return 'coast';
    if (area === 'terraces') return 'terraces';
    if (area === 'dunes' || area === 'plain' || area === 'ruins') return 'desert';
    if (area === 'falaj') return 'afternoon';
    return null;
  };
  var track0 = A.trackFor;
  A.trackFor = function (minute) {
    var pickT = A.settings.track || 'auto';
    if (pickT !== 'auto') return track0.apply(this, arguments);
    var G = OD.Game, playing = G && G.mode === 'play' && G.state, area = playing && OD.Map ? OD.Map.id : null;
    var p = area ? OD.placeTrack(area, minute, !!(OD.Fest && OD.Fest.today(G.state))) : null;
    return p || track0.apply(this, arguments);
  };
  /* walking into another place changes the tune at once (not only at the end of a section) */
  var lastArea = null, upd0 = A.update;
  A.update = function (dt, game) {
    upd0.apply(this, arguments);
    var area = OD.Map && game && game.mode === 'play' ? OD.Map.id : null;
    if (A.music && area && area !== lastArea) {
      lastArea = area;
      var want = A.trackFor(game.state.minute);
      if (want && A.music.track !== want && A.music.switchNow) A.music.switchNow(want);
    }
  };
})(window.OD);
