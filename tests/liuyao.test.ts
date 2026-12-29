import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendar, cast, palace, type Line } from '../src/lib/liuyao';
import { buildToolPageSeo } from '../server/seoPages';

const date = { month: '丙寅', day: '甲辰', empty: '寅卯' };
test('all 4096 casts cover 64 x 64 pairs, including 64 static charts', () => {
  const pairs = new Set<string>();
  let quiet = 0;
  for (let i = 0; i < 4096; i++) {
    const lines = Array.from({ length: 6 }, (_, j) => (6 + ((i >> (2 * j)) & 3)) as Line);
    const c = cast(lines, date);
    pairs.add(c.name + '/' + c.nextName);
    if (c.name === c.nextName) quiet++;
    assert.equal(Math.abs(c.house.self - c.house.other), 3);
    c.rows.forEach((row, j) => {
      assert.equal(row.yang, [7, 9].includes(lines[j]));
      assert.equal(row.next.yang, [6, 7].includes(lines[j]));
      assert.equal(row.moving, row.yang !== row.next.yang);
      assert.ok(row.relation && row.stem && row.branch && row.god && row.next.relation);
    });
  }
  assert.equal(pairs.size, 4096);
  assert.equal(quiet, 64);
  assert.throws(() => cast([7, 7], date));
});
test('Qian palace sequence, wandering and returning soul', () => {
  const sequence = [63, 62, 60, 56, 48, 32, 40, 47];
  assert.deepEqual(
    sequence.map((n) => palace(n).self),
    [5, 0, 1, 2, 3, 4, 3, 2],
  );
  for (const n of sequence) assert.equal(palace(n).name, '乾');
  const c = cast([9, 7, 7, 7, 7, 7], date);
  assert.equal(c.name, '乾為天');
  assert.equal(c.nextName, '天風姤');
  assert.equal(c.rows.map((r) => r.stem + r.branch).join(''), '甲子甲寅甲辰壬午壬申壬戌');
  assert.equal(c.rows[0].god, '青龍');
  assert.equal(c.rows[1].empty, true);
  assert.equal(c.rows[4].broken, true);
  assert.equal(c.rows[0].next.relation, '父母');
  assert.equal(cast([6, 6, 6, 6, 6, 6], date).nextName, '乾為天');
});
test('UTC+8 midnight and solar term month', () => {
  assert.deepEqual(calendar(new Date('2024-02-10T15:59:59Z')), date);
  assert.equal(calendar(new Date('2024-02-10T16:00:00Z')).day, '乙巳');
  assert.equal(calendar(new Date('2024-02-04T07:00Z')).month, '乙丑');
  assert.equal(calendar(new Date('2024-02-04T09:00Z')).month, '丙寅');
});
test('localized liuyao pages have server metadata', () => {
  for (const lang of ['zh-CN', 'zh-TW', 'ja-JP'] as const) {
    assert.ok(buildToolPageSeo('/liuyao', lang, 'https://shimaolab.com')?.title.includes('六爻'));
  }
});
test('changed lines use the original palace and absent kin return from the root', () => {
  const c = cast([9, 9, 9, 9, 9, 9], date);
  assert.equal(c.rows[0].next.relation, '父母');
  const gou = cast([8, 7, 7, 7, 7, 7], date);
  assert.equal(gou.rows[1].hidden?.relation, '妻財');
});
