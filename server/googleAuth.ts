// OAuth callback URLs must not depend on forwarded request headers.
function oauthConfig(env: NodeJS.ProcessEnv, provider: 'google' | 'line') {
  const clientId = (provider === 'google' ? env.GOOGLE_CLIENT_ID : env.LINE_CHANNEL_ID)?.trim();
  const clientSecret = (provider === 'google' ? env.GOOGLE_CLIENT_SECRET : env.LINE_CHANNEL_SECRET)?.trim();
  const raw = env.APP_URL?.trim();
  if (!clientId || !clientSecret || !raw) return null;
  try {
    const url = new URL(raw);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return null;
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    return { clientId, clientSecret, redirectUri: url.origin + '/api/auth/' + provider + '/callback' };
  } catch {
    return null;
  }
}

export const googleAuthConfig = (env: NodeJS.ProcessEnv) => oauthConfig(env, 'google');
export function lineAuthConfig(env: NodeJS.ProcessEnv) {
  const config = oauthConfig(env, 'line');
  if (!config || config.clientId === '2013361362') return null; // Shimaolab Messaging API
  return { ...config, offerFriend: env.LINE_OFFER_FRIEND === 'true' };
}

export function lineAuthorizeUrl(config: NonNullable<ReturnType<typeof lineAuthConfig>>, state: string) {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    state,
    scope: 'profile',
  });
  if (config.offerFriend) params.set('bot_prompt', 'normal');
  return 'https://access.line.me/oauth2/v2.1/authorize?' + params;
}
