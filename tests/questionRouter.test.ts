import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROUTER_EXAMPLES, routeUserQuestion } from '../src/lib/questionRouter';

for (const lang of ['zh-CN','zh-TW','ja-JP'] as const) {
  test(lang + ' examples and intent priority', () => {
    const route = (text: string) => routeUserQuestion(text, lang)!.primary;
    assert.deepEqual(ROUTER_EXAMPLES(lang).map(q => route(q).target),
      ['liuyao','compatibility','cultural-date','cultural-dream','single']);
    for (const [q, target] of [['夢見搬家吉日','cultural-dream'],['姓名筆畫','cultural-name'],['名付け','cultural-name'],
      ['間取り','floor-plan'],['買房看戶型','floor-plan'],['事業線','palm'],['生命线','palm'],['復縁','compatibility'],
      ['我和他要不要复合','compatibility'],['考試結果','liuyao'],['選 A 還是 B','liuyao'],['命宮主星','ziwei'],
      ['官禄宮','ziwei'],['大運','single'],['适合什么工作','single']]) assert.equal(route(q).target, target, q);
  });
}
test('date occasions and alternate paths', () => {
  for (const [q, occasion] of [['搬家','move'],['領證','wedding'],['契約','sign'],['開店','open'],['出差','travel'],['考试','study']]) {
    const result = routeUserQuestion(q + '吉日','zh-TW')!;
    assert.equal(result.primary.prefillOccasion, occasion);
    assert.equal(result.secondary?.target, 'liuyao');
  }
});
test('trim and bound local input', () => {
  assert.equal(routeUserQuestion('  ','zh-CN'), null);
  assert.equal(routeUserQuestion('  梦见海  ','zh-CN')?.primary.prefillDream, '梦见海');
  assert.equal(routeUserQuestion('offer' + 'x'.repeat(120) + '解梦','zh-CN')?.primary.prefillQuestion?.length, 100);
});
