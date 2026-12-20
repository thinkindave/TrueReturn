# Redesign: direction D (Daylight + tinted cards)

Issue: #28 · Branch: `redesign-d` · Date: 18 Dec 2026
"HANDOVER" below means `/Users/thinkindave/Claude/TrueReturn/HANDOVER.md`
(untracked, so it is in the main checkout, not in this worktree). The
notes folder is
`/Users/thinkindave/Library/Application Support/Claude/side-session-notes/local_e97ccf32-bd59-4ad7-8cf2-9e2482a1cf31/`.
The A/B probe and comparator stay there and are not added to the repo.

Reference mockup: `D-Tinted.dc.html` (1600×900 artboard) from the user's
"D · Daylight + tinted cards" export. A copy and a PNG render are in the
session notes folder `redesign-d-ab/`. The values to replicate are written
out below, so the builder doesn't need the file.

## Intent

TrueReturn is about to appear in a YouTube video. The page should catch
the eye on screen and appeal more to the people who arrive from the video.
Today the page opens in dark mode, on an inputs table and plain panels,
and the answer a viewer cares about is spread across four modules.
Direction D puts the headline answer up front, in a warm, light,
high-contrast style that reads well in a video frame.

Success: at 1440×900, without scrolling, a visitor sees the four headline
numbers, the profit curve and the comparison with shares, all in D's
look. Every figure on the page is exactly what it was before.

## Goals

1. A **summary band** that reproduces D's frame, filled with figures the
   app already calculates for the selected ("View") property.
2. **The whole calculator restyled** in D's visual language: palette,
   type, tinted cards and radii.
3. **Daylight becomes the default theme.** The dark theme stays as an
   option, recoloured to match D.
4. The same palette and type applied to `about.html`, `contact.html`,
   `privacy.html` and `thank-you.html`, with no layout change.
5. #23 (property labels overlap at 768px) fixed as part of the restyle.

## Non-goals

- No engine change. `engine.js` is not touched.
- No new calculation in `index.html`, and no re-derivation of an existing
  figure. HANDOVER explains why: copies of formulas drift, and the CAGR
  formula once existed in three places.
- No change to the inputs or their order, to Simple/Advanced mode, to
  Export, Import or Share, to the saved-state format, or to `#s=` links.
- No copy change, apart from the band's own labels and sublines (below).
- The video itself.

## Anti-goals: failures even if everything "works"

- **Any calculated figure changes.** The A/B check under Verification
  tests this.
- A band figure disagrees with the same figure further down the page.
- Band copy makes a fixed claim about something the engine decides at
  runtime, so it can go out of date. HANDOVER's "2027 CGT discount
  finding" is the example. Sublines must be built from live values or be
  true at any time.
- Horizontal overflow on a phone.
- Anything loads from Google Fonts or any other new origin. The CSP is
  `font-src 'self'`.

## Approaches considered

- **A. Reskin only.** Change the tokens, fonts and cards, and leave the
  layout as it is. This is the cheapest option, but the page never looks
  like the video frame. Rejected.
- **B. Summary band plus reskin.** **Chosen by the user.** It matches the
  frame without touching how anything is calculated.
- **C. Full dashboard re-layout,** with the inputs in a side panel. This
  is the most striking option, but it rewires the DOM that the tests and
  smoke checks depend on. Rejected.

## Design

### 1. Tokens (D palette)

Daylight (the default, in `:root`):

