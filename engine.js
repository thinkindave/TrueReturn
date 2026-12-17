// engine.js — TrueReturn pure calculation engine.
// Loaded by index.html as a classic script (declarations land in the global
// lexical scope) and require()'d by node tests via the module.exports guard.
// No DOM access in this file.

// ── Legacy pure functions (moved verbatim from index.html) ──────────────
    const stateDefaults = {
      NSW: { conveyancing: 1800, insurance: 1800, council: 2000 },
      VIC: { conveyancing: 1100, insurance: 1500, council: 1900 },
      QLD: { conveyancing: 900,  insurance: 2200, council: 1800 },
      SA:  { conveyancing: 1000, insurance: 1300, council: 1600 },
      WA:  { conveyancing: 1300, insurance: 1500, council: 1800 },
      TAS: { conveyancing: 1000, insurance: 1200, council: 1400 },
      ACT: { conveyancing: 1100, insurance: 1300, council: 2100 },
      NT:  { conveyancing: 1000, insurance: 2500, council: 1700 },
    };
    const BUILDING_PEST      = 600;
    const LOAN_ESTABLISHMENT = 800;

    function formatCurrency(amount) {
      const abs = Math.abs(amount);
      const formatted = abs >= 1000
        ? '$' + abs.toLocaleString('en-AU', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
        : '$' + abs.toFixed(0);
      return amount < 0 ? '-' + formatted : formatted;
    }

    function calcStampDuty(state, price) {
      if (price <= 0) return 0;

      switch (state) {
        case 'NSW':
          if (price <= 14000) return price * 0.0125;
          if (price <= 31000) return 175 + (price - 14000) * 0.015;
          if (price <= 83000) return 430 + (price - 31000) * 0.0175;
          if (price <= 313000) return 1340 + (price - 83000) * 0.035;
          if (price <= 1043000) return 9390 + (price - 313000) * 0.045;
          if (price <= 3721000) return 42240 + (price - 1043000) * 0.055;
          return price * 0.07;

        case 'VIC':
          if (price <= 25000) return price * 0.014;
          if (price <= 130000) return 350 + (price - 25000) * 0.024;
          if (price <= 960000) return 2870 + (price - 130000) * 0.06;
          if (price <= 2000000) return price * 0.055;
          return 110000 + (price - 2000000) * 0.065;

        case 'QLD':
          if (price <= 5000) return 0;
          if (price <= 75000) return (price - 5000) * 0.015;
          if (price <= 540000) return 1050 + (price - 75000) * 0.035;
          if (price <= 1000000) return 17325 + (price - 540000) * 0.045;
          return 38025 + (price - 1000000) * 0.0575;

        case 'SA':
          if (price <= 12000) return price * 0.01;
          if (price <= 30000) return 120 + (price - 12000) * 0.02;
          if (price <= 50000) return 480 + (price - 30000) * 0.03;
          if (price <= 100000) return 1080 + (price - 50000) * 0.035;
          if (price <= 200000) return 2830 + (price - 100000) * 0.04;
          if (price <= 250000) return 6830 + (price - 200000) * 0.0425;
          if (price <= 300000) return 8955 + (price - 250000) * 0.0475;
          if (price <= 500000) return 11330 + (price - 300000) * 0.05;
          return 21330 + (price - 500000) * 0.055;

        case 'WA':
          if (price <= 120000) return price * 0.019;
          if (price <= 150000) return 2280 + (price - 120000) * 0.0285;
          if (price <= 360000) return 3135 + (price - 150000) * 0.038;
          if (price <= 725000) return 11115 + (price - 360000) * 0.0475;
          return 28453 + (price - 725000) * 0.0515;

        case 'TAS':
          if (price <= 3000) return 50;
          if (price <= 25000) return 50 + (price - 3000) * 0.0175;
          if (price <= 75000) return 435 + (price - 25000) * 0.0225;
          if (price <= 200000) return 1560 + (price - 75000) * 0.035;
          if (price <= 375000) return 5935 + (price - 200000) * 0.04;
          if (price <= 725000) return 12935 + (price - 375000) * 0.0425;
          return 27810 + (price - 725000) * 0.045;

        case 'ACT':
          if (price <= 260000) return price * 0.006;
          if (price <= 300000) return 1560 + (price - 260000) * 0.022;
          if (price <= 500000) return 1920 + (price - 300000) * 0.034;
          if (price <= 750000) return 8720 + (price - 500000) * 0.0432;
          if (price <= 1000000) return 19520 + (price - 750000) * 0.059;
          if (price <= 1455000) return 34270 + (price - 1000000) * 0.064;
          return price * 0.0454;

        case 'NT':
          if (price <= 525000) {
            const v = price / 1000;
            return (0.06571441 * v * v + 15 * v);
          }
          if (price <= 3000000) return price * 0.0495;
          if (price <= 5000000) return price * 0.0575;
          return price * 0.0595;

        default:
          return 0;
      }
    }

    function calcDepreciation(ageBracket, purchasePrice) {
      const buildingValue = purchasePrice * 0.75;
      if (ageBracket === 'new' || ageBracket === 'newBuild') return buildingValue * 0.025;
      if (ageBracket === 'mid') return buildingValue * 0.0125;
      return buildingValue * 0.0075;
    }

// ── Legacy sale outcome ──────────────────────────────────────────────────
// Bit-identical consolidation of the three inline CGT blocks that lived in
// index.html (projections, calcScenarioProfit, compare table). Preserves
// current live behaviour, including selling costs NOT being in the cost
// base. Spec-correct old-regime law lives in calcOldRegimeCGT.
function legacySaleOutcome({ purchasePrice, stampDuty, conveyancing,
                             buildingPest, cumulativeDepr, futureValue,
                             remainingLoan, marginalTaxRate }) {
  const salesCosts = futureValue * 0.03;
  const netProceeds = futureValue - salesCosts - remainingLoan;
  const costBase = Math.max(0, purchasePrice + stampDuty + conveyancing + buildingPest - cumulativeDepr);
  const capitalGain = futureValue - costBase;
  const cgt = capitalGain > 0 ? capitalGain * 0.5 * marginalTaxRate : 0;
  return { salesCosts, netProceeds, costBase, capitalGain, cgt,
           trueCashReturn: netProceeds - cgt };
}

// ── 2026–27 reform: date & indexation helpers ───────────────────────────
// Dates are ISO 'YYYY-MM-DD' strings throughout (lexicographic comparison
// is chronologically correct for that format).
// Budget night is 7:30pm AEST 12 May 2026; inputs are date-only, so a
// contract dated exactly 2026-05-12 is treated as grandfathered (the UI
// surfaces the straddle/evening caveat).
const BUDGET_NIGHT_ISO = '2026-05-12';
const BOUNDARY_ISO = '2027-07-01';
const DEEMED_DATE_ISO = '2027-06-30';

function isoToUTC(iso) { return new Date(iso + 'T00:00:00Z'); }

function daysBetween(isoFrom, isoTo) {
  return Math.round((isoToUTC(isoTo) - isoToUTC(isoFrom)) / 86400000);
}

// Anniversary-aware year fraction: whole years between anniversaries plus
// remaining days / 365.25, so exact anniversaries give exact integers
// (spec T2 requires indexation of exactly 1.025^2 for a 2-year hold).
function yearFrac(isoFrom, isoTo) {
  const from = isoToUTC(isoFrom), to = isoToUTC(isoTo);
  if (to <= from) return 0;
  let years = to.getUTCFullYear() - from.getUTCFullYear();
  let anniv = new Date(Date.UTC(from.getUTCFullYear() + years, from.getUTCMonth(), from.getUTCDate()));
  if (anniv > to) {
    years -= 1;
    anniv = new Date(Date.UTC(from.getUTCFullYear() + years, from.getUTCMonth(), from.getUTCDate()));
  }
  return years + (to - anniv) / 86400000 / 365.25;
}

function cpiFactor(rate, years) { return Math.pow(1 + rate, years); }

// AU income year: 1 July–30 June. Returns the calendar year the FY starts in.
function fyStartYear(iso) {
  const d = isoToUTC(iso);
  return d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
}

// Adds whole calendar years to an ISO date (UTC-safe; Feb 29 rolls to Mar 1).
function addYearsISO(iso, years) {
  const d = isoToUTC(iso);
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return d.toISOString().slice(0, 10);
}

// ── Regime router (spec §3) ──────────────────────────────────────────────
// Two independent grandfathering dimensions:
//   NG  — by contract date (Budget night) or new-build exemption.
//   CGT — by sale date relative to 1 July 2027; new builds / affordable
//         housing get a best-of choice instead of forced dual-era.
function routeRegimes({ contractDate, dwellingType, saleDate }) {
  const ng = (contractDate <= BUDGET_NIGHT_ISO || dwellingType === 'newBuild')
    ? 'FULL' : 'QUARANTINE_FROM_2027';
  let cgt;
  if (!saleDate || saleDate < BOUNDARY_ISO) {
    cgt = 'OLD';
  } else {
    cgt = (dwellingType === 'newBuild' || dwellingType === 'affordableHousing')
      ? 'BEST_OF' : 'DUAL_ERA';
  }
  return { ng, cgt };
}

// ── Offsets ordering (spec §5.7 + §4.5) ──────────────────────────────────
// Capital losses, then the quarantine pool, applied against gross gains —
// pre/discount component first, then post/indexed component. Losses and
// pool never offset a component that is already a loss.
function applyOffsets({ preGross, postGross, capitalLosses = 0, quarantinePool = 0 }) {
  let pre = preGross, post = postGross;
  let lossesUsed = 0, poolUsed = 0;
  for (const kind of ['losses', 'pool']) {
    let avail = kind === 'losses' ? capitalLosses : quarantinePool;
    const usePre = Math.min(Math.max(pre, 0), avail);
    pre -= usePre; avail -= usePre;
    const usePost = Math.min(Math.max(post, 0), avail);
    post -= usePost; avail -= usePost;
    if (kind === 'losses') lossesUsed = capitalLosses - avail;
    else poolUsed = quarantinePool - avail;
  }
  return {
    preAfter: pre, postAfter: post, lossesUsed, poolUsed,
    strandedPool: quarantinePool - poolUsed,
    capitalLossesRemaining: capitalLosses - lossesUsed,
  };
}

// ── Old-regime CGT, spec-correct (spec §5.2 / §6 / T1) ───────────────────
// Unlike legacySaleOutcome, selling costs are a cost-base element (element
// 2) and only Div 43 capital works reduce the cost base. Used for pre-2027
// sales, the BEST_OF Option A path, and the dual-era pre-component's rules.
function calcOldRegimeCGT({ salePrice, sellingCosts, acquisitionCosts,
                            div43Claimed = 0, capitalLosses = 0, quarantinePool = 0,
                            marginalRate, heldOver12Months = true, discountPct = 0.5 }) {
  const costBase = acquisitionCosts + sellingCosts - div43Claimed;
  const grossGain = salePrice - costBase;
  const o = applyOffsets({ preGross: grossGain, postGross: 0, capitalLosses, quarantinePool });
  const gainAfterOffsets = Math.max(0, o.preAfter);
  const taxableGain = heldOver12Months ? gainAfterOffsets * (1 - discountPct) : gainAfterOffsets;
  return {
    costBase, grossGain, gainAfterOffsets, taxableGain,
    tax: taxableGain * marginalRate,
    capitalLossRealized: Math.max(0, -o.preAfter),
    poolUsed: o.poolUsed, strandedPool: o.strandedPool,
    capitalLossesRemaining: o.capitalLossesRemaining,
  };
}

// ── Deemed-value default (spec §5.4) ─────────────────────────────────────
// Linear time interpolation between purchase price and sale price. Flagged
// as estimate-sensitive by callers; users can override with a real value.
function interpolateDeemedValue({ purchasePrice, purchaseDate, salePrice, saleDate }) {
  const total = daysBetween(purchaseDate, saleDate);
  const toDeemed = daysBetween(purchaseDate, DEEMED_DATE_ISO);
  if (total <= 0 || toDeemed <= 0) return purchasePrice;
  return purchasePrice + (salePrice - purchasePrice) * Math.min(1, toDeemed / total);
}

// ── Dual-era CGT (spec §5) ───────────────────────────────────────────────
// Pre-component: old law on the deemed 30 June 2027 value (50% discount).
// Post-component: CPI-indexed cost base from the deemed value, taxed at
// max(marginalRate, minTaxFloor) — the §5.6 simplification of the statutory
// minimum-tax gap calc. minTaxFloor excludes Medicare levy by default
// (unsettled in guidance; configurable). Div 43 claimed post-1 July 2027
// reduces element 1 before indexation (flagged ASSUMPTION in spec §5.3).
function calcDualEraCGT({ deemedValue, oldCostBase, div43ClaimedPre = 0,
                          salePrice, saleDate, sellingCosts,
                          postExpenditures = [], div43ClaimedPost = 0,
                          cpiRate = 0.025, marginalRate,
                          capitalLosses = 0, quarantinePool = 0,
                          minTaxFloor = 0.30, heldOver12MonthsAt2027 = true,
                          discountPct = 0.5, deemedValueIsEstimate = false }) {
  const preGross = deemedValue - (oldCostBase - div43ClaimedPre);

  const yrs = yearFrac(BOUNDARY_ISO, saleDate);
  // §5.3: indexation requires the reacquired asset be held ≥ 12 months.
  const indexationApplies = yrs >= 1;
  // deflation never shrinks the base (frozen-indexation convention)
  const indexedElement1 = (deemedValue - div43ClaimedPost)
    * (indexationApplies ? Math.max(1, cpiFactor(cpiRate, yrs)) : 1);
  const indexedExpenditure = postExpenditures.reduce((sum, e) =>
    sum + e.amount * (indexationApplies && e.indexable !== false
      ? Math.max(1, cpiFactor(cpiRate, yearFrac(e.date, saleDate))) : 1), 0);
  const indexedCostBase = indexedElement1 + indexedExpenditure + sellingCosts;
  const postGross = salePrice - indexedCostBase;

  // §13: losses are measured against the UNINDEXED cost base — indexation
  // cannot create or enlarge a loss (mirrors the frozen-indexation rule).
  // salePrice between the two bases ⇒ neither gain nor loss (both 0).
  const unindexedPostCostBase = (deemedValue - div43ClaimedPost)
    + postExpenditures.reduce((s, e) => s + e.amount, 0) + sellingCosts;

  // §5.7 intra-event netting: both components crystallise at the same
  // disposal, so a same-sale component loss (measured unindexed, §13)
  // offsets the other component's gross gain — pre/discount gains first,
  // then post/indexed — before user losses and the quarantine pool apply.
  // Only the residual survives as a reportable capital loss.
  const preLoss = Math.max(0, -preGross);
  const postLoss = Math.max(0, unindexedPostCostBase - salePrice);
  let sameSaleLoss = preLoss + postLoss;
  let preNet = Math.max(0, preGross);
  let postNet = Math.max(0, postGross);
  const absorbPre = Math.min(preNet, sameSaleLoss);
  preNet -= absorbPre; sameSaleLoss -= absorbPre;
  const absorbPost = Math.min(postNet, sameSaleLoss);
  postNet -= absorbPost; sameSaleLoss -= absorbPost;

  const o = applyOffsets({ preGross: preNet, postGross: postNet, capitalLosses, quarantinePool });

  const taxablePre = heldOver12MonthsAt2027
    ? Math.max(0, o.preAfter) * (1 - discountPct)
    : Math.max(0, o.preAfter);
  const taxOnPre = taxablePre * marginalRate;
  const postRate = Math.max(marginalRate, minTaxFloor);
  const taxOnPost = Math.max(0, o.postAfter) * postRate;

  return {
    preGross, preAfterOffsets: o.preAfter, taxablePre, taxOnPre,
    indexedCostBase, postGross, postAfterOffsets: o.postAfter,
    taxOnPost, totalCGT: taxOnPre + taxOnPost,
    capitalLossRealized: sameSaleLoss,
    minTaxBound: minTaxFloor > marginalRate && Math.max(0, o.postAfter) > 0,
    poolUsed: o.poolUsed, strandedPool: o.strandedPool,
    capitalLossesRemaining: o.capitalLossesRemaining,
    flags: { deemedValueIsEstimate, minTaxSimplified: true },
  };
}

// ── Time-apportionment alternative (spec §5.5 — method NOT yet legislated).
// Straight time-based split of the whole-of-holding gain, behind a flag.
// Placeholder only until the ministerial instrument is made.
function calcTimeApportionedCGT({ acquisitionCosts, salePrice, sellingCosts,
                                  purchaseDate, saleDate, div43Claimed = 0,
                                  marginalRate, minTaxFloor = 0.30, discountPct = 0.5 }) {
  const costBase = acquisitionCosts + sellingCosts - div43Claimed;
  const wholeGain = salePrice - costBase;
  const totalYears = yearFrac(purchaseDate, saleDate);
  const preYears = Math.min(yearFrac(purchaseDate, BOUNDARY_ISO), totalYears);
  const preShare = totalYears > 0 ? preYears / totalYears : 1;
  const preShareGain = wholeGain * preShare;
  const postShareGain = wholeGain - preShareGain;
  const taxOnPre = Math.max(0, preShareGain) * (1 - discountPct) * marginalRate;
  const taxOnPost = Math.max(0, postShareGain) * Math.max(marginalRate, minTaxFloor);
  return {
    wholeGain, preShareGain, postShareGain, taxOnPre, taxOnPost,
    totalCGT: taxOnPre + taxOnPost,
    flags: { apportionMethodPending: true },
  };
}

// ── NG quarantine schedule (spec §4) ─────────────────────────────────────
// Losses in income years starting on/after 1 July 2027 (when quarantine
// applies) generate no refund and accrue to a nominal-dollar pool. Rental
// profit years absorb the pool before being taxed (§4.3a). The pool is
// consumed at sale via applyOffsets — never via the cost base (§4.4).
function buildQuarantineSchedule({ annualResults, ngRegime, marginalRate }) {
  let pool = 0, totalRefunds = 0, totalTaxOnProfit = 0;
  const rows = annualResults.map(r => {
    const inQuarantineEra = ngRegime === 'QUARANTINE_FROM_2027' && r.fyStartISO >= BOUNDARY_ISO;
    let refund = 0, quarantined = 0, taxOnProfit = 0, absorbed = 0;
    if (r.netResult < 0) {
      if (inQuarantineEra) {
        quarantined = -r.netResult;
        pool += quarantined;
      } else {
        refund = -r.netResult * marginalRate;
      }
    } else if (r.netResult > 0) {
      absorbed = Math.min(pool, r.netResult);
      pool -= absorbed;
      taxOnProfit = (r.netResult - absorbed) * marginalRate;
    }
    totalRefunds += refund;
    totalTaxOnProfit += taxOnProfit;
    // `absorbed` is reported, not just consumed, so a caller can say WHY a
    // profitable year carries no tax. Deriving it as netResult -
    // taxOnProfit/marginalRate would divide by a rate that can be zero.
    return { ...r, refund, quarantined, taxOnProfit, absorbed };
  });
  return { rows, poolAtSale: pool, totalRefunds, totalTaxOnProfit };
}

// Pool standing at the end of projection year `y` — i.e. after the first `y`
// rows only. buildQuarantineSchedule reports poolAtSale, the pool after every
// row; a sale at year y sees just a prefix of them, so the projections and the
// chart need this instead.
//
// Reads each row's own `quarantined` and `absorbed` rather than recomputing
// Math.min(pool, netResult) (#21). The DOM used to re-derive that, twice, which
// meant the absorption rule lived in three places and a change to the engine
// would have silently desynchronised them. `y` beyond the schedule clamps.
//
// `rows` MUST be a whole buildQuarantineSchedule().rows, never a slice: each
// row's `absorbed` was computed against the running pool from row 0, so a
// mid-schedule slice would return a plausible but wrong figure rather than
// throwing. Passing raw annualResults yields NaN — neither field exists there.
function quarantinePoolAtYear(rows, y) {
  let pool = 0;
  for (let i = 0; i < y && i < rows.length; i++) {
    pool += rows[i].quarantined;
    pool -= rows[i].absorbed;
  }
  return pool;
}

// Splits a constant annual net rental amount across AU income years between
// two dates, pro-rated by days (day count / 365.25 per year of amount).
function proRateAnnualResults(isoFrom, isoTo, annualAmount) {
  const rows = [];
  let fy = fyStartYear(isoFrom);
  const lastFy = fyStartYear(isoTo);
  while (fy <= lastFy) {
    const fyStart = fy + '-07-01';
    const fyEnd = (fy + 1) + '-07-01';
    const from = isoFrom > fyStart ? isoFrom : fyStart;
    const to = isoTo < fyEnd ? isoTo : fyEnd;
    const days = daysBetween(from, to);
    if (days > 0) {
      rows.push({ fyStartISO: fyStart, netResult: annualAmount * days / 365.25 });
    }
    fy += 1;
  }
  return rows;
}

// ── New-build / affordable-housing optimizer (spec §7b) ──────────────────
// At disposal the taxpayer chooses: (A) whole-gain old treatment — deemed
// sale/reacquisition and minimum tax do not apply at all — or (B) the
// dual-era regime. Engine computes both and reports the cheaper. Engine
// capability only; no dedicated UI in v1.
function calcNewBuildOptimizer({ acquisitionCosts, salePrice, saleDate,
                                 sellingCosts, deemedValue,
                                 div43ClaimedPre = 0, div43ClaimedPost = 0,
                                 cpiRate = 0.025, marginalRate,
                                 capitalLosses = 0, quarantinePool = 0,
                                 minTaxFloor = 0.30, discountPct = 0.5,
                                 heldOver12Months = true, heldOver12MonthsAt2027 = true }) {
  const optionA = calcOldRegimeCGT({
    salePrice, sellingCosts, acquisitionCosts,
    div43Claimed: div43ClaimedPre + div43ClaimedPost,
    capitalLosses, quarantinePool, marginalRate, heldOver12Months, discountPct,
  });
  // discountPct deliberately NOT forwarded: spec §7b grants the 60%
  // affordable-housing discount under Option A only; the dual-era
  // pre-component is fixed at 50% by spec §5.2.
  const optionB = calcDualEraCGT({
    deemedValue, oldCostBase: acquisitionCosts, div43ClaimedPre,
    salePrice, saleDate, sellingCosts, div43ClaimedPost,
    cpiRate, marginalRate, capitalLosses, quarantinePool,
    minTaxFloor, heldOver12MonthsAt2027,
  });
  return {
    optionA, optionB,
    winner: optionA.tax <= optionB.totalCGT ? 'A' : 'B',
    flags: { newBuildDefinitionPending: true },
  };
}

// ── Reform-aware sale outcome for the UI (Phase 2b-1) ────────────────────
// Routes one sale through the 2026–27 regimes and returns the superset of
// the fields the UI consumed from legacySaleOutcome. Unlike the legacy
// math, selling costs are a cost-base element (spec §5.2/T1) — an approved
// change to live behaviour, recorded in issue #2. deemedValue is required
// whenever the sale routes DUAL_ERA or BEST_OF (caller projects it).
function calcReformSale({ contractDate, dwellingType = 'established', saleDate,
                          salePrice, sellingCostsPct = 0.03,
                          acquisitionCosts, div43Claimed = 0, div43ClaimedPost = 0,
                          deemedValue = null, deemedValueIsEstimate = true,
                          quarantinePool = 0, capitalLosses = 0,
                          cpiRate = 0.025, marginalRate, remainingLoan = 0 }) {
  // div43Claimed = cumulative Div 43 claimed to 30 June 2027 ("pre"); the new
  // div43ClaimedPost param is cumulative Div 43 claimed after that date. Tax
  // spec §5.3: a post-2027 claim reduces the post-component's element 1
  // BEFORE indexation, so it must never be folded into the pre-component's
  // cost base — that understates CGT (measured $13,127 / 5.5% on a default
  // 15-year hold). The OLD route has no era split, so the full pre+post sum
  // reduces the single cost base there.
  const route = routeRegimes({ contractDate, dwellingType, saleDate });
  if (route.cgt !== 'OLD' && deemedValue == null) {
    throw new Error('calcReformSale: deemedValue is required for ' + route.cgt + ' routes');
  }
  const sellingCosts = salePrice * sellingCostsPct;
  const heldOver12Months = yearFrac(contractDate, saleDate) >= 1;
  const heldOver12MonthsAt2027 = yearFrac(contractDate, DEEMED_DATE_ISO) >= 1;

  let cgt, detail;
  const flags = {};
  if (route.cgt === 'OLD') {
    detail = calcOldRegimeCGT({
      salePrice, sellingCosts, acquisitionCosts,
      div43Claimed: div43Claimed + div43ClaimedPost,
      capitalLosses, quarantinePool, marginalRate, heldOver12Months,
    });
    cgt = detail.tax;
  } else if (route.cgt === 'BEST_OF') {
    detail = calcNewBuildOptimizer({
      acquisitionCosts, salePrice, saleDate, sellingCosts, deemedValue,
      div43ClaimedPre: div43Claimed, div43ClaimedPost, cpiRate, marginalRate,
      capitalLosses, quarantinePool,
      discountPct: dwellingType === 'affordableHousing' ? 0.6 : 0.5,
      heldOver12Months, heldOver12MonthsAt2027,
    });
    cgt = detail.winner === 'A' ? detail.optionA.tax : detail.optionB.totalCGT;
    flags.newBuildDefinitionPending = true;
    flags.deemedValueIsEstimate = deemedValueIsEstimate;
  } else {
    detail = calcDualEraCGT({
      deemedValue, oldCostBase: acquisitionCosts, div43ClaimedPre: div43Claimed,
      div43ClaimedPost, salePrice, saleDate, sellingCosts, cpiRate, marginalRate,
      capitalLosses, quarantinePool, heldOver12MonthsAt2027, deemedValueIsEstimate,
    });
    cgt = detail.totalCGT;
    flags.deemedValueIsEstimate = deemedValueIsEstimate;
  }

  const netProceeds = salePrice - sellingCosts - remainingLoan;
  return { regime: route.cgt, ngRegime: route.ng,
           salesCosts: sellingCosts, cgt, detail, netProceeds,
           trueCashReturn: netProceeds - cgt, flags };
}

// ── Sale-timing comparison (spec §7 — HERO FEATURE) ──────────────────────
// Runs the same holding under a pre-boundary and a post-boundary sale and
// returns both after-tax outcomes, the regime-only tax delta, the breakeven
// growth rate, and ±10% deemed-value sensitivity. Outputs model the TAX
// COMPONENT of a sale-timing decision only (flags.taxComponentOnly) — the
// engine must never emit "you should sell" semantics; that constraint is
// enforced in UI copy but flagged from here.
function runSaleScenario(inputs, saleDate, deemedValueOverride) {
  const { contractDate, dwellingType, acquisitionCosts, valuationDate,
          currentValueEstimate, growthAssumption, marginalRate,
          sellingCostsPct, annualNetRental, loanBalance, cpiRate,
          capitalLosses = 0, div43Claimed = 0, div43ClaimedPost = 0,
          purchasePrice = null, purchaseCosts = 0, loanAmount = null,
          benchmarkReturn = null, benchmarkFeeDrag = 0.001,
          dcaHoldingContributions = false } = inputs;

  const route = routeRegimes({ contractDate, dwellingType, saleDate });
  const growthYears = yearFrac(valuationDate, saleDate);
  const salePrice = currentValueEstimate * Math.pow(1 + growthAssumption, growthYears);
  const sellingCosts = salePrice * sellingCostsPct;
  // Derived the same way calcReformSale does, so both routers agree.
  const heldOver12Months = yearFrac(contractDate, saleDate) >= 1;
  const heldOver12MonthsAt2027 = yearFrac(contractDate, DEEMED_DATE_ISO) >= 1;

  // Holding cash flows valuation → sale, with NG treatment per routing.
  const annualResults = proRateAnnualResults(valuationDate, saleDate, annualNetRental);
  const sched = buildQuarantineSchedule({ annualResults, ngRegime: route.ng, marginalRate });
  const preTaxCashflow = annualResults.reduce((s, r) => s + r.netResult, 0);
  const holding = {
    preTaxCashflow,
    ngRefunds: sched.totalRefunds,
    taxOnProfits: sched.totalTaxOnProfit,
    poolAtSale: sched.poolAtSale,
    netCashflow: preTaxCashflow + sched.totalRefunds - sched.totalTaxOnProfit,
  };

  // CGT per regime. Comparison mode projects the deemed value with the same
  // growth assumption that drives the sale price (consistent model), rather
  // than §5.4's purchase↔sale linear interpolation (used when only purchase
  // and sale prices are known).
  let cgt, detail, deemedValue = null, flags = {};
  if (route.cgt === 'OLD') {
    detail = calcOldRegimeCGT({
      salePrice, sellingCosts, acquisitionCosts, div43Claimed: div43Claimed + div43ClaimedPost,
      capitalLosses, quarantinePool: sched.poolAtSale, marginalRate,
      heldOver12Months,
    });
    cgt = detail.tax;
  } else {
    deemedValue = deemedValueOverride !== undefined
      ? deemedValueOverride
      : currentValueEstimate * Math.pow(1 + growthAssumption, yearFrac(valuationDate, DEEMED_DATE_ISO));
    flags.deemedValueIsEstimate = deemedValueOverride === undefined;
    if (route.cgt === 'BEST_OF') {
      const opt = calcNewBuildOptimizer({
        acquisitionCosts, salePrice, saleDate, sellingCosts, deemedValue,
        div43ClaimedPre: div43Claimed, div43ClaimedPost, cpiRate, marginalRate,
        capitalLosses, quarantinePool: sched.poolAtSale,
        discountPct: dwellingType === 'affordableHousing' ? 0.6 : 0.5,
        heldOver12Months, heldOver12MonthsAt2027,
      });
      detail = opt;
      cgt = opt.winner === 'A' ? opt.optionA.tax : opt.optionB.totalCGT;
      flags.newBuildDefinitionPending = true;
    } else {
      const dual = calcDualEraCGT({
        deemedValue, oldCostBase: acquisitionCosts, div43ClaimedPre: div43Claimed,
        div43ClaimedPost,
        salePrice, saleDate, sellingCosts, cpiRate, marginalRate,
        capitalLosses, quarantinePool: sched.poolAtSale,
        heldOver12MonthsAt2027,
        deemedValueIsEstimate: flags.deemedValueIsEstimate === true,
      });
      detail = dual;
      cgt = dual.totalCGT;
    }
  }

  const netProceeds = salePrice - sellingCosts - cgt - loanBalance;

  // Whole-journey blocks (spec §§11–12). Comparison-mode caveat: holding
  // flows are only modelled valuation→sale, so when the purchase predates
  // the valuation the absolute ROE/IRR overstate the whole journey — the
  // pre-valuation bleed is missing while the full gain is counted. The
  // scenario DELTA still cancels this. flags.partialJourney marks it so the
  // UI never presents these as whole-journey figures; the whole-journey
  // calculator (Phase 2b) calls calcEquityReturns directly with full flows.
  let equity = null, benchmark = null;
  if (loanAmount !== null && purchasePrice !== null
      && purchasePrice + purchaseCosts - loanAmount > 0) {
    // Flows are dated at FY start — up to ~a year early; bias is consistent and cancels in scenario deltas.
    const holdingCashflows = sched.rows.map(r => ({
      date: r.fyStartISO,
      amount: r.netResult + r.refund - r.taxOnProfit,
    }));
    const principalRepaid = Math.max(0, loanAmount - loanBalance);
    equity = {
      ...calcEquityReturns({
        purchasePrice, purchaseCosts, loanAmount,
        contractDate, saleDate, netProceedsAfterTax: netProceeds,
        holdingCashflows, salePrice, principalRepaid,
      }),
      flags: {
        partialJourney: valuationDate > contractDate,
        principalRepaidAtSale: loanAmount - loanBalance > 0,
        loanIncreasedOverHold: loanBalance > loanAmount,
      },
    };
    if (benchmarkReturn !== null) {
      benchmark = calcBenchmark({
        depositCashInvested: equity.depositCashInvested,
        contractDate, saleDate, benchmarkReturn, feeDrag: benchmarkFeeDrag,
        contributions: dcaHoldingContributions
          ? holdingCashflows.filter(f => f.amount < 0)
              .map(f => ({ date: f.date, amount: -f.amount }))
          : [],
        marginalRate, cpiRate,
      });
    }
  }

  return {
    saleDate, cgtRegime: route.cgt, ngRegime: route.ng,
    salePrice, sellingCosts, cgt, deemedValue, detail, holding,
    netProceeds,
    totalWealth: netProceeds + holding.netCashflow,
    equity, benchmark,
    flags,
  };
}

function compareSaleTiming(inputs) {
  const s1 = runSaleScenario(inputs, inputs.saleDate1);
  const s2 = runSaleScenario(inputs, inputs.saleDate2);

  // Regime-only tax delta: scenario 2's sale re-priced under old law,
  // holding growth constant (spec §7 output 2).
  const s2OldLaw = calcOldRegimeCGT({
    salePrice: s2.salePrice, sellingCosts: s2.sellingCosts,
    acquisitionCosts: inputs.acquisitionCosts,
    div43Claimed: inputs.div43Claimed || 0,
    capitalLosses: inputs.capitalLosses || 0,
    quarantinePool: s2.holding.poolAtSale,
    marginalRate: inputs.marginalRate,
  });
  const taxDelta = s2.cgt - s2OldLaw.tax;

  // Breakeven growth (spec §7 output 3): rate where holding past the
  // boundary equals selling before it, on total wealth. Bisection over
  // 0–15%; null when no crossing exists in range.
  const wealthGap = g => {
    const t = { ...inputs, growthAssumption: g };
    return runSaleScenario(t, inputs.saleDate2).totalWealth
         - runSaleScenario(t, inputs.saleDate1).totalWealth;
  };
  let breakevenGrowth = null;
  let lo = 0, hi = 0.15, fLo = wealthGap(lo), fHi = wealthGap(hi);
  if (fLo === 0) breakevenGrowth = 0;
  else if (fLo * fHi < 0) {
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      const fMid = wealthGap(mid);
      if (fLo * fMid <= 0) { hi = mid; } else { lo = mid; fLo = fMid; }
    }
    breakevenGrowth = (lo + hi) / 2;
  }

  // Deemed-value sensitivity (spec §7 output 4): scenario 2 at ±10%.
  const base = s2.deemedValue;
  const sensitivity = base === null ? null : {
    low: runSaleScenario(inputs, inputs.saleDate2, base * 0.9),
    high: runSaleScenario(inputs, inputs.saleDate2, base * 1.1),
  };

  return {
    scenario1: s1, scenario2: s2, taxDelta, breakevenGrowth, sensitivity,
    flags: { taxComponentOnly: true },
  };
}

