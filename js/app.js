/* The workspace: opening images, the year slider, the cover, the report and the dialogs. */
(function () {
  "use strict";
  var F = window.Fugitive, C = F.color, M = F.model, X = F.match;
  var DATA = window.FUGITIVE_PIGMENTS, SOURCES = window.FUGITIVE_SOURCES, PRESETS = window.FUGITIVE_PRESETS;
  var ORIGINAL = {};
  DATA.forEach(function (p) { ORIGINAL[p.id] = p; });

  var $ = function (id) { return document.getElementById(id); };
  var END = M.END_YEAR, START = Math.min(Math.max(new Date().getFullYear(), 2000), END - 1), SPAN = END - START;
  var NOTICEABLE = 1.7, PLAIN = 8, STORE = "fugitive.palette.v1";
  var SPOTS = { gallery: [150, 8, false], museum: [50, 8, false], room: [500, 10, true], sill: [5000, 8, true] };
  var NUMBERS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen"];

  var state = {
    year: Math.min(END, START + 37), split: 47, view: "later", where: null, open: null,
    light: { lux: 150, hours: 8, uv: false }, swaps: new Set(),
    pigments: [], preset: "sample", touched: false, medium: "oil",
    image: null, small: null, match: null, name: "", sample: true, job: 0, ready: false
  };

  /* ------------------------------------------------------------ palette */
  function copy(p) { return Object.assign({}, p); }
  function freshPalette(preset) {
    var ids = PRESETS[preset].ids;
    return DATA.map(function (p) { var q = copy(p); q.on = !ids || ids.indexOf(p.id) >= 0; return q; });
  }
  function byId(id) { return state.pigments.find(function (p) { return p.id === id; }) || ORIGINAL[id]; }
  function savePalette() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        on: state.pigments.filter(function (p) { return p.on; }).map(function (p) { return p.id; }),
        edits: state.pigments.filter(function (p) { return !p.custom && isEdited(p); }).map(function (p) { return { id: p.id, hex: p.hex, rating: p.rating }; }),
        custom: state.pigments.filter(function (p) { return p.custom; })
      }));
    } catch (e) { /* private windows may refuse storage; the palette then lasts until the page closes */ }
  }
  function clearSaved() { try { localStorage.removeItem(STORE); } catch (e) { /* nothing was stored */ } }
  function loadPalette() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE) || "null");
      if (!s || !Array.isArray(s.on)) return null;
      var list = DATA.map(function (p) {
        var q = copy(p), e = (s.edits || []).find(function (x) { return x.id === p.id; });
        if (e && C.hexToRgb(e.hex)) q.hex = e.hex;
        if (e && M.WORDS[e.rating]) q.rating = e.rating;
        q.on = s.on.indexOf(p.id) >= 0;
        return q;
      });
      (s.custom || []).forEach(function (c) {
        if (c && c.id && C.hexToRgb(c.hex) && M.WORDS[c.rating]) {
          list.push({ id: String(c.id), name: String(c.name || "My pigment").slice(0, 40), ci: String(c.ci || "").slice(0, 20), hex: c.hex, rating: c.rating, custom: true, on: s.on.indexOf(c.id) >= 0 });
        }
      });
      return list.some(function (p) { return p.on; }) ? list : null;
    } catch (e) { return null; }
  }
  function isEdited(p) { var o = ORIGINAL[p.id]; return !!o && (o.hex !== p.hex || o.rating !== p.rating); }
  function ratingEdited(p) { return p.custom || (ORIGINAL[p.id] && ORIGINAL[p.id].rating !== p.rating); }
  /* What to print beside a rating. Nothing at all means the rating is published. */
  function mark(p) { return ratingEdited(p) ? "yours" : p.status === "estimated" ? "estimated" : ""; }

  function substitute(p) {
    if (p.rating === "I") return null;
    var s = p.swap && byId(p.swap);
    if (s && M.RATINGS.indexOf(s.rating) < M.RATINGS.indexOf(p.rating)) return s;
    /* No listed substitute (a pigment you added, say): the published I that comes nearest, thinned with white if need be. */
    var l = C.hexToLinear(p.hex), here = X.target(l[0], l[1], l[2]), best = null, bd = 1e9;
    DATA.forEach(function (q) {
      if (q.id === p.id || q.rating !== "I" || q.status !== "published") return;
      var d = X.distance(here, X.ladder(q)) + 0.05 * C.deltaE(here.lab, X.ladder(q).steps[12]);
      if (d < bd) { bd = d; best = q; }
    });
    return best;
  }
  function label(p) { return p.name + (p.ci ? ", " + p.ci : ""); }
  /* A rating can come from one kind of paint only. Say so where it is not the oil or alkyd case. */
  var MEDIUM_WORDS = { watercolour: "watercolour", oil: "oil", acrylic: "acrylic" };
  /* A rating belongs to a medium. When the pigment was rated for another one, say so. */
  function mediumNote(p) {
    if (!p.medium || p.medium === "any") return "";
    var was = p.medium === "oil and alkyd" ? "oil or alkyd" : p.medium;
    if (p.medium === "oil and alkyd") return state.medium === "oil" || state.medium === "acrylic" ? "" : "borrowed from oil and alkyd";
    return p.medium === state.medium ? p.medium : "borrowed from " + was;
  }
  function effectiveRating(p) { return state.swaps.has(p.id) && substitute(p) ? substitute(p).rating : p.rating; }

  /* ------------------------------------------------------------ notices */
  var undo = null;
  function notice(text, act, fn) {
    $("noticeText").textContent = text;
    $("noticeAct").hidden = !act; $("noticeAct").textContent = act || ""; undo = fn || null;
    $("notice").hidden = false; fit();
  }
  function hush() { $("notice").hidden = true; undo = null; fit(); }
  $("noticeClose").onclick = hush;
  /* The palette is the one thing that makes the forecast true, so say so until it has been set. */
  function palettePrompt() {
    var seen = false;
    try { seen = localStorage.getItem("fugitive.prompt.v1") === "hidden"; } catch (e) { seen = false; }
    var box = $("palettePrompt"), line = box.querySelector("p"), go = $("promptPalette"), n = state.pigments.filter(function (p) { return p.on; }).length;
    /* The sample arrives with its palette already known, so it is confirmed from the start and said
       out loud above the artwork. Only a picture the visitor opens needs confirming first. */
    var known = state.sample && state.preset === "sample";
    if (known) {
      line.textContent = "Palette confirmed: the " + n + " paints this sample was painted with. Every number below assumes exactly these. Open your own image to confirm the paints you used.";
      go.textContent = "Change palette";
      box.hidden = false;
    } else {
      line.textContent = "The forecast is only as good as the palette. Confirm the paints you actually used and the match gets much closer.";
      go.textContent = "Confirm your paints";
      box.hidden = seen || state.touched;
    }
  }
  $("promptPalette").onclick = function () { $("paletteBtn").click(); };
  function firstRun() {
    var done = false;
    try { done = localStorage.getItem("fugitive.step1.v1") === "done"; } catch (e) { done = false; }
    /* The sample is already confirmed, so nothing blocks it. A visitor's own picture is gated here,
       before any forecast is drawn, so the palette is never guessed at behind their back. */
    if (state.sample || done || state.touched || $("paletteDlg").open) return;
    $("paletteBtn").click();
  }
  $("promptHide").onclick = function () {
    $("palettePrompt").hidden = true;
    try { localStorage.setItem("fugitive.prompt.v1", "hidden"); } catch (e) { /* private windows */ }
  };
  $("noticeAct").onclick = function () { var f = undo; hush(); if (f) f(); };

  /* ------------------------------------------------------------ opening an image */
  function surface(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function context(c) { return c.getContext("2d", { willReadFrequently: true }); }
  function shrink(img, w, h, side) {
    var k = Math.min(1, side / Math.max(w, h)), tw = Math.max(1, Math.round(w * k)), th = Math.max(1, Math.round(h * k));
    /* Halve in stages so that a very large image does not alias. */
    var cw = Math.min(w, tw * 2), ch = Math.min(h, th * 2), a = surface(cw, ch), g = context(a);
    g.imageSmoothingQuality = "high"; g.fillStyle = "#fff"; g.fillRect(0, 0, cw, ch); g.drawImage(img, 0, 0, cw, ch);
    if (cw === tw && ch === th) return a;
    var b = surface(tw, th), q = context(b);
    q.imageSmoothingQuality = "high"; q.drawImage(a, 0, 0, tw, th);
    a.width = a.height = 0;
    return b;
  }
  function pixels(c) { return context(c).getImageData(0, 0, c.width, c.height); }

  function decode(url) {
    return new Promise(function (ok, no) {
      var img = new Image();
      img.onload = function () { img.naturalWidth && img.naturalHeight ? ok(img) : no(new Error("empty")); };
      img.onerror = function () { no(new Error("unreadable")); };
      img.src = url;
    });
  }
  async function openFile(file) {
    if (!file) return;
    var name = file.name || "Pasted image";
    if (file.type && file.type.indexOf("image/") !== 0) {
      return notice("“" + name + "” is not an image. Open a JPEG, PNG or WebP instead.");
    }
    if (!file.size) return notice("“" + name + "” is empty. Open a different file.");
    var url = URL.createObjectURL(file), img;
    try { img = await decode(url); }
    catch (e) {
      URL.revokeObjectURL(url);
      return notice(/hei[cf]/i.test(file.type + name)
        ? "This browser cannot open HEIC photos. Save the photo as a JPEG and open that."
        : "“" + name + "” could not be opened as an image. It may be damaged, too large for this browser or in a format it does not know. Try a JPEG or PNG.");
    }
    var fine = false;
    try { fine = setImage(img, name, false); }
    catch (e) { notice("This browser ran out of room for “" + name + "”. Save a smaller copy, under about 8,000 pixels wide, and open that."); }
    URL.revokeObjectURL(url);
    if (fine) {
      if (!state.touched) { state.preset = "all"; state.pigments = freshPalette("all"); }
      palettePrompt(); rematch(); setTimeout(firstRun, 300);
    }
  }
  function setImage(img, name, sample) {
    var w = img.naturalWidth, h = img.naturalHeight, side = Math.min(window.innerWidth, window.innerHeight) < 600 ? 1100 : 1400;
    var full = shrink(img, w, h, side), data = pixels(full);
    var small = shrink(full, full.width, full.height, side < 1400 ? 440 : 560);
    state.image = { w: full.width, h: full.height, data: data.data, canvas: full };
    state.small = { w: small.width, h: small.height, data: pixels(small).data, canvas: small, work: surface(small.width, small.height) };
    state.name = name; state.sample = sample; state.match = null; state.ready = false; state.view = "later"; state.where = null; state.open = null; state.swaps.clear();
    ["today", "later"].forEach(function (id) { $(id).width = full.width; $(id).height = full.height; });
    context($("today")).drawImage(full, 0, 0); context($("later")).drawImage(full, 0, 0);
    $("fileName").textContent = sample ? "Sample painting" : name;
    document.querySelector(".acts").classList.toggle("fresh", sample);
    $("openBtn").textContent = sample ? "Open your image" : "Open another image";
    $("photoNote").hidden = sample;
    if (w * h > 24e6) notice("Scaled down from " + w + " × " + h + " to " + full.width + " × " + full.height + " pixels to work on. Your file is unchanged and stays on this device.");
    else hush();
    return true;
  }

  /* ------------------------------------------------------------ matching and ageing */
  async function rematch() {
    var job = ++state.job, active = state.pigments.filter(function (p) { return p.on; });
    state.match = null; state.ready = false;
    $("app").classList.add("busy"); $("cardBtn").disabled = true; $("heatBtn").disabled = true;
    $("summary").textContent = "Matching colours to pigments.";
    var say = function (f) { if (job === state.job) $("labLater").textContent = "Matching pigments, " + Math.round(f * 100) + "%"; placeLabels(); };
    say(0);
    var m = await X.match(state.image.data, active, say, function () { return job === state.job; });
    if (!m || job !== state.job) return;
    state.match = m; state.ready = true;
    state.swaps.forEach(function (id) { if (!m.pigments.some(function (p) { return p.id === id; })) state.swaps.delete(id); });
    if (state.where && !m.pigments.some(function (p) { return p.id === state.where; })) setView("later");
    $("app").classList.remove("busy"); $("cardBtn").disabled = false; $("heatBtn").disabled = false;
    state.repaintMatch = null; $("repaintBtn").hidden = false;
    refresh();
  }
  /* The same work with every fugitive pigment swapped for a more stable one. */
  function repaintPalette() {
    var out = [], seen = {};
    state.pigments.filter(function (p) { return p.on; }).forEach(function (p) {
      var s = p.rating !== "I" ? substitute(p) : null;
      var use = s ? byId(s.id) : p;
      if (!seen[use.id]) { seen[use.id] = 1; out.push(use); }
    });
    return out;
  }
  function repaintKey() {
    return state.pigments.filter(function (p) { return p.on; }).map(function (p) { return p.id + ":" + p.rating; }).join(",") + "|" + (state.image ? state.image.w : 0);
  }
  async function toggleRepaint() {
    if (!state.ready) return;
    if (state.view === "repaint") { setView("later"); return; }
    if (!state.repaintMatch || state.repaintKey !== repaintKey()) {
      $("summary").textContent = "Matching the repaint with more stable pigments.";
      state.repaintMatch = await X.match(state.image.data, repaintPalette(), null, null);
      state.repaintKey = repaintKey();
    }
    state.view = "repaint"; state.where = null;
    setSplit(50);
    $("repaintBtn").setAttribute("aria-pressed", "true");
    $("heatBtn").setAttribute("aria-pressed", false); $("legend").hidden = true;
    drawTodayAged(); render(true); report(); placeLabels();
  }
  function agedRepaint(year) {
    var m = state.repaintMatch;
    return X.age(m, m.pigments.map(function (p) { return M.fraction(effectiveRating(byId(p.id)), state.light, year - START); }), true);
  }
  function drawTodayAged() {
    if (!state.ready) return;
    var c = $("today"), g = context(c), d = g.createImageData(state.image.w, state.image.h);
    X.paint(state.image.data, d.data, aged(state.year, true));
    g.putImageData(d, 0, 0);
  }
  function aged(year, skipDelta) {
    return X.age(state.match, state.match.pigments.map(function (p) { return M.fraction(effectiveRating(byId(p.id)), state.light, year - START); }), skipDelta);
  }

  /* Colours of the heat map, dark and cool to hot and pale. */
  var RAMP = [[0, "#16303a"], [0.16, "#3f5f5c"], [0.45, "#c04f6a"], [0.75, "#ff4f86"], [1, "#ffe9c9"]].map(function (s) { return [s[0], C.hexToRgb(s[1])]; });
  var RAMP_TABLE = new Uint8ClampedArray(256 * 3);
  for (var i = 0; i < 256; i++) {
    var t = i / 255, k = 0;
    while (k < RAMP.length - 2 && t > RAMP[k + 1][0]) k++;
    var u = (t - RAMP[k][0]) / (RAMP[k + 1][0] - RAMP[k][0]);
    for (var j = 0; j < 3; j++) RAMP_TABLE[i * 3 + j] = RAMP[k][1][j] + (RAMP[k + 1][1][j] - RAMP[k][1][j]) * u;
  }
  function heatIndex(dE) { return Math.round(255 * Math.pow(Math.min(1, dE / 50), 0.75)); }
  function paintHeat(src, out, delta) {
    var v = X.field(src, delta, 1, 0);
    for (var i = 0, o = 0; i < v.length; i++, o += 4) {
      var h = heatIndex(v[i]) * 3, s = 0.66 + 0.44 * (0.3 * src[o] + 0.59 * src[o + 1] + 0.11 * src[o + 2]) / 255;
      out[o] = RAMP_TABLE[h] * s; out[o + 1] = RAMP_TABLE[h + 1] * s; out[o + 2] = RAMP_TABLE[h + 2] * s; out[o + 3] = 255;
    }
  }
  function paintWhere(src, out, id) {
    var m = state.match, k = m.pigments.findIndex(function (p) { return p.id === id; });
    var v = X.field(src, m.sway, m.pigments.length, k);
    for (var i = 0, o = 0; i < v.length; i++, o += 4) {
      var a = Math.max(0, Math.min(1, (v[i] - X.PRESENT * 0.6) / (X.PRESENT * 0.8))), g = 130 + 0.34 * (0.3 * src[o] + 0.59 * src[o + 1] + 0.11 * src[o + 2]);
      for (var j = 0; j < 3; j++) out[o + j] = g + (src[o + j] - g) * a;
      out[o + 3] = 255;
    }
  }
  function paintInto(src, out, a) {
    if (state.view === "repaint") X.paint(src, out, agedRepaint(state.year));
    else if (state.view === "heat") paintHeat(src, out, a.delta);
    else if (state.view === "where") paintWhere(src, out, state.where);
    else X.paint(src, out, a);
  }

  /* While the slider moves, a small copy is aged and stretched. Once it rests, the full image is. */
  var settle = 0, queued = false;
  function render(now) {
    if (!state.ready) return;
    clearTimeout(settle);
    if (now) return renderFull();
    if (!queued) {
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        if (!state.ready) return;
        var s = state.small, g = context(s.work), d = g.createImageData(s.w, s.h);
        paintInto(s.data, d.data, aged(state.year, state.view !== "heat")); g.putImageData(d, 0, 0);
        var c = $("later"), q = context(c); q.imageSmoothingQuality = "high"; q.drawImage(s.work, 0, 0, c.width, c.height);
      });
    }
    settle = setTimeout(renderFull, 140);
  }
  function renderFull() {
    if (!state.ready) return;
    var g = context($("later")), d = g.createImageData(state.image.w, state.image.h);
    paintInto(state.image.data, d.data, aged(state.year, state.view !== "heat"));
    g.putImageData(d, 0, 0);
    if (state.view === "repaint") drawTodayAged();
  }
  function renderThumb() {
    var s = state.small, g = context(s.work), d = g.createImageData(s.w, s.h), c = $("heatThumb"), q = context(c);
    paintHeat(s.data, d.data, aged(END).delta); g.putImageData(d, 0, 0);
    c.height = Math.round(c.width * Math.min(1.2, Math.max(0.5, s.h / s.w)));
    var k = Math.max(c.width / s.w, c.height / s.h);
    q.imageSmoothingQuality = "high"; q.drawImage(s.work, (c.width - s.w * k) / 2, (c.height - s.h * k) / 2, s.w * k, s.h * k);
  }

  /* ------------------------------------------------------------ the artwork */
  function fit() {
    if (!state.image) return;
    var bench = document.querySelector(".bench"), pad = getComputedStyle(bench), phone = window.matchMedia("(max-width: 700px)").matches, wide = window.matchMedia("(min-width: 1121px)").matches;
    var room = bench.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight) - (phone ? 0 : 108);
    var used = document.querySelector(".head").offsetHeight + ($("notice").hidden ? 0 : $("notice").offsetHeight + 10) + 32 + 114 + $("lightForm").offsetHeight + 24;
    var tall = phone ? window.innerHeight * 0.6 : wide ? Math.max(300, window.innerHeight - used) : window.innerHeight * 0.66;
    var k = Math.min(room / state.image.w, tall / state.image.h);
    var w = Math.max(40, Math.round(state.image.w * k)), h = Math.max(40, Math.round(state.image.h * k));
    bench.style.setProperty("--aw", w + "px"); bench.style.setProperty("--ah", h + "px");
    placeLabels();
  }
  function placeLabels() {
    var w = $("frame").clientWidth, x = Math.min(w - 26, Math.max(26, w * state.split / 100)), l = $("labToday"), r = $("labLater");
    var short = w < 560;
    l.textContent = short ? (w < 380 ? "Today" : "As it is today") : "Covered: as it is today";
    if (state.ready) {
      if (state.view === "repaint") {
        l.textContent = short ? "As painted, " + state.year : "As painted, in " + state.year;
        r.textContent = short ? "Repainted, " + state.year : "Repainted with stable pigments, " + state.year;
        l.style.visibility = r.style.visibility = "visible";
        return;
      }
      r.textContent = state.view === "heat" ? (short ? "Heat map, " + state.year : "Heat map: change by " + state.year)
        : state.view === "where" ? (short ? byId(state.where).name : "Where " + byId(state.where).name.toLowerCase() + " is")
        : short ? "In " + state.year : "Exposed: in " + state.year;
    }
    l.style.visibility = l.offsetWidth + 36 <= x + 1 ? "visible" : "hidden";
    r.style.visibility = r.offsetWidth + 36 <= w - x + 1 ? "visible" : "hidden";
  }
  function setSplit(p) {
    state.split = Math.max(0, Math.min(100, p));
    $("art").style.setProperty("--split", state.split + "%");
    $("edge").hidden = state.split < 0.3 || state.split > 99.7;
    var t = $("tab"); t.setAttribute("aria-valuenow", Math.round(state.split)); t.setAttribute("aria-valuetext", Math.round(state.split) + "% covered");
    placeLabels();
  }
  var savedSplit = 47;
  function setView(v, id) {
    if (state.view === "repaint" && v !== "repaint") {
      context($("today")).drawImage(state.image.canvas, 0, 0);
      $("repaintBtn").setAttribute("aria-pressed", "false");
    }
    if (state.view === "later" && v !== "later") { savedSplit = state.split; setSplit(0); }
    else if (state.view !== "later" && v === "later" && state.split === 0) setSplit(savedSplit);
    state.view = v; state.where = v === "where" ? id : null;
    $("heatBtn").setAttribute("aria-pressed", v === "heat"); $("legend").hidden = v !== "heat";
    $("heatLabel").textContent = v === "heat" ? "Back to the painting" : "Heat map: what dies first";
    if (v === "heat" && state.year === START) setYear(END);
    $("later").setAttribute("aria-label", v === "heat" ? "Heat map of colour change" : v === "where" ? "Where this pigment was found" : "The artwork in the chosen year");
    placeLabels(); render(true); markRows();
  }
  $("heatBtn").onclick = function () { setView(state.view === "heat" ? "later" : "heat"); };
  $("repaintBtn").onclick = toggleRepaint;

  function dragSplit(el) {
    var from = null, live = false;
    el.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      from = { x: e.clientX, y: e.clientY };
      /* A finger may only be scrolling the page, so wait for a sideways move. */
      live = e.pointerType === "mouse" || el !== $("frame");
      if (live) { el.setPointerCapture(e.pointerId); move(e); }
    });
    el.addEventListener("pointermove", function (e) {
      if (!from) return;
      if (!live) { var dx = Math.abs(e.clientX - from.x); live = dx > 6 && dx > Math.abs(e.clientY - from.y); if (live) el.setPointerCapture(e.pointerId); }
      if (live) move(e);
    });
    ["pointerup", "pointercancel"].forEach(function (n) { el.addEventListener(n, function () { from = null; live = false; }); });
    function move(e) { var b = $("frame").getBoundingClientRect(); setSplit((e.clientX - b.left) / b.width * 100); }
  }
  dragSplit($("frame")); dragSplit($("tab"));
  $("tab").addEventListener("keydown", function (e) {
    var step = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2, PageDown: -10, PageUp: 10 }[e.key];
    if (e.key === "Home") setSplit(0); else if (e.key === "End") setSplit(100); else if (step) setSplit(state.split + step); else return;
    e.preventDefault();
  });

  /* ------------------------------------------------------------ the year */
  var axisStops = [];
  /* The dose is what the paint sees; the year is only a scenario for getting there. */
  function axisLabels() {
    var kids = $("years").children;
    axisStops.forEach(function (v, i) {
      var s = kids[i]; if (!s) return;
      var d = M.dose(state.light, v - START);
      s.textContent = "";
      s.append(el("b", "", d < 10 ? d.toFixed(1) : String(Math.round(d))), el("i", "", v));
    });
    $("year").setAttribute("aria-label", "Exposure: " + M.dose(state.light, state.year - START).toFixed(1) + " million lux hours by " + state.year);
  }
  function buildScale() {
    var y, pct = function (v) { return (v - START) / SPAN * 100; };
    for (y = START; y <= END; y++) { var t = document.createElement("i"); t.style.left = pct(y) + "%"; if ((y - END) % 10 === 0) t.className = "ten"; $("ticks").append(t); }
    var stops = [];
    for (y = END; y > START; y -= 10) stops.unshift(y);
    if (stops[0] - START < 4 && stops.length > 1) stops.shift();
    stops.unshift(START);
    stops.forEach(function (v, i) {
      if (i) { var b = document.createElement("i"); b.style.flex = v - stops[i - 1] + " 0 0"; $("bar").append(b); }
      var s = document.createElement("span"); s.style.left = pct(v) + "%"; $("years").append(s);
    });
    axisStops = stops; axisLabels();
    var r = $("year"); r.min = START; r.max = END;
    r.addEventListener("input", function () { setYear(+r.value); });
  }
  function setYear(y) {
    state.year = y; $("year").value = y; $("yearOut").textContent = y;
    document.querySelector(".time").style.setProperty("--at", (y - START) / SPAN * 100 + "%");
    wool(); swatches(); placeLabels(); render();
  }
  function wool() {
    var card = M.woolCard(state.light, state.year - START), box = $("wool");
    if (!box.children.length) card.forEach(function (_, i) {
      var d = document.createElement("div"); d.innerHTML = "<b>" + (i + 1) + "</b><i></i><i></i>"; box.append(d);
    });
    card.forEach(function (c, i) { var s = box.children[i].querySelectorAll("i"); s[0].style.backgroundColor = c.today; s[1].style.backgroundColor = c.aged; });
    box.setAttribute("aria-label", "Blue wool reference card in the same light, today and in " + state.year + ". Strip 1 fades fastest, strip 8 slowest.");
    $("woolNote").textContent = "Blue wool card, same light, " + state.year;
    $("colSwatch").textContent = "Today, then " + state.year;
  }

  /* ------------------------------------------------------------ the light */
  function readLight() {
    var lux = parseFloat($("lux").value), hours = parseFloat($("hours").value);
    if (isFinite(lux)) state.light.lux = Math.min(100000, Math.max(1, lux));
    if (isFinite(hours)) state.light.hours = Math.min(24, Math.max(0, hours));
    state.light.uv = $("uv").value === "yes";
    showSpot(); refresh();
  }
  function showLight() { $("lux").value = state.light.lux; $("hours").value = state.light.hours; $("uv").value = state.light.uv ? "yes" : "no"; showSpot(); }
  function showSpot() {
    var L = state.light, hit = Object.keys(SPOTS).find(function (k) { var s = SPOTS[k]; return s[0] === L.lux && s[1] === L.hours && s[2] === L.uv; });
    $("spot").value = hit || "custom";
  }
  $("spot").onchange = function () {
    var s = SPOTS[$("spot").value]; if (!s) return;
    state.light = { lux: s[0], hours: s[1], uv: s[2] }; showLight(); refresh();
  };
  ["lux", "hours"].forEach(function (id) {
    $(id).addEventListener("input", readLight);
    $(id).addEventListener("change", showLight);      /* puts back a tidy value after an empty or silly entry */
  });
  $("uv").onchange = readLight;
  $("lightForm").addEventListener("submit", function (e) { e.preventDefault(); });

  /* ------------------------------------------------------------ the report */
  function num(v) { return v > 0 && v < 1 ? "<1" : String(Math.round(v)); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function rowsData() {
    return state.match.pigments.map(function (mp, i) {
      var p = byId(mp.id), r = effectiveRating(p);
      /* IV and V are the rows the micro-fade test shows the model can overshoot by about three times. */
      return { p: p, rating: r, cover: state.match.cover[i], bound: M.RATINGS.indexOf(r) >= 3, shift: M.shift(p, r, state.light, SPAN), low: M.shift(p, r, state.light, SPAN, 1), high: M.shift(p, r, state.light, SPAN, -1) };
    }).sort(function (a, b) { return b.shift - a.shift || b.cover - a.cover; });
  }
  function percent(c) { return c < 0.005 ? "under 1%" : Math.round(c * 100) + "%"; }

  function report() {
    if (!state.ready) return;
    var rows = rowsData(), weak = rows.filter(function (r) { return r.p.rating !== "I"; }), firm = rows.filter(function (r) { return r.p.rating === "I"; });
    weak.sort(function (a, b) { return M.RATINGS.indexOf(b.p.rating) - M.RATINGS.indexOf(a.p.rating) || b.shift - a.shift; });
    var plain = rows.filter(function (r) { return r.shift >= PLAIN; }).length, faint = rows.filter(function (r) { return r.shift >= NOTICEABLE && r.shift < PLAIN; }).length, n = rows.length;
    /* A rating is a class, not a number. Read at its fastest and slowest end, the count is a range. */
    var tight = rows.filter(function (r) { return r.low >= PLAIN; }).length, loose = rows.filter(function (r) { return r.high >= PLAIN; }).length;
    $("summary").textContent = plain && plain === n ? "Everything here will look plainly different by " + END + "."
      : plain ? NUMBERS[plain] + " of these " + NUMBERS[n].toLowerCase() + " will look plainly different by " + END + "."
      : faint ? "Nothing fades badly. " + NUMBERS[faint] + " will shift just enough to notice by " + END + "."
      : "Nothing here should visibly fade by " + END + " in this light.";
    if (tight !== loose) {
      $("summary").textContent += " Read at the slowest and fastest end of each rating, that is between "
        + NUMBERS[tight].toLowerCase() + " and " + NUMBERS[loose].toLowerCase() + ".";
    }
    if (state.view === "repaint" && state.repaintMatch) {
      var e0 = state.repaintMatch.error;
      $("summary").textContent += " The repaint sits " + (e0 < 10 ? e0.toFixed(1) : Math.round(e0)) + " ΔE00 from your painting today: that is the colour given up for permanence.";
    }
    $("matchNote").textContent = (state.match.error > 5 ? "Some colours here are out of reach of this palette, so treat this as a rough match. " : "")
      + (state.sample && state.preset === "sample" ? "Matched by colour against the paints the sample was made from." : "Matched by colour, which cannot tell look-alike paints apart. Edit the palette to the ones you used.");
    var borrowed = rows.filter(function (r) { return /^borrowed/.test(mediumNote(r.p)); }).length;
    $("mediumLine").textContent = "Ratings are for " + MEDIUM_WORDS[state.medium] + ". "
      + (state.medium === "oil" || state.medium === "acrylic" ? "The model follows the pigment, not the binder: a real oil film yellows and darkens as well, which this does not show. " : "")
      + (borrowed ? NUMBERS[borrowed] + " of these " + NUMBERS[n].toLowerCase() + (borrowed === 1 ? " was" : " were") + " published for another medium and " + (borrowed === 1 ? "is" : "are") + " marked borrowed."
        : "Every rating here was published for this medium.");
    fill($("weak"), weak, false); fill($("stable"), firm, true);
    $("weak").hidden = !weak.length; $("stable").hidden = $("stableTitle").hidden = !firm.length;
    var worst = firm.reduce(function (a, r) { return Math.max(a, r.shift); }, 0);
    $("stableTitle").textContent = worst < NOTICEABLE ? "These barely move" : "Rated I, but this is a lot of light";
    var est = rows.filter(function (r) { return mark(r.p) === "estimated"; }).length, yours = rows.filter(function (r) { return mark(r.p) === "yours"; }).length, pub = n - est - yours;
    $("tally").textContent = [pub + (pub === 1 ? " rating published" : " ratings published"), est + " estimated", yours ? yours + " yours" : ""].filter(Boolean).join(", ") + ".";
  }
  function fill(list, rows, tight) {
    list.textContent = "";
    rows.forEach(function (r) {
      var p = r.p, s = substitute(p), on = state.swaps.has(p.id) && s, li = el("li"), b = el("button", "row"), m = on ? "if swapped" : mark(p);
      b.type = "button"; b.dataset.id = p.id; b.setAttribute("aria-expanded", state.open === p.id);
      var paint = el("span", "paint"); for (var i = 0; i < 4; i++) paint.append(el("i"));
      var what = el("span", "what");
      what.append(el("span", "name", p.name), el("span", "ci", tight ? [p.ci, mediumNote(p)].filter(Boolean).join(", ") : [p.ci, mediumNote(p), "in " + percent(r.cover) + " of the pixels"].filter(Boolean).join(", ")));
      if (s) what.append(el("span", "swap", (on ? "Trying " : "Swap for ") + label(s) + " (" + s.rating + ")"));
      var rate = el("span", "rate"), big = el("b", M.RATINGS.indexOf(r.rating) > 1 ? "bad" : "", r.rating);
      if (r.bound) rate.append(el("em", "", "upper bound"));
      rate.append(big); if (m) rate.append(el("em", "", m));
      var sh = el("span", "shift", num(r.shift));
      b.append(paint, what, rate, sh);
      b.setAttribute("aria-label", p.name + ", " + p.ci + (mediumNote(p) ? ", rated for " + mediumNote(p) : "") + ". ASTM rating " + r.rating + (m ? ", " + m : ", published") + ". Shifts " + num(r.shift) + " Delta E by " + END + "." + (s ? " More stable: " + label(s) + "." : "") + " Details");
      b.onclick = function () { state.open = state.open === p.id ? null : p.id; report(); var again = document.querySelector('.row[data-id="' + p.id + '"]'); if (again) again.focus({ preventScroll: true }); };
      li.append(b);
      if (state.open === p.id) li.append(details(r, s));
      list.append(li);
    });
    swatches();
  }
  function links(parent, keys) {
    keys.forEach(function (k, i) {
      var s = SOURCES[k]; if (!s) return;
      var a = el("a", "", s.title); a.href = s.url; a.target = "_blank"; a.rel = "noopener noreferrer";
      if (i) parent.append("; "); parent.append(a);
    });
    parent.append(".");
  }
  function details(r, s) {
    var p = r.p, box = el("div", "more");
    if (p.custom) box.append(el("p", "", "You added this pigment and its rating."));
    else {
      if (ratingEdited(p)) box.append(el("p", "", "You changed this rating from " + ORIGINAL[p.id].rating + " to " + p.rating + "."));
      var origin = p.status === "estimated" ? "Estimated, not measured. "
        : mediumNote(ORIGINAL[p.id]) ? "Published for " + mediumNote(ORIGINAL[p.id]) + ". " : "Published. ";
      box.append(el("p", "", origin + ORIGINAL[p.id].basis));
      var q = el("p", "", "Source: "); links(q, p.source); box.append(q);
    }
    box.append(el("p", "", "Likely shift by " + END + ": " + (num(r.low) === num(r.high) ? (r.high < 1 ? "under 1" : "about " + num(r.high)) : (r.low < 1 ? "under 1" : num(r.low)) + " to " + num(r.high)) + " ΔE, allowing one blue wool step either way. Found in " + percent(r.cover) + " of the pixels."));
    if (p.tip) box.append(el("p", "", p.tip));
    var row = el("div", "btns"), where = el("button", "", state.where === p.id ? "Stop showing" : "Show where it is"), none = el("button", "", "I did not use this");
    where.type = none.type = "button"; where.setAttribute("aria-pressed", state.where === p.id);
    where.onclick = function () { state.where === p.id ? setView("later") : setView("where", p.id); report(); refocus(p.id, 0); bringArt(); };
    row.append(where);
    if (s) {
      var on = state.swaps.has(p.id), sw = el("button", "", on ? "Undo the swap" : "Try the swap"); sw.type = "button"; sw.setAttribute("aria-pressed", on);
      sw.onclick = function () { on ? state.swaps.delete(p.id) : state.swaps.add(p.id); if (state.view === "where") setView("later"); refresh(); refocus(p.id, 1); };
      row.append(sw);
    }
    none.onclick = function () {
      if (state.pigments.filter(function (x) { return x.on; }).length < 2) return notice("The palette needs at least one pigment.");
      setPalette(function () { p.on = false; });
      notice(p.name + " is off the palette. The image was matched again without it.", "Put it back", function () { setPalette(function () { byId(p.id).on = true; }); });
    };
    row.append(none); box.append(row);
    return box;
  }
  function refocus(id, n) { var b = document.querySelector('.row[data-id="' + id + '"]'); b = b && b.parentNode.querySelectorAll(".btns button")[n]; if (b) b.focus({ preventScroll: true }); }
  function bringArt() { if (window.matchMedia("(max-width: 1120px)").matches && state.view !== "later") $("art").scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  function markRows() { document.querySelectorAll(".row[aria-expanded=true]").forEach(function (b) { var w = b.parentNode.querySelector(".btns button"); if (w) { var on = state.where === b.dataset.id; w.setAttribute("aria-pressed", on); w.textContent = on ? "Stop showing" : "Show where it is"; } }); }
  function swatches() {
    document.querySelectorAll(".row").forEach(function (b) {
      var p = byId(b.dataset.id); if (!p) return;
      var s = M.swatches(p, effectiveRating(p), state.light, state.year - START), c = b.querySelectorAll(".paint i");
      [s.full, s.fullAged, s.tint, s.tintAged].forEach(function (h, i) { c[i].style.background = h; });
    });
  }
  function refresh() {
    wool();
    if (axisStops.length) axisLabels();
    var d = M.dose(state.light, SPAN);
    $("doseNote").textContent = "That adds up to " + d.toLocaleString("en", { maximumFractionDigits: d < 10 ? 1 : 0 }) + " million lux hours by " + END
      + ". Published doses for a just-noticeable fade span about forty times, so read the year as uncertain by decades.";
    if (state.ready) { report(); render(); renderThumb(); placeLabels(); }
    fit();
  }
  function setPalette(change) { change(); state.touched = true; state.preset = null; savePalette(); rematch(); }

  /* ------------------------------------------------------------ dialogs */
  document.querySelectorAll("dialog").forEach(function (d) {
    d.querySelectorAll("[data-close]").forEach(function (b) { b.onclick = function () { d.close(); }; });
    d.addEventListener("click", function (e) { if (e.target === d) { var b = d.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) d.close(); } });
  });

  /* ------------------------------------------------------------ medium */
  $("medium").value = state.medium;
  $("medium").onchange = function () { state.medium = $("medium").value; report(); };
  try { var savedMedium = localStorage.getItem("fugitive.medium.v1"); if (savedMedium && MEDIUM_WORDS[savedMedium]) { state.medium = savedMedium; $("medium").value = savedMedium; } } catch (e) { /* private windows */ }
  var setMedium = $("medium").onchange;
  $("medium").onchange = function () { setMedium(); try { localStorage.setItem("fugitive.medium.v1", state.medium); } catch (e) { /* private windows */ } };

  var draft = [], draftPreset = null, serial = 0;
  $("paletteBtn").onclick = function () { draft = state.pigments.map(copy); draftPreset = state.preset; drawPalette(); $("paletteDlg").showModal(); $("paletteDlg").querySelector(".dbody").scrollTop = 0; };
  function drawPalette() {
    var box = $("presets"); box.textContent = "";
    Object.keys(PRESETS).forEach(function (k) {
      if (k === "sample" && !state.sample) return;
      var b = el("button", draftPreset === k ? "solid" : "", PRESETS[k].name); b.type = "button"; b.setAttribute("aria-pressed", draftPreset === k);
      b.onclick = function () { var ids = PRESETS[k].ids; draft.forEach(function (p) { p.on = !ids || ids.indexOf(p.id) >= 0; }); draftPreset = k; drawPalette(); };
      box.append(b);
    });
    var list = $("palList"); list.textContent = "";
    draft.forEach(function (p) { list.append(paletteRow(p)); });
    count();
  }
  function paletteRow(p) {
    var li = el("li", p.on ? "" : "off"), tick = el("label", "tick"), c = el("input"), col = el("input"), n = el("div", "n"), sel = el("select"), note = el("span");
    c.type = "checkbox"; c.checked = p.on; c.setAttribute("aria-label", "Use " + p.name); tick.append(c);
    c.onchange = function () { p.on = c.checked; li.classList.toggle("off", !p.on); draftPreset = null; pressPresets(); count(); };
    col.type = "color"; col.value = p.hex; col.setAttribute("aria-label", "Colour of " + p.name);
    col.oninput = function () { p.hex = col.value; describe(); };
    M.RATINGS.forEach(function (r) { var o = el("option", "", r); o.value = r; sel.append(o); });
    sel.value = p.rating; sel.setAttribute("aria-label", "ASTM rating of " + p.name);
    sel.onchange = function () { p.rating = sel.value; describe(); };
    function describe() {
      note.textContent = p.custom ? "Your rating" : p.ci + ", " + (ratingEdited(p) ? "your rating, was " + ORIGINAL[p.id].rating : p.status) + (ORIGINAL[p.id].hex !== p.hex ? ", your colour" : "");
    }
    if (p.custom) {
      var nm = el("input"), ci = el("input"), del = el("button", "remove", "Remove");
      nm.type = ci.type = "text"; nm.maxLength = 40; ci.maxLength = 20; nm.value = p.name; ci.value = p.ci; nm.placeholder = "Name"; ci.placeholder = "Colour Index name, if known";
      nm.setAttribute("aria-label", "Pigment name"); ci.setAttribute("aria-label", "Colour Index name");
      nm.oninput = function () { p.name = nm.value; }; ci.oninput = function () { p.ci = ci.value.trim(); };
      del.type = "button"; del.onclick = function () { draft.splice(draft.indexOf(p), 1); li.remove(); count(); $("addPigment").focus(); };
      n.append(nm, ci, note); describe(); li.append(tick, col, n, sel, del);
    } else { n.append(el("b", "", p.name), note); describe(); li.append(tick, col, n, sel); }
    return li;
  }
  function pressPresets() { $("presets").querySelectorAll("button").forEach(function (b) { b.classList.remove("solid"); b.setAttribute("aria-pressed", "false"); }); }
  function count() {
    var n = draft.filter(function (p) { return p.on; }).length;
    $("palCount").textContent = n ? n + " of " + draft.length + " ticked" : "Tick at least one pigment";
    $("palApply").disabled = !n;
  }
  $("addPigment").onclick = function () {
    var p = { id: "own-" + Date.now() + "-" + (++serial), name: "My pigment", ci: "", hex: "#b0406a", rating: "III", custom: true, on: true };
    draft.push(p); draftPreset = null; pressPresets();
    var li = paletteRow(p); $("palList").append(li); count(); var f = li.querySelector(".n input"); f.focus(); f.select(); li.scrollIntoView({ block: "center" });
  };
  $("restore").onclick = function () { draftPreset = state.sample ? "sample" : "all"; draft = freshPalette(draftPreset); drawPalette(); $("paletteDlg").querySelector(".dbody").scrollTop = 0; };
  $("paletteForm").addEventListener("submit", function (e) {
    if (!draft.some(function (p) { return p.on; })) { e.preventDefault(); return; }
    draft.forEach(function (p) { if (p.custom) p.name = p.name.trim() || "My pigment"; });
    state.pigments = draft.map(copy); state.preset = draftPreset;
    /* Choosing a ready-made palette is a choice too, except when it is simply the default put back. */
    state.touched = !(draftPreset === "sample" || (draftPreset === "all" && !state.pigments.some(function (p) { return p.custom || isEdited(p); })));
    if (state.touched) savePalette(); else clearSaved();
    try { localStorage.setItem("fugitive.step1.v1", "done"); } catch (e) { /* private windows */ }
    palettePrompt();
    rematch();
  });

  function buildMethod() {
    var t = $("doseTable"), rows = [["ASTM rating", "Blue wool", "UV filtered out", "UV not filtered"]].concat(M.RATINGS.map(function (r) {
      var w = M.RATING_TO_WOOL[r];
      var f = function (uv) { return M.ratingDose(r, uv).toLocaleString("en", { maximumSignificantDigits: 2 }); };
      return [r + ", " + M.WORDS[r], w[0] === w[1] ? String(w[0]) : w[0] + " to " + w[1], f(false), f(true)];
    }));
    rows.forEach(function (r, i) { var tr = el("tr"); r.forEach(function (c) { tr.append(el(i ? "td" : "th", "", c)); }); t.append(tr); });
    Object.keys(SOURCES).forEach(function (k) {
      var s = SOURCES[k], li = el("li"), a = el("a", "", s.title); a.href = s.url; a.target = "_blank"; a.rel = "noopener noreferrer";
      li.append(a, ". " + s.by + "."); $("sourceList").append(li);
    });
  }
  $("methodBtn").onclick = function () { $("methodDlg").showModal(); $("methodDlg").querySelector(".dbody").scrollTop = 0; };

  /* ------------------------------------------------------------ archive card */
  var cardCanvas = null, cardJob = 0, cardURL = null, cardTimer = 0;
  async function drawCard() {
    var job = ++cardJob, im = state.image, later = surface(im.w, im.h), g = context(later), d = g.createImageData(im.w, im.h);
    X.paint(im.data, d.data, aged(END, true)); g.putImageData(d, 0, 0);
    var L = state.light;
    var c = await F.card.draw({
      title: $("cTitle").value.trim(), artist: $("cArtist").value.trim(), detail: $("cDetail").value.trim(),
      made: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
      today: im.canvas, later: later, startYear: START, endYear: END,
      light: "Light assumed: " + L.lux.toLocaleString("en") + " lux for " + L.hours + " hours a day, every day, " + (L.uv ? "ultraviolet not filtered." : "ultraviolet filtered out.") + (state.swaps.size ? " Shown with the swaps marked in the table." : ""),
      rows: rowsData().map(function (r) {
        var s = substitute(r.p), on = state.swaps.has(r.p.id) && s;
        return { name: r.p.name, ci: r.p.ci + (mediumNote(r.p) ? ", " + mediumNote(r.p) : ""), rating: r.rating, bad: M.RATINGS.indexOf(r.rating) > 1, status: on ? "if swapped" : mark(r.p) || "published", shift: num(r.shift),
          swap: s ? label(s) + " (" + s.rating + ")" : "None needed", swatch: M.swatches(r.p, r.rating, L, SPAN) };
      })
    });
    if (job !== cardJob) return;
    cardCanvas = c;
    await new Promise(function (ok) {
      c.toBlob(function (b) {
        if (job === cardJob && b) {
          if (cardURL) URL.revokeObjectURL(cardURL);
          cardURL = URL.createObjectURL(b); $("cardImg").src = $("sheetImg").src = cardURL;
          $("cardImg").alt = "Archive card for " + ($("cTitle").value.trim() || "Untitled") + ": the work today, the work in " + END + ", and " + state.match.pigments.length + " pigments with their ratings.";
        }
        ok();
      }, "image/png");
    });
  }
  $("cardBtn").onclick = function () {
    if (!state.ready) return;
    if (!$("cTitle").value || $("cTitle").dataset.auto === $("cTitle").value) {
      var t = state.sample ? "Peonies in a blue jug (sample)" : state.name.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_-]+/g, " ").trim();
      $("cTitle").value = t.charAt(0).toUpperCase() + t.slice(1, 80); $("cTitle").dataset.auto = $("cTitle").value;
    }
    $("cardImg").removeAttribute("src"); $("cardDlg").showModal(); drawCard();
  };
  ["cTitle", "cArtist", "cDetail"].forEach(function (id) { $(id).addEventListener("input", function () { clearTimeout(cardTimer); cardTimer = setTimeout(drawCard, 350); }); });
  $("cardForm").addEventListener("submit", function (e) { e.preventDefault(); });
  async function freshCard() { clearTimeout(cardTimer); await drawCard(); }
  $("cPrint").onclick = async function () { await freshCard(); try { await $("sheetImg").decode(); } catch (e) { /* print whatever has loaded */ } window.print(); };
  $("cSave").onclick = async function () {
    await freshCard();
    var a = el("a"); a.href = cardURL; a.download = (($("cTitle").value.trim() || "artwork").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "artwork") + "-archive-card.png";
    document.body.append(a); a.click(); a.remove();
  };

  /* ------------------------------------------------------------ input */
  $("openBtn").onclick = function () { $("fileInput").click(); };
  $("fileInput").onchange = function () { var f = this.files[0]; this.value = ""; openFile(f); };
  var depth = 0;
  function carriesFile(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, "Files") >= 0; }
  window.addEventListener("dragenter", function (e) { if (carriesFile(e)) { e.preventDefault(); depth++; $("drop").hidden = false; } });
  window.addEventListener("dragover", function (e) { if (carriesFile(e)) e.preventDefault(); });
  window.addEventListener("dragleave", function (e) { if (carriesFile(e) && --depth <= 0) { depth = 0; $("drop").hidden = true; } });
  window.addEventListener("drop", function (e) { if (!carriesFile(e)) return; e.preventDefault(); depth = 0; $("drop").hidden = true; openFile(e.dataTransfer.files[0]); });
  window.addEventListener("paste", function (e) { var f = e.clipboardData && e.clipboardData.files[0]; if (f) { e.preventDefault(); openFile(f); } });

  /* ------------------------------------------------------------ start */
  buildScale(); buildMethod(); showLight();
  $("ramp").style.background = "linear-gradient(90deg," + RAMP.map(function (s) { return "rgb(" + s[1] + ") " + s[0] * 100 + "%"; }).join(",") + ")";
  var saved = loadPalette();
  if (saved) { state.pigments = saved; state.preset = null; state.touched = true; } else state.pigments = freshPalette("sample");
  setSplit(47);
  decode(window.FUGITIVE_SAMPLE).then(function (img) { setImage(img, "sample", true); setYear(state.year); refresh(); rematch(); palettePrompt(); setTimeout(firstRun, 400); });
  window.addEventListener("resize", fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
