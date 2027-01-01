/*
 * The fade model.
 *
 *   light dose H   = lux x hours per day x 365 x years / 1,000,000    (million lux hours)
 *   colour lost f  = 1 - exp(-k x H / H0)
 *
 * H0 is the dose that causes a just noticeable fade, published by the Canadian
 * Conservation Institute for each blue wool number. k is set so that one such step shifts
 * a typical tint by about 1.7 units of Delta E*ab (grey scale grade 4), the usual value for a
 * just noticeable fade. Reported shifts use CIEDE2000, where the same step is about 1.0.
 * It also leaves about 4% of the colour after 30 steps, which is the dose the same source
 * gives as a cautious figure for almost total fading.
 *
 * Each ASTM category is tied to blue wool numbers; where that is two numbers, H0 is their
 * geometric mean.
 */
(function (root) {
  "use strict";
  var F = root.Fugitive = root.Fugitive || {}, C = F.color;

  var END_YEAR = 2077, DAYS = 365, K = 0.11;
  var DEFAULT_LIGHT = { lux: 150, hours: 8, uv: false };

  /* Million lux hours to a just noticeable fade, blue wool 1 to 8 (CCI, Table 4). */
  var WOOL = {
    filtered: [0.3, 1, 3, 10, 30, 100, 300, 1000],
    present: [0.22, 0.6, 1.5, 3.5, 8, 20, 50, 120]
  };
  var RATING_TO_WOOL = { I: [7, 8], II: [6, 6], III: [4, 5], IV: [2, 3], V: [1, 1] };
  var RATINGS = ["I", "II", "III", "IV", "V"];
  var WORDS = { I: "excellent", II: "very good", III: "fair", IV: "poor", V: "very poor" };

  /* What a dead lake pigment leaves behind: the pale ground showing through. */
  var RESIDUE = C.hexToLinear("#efe9dc").map(C.toKS);
  var WHITE = C.hexToLinear("#f9f9f6").map(C.toKS);

  function woolDose(number, uv) { return (uv ? WOOL.present : WOOL.filtered)[number - 1]; }
  function ratingDose(rating, uv) {
    var w = RATING_TO_WOOL[rating];
    return Math.sqrt(woolDose(w[0], uv) * woolDose(w[1], uv));
  }
  function dose(light, years) { return light.lux * light.hours * DAYS * years / 1e6; }
  function lost(H, H0) { return 1 - Math.exp(-K * H / H0); }

  /* Share of a pigment's colour lost. shift moves the sensitivity by blue wool steps (+ is tougher). */
  function fraction(rating, light, years, shift) {
    return lost(dose(light, years), ratingDose(rating, light.uv) * Math.pow(3, shift || 0));
  }

  function prepare(pigment) {
    var lin = C.hexToLinear(pigment.hex);
    return { lin: lin, ks: lin.map(C.toKS) };
  }
  function fadeKS(ks, f) {
    return [0, 1, 2].map(function (j) { return ks[j] * (1 - f) + Math.min(ks[j], RESIDUE[j]) * f; });
  }
  function ksToLinear(ks) { return ks.map(C.fromKS); }
  function blend(a, b, t) { return [0, 1, 2].map(function (j) { return a[j] * t + b[j] * (1 - t); }); }

  /*
   * ASTM tests a pigment as a tint at about 40% reflectance, because the tint shows fading
   * that the full-strength paint hides. The shift figures in the app use the same tint.
   */
  var tints = new Map();
  function tintAmount(ks) {
    var key = ks.join();
    if (!tints.has(key)) { if (tints.size > 500) tints.clear(); tints.set(key, findTint(ks)); }
    return tints.get(key);
  }
  function findTint(ks) {
    if (C.luminance(ksToLinear(ks)) >= 0.4) return 1;
    var lo = 0, hi = 1;
    for (var n = 0; n < 40; n++) {
      var t = (lo + hi) / 2;
      if (C.luminance(ksToLinear(blend(ks, WHITE, t))) > 0.4) lo = t; else hi = t;
    }
    return hi;
  }
  function swatches(pigment, rating, light, years) {
    var p = prepare(pigment), t = tintAmount(p.ks), f = fraction(rating, light, years), aged = fadeKS(p.ks, f);
    return {
      full: C.linearToHex(p.lin), fullAged: C.linearToHex(ksToLinear(aged)),
      tint: C.linearToHex(ksToLinear(blend(p.ks, WHITE, t))), tintAged: C.linearToHex(ksToLinear(blend(aged, WHITE, t)))
    };
  }
  function shift(pigment, rating, light, years, step) {
    var ks = prepare(pigment).ks, t = tintAmount(ks), f = fraction(rating, light, years, step);
    var a = ksToLinear(blend(ks, WHITE, t)), b = ksToLinear(blend(fadeKS(ks, f), WHITE, t));
    return C.deltaE2000(C.linearToLab(a[0], a[1], a[2]), C.linearToLab(b[0], b[1], b[2]));
  }

  /* The same shift measured in Delta E*ab, the ruler the ASTM categories and the published
     fading measurements use. Only the back-test needs this; the app reports Delta E00. */
  function shiftAB(pigment, rating, light, years, step) {
    var ks = prepare(pigment).ks, t = tintAmount(ks), f = fraction(rating, light, years, step);
    var a = ksToLinear(blend(ks, WHITE, t)), b = ksToLinear(blend(fadeKS(ks, f), WHITE, t));
    return C.deltaE(C.linearToLab(a[0], a[1], a[2]), C.linearToLab(b[0], b[1], b[2]));
  }

  /* A stand-in for the real reference card: eight blue dyes, each fading at its own published dose. */
  var WOOL_HEX = ["#3d6fae", "#3968a6", "#35609d", "#315994", "#2d528b", "#294b82", "#254479", "#213d70"];
  function woolCard(light, years) {
    var H = dose(light, years);
    return WOOL_HEX.map(function (hex, i) {
      var ks = C.hexToLinear(hex).map(C.toKS);
      return { today: hex, aged: C.linearToHex(ksToLinear(fadeKS(ks, lost(H, woolDose(i + 1, light.uv))))) };
    });
  }

  F.model = {
    END_YEAR: END_YEAR, K: K, RATINGS: RATINGS, WORDS: WORDS, WOOL: WOOL, RATING_TO_WOOL: RATING_TO_WOOL,
    DEFAULT_LIGHT: DEFAULT_LIGHT, RESIDUE: RESIDUE, WHITE: WHITE,
    dose: dose, ratingDose: ratingDose, fraction: fraction, fadeKS: fadeKS, prepare: prepare,
    swatches: swatches, shift: shift, shiftAB: shiftAB, woolCard: woolCard
  };
})(typeof window !== "undefined" ? window : globalThis);
