import assert from 'node:assert/strict';
import test from 'node:test';
import { googleAuthConfig, lineAuthConfig, lineAuthorizeUrl } from '../server/googleAuth';

test('Google callback uses the configured origin and rejects partial or ambiguous configuration', () => {
  const config = { GOOGLE_CLIENT_ID: 'client', GOOGLE_CLIENT_SECRET: 'secret', APP_URL: 'https://stage.example.org/' };
  assert.equal(googleAuthConfig(config)?.redirectUri, 'https://stage.example.org/api/auth/google/callback');
  assert.equal(googleAuthConfig({ ...config, GOOGLE_CLIENT_SECRET: ' ' }), null);
  for (const APP_URL of ['', 'http://stage.example.org', 'https://user@example.org', 'https://stage.example.org/path', 'https://stage.example.org/?test=1']) {
    assert.equal(googleAuthConfig({ ...config, APP_URL }), null);
  }
});


test('LINE login uses a pinned callback and only profile access', () => {
  const env = { APP_URL: 'https://stage.example.org/', LINE_CHANNEL_ID: '123456', LINE_CHANNEL_SECRET: 'test-only' };
  const config = lineAuthConfig(env)!;
  const url = new URL(lineAuthorizeUrl(config, 'state123'));
  assert.equal(url.origin, 'https://access.line.me');
  assert.equal(url.searchParams.get('redirect_uri'), 'https://stage.example.org/api/auth/line/callback');
  assert.equal(url.searchParams.get('state'), 'state123');
  assert.equal(url.searchParams.get('scope'), 'profile');
  assert.equal(url.searchParams.has('bot_prompt'), false);
  assert.equal(url.href.includes(env.LINE_CHANNEL_SECRET), false);
  assert.equal(lineAuthConfig({ ...env, LINE_CHANNEL_ID: '2013361362' }), null);
  assert.equal(lineAuthConfig({ ...env, LINE_CHANNEL_SECRET: ' ' }), null);
  assert.equal(lineAuthConfig({ ...env, APP_URL: 'http://stage.example.org' }), null);
  const linked = lineAuthConfig({ ...env, LINE_OFFER_FRIEND: 'true' })!;
  assert.equal(new URL(lineAuthorizeUrl(linked, 'test')).searchParams.get('bot_prompt'), 'normal');
});