// ── Whole-journey outputs (spec §§11–13) ─────────────────────────────────
// Return-on-equity, IRR, and the opportunity-cost benchmark. All outputs
// are neutral numbers — no judgment fields (spec neutrality constraint).

// Annualized return on cashInvested given total netProfit over `years`.
// A loss of the whole stake (or more) returns -1 (−100% p.a. floor) so
// callers never see NaN from a negative base with a fractional exponent.
function annualizedReturn(netProfit, cashInvested, years) {
  if (cashInvested <= 0 || years <= 0) return null;
  const ratio = 1 + netProfit / cashInvested;
  if (ratio <= 0) return -1;
  return Math.pow(ratio, 1 / years) - 1;
}

// IRR of dated cash flows [{date, amount}] (negative = out of pocket).
// Bisection on NPV over (−99.99%, 1000%); null when no root is bracketed
// (e.g. all flows the same sign).
// Mixed-sign interim flows (non-conventional) may have multiple IRRs; this
// returns whichever root the bracket catches, or null.
function irrFromCashflows(flows) {
  if (!flows || flows.length === 0) return null;
  const t0 = flows.reduce((min, f) => (f.date < min ? f.date : min), flows[0].date);
  const npv = r => flows.reduce(
    (s, f) => s + f.amount / Math.pow(1 + r, yearFrac(t0, f.date)), 0);
  let lo = -0.9999, hi = 10;
  let fLo = npv(lo), fHi = npv(hi);
  if (!isFinite(fLo) || !isFinite(fHi) || fLo * fHi > 0) return null;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    const fMid = npv(mid);
    if (fLo * fMid <= 0) { hi = mid; } else { lo = mid; fLo = fMid; }
  }
  return (lo + hi) / 2;
}

