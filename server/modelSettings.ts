import { randomBytes, createCipheriv, createDecipheriv, createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, RequestHandler } from 'express';
import { type AiEngineId, registerAiEngineResolver, DEFAULT_GEMINI_MODEL, GEMINI_BASE_URL, getQwenApiKey, getQwenModel, getQwenBaseUrl, setAdminQwenKey } from './qwenClient';

const qwenModels = ['qwen4-max', 'qwen3.5-plus', 'qwen-plus', 'qwen-turbo', 'qwen-max', 'qwen-coder-plus', 'qwen3-max'];
// The first option is the default for each backup provider.
const backups = [
  { id: 'openai', label: 'OpenAI', env: 'OPENAI_API_KEY', models: ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o-mini', 'gpt-4o', 'o4-mini'],
    url: 'https://api.openai.com/v1/chat/completions' },
  { id: 'anthropic', label: 'Anthropic Claude', env: 'ANTHROPIC_API_KEY', models: ['claude-sonnet-4-20250514', 'claude-3-7-sonnet-20250219', 'claude-3-5-haiku-20241022'],
    url: 'https://api.anthropic.com/v1/messages' },
  { id: 'gemini', label: 'Google Gemini', env: 'GEMINI_API_KEY', models: [DEFAULT_GEMINI_MODEL, 'gemini-3.6-flash', 'gemini-2.5-flash-lite', 'gemini-4-hydrogen'],
    url: GEMINI_BASE_URL + '/chat/completions' },
  { id: 'deepseek', label: 'DeepSeek', env: 'DEEPSEEK_API_KEY', models: ['deepseek-chat', 'deepseek-reasoner'],
    url: 'https://api.deepseek.com/v1/chat/completions' },
  { id: 'openrouter', label: 'OpenRouter', env: 'OPENROUTER_API_KEY', models: ['openai/gpt-4.1-mini', 'anthropic/claude-sonnet-4', 'google/gemini-3.5-flash-lite', 'deepseek/deepseek-chat'],
    url: 'https://openrouter.ai/api/v1/chat/completions' },
];
type Overrides = Record<string, { key: string; model: string }>;
let current: Overrides = {};

function providerKey(id: string, records: Overrides) {
  if (id === 'qwen') return getQwenApiKey();
  const config = backups.find(item => item.id === id);
  return config ? records[id]?.key ?? (process.env[config.env] || '').trim() : '';
}

export function getConfiguredProviderKey(providerId: string) {
  return providerKey(providerId, current);
}

const tokenValid = (key: unknown): key is string => typeof key === 'string' && /^[!-~]{12,256}$/.test(key);
const modelValid = (model: unknown): model is string => typeof model === 'string' && /^[A-Za-z0-9._:/-]{1,120}$/.test(model);
function hint(key: string) {
  if (key.length < 12) return undefined;
  if (key.startsWith('sk-sp-')) return 'sk-sp-••••' + key.slice(-4);
  return (key.startsWith('sk-') ? 'sk-' : '') + '••••' + key.slice(-4);
}

function planInfo(base: string) {
  const coding = /^https:\/\/coding(-intl)?\.dashscope\.aliyuncs\.com(\/v1)?$/.exec(base);
  if (coding) return { planMode: 'coding-plan', planRegion: coding[1] ? 'intl' : 'cn' };
  const token = /^https:\/\/token-plan\.(cn-beijing|ap-southeast-1)\.maas\.aliyuncs\.com\/compatible-mode\/v1$/.exec(base);
  if (token) return { planMode: 'token-plan', planRegion: token[1] === 'cn-beijing' ? 'cn' : 'intl' };
  if (/^https:\/\/dashscope(-intl|-us)?\.aliyuncs\.com\/compatible-mode\/v1$/.test(base)) return { planMode: 'standard' };
  return { planMode: 'custom' };
}

const official = (base: string) => planInfo(base).planMode !== 'custom';

