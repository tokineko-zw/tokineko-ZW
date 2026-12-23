// Never construct Google's redirect URI from forwarded request headers.
export function googleAuthConfig(env: NodeJS.ProcessEnv) {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  const raw = env.APP_URL?.trim();
  if (!clientId || !clientSecret || !raw) return null;
  try {
    const url = new URL(raw);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return null;
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    return { clientId, clientSecret, redirectUri: url.origin + '/api/auth/google/callback' };
  } catch {
    return null;
  }
}