// ── Return on equity / leverage (spec §11) ───────────────────────────────
// The essay's pivotal outputs: what the investor's CASH returned, next to
// what the ASSET did — the gap is leverage, reported without judgment.
// holdingCashflows: dated after-tax flows (negative = money fed in).
// netProfit generalizes spec §11 to cash-positive years: inflows join the
// profit side; only outflows count as cash invested. With all-negative
// flows (the essay case, T7) this is exactly the spec formula.
// principalRepaid: loan principal paid down over the hold. Its timing is
// unknown to the engine, so it is modelled as repaid at sale — neutral for
// roeSimple, best-case for IRR. It counts as cash invested, not profit.
function calcEquityReturns({ purchasePrice, purchaseCosts = 0, loanAmount,
                             contractDate, saleDate, netProceedsAfterTax,
                             holdingCashflows = [], salePrice = null,
                             principalRepaid = 0 }) {
  const depositCashInvested = purchasePrice + purchaseCosts - loanAmount;
  let contributions = 0, holdingInflows = 0;
  for (const f of holdingCashflows) {
    if (f.amount < 0) contributions -= f.amount;
    else holdingInflows += f.amount;
  }
  const totalCashInvested = depositCashInvested + contributions + principalRepaid;
  const netProfit = netProceedsAfterTax + holdingInflows - totalCashInvested;
  const holdingYears = yearFrac(contractDate, saleDate);

  // Deposit-only base is deliberate (spec §11 #1): profit nets contributions,
  // the base does not — do not "fix" to totalCashInvested (breaks T7).
  const roeSimple = annualizedReturn(netProfit, depositCashInvested, holdingYears);
  const irr = irrFromCashflows([
    { date: contractDate, amount: -depositCashInvested },
    ...holdingCashflows,
    { date: saleDate, amount: netProceedsAfterTax },
    ...(principalRepaid > 0
      ? [{ date: saleDate, amount: -principalRepaid }]
      : []),
  ]);
  const leverageMultiple = depositCashInvested > 0
    ? purchasePrice / depositCashInvested : null;
  // Amplification pair (§11 #4): asset growth beside ROE, both % p.a.
  const assetGrowthAnnual = salePrice !== null
    ? annualizedReturn(salePrice - purchasePrice, purchasePrice, holdingYears)
    : null;

  return { depositCashInvested, totalCashInvested, netProfit, holdingYears,
           roeSimple, irr, leverageMultiple, assetGrowthAnnual };
}

