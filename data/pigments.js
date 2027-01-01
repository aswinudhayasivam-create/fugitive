/*
 * Fugitive: pigment data
 *
 * This is a plain script rather than a .json file because browsers refuse to
 * fetch() a local file when index.html is opened straight from disk.
 *
 * Fields
 *   id      internal key
 *   name    common name
 *   ci      Colour Index name
 *   hex     a screen approximation of the full-strength paint, chosen by hand.
 *           It is NOT a colour measurement.
 *   rating  ASTM lightfastness category, I (excellent) to V (very poor)
 *   status  "published"  an ASTM category was found for this pigment and no source
 *                        we read contradicts it for the same kind of paint
 *           "estimated"  no ASTM category was found, or the sources disagree
 *   medium  the kind of paint the rating was given for
 *   source  keys into FUGITIVE_SOURCES
 *   basis   where the rating came from, in words. Shown in the app.
 *   swap    id of a more stable substitute (omitted when the pigment is rated I)
 *   tip     optional remark on using the substitute
 *
 * How estimates are set: where sources disagree, the category halfway between them is
 * used, rounded towards the less stable one. Ratings depend on the binder, so a lower
 * watercolour result is noted but does not override an oil or acrylic rating unless the
 * oil rating itself has been questioned.
 */
window.FUGITIVE_SOURCES = {
  d4302: {
    title: "ASTM D4302-14(2021), Standard Specification for Artists' Oil, Resin-Oil, and Alkyd Paints",
    by: "ASTM International. The standard sets the lightfastness categories and lists pigments in Table 1; the table is sold, not free, so the category for each pigment is also checked against the manufacturer charts listed below",
    url: "https://store.astm.org/d4302-14r21.html"
  },
  ds: {
    title: "DANIEL SMITH Extra Fine Watercolors Pigment Characteristics (May 2021)",
    by: "DANIEL SMITH. A manufacturer chart giving the Colour Index name and lightfastness category of each colour",
    url: "https://danielsmith.com/wp-content/uploads/2021/05/DS-Watercolor-pigment-characteristics.pdf"
  },
  d5098: {
    title: "ASTM D5098-16, Standard Specification for Artists' Acrylic Dispersion Paints, pigment table",
    by: "ASTM International",
    url: "https://www.astm.org/d5098-16.html"
  },
  d4303: {
    title: "ASTM D4303-10(2022), Standard Test Methods for Lightfastness of Colorants Used in Artists' Materials",
    by: "ASTM International. The category limits are in section 8; the standard is sold, not free",
    url: "https://store.astm.org/standards/d4303"
  },
  cci: {
    title: "Agent of Deterioration: Light, Ultraviolet and Infrared",
    by: "Stefan Michalski, Canadian Conservation Institute",
    url: "https://www.canada.ca/en/conservation-institute/services/agents-deterioration/light.html"
  },
  golden: {
    title: "Just Paint, article on historical pigments (gives PR83:1 and PG8 as ASTM III)",
    by: "Golden Artist Colors. Read as a search excerpt; the full article did not load",
    url: "https://justpaint.org/?p=14887"
  },
  goldenQor: {
    title: "QoR lightfastness testing update (on PR122 and PV23 in the watercolour standard)",
    by: "Golden Artist Colors, Just Paint. Read as a search excerpt",
    url: "https://goldenartistcolors.com/justpaint/recent-qor-lightfast-testing"
  },
  jacksonsFugitive: {
    title: "Fugitive Pigments: Why Do They Fade, and Does it Matter?",
    by: "Jackson's Art. Read as a search excerpt",
    url: "https://www.jacksonsart.com/blog/?p=1528543"
  },
  jacksonsRed: {
    title: "Pigment Colour Index: Red Pigments",
    by: "Jackson's Art. Read as a search excerpt",
    url: "https://www.jacksonsart.com/blog/2021/10/01/pigment-colour-index-red-pigments/"
  },
  coaRed: {
    title: "Color of Art Pigment Database: red pigments",
    by: "Art is Creation",
    url: "https://artiscreation.com/red.html"
  },
  coaViolet: {
    title: "Color of Art Pigment Database: violet pigments",
    by: "Art is Creation",
    url: "https://artiscreation.com/violet.html"
  },
  macYellow: {
    title: "Guide to watercolor pigments: yellow (quotes ASTM D5067, 1999, beside his own 2004 tests)",
    by: "Bruce MacEvoy, handprint.com, read on a mirror",
    url: "https://bertverhees.github.io/watery.html"
  },
  macRed: {
    title: "Guide to watercolor pigments: red (quotes ASTM D5067, 1999, beside his own 2004 tests)",
    by: "Bruce MacEvoy, handprint.com, read on a mirror",
    url: "https://bertverhees.github.io/waterr.html"
  },
  macViolet: {
    title: "Guide to watercolor pigments: violet (quotes ASTM D5067, 1999, beside his own 2004 tests)",
    by: "Bruce MacEvoy, handprint.com, read on a mirror",
    url: "https://bertverhees.github.io/waterv.html"
  },
  macLabels: {
    title: "Labeling, lightfastness and toxicity",
    by: "Bruce MacEvoy, handprint.com, read on a mirror as a search excerpt",
    url: "https://bertverhees.github.io/pigmt6.html"
  },
  chieli: {
    title: "New insights into the fading mechanism of Geranium lake in painting matrix, Dyes and Pigments 181 (2020), 108600",
    by: "A. Chieli, C. Miliani, I. Degano, F. Sabatini, P. Tognotti, A. Romani. Abstract read",
    url: "https://research.unipg.it/handle/11391/1472678"
  },
  centeno: {
    title: "Van Gogh's Irises and Roses: the contribution of chemical analyses and imaging to the assessment of color changes in the red lake pigments, Heritage Science 5:18 (2017)",
    by: "S. A. Centeno and others. Abstract read",
    url: "https://link.springer.com/10.1186/s40494-017-0131-8"
  },
  natIndigo: {
    title: "Indigo Blue Watercolor Paint, natural indigo NB1",
    by: "Natural Pigments. Read as a search excerpt",
    url: "https://www.naturalpigments.com/indigo-15ml.html"
  },
  jnd: {
    title: "Heritage Science (2022), article s40494-022-00767-6 (uses a colour difference of 1.7 as just noticeable)",
    by: "Springer Nature. Read as a search excerpt",
    url: "https://link.springer.com/10.1186/s40494-022-00767-6"
  },
  natLight: {
    title: "How Do We Know Pigments in Artist's Paint are Lightfast? (on the 40% reflectance tint used in ASTM tests)",
    by: "Natural Pigments. Read as a search excerpt",
    url: "https://www.naturalpigments.com/artist-materials/pigments-artists-paint-lightfast"
  },
  wikiLight: {
    title: "Lightfastness (table relating ASTM categories to blue wool numbers)",
    by: "Wikipedia. Read as a search excerpt",
    url: "https://en.wikipedia.org/wiki/Lightfastness"
  }
};

