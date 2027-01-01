/* Colour maths: sRGB, CIELAB and single-constant Kubelka-Munk paint mixing. */
(function (root) {
  "use strict";
  var F = root.Fugitive = root.Fugitive || {};

  var DECODE = new Float64Array(256);
  for (var i = 0; i < 256; i++) {
    var c = i / 255;
    DECODE[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  /* Encoding table indexed by the square root of linear light, so the darks keep their precision. */
  var ENC_N = 4096, ENCODE = new Uint8ClampedArray(ENC_N + 1);
  for (i = 0; i <= ENC_N; i++) {
    var l = (i / ENC_N) * (i / ENC_N);
    ENCODE[i] = Math.round(255 * encode(l));
  }
  function encode(l) {
    if (l <= 0) return 0;
    if (l >= 1) return 1;
    return l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055;
  }
  function decode(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }

  function hexToRgb(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
    if (!m) return null;
    var n = parseInt(m[1], 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function hexToLinear(hex) {
    var r = hexToRgb(hex);
    return r && [DECODE[r[0]], DECODE[r[1]], DECODE[r[2]]];
  }
  function linearToHex(l) {
    var s = "#";
    for (var k = 0; k < 3; k++) s += ("0" + Math.round(255 * encode(l[k])).toString(16)).slice(-2);
    return s;
  }

  function labF(t) { return t > 0.008856451679 ? Math.cbrt(t) : 7.787037037 * t + 16 / 116; }
  function linearToLab(r, g, b) {
    var x = labF((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
    var y = labF(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
    var z = labF((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  /* CIE 1976 colour difference, the one ASTM D4303 states its category limits in. */
  function deltaE(a, b) {
    var d0 = a[0] - b[0], d1 = a[1] - b[1], d2 = a[2] - b[2];
    return Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2);
  }
  function luminance(l) { return 0.2126729 * l[0] + 0.7151522 * l[1] + 0.072175 * l[2]; }

  /* Kubelka-Munk: reflectance R to the absorption/scattering ratio K/S and back. */
  var R_MIN = 0.008, R_MAX = 0.985;
  function toKS(R) {
    R = R < R_MIN ? R_MIN : R > R_MAX ? R_MAX : R;
    return (1 - R) * (1 - R) / (2 * R);
  }
  function fromKS(q) { return 1 + q - Math.sqrt(q * q + 2 * q); }

  F.color = {
    DECODE: DECODE, ENCODE: ENCODE, ENC_N: ENC_N,
    encode: encode, decode: decode,
    hexToRgb: hexToRgb, hexToLinear: hexToLinear, linearToHex: linearToHex,
    linearToLab: linearToLab, deltaE: deltaE, luminance: luminance,
    toKS: toKS, fromKS: fromKS
  };
})(typeof window !== "undefined" ? window : globalThis);
