import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDualChart } from '../src/lib/astroEngine';
import { buildProvenanceCard, checkQuestionClarification } from '../src/lib/readingGuards';

const forbidden = /Horosa|ZhiMing|Zhenyi|iztro|OpenFate|lunar-javascript|双引擎对照/i;

for (const [lang, unknown, dst] of [
  ['zh-CN', '时辰未知', '历史夏令时'],
  ['zh-TW', '時辰未知', '歷史夏令時間'],
  ['ja-JP', '出生時刻不明', '夏時間'],
] as const) {
  test(lang + ' provenance', () => {
    const chart = computeDualChart({
      name: '', gender: 'female', calendar: 'solar', date: '1992-05-16',
      hour: 12, minute: 0, regionId: 'CN', city: '北京',
    }, lang);
    const card = buildProvenanceCard(chart, lang);
    const { ruleMeta, trueSolar, bazi: { solarTerms } } = chart;
    assert.ok(card.title && card.subtitle && card.note);
    assert.deepEqual(card.items.map(i => i.key), ['calendar', 'solar', 'hour', 'ziwei', 'age']);
    assert.ok(card.items.every(i => i.label && i.value));
    const [calendar, solar, hour, ziwei, age] = card.items;
    for (const part of [chart.solarDateText, chart.lunarDateText, solarTerms.prevJie, solarTerms.nextJie])
      assert.ok(calendar.value.includes(part));
    assert.ok(solar.value.includes(String(trueSolar.lon)) && solar.value.includes(trueSolar.formatted));
    assert.doesNotMatch(solar.value, /-60m/);
    assert.equal(hour.value, ruleMeta.lateZiLabel);
    assert.ok(ziwei.value.includes(ruleMeta.ziweiSchoolLabel) && ziwei.value.includes(ruleMeta.leapMonthLabel));
    assert.equal(age.value, ruleMeta.ageSystemLabel);
    const flagged = buildProvenanceCard({
      ...chart, ruleMeta: { ...ruleMeta, unknownTime: true, dstDeducted: true },
    }, lang);
    assert.ok(flagged.items[1].value.includes(dst) && flagged.items[1].value.includes('-60m'));
    assert.ok(flagged.items[2].value.includes(unknown));
    assert.doesNotMatch(JSON.stringify([card, flagged]), forbidden);
  });

  test(lang + ' clarification and suggested questions', () => {
    const check = (q: string, unknownTime = false) => checkQuestionClarification(q, { lang, unknownTime });
    for (const q of ['看看', '运势怎么样', 'どうですか', '幫我看看運勢怎麼樣？', '看  看'])
      assert.equal(check(q)?.kind, 'too_broad');
    for (const q of ['今年事业换工作要注意什么？', '工作', '事業如何', '仕事', '来年の金運', '紫微命宫怎么样'])
      assert.equal(check(q), null);
    for (const q of ['紫微命宫怎么样', '時柱', '出生時間', '流月'])
      assert.equal(check(q, true)?.kind, 'unknown_time_scope');
    for (const [question, count] of [['看看', 3], ['命宮', 2]] as const) {
      const prompt = check(question, true);
      assert.ok(prompt?.title && prompt.reason && prompt.continueLabel);
      assert.equal(prompt.suggestions.length, count);
      assert.doesNotMatch(JSON.stringify(prompt), forbidden);
      for (const suggestion of prompt.suggestions) assert.equal(check(suggestion, true), null);
    }
  });
}
