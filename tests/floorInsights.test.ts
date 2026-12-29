import test from 'node:test';
import assert from 'node:assert/strict';
import { measure, sampleL } from '../src/lib/floorGeometry';
import { cellOf, proposal, parseMarks } from '../src/lib/floorMarkers';
import { compassOrder, annualYear, liChun, star, mansion } from '../src/lib/floorStars';
import { parsePlan } from '../server/floorPlan';
test('only validated detection drafts and known markers are accepted', () => {
  const marks = [{ kind: 'door' as const, x: 400, y: 950 }];
  assert.deepEqual(proposal({ outline: [...sampleL, sampleL[0]], marks }), { outline: sampleL, marks });
  assert.equal(proposal({ outline: [], marks }), null);
  assert.equal(parseMarks([{ kind: 'other', x: 5, y: 7 }]), null);
  assert.equal(parseMarks([{ kind: 'bed', x: 1001, y: 7 }]), null);
  assert.equal(cellOf(marks[0], sampleL, measure(sampleL)!), 7);
  assert.equal(cellOf({ ...marks[0], x: 800, y: 77 }, sampleL, measure(sampleL)!), -1);
  const plan = {
    image: 'data:image/jpeg;base64,/9j/' + 'A'.repeat(128),
    north: 'top',
    lang: 'zh-CN',
    marks,
    outline: sampleL,
  };
  assert.match(parsePlan(plan)!.summary, /"cell":7/);
  assert.equal(parsePlan({ ...plan, action: 'bad' }), null);
});
test('annual flight follows Li Chun instant and Luo Shu order', () => {
  const start = Date.parse(liChun(2026).replace(' ', 'T') + '+08:00');
  assert.equal(annualYear(new Date(start - 1)), 2025);
  assert.equal(annualYear(new Date(start)), 2026);
  assert.deepEqual(
    ['C', 'NW', 'W', 'NE', 'S', 'N', 'SW', 'E', 'SE'].map((d) => star(2026, d)),
    [1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
  assert.equal(star(2027, 'C'), 9);
  assert.equal(star(2026, ''), null);
});
test('sitting direction is independent of door and produces eight distinct positions', () => {
  assert.deepEqual(
    compassOrder.map((d) => mansion('N', d)),
    [0, 6, 3, 4, 7, 2, 1, 5],
  );
  for (const seat of compassOrder) {
    assert.equal(mansion(seat, seat), 0);
    assert.equal(new Set(compassOrder.map((d) => mansion(seat, d))).size, 8);
  }
  assert.equal(mansion('', 'N'), -1);
});
