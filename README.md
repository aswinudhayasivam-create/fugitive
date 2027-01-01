# Fugitive

Fugitive shows an artist how a painting may fade over the next 50 years. Open an image and the app matches its colours to real artists' pigments. Move the year slider from today to 2077 and the picture ages, each pigment at a rate set by its lightfastness rating.

**It is a model, not a measurement of your painting.** It works from a picture of the work, published ratings and an assumed amount of light.

## Running it

Open `index.html` in a browser. There is nothing to install or build.

To put it online, upload the whole folder to any static host. It uses relative paths, so it also works from a subfolder.

Images are processed in the browser. The app contains no upload, analytics or other network code. Your palette is remembered in the browser's own storage if you change it. Images are not.

## Using it

- **Palette first**: the app opens on a sample painting whose palette is already known and stated above the work, so the forecast is honest from the first frame. Open your own image and the palette panel comes up before any forecast is drawn: tick the paints you used, or start from a ready-made set, then match. Nothing is ever guessed behind your back.
- **Open your image**: JPEG, PNG, WebP or anything else the browser can display. You can also drop or paste one. Large images are scaled to 1,400 pixels on the long side (1,100 on a phone) before processing.
- **Cover**: drag the tab, or the picture itself, to compare today with the chosen year.
- **Year slider**: drag it, or use the arrow keys.
- **Heat map**: shows what dies first, for the chosen year. Move the slider to watch areas light up in order.
- **Light**: pick a place, or type your own lux, hours and ultraviolet setting.
- **Repaint**: shows the work as painted beside the same work repainted in the more stable pigments, both at the chosen year, and states how far the repaint already sits from the original today in ΔE00, so the colour given up for permanence is visible.
- **Pigment report**: select a pigment to see where its rating came from, the likely range, what share of the pixels it covers, and what happens if you swap it for a more stable one. "I did not use this" takes it off the palette and matches again.
- **Edit palette**: tick the paints you used, change a colour or rating, or add your own. This is the best way to improve the forecast.
- **Archive card**: an A4 card with the work today, the work in 2077, the palette and the ratings. Print it, save it as a PDF from the print window, or save a PNG.

## How the fade model works

1. **Dose of light.** Lux × hours a day × 365 × years. The default is 150 lux for 8 hours a day with ultraviolet filtered out, which comes to 21.9 million lux hours in 50 years.
2. **Sensitivity.** Each ASTM rating is tied to steps of the blue wool scale. The Canadian Conservation Institute publishes the dose that causes a just noticeable fade at each step. Where a rating covers two steps, the model uses their geometric mean.

   | ASTM rating | Blue wool | Dose to a just noticeable fade, UV filtered | UV not filtered |
   |---|---|---|---|
   | I, excellent | 7 to 8 | 550 million lux hours | 77 |
   | II, very good | 6 | 100 | 20 |
   | III, fair | 4 to 5 | 17 | 5.3 |
   | IV, poor | 2 to 3 | 1.7 | 0.95 |
   | V, very poor | 1 | 0.3 | 0.22 |

3. **Loss.** Colour lost = 1 − exp(−0.11 × dose ÷ dose to a just noticeable fade). The 0.11 is set so that one step shifts a typical tint by about 1.7 ΔE*ab, which is grey scale grade 4, the definition of a just noticeable fade used with the blue wools. On the CIEDE2000 scale the app reports, that same step is about 1.0. It leaves about 4% of the colour after 30 steps, which the same institute gives as a cautious figure for almost total fading.
4. **Colour.** Paint is mixed with single-constant Kubelka-Munk theory on red, green and blue. As a pigment fades, its absorption falls towards that of a pale ground.

With the default light, pigments rated I shift by less than 0.1 ΔE00 by 2077. Pigments rated V shift by more than 30 ΔE00.

**About ΔE.** Every shift the app reports is CIEDE2000 (ΔE00). The ASTM categories are themselves defined in the older ΔE*ab, so a category and a projected shift are not on the same ruler; the shift is a perceptual size, not a category. As in the ASTM test, each pigment is thinned with white to about 40% reflectance, where fading shows soonest. Pigments already lighter than that are used neat.

**The match between ASTM ratings and blue wool steps is a working assumption.** ASTM does not publish one. The Canadian Conservation Institute ties category I to blue wool 7 and 8. Categories III, IV and V follow the comparison table in Wikipedia's article on lightfastness, and II takes the one step left between them.

## How colours are matched

The app reduces the image to its main colours and picks up to 16 ticked pigments, one at a time, always taking the one that improves the match most. It then works out a paint mixture for each colour. Many mixtures can make the same colour, so it favours pigments close to the colour it sees.

## Where it is limited

- **It cannot identify pigments.** A stable rose and a fugitive rose can look the same in a photo and have very different futures. If you leave all 45 pigments ticked, treat the result as one possible reading.
- **Ratings are for the pigment, not your tube.** Brand, binder and paint thickness all matter. Ratings here are for oil, alkyd or acrylic where one was found. Some pigments do worse in watercolour, and the app says so where the sources do.
- **Doses are uncertain** by about one blue wool step either way. Each pigment's details show that range.
- **It only models fading by light.** It leaves out darkening, yellowing oil or varnish, dirt, cracking, damp and air pollution. Vermilion can blacken, for example, and that is not shown.
- **Strong light is overstated for mineral pigments.** Many barely fade in any light, but the model treats every rating of I alike.
- **Pigment colours are screen approximations** chosen by hand, not measurements. A photo of a painting is rarely colour-accurate either.

## Honesty of the data

Each of the 45 pigments in `data/pigments.js` is marked as published or estimated.

- **Published (35):** an ASTM category was found, and no source read contradicts it for the same kind of paint. Where a rating was given for watercolour and the pigment behaves differently in oil, the kind of paint is printed beside the pigment in the report and on the archive card.
- **Estimated (10):** no ASTM category was found, or the sources disagree. The app marks these wherever they appear.

Where sources disagree, the category halfway between them is used, rounded towards the less stable one. A lower watercolour result is noted but does not override an oil or acrylic rating unless the oil rating itself has been questioned. If you change a rating in the app it is labelled as yours.

ASTM standards are sold, not free. Where a manufacturer publishes the same category for the same pigment, that chart is listed beside the rating as well, so the figure can be checked without buying the standard: 22 of the published ratings are corroborated this way by DANIEL SMITH's pigment chart. `SOURCES.md` lists every source and says which were read only as an abstract or excerpt.

## Checks

Open `tests/checks.html` to run the built-in checks on the data, the fade maths, the matching and the heat map.

## Files

| Path | What it is |
|---|---|
| `index.html` | The app |
| `css/style.css` | All styling |
| `js/color.js` | Colour conversions and paint mixing |
| `js/model.js` | The fade model |
| `js/match.js` | Matching colours to pigments, and ageing the image |
| `js/card.js` | The archive card |
| `js/app.js` | The interface |
| `data/pigments.js` | Pigments, ratings, sources and ready-made palettes |
| `data/sample.js` | The sample painting |
| `fonts/` | Besley and National Park, both under the SIL Open Font License |
| `tests/checks.html` | Built-in checks |

The sample is an original still life drawn in code for this project, using mixtures of 16 pigments from the data file.
