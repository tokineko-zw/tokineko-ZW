import { randomBytes, createCipheriv, createDecipheriv, createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, RequestHandler } from 'express';
import { getQwenApiKey, getQwenModel, getQwenBaseUrl, setAdminQwenKey } from './qwenClient';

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
  const valid = (key: unknown): key is string => typeof key === 'string' && /^sk-[A-Za-z0-9_-]{12,240}$/.test(key);
  const official = (base: string) =>
    /^https:\/\/(dashscope(-intl|-us)?\.aliyuncs\.com\/compatible-mode|coding(-intl)?\.dashscope\.aliyuncs\.com)\/v1$/.test(
      base,
    );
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
        fs.rmSync(file, { force: true });
        setAdminQwenKey('');
        stored = broken = false;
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
    const tmp = file + '.' + randomBytes(8).toString('hex');
    try {
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', master(true), iv);
      const payload = Buffer.concat([cipher.update(candidate, 'utf8'), cipher.final()]);
      fs.writeFileSync(tmp, Buffer.concat([iv, cipher.getAuthTag(), payload]), { mode: 0o600, flag: 'wx' });
      fs.renameSync(tmp, file);
      setAdminQwenKey(candidate);
      stored = true;
      broken = false;
      return res.json(status());
    } catch {
      try {
        fs.rmSync(tmp, { force: true });
      } catch {}
      return res.status(500).json({ error: 'STORAGE' });
    }
  });
}
