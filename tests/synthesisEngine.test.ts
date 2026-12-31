import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeDualChart } from '../src/lib/astroEngine';
import { buildSynthesisReading, extractSynthesisFactSnapshot } from '../src/lib/synthesisEngine';
import { verifyBaziFacts, verifyZiweiFacts } from '../server/chartFactVerifier';

for (const lang of ['zh-CN', 'zh-TW', 'ja-JP'] as const) {
  test(lang + ' real charts, facts and citations', () => {
    const summaries = new Set<string>();
    for (const date of ['1992-05-16','1988-09-10','2000-01-01']) {
      const chart = computeDualChart({ name: 'A', gender: 'female', calendar: 'solar', date,
        hour: 12, minute: 0, regionId: 'CN', city: '北京' }, lang);
      const { sections } = buildSynthesisReading(chart, lang);
      assert.deepEqual(sections.map(s => s.id), ['persona','career','wealth','relationship','timing','actions']);
      assert.ok(sections[0].summary.includes(chart.bazi.strength.levelLabel));
      assert.ok(sections[0].facts.includes(chart.bazi.strength.levelLabel));
      summaries.add(sections[0].summary);
      for (const s of sections) {
        assert.ok(s.signal);
        assert.ok(s.title.trim() && s.summary.length >= 60 && s.summary.length <= 140, s.summary);
        assert.ok(s.facts.length >= 2 && s.facts.every(f => f.trim()));
        assert.deepEqual(s.trace.map(r => r.domain), ['bazi','ziwei']);
        assert.ok(s.trace.every(r => r.factLabel && s.facts.includes(r.factLabel) && r.summary.trim()));
      }
      assert.doesNotMatch(JSON.stringify(sections), /双引擎|雙引擎|iztro|OpenFate|内部校验|內部校驗|lunar-javascript|undefined/i);
      const { bazi, ziwei } = extractSynthesisFactSnapshot(chart);
      assert.equal(ziwei.palaces.length, 12);
      assert.equal(ziwei.natalMutagens.length, 4);
      assert.deepEqual(bazi.favorableElements, chart.bazi.strength.favorableElements);
      const unknown = buildSynthesisReading({ ...chart, ruleMeta: { ...chart.ruleMeta, unknownTime: true } }, lang);
      assert.ok(unknown.timeNotice);
      assert.equal(unknown.boundaryCheck?.checks.length, 2);
      assert.doesNotMatch(JSON.stringify(unknown.sections), /(?:命|官[禄祿]|夫妻|[财財]帛|福德)[宫宮]|[时時]柱|本命/);
      assert.ok(unknown.sections.every(s => s.trace.every(r => r.domain === 'bazi')));
      const life = chart.ziwei.palaces.find(p => /^命[宫宮]$/.test(p.name));
      assert.equal(ziwei.mingPalaceBranch, life?.earthlyBranch);
      assert.deepEqual(ziwei.mingMainStars, life?.majorStars.map(s => s.name));
      const text = sections.flatMap(s => [s.title, s.summary, ...s.facts,
        ...s.trace.flatMap(r => [r.title, r.chapter, r.summary])]).join('\n');
      assert.deepEqual(verifyBaziFacts(bazi, text).issues, []);
      assert.deepEqual(verifyZiweiFacts(ziwei, text).issues, []);
      assert.equal(verifyBaziFacts({ ...bazi, dayMaster: '?' }, text).ok, false);
      assert.equal(verifyZiweiFacts({ ...ziwei, mingPalaceBranch: '?' }, text).ok, false);
      const empty = { ...chart, ziwei: { ...chart.ziwei,
        palaces: chart.ziwei.palaces.map(p => ({ ...p, majorStars: [] })) } };
      assert.match(buildSynthesisReading(empty, lang).sections[0].facts.join(), /无主星|無主星|主星なし/);
    }
    assert.ok(summaries.size > 1);
  });
}

test('boundary review and opposite persona signals follow chart evidence', () => {
  const chart = computeDualChart({ name:'A', gender:'female', calendar:'solar', date:'1992-05-16',
    hour:12, minute:0, regionId:'CN', city:'北京' }, 'zh-CN');
  chart.bazi.solarTerms.boundary = { hour:false, jie:true };
  chart.bazi.strength.level = 'strong';
  chart.bazi.pillars[1].tenGod = '食神';
  const life = chart.ziwei.palaces[chart.ziwei.lifePalaceIndex];
  life.majorStars = [{ name:'破军' }];
  life.minorStars = [];
  const inner = chart.ziwei.palaces.find(p => p.name.startsWith('福德'))!;
  inner.majorStars = [{ name:'天府' }];
  inner.minorStars = [];
  const reading = buildSynthesisReading(chart, 'zh-CN');
  assert.equal(reading.boundaryCheck?.checks.length, 2);
  assert.equal(reading.sections[0].signal, 'resonance');
  inner.minorStars.push({ name:'文曲', mutagen:'忌' });
  const changed = buildSynthesisReading(chart, 'zh-CN');
  assert.equal(changed.sections[0].signal, 'tension');
  assert.match(changed.sections[2].summary, /预算/);
  const snapshot = extractSynthesisFactSnapshot(chart);
  assert.equal(verifyBaziFacts(snapshot.bazi,'身弱').ok, false);
  assert.equal(verifyZiweiFacts(snapshot.ziwei,'福德宫的主星为紫微').ok, false);
});

test('同类主星在命宫、福德宫、官禄宫给出不同提示', () => {
  const chart = computeDualChart({ name:'A', gender:'female', calendar:'solar', date:'1992-05-16',
    hour:12, minute:0, regionId:'CN', city:'北京' }, 'zh-CN');
  for (const p of chart.ziwei.palaces) {
    if (/^(命|福德|官[禄祿])/.test(p.name)) p.majorStars = [{ name:'天机', mutagen:'忌' }];
  }
  const { sections } = buildSynthesisReading(chart, 'zh-CN');
  const summaries = sections.map(s => s.summary).join('\n');
  for (const hint of ['理清事情的来龙去脉', '辨认情绪的起因', '核对交付要求']) {
    assert.equal(summaries.split(hint).length, 2, hint);
  }
});
