# Properties as property cards: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Properties section's 13-column table row with direction D property cards, a Simple-mode summary line and an "Add a property" tile, changing no calculated figure.

**Architecture:** `index.html` gets new card markup and CSS, and its DOM functions are adapted. `band.js` gains one pure formatter, `propertySummaryText`. Smoke check 23 is replaced by a card-grid guard. `engine.js` is untouched.

**Tech stack:** vanilla HTML, CSS and JS; Node test harness (`tests/harness.js`); `node .claude/smoke-test.js`; headless Chrome for DOM behaviour.

**Spec:** `docs/superpowers/specs/2026-12-20-properties-cards-design.md` (approved 20 Dec 2026). Read it before your task; the plan argues from it.

## Global constraints

- **No calculated figure may change.** Never edit an existing test's expected value. If a figure does not reproduce, STOP and report the mismatch.
- **Do not commit, stage or push.** Leave every change uncommitted in the worktree `/Users/thinkindave/Claude/TrueReturn/.claude/worktrees/properties-redesign`. (The user's rule overrides the skill's commit steps.)
- **Shell:** batch independent commands into one Bash call; never `cd`; use absolute paths and `git -C <abs-path>`; no ad-hoc `node -e` / `python3 -c` probes. Run named files only.
- **Keep these exactly:** every `data-field` name; `.property-rows` as the delegated container for click, input and change; `.property-entry` and `.selected`; `.focus-row-btn`, `.copy-row-btn`, `.delete-row-btn` and `.loan-term-group`; ids `addPropertyBtn`, `modeSimpleBtn`, `modeAdvancedBtn`, the toolbar ids and `importFileInput`; `initTipA11y` after cards are added or copied; the `serializeState` / `deserializeState` field lists.
- Option text and values are unchanged, except that loan type reads `P&amp;I` / `Interest only` (values `PI` / `IO`).
- Tokens only: no new colours. Use `--d-mint-bg`, `--d-mint-ink`, `--d-pill-bg`, `--d-pill-ink`, `--bg-surface`, `--bg-input`, `--border-default`, `--border-subtle`, `--border-strong`, `--accent`, `--accent-bg`, `--accent-bg-hover`, `--accent-border`, `--text-*`, `--radius-card` and `--font-display`.
- Full suite: `node /Users/thinkindave/Claude/TrueReturn/.claude/worktrees/properties-redesign/.claude/smoke-test.js`. A run counts only if you see the `Result:` line.

## Review focus

1. **Restoring a state from `main`** (localStorage, a `#s=` link, imported JSON with an Interest-only property) must restore identical field values, and the summary must show for every card. Tested in Task 4's probe (P4).
2. **A new card from Add** starts with blank values that are then refilled from `SIMPLE_MODE_DEFAULTS`. Its summary must never show `%` with no number. Tested in Task 1 (empty clauses) and Task 4 (P3).
3. **Interest-only cards** hide the whole Loan term field and the grid closes the gap; the summary has no term. Tested in Task 1 and Task 4 (P2).
4. **At 360px**, a card or the tile must never force page-level horizontal overflow. Guarded by the new check 23 (Task 2) and measured in the final verification.
5. **Delete, copy and View on an unselected card** must not be hijacked by the new `focusin` selection (buttons are excluded). Tested in Task 4 (P5).

---

### Task 1: `propertySummaryText` in band.js

**Files:**
- Modify: `band.js` (add the function before the `module.exports` guard and add it to the exports)
- Test: `tests/band.test.js`
- Modify: `.claude/smoke-test.js:28` (band `minTests` ratchet)

**Interfaces:**
- Produces: `propertySummaryText(fields) -> string`. `fields` holds raw strings `{ depositPct, loanType, loanTerm, interestRate, state, managementFee, expectedGrowth, ageLabel }`. Clauses are joined with `' · '`, in this order: `{depositPct}% deposit`; `P&I over {loanTerm} yrs at {interestRate}%` when `loanType === 'PI'`, or `Interest only at {interestRate}%` when `'IO'`; `{state}`; `{managementFee}% management`; `{expectedGrowth}% growth`; `{ageLabel}`. Values are trimmed and never reformatted. A clause whose value(s) are empty after trimming is omitted. For the loan clause: when `interestRate` is empty, omit the whole clause; for PI with an empty `loanTerm`, use `P&I at {r}%`. Note the plain `&` (this is `textContent`, not HTML).

