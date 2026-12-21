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
    propertySummaryText,
  };
}
