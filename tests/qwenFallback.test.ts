import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chatCompletionQwen, isQwenConfigured, registerAiEngineResolver, GEMINI_BASE_URL,
  DEFAULT_DASHSCOPE_BASE_URL, type QwenChatOptions,
} from '../server/qwenClient';

test('engine routing and safe errors', async t => {
  const original = process.env;
  const q = 'fixture-qwen-token';
  const g = 'fixture-google-token';
  process.env = { DASHSCOPE_API_KEY: q, GEMINI_API_KEY: g };
  t.after(() => {
    process.env = original;
    registerAiEngineResolver(null);
  });
  const options: QwenChatOptions = {
    model: 'qwen-vl-max', messages: [{ role: 'user', content: 'describe' }],
    enableSearch: true, enableThinking: true, thinkingBudget: 512,
  };
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  const qUrl = DEFAULT_DASHSCOPE_BASE_URL + '/chat/completions';
  const gUrl = GEMINI_BASE_URL + '/chat/completions';
  const privateText = [q, g, 'private fixture'].join(' ');
  let failures: (Error | number)[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(String(init.body)) });
    const failure = failures.shift();
    if (failure instanceof Error) throw failure;
    if (failure) return Response.json({ error: { message: privateText } }, { status: failure });
    return Response.json({ choices: [{ message: { content: 'ok' } }] });
  });
  const urls = () => calls.splice(0).map(call => call.url);
  for (const failure of [new DOMException(privateText, 'TimeoutError'), new TypeError(privateText),
    401, 403, 404, 408, 429, 500, 502, 503, 504]) {
    failures = [failure];
    assert.equal((await chatCompletionQwen(options)).text, 'ok');
    assert.equal(calls[0].body.model, options.model);
    assert.equal(calls[1].body.model, 'gemini-3.5-flash-lite');
    for (const key of ['enable_search', 'enable_thinking', 'thinking_budget']) {
      assert.ok(key in calls[0].body && !(key in calls[1].body));
    }
    assert.deepEqual(urls(), [qUrl, gUrl]);
  }
  const limited = { ...options, maxTokens: 1500, enableThinking: false };
  await chatCompletionQwen(limited);
  assert.equal(calls[0].body.max_tokens, 1500);
  assert.equal(calls[0].body.enable_thinking, false);
  assert.ok(!('reasoning_effort' in calls[0].body));
  assert.deepEqual(urls(), [qUrl]);
  await chatCompletionQwen(options);
  assert.deepEqual(urls(), [qUrl]);
  failures = [400];
  await assert.rejects(chatCompletionQwen(options), /^Error: HTTP 400$/);
  assert.deepEqual(urls(), [qUrl]);
  delete process.env.DASHSCOPE_API_KEY;
  assert.ok(isQwenConfigured());
  await chatCompletionQwen(options);
  assert.deepEqual(urls(), [gUrl]);
  delete process.env.GEMINI_API_KEY;
  assert.ok(!isQwenConfigured());
  await assert.rejects(chatCompletionQwen(options), /QWEN_API_KEY_MISSING/);
  process.env.DASHSCOPE_API_KEY = q;
  registerAiEngineResolver({
    getActiveEngine: () => 'gemini',
    getGeminiConfig: () => ({ apiKey: g, model: 'gemini-custom', baseUrl: GEMINI_BASE_URL }),
  });
  failures = [400];
  await chatCompletionQwen({ ...options, responseFormat: { name: 'result', schema: {} } });
  assert.equal(calls[0].body.model, 'gemini-custom');
  assert.deepEqual(calls[1].body.response_format, { type: 'json_object' });
  assert.match(JSON.stringify(calls[1].body.messages), /JSON/);
  assert.deepEqual(urls(), [gUrl, gUrl]);
  failures = [400];
  assert.equal((await chatCompletionQwen(limited)).text, 'ok');
  assert.equal(calls[0].body.max_tokens, 3036);
  assert.equal(calls[0].body.reasoning_effort, 'low');
  assert.equal(calls[1].body.max_tokens, 3036);
  assert.ok(!('reasoning_effort' in calls[1].body));
  assert.deepEqual(urls(), [gUrl, gUrl]);
  for (const failure of [503, new TypeError(privateText), new Error(privateText)]) {
    failures = [failure];
    await assert.rejects(chatCompletionQwen(options), (err: Error) =>
      ![q, g, 'private fixture'].some(value => err.message.includes(value)));
    assert.deepEqual(urls(), [gUrl]);
  }
  failures = [401];
  await assert.rejects(chatCompletionQwen(options, { apiKey: q, model: 'test' }), /^Error: HTTP 401$/);
  assert.deepEqual(urls(), [qUrl]);
});
