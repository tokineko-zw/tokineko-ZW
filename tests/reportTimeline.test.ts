import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { computeDualChart, type BirthInput } from '../src/lib/astroEngine';
import { buildMasterDossier } from '../src/lib/masterReportEngine';
import { I18N } from '../src/lib/i18n';
import { getTenGod } from '../src/lib/baziProCalc';
import { MasterPaywallCard } from '../src/components/MasterPaywallCard';

const base: BirthInput = { name: 'Demo', date: '1995-08-16', gender: 'female',
  calendar: 'solar', regionId: 'tw', city: '台北市', hour: 14, minute: 32 };

for (const lang of ['zh-CN','zh-TW','ja-JP'] as const) {
  test(lang + ' monthly report agrees with the professional chart and crosses January exactly once', () => {
    const chart = computeDualChart(base, lang);
    const report = buildMasterDossier(chart, lang);
    const years = report.chapter6And7.years;
    const months = years.flatMap(y => y.months);
    assert.equal(months.length, 36);
    for (const [i, m] of months.entries()) {
      assert.ok(m.endsAt > m.startsAt);
      if (i > 0) assert.equal(months[i-1].endsAt, m.startsAt);
      assert.match(m.basis, /^(基础分|基礎分|基準) 64 ·/);
      assert.ok(m.score >= 40 && m.score <= 94);
      assert.equal(m.tenGod, getTenGod(chart.bazi.dayMaster, m.ganZhi[0], lang));
    }
    for (const y of years) {
      const dy = chart.bazi.daYun.find(d => d.startYear <= y.year && d.endYear >= y.year)!;
      const ln = dy.liuNian.find(l => l.year === y.year)!;
      assert.ok(y.fortuneDeep.includes(dy.ganZhi));
      assert.deepEqual(y.months.map(m => m.ganZhi), ln.liuYue.map(m => m.ganZhi));
      assert.ok(y.months[0].startsAt.startsWith(y.year + '-02'));
      assert.ok(y.months[11].startsAt.startsWith((y.year + 1) + '-01'));
      assert.equal(y.peakMonths.length, y.months.filter(m => m.score >= 80).length);
      assert.equal(y.cautionMonths.length, y.months.filter(m => m.score < 55).length);
      assert.ok(new Set(y.months.map(m => m.focus)).size >= 10);
    }
  });
}

test('changing the order of years does not change any yearly score', () => {
  const chart = computeDualChart(base, 'zh-CN');
  const before = buildMasterDossier(chart, 'zh-CN').chapter6And7.years;
  const [a, b, c] = chart.forecasts;
  const after = buildMasterDossier({...chart, forecasts: [b, c, a]}, 'zh-CN').chapter6And7.years;
  for (const yr of before) assert.deepEqual(after.find(y => y.year === yr.year)?.scores, yr.scores);
});

test('reports before the first or after the last decade never present the first one as current', () => {
  const chart = computeDualChart(base, 'zh-CN');
  const normal = buildMasterDossier(chart, 'zh-CN');
  const year = chart.forecasts[0].year;
  for (const past of [true,false]) {
    const daYun = chart.bazi.daYun.filter(d => past ? d.endYear < year : d.startYear > year);
    const result = buildMasterDossier({...chart,bazi:{...chart.bazi,daYun}},'zh-CN');
    assert.ok(result.chapter5.decades.every(d => !d.isCurrent));
    assert.match(result.chapter5.macroSummary, past ? /超出/ : /尚未起运/);
    assert.deepEqual(result.chapter6And7.years.map(y => y.months), normal.chapter6And7.years.map(y => y.months));
  }
});

test('full print view includes 36 months even in single-year mode, locked view excludes them', () => {
  const chart = computeDualChart(base, 'zh-CN');
  const render = (unlocked: boolean) => renderToStaticMarkup(createElement(MasterPaywallCard, {
    chart, lang: 'zh-CN', t: I18N['zh-CN'], unlocked, onOpenConcierge() {},
  }));
  const full = render(true);
  const locked = render(false);
  const months = buildMasterDossier(chart, 'zh-CN').chapter6And7.years.flatMap(y => y.months);
  for (const month of months) {
    assert.ok(full.includes(month.startsAt) && full.includes(month.endsAt));
    assert.ok(!locked.includes(month.startsAt));
  }
  assert.equal(full.match(/hidden print:block/g)?.length, 4);
});
