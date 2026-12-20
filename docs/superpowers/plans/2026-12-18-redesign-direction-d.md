# Redesign: direction D Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle TrueReturn in direction D (Daylight + tinted cards), adding a
summary band built only from figures the app already calculates.

**Architecture:** The band's pure presentation logic (text, bar widths, marker
positions) lives in a new DOM-free `band.js`. Like `engine.js`, it is loaded as
a classic script and `require()`d by a new Node suite. `index.html` gains the
band markup, D's tokens and CSS, and a `renderBand(model)` call at the end of
`calculate()`, which is fed from variables `calculate()` already holds.
`engine.js` is not touched. Styling is verified by smoke structural checks plus
screenshots and the A/B at the pipeline's end.

**Tech Stack:** Vanilla HTML/CSS/JS, Chart.js 4.4.4 (already on the page via
CDN), Node test harness `tests/harness.js`, `node .claude/smoke-test.js`.

**Spec:** `docs/superpowers/specs/2026-12-18-redesign-direction-d-design.md`
(approved 18 Dec 2026). Read it before your task; it holds every colour, size
and copy string. This plan does not repeat them.

## Global Constraints

- **No calculated figure may change.** Never edit an expected value or
  assertion to match output. If a figure doesn't reproduce, STOP and report the
  mismatch.
- `engine.js` is not modified.
- No new formula in `index.html` or `band.js`. Band numbers come from variables
  `calculate()` already computes, or from existing engine functions called
  exactly as the page already calls them (`calcBenchmarkLine`).
- Existing ids, `data-field` and `data-result` attributes, and DOM order of
  existing modules stay unchanged. New markup is additive.
- No new external origin: fonts are self-hosted (`font-src 'self'`).
- Numeric input reads follow `parseFloat(...) || 0` (smoke check 17).
- TDD: write the failing test or check first, run it, see it fail, then
  implement.
- **Shell discipline:** batch independent commands into one Bash call. Never
  `cd`: use absolute paths and `git -C`. No ad-hoc `node -e` or `python3 -c`
  probes; run the named test files. The worktree root is
  `/Users/thinkindave/Claude/TrueReturn/.claude/worktrees/redesign-d` (`$W`
  below).
- **Do not commit.** The user commits; leave changes in the working tree. (The
  "Commit" step in each task is replaced by "Report changed files".)
- Raise the `minTests` ratchet in `.claude/smoke-test.js` to the new count
  whenever you add tests to a suite.
- Negative-test every new smoke check: break it, see a `✗` line AND the
  `Result:` summary line, then restore it.

## Review Focus

1. **A user who saved dark theme before this change** must still get dark, with
   no flash of light, while a user who saved "light" and a first-time visitor
   both get Daylight. Covered by Task 2 (smoke check on the head script and
   selectors) and verified by screenshots.
2. **A second or third property selected with View**: the band must follow it,
   pill name included. Covered by Task 4 (renderBand reads the selected entry)
   and the band-consistency probe at verification.
3. **Zero or blank purchase price**: no `NaN`, `$NaN` or `Infinity` in the band;
   cards show `-` on the neutral tint, and the chart shows the message. Covered
   by Task 1 tests (`bandCardState`, `bandBarWidths` with 0 and NaN) and the
   zero-price probe scenario.
4. **Benchmark property return of 0% or negative** (bar widths): no negative
   width and no width over 100%. Covered by Task 1 `bandBarWidths` tests.
5. **Loan term under 15 years**: the chart stops at the term, its title says N
   years, and card 4 still shows the 15-year figure. Covered by Task 1
   `bandChartModel` tests and Task 5.

---

### Task 1: `band.js` pure presentation helpers

**Files:**
- Create: `band.js` (DOM-free; module.exports guard at the foot, as in `engine.js`)
- Create: `tests/band.test.js`
- Modify: `.claude/smoke-test.js` (add the suite to `TEST_SUITES`, with
  `minTests` set to the number of tests you write)
