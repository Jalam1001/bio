/* Service worker for Javed Alam's bio site (GitHub Pages subpath /bio/).
   HTML: network-first (fresh content online, cached copy offline).
   Same-origin static assets: stale-while-revalidate. */
const APP_VERSION = '1.0.17';
const CACHE_NAME = 'javed-alam-bio-v' + APP_VERSION;

const PRECACHE = [
  './',
  './index.html',
  './research-bio.html',
  './site.css',
  './clean.css',
  './fonts/fraunces-500.woff2',
  './fonts/fraunces-500-ext.woff2',
  './fonts/inter-variable.woff2',
  './fonts/inter-variable-ext.woff2',
  './site.js',
  './manifest.webmanifest',
  './ja.svg',
  './cv.pdf',
  './research-bio.pdf',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192-maskable.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png',
  // article poster thumbnails shown on the bio pages (lazy-loaded, so cached ahead for offline)
  './articles/one-binary-four-machines/poster-thumb.jpg',
  './articles/blood-browser-android-agent/poster-thumb.jpg',
  './articles/beyond-the-computing-pyramid/poster-thumb.jpg',
  './articles/engineering-education-ai-agents/poster-thumb.jpg',
  './articles/beyond-the-written-word/poster-thumb.jpg',
  './articles/reopening-the-brains-learning-windows/poster-thumb.jpg',
  './articles/beyond-the-book/poster-thumb.jpg',
  './articles/ai-cognitive-prosthesis/poster-thumb.jpg',
  './articles/adaptogens/poster-thumb.jpg',
  './articles/information-and-the-evolution-of-human-civilization/poster.jpg',
  './articles/muhammad-iqbal/iqbal-poster.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(PRECACHE.map((url) =>
        cache.add(new Request(url, { cache: 'reload' })).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith('javed-alam-bio-') && k !== CACHE_NAME)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isHTML(request) {
  if (request.mode === 'navigate') return true;
  const accept = request.headers.get('accept') || '';
  return accept.includes('text/html');
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.status === 200 && response.type === 'basic') {
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const home = (await cache.match('./index.html')) || (await cache.match('./'));
      if (home) return home;
    }
    return new Response('You are offline and this page has not been saved for offline reading yet.', {
      status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const network = fetch(request).then((response) => {
    if (response && response.status === 200 && (response.type === 'basic' || response.type === 'default')) {
      cache.put(request, response.clone());
    }
    return response;
  }).catch(() => null);
  if (cached) { network; return cached; }
  const response = await network;
  return response || new Response('', { status: 504, statusText: 'Offline' });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;
  if (request.headers.has('range')) return;
  if (isHTML(request)) {
    event.respondWith(networkFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(request));
  }
});

self.addEventListener('message', (event) => {
  if (event.data === 'version' && event.source) event.source.postMessage({ version: APP_VERSION, cache: CACHE_NAME });
});
