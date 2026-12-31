import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeInteractions, compareCharts, computeDualChart, type BirthInput } from '../src/lib/astroEngine';
import { analyzeGanZhiNotices, getTenGod, STEMS } from '../src/lib/baziProCalc';
import { annualReading, monthReading, palaceReading, relationshipReading } from '../src/lib/chartReadings';
import { buildMasterDossier, MONTHLY_SCORE_SPEC } from '../src/lib/masterReportEngine';

const base: BirthInput = { name: 'A', date: '1995-08-16', gender: 'female', regionId: 'tw',
  city: '台北市', calendar: 'solar', hour: 14, minute: 32 };

test('monthly score weights and limits stay fixed', () => {
  assert.deepEqual(MONTHLY_SCORE_SPEC, {
    base: 64, min: 40, max: 94, ganGood: 8, ganBad: -6, zhiGood: 11, zhiBad: -8,
    dayHe: 6, dayChong: -9, monthHe: 4, monthChong: -6, xing: -6, hai: -5,
  });
});

for (const lang of ['zh-TW', 'zh-CN', 'ja-JP'] as const) {
  test(lang + ' interactions prioritize seasons only over trines sharing a branch', () => {
    const formations = (branches: string) =>
      analyzeInteractions([], [...branches], lang).filter(label => label.endsWith('局'));
    const season = lang === 'zh-TW' ? '三會' : '三会';
    assert.deepEqual(formations('寅卯辰午戌'), [`寅卯辰${season}木局`]);
    assert.deepEqual(formations('巳午未亥卯'), [`巳午未${season}火局`]);
    assert.deepEqual(formations('申酉戌巳丑'), [`申酉戌${season}金局`]);
    assert.deepEqual(formations('亥子丑申辰'), [`亥子丑${season}水局`]);
    assert.deepEqual(formations('巳午未申子辰'), [`巳午未${season}火局`, '申子辰三合水局']);
    assert.deepEqual(formations('午未亥卯'), ['亥卯未三合木局']);
  });

  test(lang + ' stem joins do not imply transformation and seasons take priority', () => {
    const cols = [...'巳午未亥卯'].map((zhi, i) => ({
      label: String(i), gan: '甲己丙辛戊'[i], zhi, isTransit: i === 4,
    }));
    const kinds: string[] = [];
    const notices = analyzeGanZhiNotices(cols, lang, link => kinds.push(link.kind));
    const join = (pair: string) => lang === 'ja-JP' ? '干合 ' + pair : pair + '相合';
    assert.ok(computeDualChart(base, lang).bazi.interactions.includes(join('甲己')));
    for (const pair of ['甲己', '丙辛']) assert.ok(notices.stemRelations.includes(join(pair)));
    assert.ok(kinds.includes('season') && !kinds.includes('trine'));
    assert.ok(notices.branchHarmonies.some(label => /巳午未三[会會]火局/.test(label)));
    assert.ok(!notices.branchHarmonies.includes('亥卯未三合木局'));
    assert.ok(analyzeGanZhiNotices(cols.slice(2), lang).branchHarmonies.includes('亥卯未三合木局'));
  });

  test(lang + ' gives the same pair six distinct relationship reminders', () => {
    const a = computeDualChart(base, lang);
    const b = computeDualChart({ ...base, name: 'B', date: '1993-03-08' }, lang);
    const relations = ['romantic', 'situationship', 'marriage', 'friendship', 'family', 'business'] as const;
    const reminders = relations.map(rel => {
      const pair = compareCharts(a, b, rel, lang);
      assert.ok('freeInsights' in pair);
      return pair.freeInsights[2].body;
    });
    assert.equal(new Set(reminders).size, 6);
  });

  test(lang + ' radar and monthly scores reflect weak periods and explain adjustments', () => {
    const report = buildMasterDossier(computeDualChart(base, lang), lang);
    const scores = report.combatRadar.axes.map(axis => axis.score);
    assert.equal(scores.length, 6);
    assert.ok(Math.min(...scores) < 71 && Math.max(...scores) - Math.min(...scores) >= 10);
    const months = report.chapter6And7.years.flatMap(year => year.months);
    const spec = MONTHLY_SCORE_SPEC;
    assert.equal(months.length, 36);
    for (const year of report.chapter6And7.years) assert.ok(year.scoreBasis.includes(String(spec.base)));
    assert.ok(months.some(m => m.score < 54 && m.tier === 'caution'));
    assert.ok(months.some(m => /月令申·寅六[冲沖] -6/.test(m.basis)));
    assert.ok(months.some(m => m.basis.includes('日支卯·子相刑 -6')));
    assert.ok(months.some(m => m.basis.includes('月令申·亥六害 -5')));
    assert.ok(months.some(m => m.basis.includes('月令申·巳六合 +4')));
    for (const m of months) {
      assert.ok(m.score >= spec.min && m.score <= spec.max);
      assert.match(m.basis, new RegExp(`^(基础分|基礎分|基準) ${spec.base} ·`));
      const raw = (m.basis.match(/[+-]\d+/g) ?? []).reduce<number>((sum, points) => sum + Number(points), spec.base);
      assert.equal(m.score, Math.max(spec.min, Math.min(spec.max, raw)));
      assert.equal(m.tier, m.score >= 80 ? 'peak' : m.score >= 68 ? 'good' : m.score >= 55 ? 'steady' : 'caution');
    }
  });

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

  test(lang + ' paid chapters cite natal stars and give twelve distinct seasonal readings per year', () => {
    const chart = computeDualChart(base, lang);
    const report = buildMasterDossier(chart, lang);
    assert.doesNotMatch(JSON.stringify(report), /逢凶化吉|药方|藥方|阶层|階層|大师 1 对 1|大師 1 對 1|铁则|鐵則/);
    assert.doesNotMatch(report.chapter2.propertyAndAssets, /劫[财財]/);
    const { years } = report.chapter6And7;
    assert.equal(years.length, 3);
    for (const year of years) {
      assert.equal(year.months.length, 12);
      assert.equal(new Set(year.months.map(m => m.focus)).size, 12);
      for (const m of year.months) {
        assert.ok(m.focus.includes(m.solarWindow.split(' · ')[0]));
        assert.ok(m.focus.includes(m.ganZhi) && m.focus.includes(m.tenGod));
        assert.match(m.focus, /日支.+月令/);
      }
      for (const score of Object.values(year.scores)) assert.ok(score >= 40 && score <= 94);
      for (const [pattern, text] of [[/官[禄祿]/, year.careerDeep], [/夫妻/, year.loveDeep]] as const) {
        const palace = chart.ziwei.palaces.find(p => pattern.test(p.name))!;
        assert.ok(palace.majorStars.some(star => text.includes(star.name)));
        assert.ok(text.includes(year.ganZhi));
        assert.ok(text.length >= 65 && text.split('。').length >= 3);
      }
      assert.ok(year.loveDeep.includes('日支' + chart.bazi.pillars[2].zhi));
      assert.ok(year.careerDeep.includes(getTenGod(chart.bazi.dayMaster, year.ganZhi[0], lang)));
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