- Modify: `CLAUDE.md`, Project overview: one bullet for `band.js`
- Modify: `index.html`: `<script src="band.js"></script>` directly after the
  `engine.js` script tag (line ~3896)

**Interfaces:**
- Consumes: `formatCurrency(n)` from `engine.js`. In Node, `band.js` does
  `const { formatCurrency } = (typeof require !== 'undefined') ? require('./engine.js') : window;`
  or an equivalent guard. In the browser it is a global.
- Produces (all pure, all exported):
  - `bandPillText({name, purchasePrice, weeklyRent, state}) -> string`:
    `"Example · $650,000 · $550/wk rent · QLD"`. The name falls back to
    `"Property"` when blank.
  - `bandBreakEvenSubline(breakEvenYear: number|null, breakEvenText: string) -> string`:
    `"break-even on paper in year 2"`, or, for null,
    `"break-even on paper: not within 30 yrs"` (the text's first letter
    lower-cased).
  - `bandGrowthSubline(growthPctText: string) -> string`:
    `"if growth averages 6.0% a year"`. The caller passes the string formatted
    exactly as `growthEl.textContent` is at index.html:5562.
  - `bandCardState(sourceText: string) -> 'value'|'empty'`: `'empty'` for `''`
    or `'-'`, otherwise `'value'`.
  - `bandWeeklyTint(weeklyText: string) -> 'mint'|'peach'|'neutral'`:
    `'neutral'` when empty, `'mint'` when the text starts with `+`, otherwise
    `'peach'`.
  - `bandBarWidths(propertyPct: number, benchmarkPct: number) -> {property: number, benchmark: number}`:
    percentages from 0 to 100. The larger positive value gets 100 and the other
    is scaled by the ratio. Any non-finite or ≤0 input gives that bar 0. Both
    ≤0 gives `{0, 0}`.
  - `bandAbbrev(value: number) -> string`: `613119 → "$613k"`,
    `-23000 → "-$23k"`, `950 → "$950"`, `1250000 → "$1.25m"`. Rounded to
    whole thousands below $1m, and to 2 decimals in millions.
  - `bandChartModel(series: (number|null)[], breakEvenYear: number|null, cashFlowPositiveYear: number|null) -> {points: {year:number, value:number}[], lastYear: number, title: string, breakEven: number|null, cfPositive: number|null}`:
    `points` are the non-null entries with their index as `year`.
    `title = "Total profit over " + lastYear + " years"`. `breakEven` is the
    year only if it lies between 0 and `lastYear`. `cfPositive` is the year
    only if it lies between 1 and `lastYear` (0, "Now", is null). An empty
    series gives `{points: [], lastYear: 0, title: "Total profit over 15 years", breakEven: null, cfPositive: null}`.

- [ ] **Step 1: Write failing tests in `tests/band.test.js`**, using the
  harness as `tests/unit.js` does. At minimum:
  - the pill for the example inputs above
  - the break-even subline for year 2 and for null with "Not within 30 yrs"
  - `bandWeeklyTint('+$23/wk') === 'mint'`, `bandWeeklyTint('$405/wk') === 'peach'`,
    and `'-'` gives `'neutral'`
  - `bandBarWidths(11.3, 7.0)` deep-equals
    `{property: 100, benchmark: 7.0/11.3*100}` (approxEqual); `(5, 8)` gives
    property 62.5 and benchmark 100; `(0, 7)` and `(NaN, 7)` give property 0;
    `(-2, -1)` gives `{0, 0}`
  - `bandAbbrev` for the four values above
  - `bandChartModel` with a 16-point series that has nulls after index 10:
    `lastYear` 10, `title` "Total profit over 10 years"; `cfPositive` null for
    0 and for 12, 5 for 5; `breakEven` 2 for 2, null for null
  - an empty series
- [ ] **Step 2:** Run `node $W/tests/band.test.js`. Expected: it fails (cannot
  find `../band.js`).
