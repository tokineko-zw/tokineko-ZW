import assert from 'node:assert/strict';
import test from 'node:test';
import { googleAuthConfig } from '../server/googleAuth';

test('Google callback uses the configured origin and rejects partial or ambiguous configuration', () => {
  const config = { GOOGLE_CLIENT_ID: 'client', GOOGLE_CLIENT_SECRET: 'secret', APP_URL: 'https://stage.example.org/' };
  assert.equal(googleAuthConfig(config)?.redirectUri, 'https://stage.example.org/api/auth/google/callback');
  assert.equal(googleAuthConfig({ ...config, GOOGLE_CLIENT_SECRET: ' ' }), null);
  for (const APP_URL of ['', 'http://stage.example.org', 'https://user@example.org', 'https://stage.example.org/path', 'https://stage.example.org/?test=1']) {
    assert.equal(googleAuthConfig({ ...config, APP_URL }), null);
  }
});