- [ ] **Step 1: Write the failing tests** in `tests/band.test.js` under `console.log('\npropertySummaryText')`, importing `propertySummaryText`:
  - `example inputs` → `{depositPct:'20',loanType:'PI',loanTerm:'30',interestRate:'6.72',state:'QLD',managementFee:'8',expectedGrowth:'6',ageLabel:'Established, 10–20 years'}` gives `'20% deposit · P&I over 30 yrs at 6.72% · QLD · 8% management · 6% growth · Established, 10–20 years'`.
  - `interest only has no term` → same inputs with `loanType:'IO', loanTerm:'30', interestRate:'6.5', state:'NSW'` contain `'Interest only at 6.5%'` and do not contain `'yrs'`.
  - `numbers are shown as typed` → `interestRate:'6.50'` gives text containing `'at 6.50%'`.
  - `blank values drop their clause` → `depositPct:''`, `managementFee:' '` gives text that starts with `'P&I over'` and contains neither `'% deposit'` nor `'% management'`.
  - `blank rate drops the loan clause` → `interestRate:''` gives text without `'P&I'` and without `'Interest only'`.
  - `PI with blank term` → `loanTerm:''` gives text containing `'P&I at 6.72%'`.
  - `all blank gives empty string` → every value `''` gives `''`.
- [ ] **Step 2: Run and confirm it fails.** `node /Users/thinkindave/Claude/TrueReturn/.claude/worktrees/properties-redesign/tests/band.test.js`. Expected: failures (`propertySummaryText is not a function`).
- [ ] **Step 3: Implement `propertySummaryText`** in `band.js`, in the file's existing style (ES5 `function`, no DOM).
- [ ] **Step 4: Run it.** All band tests pass. Raise the band `minTests` in `.claude/smoke-test.js` from 25 to 25 plus the number of tests you added (7, so 32). Run the smoke test. Expected: check 2 is green for band, and every other check is as before (all green).

---

### Task 2: replace smoke check 23 with the card-grid guard (red first)

**Files:**
- Modify: `.claude/smoke-test.js`, block `// 23. #23 label grid` (about lines 1217–1262)

**Interfaces:**
- Consumes: nothing from Task 1.
- Produces: a check 23 that Task 3 must turn green. Its pass message starts with `'card grid:'`.

The new check 23 reads `index.html` and reports every failing arm with `fail('card grid: ' + …)`. Its arms:
- **(a)** some CSS rule whose selector list contains `.property-grid` declares `grid-template-columns` with `repeat(auto-fill` or `repeat(auto-fit`, and `minmax(min(100%,` (allowing whitespace);
- **(b)** some rule for `.property-rows` declares `display: contents`, and the markup has `<div class="property-grid">` followed by `<div class="property-rows"` and then, after the rows' closing tag, `class="property-add-tile"`. (Check the tile appears after `.property-rows` and inside `.property-grid`; a structural regex over the section is enough.)
- **(c)** none of `property-scroll`, `property-table-labels` or `prop-col-label` appears anywhere in `index.html`, CSS or markup;
- **(d)** no rule whose selector contains `.property-entry`, `.property-grid`, `.property-add-tile` or `.pc-` declares `min-width` greater than `22.5rem` / `360px`;
- **(e)** `deserializeState` uses `slice(0, MAX_PROPERTIES)` and `index.html` contains no `slice(0, 8)`.