function upstreamFailure(status: number) {
  const reasons: Record<number, string> = {
    400: 'bad_request', 401: 'auth', 403: 'forbidden', 404: 'not_found', 429: 'rate_limit',
  };
  return { error: 'CONNECTION', status, reason: reasons[status] ?? 'upstream' };
}

function connectionFailure(error: unknown) {
  const name = error && typeof error === 'object' && 'name' in error ? error.name : undefined;
  return { error: 'CONNECTION', reason: name === 'TimeoutError' || name === 'AbortError' ? 'timeout' : 'network' };
}

export function registerModelSettings(app: Express, admin: RequestHandler, dir: string) {
  // Only the key override lives here. Never copy it to the CMS store, API responses or backup exports.
  const file = path.join(dir, '.env.model-override');
  const localKey = path.join(dir, '.env.model-master');
  function master(create = false) {
    const secret = process.env.MODEL_CONFIG_SECRET;
    if (secret) {
      if (Buffer.byteLength(secret) < 32) throw Error('MODEL_CONFIG_SECRET_TOO_SHORT');
      return createHash('sha256').update(secret).digest();
    }
    if (create && !fs.existsSync(localKey))
      fs.writeFileSync(localKey, randomBytes(32), { flag: 'wx', mode: 0o600 });
    return fs.readFileSync(localKey);
  }
  const valid = (key: unknown): key is string => typeof key === 'string' && key.startsWith('sk-') && tokenValid(key);
  let broken = false;
  let stored = false;
  setAdminQwenKey('');
  if (fs.existsSync(file)) {
    try {
      const bytes = fs.readFileSync(file);
      const cipher = createDecipheriv('aes-256-gcm', master(), bytes.subarray(0, 12));
      cipher.setAuthTag(bytes.subarray(12, 28));
      const value = Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString();
      if (!valid(value) || !official(getQwenBaseUrl(value))) throw Error();
      setAdminQwenKey(value);
      stored = true;
    } catch {
      broken = true;
      console.warn('Model override unavailable. Check server encryption key and file permissions.');
    }
  }
  const status = () => ({
    source: stored ? 'admin' : getQwenApiKey() ? 'environment' : 'none',
    ...(getQwenApiKey() || process.env.DASHSCOPE_BASE_URL?.trim() ? planInfo(getQwenBaseUrl()) : { planMode: undefined, planRegion: undefined }),
    broken,
    model: getQwenModel(),
    visionModel: process.env.QWEN_VISION_MODEL?.trim() || 'qwen-vl-max',
  });
  const route = '/api/admin/model-key';
  app.get(route, admin, (_req, res) => {
    res.json(status());
  });
  let nextTest = 0;
  app.post(route, admin, async (req, res) => {
    if (!req.is('application/json') || req.get('Sec-Fetch-Site') === 'cross-site') return res.sendStatus(403);
    const { action, key } = req.body ?? {};
    if (action === 'remove') {
      try {
        removeQwen();
        return res.json(status());
      } catch {
        return res.status(500).json({ error: 'STORAGE' });
      }
    }
    if (action !== 'test' && action !== 'save') return res.sendStatus(400);
    const candidate = action === 'test' && !key ? getQwenApiKey() : key;
    if (!valid(candidate)) return res.status(400).json({ error: 'INVALID_KEY' });
    const base = getQwenBaseUrl(candidate);
    // Never transmit an administrator's key to an arbitrary proxy or follow redirects.
    if (!official(base)) return res.status(400).json({ error: 'ENDPOINT' });
    if (action === 'test') {
      if (Date.now() < nextTest) return res.status(429).json({ error: 'LIMIT' });
      nextTest = Date.now() + 3000;
      try {
        const r = await fetch(base + '/chat/completions', {
          method: 'POST',
          redirect: 'error',
          signal: AbortSignal.timeout(15000),
          headers: { Authorization: 'Bearer ' + candidate, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: getQwenModel(),
            messages: [{ role: 'user', content: 'Reply OK' }],
            max_tokens: 64,
            stream: false,
          }),
        });
        if (!r.ok) return res.status(502).json(upstreamFailure(r.status));
        const data = await r.json().catch(error => {
          if (!(error instanceof SyntaxError)) throw error;
        });
        if (!data?.choices?.length) return res.status(502).json({ error: 'CONNECTION', reason: 'upstream' });
        return res.json({ ok: true });
      } catch (error) {
        return res.status(502).json(connectionFailure(error));
      }
    }
    try {
      saveQwen(candidate);
      return res.json(status());
    } catch {
      return res.status(500).json({ error: 'STORAGE' });
    }
  });
  function writeEncrypted(destination: string, candidate: string) {
    const tmp = destination + '.' + randomBytes(8).toString('hex');
    try {
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', master(true), iv);
      const payload = Buffer.concat([cipher.update(candidate, 'utf8'), cipher.final()]);
      fs.writeFileSync(tmp, Buffer.concat([iv, cipher.getAuthTag(), payload]), { mode: 0o600, flag: 'wx' });
      fs.renameSync(tmp, destination);
    } catch {
      try {
        fs.rmSync(tmp, { force: true });
      } catch {}
      throw Error('STORAGE');
    }
  }
  function saveQwen(key: string) {
    writeEncrypted(file, key);
    setAdminQwenKey(key);
    stored = true;
    broken = false;
  }
  function removeQwen() {
    fs.rmSync(file, { force: true });
    setAdminQwenKey('');
    stored = broken = false;
    afterRemoval('qwen');
  }

  const providerFile = path.join(dir, '.env.providers-override');
  let records: Overrides = {};
  let unreadable = false;
  if (fs.existsSync(providerFile)) {
    try {
      const bytes = fs.readFileSync(providerFile);
      const cipher = createDecipheriv('aes-256-gcm', master(), bytes.subarray(0, 12));
      cipher.setAuthTag(bytes.subarray(12, 28));
      const data: Overrides = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString());
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error();
      for (const [id, entry] of Object.entries(data)) {
        if (!backups.some(p => p.id === id) || !tokenValid(entry.key) || !modelValid(entry.model)) throw Error();
      }
      records = data;
    } catch {
      unreadable = true; // Block writes so a bad master cannot erase unrelated records.
    }
  }
  current = records;
  const engineFile = path.join(dir, '.env.active-engine');
  let activeEngine: AiEngineId = 'qwen';
  try {
    if (JSON.parse(fs.readFileSync(engineFile, 'utf8'))?.active === 'gemini') activeEngine = 'gemini';
  } catch {
    // Missing or malformed preference uses the default.
  }
  registerAiEngineResolver({
    getActiveEngine: () => activeEngine,
    getGeminiConfig: () => {
      const apiKey = providerKey('gemini', records);
      const model = records.gemini?.model || DEFAULT_GEMINI_MODEL;
      return apiKey ? { apiKey, model, baseUrl: GEMINI_BASE_URL } : null;
    },
  });

  function activate(active: AiEngineId) {
    const tmp = engineFile + '.' + randomBytes(8).toString('hex');
    try {
      fs.writeFileSync(tmp, JSON.stringify({ active }), { mode: 0o600, flag: 'wx' });
      fs.renameSync(tmp, engineFile);
      activeEngine = active;
    } catch {
      try { fs.rmSync(tmp, { force: true }); } catch {}
      throw Error('STORAGE');
    }
  }

  function afterRemoval(id: string) {
    if (id !== activeEngine || providerKey(id, records)) return;
    const next = id === 'qwen' ? 'gemini' : 'qwen';
    if (providerKey(next, records)) activate(next);
  }

  function list() {
    const qwen = status();
    return { providers: [
      { id: 'qwen', label: '通義千問 · DashScope', source: qwen.source, model: qwen.model,
        models: qwenModels.includes(qwen.model) ? qwenModels : [...qwenModels, qwen.model],
        planRegion: qwen.planRegion, keyHint: hint(getQwenApiKey()), planMode: qwen.planMode, broken, activeForSite: activeEngine === 'qwen' },
      ...backups.map(({ id, label, models }) => {
        const key = providerKey(id, records);
        return { id, label, source: records[id] ? 'admin' : key ? 'environment' : 'none',
          model: records[id]?.model ?? models[0], models, keyHint: hint(key), broken: unreadable, activeForSite: activeEngine === id };
      }),
    ] };
  }
  const providers = '/api/admin/model-providers';
  app.get(providers, admin, (_req, res) => res.set('Cache-Control', 'no-store').json(list()));
  const limits = new Map<string, number>();
  app.post(providers, admin, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!req.is('application/json') || req.get('Sec-Fetch-Site') === 'cross-site') return res.sendStatus(403);
    const { action, provider: id, key, model } = req.body ?? {};
    const qwen = id === 'qwen';
    const config = backups.find(p => p.id === id);
    if (!qwen && !config) return res.status(400).json({ error: 'INVALID_PROVIDER' });
    if (action === 'activate') {
      if (!qwen && id !== 'gemini') return res.status(400).json({ error: 'INVALID_PROVIDER' });
      if (!providerKey(id, records)) return res.status(400).json({ error: 'INVALID_KEY' });
      try {
        activate(id);
        return res.json(list());
      } catch {
        return res.status(500).json({ error: 'STORAGE' });
      }
    }
    if (!['save', 'remove', 'test'].includes(action)) return res.sendStatus(400);
    if (model !== undefined && !modelValid(model)) return res.status(400).json({ error: 'INVALID_MODEL' });
    const candidate = action === 'test' && key === undefined ? providerKey(id, records) : key;
    const selected = model ?? (qwen ? getQwenModel() : records[id]?.model ?? config!.models[0]);
    let url = config?.url;
    if (action !== 'remove') {
      if (!(qwen ? valid(candidate) : tokenValid(candidate))) return res.status(400).json({ error: 'INVALID_KEY' });
      if (selected.includes(candidate)) return res.status(400).json({ error: 'INVALID_MODEL' });
      if (qwen) {
        const base = getQwenBaseUrl(candidate);
        if (!official(base)) return res.status(400).json({ error: 'ENDPOINT' });
        url = base + '/chat/completions';
      }
    }
    if (action === 'test') {
      if (Date.now() < (qwen ? nextTest : limits.get(id) ?? 0)) return res.status(429).json({ error: 'LIMIT' });
      if (qwen) nextTest = Date.now() + 3000;
      else limits.set(id, Date.now() + 3000);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (id === 'anthropic') {
        headers['x-api-key'] = candidate;
        headers['anthropic-version'] = '2023-06-01';
      } else headers.Authorization = 'Bearer ' + candidate;
      try {
        const response = await fetch(url!, {
          method: 'POST', headers, redirect: 'error', signal: AbortSignal.timeout(15000),
          body: JSON.stringify({ model: selected, messages: [{ role: 'user', content: 'Reply OK' }], max_tokens: 64 }),
        });
        if (!response.ok) return res.status(502).json(upstreamFailure(response.status));
        return res.json({ ok: true });
      } catch (error) {
        return res.status(502).json(connectionFailure(error));
      }
    }
    try {
      if (qwen) {
        if (action === 'remove') removeQwen();
        else saveQwen(candidate);
      } else {
        if (unreadable) throw Error();
        const updated = { ...records };
        if (action === 'remove') delete updated[id];
        else updated[id] = { key: candidate, model: selected };
        writeEncrypted(providerFile, JSON.stringify(updated));
        current = records = updated;
        if (action === 'remove') afterRemoval(id);
      }
      return res.json(list());
    } catch {
      return res.status(500).json({ error: 'STORAGE' });
    }
  });
}
