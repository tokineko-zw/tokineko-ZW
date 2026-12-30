import { randomBytes, createCipheriv, createDecipheriv, createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, RequestHandler } from 'express';
import { getQwenApiKey, getQwenModel, getQwenBaseUrl, setAdminQwenKey } from './qwenClient';

const backups = [
  { id: 'openai', label: 'OpenAI', env: 'OPENAI_API_KEY', model: 'gpt-4.1-mini', url: 'https://api.openai.com/v1/chat/completions' },
  { id: 'anthropic', label: 'Anthropic Claude', env: 'ANTHROPIC_API_KEY', model: 'claude-sonnet-4-20250514', url: 'https://api.anthropic.com/v1/messages' },
  { id: 'gemini', label: 'Google Gemini', env: 'GEMINI_API_KEY', model: 'gemini-2.5-flash', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions' },
  { id: 'deepseek', label: 'DeepSeek', env: 'DEEPSEEK_API_KEY', model: 'deepseek-chat', url: 'https://api.deepseek.com/v1/chat/completions' },
  { id: 'openrouter', label: 'OpenRouter', env: 'OPENROUTER_API_KEY', model: 'openai/gpt-4.1-mini', url: 'https://openrouter.ai/api/v1/chat/completions' },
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

function endpointMode(base: string) {
  if (/^https:\/\/coding(-intl)?\.dashscope\.aliyuncs\.com(\/v1)?$/.test(base)) return 'coding-plan';
  if (/^https:\/\/dashscope(-intl|-us)?\.aliyuncs\.com\/compatible-mode\/v1$/.test(base)) return 'standard';
  return 'custom';
}

function planMode(candidate: string) {
  if (candidate || process.env.DASHSCOPE_BASE_URL?.trim()) return endpointMode(getQwenBaseUrl(candidate));
}

const official = (base: string) => endpointMode(base) !== 'custom' ||
  /^https:\/\/token-plan\.(cn-beijing|ap-southeast-1)\.maas\.aliyuncs\.com\/compatible-mode\/v1$/.test(base);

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
    planMode: planMode(getQwenApiKey()),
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
            max_tokens: 8,
            stream: false,
          }),
        });
        if (!r.ok || !(await r.json()).choices?.length) throw Error();
        return res.json({ ok: true });
      } catch {
        return res.status(502).json({ error: 'CONNECTION' });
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
  function list() {
    const qwen = status();
    return { providers: [
      { id: 'qwen', label: '通義千問 · DashScope', source: qwen.source, model: qwen.model,
        keyHint: hint(getQwenApiKey()), planMode: qwen.planMode, broken, activeForSite: true },
      ...backups.map(({ id, label, model }) => {
        const key = providerKey(id, records);
        return { id, label, source: records[id] ? 'admin' : key ? 'environment' : 'none',
          model: records[id]?.model ?? model, keyHint: hint(key), broken: unreadable, activeForSite: false };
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
    if (!['save', 'remove', 'test'].includes(action)) return res.sendStatus(400);
    if (model !== undefined && !modelValid(model)) return res.status(400).json({ error: 'INVALID_MODEL' });
    const candidate = action === 'test' && key === undefined ? providerKey(id, records) : key;
    const selected = model ?? (qwen ? getQwenModel() : records[id]?.model ?? config!.model);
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
          body: JSON.stringify({ model: selected, messages: [{ role: 'user', content: 'Reply OK' }], max_tokens: 8 }),
        });
        if (!response.ok) throw Error();
        return res.json({ ok: true });
      } catch {
        return res.status(502).json({ error: 'CONNECTION' });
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
      }
      return res.json(list());
    } catch {
      return res.status(500).json({ error: 'STORAGE' });
    }
  });
}