Rewrite the comment header to explain the new purpose (the #23 overlap can't recur because the labels no longer exist; this guards the card grid against page overflow at 360px and against the 8-limit drifting apart). Reuse the existing `blocksOf` helper, extended to scan top-level CSS, not only `@media (min-width: 768px)`.

- [ ] **Step 1: Write the new check 23** as above.
- [ ] **Step 2: Run the smoke test and confirm it is red for the right reasons.** Expected: `✗` lines for (a), (b), (c) and (e); (d) may pass. The `Result:` line is present, with no crash. Every other check is unchanged.
- [ ] **Step 3: Leave it red** for Task 3. Report the exact `✗` lines you saw.

---

### Task 3: card markup and CSS (turns check 23 green)

**Files:**
- Modify: `index.html`: the markup of `.card.property-table` (about lines 3268–3440), the Properties CSS (about 2121–2300, 2611–2700, 2895–3100), the band pill row markup, and the JS that only served the removed elements.

**Interfaces:**
- Consumes: check 23 from Task 2.
- Produces, for Task 4 and Task 5: these exact class names and structure. Each `.property-entry` contains:
  - `.pc-head`: `span.pc-kicker` ("Showing results"); `input.pc-name[data-field=name]` with `aria-label="Property name"`; `div.pc-actions` holding `button.focus-row-btn.pc-view` ("View results"), `button.copy-row-btn.pc-icon` (aria-label "Copy property") and `button.delete-row-btn.pc-icon` (aria-label "Remove property").
  - `div.pc-key` holding two `label.pf` fields: Purchase price and Rent per week.
  - `div.pc-details.advanced-only` holding eight `label.pf` fields in this order: Deposit, Loan type, Loan term (this `label` is also `.loan-term-group`), Interest rate, State, Mgmt fee, Growth / yr, Age / type (`.pf--propertyAge`, spanning 2 columns).
  - `p.pc-summary.simple-only` holding `span.pc-summary-text` (empty) and `button.pc-edit-advanced` ("Edit in Advanced", `type="button"`).
  - The two hidden inputs, `benchmark` and `marginalTaxRate`.
  - Each `label.pf` = `span.pf-label` (the label text plus the existing `.help-tip` with its `data-tip`, unchanged) followed by the existing control markup (the `.input-wrapper` with its prefix or suffix, or the `select`).
- The section is: header (unchanged) → `div.property-grid` → [`div.property-rows` (one card, "Example", values as today), `div.property-add-tile`].
- `div.property-add-tile` holds:
  - `button#addPropertyBtn.property-add-tile-btn` (`type="button"`) containing `span.property-add-tile-plus` (the + SVG at 28px), `span.property-add-tile-title` ("Add a property") and `span.property-add-tile-sub` ("Compare a second property side by side");
  - `p.property-add-tile-or`: "or " + `button.property-add-tile-copy` ("copy " + `span.property-add-tile-copy-name` "Example") + " to try a what-if: a different price, rate or deposit.";
  - `p.property-add-tile-count` ("1 of 8 properties").
- In `.band-pill-row`, before `#bandPill`: `<span class="band-pill-kicker">Results for</span>`.

Visual values, from the approved spec and mockup `properties-ab/sheet-A.png` / `sheet-S.png` in `/Users/thinkindave/Library/Application Support/Claude/side-session-notes/local_e97ccf32-bd59-4ad7-8cf2-9e2482a1cf31/` (read the generator `properties-ab/mock-gen.py`, `CSS_COMMON` + `CSS_A` + `CSS_S`; it is the reviewed starting point, but rewrite it as production CSS without `!important`, removing the old rules it was fighting rather than overriding them):

| Element | Values |
|---|---|
| Card | 22px radius (`--radius-card`), padding `1.2rem 1.4rem 1.3rem` (`1rem` at 767px and below), 1px `--border-default` on `--bg-surface`; flex column, gap `1rem` |
| Selected card | `--d-mint-bg`, transparent border; `.pf-label`, `.pc-kicker` and `.pc-summary` in `--d-mint-ink`; `.pc-view` hidden |
| Kicker | band label style (0.75rem, 600, 0.04em, uppercase); `visibility: hidden` on unselected cards |
| Name | Space Grotesk, 700, 1.6rem (1.35rem at 767px and below); borderless until hover or focus |
| Price / rent inputs | 52px tall, Space Grotesk 1.35rem 700; the `$` prefix enlarged to match, and the input's left padding clears it |
| Other inputs | 42px tall, 12px radius, `--bg-input`, 1px `--border-subtle`; prefix and suffix padding preserved |
| `.pc-details` | 3-column grid, gap `.85rem .75rem`; 2 columns at 767px and below; age spans 2 columns (all columns on a phone) |
| `.pc-view` | 36px pill, `--d-pill-bg` / `--d-pill-ink` |
| `.pc-icon` | 36px round, `--bg-surface`, 1px `--border-default` |
| `.property-grid` | `repeat(auto-fill, minmax(min(100%, 34rem), 1fr))`, gap 1rem |
| Tile | 2px dashed `--border-strong`, 22px radius, centred column, gap `.9rem`, padding 1.5rem; plus 64px circle (`--accent-bg` / `--accent` / `--accent-border`), 48px at 767px and below; title Space Grotesk 700 1.35rem; count line in band label style, `--text-muted` |
| Pill row | `justify-content: flex-start; flex-wrap: wrap; gap: .4rem .6rem`; kicker in band label style, `--text-secondary` |

Simple mode: `body[data-mode="simple"] .pc-details { display: none }`. The existing `body[data-mode="advanced"] .simple-only` rule hides the summary in Advanced. Keep the generic `body[data-mode="simple"] .advanced-only input/select` rule (the tax-rate row uses it); delete the `.prop-col`-specific ones.

Delete: the `.module-tip` paragraph in this card; the `.property-scroll`, `.property-scroll-inner` and `.property-table-labels` markup and every rule for them; `.property-row`, `.prop-col*`, `.card-details-toggle` and the `.mobile-card-view` CSS; `updatePropertyScrollCue` and its IIFE; the "Mobile card view toggle" IIFE; the "Simple mode details accordion" listener; the old `.add-property-btn` wrapper div; the `.card-btn-label` rules that only served those buttons. The loan-term toggle code (`ltg.style.display`) keeps working on the `label.loan-term-group`.

- [ ] **Step 1: Confirm check 23 is red** (from Task 2): run the smoke test.
- [ ] **Step 2: Replace the markup** as specified.
- [ ] **Step 3: Replace the CSS** and delete the dead CSS and JS listed above.
- [ ] **Step 4: Run the smoke test.** Expected: all checks green, including 23 (`card grid: …`), and the `Result:` PASS line.
- [ ] **Step 5: Render check.** Screenshot at 1440×1000 in light and dark (dark: a temp copy with `data-theme="dark"` on `<html>`, written into the worktree root so `fonts/` resolves; delete it afterwards). Headless Chrome command and the iframe method for 390px are in `/Users/thinkindave/Claude/TrueReturn/HANDOVER.md`, "Verification techniques". Compare against `sheet-S.png`. Report the screenshot paths. Don't judge narrow widths by `--window-size` (the 500px trap).

---

### Task 4: summary, Edit in Advanced, and focus-to-select (DOM probe first)

**Files:**
- Create: `/Users/thinkindave/Library/Application Support/Claude/side-session-notes/local_e97ccf32-bd59-4ad7-8cf2-9e2482a1cf31/properties-ab/behaviour-probe.html` (outside the repo, not committed)
- Modify: `index.html` script

**Interfaces:**
- Consumes: `propertySummaryText` (Task 1); the class names from Task 3.
- Produces: `refreshPropertySummary(entry)`, which reads the entry's fields, takes `ageLabel` from the `propertyAge` select's selected option text, and sets `.pc-summary-text`'s `textContent`. `copyEntry(entry)` is the copy logic extracted verbatim from the `.copy-row-btn` branch; Task 5 calls it.

The probe page takes `?src=file://…/index.html`. It loads the page in an iframe fresh per case (clear `localStorage` first), drives it with real `focus()` / `click()` / `input` events, and writes one `<li>PASS name</li>` or `<li>FAIL name: detail</li>` per case into its own body. Run it with:
`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --allow-file-access-from-files --virtual-time-budget=30000 --dump-dom "file://<probe>?src=file:///Users/thinkindave/Claude/TrueReturn/.claude/worktrees/properties-redesign/index.html"`.
Cases:
- **P1** On load, the Example card's `.pc-summary-text` equals `'20% deposit · P&I over 30 yrs at 6.72% · QLD · 8% management · 6% growth · Established, 10–20 years'`.
- **P2** Setting `loanType` to `IO` (change event) gives a summary with `'Interest only at 6.72%'` and no `'yrs'`, and the `.loan-term-group` label is not displayed.
- **P3** Clicking `#addPropertyBtn` gives 2 cards; the new one is selected; its summary contains no `'% '` clause without a number (regex `/(^|· )%/` does not match) and equals P1's text.
- **P4** `deserializeState` with 3 properties (one IO), then reading `serializeState()` back, gives identical field values, and every card's summary is non-empty.
- **P5** With 2 cards and card 1 selected: focusing card 2's `purchasePrice` input selects card 2; afterwards, focusing card 1's `.delete-row-btn` (focus only, no click) leaves card 2 selected.
- **P6** Clicking `.pc-edit-advanced` sets `document.body.dataset.mode === 'advanced'`.

- [ ] **Step 1: Write the probe** and run it against the current tree. Expected: P1, P2, P5 and P6 FAIL (no summary, no focusin, no handler). Record which fail and why.
- [ ] **Step 2: Implement:** `refreshPropertySummary`, called from the delegated `input` and `change` handlers for the event's entry (alongside the existing calls), from `addPropertyRow`, from `copyEntry`, for every entry at the end of `deserializeState`, and once for all entries at init. A delegated `focusin` on `.property-rows` that selects the entry only when `e.target.matches('input, select')` and the entry is not already selected. A delegated click branch for `.pc-edit-advanced` that calls `applyMode('advanced')`. Extract `copyEntry(entry)` and use it from the `.copy-row-btn` branch.
- [ ] **Step 3: Run the probe.** Expected: P1–P6 all PASS. Then run the smoke test: green, with the `Result:` line.

---

### Task 5: 8-property cap and add-tile state

**Files:**
- Modify: `index.html` script; extend `behaviour-probe.html` (Task 4)

**Interfaces:**
- Consumes: `copyEntry(entry)` (Task 4) and the tile classes (Task 3).
- Produces: `const MAX_PROPERTIES = 8;`, declared beside `SIMPLE_MODE_DEFAULTS` (before any code that runs at load reads it). `updateDeleteButtonState()` is extended to also set the tile: count text `'{n} of 8 properties'`; subline `'Compare a second property side by side'` when n = 1, otherwise `'Compare another property'`; at n = MAX the title becomes `'8 of 8 properties'`, the subline `"That's the limit. Delete one to add another."`, the count line is hidden, and `#addPropertyBtn`, `.property-add-tile-copy` and every `.copy-row-btn` are `disabled` (Copy also gets the title `'Limit of 8 properties'`); below MAX all of this is restored. It also sets `.property-add-tile-copy-name` to `getEntryLabel(getSelectedEntry())`. Call `updateDeleteButtonState()` from `selectEntry` and from the name `input` branch, in addition to its existing call sites.

- [ ] **Step 1: Add probe cases**, run them, and confirm they fail:
  - **P7** Clicking `#addPropertyBtn` 9 times gives exactly 8 cards; `#addPropertyBtn.disabled`; the title text is `'8 of 8 properties'`.
  - **P8** At 8 cards, `copyEntry(getSelectedEntry())` and clicking any `.copy-row-btn` leave 8 cards.
  - **P9** Deleting one card from 8 re-enables `#addPropertyBtn` and Copy, and the count reads `'7 of 8 properties'`.
  - **P10** Clicking `.property-add-tile-copy` with card 1 named "Unit A" selected adds a card whose `name` is `'Unit A'` and whose fields equal card 1's; before the click, `.property-add-tile-copy-name` reads `'Unit A'`.
  - **P11** `deserializeState` with 10 properties gives 8 cards.
- [ ] **Step 2: Implement** the constant; guard `addPropertyRow` and `copyEntry` (return early at MAX); replace `slice(0, 8)` with `slice(0, MAX_PROPERTIES)`; wire the tile copy button through the delegated click handling (it is outside `.property-rows`, so give it its own listener, which calls `copyEntry(getSelectedEntry())`); extend `updateDeleteButtonState`.
- [ ] **Step 3: Run the probe and the smoke test.** Expected: P1–P11 PASS; smoke green, including check 23 (e).

---

### Final verification (orchestrator, not a subagent)

1. Same-day A/B: `git show main:index.html`, `main:engine.js` and `main:band.js` into scratch. Run `redesign-d-ab/probe.html` against both builds, then `extract.py` and `compare.py`. Expected: 0 differences across the 3 scenarios. First plant a difference to prove the comparator sees it.
2. Negative-test check 23: each variant from the spec (plain `minmax(34rem, 1fr)`, `repeat(2, 1fr)`, a reintroduced `.property-scroll`, a literal `slice(0, 8)`) must produce a `✗` and a `Result:` line. Restore the tree after each.
3. Overflow probe with the iframe method at 360 and 390px, in both modes, with 1 and 8 cards: `scrollWidth === clientWidth`.
4. Then smoke-tester → code-reviewer (diff file) → ui-reviewer → browser gate.
