// Preloaded exclusively into the isolated test child, never into the application.
import { writeFileSync } from 'node:fs';
globalThis.fetch = async (input, init) => {
  const url = String(input);
  if (url === 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions') {
    return init.headers.Authorization === 'Bearer sk-isolated-model-test'
      ? Response.json({ choices: [{ message: { content: 'OK' } }] })
      : Response.json({ error: 'Invalid' }, {status:401});
  }
  if (url === 'https://api.resend.com/emails') {
    const { to, text } = JSON.parse(init.body);
    if (to[0] === 'fail@example.org') return Response.json({}, { status: 503 });
    writeFileSync('mail.json', JSON.stringify({ email: to[0], code: text.match(/\d{6}/)[0] }));
    return Response.json({ id: 'mock' });
  }
  if (url === 'https://oauth2.googleapis.com/token') {
    return Response.json({ access_token: init.body.get('code') });
  }
  if (url === 'https://openidconnect.googleapis.com/v1/userinfo') {
    const sub = init.headers.Authorization.slice(7);
    return Response.json({ sub, email: sub + '@example.org', email_verified: sub !== 'unverified' });
  }
  if (url === 'https://api.line.me/oauth2/v2.1/token') {
    return Response.json({ access_token: init.body.get('code') });
  }
  if (url === 'https://api.line.me/v2/profile') {
    return Response.json({ userId: init.headers.Authorization.slice(7), displayName: 'Test' });
  }
  throw new Error('Unexpected network request in isolated tests');
};