// ── Opportunity-cost benchmark (spec §12) ────────────────────────────────
// An unleveraged benchmark on the same cash and the same clock as the
// property, taxed through the SAME CGT regimes (the 2027 change applies to
// all CGT assets): pre-boundary sale → old regime; on/after → dual-era,
// with the deemed 30 June 2027 value being the benchmark's own compounded
// value on that date. NG quarantine never applies (not residential rental).
// Assumes acquisition before 1 July 2027, like the dual-era property
// module; post-boundary acquisitions are out of scope for v1.
// Preset values are CONFIG — historical, before tax, not a forecast.
// Each carries its own `asAt` and `source`: .claude/smoke-test.js FAILS when
// any asAt is more than 12 months old, so drift becomes a decision someone
// has to make rather than a wrong number nobody notices. When refreshing,
// update BOTH annualReturn and asAt, and re-check the source URL below.
//   VAS  — https://www.vanguard.com.au/personal/invest-with-us/etf?portId=8205&tab=performance
//   VGS  — https://www.vanguard.com.au/personal/invest-with-us/etf?portId=8212&tab=performance
//   HISA — https://www.finder.com.au/savings-accounts/interest-rate
const BENCHMARK_PRESETS = {
  vas:  { label: 'VAS (Australian shares)',    annualReturn: 0.088,
          asAt: '2026-07-15',
          source: 'Vanguard Australia — VAS ETF performance, retrieved 15 July 2026' },
  vgs:  { label: 'VGS (international shares)', annualReturn: 0.115,
          asAt: '2026-07-15',
          source: 'Vanguard Australia — VGS ETF performance, retrieved 15 July 2026' },
  hisa: { label: 'High-interest savings',      annualReturn: 0.048,
          asAt: '2026-07-29',
          source: 'finder.com.au savings account interest rates, retrieved 29 July 2026' },
};

