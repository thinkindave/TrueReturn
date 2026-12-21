// tests/band.test.js
// Unit tests for the pure presentation helpers in band.js.
// Run with: node tests/band.test.js  (from the repository root)

const { assert, test, approxEqual, summary } = require('./harness.js');
const { bandPillText, bandBreakEvenSubline, bandGrowthSubline, bandCardState,
        bandWeeklyTint, bandBarWidths, bandAbbrev, bandChartModel, bandWeeklySubline,
        bandSharesHeading, bandBenchRowName, bandLeverageLine, bandBenchCaveat, propertySummaryText,
        bandBreakEvenLabel, bandEndFigure, bandCashFlowLabel } = require('../band.js');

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

console.log('\nbandBreakEvenLabel');

// Pixel geometry: y grows downwards, so "above" is a smaller y.
const BEL_AREA = { left: 100, right: 800, top: 100, bottom: 400 };
const bel = over => bandBreakEvenLabel(Object.assign({
  x: 290, y: 350, w: 130, h: 14, area: BEL_AREA, lineX: 380, avoid: [],
  curve: [{ x: 150, y: 380 }, { x: 290, y: 350 }, { x: 380, y: 320 }, { x: 800, y: 150 }],
}, over));
// Highest point of the curve (smallest y) across the label's width.
const belCurveTop = (curve, b) => {
  let top = Infinity;
  for (let i = 1; i < curve.length; i++) {
    const p = curve[i - 1], q = curve[i];
    for (let x = Math.max(p.x, b.x0); x <= Math.min(q.x, b.x1); x++) {
      top = Math.min(top, p.y + (q.y - p.y) * (x - p.x) / (q.x - p.x));
    }
  }
  return top;
};

test('sits above the marker and the curve on a rising line', () => {
  const b = bel({});
  assert.ok(b.y1 < 350 - 9, 'clears the marker');
  assert.ok(b.y1 < belCurveTop([{ x: 150, y: 380 }, { x: 290, y: 350 }, { x: 380, y: 320 }], b) - 3, 'clears the curve');
  assert.ok(b.x1 < 380, 'left of the dashed line');
});

test('break-even at the left edge still clears a rising curve', () => {
  const curve = [{ x: 150, y: 380 }, { x: 300, y: 300 }, { x: 800, y: 150 }];
  const b = bel({ x: 150, y: 380, lineX: null, curve });
  assert.ok(b.x0 >= BEL_AREA.left);
  assert.ok(b.y1 < belCurveTop(curve, b) - 3);
});

test('dashed line at the marker: label stays to one side of it', () => {
  const b = bel({ lineX: 290 });
  assert.ok(b.x1 < 290 || b.x0 > 290);
  assert.ok(b.y1 < 350);
});

test('avoids the other labels', () => {
  const other = { x0: 150, x1: 300, y0: 315, y1: 345 };
  const b = bel({ avoid: [other] });
  assert.ok(b.x1 <= other.x0 || b.x0 >= other.x1 || b.y1 <= other.y0 || b.y0 >= other.y1);
});

// Highest and lowest the curve gets across the label must both miss its box.
const belClearsCurve = (curve, b) => {
  for (let i = 1; i < curve.length; i++) {
    const p = curve[i - 1], q = curve[i];
    for (let x = Math.ceil(Math.max(p.x, b.x0)); x <= Math.min(q.x, b.x1); x++) {
      const y = p.y + (q.y - p.y) * (x - p.x) / (q.x - p.x);
      if (y > b.y0 - 3 && y < b.y1 + 3) return false;
    }
  }
  return true;
};

test('break-even in the last year sits above the curve, beside the end figure', () => {
  const curve = [{ x: 150, y: 380 }, { x: 600, y: 230 }, { x: 800, y: 130 }];
  const end = { x0: 740, x1: 806, y0: 91, y1: 117 };
  const b = bel({ x: 800, y: 130, lineX: null, curve, avoid: [end] });
  assert.ok(belClearsCurve(curve, b), 'clears the curve');
  assert.ok(b.y1 < 130 && b.x1 <= end.x0, 'above, left of the end figure');
  assert.ok(b.y0 >= BEL_AREA.top);
});

