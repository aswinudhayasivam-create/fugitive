/*
 * Matching: which pigments could make the colours in this image?
 *
 *  1. Reduce the image to a few hundred representative colours.
 *  2. Pick the smallest useful set of pigments from the active palette, one at a time,
 *     always taking the one that improves the match most.
 *  3. Work out a paint mixture of those pigments for every point of a colour cube that the
 *     image touches. Ageing then only has to age the mixtures, and each pixel looks up its
 *     neighbours in the cube. That keeps the slider quick and the gradients smooth.
 *
 * Many mixtures can give the same colour: red and green make a grey as well as black and
 * white do. Painters mostly reach for the tube nearest to what they want, so a pigment is
 * charged for how far it sits, diluted with white, from the colour being matched.
 *
 * Mixtures use single-constant Kubelka-Munk theory on three channels, so blue and yellow
 * make green as paint does.
 */
(function (root) {
  "use strict";
  var F = root.Fugitive = root.Fugitive || {}, C = F.color;

  var N = 29, N2 = N * N, N3 = N * N * N;     /* points per edge of the colour cube */
  var MAX_PIGMENTS = 16, SMOOTH = 0.35, SUM_W = 400, HABIT = 0.015, DETOUR = 0.25;
  var CELL = new Uint8Array(256), FRAC = new Float32Array(256);
  for (var v = 0; v < 256; v++) {
    var p = v / 255 * (N - 1), c0 = Math.min(N - 2, Math.floor(p));
    CELL[v] = c0; FRAC[v] = p - c0;
  }
  var KS = new Float64Array(256);
  for (v = 0; v < 256; v++) KS[v] = C.toKS(C.DECODE[v]);

  function pause() { return new Promise(function (r) { setTimeout(r, 0); }); }

  function target(r, g, b) {                  /* linear RGB in */
    var lin = [r, g, b], ks = [0, 0, 0], w = [0, 0, 0];
    for (var j = 0; j < 3; j++) {
      var q = ks[j] = C.toKS(lin[j]), R = C.fromKS(q);
      /* How far a small change in K/S moves the channel on screen, in units of about one Delta E. */
      var dR = (q + 1) / Math.sqrt(q * q + 2 * q) - 1;
      var dG = R <= 0.0031308 ? 12.92 : 1.055 / 2.4 * Math.pow(R, 1 / 2.4 - 1);
      w[j] = 100 * dR * dG * [0.9, 1.2, 0.7][j];
    }
    return { lab: C.linearToLab(C.fromKS(ks[0]), C.fromKS(ks[1]), C.fromKS(ks[2])), ks: ks, w: w };
  }

  /* A pigment with its dilutions in white, from a faint tint to full strength. */
  function ladder(p) {
    var ks = C.hexToLinear(p.hex).map(C.toKS), W = F.model.WHITE, steps = [];
    for (var i = 0; i <= 12; i++) {
      var t = Math.pow(10, -3.2 * (1 - i / 12));
      steps.push(labOfKS([0, 1, 2].map(function (j) { return ks[j] * t + W[j] * (1 - t); })));
    }
    return { id: p.id, ks: ks, steps: steps };
  }
  function distance(t, p) {
    var best = 1e9;
    for (var i = 0; i < p.steps.length; i++) { var d = C.deltaE(t.lab, p.steps[i]); if (d < best) best = d; }
    return best;
  }
  function pull(t, p) { return Math.hypot(t.w[0] * p.ks[0], t.w[1] * p.ks[1], t.w[2] * p.ks[2]); }

  /* Non-negative least squares (Lawson and Hanson) on the normal equations: find amounts >= 0
     that add up to 1 and reproduce the target. SMOOTH keeps neighbouring colours consistent. */
  function solve(t, P) {
    var n = P.length, A = new Float64Array(n * n), y = new Float64Array(n), i, j, k;
    for (i = 0; i < n; i++) {
      for (k = 0; k < 3; k++) y[i] += t.w[k] * t.w[k] * P[i].ks[k] * t.ks[k];
      y[i] += SUM_W - HABIT * pull(t, P[i]) * distance(t, P[i]);
      for (j = 0; j <= i; j++) {
        var s = SUM_W;
        for (k = 0; k < 3; k++) s += t.w[k] * t.w[k] * P[i].ks[k] * P[j].ks[k];
        if (i === j) s += SMOOTH;
        A[i * n + j] = A[j * n + i] = s;
      }
    }
    var x = new Float64Array(n), on = [], used = new Uint8Array(n), guard = 3 * n + 10;
    while (guard-- > 0) {
      var best = -1, bg = 1e-7;
      for (i = 0; i < n; i++) if (!used[i]) {
        var g = y[i];
        for (j = 0; j < n; j++) g -= A[i * n + j] * x[j];
        g /= Math.sqrt(A[i * n + i]);
        if (g > bg) { bg = g; best = i; }
      }
      if (best < 0) break;
      used[best] = 1; on.push(best);
      for (var inner = 0; inner < n + 2; inner++) {
        var z = cholesky(A, y, on, n), alpha = 1, ok = true;
        for (i = 0; i < on.length; i++) if (z[i] <= 0) {
          ok = false;
          var xi = x[on[i]], a = xi / (xi - z[i]);
          if (a < alpha) alpha = a;
        }
        for (i = 0; i < on.length; i++) x[on[i]] += (ok ? 1 : alpha) * (z[i] - x[on[i]]);
        if (ok) break;
        on = on.filter(function (q) { if (x[q] > 1e-12) return true; x[q] = 0; used[q] = 0; return false; });
        if (!on.length) break;
      }
    }
    var sum = 0;
    for (i = 0; i < n; i++) sum += x[i];
    if (sum > 0) for (i = 0; i < n; i++) x[i] /= sum;
    return x;
  }
  function cholesky(A, y, on, n) {
    var m = on.length, L = new Float64Array(m * m), z = new Float64Array(m), i, j, k, s;
    for (i = 0; i < m; i++) for (j = 0; j <= i; j++) {
      s = A[on[i] * n + on[j]];
      for (k = 0; k < j; k++) s -= L[i * m + k] * L[j * m + k];
      L[i * m + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j * m + j];
    }
    for (i = 0; i < m; i++) { s = y[on[i]]; for (k = 0; k < i; k++) s -= L[i * m + k] * z[k]; z[i] = s / L[i * m + i]; }
    for (i = m - 1; i >= 0; i--) { s = z[i]; for (k = i + 1; k < m; k++) s -= L[k * m + i] * z[k]; z[i] = s / L[i * m + i]; }
    return z;
  }
  function mixKS(x, P, skip) {
    var q = [0, 0, 0], left = 0;
    for (var i = 0; i < P.length; i++) if (i !== skip) {
      left += x[i];
      for (var j = 0; j < 3; j++) q[j] += x[i] * P[i].ks[j];
    }
    if (skip !== undefined && left > 1e-6) for (j = 0; j < 3; j++) q[j] /= left;
    return q;
  }
  function labOfKS(q) { return C.linearToLab(C.fromKS(q[0]), C.fromKS(q[1]), C.fromKS(q[2])); }
  /* Colour error, plus a charge for roundabout mixtures. */
  function errorOf(t, P) {
    var x = solve(t, P), far = 0, all = 1e-9;
    for (var i = 0; i < P.length; i++) if (x[i] > 1e-6) { var s = x[i] * pull(t, P[i]); all += s; far += s * distance(t, P[i]); }
    return C.deltaE(t.lab, labOfKS(mixKS(x, P))) + DETOUR * far / all;
  }
  function colourError(t, P) { return C.deltaE(t.lab, labOfKS(mixKS(solve(t, P), P))); }

  function representatives(data, limit) {
    var px = data.length / 4, step = Math.max(1, Math.floor(px / 90000)), bins = new Map();
    for (var i = 0; i < px; i += step) {
      var o = i * 4, key = (data[o] >> 4) << 8 | (data[o + 1] >> 4) << 4 | data[o + 2] >> 4, b = bins.get(key);
      if (!b) bins.set(key, b = [0, 0, 0, 0]);
      b[0]++; b[1] += C.DECODE[data[o]]; b[2] += C.DECODE[data[o + 1]]; b[3] += C.DECODE[data[o + 2]];
    }
    var list = Array.from(bins.values()).sort(function (a, b) { return b[0] - a[0]; }).slice(0, limit);
    return list.map(function (b) {
      var t = target(b[1] / b[0], b[2] / b[0], b[3] / b[0]);
      t.weight = Math.sqrt(b[0]);             /* so a small bright accent still counts */
      return t;
    });
  }

  /* Greedy choice. Gains shrink as the set grows, so stale gains are only recomputed when they lead. */
  async function choose(reps, palette, onStep) {
    var S = [], best = reps.map(function () { return 1e9; }), total = 0, first;
    reps.forEach(function (r) { total += r.weight; });
    var pool = palette.map(function (p) { return { p: p, gain: Infinity, round: -1, errs: null }; });
    var score = function (errs) { var s = 0; for (var i = 0; i < errs.length; i++) s += reps[i].weight * Math.min(errs[i], 60) ; return s / total; };
    var current = 60;
    for (var round = 0; round < MAX_PIGMENTS && pool.length; round++) {
      for (;;) {
        pool.sort(function (a, b) { return b.gain - a.gain; });
        var top = pool[0];
        if (top.round === round) break;
        var P = S.concat([top.p]);
        top.errs = reps.map(function (r, i) { return S.length && best[i] < 0.8 ? best[i] : Math.min(best[i], errorOf(r, P)); });
        top.gain = current - score(top.errs); top.round = round;
      }
      var pick = pool.shift();
      if (S.length > 1 && (pick.gain < 0.12 || pick.gain < 0.008 * first)) break;
      if (round === 1) first = pick.gain;
      S.push(pick.p); best = pick.errs; current = score(best);
      if (onStep) onStep(round / MAX_PIGMENTS);
      await pause();
      if (current < 0.6) break;
    }
    return S;
  }

  /*
   * data: RGBA bytes. palette: [{id, hex, ...}]. Returns a match object, or null if superseded.
   */
  async function match(data, palette, progress, stillWanted) {
    var P = palette.map(ladder);
    var reps = representatives(data, 160);
    await pause();
    var S = await choose(reps, P, function (f) { progress && progress(0.5 * f); });
    if (stillWanted && !stillWanted()) return null;

    /* Which corners of the colour cube does the image use? */
    var px = data.length / 4, hits = new Float64Array(N3), touched = new Uint8Array(N3), i, o;
    for (i = 0; i < px; i++) {
      o = i * 4;
      var a = CELL[data[o]] * N2 + CELL[data[o + 1]] * N + CELL[data[o + 2]];
      hits[a]++;
      if (!touched[a]) touched[a] = 1;
    }
    var nodes = [], need = new Uint8Array(N3);
    for (i = 0; i < N3; i++) if (touched[i]) for (var d = 0; d < 8; d++) {
      var q = i + (d & 1 ? N2 : 0) + (d & 2 ? N : 0) + (d & 4 ? 1 : 0);
      if (!need[q]) { need[q] = 1; nodes.push(q); }
    }

    var n = S.length, mix = new Float32Array(N3 * n), lin = C.decode, last = Date.now();
    var counts = new Float64Array(n), err = 0;
    for (i = 0; i < nodes.length; i++) {
      q = nodes[i];
      var t = target(lin(Math.floor(q / N2) / (N - 1)), lin(Math.floor(q / N) % N / (N - 1)), lin(q % N / (N - 1)));
      var x = solve(t, S);
      for (var k = 0; k < n; k++) mix[q * n + k] = x[k];
      if (Date.now() - last > 40) {
        progress && progress(0.5 + 0.5 * i / nodes.length);
        await pause(); last = Date.now();
        if (stillWanted && !stillWanted()) return null;
      }
    }

    /* Average each corner with its neighbours, so a tiny change of colour never flips the whole mixture. */
    var soft = new Float32Array(N3 * n);
    for (i = 0; i < nodes.length; i++) {
      q = nodes[i];
      var R0 = Math.floor(q / N2), G0 = Math.floor(q / N) % N, B0 = q % N, sumW = 0;
      for (var dr = -1; dr <= 1; dr++) for (var dg = -1; dg <= 1; dg++) for (var db = -1; db <= 1; db++) {
        if (R0 + dr < 0 || R0 + dr >= N || G0 + dg < 0 || G0 + dg >= N || B0 + db < 0 || B0 + db >= N) continue;
        var near = q + dr * N2 + dg * N + db;
        if (!need[near]) continue;
        var wn = (dr ? 1 : 2) * (dg ? 1 : 2) * (db ? 1 : 2);
        sumW += wn;
        for (k = 0; k < n; k++) soft[q * n + k] += wn * mix[near * n + k];
      }
      for (k = 0; k < n; k++) soft[q * n + k] /= sumW;
    }
    mix = soft;

    /* How much does each pigment matter at each corner? Take it out and see how far the colour moves. */
    var sway = new Float32Array(N3 * n);
    for (i = 0; i < nodes.length; i++) {
      q = nodes[i];
      var amounts = mix.subarray(q * n, q * n + n), whole = labOfKS(mixKS(amounts, S));
      for (k = 0; k < n; k++) if (amounts[k] > 1e-5) {
        sway[q * n + k] = amounts[k] > 0.999 ? 100 : Math.min(100, C.deltaE(whole, labOfKS(mixKS(amounts, S, k))));
      }
    }
    for (i = 0; i < N3; i++) if (hits[i]) {
      for (k = 0; k < n; k++) {
        var s = 0;
        for (d = 0; d < 8; d++) s += sway[(i + (d & 1 ? N2 : 0) + (d & 2 ? N : 0) + (d & 4 ? 1 : 0)) * n + k];
        if (s / 8 > PRESENT) counts[k] += hits[i];
      }
    }
    var weight = 0;
    reps.forEach(function (r) { var w = r.weight * r.weight; err += w * colourError(r, S); weight += w; });

    return {
      N: N, nodes: nodes, mix: mix, sway: sway, pigments: S,
      cover: Array.from(counts, function (c) { return c / px; }),
      error: err / weight
    };
  }
  /* A pigment counts as "in" a spot when removing it would shift the colour this much.
     Raised from 6 after the round-trip test on the back-test page showed a pigment that was
     never in the picture being reported across a third of it. At 8 that false positive goes
     and the sample painting still matches all thirteen of its pigments. */
  var PRESENT = 8;

  /*
   * Age a match. fractions: colour lost per chosen pigment, 0 to 1.
   * Gives each cube corner a K/S multiplier per channel, and its colour change unless told to skip that.
   */
  function age(m, fractions, skipDelta) {
    var n = m.pigments.length, ratio = new Float32Array(N3 * 3).fill(1), delta = new Float32Array(N3);
    var aged = m.pigments.map(function (p, k) { return F.model.fadeKS(p.ks, fractions[k]); });
    for (var i = 0; i < m.nodes.length; i++) {
      var q = m.nodes[i], now = [0, 0, 0], then = [0, 0, 0], here = [0, 0, 0], after = [0, 0, 0];
      for (var k = 0; k < n; k++) {
        var a = m.mix[q * n + k];
        if (a) for (var j = 0; j < 3; j++) { now[j] += a * m.pigments[k].ks[j]; then[j] += a * aged[k][j]; }
      }
      for (j = 0; j < 3; j++) ratio[q * 3 + j] = now[j] > 1e-9 ? then[j] / now[j] : 1;
      if (skipDelta) continue;
      here[0] = C.toKS(C.decode(Math.floor(q / N2) / (N - 1)));
      here[1] = C.toKS(C.decode(Math.floor(q / N) % N / (N - 1)));
      here[2] = C.toKS(C.decode(q % N / (N - 1)));
      for (j = 0; j < 3; j++) after[j] = here[j] * ratio[q * 3 + j];
      delta[q] = C.deltaE(labOfKS(here), labOfKS(after));
    }
    return { ratio: ratio, delta: delta };
  }

  /* Age every pixel by blending the multipliers of the eight cube corners around its colour. */
  function paint(data, out, aged) {
    var R = aged.ratio, E = C.ENCODE, EN = C.ENC_N, len = data.length;
    var lr = -1, lg = -1, lb = -1, r0 = 0, g0 = 0, b0 = 0;
    for (var o = 0; o < len; o += 4) {
      var r = data[o], g = data[o + 1], b = data[o + 2];
      if (r !== lr || g !== lg || b !== lb) {
        lr = r; lg = g; lb = b;
        var q = (CELL[r] * N2 + CELL[g] * N + CELL[b]) * 3, fr = FRAC[r], fg = FRAC[g], fb = FRAC[b];
        var w0 = (1 - fr) * (1 - fg), w1 = (1 - fr) * fg, w2 = fr * (1 - fg), w3 = fr * fg, hb = 1 - fb, n3 = N * 3, m3 = N2 * 3;
        var k0 = 0, k1 = 0, k2 = 0, i, w;
        i = q; w = w0 * hb; k0 += w * R[i]; k1 += w * R[i + 1]; k2 += w * R[i + 2];
        i = q + 3; w = w0 * fb; k0 += w * R[i]; k1 += w * R[i + 1]; k2 += w * R[i + 2];
        i = q + n3; w = w1 * hb; k0 += w * R[i]; k1 += w * R[i + 1]; k2 += w * R[i + 2];
        i = q + n3 + 3; w = w1 * fb; k0 += w * R[i]; k1 += w * R[i + 1]; k2 += w * R[i + 2];
        i = q + m3; w = w2 * hb; k0 += w * R[i]; k1 += w * R[i + 1]; k2 += w * R[i + 2];
        i = q + m3 + 3; w = w2 * fb; k0 += w * R[i]; k1 += w * R[i + 1]; k2 += w * R[i + 2];
        i = q + m3 + n3; w = w3 * hb; k0 += w * R[i]; k1 += w * R[i + 1]; k2 += w * R[i + 2];
        i = q + m3 + n3 + 3; w = w3 * fb; k0 += w * R[i]; k1 += w * R[i + 1]; k2 += w * R[i + 2];
        r0 = tone(r, k0, E, EN); g0 = tone(g, k1, E, EN); b0 = tone(b, k2, E, EN);
      }
      out[o] = r0; out[o + 1] = g0; out[o + 2] = b0; out[o + 3] = 255;
    }
  }
  function tone(v, k, E, EN) {
    if (k > 0.9995 && k < 1.0005) return v;
    var q = KS[v] * k, R = 1 + q - Math.sqrt(q * q + 2 * q);
    return E[(Math.sqrt(R < 0 ? 0 : R) * EN + 0.5) | 0];
  }

  /* One number per pixel, read from a cube of numbers (colour change, or a pigment's presence). */
  function field(data, cube, stride, offset) {
    var px = data.length / 4, out = new Float32Array(px), last = -1, val = 0;
    for (var i = 0; i < px; i++) {
      var o = i * 4, r = data[o], g = data[o + 1], b = data[o + 2], key = r << 16 | g << 8 | b;
      if (key !== last) {
        last = key;
        var q = CELL[r] * N2 + CELL[g] * N + CELL[b], fr = FRAC[r], fg = FRAC[g], fb = FRAC[b];
        val = 0;
        for (var d = 0; d < 8; d++) {
          var w = (d & 1 ? fr : 1 - fr) * (d & 2 ? fg : 1 - fg) * (d & 4 ? fb : 1 - fb);
          if (w) val += w * cube[(q + (d & 1 ? N2 : 0) + (d & 2 ? N : 0) + (d & 4 ? 1 : 0)) * stride + offset];
        }
      }
      out[i] = val;
    }
    return out;
  }

  F.match = { match: match, age: age, paint: paint, field: field, solve: solve, target: target, ladder: ladder, distance: distance, PRESENT: PRESENT, MAX_PIGMENTS: MAX_PIGMENTS };
})(typeof window !== "undefined" ? window : globalThis);
