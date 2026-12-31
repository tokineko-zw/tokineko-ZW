const CACHE_NAME = 'tokineko-pwa-v1';
const STATIC_FILES = ['/manifest.webmanifest', '/favicon.svg', '/apple-touch-icon.png'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(['/', ...STATIC_FILES].map(path =>
      new Request(path, { cache: 'reload', redirect: 'error' })
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith('tokineko-pwa-') && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function serve(event, navigation) {
  const { request } = event;
  const cache = await caches.open(CACHE_NAME).catch(() => null);
  if (!navigation && cache) {
    const hit = await cache.match(request).catch(() => null);
    if (hit) return hit;
  }

  let response;
  try {
    response = await fetch(request, navigation ? { cache: 'no-cache' } : {});
  } catch (error) {
    if (!navigation || !cache) throw error;
    return await cache.match(request) || await cache.match('/') || Response.error();
  }

  const html = response.headers.get('content-type')?.startsWith('text/html');
  if (cache && response.status === 200 && !response.redirected && (!navigation || html)
      && !/no-store|private/i.test(response.headers.get('cache-control') || '')) {
    event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
  }
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (/^\/(api(?:\/|$)|admin|(?:terms|privacy|refund)(?:\/|$))/i.test(path)) return;

  const navigation = request.mode === 'navigate';
  if (navigation || path.startsWith('/assets/') || STATIC_FILES.includes(path)) {
    event.respondWith(serve(event, navigation));
  }
});
