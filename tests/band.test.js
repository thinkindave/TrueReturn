// tests/band.test.js
// Unit tests for the pure presentation helpers in band.js.
// Run with: node tests/band.test.js  (from the repository root)

const { assert, test, approxEqual, summary } = require('./harness.js');
const { bandPillText, bandBreakEvenSubline, bandGrowthSubline, bandCardState,
        bandWeeklyTint, bandBarWidths, bandAbbrev, bandChartModel, bandWeeklySubline,
        bandSharesHeading, bandBenchRowName, bandLeverageLine, bandBenchCaveat, propertySummaryText } = require('../band.js');

console.log('\nbandPillText');

test('builds the pill for the example inputs', () => {
  assert.strictEqual(
    bandPillText({ name: 'Example', purchasePrice: 650000, weeklyRent: 550, state: 'QLD' }),
    'Example · $650,000 · $550/wk rent · QLD');
});

test('falls back to "Property" when the name is blank', () => {
  assert.strictEqual(
    bandPillText({ name: '', purchasePrice: 650000, weeklyRent: 550, state: 'QLD' }),
    'Property · $650,000 · $550/wk rent · QLD');
});

console.log('\nbandBreakEvenSubline / bandGrowthSubline');

test('break-even subline for year 2', () => {
  assert.strictEqual(bandBreakEvenSubline(2, 'Year 2'), 'break-even on paper in year 2');
});

test('break-even subline for null lower-cases the text', () => {
  assert.strictEqual(bandBreakEvenSubline(null, 'Not within 30 yrs'),
    'break-even on paper: not within 30 yrs');
});

test('growth subline', () => {
  assert.strictEqual(bandGrowthSubline('6.0%'), 'if growth averages 6.0% a year');
});

console.log('\nbandCardState / bandWeeklyTint');

test('card state is empty for "" and "-", value otherwise', () => {
  assert.strictEqual(bandCardState(''), 'empty');
  assert.strictEqual(bandCardState('-'), 'empty');
  assert.strictEqual(bandCardState('$405'), 'value');
});

test('weekly tint is mint for a leading +', () => {
  assert.strictEqual(bandWeeklyTint('+$23/wk'), 'mint');
});

test('weekly tint is peach otherwise', () => {
  assert.strictEqual(bandWeeklyTint('$405/wk'), 'peach');
});

test('weekly tint is neutral when empty', () => {
  assert.strictEqual(bandWeeklyTint('-'), 'neutral');
  assert.strictEqual(bandWeeklyTint(''), 'neutral');
});

console.log('\nbandBarWidths');

test('property larger gets 100, benchmark scaled', () => {
  const w = bandBarWidths(11.3, 7.0);
  assert.strictEqual(w.property, 100);
  approxEqual(w.benchmark, 7.0 / 11.3 * 100);
});

test('benchmark larger gets 100, property scaled', () => {
  const w = bandBarWidths(5, 8);
  approxEqual(w.property, 62.5);
  assert.strictEqual(w.benchmark, 100);
});

test('zero or non-finite input gives that bar 0', () => {
  assert.strictEqual(bandBarWidths(0, 7).property, 0);
  assert.strictEqual(bandBarWidths(NaN, 7).property, 0);
});

test('both non-positive gives {0, 0}', () => {
  assert.deepStrictEqual(bandBarWidths(-2, -1), { property: 0, benchmark: 0 });
});

console.log('\nbandAbbrev');

test('abbreviates thousands, negatives, small values and millions', () => {
  assert.strictEqual(bandAbbrev(613119), '$613k');
  assert.strictEqual(bandAbbrev(-23000), '-$23k');
  assert.strictEqual(bandAbbrev(950), '$950');
  assert.strictEqual(bandAbbrev(1250000), '$1.25m');
});

console.log('\nbandChartModel');

const series16 = [];
for (let i = 0; i <= 15; i++) series16.push(i <= 10 ? i * 1000 - 5000 : null);

test('points are the non-null entries; lastYear and title follow', () => {
  const m = bandChartModel(series16, 2, 5);
  assert.strictEqual(m.points.length, 11);
  assert.deepStrictEqual(m.points[3], { year: 3, value: -2000 });
  assert.strictEqual(m.lastYear, 10);
  assert.strictEqual(m.title, 'Total profit over 10 years');
});

