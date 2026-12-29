import test from 'node:test';
import assert from 'node:assert/strict';
import { measure, directions, sampleBox, sampleL } from '../src/lib/floorGeometry';
import { parsePlan } from '../server/floorPlan';
import { buildToolPageSeo } from '../server/seoPages';

test('coverage excludes sheet margins and is independent of winding', () => {
  assert.deepEqual(measure(sampleBox)?.coverage, Array(9).fill(100));
  const l = measure(sampleL)!;
  assert.deepEqual(l.coverage, [100, 100, 0, 100, 100, 100, 100, 100, 100]);
  assert.equal(l.fill, 89);
  assert.deepEqual(measure([...sampleL].reverse()), l);
  assert.deepEqual(measure(sampleL.map(([x, y]) => [x / 2 + 100, y / 2 + 200]))?.coverage, l.coverage);
  assert.equal(
    measure([
      [0, 0],
      [900, 0],
      [0, 900],
    ])?.fill,
    50,
  );
});
test('north rotation and unconfirmed north', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((n) => directions(n)[1]),
    ['', 'N', 'W', 'S', 'E'],
  );
  assert.deepEqual(directions(1), ['NW', 'N', 'NE', 'W', 'C', 'E', 'SW', 'S', 'SE']);
});
test('reject crossed, duplicate, degenerate and oversized outlines', () => {
  for (const points of [
    [],
    [
      [0, 0],
      [800, 600],
      [900, 0],
      [0, 900],
    ],
    [
      [0, 0],
      [400, 400],
      [800, 800],
    ],
    [...sampleBox, sampleBox[0]],
    [
      [0, 0],
      [0, 700],
      [1100, 0],
    ],
    Array(49).fill([50, 50]),
  ])
    assert.equal(measure(points), null);
});
test('model input uses server geometry and localized route', () => {
  const input = {
    lang: 'zh-CN',
    north: 'top',
    image: 'data:image/jpeg;base64,/9j/' + 'A'.repeat(128),
    summary: 'override',
  };
  assert.match(parsePlan({ ...input, outline: sampleL })!.summary, /\["NE",0\]/);
  assert.equal(parsePlan(input)?.summary, 'No verified outline');
  assert.equal(parsePlan({ ...input, outline: [[1, 1]] }), null);
  for (const lang of ['zh-CN', 'zh-TW', 'ja-JP'] as const)
    assert.ok(
      buildToolPageSeo('/floor-plan', lang, 'https://www.shimaolab.com')?.canonicalUrl.endsWith('/floor-plan'),
    );
});