- [ ] **Step 3:** Implement `band.js`, wire the suite into `TEST_SUITES` and
  add the script tag.
- [ ] **Step 4:** Run `node $W/tests/band.test.js && node $W/.claude/smoke-test.js`.
  Expected: all band tests pass, smoke `Result: PASS`, and the suite-list
  drift guard (check 2b) is satisfied.
- [ ] **Step 5:** Report the changed files.

### Task 2: D tokens, fonts and theme inversion (`index.html`)

**Files:**
- Copy: `<notes>/redesign-d-ab/space-grotesk/space-grotesk-latin.woff2` and
  `…-latin-ext.woff2` into `fonts/`, and the Space Grotesk section of
  `LICENSES.txt` into `fonts/LICENSE-space-grotesk.txt`. (`<notes>` is the
  folder named in the spec's header.)
- Modify: `index.html` `<style>`: the `@font-face` block (lines ~8-20), the
  `:root` tokens (~51-108), the `[data-theme="light"]` block (~119-145),
  `.theme-icon-*` rules (~314), and the theme init (~4188) and
  `initGraphs` `isDark` (~6230)
- Modify: `.claude/smoke-test.js`: new check 21 "Theme and fonts"

**Interfaces:**
- Produces: token names used by every later task. Keep all existing names,
  with their values changed to D's per spec §1. Add these names:
  `--d-blue-bg/--d-blue-ink/--d-blue-fig`, `--d-peach-*`, `--d-yellow-*`,
  `--d-mint-*`, `--d-green-panel`, `--d-green-panel-ink`, `--d-bar-secondary`,
  `--d-gridline`, `--d-pill-bg`, `--d-pill-ink`, `--font-display`
  (`'Space Grotesk', 'Inter', sans-serif`) and `--radius-card` (22px).
  `[data-theme="dark"]` overrides each of them.

- [ ] **Step 1: Write check 21** in `.claude/smoke-test.js`. It fails
  unless all of the following hold:
  - (a) no `[data-theme="light"]` selector remains in `index.html`, and at
    least one `[data-theme="dark"]` does
  - (b) no `isDark` assignment compares against `'light'`
  - (c) a `<script>` inside `<head>` reads the saved theme and sets
    `data-theme` before the first `<style>`/`<link rel="stylesheet">`
  - (d) `@font-face` for `'Space Grotesk'` points at `fonts/space-grotesk-latin.woff2`,
    and both woff2 files plus `fonts/LICENSE-space-grotesk.txt` exist on disk
  - (e) the strings `fonts.googleapis` and `fonts.gstatic` appear nowhere in
    `index.html`
  - (f) `:root` sets `--bg-body: #F6F4EE` and `--accent: #047857`
- [ ] **Step 2:** Run `node $W/.claude/smoke-test.js`. Expected: check 21 `✗`,
  `Result: FAIL`.
- [ ] **Step 3:** Implement: copy the fonts and licence, then the Daylight
  `:root` tokens (spec §1). Rename the dark values into `[data-theme="dark"]`,
  recoloured per spec §5 (dark tints must meet AA). Add the head script, swap
  the `theme-icon` selectors, and flip the `isDark` checks to `=== 'dark'`.
  Find the theme storage key at line ~4188 and keep it.
- [ ] **Step 4:** Run the smoke test; expected `Result: PASS`. Negative-test
  arms (a) and (e): re-add one `[data-theme="light"]` rule, then one
  `fonts.googleapis` string. Each must show `✗` and `Result: FAIL`. Restore.
- [ ] **Step 5:** Report the changed files and the dark-theme values you chose,
  each with its contrast ratio.

### Task 3: Band markup and CSS

**Files:**
- Modify: `index.html`. Add a `<section class="summary-band" id="summaryBand" aria-label="Summary">`
  between the Properties card's closing `</div>` and
  `<div class="costs-highlights-row">` (~line 3121). Add its CSS next to the
  existing card rules.
- Modify: `.claude/smoke-test.js`: append the band ids to `requiredIds`
  (check 3)

**Interfaces:**
- Produces (fixed ids, consumed by Tasks 4–5): `summaryBand`, `bandPill`;
  for each card `bandCard{N}` (wrapper, class `band-card band-card--{tint}`),
  `bandCard{N}Label`, `bandCard{N}Value` and `bandCard{N}Sub`, for N = 1–4;
  `bandChartPanel`, `bandChartTitle`, `bandChartCanvas` (a `<canvas>`),
  `bandChartEmpty` (hidden message, text "Enter a purchase price to see the curve");
  `bandShares`, `bandSharesHero`, `bandSharesPropertyPct`, `bandSharesPropertyBar`,
  `bandSharesBenchName`, `bandSharesBenchPct`, `bandSharesBenchBar`,
  `bandSharesLeverage`, `bandSharesCaveat`, and `bandSharesEmpty` (hidden
  neutral message, text "Comparison not available for these inputs").
  Tint modifier classes: `--blue`, `--peach`, `--yellow`, `--mint` and
  `--neutral`.

- [ ] **Step 1:** Add the ids to `requiredIds`. Run the smoke test. Expected:
  check 3 `✗` lists the missing ids.
- [ ] **Step 2:** Write the markup with the static labels from the spec §4
  table ("Cash up front", "Cash-flow positive", "Total profit, 15 years",
  "Versus shares, 15 years", "Your cash returned"). Values are `-` until Task
  4. Write the CSS to spec §1, §2, §4 and §7: a 4-column grid at ≥1024px,
  2×2 from 768px to 1023px, one column below 768px; chart and panel in a
  flex row at ≥1024px, with the panel at `flex: 0 0 400px`; figures in
  `var(--font-display)` with `clamp()` sizes and `tabular-nums`; 22px
  radius, no shadow. Add `@media print` rules so the band prints.
- [ ] **Step 3:** Run the smoke test. Expected: `Result: PASS`. Take a headless
  screenshot at 1440×900. The band's card row must be fully visible without
  scrolling. If it isn't, tighten the spacing of the intro strip and the
  Properties card (removing nothing), and list each change in your report.
- [ ] **Step 4:** Report the changed files and the screenshot path.

### Task 4: Populate the band from `calculate()`

**Files:**
- Modify: `index.html`. Add `function renderBand(m)` near `initGraphs`, and
  build the model `m` inside `calculate()` after the Highlights block
  (~line 5761), from variables already in scope.
- Modify: `.claude/smoke-test.js`: new check 22 "Band never recomputes"

**Interfaces:**
- Consumes: Task 1's helpers; Task 3's ids.
- Produces: `renderBand(m)`, where
  `m = {pill: {name, purchasePrice, weeklyRent, state}, upfrontText, weeklyLabelText, weeklyText, cfYearText, breakEvenYear, breakEvenText, totalProfit15Text, totalProfit15Negative: boolean, growthPctText, propertyReturnPct: number|null, bench: <calcBenchmarkLine result>, leverageShown: boolean, leverageText}`.
  Also `window._bandSeries`: the selected property's total-profit array,
  consumed by Task 5.

Sourcing rules: each `…Text` is the same string the matching existing element
receives in the same `calculate()` pass. Assign it to a local variable once,
then write that variable to both the element and the model. `bench` comes
from a second call to `calcBenchmarkLine`, with the arguments the 15-year pass
already passes at ~line 5592, except
`benchmarkKey: getField('benchmark') || 'vas'`. Capture the 15-year pass's
arguments into a variable while the loop runs, rather than recomputing them.
`propertyReturnPct` is that pass's `annualisedReturn`. `leverageShown` and
`leverageText` mirror whatever `benchmarkNoteLeverage` and its sentence show.
When the field is empty, the existing projection benchmark lines must stay
hidden, exactly as today.

- [ ] **Step 1: Write check 22.** It fails unless all of the following hold:
  - (a) `renderBand(` is called inside `calculate`
  - (b) the body of `renderBand` contains no `Math.pow`, no `calc` function
    call, and no `parseFloat`
  - (c) the band's `calcBenchmarkLine` call passes `benchmarkKey` as
    `getField('benchmark') || 'vas'`
  - (d) `renderBand` writes `bandSharesHero` from `propertyReturnPct` with
    the same `.toFixed(1) + '%'` used for `projLifeLeverageRoe`

  Run the smoke test; expected check 22 `✗`.
- [ ] **Step 2:** Implement the model capture and `renderBand`:
  - text and tint come from Task 1's helpers
  - when `bandCardState` returns `'empty'`, the card shows `-` with the
    `--neutral` class
  - card 4's value gets the `negative` class when the total is negative
  - in the shares panel, `bench.show` false shows `bandSharesEmpty` and hides
    the rows
  - bar widths come from `bandBarWidths(propertyReturnPct, bench.benchmarkRoePct)`
  - `bandSharesBenchName` is `bench.shortLabel + ' shares, after tax'`
  - the caveat is `bench.shortLabel + ' returns are historical, before tax — not a forecast.'`
- [ ] **Step 3:** Run the smoke test: `Result: PASS`, figures unchanged. Then
  negative-test arms (b) and (c): add a `Math.pow(1,1)` to `renderBand`, then
  change `'vas'` to `'vgs'`. Each must show `✗` and `Result: FAIL`. Restore.
- [ ] **Step 4:** Report the changed files and the line ranges of the capture
  sites.

### Task 5: Band chart

**Files:**
- Modify: `index.html`. Add `function renderBandChart()` beside `initGraphs`,
  and call it wherever `initGraphs`/`renderGraphs` is called (and on theme
  toggle).
- Modify: `.claude/smoke-test.js`: extend check 22 with arm (e)

**Interfaces:**
- Consumes: `window._bandSeries` (Task 4), `bandChartModel` and `bandAbbrev`
  (Task 1), the `bandChartCanvas`, `bandChartTitle` and `bandChartEmpty` ids
  (Task 3), `breakEvenYear`, and the cash-flow-positive year as numbers
  (stored on the model in Task 4 as `m.breakEvenYear`; add
  `m.cfPositiveYear`, from the same variable that writes `hlCashFlowYear`).

`window._bandSeries` must be the same array `buildPropertyDatasets('totalProfit')`
produces for the selected entry. Take it from `built1.datasets[selectedIndex].data`
in `initGraphs`, rather than building a new series.

- [ ] **Step 1:** Add arm (e) to check 22: `renderBandChart` reads its series
  from `buildPropertyDatasets` output or `_bandSeries`, and contains no
  `Math.pow`. Run it and see `✗`.
- [ ] **Step 2:** Implement a second Chart.js line chart, with:
  - an area gradient from `#047857` at 0.28 to 0
  - a 6px line, `tension` 0.3, and no point dots except the markers
  - a small inline plugin (`afterDatasetsDraw`) that draws the break-even
    hollow circle and label, the dashed cash-flow-positive line and label,
    and the end-point dot with the `bandAbbrev` label in `var(--font-display)`
  - the x axis fixed from 0 to 15, with ticks shown at 1, 5, 10 and 15
  - y ticks via `bandAbbrev`
  - colours read from CSS variables, so the dark theme works

  An empty `points` array hides the canvas and shows `bandChartEmpty`. Destroy
  and rebuild on each call, as `initGraphs` does.
- [ ] **Step 3:** Run the smoke test: `Result: PASS`. Take a headless
  screenshot at 1440×900 of `file://$W/index.html` (command in HANDOVER), and
  confirm the markers sit at year 2 (break-even) and year 13 (cash-flow
  positive) for the example.
- [ ] **Step 4:** Report the changed files and the screenshot path.

### Task 6: Restyle header, intro and Properties table, and fix #23

**Files:**
- Modify: `index.html` CSS and the header markup (~2900): the wordmark becomes
  one `<span class="wordmark">TrueReturn</span>` in `var(--font-display)`;
  keep the logo `<img>`
- Modify: `.claude/smoke-test.js`: new check 23 "#23 label grid"

- [ ] **Step 1: Write check 23**, which fails unless, inside the
  `@media (min-width: 768px)` rules, `.property-table-labels` and
  `.property-row` use the same `grid-template-columns` value. That shared
  value is the cause of the alignment, and #23's overlap is the labels'
  grid being narrower than its content. Run it and record whether it fails
  today. If it already passes, the overlap has another cause. Then measure it
  instead: use the iframe method at 768px (HANDOVER), and make the check
  assert the property you find (for example `min-width: 0` plus
  `overflow-wrap` on `.prop-col-label`). Report which.
- [ ] **Step 2:** Restyle the header, intro strip, notices, Properties card,
  toolbar buttons, mode toggle, inputs and focus ring to D's tokens (spec §3
  and §6). Fix #23.
