import test from 'node:test';
import assert from 'node:assert/strict';
import { castXiaoLiuRenByNumbers as numbers, castXiaoLiuRenByTime as time } from '../src/lib/xiaoLiuRen';

test('每轮从上一落宫起一，跨六宫循环', () => {
  for (const [input, expected] of [
    [[1,1,1], ['大安','大安','大安']],
    [[1,2,3], ['大安','留连','赤口']],
    [[6,6,6], ['空亡','小吉','赤口']],
    [[999,999,999], ['速喜','小吉','大安']],
  ] as const) {
    const [a,b,c] = input;
    const result = numbers(a,b,c,'zh-CN');
    assert.ok(result);
    assert.deepEqual(result.steps.map(s => s.name), expected);
    assert.equal(result.final, result.steps[2]);
  }
});

test('三个位置均拒绝越界值和非整数', () => {
  for (const n of [0,-1,1000,NaN,Infinity,1.5]) {
    assert.equal(numbers(n,1,1,'zh-CN'), null);
    assert.equal(numbers(1,n,1,'zh-CN'), null);
    assert.equal(numbers(1,1,n,'zh-CN'), null);
  }
});

test('本地时辰边界和闰六月', () => {
  for (const [hour,period] of [[0,1],[1,2],[22,12],[23,1]]) {
    assert.deepEqual(time(new Date(2025,0,29,hour),'zh-CN').provenance.inputs,[1,1,period]);
  }
  const leap = time(new Date(2025,6,25,0),'zh-CN');
  assert.deepEqual(leap.provenance.inputs,[6,1,1]);
  assert.match(leap.provenance.lunar!, /闰6月/);
});

test('三语时间起课与六宫释义完整且不含禁用词', () => {
  const banned = /Horosa|ZhiMing|Zhenyi|逢凶化吉|lunar-javascript/i;
  for (const lang of ['zh-CN','zh-TW','ja-JP'] as const) {
    const result = time(new Date(2025,0,29,0,15),lang);
    assert.equal(result.final.id,'da_an');
    assert.equal(result.steps.length,3);
    const p = result.provenance;
    assert.ok(p.solar && p.lunar && p.method && p.path && p.rule && result.disclaimer);
    assert.doesNotMatch(JSON.stringify(result), banned);
    for (let i=1; i<=6; i++) {
      const r = numbers(1,1,i,lang)!;
      const f = r.final;
      assert.ok(f.name && f.image && f.element && f.rhythm && f.reminder && f.action && f.boundary);
      assert.doesNotMatch(JSON.stringify(r), banned);
    }
  }
});
