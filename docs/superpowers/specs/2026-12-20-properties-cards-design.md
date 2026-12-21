# Properties section as property cards — design

Issue: #29 · Date: 20 Dec 2026 · Builds on direction D (#28, `1f43994`)

## Intent

The direction D redesign (#28) restyled the page around tinted 22px cards,
Space Grotesk figures and a summary band. It left the Properties input section
on its old structure: a 13-column table row. The user says the section "seems
very out of place from the rest of the site". Seen at desktop width:

- Name, Price and Rent are boxed inputs, while the eight advanced fields render
  as bare text with loose units. That is Simple mode's read-only styling, and
  it makes the row read half form, half spreadsheet.
- Eleven uppercase column labels, each with a "?" icon, are crammed together,
  and "Established" truncates to "Establ".
- The context pill ("St Leonards · $650,000 · $550/wk rent · QLD") floats below
  Add Property, away from what it describes.
- The tinted selected row and the outlined View button don't match the band.

This work redesigns the section so it reads as part of direction D. It
changes how the section looks and is laid out, not what the calculator does.

## Goals

- Each property is a **card** in the band's visual language: 22px radius, the
  same tints, uppercase small labels, Space Grotesk for the name and the two
  key inputs.
- Every editable field is a boxed input with its label above it. No column
  header row, no truncated labels.
- Simple mode shows the advanced values as **one plain sentence**, not as
  disabled inputs.
- The selected property is unmistakable, and the band's pill clearly heads the
  results it describes.
- It works at 360px, 390px, 768px, 1024px and 1440px, in both themes, with no
  page-level horizontal overflow.

## Non-goals

- No change to any calculated figure, to `engine.js`, or to the band's
  figures or wording (smoke check 22 still holds).
- No change to the toolbar's functions (Export JSON/XLSX/PDF, Import, Share,
  Clear) or to the Simple/Advanced toggle's behaviour. They keep their ids and
  their place in the section header.
- No new fields, no field renames, no change to `serializeState` /
  `deserializeState` field lists, storage keys or share-link format.
- The results modules below the band are not touched.

## Anti-goals (a failure even if it "works")

- Any figure differs from `main` in the same-day A/B (3 scenarios, 269
  figures; baseline `/Users/thinkindave/Library/Application Support/Claude/side-session-notes/local_e97ccf32-bd59-4ad7-8cf2-9e2482a1cf31/properties-ab/baseline-main-2026-12-20.json`).
- A saved state, share link or imported JSON from `main` restores differently.
- Any page-level horizontal overflow at 360 or 390px (measured with the iframe
  method, not a `--window-size` screenshot).

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A** | **Property cards** (chosen) | Fixes all four complaints with the band's own card style. Every property's inputs stay visible (2 per row on wide screens, 1 on narrow). Taller than the table when there are many properties. |
| B | One property at a time (tabs plus a grouped form) | Roomiest and best on phones, but you can't see two properties' inputs side by side, so comparing them means switching tabs. |
| C | Tidied table (grouped headings, all cells boxed) | Keeps side-by-side columns, but Advanced still needs about 1,150px or a sideways scroll, it becomes cards on phones anyway, and it still reads as a spreadsheet. |

The user picked **A** on 20 Dec 2026, from mockups rendered on the real page
(sheets and generator in the shared notes folder, `properties-ab/`).

## Design

### Section layout (top to bottom, inside the existing `.card.property-table`)

1. **Header**, unchanged in content: "Properties" title, Simple/Advanced
   toggle, toolbar. The hidden `#importFileInput` stays.
2. The `.module-tip` line ("Tip: Copy a property to test different scenarios")
   is **removed**. Each card's Copy button carries a title instead.
3. **Card grid**: a new wrapper `.property-grid` with
   `display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 34rem), 1fr)); gap: 1rem`.
   That gives 2 per row at 1440 and 1 per row in a narrow card. The `min(100%, …)`
   floor is what keeps it from overflowing at 360px. Inside it sit
   `.property-rows` (one `.property-entry` per property, with
   `display: contents` so its cards are grid items; it is still the delegated
   listener container) and then the add tile. The tile is deliberately
   **outside** `.property-rows`, because `deserializeState` empties that
   container with `innerHTML = ''`.
4. **Add tile** (`.property-add-tile`), always the last cell of the grid. This
   is the section's discoverability device: the starting state is the
   pre-filled **Example** card with this tile beside it on wide screens and
   below it on narrow ones, so a first-time visitor sees at once that they can
   compare properties and copy one to test a what-if. The user chose
   discoverability over the most compact first view (20 Dec 2026).
   - A 2px dashed `--border-strong` outline with the 22px radius. Centred
     content: a 64px round `+` (accent tint; 48px at 767px and below), the
     title **"Add a property"** in Space Grotesk, and a subline.
   - The `+`, title and subline form one `<button id="addPropertyBtn">`, which
     calls the existing `addPropertyRow()`.
   - A second line: "or **copy {name}** to try a what-if: a different price,
     rate or deposit." The `copy {name}` text button copies the **selected**
     property, exactly as that card's Copy button does (one shared function,
     not a second copy path), and `{name}` is the selected entry's label from
     `getEntryLabel()`, updated whenever the selection or name changes.
   - A count line, "1 of 8 properties", in the band label style.
   - Subline: with 1 property, "Compare a second property side by side";
     with 2 to 7, "Compare another property".
   - At 8 properties the tile stays, but the add button and the copy link are
     disabled. The title reads "8 of 8 properties" and the subline "That's the
     limit. Delete one to add another." The separate count line is hidden.
   - The tile stretches to the height of the card beside it (grid default).
     On a phone it sits under the cards at its natural height.
   - The old pill-shaped Add Property button below the grid is removed.