- [ ] **Step 3:** Run the smoke test: `Result: PASS`. Take iframe screenshots
  at 768 and 390, and run the overflow probe (`scrollWidth <= clientWidth`).
- [ ] **Step 4:** Report the changed files and the screenshot paths.

### Task 7: Restyle the results modules and print

**Files:**
- Modify: `index.html` CSS only: Cash Up Front, Highlights, Year-by-year
  Snapshot tiles and accordions, Projections cards and notes, Total Profit
  Over Time card and legend, tooltips, toasts, export menu, `@media print`

- [ ] **Step 1:** Add check 24, which fails if any hard-coded colour from the
  old dark palette (`#0B0F19`, `#111827`, `#1F2937`, `#10B981`, `#EF4444`)
  remains in `index.html`'s `<style>` element outside the
  `[data-theme="dark"]` block and `@media print`. Inline styles and JS are out
  of scope, so list any you find in your report rather than failing on them. Run it
  and see `✗` (the old colours are still in place).
- [ ] **Step 2:** Restyle per spec §6: white panels with a 1px
  `var(--border-default)` border and `var(--radius-card)`; state tints mapped
  to the D tint tokens; large headline figures in `var(--font-display)`.
  `initGraphs` chart colours come from CSS variables.
- [ ] **Step 3:** Run the smoke test: `Result: PASS`. Take headless
  screenshots at 1440×2400 in both themes, plus `--print-to-pdf`.
