/* Draws the archive card on a canvas, A4 at 300 dots per inch, so print, PDF and PNG are the same object. */
(function () {
  "use strict";
  var F = window.Fugitive, W = 2480, H = 3508, M = 150;
  var INK = "#14303a", NIL = "#cddbc9", PAPER = "#f7f8f4", EOSIN = "#960d3a";
  var PLATE = "Besley, Georgia, serif", LABEL = "'National Park', 'Segoe UI', sans-serif";

  async function fonts() {
    if (!document.fonts) return;
    await Promise.all(["800 90px Besley", "700 40px Besley", "500 40px 'National Park'", "700 40px 'National Park'"].map(function (f) {
      return document.fonts.load(f).catch(function () {});
    }));
  }
  function fit(g, text, width) {
    if (g.measureText(text).width <= width) return text;
    while (text.length > 1 && g.measureText(text + "…").width > width) text = text.slice(0, -1);
    return text.trim() + "…";
  }
  function wrap(g, text, x, y, width, line) {
    var words = text.split(" "), row = "";
    words.forEach(function (w) {
      var next = row ? row + " " + w : w;
      if (g.measureText(next).width > width && row) { g.fillText(row, x, y); y += line; row = w; } else row = next;
    });
    if (row) { g.fillText(row, x, y); y += line; }
    return y;
  }

  /*
   * d: { title, artist, detail, made, today, later (canvases), startYear, endYear, light, rows, model }
   * rows: [{ name, ci, rating, status, shift, swap, swatch }]
   */
  async function draw(d) {
    await fonts();
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    var g = c.getContext("2d");
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    g.fillStyle = INK; g.textBaseline = "alphabetic";

    /* heading */
    var y = M + 78;
    g.font = "800 92px " + PLATE;
    g.fillText(fit(g, d.title || "Untitled", W - 2 * M - 560), M, y);
    g.textAlign = "right"; g.font = "700 44px " + PLATE; g.fillText("Archive card", W - M, y - 34);
    g.font = "500 42px " + LABEL; g.fillText("Made " + d.made, W - M, y + 20);
    g.textAlign = "left"; g.font = "500 46px " + LABEL;
    var by = [d.artist, d.detail].filter(Boolean).join(", ");
    if (by) { y += 72; g.fillText(fit(g, by, W - 2 * M - 560), M, y); }
    y += 74;

    /* the two states of the work, side by side */
    var gap = 50, iw = (W - 2 * M - gap) / 2, ratio = d.today.height / d.today.width;
    var rowH = 88, table = 130 + d.rows.length * rowH, foot = 380;
    var room = Math.max(420, H - M - y - table - foot - 130);
    var ih = Math.min(iw * ratio, room), w = ih / ratio;
    [[d.today, d.startYear + ", as it is today"], [d.later, d.endYear + ", as modelled"]].forEach(function (p, i) {
      var x = M + i * (iw + gap);
      g.imageSmoothingQuality = "high";
      g.drawImage(p[0], x, y, w, ih);
      g.font = "700 46px " + PLATE; g.fillText(p[1], x, y + ih + 62);
    });
    y += ih + 130;

    /* palette */
    var X = { sw: M, name: M + 300, rate: M + 1010, shift: M + 1390, swap: M + 1500 };
    g.fillStyle = NIL; g.fillRect(M, y, W - 2 * M, 84);
    g.fillStyle = INK; g.font = "700 40px " + LABEL;
    g.fillText(d.startYear + ", " + d.endYear, X.sw + 18, y + 55);
    g.fillText("Pigment", X.name, y + 55); g.fillText("ASTM rating", X.rate, y + 55);
    g.textAlign = "right"; g.fillText("Shift, ΔE", X.shift + 50, y + 55);
    g.textAlign = "left"; g.fillText("More stable choice", X.swap, y + 55);
    y += 92;
    d.rows.forEach(function (r) {
      var half = 130, top = Math.round(rowH * .58);
      [[r.swatch.full, 0, 0, top], [r.swatch.fullAged, half, 0, top], [r.swatch.tint, 0, top, rowH - 4 - top], [r.swatch.tintAged, half, top, rowH - 4 - top]].forEach(function (s) {
        g.fillStyle = s[0]; g.fillRect(X.sw + s[1], y + s[2], half, s[3]);
      });
      g.strokeStyle = "#14303a40"; g.lineWidth = 2; g.strokeRect(X.sw, y, half * 2, rowH - 4);
      var base = y + 56;
      g.fillStyle = INK; g.font = "700 44px " + PLATE; g.fillText(r.name, X.name, base);
      var nw = g.measureText(r.name).width;
      g.font = "500 40px " + LABEL; g.fillText(fit(g, r.ci, 690 - nw), X.name + nw + 18, base);
      g.font = "800 46px " + PLATE; g.fillStyle = r.bad ? EOSIN : INK; g.fillText(r.rating, X.rate, base);
      var rw = g.measureText(r.rating).width; g.fillStyle = INK; g.font = "500 40px " + LABEL;
      if (r.status) g.fillText(r.status, X.rate + rw + 16, base);
      g.textAlign = "right"; g.font = "700 46px " + PLATE; g.fillText(r.shift, X.shift + 50, base); g.textAlign = "left";
      g.font = "500 40px " + LABEL; g.fillText(fit(g, r.swap || "", W - M - X.swap), X.swap, base);
      y += rowH;
    });

    /* what the card does and does not claim */
    g.font = "500 40px " + LABEL;
    y = Math.max(y + 70, H - M - 250);
    y = wrap(g, d.light, M, y, W - 2 * M, 54);
    y = wrap(g, "This is a model built from pigment ratings, not a measurement of this painting. Pigments were matched by colour from an image, not identified by analysis. Ratings marked estimated have no agreed ASTM category. Shift is CIEDE2000 for each pigment thinned with white.", M, y + 10, W - 2 * M, 54);
    g.font = "800 40px " + PLATE; g.textAlign = "right"; g.fillText("Fugitive", W - M, H - M + 40);
    return c;
  }
  F.card = { draw: draw };
})();