function calcBenchmark({ depositCashInvested, contractDate, saleDate,
                         benchmarkReturn, feeDrag = 0.001,
                         contributions = [], // [{date, amount>0}] DCA mode
                         marginalRate, cpiRate = 0.025, minTaxFloor = 0.30 }) {
  const netRate = benchmarkReturn - feeDrag;
  const grow = (amount, fromISO, toISO) =>
    amount * Math.pow(1 + netRate, yearFrac(fromISO, toISO));

  const valueAtSale = grow(depositCashInvested, contractDate, saleDate)
    + contributions.reduce((s, c) => s + grow(c.amount, c.date, saleDate), 0);
  const totalContributed = depositCashInvested
    + contributions.reduce((s, c) => s + c.amount, 0);

  const holdingYears = yearFrac(contractDate, saleDate);

  let cgtDetail, cgt, regime;
  if (saleDate < BOUNDARY_ISO) {
    regime = 'OLD';
    cgtDetail = calcOldRegimeCGT({
      salePrice: valueAtSale, sellingCosts: 0,
      acquisitionCosts: totalContributed, marginalRate,
      heldOver12Months: holdingYears >= 1,
    });
    cgt = cgtDetail.tax;
  } else {
    regime = 'DUAL_ERA';
    const preContribs = contributions.filter(c => c.date < BOUNDARY_ISO);
    const postContribs = contributions.filter(c => c.date >= BOUNDARY_ISO);
    const deemedValue = grow(depositCashInvested, contractDate, DEEMED_DATE_ISO)
      + preContribs.reduce((s, c) => s + grow(c.amount, c.date, DEEMED_DATE_ISO), 0);
    cgtDetail = calcDualEraCGT({
      deemedValue,
      oldCostBase: depositCashInvested
        + preContribs.reduce((s, c) => s + c.amount, 0),
      salePrice: valueAtSale, saleDate, sellingCosts: 0,
      postExpenditures: postContribs.map(c => ({ date: c.date, amount: c.amount })),
      cpiRate, marginalRate, minTaxFloor,
    });
    cgt = cgtDetail.totalCGT;
  }

  const netProfit = valueAtSale - totalContributed - cgt;
  return {
    valueAtSale, totalContributed, cgt, cgtDetail, netProfit, holdingYears,
    benchmarkRoe: annualizedReturn(netProfit, depositCashInvested, holdingYears),
    regime,
    flags: { historicalNotForecast: true, unleveraged: true },
  };
}