test('cfPositive is null for 0 and beyond lastYear, the year otherwise', () => {
  assert.strictEqual(bandChartModel(series16, null, 0).cfPositive, null);
  assert.strictEqual(bandChartModel(series16, null, 12).cfPositive, null);
  assert.strictEqual(bandChartModel(series16, null, 5).cfPositive, 5);
});

test('breakEven is the year in range, null for null', () => {
  assert.strictEqual(bandChartModel(series16, 2, null).breakEven, 2);
  assert.strictEqual(bandChartModel(series16, null, null).breakEven, null);
});

test('an empty series gives the default model', () => {
  assert.deepStrictEqual(bandChartModel([], 2, 5),
    { points: [], lastYear: 0, title: 'Total profit over 15 years', breakEven: null, cfPositive: null });
});

console.log('\nbandWeeklySubline');

test('weekly subline names the snapshot year', () => {
  assert.strictEqual(bandWeeklySubline(1), 'after rent, year 1');
  assert.strictEqual(bandWeeklySubline(8), 'after rent, year 8');
});

console.log('\nshares-panel copy');

test('heading uses the benchmark short label', () => {
  assert.strictEqual(bandSharesHeading('VAS'), 'Versus VAS, 15 years');
});

test('benchmark row name has no hard-coded "shares"', () => {
  assert.strictEqual(bandBenchRowName('HISA'), 'HISA, after tax');
});

test('leverage line uses the short label', () => {
  assert.strictEqual(bandLeverageLine('4.2×', 'VAS'),
    'Leverage of about 4.2×. VAS carries none of the holding costs.');
});

test('caveat includes the as-at label when present', () => {
  assert.strictEqual(bandBenchCaveat('VAS', 'Dec 2025'),
    'VAS returns are historical figures as at Dec 2025, before tax — not a forecast.');
});

test('caveat omits the as-at clause when the label is empty or missing', () => {
  assert.strictEqual(bandBenchCaveat('HISA', ''),
    'HISA returns are historical, before tax — not a forecast.');
  assert.strictEqual(bandBenchCaveat('HISA'),
    'HISA returns are historical, before tax — not a forecast.');
});

console.log('\nbandAbbrev rounding');

test('999,600 rounds up to $1.00m, not $1000k', () => {
  assert.strictEqual(bandAbbrev(999600), '$1.00m');
  assert.strictEqual(bandAbbrev(-999600), '-$1.00m');
});


console.log('\npropertySummaryText');

const PST_BASE = { depositPct: '20', loanType: 'PI', loanTerm: '30', interestRate: '6.72',
  state: 'QLD', managementFee: '8', expectedGrowth: '6', ageLabel: 'Established, 10–20 years' };
const pst = over => propertySummaryText(Object.assign({}, PST_BASE, over));

test('example inputs', () => {
  assert.strictEqual(pst({}),
    '20% deposit · P&I over 30 yrs at 6.72% · QLD · 8% management · 6% growth · Established, 10–20 years');
});

test('interest only has no term', () => {
  const t = pst({ loanType: 'IO', loanTerm: '30', interestRate: '6.5', state: 'NSW' });
  assert.ok(t.includes('Interest only at 6.5%'));
  assert.ok(!t.includes('yrs'));
});

test('numbers are shown as typed', () => {
  assert.ok(pst({ interestRate: '6.50' }).includes('at 6.50%'));
});

test('blank values drop their clause', () => {
  const t = pst({ depositPct: '', managementFee: ' ' });
  assert.ok(t.startsWith('P&I over'));
  assert.ok(!t.includes('% deposit'));
  assert.ok(!t.includes('% management'));
});

test('blank rate drops the loan clause', () => {
  const t = pst({ interestRate: '' });
  assert.ok(!t.includes('P&I'));
  assert.ok(!t.includes('Interest only'));
});

test('PI with blank term', () => {
  assert.ok(pst({ loanTerm: '' }).includes('P&I at 6.72%'));
});

test('all blank gives empty string', () => {
  assert.strictEqual(propertySummaryText({ depositPct: '', loanType: 'PI', loanTerm: '', interestRate: '',
    state: '', managementFee: '', expectedGrowth: '', ageLabel: '' }), '');
});

summary();
