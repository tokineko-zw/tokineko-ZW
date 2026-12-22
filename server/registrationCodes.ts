import crypto from 'node:crypto';

const TTL = 10 * 60_000;
type Challenge = { digest: Buffer; expires: number; attempts: number; sent: boolean };

// Single-process, like the JSON member store. Restarts invalidate pending codes.
export function registrationCodes(secret: string) {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.MEMBER_EMAIL_FROM?.trim();
  const enabled = Boolean(key && from);
  const pending = new Map<string, Challenge>();
  const digest = (email: string, code: string) =>
    crypto.createHmac('sha256', secret).update(JSON.stringify(['register', email, code])).digest();

  async function send(email: string, lang: string) {
    if (!enabled) return 'MAIL_UNAVAILABLE';
    const now = Date.now();
    for (const [id, item] of pending) if (item.expires <= now) pending.delete(id);
    const old = pending.get(email);
    if ((old && old.expires - TTL + 60_000 > now) || pending.size >= 2000) return 'TOO_MANY_ATTEMPTS';
    const code = crypto.randomInt(1_000_000).toString().padStart(6, '0');
    const entry = { digest: digest(email, code), expires: now + TTL, attempts: 5, sent: false };
    pending.set(email, entry);
    const [subject, note] = lang === 'ja-JP'
      ? ['登録確認コード', '10分間有効です。第三者に教えないでください。心当たりがない場合は無視してください。']
      : lang === 'zh-CN'
        ? ['注册验证码', '10 分钟内有效，请勿转发。如非本人操作，请忽略。']
        : ['註冊驗證碼', '10 分鐘內有效，請勿轉發。如非本人操作，請忽略。'];
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(8000),
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [email], subject: 'TOKINEKO · ' + subject, text: subject + ' ' + code + '\n' + note }),
      });
      if (!response.ok) throw new Error('delivery');
      entry.sent = true;
      return null;
    } catch {
      pending.delete(email);
      return 'MAIL_UNAVAILABLE';
    }
  }

  function consume(email: string, code: unknown) {
    const entry = pending.get(email);
    if (!entry?.sent || entry.expires <= Date.now() || entry.attempts < 1) return false;
    entry.attempts--;
    if (typeof code !== 'string' || !/^\d{6}$/.test(code) ||
        !crypto.timingSafeEqual(entry.digest, digest(email, code))) return false;
    pending.delete(email);
    return true;
  }
  return { enabled, send, consume };
}