// Below this multiple, a renderer's toFixed(1) prints "~1.0×", which asserts
// an amplification that doesn't exist. Shared by calcLeverageLine (which hides
// its whole clause) and calcBenchmarkLine (which drops the note's leverage
// sentence), so the two can never drift apart. A cash purchase sits below 1
// (acquisition costs push cash invested above the purchase price); the band
// between is reachable at roughly a 91–95% deposit.
// TIED TO THE RENDER PRECISION: if either renderer stops using toFixed(1),
// revisit this number in the same change.
const LEVERAGE_DISPLAY_MIN = 1.05;

// ── Opportunity-cost benchmark line (UI spec §9 v3.0, issue #14) ─────────
// Presentation helper for the benchmark line on each projection period card.
// Like calcLeverageLine it returns a discriminated { show } object rather than
// the engine's usual null-on-inapplicable, because its consumer is a renderer,
// not a downstream calculation. Don't copy this shape into a calculation
// helper, and don't revert it to null here.
//
// `annualisedReturn` is RECEIVED, never recomputed — the parameter is named to
// match calcLeverageLine's identical input (and index.html's local at
// index.html:5067, the figure rendered as "Annual Cash Return"). engine.js
// also exposes calcEquityReturns, whose roeSimple folds principalRepaid into
// its base; rewiring to that would move a shipped number for every existing
// user. The structural check in .claude/smoke-test.js pins this, and requires
// the shorthand property specifically so the rewiring can't slip past.
// It is re-exposed on the result as `propertyReturnPct` because at the render
// site "property return" is what distinguishes it from the benchmark's.
//
// The line renders on ALL THREE periods, unlike the leverage line. Leverage is
// fixed at purchase and identical across periods, so repeating it read as
// padding; the benchmark's after-tax return is NOT — CGT is paid once at sale,
// so a longer hold defers it and the annualised return climbs toward the gross
// (VGS: 8.64 / 8.90 / 9.19% at 5/10/15y). A unit test pins that ordering.
const BENCHMARK_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

function calcBenchmarkLine({ depositCashInvested, contractDate, years,
                             benchmarkKey, marginalRate, annualisedReturn,
                             purchasePrice }) {
  const preset = BENCHMARK_PRESETS[benchmarkKey];
  if (!preset) return { show: false };
  if (!(depositCashInvested > 0) || !(years > 0)) return { show: false };
  // Guards NaN (issue #13's shape) and null, which annualizedReturn returns
  // when cash <= 0 — null would otherwise render as a silently wrong "0.0".
  if (!Number.isFinite(annualisedReturn)) return { show: false };

  const b = calcBenchmark({
    depositCashInvested, contractDate,
    saleDate: addYearsISO(contractDate, years),
    benchmarkReturn: preset.annualReturn,
    marginalRate,
  });
  if (!Number.isFinite(b.benchmarkRoe)) return { show: false };

  // asAt is 'YYYY-MM-DD'; split by field rather than parsed as a Date so the
  // label can't shift a month across timezones.
  const [asAtYear, asAtMonth] = String(preset.asAt || '').split('-');
  const asAtName = BENCHMARK_MONTHS[Number(asAtMonth) - 1];
  const asAtLabel = (asAtName && asAtYear) ? `${asAtName} ${asAtYear}` : '';

  return {
    show: true,
    label: preset.label,
    // 'VGS (international shares)' -> 'VGS'; a preset with no parenthetical is
    // left alone. The copy reads "The same cash in VGS over the same period",
    // where the full label would be unwieldy mid-sentence.
    shortLabel: preset.label.replace(/\s*\(.*\)\s*$/, ''),
    asAt: preset.asAt,
    asAtLabel,
    benchmarkRoePct: b.benchmarkRoe * 100,
    propertyReturnPct: annualisedReturn,
    // Same definition as calcLeverageLine's leverageMultiple — pinned by a
    // unit test so the note and the leverage line cannot print different
    // multiples for one property.
    leverageMultiple: purchasePrice > 0 ? purchasePrice / depositCashInvested : null,
    // Whether the note may CLAIM leverage. Gated on the same threshold as
    // calcLeverageLine's whole clause: on a cash purchase the multiple prints
    // "~1.0×" and the sentence "your property figures are leveraged" is simply
    // false. The note's remaining sentences (the 2027 clause and the staleness
    // disclaimer) still render — those are required regardless of leverage.
    leverageIsMaterial: purchasePrice > 0
      && (purchasePrice / depositCashInvested) >= LEVERAGE_DISPLAY_MIN,
    regime: b.regime,
  };
}

