import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFile, mkdir, mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

// Run the production route handlers in an isolated cwd. Never read or modify real member stores.
test('production HTML, private responses and missing routes', { timeout: 30000 }, async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'tokineko-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, 'dist'));
  await copyFile('index.html', join(dir, 'dist/index.html'));
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const address = probe.address();
  probe.close();
  assert.ok(address && typeof address !== 'string');
  const origin = 'http://127.0.0.1:' + address.port;
  const child = spawn(process.execPath, ['--import', import.meta.resolve('tsx'), resolve('server.ts')], {
    cwd: dir,
    env: { NODE_ENV: 'production', PORT: String(address.port), APP_URL: origin, PATH: process.env.PATH },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  });
  for (let i = 0; i < 100; i++) {
    assert.equal(child.exitCode, null);
    try {
      const response = await fetch(origin);
      await response.text();
      break;
    } catch { await sleep(100); }
  }
  for (const path of ['/me', '/zh-TW/me/', '/ja/admin', '/zh-CN/c/sample']) {
    const res = await fetch(origin + path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get('cache-control') ?? '', /no-store.*private/);
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
    assert.match(await res.text(), /name="robots" content="noindex, nofollow"/);
  }
  for (const [path, expected] of [
    ['/compatibility', '六种关系'],
    ['/zh-TW/compatibility', '六種關係'],
    ['/ja/compatibility', '6種類'],
  ]) {
    const res = await fetch(origin + path);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('cache-control') ?? '', /public/);
    const html = await res.text();
    assert.ok(html.includes(expected), path);
    assert.ok(html.includes('rel="canonical" href="' + origin + path + '"'), path);
  }
  await t.test('a member can revoke a link without affecting other members', async () => {
    const register = async (name: string) => {
      const res = await fetch(origin + '/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: name + '@example.org', password: 'local-test-only' }),
      });
      assert.equal(res.status, 201);
      return res.headers.get('set-cookie')!.split(';')[0];
    };
    const owner = await register('owner');
    const other = await register('other');
    const created = await fetch(origin + '/api/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: owner },
      body: JSON.stringify({ input: {
        calendar: 'lunar', date: '2025-06-01', isLeapMonth: true, hour: 12, minute: 0,
      } }),
    });
    assert.equal(created.status, 201);
    const { token, expiresAt } = await created.json();
    assert.ok(Math.abs(Date.parse(expiresAt) - Date.now() - 7 * 86400000) < 10000);
    const revoke = (cookie: string) => fetch(origin + '/api/member/invites/' + token, {
      method: 'DELETE', headers: { cookie },
    });
    const read = () => fetch(origin + '/api/invites/' + token);
    const file = join(dir, 'data/members-store.json');
    const fixture = JSON.parse(await readFile(file, 'utf8'));
    const expired = { ...fixture.invites[0], token: 'expired', expiresAt: new Date(0).toISOString() };
    const legacy = { ...fixture.invites[0], ownerId: fixture.users.find((u: { email: string }) => u.email === 'other@example.org').id, token: 'legacy', expiresAt: undefined };
    fixture.invites.push(expired, legacy);
    await writeFile(file, JSON.stringify(fixture));
    assert.equal((await fetch(origin + '/api/invites/expired')).status, 404);
    assert.equal((await fetch(origin + '/api/invites/expired/complete', { method: 'POST' })).status, 404);
    assert.equal((await fetch(origin + '/api/invites/legacy')).status, 200);
    assert.equal((await (await revoke(other)).json()).user.invites.total, 1);
    assert.equal((await (await read()).json()).input.isLeapMonth, true);
    assert.deepEqual((await (await revoke(owner)).json()).user.invites.items, []);
    assert.equal((await read()).status, 404);
  });

  const missing = await fetch(origin + '/zh-TW/not-a-page');
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /name="robots" content="noindex, follow"/);
  const api = await fetch(origin + '/api/not-an-endpoint');
  assert.equal(api.status, 404);
  assert.deepEqual(await api.json(), { error: 'NOT_FOUND' });
});