| Token | Value | Use |
|---|---|---|
| `--bg-body` | `#F6F4EE` | page |
| `--bg-surface` | `#FFFFFF` | white panels |
| `--border-default` | `#E2DED3` | panel border (1px) |
| gridline | `#E7E3DA` | chart grid |
| `--text-primary` | `#14171F` | ink |
| `--text-secondary` | `#555B66` | secondary text |
| `--accent` | `#047857` | brand green, links, primary buttons |
| `--accent-hover`, link hover | `#14171F` | per the mockup's `a:hover` |
| `--positive` | `#047857` | positive figures |
| `--negative` | `#C2410C` | negative figures (D's orange-red) |
| pill | background `#14171F`, text `#FFFFFF` | context pill |

Tinted card sets:

| Card | Background | Label and subline | Figure |
|---|---|---|---|
| Blue | `#E3E9FF` | `#2C3E7A` | `#1D3FAF` |
| Peach | `#FCE4DA` | `#7A2E12` | `#C2410C` |
| Yellow | `#FDF0C4` | `#5C4300` | `#14171F` |
| Mint | `#D8F1E4` | `#0B4D38` | `#047857` |
| Green panel | `#047857` | `#D1FAE5` | `#FFFFFF`; secondary bar `#86C9AE` |

Radii: **22px** for cards and panels on desktop, as in the mockup. The
builder may reduce them on phones. No shadows (the mockup uses
`box-shadow: none`).

The existing semantic tokens (`--warning-*`, `--secondary-bg`, the section
borders) are remapped to D's tints, not removed, so existing rules keep
working. §5 covers the dark theme's values.

### 2. Type

- **Space Grotesk** 500/700 for the wordmark, the band figures and the
  shares hero number. It is self-hosted in `fonts/`. The files are already
  extracted from the export into the notes folder
  `redesign-d-ab/space-grotesk/`: `space-grotesk-latin.woff2` (22 KB) and
  `space-grotesk-latin-ext.woff2` (19 KB). Copy them into `fonts/` as
  they are; nothing needs downloading. Each is a variable font covering
  both weights, so declare one `@font-face` per subset with
  `font-weight: 500 700`, the same `unicode-range` values Inter's
  latin/latin-ext faces use, and `font-display: swap`. The font is
  OFL-licensed: copy the Space Grotesk section of `LICENSES.txt` (in that
  folder, from "Space Grotesk" down to the end of its licence) to
  `fonts/LICENSE-space-grotesk.txt`. Skip the Vietnamese subset.
  *(Planner's call, recorded here.)*
- **Inter** (already self-hosted) for everything else.
- Figures use `font-variant-numeric: tabular-nums`.
- Mockup sizes at 1600px wide:

  | Element | Size, weight and spacing |
  |---|---|
  | Wordmark | 40px, 700 |
  | Tagline | 22px |
  | Card label | 16px, 600, uppercase, 0.04em tracking |
  | Card figure | 54px, 700, −0.02em tracking |
  | Card subline | 17px |
  | Panel heading | 28px, 700 |
  | Shares hero number | 96px, 700 |

  Scale them with `clamp()`, so the band at 1440px looks like the mockup
  and stays legible down to 360px. The exact clamp values are the
  builder's call.

### 3. Header

The wordmark "TrueReturn" is set in Space Grotesk 700, in `#047857`, with
the tagline beside it in `--text-secondary`, as in the mockup. Keep the
logo image and make the wordmark one colour, replacing the current
two-tone `True`/`Return` span. The logo's size is the builder's call. The
nav links and theme toggle are restyled, and their behaviour is unchanged.

### 4. The summary band

The band sits **directly below the Properties (inputs) card, above Cash Up
Front and Highlights.** With the shipped example at 1440×900, the band's
row of cards must be on screen without scrolling. If it is not, the
builder may tighten the spacing of the intro strip and the inputs card,
without removing any content, and must report what changed.

```
[ Example · $650,000 · $550/wk rent · QLD ]                ← context pill (right-aligned on desktop)
┌ CASH UP FRONT ┐┌ WEEKLY COST TO HOLD ┐┌ CASH-FLOW POSITIVE ┐┌ TOTAL PROFIT, 15 YEARS ┐
│ $154,575      ││ $405/wk             ││ Year 13            ││ $613,119               │
│ deposit, ...  ││ after rent, year 1  ││ break-even in yr 2 ││ if growth averages 6%… │
└───────────────┘└─────────────────────┘└────────────────────┘└────────────────────────┘
┌ Total profit over 15 years ─────────────────────┐┌ VERSUS SHARES, 15 YEARS ┐
│ area chart + markers                             ││ Your cash returned       │
│                                                  ││ 11.3%  + two bars        │
└──────────────────────────────────────────────────┘└──────────────────────────┘
```

**Source rule, for every value in the band.** Each value comes from the
same variable that writes the matching existing element. It is captured
in `calculate()` at the point where that element is written, and
formatted with the same formatter. The band never recalculates a value,
and never parses one back out of the DOM.

One exception: the band may take a formatted string from the existing
element's `textContent`. Any number the band needs (for the chart, the
bar widths or the marker positions) must still come from the variable.

**Context pill:** `{name} · {purchase price} · {rent}/wk rent · {state}`,
taken from the selected property's fields, with currency formatted as it
is elsewhere on the page.

**The four cards:**

| Card | Tint | Label | Figure | Subline |
|---|---|---|---|---|
| 1 | Blue | Cash up front | same as `resTotalUpfront` | "deposit, stamp duty and fees" |
| 2 | Peach, or **Mint for a surplus** | same text as `hlWeeklyCostLabel` ("Weekly cost to hold" or "Weekly surplus") | same as `hlWeeklyCost` (see note 1) | "after rent, year 1" |
| 3 | Yellow | Cash-flow positive | same as `hlCashFlowYear` (see note 2) | "break-even on paper in year N" (see note 3) |
| 4 | Mint | Total profit, 15 years | same as `projLifeTotalProfit` (see note 4) | "if growth averages {expectedGrowth}% a year" (see note 5) |

Notes:

1. Copy `hlWeeklyCost` as it is, including its `+` on a surplus. Don't
   add a minus sign to a cost: the label already shows which one it is.
2. Show whatever `hlCashFlowYear` shows: "Year 13", "Now", or its text
   for "never".
3. N comes from the break-even year behind `hlBreakEven`, captured as a
   number. When there is no break-even year, the subline reads
   "break-even on paper: " followed by `hlBreakEven`'s own text with its
   first letter lower-cased, giving "break-even on paper: not within 30
   yrs". That way the band never states its own horizon.
4. Use the `--negative` colour for the figure when it is negative.
5. The growth rate is the property's input, formatted the same way as in
   the projections' "At the 6.0% …" line.

**Total profit chart.** A white panel titled "Total profit over 15
years":

- It shows the selected property's yearly total-profit series. This is
  the same series `buildPropertyDatasets('totalProfit')` already produces
  for that property.
- Styling: an area-fill gradient from `#047857` at 28% to 0%; a 6px line
  with round joins; a `#E7E3DA` grid with a 2px zero line; axis labels
  at 17px in `#555B66`; y-axis ticks in `$k`; x-axis labels Yr 1, Yr 5,
  Yr 10 and Yr 15.
- **Horizon.** The series runs from Yr 0 to `min(loanTerm, 15)`, and its
  points are `null` after the loan term. Plot exactly the non-null points.
  (Yr 0 is always `null` in that series, so the line starts at Yr 1.
  Corrected during implementation: an earlier draft said "including Yr 0".) The x-axis always spans Yr 0 to Yr 15, with labels at
  Yr 1, 5, 10 and 15. When the loan term is under 15 years, the line
  stops at the term, and the panel title becomes "Total profit over {N}
  years", where N is the last plotted year. Card 4 keeps the 15-year
  `projLifeTotalProfit`. The existing chart already stops at the loan
  term while the 15-year projection does not; this mirrors that and
  doesn't fix it.
- **Break-even marker:** a hollow circle (white fill, 5px green stroke)
  at the break-even year, labelled "Break-even, year N". Draw it only
  when that year is a number within the plotted range.
- **Cash-flow-positive marker:** a dashed vertical line in `#555B66` at
  that year, labelled "Cash-flow positive". Draw it only when the year
  is a number from 1 to the last plotted year. Leave it out for "Now"
  (year 0) and for anything beyond.
- **End point:** a filled circle, with the last plotted figure
  abbreviated (`$613k`) in Space Grotesk.
- It can be a second Chart.js instance with a small inline plugin for
  the markers, or an inline SVG drawn from the series. That's the
  builder's call. It must redraw when the selected property changes,
  when any input changes, and when the theme changes.
- The existing **"Total Profit Over Time"** card stays where it is,
  restyled in D's colours, because it compares all properties.

**Versus shares panel.** A solid green panel:

- Label "Versus shares, 15 years", then "Your cash returned", then the
  hero figure. The hero is the 15-year pass's `annualisedReturn`, the
  value `calcBenchmarkLine` passes through as `propertyReturnPct`. It is
  the same number the existing leverage line prints in
  `projLifeLeverageRoe`, and in `projLifeBenchmarkPropertyRoe` when a
  benchmark is picked. In the band-consistency check, compare it with
  `projLifeLeverageRoe`, which shows whether or not a benchmark is
  picked.
- Two rows, each with a bar:
  - "Property — X% a year", with a white bar at 100% width.
  - "{benchmark name}, after tax — Y% a year", with a `#86C9AE` bar at
    Y / X of the property bar's width, clamped to 0–100%. If Y is greater
    than X, the property bar is the shorter one.
- Footer: "Leverage of about {N}×. Shares carry none of the holding
  costs." N is the same value as `benchmarkNoteLeverage`. Leave the
  leverage sentence out whenever the existing page leaves it out.
- **Default benchmark.** When the property's `benchmark` field is empty,
  the band calculates the comparison with `'vas'`. It calls the existing
  `calcBenchmarkLine` exactly as the projections do, with only the key
  swapped. This only affects the band. The hidden field, the benchmark
  select, the saved state and the projection lines are unchanged, and the
  projection lines stay hidden until the user picks a benchmark. Once a
  benchmark is picked, the band uses it. The bar row uses the preset's
  `shortLabel` ("VAS shares, after tax", as in the mockup). Under the
  leverage footer, add one small line: "{shortLabel} returns are
  historical, before tax — not a forecast." This matches the caveat in
  the existing benchmark note, which a default comparison needs even
  more.
- If `calcBenchmarkLine` returns nothing usable (for example, when the
  cash invested is negative), the panel shows a short neutral message
  instead of the figures. It must never show `NaN%` or a blank bar.

**Multiple properties.** The band always follows the selected property,
as Cash Up Front and Highlights do today, and its pill shows that
property's name.

**Modes and empty states.** The band shows in both Simple and Advanced
mode, because it is the headline. Whenever a source element shows `-` or
is empty (for example a zero price), the matching band figure shows `-`
on a neutral tint (`--bg-elevated` background, `--text-secondary` text).
The chart panel then shows a short "Enter a purchase price to see the
curve" message instead of an empty plot. The planner adds a zero-price
case to the band-consistency check.

### 5. Theme

- `:root` holds Daylight. A returning user who saved the dark theme still
  gets dark; anyone with no saved theme gets Daylight.
- Mechanism: **invert the selectors.** Today an absent `data-theme`
  means dark, and `[data-theme="light"]` overrides it. After the change,
  an absent attribute or `"light"` both mean Daylight, and
  `[data-theme="dark"]` holds the dark overrides. Update every
  `[data-theme="light"]` rule in `index.html` and the four static pages,
  and every check of the form `isDark = … !== 'light'` (`initGraphs`
  and any others) to `=== 'dark'`. The saved values `'light'` and
  `'dark'` keep their meaning, so no migration is needed.
- To stop dark-theme users seeing a flash of Daylight on load, apply the
  saved theme with a tiny inline script in `<head>`, before any CSS
  paints. The CSP already allows inline scripts. The existing
  `initTheme` keeps the toggle wiring.
- The dark theme is **recoloured** to match D: a near-black warm
  background, the same green family brightened for contrast, and dark
  versions of the four tints. The exact values are the builder's call.
  Every text-and-background pair in the band and the cards must meet WCAG
  AA: 4.5:1 for body text, 3:1 for figures 24px and larger.
- The theme toggle's icons and behaviour are unchanged.
- Chart colours follow the theme (`initGraphs` already reads it).
- Print and PDF (`@media print`, and `exportPDF`, which calls
  `window.print()`) still print dark ink on white. *(Amended at code
  review: the band does not print. Print hides the app and `exportPDF`
  builds its own document, so adding the band there would be new scope.)*

### 6. The rest of the calculator

Every existing module takes D's tokens: Properties, Cash Up Front,
Highlights, Year-by-year Snapshot, Projections, Total Profit Over Time,
the notices, toasts, tooltips, and the menus and modals. That means white
panels with the 1px `#E2DED3` border and 22px radius on the cream page,
Space Grotesk only for large headline figures, and Inter everywhere else.

The red, amber, blue and green state tints in the Snapshot tiles and the
projection notes map to D's peach, yellow, blue and mint sets.

The DOM structure, ids, `data-field` and `data-result` attributes are
unchanged. New markup only adds to the page.

### 7. Responsive

| Width | Cards | Chart and shares panel |
|---|---|---|
| 1024px and up | four in a row | side by side; chart flexible, panel about 400px |
| 768–1023px | 2×2 | chart full width, panel below it |
| under 768px | one column, or 2×2 if no figure gets cut off (builder's call) | chart, then panel |

- No horizontal overflow at 360, 390, 768, 1024 or 1440px. Measure with
  the iframe method, because of HANDOVER's 500px trap.
- **#23:** at 768px the `.property-table-labels` grid must not overlap,
  and the labels must stay aligned with the row inputs.

### 8. Static pages

On `about.html`, `contact.html`, `privacy.html` and `thank-you.html`,
swap the tokens to D's, with light as the default and dark kept. Add the
Space Grotesk wordmark and set the link colour to `#047857`. No copy
changes: smoke check 19 pins `about.html`'s figures and the nouns that
open its bullets.

## Verification

- `node .claude/smoke-test.js` is green: 20/20, or more if checks are
  added.
- **A/B on the same day.** Serve `main` and `redesign-d` side by side,
  run the three fixed scenarios, and compare every visible figure that
  `main` shows. The expected result is 0 differences. The scenarios:
  - the shipped example
  - NSW, interest-only, $900k at $750/wk, 47% tax rate, VAS benchmark
  - WA, principal and interest, $400k at $600/wk, 30% tax rate, no
    benchmark

  The probe and the comparator are in the notes folder `redesign-d-ab/`,
  and have been shown to catch a one-dollar change. The baseline taken
  before any change (18 Dec) has 206 figures; for the example it shows
  `$154,575`, `$405/wk`, Year 13 and Year 2. Figures drift with the
  calendar, so compare against `main` on the day, not against the stored
  baseline.
- **Band consistency.** In all three scenarios, each band figure equals
  its source element.
- **Screenshots** at 1440×900 in both themes, at 1024 and 768, and at 390
  using the iframe method.
- Whether to add unit or smoke coverage is the planner's call. Anything
  added must be negative-tested.

## Left to the builder

- The exact `clamp()` sizes, and the radii on phones.
- The dark theme's values, within WCAG AA.
- Chart.js or SVG for the band's chart.
- The logo's size.
- How the band's CSS is organised inside `index.html`.
- Any spacing changes needed to get the band above the fold at 1440×900.
  Report them; don't make them silently.
