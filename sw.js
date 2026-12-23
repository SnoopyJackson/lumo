// ===== Lumo service worker: offline support =====
// Network first, so new cards show up as soon as there is a connection;
// the cache is the fallback when offline.
// Add each new class file to FILES and bump CACHE.
const CACHE = 'lumo-v1';
const FILES = [
    './',
    'index.html',
    'styles.css',
    'app.js',
    'manifest.json',
    'data/petite_section.json',
    'data/moyenne_section.json',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
    'icons/apple-touch-icon.png',
    'icons/favicon-48.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then(cache => cache.addAll(FILES.map(url => new Request(url, { cache: 'reload' }))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    // Only remove Lumo's own old caches: other apps may share this origin.
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys
                .filter(key => key.startsWith('lumo-') && key !== CACHE)
                .map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

    event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        try {
            const response = await fetch(request);
            if (response.ok) await cache.put(request, response.clone());
            return response;
        } catch (error) {
            const cached = await cache.match(request, { ignoreSearch: true });
            if (cached) return cached;
            if (request.mode === 'navigate') return cache.match('index.html');
            return Response.error();
        }
    })());
});