- [ ] **Step 4:** Report the changed files and the screenshot paths.

### Task 8: Static pages

**Files:**
- Modify: `about.html`, `contact.html`, `privacy.html`, `thank-you.html`:
  their `<style>` tokens, theme selectors and theme script; the head
  pre-paint script; the wordmark. Add a Space Grotesk `@font-face`
  (latin and latin-ext) to each.
- Modify: `.claude/smoke-test.js`: extend check 21 so arms (a), (c) and (e)
  also run over these four files

- [ ] **Step 1:** Extend check 21 to all five pages. Run it; expected `✗` for
  the four static pages.
- [ ] **Step 2:** Apply D's tokens (spec §8), with no copy change. Check 19
  must stay green.
- [ ] **Step 3:** Run the smoke test: `Result: PASS`. Take headless
  screenshots of each page in both themes.
- [ ] **Step 4:** Report the changed files and the screenshot paths.

## After the tasks (the orchestrator, not an implementer)

These are the verification steps from the spec. Run them yourself:
- the same-day A/B of `main` against `redesign-d` with the notes probe (expect
  0 differences)
- a band-consistency probe over the three scenarios plus zero price and a
  second property selected
- screenshots at 1440×900 (both themes), 1024, 768, and 390 via iframe

Then run the pipeline's smoke-tester, code-reviewer, ui-reviewer and browser
gate.