5. The old wrappers `.property-scroll`, `.property-scroll-inner` and
   `.property-table-labels` are **removed**, along with their CSS, the
   `has-more` fade and `updatePropertyScrollCue()` and its listeners.

### One card (`.property-entry`)

```
┌──────────────────────────────────────────────────────┐
│ SHOWING RESULTS                         [⧉] [🗑]      │  ← kicker only on the selected card
│ St Leonards                                          │  ← name input, Space Grotesk 1.6rem, borderless until hover/focus
│ PURCHASE PRICE ?          RENT PER WEEK ?            │
│ [$ 650000            ]    [$ 550             ]       │  ← 52px tall, Space Grotesk 1.35rem
│ DEPOSIT ?     LOAN TYPE ?    LOAN TERM ?             │  ← Advanced mode: 3-column grid
│ [20      %]   [P&I      ]   [30     yrs]             │
│ INTEREST RATE ? STATE ?      MGMT FEE ?              │
│ [6.72    %]   [QLD      ]   [8        %]             │
│ GROWTH / YR ? AGE / TYPE ?                           │
│ [6       %]   [Established, 10–20 years   ]          │  ← age spans 2 columns
└──────────────────────────────────────────────────────┘
```

- **Unselected card**: `--bg-surface` background, 1px `--border-default`,
  22px radius. Its header shows a **"View results"** button (pill: `--d-pill-bg`
  / `--d-pill-ink`, the same colours as the band pill) before Copy and Delete.
- **Selected card**: `--d-mint-bg` background, no visible border, the kicker
  "SHOWING RESULTS" in `--d-mint-ink` (unselected cards keep the kicker's
  space with `visibility: hidden`, so selecting causes no reflow), field labels in `--d-mint-ink`, and no
  View button. Inputs keep `--bg-input` so they stay legible on the tint.
- **Copy / Delete**: 36px round icon buttons with `aria-label`s, keeping the
  classes `.copy-row-btn` and `.delete-row-btn`. Delete is disabled (as today)
  when only one property remains.
- **Labels** are sentence-length words in the band's label style (0.75rem, 600,
  0.04em, uppercase), each followed by its existing `.help-tip` with the
  existing `data-tip` text. Label wording: Purchase price, Rent per week,
  Deposit, Loan type, Loan term, Interest rate, State, Mgmt fee, Growth / yr,
  Age / type. Each label is a real `<label>` wrapping its control.
- **Loan term** sits in the `.loan-term-group` element, which is the whole
  field (label and input). It is hidden for Interest only, exactly as today.
  The grid closes the gap.
- **Field order in Advanced**: Deposit, Loan type, Loan term, Interest rate,
  State, Mgmt fee, Growth / yr, Age / type (spanning 2 columns). At 767px and
  below, 2 columns with Age / type spanning the full width.
- The hidden inputs `data-field="benchmark"` and `data-field="marginalTaxRate"`
  stay inside each entry.
- Loan type option text becomes "P&I" / "Interest only" (values `PI` / `IO`
  unchanged). All other option text and values are unchanged; smoke check 19
  reads the `propertyAge` options.

### Simple mode

The eight advanced fields are **hidden** (not shown read-only), and one line
replaces them:

> 20% deposit · P&I over 30 yrs at 6.72% · QLD · 8% management · 6% growth ·
> Established 10–20 yrs  **Edit in Advanced**

