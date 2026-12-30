import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import express from 'express';
import { getConfiguredProviderKey, registerModelSettings } from '../server/modelSettings';

const endpoints: Record<string, string> = {
  openai: 'https://api.openai.com/v1/chat/completions',
  anthropic: 'https://api.anthropic.com/v1/messages',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
  deepseek: 'https://api.deepseek.com/v1/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
};

test('admin provider credentials stay isolated, encrypted and redacted', async t => {
  const ids = Object.keys(endpoints);
  const dir = await mkdtemp(join(tmpdir(), 'model-providers-'));
  const file = join(dir, '.env.providers-override');
  t.after(() => rm(dir, { recursive: true, force: true }));
  const original = process.env;
  process.env = { ...original };
  t.after(() => { process.env = original; });
  for (const name of ['MODEL_CONFIG_SECRET', 'DASHSCOPE_BASE_URL', 'QWEN_MODEL',
    ...['qwen', 'dashscope', ...ids].map(id => id.toUpperCase() + '_API_KEY')]) delete process.env[name];

  const local = globalThis.fetch;
  let failure = false;
  const calls: { url: string; init: RequestInit }[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Response.json(failure ? { error: init.headers } : { choices: [{}], content: [{}] },
      { status: failure ? 500 : 200 });
  });
  const route = '/api/admin/model-providers';
  const auth = { Authorization: 'Bearer fixture' };
  async function start() {
    const app = express();
    app.use(express.json());
    registerModelSettings(app, (req, res, next) => {
      if (req.get('Authorization') === auth.Authorization) next();
      else res.sendStatus(401);
    }, dir);
    const server = app.listen(0, '127.0.0.1');
    t.after(() => { server.close(); server.closeAllConnections(); });
    await once(server, 'listening');
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    return 'http://127.0.0.1:' + address.port;
  }
  let origin = await start();
  const get = (path = route) => local(origin + path, { headers: auth });
  const post = (body: object, headers = {}, path = route) => local(origin + path, {
    method: 'POST', headers: { ...auth, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
  });
  assert.equal((await local(origin + route)).status, 401);
  assert.equal((await local(origin + route, { method: 'POST' })).status, 401);
  assert.equal((await post({}, { 'Content-Type': 'text/plain' })).status, 403);
  assert.equal((await post({}, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  const initial = await get();
  assert.equal(initial.headers.get('cache-control'), 'no-store');
  const { providers } = await initial.json();
  assert.deepEqual(providers.map((p: { id: string }) => p.id), ['qwen', ...ids]);
  for (const p of providers) {
    assert.equal(p.source, 'none');
    assert.equal(p.activeForSite, p.id === 'qwen');
    assert.equal(p.broken, false);
  }
  const fake = (id: string) => 'sk-' + id + '-fixture-1234';
  const model = 'team/example-v2.1:free';
  const save = { action: 'save', provider: 'openai', key: fake('openai') };
  for (const bad of [{ provider: '__proto__' }, { provider: 'unknown' }, { model: 'bad model' },
    { model: '' }, { model: 'a'.repeat(121) }, { key: 'short' }, { key: 'contains spaces' }, { key: 'a'.repeat(257) }]) {
    assert.equal((await post({ ...save, ...bad })).status, 400);
  }
  for (const provider of ids) {
    const key = fake(provider);
    const response = await post({ ...save, provider, key, model });
    assert.equal(response.status, 200);
    const text = await response.text();
    const bytes = await readFile(file);
    for (const id of ids) {
      assert.ok(!text.includes(fake(id)));
      assert.ok(!bytes.includes(fake(id)));
    }
    const entry = JSON.parse(text).providers.find((p: { id: string }) => p.id === provider);
    assert.equal(entry.source, 'admin');
    assert.equal(entry.model, model);
    assert.equal(entry.keyHint, 'sk-••••1234');
  }
  origin = await start();
  const reloaded = await (await get()).text();
  for (const provider of ids) {
    assert.ok(!reloaded.includes(fake(provider)));
    assert.ok(getConfiguredProviderKey(provider) === fake(provider));
    failure = provider === 'deepseek';
    const key = provider === 'openai' ? fake('new') : undefined;
    const result = await post({ action: 'test', provider, key });
    assert.equal(result.status, failure ? 502 : 200);
    assert.deepEqual(await result.json(), failure ? { error: 'CONNECTION' } : { ok: true });
    const { url, init } = calls.at(-1)!;
    assert.equal(url, endpoints[provider]);
    assert.equal(init.redirect, 'error');
    const headers = new Headers(init.headers);
    if (provider === 'anthropic') {
      assert.equal(headers.get('anthropic-version'), '2023-06-01');
      assert.ok(headers.get('x-api-key') === fake(provider));
      assert.ok(!headers.has('Authorization'));
    } else assert.ok(headers.get('Authorization') === 'Bearer ' + (key ?? fake(provider)));
    const body = JSON.parse(String(init.body));
    assert.equal(body.max_tokens, 8);
    assert.equal(body.model, model);
    assert.equal((await post({ action: 'test', provider })).status, 429);
  }
  assert.equal(calls.length, 5);
  process.env.OPENAI_API_KEY = fake('environment');
  for (const provider of ids) {
    const result = await (await post({ action: 'remove', provider })).json();
    assert.equal(result.providers.find((p: { id: string }) => p.id === provider).source, provider === 'openai' ? 'environment' : 'none');
  }
  origin = await start();
  assert.ok(getConfiguredProviderKey('openai') === fake('environment'));
  assert.equal(getConfiguredProviderKey('gemini'), '');

  const legacy = '/api/admin/model-key';
  const qwen = { ...save, provider: 'qwen', key: fake('qwen') };
  process.env.DASHSCOPE_BASE_URL = 'https://example.invalid/v1';
  assert.equal((await post({ ...qwen, action: 'test' })).status, 400);
  assert.equal(calls.length, 5);
  delete process.env.DASHSCOPE_BASE_URL;
  const coding = { ...qwen, key: fake('sp-qwen') };
  const saved = await post(coding);
  assert.equal(saved.status, 200);
  const payload = await saved.text();
  assert.ok(!payload.includes(coding.key));
  const entry = JSON.parse(payload).providers[0];
  assert.equal(entry.keyHint, 'sk-sp-••••1234');
  assert.equal(entry.planMode, 'coding-plan');
  assert.equal((await (await get(legacy)).json()).planMode, 'coding-plan');
  failure = false;
  assert.equal((await post({ action: 'test', provider: 'qwen' })).status, 200);
  assert.equal(calls.at(-1)?.url, 'https://coding-intl.dashscope.aliyuncs.com/v1/chat/completions');

  const standard = await post(qwen);
  assert.equal(standard.status, 200);
  assert.equal((await standard.json()).providers[0].planMode, 'standard');
  assert.equal((await (await get(legacy)).json()).source, 'admin');
  assert.ok(!(await readFile(join(dir, '.env.model-override'))).includes(qwen.key));
  assert.equal((await post({ action: 'remove' }, {}, legacy)).status, 200);
  assert.equal((await (await get()).json()).providers[0].source, 'none');

  await t.test('dotted Coding Plan keys work only on allowed HTTPS endpoints', async () => {
    const key = 'sk-sp-fixture.with.dots-1234';
    const base = 'https://coding.dashscope.aliyuncs.com';
    const count = calls.length;
    for (const invalid of [base + '.example.invalid/v1', base + '@example.invalid/v1',
      'http://coding.dashscope.aliyuncs.com', base + '/other']) {
      process.env.DASHSCOPE_BASE_URL = invalid;
      assert.equal((await (await get()).json()).providers[0].planMode, 'custom');
      assert.deepEqual(await (await post({ ...qwen, action: 'test', key })).json(), { error: 'ENDPOINT' });
    }
    assert.equal(calls.length, count);
    process.env.DASHSCOPE_BASE_URL = base;
    const saved = await post({ ...qwen, key });
    assert.equal(saved.status, 200);
    assert.equal((await saved.json()).providers[0].planMode, 'coding-plan');
    origin = await start();
    const tested = await post({ action: 'test', provider: 'qwen' });
    assert.equal(tested.status, 200);
    assert.deepEqual(await tested.json(), { ok: true });
    const call = calls.at(-1)!;
    assert.equal(call.url, base + '/chat/completions');
    assert.equal(call.init.redirect, 'error');
    assert.ok(new Headers(call.init.headers).get('Authorization') === 'Bearer ' + key);
    delete process.env.DASHSCOPE_BASE_URL;
  });

  await writeFile(file, 'damaged');
  origin = await start();
  assert.ok((await (await get()).json()).providers.slice(1).every((p: { broken: boolean }) => p.broken));
  assert.equal((await post(save)).status, 500);
  assert.equal(await readFile(file, 'utf8'), 'damaged');
});
