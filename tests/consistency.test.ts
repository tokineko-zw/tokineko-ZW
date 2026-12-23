import assert from 'node:assert/strict';
import test from 'node:test';
import { computeCompatibility, computeDualChart, type BirthInput } from '../src/lib/astroEngine';
import { buildCompatDossier } from '../src/lib/compatReportEngine';
import { buildMasterDossier } from '../src/lib/masterReportEngine';
import { sanitizeBirthInput } from '../server/memberService';

const base: BirthInput = {
  name: 'A', gender: 'female', date: '1995-08-16', calendar: 'solar',
  hour: 14, minute: 32, regionId: 'tw', city: '台北市',
};
const resource = { wood: 'water', fire: 'wood', earth: 'fire', metal: 'earth', water: 'metal' } as const;
const sum = (values: Record<string, number>) => Object.values(values).reduce((a,b) => a+b, 0);
const pillars = (input: BirthInput) => computeDualChart(input, 'zh-TW').bazi.pillars.map(p => p.gan + p.zhi);

test('visible counts, hidden fire and weighted percentages agree across reports and member replay', () => {
  for (const lang of ['zh-TW', 'zh-CN', 'ja-JP'] as const) {
    const chart = computeDualChart(base, lang);
    const { bazi } = chart;
    assert.equal(bazi.elementCounts.fire, 0);
    assert.deepEqual(bazi.elementPercents, { wood: 42, fire: 3, earth: 11, metal: 28, water: 16 });
    assert.ok(chart.juniorReading.elementAndStars.includes(bazi.elementSummary));
    assert.ok(buildMasterDossier(chart, lang).chapter4.tcmOrganFocus.includes(bazi.elementSummary));
    const saved = sanitizeBirthInput(base);
    assert.ok(saved);
    const pair = computeCompatibility(saved as BirthInput, { ...base, name: 'B', hour: 23 }, 'friendship', lang);
    assert.deepEqual(pair.chartA.bazi.elementPercents, bazi.elementPercents);
    assert.ok('elementComplement' in pair);
    assert.equal(sum(pair.elementComplement), 100);
    for (const row of buildCompatDossier(pair, 'friendship', lang).chapter1.elementRows) {
      assert.equal(row.pctA, bazi.elementPercents[row.element]);
      assert.equal(row.pctB, pair.chartB.bazi.elementPercents[row.element]);
      assert.equal(row.combined, (row.pctA + row.pctB) / 2);
    }
  }
});

test('rounding preserves the strength groups and all five proportions across months and unknown hours', () => {
  for (let month = 1; month <= 12; month++) {
    for (const unknownTime of [true, false]) {
      const chart = computeDualChart({ ...base, date: '1995-' + String(month).padStart(2, '0') + '-16', unknownTime }, 'zh-TW');
      const { elementCounts, elementPercents: pct, strength, dayMasterElement: dm, dominantElement, lackingElement } = chart.bazi;
      assert.equal(sum(elementCounts), unknownTime ? 6 : 8);
      assert.equal(sum(pct), 100);
      assert.equal(pct[dm] + pct[resource[dm]], strength.samePartyPct);
      assert.equal(pct[dominantElement], Math.max(...Object.values(pct)));
      assert.equal(pct[lackingElement], Math.min(...Object.values(pct)));
      if (unknownTime) assert.match(chart.juniorReading.timingRhythm, /三柱/);
    }
  }
});

test('late Zi setting survives member normalization and the day changes only with forward rollover', () => {
  const late = { ...base, hour: 23 };
  const saved = sanitizeBirthInput({ ...late, lateZiRule: 'forward' });
  assert.ok(saved);
  assert.equal(pillars(late)[2], pillars(base)[2]);
  assert.equal(pillars(saved as BirthInput)[2], pillars({ ...base, date: '1995-08-17' })[2]);
  assert.notEqual(pillars(late)[2], pillars(saved as BirthInput)[2]);
});

test('year and month pillars change across the displayed beginning of spring in Taipei', () => {
  const before = { ...base, date: '2024-02-04', hour: 15 };
  const after = { ...before, hour: 17 };
  assert.deepEqual(pillars(before).slice(0, 3), ['癸卯','乙丑','戊戌']);
  assert.deepEqual(pillars(after).slice(0, 3), ['甲辰','丙寅','戊戌']);
  const jie = computeDualChart(before, 'zh-TW').bazi.solarTerms.nextJie;
  assert.match(jie, /^立春/);
  assert.equal(computeDualChart(after, 'zh-TW').bazi.solarTerms.prevJie, jie);
});

// Hong Kong Observatory Almanac 2024, Solar Terms (Hong Kong time, minute precision).
test('Li Chun at 16:27 UTC+8 changes both pillars at the same instant across zones', () => {
  for (const location of [
    { regionId: 'tw', city: '台北市', hour: 16 },
    { regionId: 'jp', city: '東京都（渋谷 / 新宿 / 港区）', hour: 17 },
  ]) {
    const at = { ...base, ...location, date: '2024-02-04' };
    const before = computeDualChart({ ...at, minute: 26 }, 'zh-TW');
    const after = computeDualChart({ ...at, minute: 28 }, 'zh-TW');
    assert.match(before.bazi.solarTerms.nextJie, /^立春 2024-02-04 16:27/);
    assert.equal(after.bazi.solarTerms.prevJie, before.bazi.solarTerms.nextJie);
    assert.deepEqual(before.bazi.pillars.slice(0,2).map(p => p.gan+p.zhi), ['癸卯','乙丑']);
    assert.deepEqual(after.bazi.pillars.slice(0,2).map(p => p.gan+p.zhi), ['甲辰','丙寅']);
  }
});

// Hong Kong Observatory Almanac 2025, July 25, leap sixth month day one.
test('leap month and solar inputs produce the same July 25 chart', () => {
  const leap: BirthInput = { ...base, calendar: 'lunar', date: '2025-06-01', isLeapMonth: true };
  const solar = { ...base, date: '2025-07-25' };
  assert.equal(pillars(solar)[2], '乙未');
  assert.deepEqual(pillars(leap), pillars(solar));
  assert.notDeepEqual(pillars({ ...leap, isLeapMonth: false }), pillars(solar));
});
