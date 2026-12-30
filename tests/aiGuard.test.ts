import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRateBucket, createAiGuard, createDailyQuota } from '../server/aiGuard';

test('full buckets reject new keys, preserve active keys and reclaim all expired keys', () => {
  const map = new Map<string, { count: number; resetAt: number }>();
  const check = (key: string) => checkRateBucket(map, key, 2, 60000, 3);
  assert.ok(check('a') && check('b') && check('c'));
  assert.equal(check('d'), false);
  assert.ok(check('a'));
  assert.equal(check('a'), false);
  map.get('b')!.resetAt = map.get('c')!.resetAt = 0;
  assert.ok(check('d'));
  assert.deepEqual([...map.keys()], ['a', 'd']);
});

test('daily quota bounds count and keys until UTC midnight', () => {
  const q = createDailyQuota(1, 1);
  const midnight = Date.parse('2026-12-31T00:00:00Z');
  assert.ok(q.consume('a', midnight - 2));
  assert.equal(q.consume('a', midnight - 1), false);
  assert.equal(q.consume('b', midnight - 1), false);
  assert.equal(q.peek('a', midnight), 0);
  assert.ok(q.consume('b', midnight));
});

test('invalid settings fall back to safe defaults', () => {
  const g = createAiGuard({
    AI_MEMBER_DAILY_LIMIT: '0', AI_FLOOR_PLAN_DAILY_LIMIT: '-1',
    AI_GLOBAL_DAILY_LIMIT: '12x', PALM_INVALID_DAILY_LIMIT: '1.5',
    AI_MAX_CONCURRENT: '9007199254740992',
  });
  assert.deepEqual([g.memberDaily.max, g.floorPlanDaily.max, g.globalDaily.max, g.palmInvalidDaily.max],
    [30, 10, 400, 6]);
  for (let i = 0; i < 8; i++) assert.ok(g.tryAcquireSlot());
  assert.equal(g.tryAcquireSlot(), null);
});

test('release is idempotent and busy requests use no quota', () => {
  const g = createAiGuard({ AI_MAX_CONCURRENT: '1' });
  const release = g.tryAcquireSlot()!;
  assert.equal(g.acquire('a'), 'BUSY');
  assert.equal(g.memberDaily.peek('a'), 0);
  assert.equal(g.globalDaily.peek('global'), 0);
  release();
  release();
  assert.ok(g.tryAcquireSlot());
  assert.equal(g.tryAcquireSlot(), null);
});

test('floor, member and site limits are charged together', () => {
  const g = createAiGuard({ AI_MEMBER_DAILY_LIMIT: '2', AI_FLOOR_PLAN_DAILY_LIMIT: '1', AI_GLOBAL_DAILY_LIMIT: '2' });
  const plan = g.acquire('a', true);
  assert.ok(typeof plan === 'function');
  plan();
  assert.equal(g.acquire('a', true), 'DAILY_LIMIT');
  assert.equal(g.memberDaily.peek('a'), 1);
  const call = g.acquire('a');
  assert.ok(typeof call === 'function');
  call();
  assert.equal(g.acquire('a'), 'DAILY_LIMIT');
  assert.equal(g.globalDaily.peek('global'), 2);
  assert.equal(g.acquire('b'), 'DAILY_LIMIT');
  assert.equal(g.memberDaily.peek('b'), 0);
  assert.equal(g.acquirePalm('x'), 'DAILY_LIMIT');
});

test('member rejection leaves remaining global budget available', () => {
  const g = createAiGuard({ AI_MEMBER_DAILY_LIMIT: '1' });
  g.memberDaily.consume('a');
  assert.equal(g.acquire('a'), 'DAILY_LIMIT');
  assert.equal(g.globalDaily.peek('global'), 0);
});

test('invalid palm attempts are isolated by code and include pending reservations', () => {
  const g = createAiGuard({ PALM_INVALID_DAILY_LIMIT: '1', AI_MAX_CONCURRENT: '2' });
  const release = g.acquirePalm('x');
  assert.ok(typeof release === 'function');
  assert.equal(g.acquirePalm('x'), 'BUSY');
  assert.ok(g.palmInvalidDaily.consume('x'));
  release();
  assert.equal(g.acquirePalm('x'), 'INVALID_LIMIT');
  assert.equal(g.globalDaily.peek('global'), 1);
  const other = g.acquirePalm('y');
  assert.ok(typeof other === 'function');
  other();
  assert.equal(g.palmInvalidDaily.peek('y'), 0);
});
