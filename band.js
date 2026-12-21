// band.js
// Pure presentation helpers for the summary band. No DOM access.
// Loaded by index.html as a classic script after engine.js (which supplies the
// global formatCurrency) and require()d by tests/band.test.js.

function _bandFmt(n) {
  return (typeof formatCurrency === 'function')
    ? formatCurrency(n)
    : require('./engine.js').formatCurrency(n);
}

function bandPillText(p) {
  const name = (p.name && String(p.name).trim()) || 'Property';
  return name + ' · ' + _bandFmt(p.purchasePrice) + ' · ' + _bandFmt(p.weeklyRent) +
    '/wk rent · ' + p.state;
}

function bandBreakEvenSubline(breakEvenYear, breakEvenText) {
  if (breakEvenYear === null || breakEvenYear === undefined) {
    const t = String(breakEvenText || '');
    return 'break-even on paper: ' + t.charAt(0).toLowerCase() + t.slice(1);
  }
  return 'break-even on paper in year ' + breakEvenYear;
}

function bandGrowthSubline(growthPctText) {
  return 'if growth averages ' + growthPctText + ' a year';
}

function bandWeeklySubline(year) {
  return 'after rent, year ' + year;
}

function bandSharesHeading(shortLabel) {
  return 'Versus ' + shortLabel + ', 15 years';
}

function bandBenchRowName(shortLabel) {
  return shortLabel + ', after tax';
}

function bandLeverageLine(multText, shortLabel) {
  return 'Leverage of about ' + multText + '. ' + shortLabel + ' carries none of the holding costs.';
}

function bandBenchCaveat(shortLabel, asAtLabel) {
  return asAtLabel
    ? shortLabel + ' returns are historical figures as at ' + asAtLabel + ', before tax — not a forecast.'
    : shortLabel + ' returns are historical, before tax — not a forecast.';
}

function bandCardState(sourceText) {
  return (sourceText === '' || sourceText === '-') ? 'empty' : 'value';
}

function bandWeeklyTint(weeklyText) {
  if (weeklyText === '' || weeklyText === '-') return 'neutral';
  return String(weeklyText).charAt(0) === '+' ? 'mint' : 'peach';
}

function bandBarWidths(propertyPct, benchmarkPct) {
  const ok = v => Number.isFinite(v) && v > 0;
  const p = ok(propertyPct) ? propertyPct : 0;
  const b = ok(benchmarkPct) ? benchmarkPct : 0;
  const max = Math.max(p, b);
  if (max <= 0) return { property: 0, benchmark: 0 };
  return { property: p / max * 100, benchmark: b / max * 100 };
}

function bandAbbrev(value) {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs < 1000) return _bandFmt(value);
  const k = Math.round(abs / 1000);
  if (k < 1000) return sign + '$' + k + 'k';
  return sign + '$' + (abs / 1000000).toFixed(2) + 'm';
}

function bandChartModel(series, breakEvenYear, cashFlowPositiveYear) {
  const points = [];
  (series || []).forEach((v, i) => {
    if (v !== null && v !== undefined) points.push({ year: i, value: v });
  });
  const lastYear = points.length ? points[points.length - 1].year : 0;
  const title = 'Total profit over ' + (points.length ? lastYear : 15) + ' years';
  const be = (typeof breakEvenYear === 'number' && breakEvenYear >= 0 && breakEvenYear <= lastYear)
    ? breakEvenYear : null;
  const cf = (typeof cashFlowPositiveYear === 'number' && cashFlowPositiveYear >= 1 &&
              cashFlowPositiveYear <= lastYear) ? cashFlowPositiveYear : null;
  return { points, lastYear, title, breakEven: be, cfPositive: cf };
}

// The band chart's labels are placed as pixel boxes { x0, x1, y0, y1 }, y down.
// 3px of margin leaves room for the outline drawn round the break-even label.
function _bandBoxesOverlap(p, q) {
  return p.x0 < q.x1 + 3 && q.x0 < p.x1 + 3 && p.y0 < q.y1 + 3 && q.y0 < p.y1 + 3;
}

// Highest and lowest pixel of the curve between x0 and x1.
function _bandCurveRange(curve, x0, x1) {
  let top = Infinity, bottom = -Infinity;
  for (let i = 1; i < curve.length; i++) {
    const p = curve[i - 1], q = curve[i];
    const a = Math.max(p.x, x0), b = Math.min(q.x, x1);
    if (a > b || q.x === p.x) continue;
    const at = px => p.y + (q.y - p.y) * (px - p.x) / (q.x - p.x);
    top = Math.min(top, at(a), at(b));
    bottom = Math.max(bottom, at(a), at(b));
  }
  return { top, bottom };
}