window.FUGITIVE_PIGMENTS = [
  /* whites */
  { id: "pw6", name: "Titanium white", ci: "PW6", hex: "#f9f9f6", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "pw4", name: "Zinc white", ci: "PW4", hex: "#f5f7f6", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },

  /* yellows and oranges */
  { id: "py35", name: "Cadmium yellow", ci: "PY35", hex: "#f7b90a", rating: "I", status: "published", medium: "oil and alkyd", source: ["d4302"], basis: "Category I in ASTM D4302, Table 1." },
  { id: "py3", name: "Hansa yellow light", ci: "PY3", hex: "#f7dc14", rating: "II", status: "published", medium: "oil, alkyd and acrylic", source: ["ds", "d4302", "d5098"], basis: "Category II in ASTM D4302 (oil) and D5098 (acrylic). DANIEL SMITH publishes the same category.", swap: "py154" },
  { id: "py154", name: "Benzimidazolone yellow", ci: "PY154", hex: "#f6cb12", rating: "I", status: "published", medium: "oil and alkyd", source: ["d4302"], basis: "Category I in ASTM D4302, Table 1." },
  { id: "py150", name: "Nickel azo yellow", ci: "PY150", hex: "#cf9a12", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "py43", name: "Yellow ochre", ci: "PY43", hex: "#c48f3c", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "py40", name: "Aureolin", ci: "PY40", hex: "#e8bb1c", rating: "III", status: "estimated", medium: "oil", source: ["d4302", "macYellow"], basis: "Disputed. ASTM lists it as II, but MacEvoy's 2004 tests put it in III, with most brands turning grey. III is used here.", swap: "py150", tip: "Golden's modern aureolin is PY150 with a little titanium white." },
  { id: "py1", name: "Hansa yellow G", ci: "PY1", hex: "#f8cf1e", rating: "IV", status: "estimated", medium: "watercolour", source: ["macYellow"], basis: "Disputed. The 1999 ASTM watercolour tests rated it V; MacEvoy's 2004 tests found III. IV is used here.", swap: "py154" },
  { id: "ny24", name: "Gamboge", ci: "NY24", hex: "#dc9a14", rating: "IV", status: "estimated", medium: "any", source: ["macLabels", "cci"], basis: "No ASTM category found. MacEvoy lists it with historical pigments given up as fugitive or toxic, and the Canadian Conservation Institute puts most plant-extract yellows in its high-sensitivity group.", swap: "py150" },
  { id: "po20", name: "Cadmium orange", ci: "PO20", hex: "#ea6f12", rating: "I", status: "published", medium: "oil and alkyd", source: ["d4302"], basis: "Category I in ASTM D4302, Table 1." },

  /* reds and roses */
  { id: "pr108", name: "Cadmium red", ci: "PR108", hex: "#cb2a1e", rating: "I", status: "published", medium: "oil and alkyd", source: ["d4302"], basis: "Category I in ASTM D4302, Table 1." },
  { id: "pr106", name: "Vermilion", ci: "PR106", hex: "#d93e22", rating: "I", status: "published", medium: "oil and alkyd", source: ["d4302", "cci"], basis: "Category I in ASTM D4302, Table 1. It can blacken instead of fading, which this model does not show." },
  { id: "pr101", name: "Venetian red", ci: "PR101", hex: "#9a3d26", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "pr112", name: "Naphthol red", ci: "PR112", hex: "#cf1f2c", rating: "II", status: "published", medium: "oil, alkyd and acrylic", source: ["d4302", "d5098", "macRed"], basis: "Category II in ASTM D4302 (oil) and D5098 (acrylic). The older watercolour tests gave III.", swap: "pr108" },
  { id: "pr83", name: "Alizarin crimson", ci: "PR83", hex: "#7a1229", rating: "III", status: "published", medium: "acrylic", source: ["golden", "jacksonsFugitive", "macRed"], basis: "ASTM III as published by Golden Artist Colors. In watercolour the 1999 ASTM tests rated it lower, at IV.", swap: "pr177" },
  { id: "nr9", name: "Rose madder", ci: "NR9", hex: "#b52a48", rating: "III", status: "estimated", medium: "oil and watercolour", source: ["d4302", "coaRed", "cci"], basis: "Disputed. ASTM gives II in oil but IV in watercolour, and the Color of Art database calls the oil rating too good. III is used here.", swap: "pv19" },
  { id: "nr4", name: "Carmine", ci: "NR4", hex: "#96122f", rating: "V", status: "published", medium: "watercolour", source: ["coaRed", "cci"], basis: "ASTM V in watercolour, as listed by the Color of Art database. No oil rating found. The Canadian Conservation Institute also groups cochineal reds as highly sensitive.", swap: "pr177" },
  { id: "pr90", name: "Geranium lake", ci: "PR90", hex: "#cf1c36", rating: "V", status: "estimated", medium: "oil", source: ["chieli", "centeno"], basis: "No ASTM category found. Set to V because studies of this eosin lake, the one Van Gogh used, document severe fading.", swap: "pv19" },
  { id: "pr81", name: "Opera rose", ci: "PR81", hex: "#ee3f8e", rating: "V", status: "estimated", medium: "watercolour", source: ["jacksonsRed"], basis: "No ASTM category found. Jackson's describes its lightfastness as very poor, which is the wording ASTM uses for V.", swap: "pr122" },
  { id: "pv19", name: "Quinacridone rose", ci: "PV19", hex: "#b81a4e", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "pr122", name: "Quinacridone magenta", ci: "PR122", hex: "#a81a63", rating: "I", status: "published", medium: "oil and alkyd", source: ["d4302", "goldenQor"], basis: "Category I in ASTM D4302 (oil). The watercolour standard listed it as III, a result Golden's own tests dispute." },
  { id: "pr177", name: "Anthraquinone red", ci: "PR177", hex: "#8f1526", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },

  /* violets */
  { id: "pv14", name: "Cobalt violet", ci: "PV14", hex: "#8a4a93", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302", "macViolet"], basis: "Category I in ASTM D4302, Table 1. MacEvoy's watercolour tests agree. DANIEL SMITH publishes the same category." },
  { id: "pv16", name: "Manganese violet", ci: "PV16", hex: "#6b3a82", rating: "I", status: "published", medium: "oil and alkyd", source: ["d4302", "macViolet"], basis: "Category I in ASTM D4302, Table 1. MacEvoy's watercolour tests agree." },
  { id: "pv23", name: "Dioxazine purple", ci: "PV23", hex: "#35184f", rating: "II", status: "estimated", medium: "oil and acrylic", source: ["d4302", "d5098", "macViolet", "goldenQor"], basis: "Disputed. The red shade is I in oil and II in acrylic, the blue shade II in oil, and both did worse in watercolour. II is used here.", swap: "pv16" },
  { id: "pv1", name: "Rhodamine violet", ci: "PV1", hex: "#b3268c", rating: "IV", status: "estimated", medium: "any", source: ["coaViolet", "macViolet"], basis: "Listed as IV by the Color of Art database, which does not credit the figure to ASTM.", swap: "pr122" },
  { id: "pv3", name: "Methyl violet", ci: "PV3", hex: "#54269a", rating: "IV", status: "estimated", medium: "any", source: ["coaViolet"], basis: "Listed as IV by the Color of Art database, which does not credit the figure to ASTM.", swap: "pv16" },

  /* blues */
  { id: "pb29", name: "Ultramarine blue", ci: "PB29", hex: "#1f2f9c", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "pb28", name: "Cobalt blue", ci: "PB28", hex: "#1c4fa8", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "pb15", name: "Phthalo blue", ci: "PB15", hex: "#0b2c74", rating: "I", status: "published", medium: "oil and alkyd", source: ["d4302"], basis: "Category I in ASTM D4302, Table 1." },
  { id: "pb35", name: "Cerulean blue", ci: "PB35", hex: "#1f7fae", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "pb27", name: "Prussian blue", ci: "PB27", hex: "#0e2a47", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "pb60", name: "Indanthrone blue", ci: "PB60", hex: "#1b234f", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "nb1", name: "Indigo", ci: "NB1", hex: "#26364f", rating: "III", status: "estimated", medium: "watercolour", source: ["natIndigo", "cci"], basis: "No ASTM category found. The paint maker Natural Pigments calls it moderate. The Canadian Conservation Institute rates indigo on wool better than that.", swap: "pb60" },

  /* greens */
  { id: "pg7", name: "Phthalo green", ci: "PG7", hex: "#0b5346", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "pg18", name: "Viridian", ci: "PG18", hex: "#1a6a55", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "pg17", name: "Chromium oxide green", ci: "PG17", hex: "#566f3c", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "pg23", name: "Green earth", ci: "PG23", hex: "#6f8468", rating: "I", status: "published", medium: "oil and alkyd", source: ["d4302"], basis: "Category I in ASTM D4302, Table 1." },
  { id: "pg8", name: "Hooker's green", ci: "PG8", hex: "#2f5424", rating: "III", status: "published", medium: "not stated", source: ["golden"], basis: "ASTM III as published by Golden Artist Colors, which calls it fugitive.", swap: "pg7", tip: "Warm it with burnt sienna to get near the original hue." },

  /* browns and blacks */
  { id: "rs", name: "Raw sienna", ci: "PBr7", hex: "#a86f32", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "bs", name: "Burnt sienna", ci: "PBr7", hex: "#84401f", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "ru", name: "Raw umber", ci: "PBr7", hex: "#584630", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "bu", name: "Burnt umber", ci: "PBr7", hex: "#4a2c20", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." },
  { id: "pbk9", name: "Ivory black", ci: "PBk9", hex: "#1c1a1b", rating: "I", status: "published", medium: "oil and alkyd", source: ["ds", "d4302"], basis: "Category I in ASTM D4302, Table 1. DANIEL SMITH publishes the same category." }
];

/* Starting points for the palette editor. "sample" is the paintbox the sample painting was made from. */
window.FUGITIVE_PRESETS = {
  sample: { name: "Sample painting", ids: ["pw4", "pr90", "nr4", "pr106", "py40", "py43", "pg23", "pg18", "pg17", "pb29", "pb28", "rs", "bs", "ru", "bu", "pbk9"] },
  all: { name: "Whole cabinet", ids: null },
  old: { name: "1880s studio", ids: ["pw4", "py35", "py43", "py40", "ny24", "pr106", "pr101", "pr83", "nr9", "nr4", "pr90", "pv14", "pb29", "pb28", "pb35", "pb27", "nb1", "pg18", "pg17", "pg23", "rs", "bs", "ru", "bu", "pbk9"] },
  modern: { name: "Modern studio", ids: ["pw6", "py35", "py3", "py154", "py150", "py43", "po20", "pr108", "pr101", "pr112", "pr83", "pv19", "pr122", "pr81", "pv23", "pb29", "pb28", "pb15", "pb35", "pg7", "pg18", "pg17", "rs", "bs", "ru", "bu", "pbk9"] }
};
