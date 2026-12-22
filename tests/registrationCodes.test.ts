import test from 'node:test';
import assert from 'node:assert/strict';
import { registrationCodes } from '../server/registrationCodes';

test('registration challenge expiry, resend, attempt limit and missing mail configuration', async t => {
  const saved = { ...process.env };
  t.after(() => { process.env = saved; });
  delete process.env.RESEND_API_KEY;
  const off = registrationCodes('test');
  assert.equal(off.enabled, false);
  assert.equal(await off.send('mail@example.org', 'zh-TW'), 'MAIL_UNAVAILABLE');
  assert.equal(off.consume('mail@example.org', '000000'), false);
  process.env.RESEND_API_KEY = 'mock';
  process.env.MEMBER_EMAIL_FROM = 'mock@example.org';
  let now = 1_800_000_000_000;
  t.mock.method(Date, 'now', () => now);
  let code = '';
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    code = JSON.parse(String(init.body)).text.match(/\d{6}/)[0];
    return Response.json({ id: 'mock' });
  });
  const email = 'mail@example.org';
  const codes = registrationCodes('test');
  assert.equal(await codes.send(email, 'ja-JP'), null);
  assert.equal(await codes.send(email, 'ja-JP'), 'TOO_MANY_ATTEMPTS');
  const wrong = code === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i++) assert.equal(codes.consume(email, wrong), false);
  assert.equal(codes.consume(email, code), false);
  now += 60_000;
  assert.equal(await codes.send(email, 'zh-CN'), null);
  now += 600_000;
  assert.equal(codes.consume(email, code), false);
  assert.equal(await codes.send(email, 'zh-TW'), null);
  assert.equal(codes.consume(email, code), true);
  assert.equal(codes.consume(email, code), false);
});
