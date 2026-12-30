import test from 'node:test';
import assert from 'node:assert/strict';
import { floorAdvice } from '../src/lib/floorAdvice';
import { directions, measure, sampleL } from '../src/lib/floorGeometry';
import { kinds } from '../src/lib/floorMarkers';

const coverage = measure(sampleL)!.coverage;
const marks = kinds.map(kind => ({ kind, x: 500, y: 500 }));
const names = ['左上','上','右上','左','中央','右','左下','下','右下'];
test('L recess uses the local cell denominator and rotates with north', () => {
  const read = (north: number) => floorAdvice('zh-CN', coverage, directions(north), names, [], [], String)[0];
  assert.match(read(1).title, /艮（土）/);
  assert.match(read(1).body, /100%/);
  assert.match(read(2).title, /乾（金）/);
  assert.equal(read(0).title, '右上 · 覆盖 0%');
});
test('all seven room checks work across locales and ignore outside markers and repeats', () => {
  for (const lang of ['zh-CN', 'zh-TW', 'ja-JP'] as const) {
    const read = (cell: number) => floorAdvice(lang, Array(9).fill(100), directions(0), names,
      [...marks, marks[0]], [...marks.map(() => cell), cell], String);
    assert.equal(read(-1).length, 0);
    assert.equal(read(4).length, 7);
    assert.ok(read(4).every(card => card.title.endsWith('中央') && card.body.length > 20));
  }
});