// ── Required disclaimers (spec §10) — single source for Phase 2 UI ───────
const DISCLAIMERS = {
  generalInfo: 'General information only, not tax or financial advice. Models the Treasury Laws Amendment (Tax Reform No. 1) Act 2026.',
  minTaxSimplified: 'Simplified minimum-tax calculation; interactions with your other income and deductions can change this.',
  newBuildPending: 'The legal definition of a new residential dwelling is still pending a ministerial instrument.',
  deemedValueEstimate: 'The 30 June 2027 value is an estimate; your actual outcome depends on the real market value at that date.',
  apportionPending: 'The official apportioning method has not yet been legislated; the time-based split shown is a placeholder.',
  cpiAssumption: 'Future cost-base indexation uses a projected CPI assumption, not actual CPI.',
  benchmarkHistorical: 'Benchmark presets are historical, before-tax figures — not a forecast.',
  reformScope: 'Models the Treasury Laws Amendment (Tax Reform No. 1) Act 2026.',
  forwardLooking: 'This calculator assumes you\'re buying after 12 May 2026, so the 2027 negative-gearing and CGT changes apply. If you bought earlier, your negative gearing and CGT are grandfathered and this will overstate your tax.',
};

// ── Leverage line (UI spec §9 v2.9, issue #14) ───────────────────────────
// Presentation helper for the 15-year projection line. It does NOT compute
// return on cash — it RECEIVES the figure index.html already renders as
// "Annual Cash Return", so that shipped number cannot move (the inline
// computation and calcEquityReturns differ on principalRepaid handling).
// The `annualisedReturn` param spells "annualised" the UK way deliberately,
// mirroring the local variable at index.html:5051 — engine.js's own
// annualizedReturn() nearby uses the US spelling; that's a different thing.
// assetGrowthPct is the user's own expectedGrowth input: futureValue is
// purchasePrice * (1+expectedGrowth)^years, so the annualised asset growth
// is identically that input — deriving it would be a no-op round trip.
// Hidden when there is no leverage gap to explain: a cash purchase has
// totalUpfront >= purchasePrice, giving a multiple at or below 1 — but the
// gate below is stricter still, and also hides a band of genuinely
// leveraged purchases (roughly a 91-95% deposit). See it for why.
// Returns a discriminated { show } object rather than the engine's usual
// null-on-inapplicable, because this function's consumer is a renderer, not
// a downstream calculation — { show: false } is a display instruction, not
// a "no result" sentinel. Don't copy this shape into a calculation helper,
// and don't revert to null here.
function calcLeverageLine({ purchasePrice, totalUpfront, expectedGrowth,
                            annualisedReturn }) {
  if (!(purchasePrice > 0) || !(totalUpfront > 0)) return { show: false };
  if (!Number.isFinite(expectedGrowth) || !Number.isFinite(annualisedReturn)) {
    // Guards against NaN (issue #13's shape) and also against null, which
    // engine.annualizedReturn returns when cashInvested <= 0 — null would
    // otherwise sail through every other guard and render as a silently
    // wrong "0.0" via Math.abs(null).toFixed(1).
    return { show: false };
  }
  // leverageMultiple is purchasePrice / totalUpfront, i.e. it's pinned to
  // the "Cash Invested" figure this same card already shows. Contrast
  // calcEquityReturns' own leverageMultiple field, which is based on
  // depositCashInvested — a different base. Don't assume the two match.
  const leverageMultiple = purchasePrice / totalUpfront;
  // See LEVERAGE_DISPLAY_MIN: below it the renderer's toFixed(1) prints
  // "~1.0x", which asserts a difference that doesn't exist.
  if (leverageMultiple < LEVERAGE_DISPLAY_MIN) return { show: false };
  // Hoisted so the predicate below reads against the two fields the line
  // actually displays, and so the fraction -> percentage conversion exists
  // once. Note the units: expectedGrowth is a fraction, annualisedReturn is
  // already a percentage.
  const assetGrowthPct = expectedGrowth * 100;
  const cashReturnPct = annualisedReturn;
  // Whether the "the difference is leverage" clause is actually TRUE.
  //
  // Leverage multiplies the growth landing on the cash stake, so it can only
  // push the cash return further from zero in growth's OWN direction. The
  // rule is therefore direction-aware, not "return beats growth":
  //   growth >= 0, return above  -> leverage
  //   growth >= 0, return below  -> holding costs and tax
  //   growth <  0, return below  -> leverage amplifying the fall
  //   growth <  0, return above  -> rental income offsetting the fall
  // The third row is the one a naive `return > growth` test gets wrong: at
  // -2% growth on a 2x stake the cash return sits BELOW the growth rate
  // precisely BECAUSE of leverage, and that is the only case where the
  // help-tip ("multiplies gains and losses equally") earns its place.
  // Strict inequality both ways, so exact equality takes the short form —
  // there is no difference to attribute.
  //
  // Judged on the ROUNDED figures because both render via toFixed(1): a raw
  // 6.04 against 6.0 growth prints "6.0% ... 6.0% - the difference is
  // leverage", claiming a difference the reader cannot see. Same discipline
  // as the 1.05 multiple threshold above; revisit both if that precision
  // changes. The reverse (return just below growth, both printing alike) is
  // harmless — the short form makes no claim.
  const shownGrowth = Number(assetGrowthPct.toFixed(1));
  const shownReturn = Number(cashReturnPct.toFixed(1));
  // At the -100% floor, never claim leverage: annualisedReturn is clamped
  // there (issue #13), so a multiple stated beside a clamped figure invites
  // arithmetic that cannot reconcile. Tested on the displayed figure, since
  // anything printing as "100.0%" reads to the reader as the floor.
  const atFloor = shownReturn <= -100;
  return {
    show: true,
    assetGrowthPct,
    cashReturnPct,
    leverageMultiple,
    // Three arms, not two. Zero growth is its own case: leverage multiplies
    // growth, and any multiple of zero is zero, so at 0% nothing in the gap
    // is leverage — it is rent, principal repayment and costs. A two-arm
    // `>= 0` also swallows signed zero (Number((-0.04).toFixed(1)) is -0,
    // and -0 >= 0 is true), silently routing small negative growth through
    // the upward branch. `shownGrowth === 0` is true for both +0 and -0.
    leverageExplainsGap: !atFloor && (
      shownGrowth === 0 ? false
        : shownGrowth > 0 ? shownReturn > shownGrowth
          : shownReturn < shownGrowth),
  };
}