// The end figure sits above its dot. Where the curve falls to the dot it goes
// below instead, or above the curve if below would run into the axis.
function bandEndFigure({ x, y, w, h, area, curve }) {
  const at = y0 => ({ x0: x + 6 - w, x1: x + 6, y0, y1: y0 + h });
  const above = at(y - h * 1.5);
  const top = _bandCurveRange(curve, above.x0, above.x1).top;
  if (top - 6 >= above.y1) return above;
  const below = at(y + h / 2);
  return below.y1 <= area.bottom ? below : at(top - 6 - h);
}

// The cash-flow label sits beside its dashed line at the top of the plot. If
// that would touch the end figure or the curve it moves above the figure (as
// high as minY), then to the foot of the line. It may run right as far as maxX.
function bandCashFlowLabel({ lineX, w, h, area, minY, maxX, end, curve }) {
  const xs = [lineX - 8 - w, lineX + 8].filter(x0 => x0 >= area.left && x0 + w <= maxX);
  if (!xs.length) xs.push(Math.max(area.left, maxX - w));
  const boxes = [];
  [area.top + 12 - h / 2, end.y0 - 4 - h, area.bottom - 4 - h].forEach(y0 =>
    xs.forEach(x0 => boxes.push({ x0, x1: x0 + w, y0, y1: y0 + h })));
  const clear = b => {
    const c = _bandCurveRange(curve, b.x0 - 4, b.x1 + 4);
    return b.y0 >= minY && !_bandBoxesOverlap(b, end) && (b.y1 + 4 <= c.top || b.y0 - 4 >= c.bottom);
  };
  return boxes.find(clear) || boxes[0];
}

// Where the break-even label goes on the band chart, as a pixel box. It sits
// above the curve, as near the marker as it can, clear of the boxes in avoid,
// and drops below the curve only if there is no room above. It crosses the
// dashed line at lineX (null if none) only when staying clear would push it
// CROSS_COST px further from the marker.
function bandBreakEvenLabel({ x, y, w, h, area, curve, lineX, avoid }) {
  const GAP = 7, MARKER = 14, CROSS_COST = 60;
  const hasLine = lineX !== null && lineX !== undefined;
  const starts = [x + 6 - w, x - w / 2, x - 6]
    .concat(hasLine ? [lineX - 8 - w, lineX + 8] : [])
    .concat(...avoid.map(o => [o.x0 - 8 - w, o.x1 + 8]))
    .map(s => Math.max(area.left, Math.min(area.right - w, s)));
  const above = x0 => {
    const y1 = Math.min(_bandCurveRange(curve, x0 - 4, x0 + w + 4).top - GAP, y - MARKER);
    return { x0, x1: x0 + w, y0: y1 - h, y1 };
  };
  const below = x0 => {
    const y0 = Math.max(_bandCurveRange(curve, x0 - 4, x0 + w + 4).bottom + GAP, y + MARKER);
    return { x0, x1: x0 + w, y0, y1: y0 + h };
  };
  const clear = b => b.y0 >= area.top && b.y1 <= area.bottom &&
    !avoid.some(o => _bandBoxesOverlap(b, o));
  const crosses = b => hasLine && lineX > b.x0 - 4 && lineX < b.x1 + 4;
  const cost = b => Math.hypot(Math.max(b.x0 - x, x - b.x1, 0), Math.max(b.y0 - y, y - b.y1, 0)) +
    (crosses(b) ? CROSS_COST : 0);
  const nearest = boxes => boxes.filter(clear).sort((p, q) => cost(p) - cost(q))[0];
  return nearest(starts.map(above)) || nearest(starts.map(below)) || above(starts[0]);
}

function propertySummaryText(fields) {
  const f = fields || {};
  const v = k => (f[k] === null || f[k] === undefined) ? '' : String(f[k]).trim();
  const clauses = [];
  if (v('depositPct')) clauses.push(v('depositPct') + '% deposit');
  if (v('interestRate')) {
    if (f.loanType === 'IO') {
      clauses.push('Interest only at ' + v('interestRate') + '%');
    } else if (f.loanType === 'PI') {
      clauses.push(v('loanTerm')
        ? 'P&I over ' + v('loanTerm') + ' yrs at ' + v('interestRate') + '%'
        : 'P&I at ' + v('interestRate') + '%');
    }
  }
  if (v('state')) clauses.push(v('state'));
  if (v('managementFee')) clauses.push(v('managementFee') + '% management');
  if (v('expectedGrowth')) clauses.push(v('expectedGrowth') + '% growth');
  if (v('ageLabel')) clauses.push(v('ageLabel'));
  return clauses.join(' · ');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    bandPillText, bandBreakEvenSubline, bandGrowthSubline, bandCardState,
    bandWeeklyTint, bandBarWidths, bandAbbrev, bandChartModel, bandWeeklySubline,
    bandSharesHeading, bandBenchRowName, bandLeverageLine, bandBenchCaveat,
    propertySummaryText, bandBreakEvenLabel, bandEndFigure, bandCashFlowLabel,
  };
}
