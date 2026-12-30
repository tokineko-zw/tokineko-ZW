import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCorrectionPrompt, verifyLiuyaoReadingFacts, verifyBaziFacts, verifyZiweiFacts,
} from '../server/chartFactVerifier';

const reading = {
  time: { month: '丙寅', day: '甲辰', empty: '寅卯' },
  chart: {
    name: '乾為天', nextName: '天風姤',
    rows: Array.from({ length: 6 }, (_, i) => ({ i, moving: i === 0, empty: i === 1, broken: i === 2 })),
  },
};
const verify = (s: unknown) => verifyLiuyaoReadingFacts(reading, s);

test('explicit line positions and static charts', () => {
  const chart = { ...reading.chart, nextName: '乾為天', rows: reading.chart.rows.map(r => ({ ...r, moving: false })) };
  for (const s of ['有动爻', '變爻為初爻', '上爻發動', '第二爻动', '三爻が動く']) {
    assert.equal(verifyLiuyaoReadingFacts({ ...reading, chart }, s).ok, false, s);
  }
  assert.ok(verifyLiuyaoReadingFacts({ ...reading, chart }, '没有动爻出现，初爻不动，動爻なし').ok);
  for (const s of ['上爻发动', '第2爻動', '動爻在四爻', '五爻が動く']) assert.equal(verify(s).ok, false, s);
});

test('chart names, calendar and empty or broken lines in JSON and prose', () => {
  for (const s of [
    '本卦为乾为天，变卦为天风姤，丙寅月甲辰日，初爻动',
    '本卦為乾為天，之卦天風姤，二爻空亡，三爻月破',
    '本卦は乾為天、変卦は天風姤。初爻が動く。',
    '月建丙寅日辰甲辰，空亡卯寅，月破为申',
  ]) assert.deepEqual(verify(s).issues, [], s);
  for (const s of ['本卦坤为地', '本卦为坤卦', '月建丙寅日辰乙丑', '空亡在初爻', '變卦為地天泰', '月建甲子', '日辰乙丑', '甲子日', '初爻空亡', '二爻月破', '旬空子丑', '月破为午', '无动爻']) {
    assert.equal(verify(JSON.stringify({ focus: s })).ok, false, s);
  }
  assert.equal(verify({ changes: '上爻動' }).ok, false);
});

test('four pillars and day master', () => {
  const facts = { yearPillar: '甲子', monthPillar: '丙寅', dayPillar: '甲辰', hourPillar: '乙丑', dayMaster: '甲' };
  assert.ok(verifyBaziFacts(facts, '年柱甲子 月柱丙寅 日柱甲辰 時柱は乙丑 日主为甲木').ok);
  assert.equal(verifyBaziFacts(facts, '年柱乙丑 月柱甲子 日柱乙丑 时柱甲子 日主為乙').issues.length, 5);
});

test('ming palace and main stars', () => {
  const facts = { mingPalaceBranch: '子', mingMainStars: ['紫微', '貪狼'] };
  assert.ok(verifyZiweiFacts(facts, '命宮在子，命宫主星为紫微、贪狼').ok);
  assert.equal(verifyZiweiFacts(facts, '命宮在午，命宮の主星は紫微、天機').issues.length, 2);
  assert.ok(verifyZiweiFacts({}, '命宫在午').ok);
});

test('localized correction prompts', () => {
  const bad = verify('上爻动');
  assert.match(bad.correctionHint, /纠正/);
  assert.match(formatCorrectionPrompt(bad, 'zh-TW'), /請按原盤/);
  assert.match(formatCorrectionPrompt(bad, 'ja-JP'), /訂正/);
  assert.equal(formatCorrectionPrompt(verify('初爻动'), 'zh-CN'), '');
});

test('explicit strength and element conflicts respect optional evidence', () => {
  const facts = { yearPillar:'甲子', monthPillar:'乙丑', dayPillar:'丙寅', hourPillar:'丁卯', dayMaster:'丙',
    favorableElements:['wood','火'], unfavorableElements:['水','metal'] };
  assert.equal(verifyBaziFacts({ ...facts, strengthLabel:'weak' }, '身旺，喜用神為金、水，忌神为木').issues.length, 4);
  assert.equal(verifyBaziFacts({ ...facts, strengthLabel:'strong' }, '身衰，用神为火').issues.length, 1);
  assert.ok(verifyBaziFacts({ ...facts, strengthLabel:'balanced' }, '身弱，用神为木').ok);
  assert.ok(verifyBaziFacts({ ...facts, strengthLabel:'weak' }, '并非身强').ok);
});

test('palace and natal assertions accept variants and distinguish annual changes', () => {
  const facts = { palaces: ['官祿','財帛','夫妻','遷移','福德'].map(name => ({
    name:name+'宮', mainStars:name === '夫妻' ? [] : ['天機'],
  })), natalMutagens:[{ star:'太陰',type:'祿' }] };
  assert.ok(verifyZiweiFacts(facts,'官禄宫的主星为天机，本命太阴星化禄，流年紫微化禄').ok);
  assert.equal(verifyZiweiFacts(facts,'官禄宫主星为紫微，财帛宫主星为七杀，夫妻宮的主星為天機，迁移宫主星为破军，福德宫主星为太阳，本命紫微化禄，本命太陰化忌').issues.length,7);
});
