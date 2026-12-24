const CACHE = 'lisvela-shell-__VERSION__';
const ASSETS = /*__PRECACHE__*/ [];
const scope = new URL(self.registration.scope).pathname;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('lisvela-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    const pages = ['', 'index.html', 'app.html', 'privacy.html', 'support.html'].map(page => scope + page);
    if (!pages.includes(url.pathname)) return;
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE);
      const page = [scope + 'app.html', scope + 'privacy.html', scope + 'support.html'].includes(url.pathname) ? url.pathname : scope + 'index.html';
      return (await cache.match(page)) || Response.error();
    }));
    return;
  }
  if (ASSETS.includes(url.pathname)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(url.pathname)) || fetch(request)));
  }
});