- The text is built from the entry's own field values by a new pure helper in
  `band.js`, `propertySummaryText(fields)`, unit-tested in
  `tests/band.test.js`. It formats inputs only; it computes nothing.
  *Contract (Claude's call):* `fields` is an object of the raw **string**
  values, keyed by `data-field` name (`depositPct`, `loanType`, `loanTerm`,
  `interestRate`, `state`, `managementFee`, `expectedGrowth`), plus
  `ageLabel`, the selected `propertyAge` option's text, passed in so that
  band.js never holds its own copy of the age wording. Numbers appear as typed,
  trimmed, with no reformatting ("6.72" stays "6.72", "6.50" stays "6.50"). The
  clauses, in order and joined with " · ", are: `{d}% deposit`; `P&I over {t}
  yrs at {r}%` or `Interest only at {r}%`; `{state}`; `{m}% management`;
  `{g}% growth`; `{ageLabel}`. A clause whose value is empty or whitespace is
  omitted, not shown as "%". In the example above, age therefore reads
  "Established, 10–20 years".
- It is refreshed for an entry whenever that entry's fields change and after
  add, copy, `deserializeState` and Clear. The summary element stays in the
  markup, and refreshing re-fills its text span via `textContent` (cloned
  cards carry stale text until then).
- "Edit in Advanced" is a text button that calls `applyMode('advanced')`.
- The inputs stay in the DOM in Simple mode, so `getVal()` and every
  calculation read exactly what they read today.

### Selection

- Selection behaves as today: the View results button selects its entry via
  `.focus-row-btn` through the delegated click handler on `.property-rows`.
- **New (Claude's call, for the user to confirm):** focusing any field in an
  unselected card also selects that card (a delegated `focusin` handler on
  `.property-rows`). **Only `input` and `select` elements trigger it**, not
  buttons, so Copy, Delete, View and "Edit in Advanced" behave exactly as
  today and Delete's select-the-first-remaining rule is unchanged. Today you can edit Parramatta's price while the band keeps
  showing St Leonards, which is confusing. Selecting runs `calculate()`, so it
  must not steal focus from the field being edited.

### The 8-property limit

`deserializeState` already caps imports and share links at 8
(`slice(0, 8)`), but **Add property and Copy currently have no cap**. A user
can add a 10th property that a share link then silently drops.

- **Claude's call, for the user to confirm:** cap Add property and Copy at 8.
  At 8 properties the add tile switches to its limit state (above), and
  Copy buttons are disabled with title "Limit of 8 properties". The cap is a single
  constant, `MAX_PROPERTIES = 8`, used by `deserializeState` too. The existing
  `updateDeleteButtonState()` (already called after add, copy, delete and
  deserialize) is extended to set the add tile's state, its count and wording,
  and Copy's disabled state too, so cloned cards never keep a stale disabled state.

### Results pill (band side)

- `.band-pill-row` aligns left, with a static text kicker before the pill:
  "Results for" (a `<span class="band-pill-kicker">`, band label style). It
  wraps under the pill when narrow. `#bandPill`'s content and the code that
  fills it are unchanged.

### Removed behaviour (superseded, not lost)

- The mobile "Show details" accordion (`.card-details-toggle`, the
  `details-expanded` class, its click handler) and the `mobile-card-view`
  class toggle with its matchMedia listener. The card layout is the same at
  every width, and Simple mode's summary replaces the accordion.
- The `.prop-col*` and `.property-row` grid CSS, and the
  `body[data-mode="simple"] .advanced-only input/select` read-only styling for
  this section. Other uses of `.advanced-only` elsewhere on the page (for
  example the tax-rate row) keep working.

### Must keep (smoke checks enforce several of these)

All `data-field` names; `.property-rows` as the delegated listener container
for click, input and change; `.property-entry` and `.selected`; the classes
`.focus-row-btn`, `.copy-row-btn`, `.delete-row-btn` and `.loan-term-group`;
the ids `addPropertyBtn` (now the tile's button), `modeSimpleBtn`, `modeAdvancedBtn`, the toolbar ids
and `importFileInput`; `initTipA11y` on new and copied cards; localStorage,
share links, import/export.

### Smoke-check change

Check 23 (#23 label grid) guards a structure this design deletes. It is
**replaced**, not deleted, by a check that the new layout can't overflow:

- (a) `.property-grid` declares `grid-template-columns` with `auto-fill` (or
  `auto-fit`) and a `minmax(min(100%, …), …)` floor, and `.property-rows` sits
  inside it with `display: contents`;
- (b) no `.property-scroll` / `.property-table-labels` markup or CSS remains,
  and no fixed `min-width` in rem/px on `.property-entry` or its children
  above 22.5rem (360px);
- (c) negative-tested against variants: a plain `minmax(34rem, 1fr)` without
  `min(100%, …)`, a fixed `repeat(2, 1fr)`, and a reintroduced scroller must
  each fail, and the failure must print a `✗` line and the `Result:` summary.

Verified alongside by the iframe overflow probe at 360 and 390px
(`scrollWidth === clientWidth`).

## Verification

- `node .claude/smoke-test.js` green, with the new tests for
  `propertySummaryText` and the ratchets raised to match.
- A/B: the probe, `extract.py` and `compare.py` in `/Users/thinkindave/Library/Application Support/Claude/side-session-notes/local_e97ccf32-bd59-4ad7-8cf2-9e2482a1cf31/redesign-d-ab/` (usage in `HANDOVER.md`, "A/B kit") against `git show main:` copies, same day,
  all 3 scenarios: **0 differences**. Prove the comparator sees a planted
  difference first. The probe pins fields via
  `.property-entry [data-field]`, which this design keeps.
- Round trip: a state saved on `main` (localStorage and a `#s=` link with 3
  properties, one Interest only) restores identical fields on the branch.
- Visual: headless screenshots at 1440 and 1024, the iframe method at 768, 390
  and 360, both themes, both modes, 1, 2 and 8 properties. The 1-property
  start state (Example plus the tile) is the first thing checked; mockup
  `properties-ab/sheet-S.png`.

## Left to the builder

Exact spacing and hover states within the D tokens; whether the name input
shows a pencil affordance; transition timing; the ARIA wiring of the kicker
(for example `aria-current="true"` on the selected card).