// ── 2027 reform impact (UI spec §3a v3.1, issue #17) ─────────────────────
// The user's own modelled sale priced under both rulebooks: identical sale
// date, growth and holding costs, only the tax law differs.
//
// Measures TOTAL TAX over the hold, not CGT alone. UI spec §3a originally
// specified the CGT-only regime delta; measured on the shipped build that
// delta is NEGATIVE at 5 years (-$12,057) and positive at 15 (+$67,703) on
// the same property, because the quarantine pool offsets a still-small gain
// by more than the lost 50% discount costs. It only reads as a saving
// because the foregone negative-gearing refunds sit outside the number —
// the same failure §4 documents for the pool shown alone. Netting the
// refunds back in gives the correct sign at every period.
//
// Deliberately NOT a net-outcome comparison: the caller's cumulative cash
// flow is pre-tax on both sides and has never counted refunds, so there is
// no shipped figure a "net outcome" row could agree with.
function calcReformImpact({ saleArgs, quarantineRows = [], years }) {
  // Read the rate from saleArgs rather than taking it as a second parameter:
  // calcReformSale reads it from there for the new-rules side, and two
  // sources could disagree, attributing a rate difference to the reform.
  const marginalRate = saleArgs.marginalRate;
  const newOutcome = calcReformSale(saleArgs);

  // Old-rules side: 50% discount on the whole gain, no pool, and the full
  // pre+post Div 43 sum reducing a single cost base (there is no era split
  // under the old law) — matching calcReformSale's own OLD branch.
  // Reuse the figure calcReformSale already resolved rather than repeating
  // its 0.03 default here — a second copy could drift and would price the
  // two rulebooks with different selling costs, silently.
  const sellingCosts = newOutcome.salesCosts;
  const oldDetail = calcOldRegimeCGT({
    salePrice: saleArgs.salePrice,
    sellingCosts,
    acquisitionCosts: saleArgs.acquisitionCosts,
    div43Claimed: (saleArgs.div43Claimed || 0) + (saleArgs.div43ClaimedPost || 0),
    capitalLosses: saleArgs.capitalLosses || 0,
    quarantinePool: 0,
    marginalRate,
    heldOver12Months: yearFrac(saleArgs.contractDate, saleArgs.saleDate) >= 1,
    // Must match the discount calcReformSale would apply on its Option A
    // path — Option A IS the old-law calculation, so a mismatch would show
    // a saving where the two rulebooks are in fact identical.
    discountPct: saleArgs.dwellingType === 'affordableHousing' ? 0.6 : 0.5,
  });

  // Refunds along the way. Quarantine applies only to income years starting
  // on/after 1 July 2027, so pre-boundary loss years are deductible under
  // BOTH rulebooks and cancel out of the delta — but they are still shown,
  // so the new-rules refund column is not falsely zero.
  let deductibleRefunds = 0;
  let quarantinedRefunds = 0;
  let newProfitTax = 0;
  let oldProfitTax = 0;
  for (let i = 0; i < years && i < quarantineRows.length; i++) {
    const row = quarantineRows[i];
    if (row.quarantined > 0) {
      quarantinedRefunds += row.quarantined * marginalRate;
    } else {
      // buildQuarantineSchedule already applied the era test (which includes
      // the ngRegime half, not just the date) and computed the refund. Using
      // its figure keeps one source of truth for the rule; re-deriving it
      // here dropped every post-boundary loss year for properties whose NG
      // is never quarantined.
      deductibleRefunds += row.refund || 0;
    }
    // Tax on rental profits, which the two rulebooks charge differently.
    // buildQuarantineSchedule already nets the pool off the new-rules figure
    // (taxOnProfit = (netResult - absorbed) * rate). The old rules have no
    // pool, so every profitable year is taxed in full.
    newProfitTax += row.taxOnProfit || 0;
    if (row.netResult > 0) oldProfitTax += row.netResult * marginalRate;
  }
  const newRefunds = deductibleRefunds;
  const oldRefunds = deductibleRefunds + quarantinedRefunds;

  // Tax on rental profits. Under the new rules the pool absorbs profitable
  // years before they are taxed; under the old rules there is no pool and the
  // profit is taxed in full. Omitting both terms overstated the reform's cost
  // by $20,708 at 15 years on the default property (21%). This is recovery
  // channel A in UI spec §4, which rules that an honest module shows it.
  const newTotalTax = newOutcome.cgt - newRefunds + newProfitTax;
  const oldTotalTax = oldDetail.tax - oldRefunds + oldProfitTax;
  const delta = newTotalTax - oldTotalTax;

  // The dual-era split, for the new-rules column only — the old law has no
  // era split. BEST_OF Option A IS the old-law calculation, so it has no
  // split either; only a winning Option B carries one.
  let split = null;
  if (newOutcome.regime === 'DUAL_ERA') {
    split = { taxOnPre: newOutcome.detail.taxOnPre, taxOnPost: newOutcome.detail.taxOnPost };
  } else if (newOutcome.regime === 'BEST_OF' && newOutcome.detail.winner === 'B') {
    split = {
      taxOnPre: newOutcome.detail.optionB.taxOnPre,
      taxOnPost: newOutcome.detail.optionB.taxOnPost,
    };
  }

  // poolUsed / strandedPool sit at different depths per regime: directly on
  // detail for DUAL_ERA and OLD, but under the winning option for BEST_OF.
  // Resolve here so callers never have to branch on the regime.
  const newDetail = newOutcome.regime === 'BEST_OF'
    ? (newOutcome.detail.winner === 'A' ? newOutcome.detail.optionA : newOutcome.detail.optionB)
    : newOutcome.detail;

  return {
    // Sub-dollar deltas are suppressed on the arithmetic, never on
    // dwellingType — the rule follows the numbers so it stays correct if the
    // winning CGT option ever changes. New builds land at exactly 0.
    show: Math.abs(delta) >= 1,
    delta,
    oldCGT: oldDetail.tax,
    newCGT: newOutcome.cgt,
    oldRefunds,
    newRefunds,
    oldProfitTax,
    newProfitTax,
    oldTotalTax,
    newTotalTax,
    split,
    pooledAtSale: saleArgs.quarantinePool || 0,
    poolUsedAtSale: newDetail.poolUsed || 0,
    strandedPool: newDetail.strandedPool || 0,
  };
}

// ── Marginal tax rate options (#27) ─────────────────────────────────────
// Option values of #marginalTaxRateSelect in index.html (checked by smoke check 20).
const TAX_RATE_OPTIONS = ['0', '0.15', '0.30', '0.37', '0.45', '0.47'];
// Provenance of those options and their income ranges. Smoke check 20 fails
// after validTo on purpose (same mechanism as check 10): the bottom rate is
// legislated to fall to 14% from 1 July 2027, so the select, its ranges and
// LEGACY_TAX_RATES must be refreshed from the ATO then.
const TAX_RATE_SCHEDULE = {
  year: '2026-27',
  source: 'ato.gov.au "Tax rates – Australian resident", last updated 13 August 2026',
  validTo: '2027-06-30',
};
// Pre-2024 rates that no longer exist, mapped to their current-schedule successors.
const LEGACY_TAX_RATES = { '0.19': '0.15', '0.325': '0.30' };
// Saved state (localStorage, #s= share links, imported JSON) written before the
// #27 fix holds 0.19 / 0.325. Without migration the select shows blank while the
// hidden per-property field keeps feeding the stale rate into calculations.
function normaliseTaxRate(v) {
  const key = String(v);
  return Object.prototype.hasOwnProperty.call(LEGACY_TAX_RATES, key) ? LEGACY_TAX_RATES[key] : v;
}

// ── Node export guard ────────────────────────────────────────────────────
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    stateDefaults, BUILDING_PEST, LOAN_ESTABLISHMENT,
    formatCurrency, calcStampDuty, calcDepreciation, legacySaleOutcome,
    BUDGET_NIGHT_ISO, BOUNDARY_ISO, DEEMED_DATE_ISO,
    daysBetween, yearFrac, cpiFactor, fyStartYear, addYearsISO,
    routeRegimes,
    applyOffsets, calcOldRegimeCGT, interpolateDeemedValue,
    calcDualEraCGT, calcTimeApportionedCGT,
    buildQuarantineSchedule, quarantinePoolAtYear, proRateAnnualResults,
    calcNewBuildOptimizer, calcReformSale,
    runSaleScenario, compareSaleTiming,
    annualizedReturn, irrFromCashflows, calcEquityReturns,
    calcBenchmark, BENCHMARK_PRESETS, calcBenchmarkLine,
    calcLeverageLine, calcReformImpact,
    DISCLAIMERS,
    TAX_RATE_OPTIONS, TAX_RATE_SCHEDULE, LEGACY_TAX_RATES, normaliseTaxRate,
  };
}
