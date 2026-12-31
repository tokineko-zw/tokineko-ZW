import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeDualChart } from '../src/lib/astroEngine';
import { buildMasterDossier } from '../src/lib/masterReportEngine';
import { buildSynthesisReading } from '../src/lib/synthesisEngine';

const births = [
  ['1976-02-17', 6, 'male'], ['1983-07-23', 9, 'female'],
  ['1988-09-10', 12, 'male'], ['1992-05-16', 14, 'female'],
  ['1995-12-21', 16, 'male'], ['2000-01-01', 18, 'female'],
  ['2003-03-29', 20, 'male'], ['2006-10-08', 22, 'female'],
] as const;

function bigrams(text: string) {
  return new Set(Array.from(text.slice(1), (_, i) => text.slice(i, i + 2)));
}

for (const lang of ['zh-CN','zh-TW','ja-JP'] as const) {
  test(lang + ' 跨盘与同盘多样性', () => {
    const strengths = new Set<string>();
    const stars = new Set<string>();
    const readings = births.map(([date,hour,gender]) => {
      const input = { name:'A', date, hour, gender, calendar:'solar', minute:0, regionId:'CN', city:'北京' } as const;
      const chart = computeDualChart(input, lang);
      strengths.add(chart.bazi.strength.level);
      stars.add(chart.ziwei.palaces[chart.ziwei.lifePalaceIndex].majorStars.map(s => s.name).join());
      const reading = buildSynthesisReading(chart, lang);
      assert.deepEqual(buildSynthesisReading(chart, lang), reading);
      const summaries = reading.sections.map(s => s.summary);
      assert.equal(new Set(summaries).size, 6);
      const sentences = summaries.flatMap(s => s.split('。').filter(Boolean));
      assert.equal(new Set(sentences).size, sentences.length, date);
      const months = buildMasterDossier(chart, lang).chapter6And7.years[0].months;
      assert.equal(months.length, 12);
      assert.equal(new Set(months.map(m => m.focus)).size, 12);
      const partial = buildSynthesisReading(computeDualChart({...input, unknownTime:true}, lang), lang);
      assert.doesNotMatch(JSON.stringify(partial), /[时時]柱|紫微|[宫宮]|大[运運]|本命/);
      assert.ok(partial.sections.every(s => s.trace.every(r => r.domain === 'bazi')));
      return Object.fromEntries(reading.sections.map(s => [s.id,s.summary]));
    });
    assert.ok(strengths.size > 1 && stars.size > 1);
    const sets = readings.map(r => bigrams(r.persona + r.career + r.timing));
    const pairs = sets.flatMap((a,i) => sets.slice(i+1).map(b =>
      [...a].filter(x => b.has(x)).length / new Set([...a,...b]).size));
    assert.equal(pairs.length, 28);
    const mean = pairs.reduce((sum,x) => sum+x,0) / pairs.length;
    console.log(lang, 'mean Jaccard', mean);
    assert.ok(mean < 0.45);
    for (const id of ['persona','career','wealth','relationship','timing','actions']) {
      assert.equal(new Set(readings.map(r => r[id])).size, 8, id);
    }
  });
}