test('no room above: drops below without touching the curve or other labels', () => {
  const curve = [{ x: 150, y: 110 }, { x: 800, y: 105 }];
  const other = { x0: 380, x1: 480, y0: 110, y1: 140 };
  const b = bel({ x: 400, y: 108, lineX: null, curve, avoid: [other] });
  assert.ok(b.y0 >= BEL_AREA.top && b.y1 <= BEL_AREA.bottom);
  assert.ok(belClearsCurve(curve, b));
  assert.ok(b.x1 <= other.x0 || b.x0 >= other.x1 || b.y0 >= other.y1);
});

test('crosses the dashed line rather than drifting far from the marker', () => {
  // Phone-width chart: no room between the axis and a dashed line close by.
  const b = bel({ x: 145, y: 380, w: 100, h: 12, lineX: 175,
    area: { left: 120, right: 330, top: 100, bottom: 400 },
    curve: [{ x: 130, y: 390 }, { x: 145, y: 380 }, { x: 175, y: 360 }, { x: 220, y: 325 }, { x: 330, y: 110 }] });
  assert.ok(380 - b.y1 < 90, 'stays near the marker');
  assert.ok(b.y1 < 380 - 9, 'still above it');
});

console.log('\nbandEndFigure / bandCashFlowLabel');

const RISING = [{ x: 150, y: 380 }, { x: 600, y: 230 }, { x: 800, y: 130 }];
const endFig = (curve, over) => bandEndFigure(Object.assign({
  x: 800, y: curve[curve.length - 1].y, w: 60, h: 26, area: BEL_AREA, curve }, over));
const cfl = over => bandCashFlowLabel(Object.assign({ lineX: 600, w: 150, h: 17, area: BEL_AREA,
  minY: 66, maxX: 820, end: endFig(RISING), curve: RISING }, over));
const apart = (a, b) => a.x1 <= b.x0 || a.x0 >= b.x1 || a.y1 <= b.y0 || a.y0 >= b.y1;

test('end figure sits above the dot on a rising curve', () => {
  const b = endFig(RISING);
  assert.strictEqual(b.y1, 130 - 13);
  assert.strictEqual(b.x1, 806);
});

test('end figure clears a falling curve', () => {
  const falling = [{ x: 150, y: 150 }, { x: 700, y: 200 }, { x: 800, y: 260 }];
  const b = endFig(falling);
  assert.ok(belClearsCurve(falling, b));
  assert.ok(b.y1 <= BEL_AREA.bottom);
});

test('end figure on a falling curve that ends at the bottom stays off the axis', () => {
  const falling = [{ x: 150, y: 150 }, { x: 700, y: 340 }, { x: 800, y: 385 }];
  const b = endFig(falling);
  assert.ok(belClearsCurve(falling, b));
  assert.ok(b.y1 <= BEL_AREA.bottom);
});

test('cash-flow label sits top left of its line when there is room', () => {
  const b = cfl({});
  assert.strictEqual(b.x1, 592);
  assert.strictEqual((b.y0 + b.y1) / 2, 112);
});

test('cash-flow label makes way for the end figure', () => {
  [800, 750, 700].forEach(lineX => {
    const b = cfl({ lineX });
    assert.ok(apart(b, endFig(RISING)), 'clear of the figure at ' + lineX);
    assert.ok(belClearsCurve(RISING, b), 'clear of the curve at ' + lineX);
    assert.ok(b.y0 >= 66 && b.y1 <= BEL_AREA.bottom, 'inside at ' + lineX);
  });
});

test('phone width: early line, label to its right, end figure left alone', () => {
  const area = { left: 50, right: 235, top: 40, bottom: 190 };
  const curve = [{ x: 50, y: 180 }, { x: 150, y: 125 }, { x: 235, y: 55 }];
  const end = bandEndFigure({ x: 235, y: 55, w: 42, h: 16, area, curve });
  const b = bandCashFlowLabel({ lineX: 120, w: 110, h: 12, area, minY: 6, maxX: 255, end, curve });
  assert.strictEqual(end.y1, 55 - 8);
  assert.ok(apart(b, end) && belClearsCurve(curve, b));
  assert.ok(b.x0 > 120 && b.x1 <= 255, 'right of its line, inside the canvas');
  assert.ok(b.y0 >= 6);
});

test('cash-flow label drops to the foot of its line when the top is taken', () => {
  const b = cfl({ lineX: 800, minY: 95 });
  assert.strictEqual(b.y1, BEL_AREA.bottom - 4);
  assert.ok(belClearsCurve(RISING, b));
});

summary();
