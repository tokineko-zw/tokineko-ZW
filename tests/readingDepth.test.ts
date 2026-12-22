import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDualChart, type BirthInput } from '../src/lib/astroEngine';
import { natalPairDetails, palaceReading } from '../src/lib/chartReadings';
import { pairedReading } from '../src/lib/pairedReadings';
import { STEM_ELEMENT } from '../src/lib/baziProCalc';

const base: BirthInput = { name: '', gender: 'female', calendar: 'solar', date: '1995-08-16',
  city: '台北市', regionId: 'tw', hour: 14, minute: 32 };

const combinations = [
  '七杀廉贞', '七杀武曲', '七杀紫微', '天同天梁', '天同太阴', '天同巨门',
  '天府廉贞', '天府武曲', '天府紫微', '天机天梁', '天机太阴', '天机巨门',
  '天梁太阳', '天相廉贞', '天相武曲', '天相紫微', '太阳太阴', '太阳巨门',
  '廉贞破军', '廉贞贪狼', '武曲破军', '武曲贪狼', '破军紫微', '紫微贪狼',
];

for (const lang of ['zh-CN', 'zh-TW', 'ja-JP'] as const) {
  test(lang + ' 24 natal pairs have topic-specific readings in either input order', () => {
    const all = new Set<string>();
    for (const combo of combinations) {
      const names = [combo.slice(0, 2), combo.slice(2)];
      for (const topic of ['work', 'money', 'relationship'] as const) {
        const text = pairedReading(names, topic, lang);
        assert.ok(text);
        assert.equal(text, pairedReading([...names].reverse(), topic, lang));
        all.add(text);
      }
    }
    assert.equal(all.size, 72);
    assert.equal(pairedReading(['紫微'], 'work', lang), undefined);
    assert.equal(pairedReading(['紫微','太阳'], 'work', lang), undefined);
  });

  test(lang + ' free summary and detailed natal view use the same pair but distinct individual explanations', () => {
    const chart = computeDualChart({ ...base, hour: 0 }, lang);
    const palace = chart.ziwei.palaces.find(p => p.name.includes('夫妻'))!;
    const detail = natalPairDetails(palace, lang);
    assert.ok(detail);
    assert.ok(chart.juniorReading.loveRelations.includes(detail.combined));
    for (const factor of detail.factors) {
      assert.ok(chart.juniorReading.loveRelations.includes(factor.name));
      assert.ok(!chart.juniorReading.loveRelations.includes(factor.example));
    }
    assert.equal(natalPairDetails({ ...palace, name: '命宮' }, lang), null);
    const single = { ...palace, majorStars: palace.majorStars.slice(0, 1) };
    assert.equal(natalPairDetails(single, lang), null);
    assert.ok(palaceReading(single, 'relationship', lang).includes(detail.factors[0].example));
  });
}

test('weight details reconstruct the five percentages including hidden fire and omit missing time', () => {
  for (const unknownTime of [false, true]) {
    const { bazi } = computeDualChart({ ...base, unknownTime }, 'zh-TW');
    const rows = bazi.strength.contributions;
    assert.equal(rows.length, unknownTime ? 3 : 4);
    assert.equal(rows[2].stemWeight, 0);
    const scores = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    rows.forEach(({stemWeight, hidden}, idx) => {
      scores[bazi.pillars[idx].ganElement] += stemWeight;
      for (const item of hidden) scores[STEM_ELEMENT[item.gan]] += item.weight;
    });
    const total = Object.values(scores).reduce((a,b) => a+b, 0);
    assert.equal(total, unknownTime ? 86 : 108);
    assert.equal(scores.fire, unknownTime ? 0 : 3);
    for (const key of Object.keys(scores) as (keyof typeof scores)[]) {
      assert.ok(Math.abs(scores[key] / total * 100 - bazi.elementPercents[key]) < 1);
    }
  }
});
