import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDualChart, type BirthInput } from '../src/lib/astroEngine';
import { getTenGod, STEMS } from '../src/lib/baziProCalc';
import { annualReading, monthReading, palaceReading, relationshipReading } from '../src/lib/chartReadings';
import { buildMasterDossier } from '../src/lib/masterReportEngine';

const base: BirthInput = { name: 'A', date: '1995-08-16', gender: 'female', regionId: 'tw',
  city: '台北市', calendar: 'solar', hour: 14, minute: 32 };

for (const lang of ['zh-TW', 'zh-CN', 'ja-JP'] as const) {
  test(lang + ' all ten relationships change the substance, not just the labels', () => {
    const rows = STEMS.map((day) => {
      const profile = monthReading(day, '丙', lang);
      const annual = annualReading(day, 2026, '丙午', lang);
      const question = relationshipReading(day, '巳', '丙', lang);
      const label = getTenGod(day, '丙', lang);
      assert.ok(profile.corePortrait.includes(label));
      assert.ok(annual.fortuneText.includes(label));
      assert.ok(question.relationshipDynamics.includes(label));
      return [profile.bottleneck, annual.careerText, annual.loveText, annual.adviceText, question.marriageAdvice];
    });
    rows[0].forEach((_, i) => assert.equal(new Set(rows.map(row => row[i])).size, 10));
  });

  test(lang + ' all major stars have distinct examples for work, money and relationships', () => {
    const names = lang === 'zh-CN'
      ? '紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军'
      : '紫微 天機 太陽 武曲 天同 廉貞 天府 太陰 貪狼 巨門 天相 天梁 七殺 破軍';
    for (const topic of ['work','money','relationship'] as const) {
      const examples = names.split(' ').map(name => {
        const line = palaceReading({ name: '夫妻', majorStars: [{ name }] }, topic, lang);
        assert.ok(line.includes(name));
        return line.split(' · ').at(-1);
      });
      assert.equal(new Set(examples).size, 14);
    }
  });

  test(lang + ' readings follow actual pillars and stars, including when a palace is empty', () => {
    const chart = computeDualChart(base, lang);
    const alternate = computeDualChart({ ...base, hour: 0 }, lang);
    const full = buildMasterDossier(chart, lang);
    const { pillars } = chart.bazi;
    assert.ok(chart.juniorReading.corePortrait.includes(pillars[1].tenGod));
    assert.ok(full.chapter3.relationshipDynamics.includes(pillars[2].hiddenStems[0].tenGod));
    assert.match(chart.juniorReading.loveRelations, /太[阳陽]/);
    assert.match(alternate.juniorReading.loveRelations, /天同.*太[阴陰]/);
    assert.match(alternate.juniorReading.careerWealth, /没有主星|沒有主星|主星がありません/);
    assert.deepEqual(chart.juniorReading, computeDualChart({ ...base, name: 'B' }, lang).juniorReading);
    assert.equal(new Set(chart.forecasts.map(f => f.careerText)).size, 3);
    for (const f of chart.forecasts) {
      assert.ok(f.fortuneText.includes(getTenGod(pillars[2].gan, f.ganZhi[0], lang)));
    }
    const partial = computeDualChart({ ...base, unknownTime: true }, lang);
    assert.equal(partial.juniorReading.loveRelations, partial.juniorReading.yearlyHint);
    assert.equal(partial.juniorReading.careerWealth, partial.juniorReading.yearlyHint);
  });
}
