import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareChartFollowup, answerChartFollowup } from '../server/chartFollowup';
import { extractSynthesisFactSnapshot } from '../src/lib/synthesisEngine';

const input = { name: 'PRIVATE_NAME', gender: 'female', calendar: 'solar', date: '1992-05-16', hour: 12, minute: 0, regionId: 'CN', city: '北京' };
const body = { input, lang: 'zh-CN', question: '今年工作应该如何规划？' };
const good = '可以先从手上最熟悉的一项任务入手，把本月目标拆成几个小步骤。每周留一点时间记录进展，和同事确认彼此的分工。月底再看看哪一步最花力气，根据反馈调整节奏，也给自己留出休息的空间。';
const reply = (answer: string) => ({ text: JSON.stringify({ answer }), model: '', finishReason: null, citations: [] });
const pair = [{ role: 'user', text: '财运' }, { role: 'assistant', text: '先列支出' }];

test('reject invalid birth, locale, question and history', () => {
  for (const change of [{ lang: 'en' }, { input: { ...input, date: '2023-02-29' } }, { question: ' ' },
    { question: '字'.repeat(121) }, { history: pair.slice(1) }, { history: [...pair].reverse() },
    { history: Array(6).fill(pair).flat() }, { history: [pair[0], { ...pair[1], text: 'a'.repeat(801) }] }]) {
    assert.equal(prepareChartFollowup({ ...body, ...change }), null);
  }
  assert.ok(prepareChartFollowup({ ...body, question: '问'.repeat(120), history: Array(5).fill(pair).flat() }));
});

test('recompute authoritative facts and correct both systems in one retry', async () => {
  const prepared = prepareChartFollowup({ ...body, history: pair, chart: {} })!;
  const facts = extractSynthesisFactSnapshot(prepared.chart);
  const wrong = facts.ziwei.mingPalaceBranch === '子' ? '午' : '子';
  const prompts: string[] = [];
  const result = await answerChartFollowup(prepared, undefined, async options => {
    prompts.push(JSON.stringify(options.messages));
    return reply(prompts.length === 1 ? '年柱为甲子，命宫在' + wrong + '。' + good : good);
  });
  assert.equal(prompts.length, 2);
  assert.notEqual(prompts[0], prompts[1]);
  assert.ok(prompts[1].includes(facts.bazi.yearPillar));
  assert.equal(result.verified, true);
  assert.equal(result.answer, good);
  assert.ok(result.citations.some(c => c.chapter.includes('官禄')));
  assert.deepEqual(Object.keys(result.citations[0]), ['title','chapter']);
});

test('repeat conflicts and internal labels fail closed', async () => {
  const prepared = prepareChartFollowup(body)!;
  const wrong = extractSynthesisFactSnapshot(prepared.chart).ziwei.mingPalaceBranch === '子' ? '午' : '子';
  for (const text of ['年柱为甲子', '命宫在' + wrong, 'correctionHint', 'Qwen', 'Gemini']) {
    let count = 0;
    await assert.rejects(answerChartFollowup(prepared, undefined, async () => {
      count++;
      return reply(text + '。' + good);
    }), /CHART_FACT_CONFLICT/);
    assert.equal(count, 2);
  }
});

test('reject short or malformed responses and accept exact length boundaries', async () => {
  const prepared = prepareChartFollowup(body)!;
  await assert.rejects(answerChartFollowup(prepared, undefined, async () => reply('字'.repeat(481))), /CHART_FACT_CONFLICT/);
  for (const size of [60, 480]) {
    let count = 0;
    const result = await answerChartFollowup(prepared, undefined, async () => {
      if (++count === 1) return size === 60 ? reply('字'.repeat(59)) : { ...reply(''), text: 'invalid' };
      return reply('字'.repeat(size));
    });
    assert.equal(result.answer.length, size);
    assert.equal(count, 2);
  }
});

test('unknown time omits derived facts and personal data in every locale', async () => {
  for (const lang of ['zh-CN','zh-TW','ja-JP']) {
    const prepared = prepareChartFollowup({ ...body, lang, input: { ...input, unknownTime: true } })!;
    const result = await answerChartFollowup(prepared, undefined, async options => {
      const data = JSON.stringify(options.messages[1]);
      assert.doesNotMatch(data, /PRIVATE_NAME|hourPillar|daYun|currentHalfCycle|ziwei|mainStars|palaces|strengthLabel|官禄|官祿/);
      const { ti, yong } = JSON.parse(String(options.messages[1].content)).mangpai.tiYong;
      assert.equal(ti + yong, 6);
      assert.match(data, /dayPillar/);
      assert.match(data, /annual/);
      return reply(good);
    });
    assert.ok(result.citations.length >= 2 && result.citations.length <= 3);
  }
});

test('full chart includes only compact work, vault and current segment data', async () => {
  await answerChartFollowup(prepareChartFollowup(body)!, undefined, async options => {
    const { mangpai } = JSON.parse(String(options.messages[1].content));
    assert.deepEqual(Object.keys(mangpai).sort(), ['currentHalfCycle', 'primaryWork', 'tiYong', 'vaults']);
    assert.equal(mangpai.tiYong.ti + mangpai.tiYong.yong, 8);
    if (mangpai.primaryWork) assert.deepEqual(Object.keys(mangpai.primaryWork).sort(), ['direction', 'title']);
    assert.ok(Array.isArray(mangpai.vaults));
    for (const v of mangpai.vaults) assert.deepEqual(Object.keys(v).sort(), ['position', 'status', 'zhi']);
    assert.deepEqual(Object.keys(mangpai.currentHalfCycle).sort(), ['endYear', 'focus', 'half', 'startYear', 'symbol']);
    return reply(good);
  });
});
