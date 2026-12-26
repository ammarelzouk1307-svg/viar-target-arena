'use strict';

const CACHE_NAME = 'viar-games-v2';
const APP_SCOPE = new URL('./', self.registration.scope);

const FILES_TO_CACHE = [
  './',
  './index.html',
  './target.html',
  './bottle.html',
  './shadows.html',
  './assets/shadow-sprites.webp',
  './manifest.webmanifest',
  './viar-192.png',
  './viar-512.png'
];

// Install: cache the app shell and wait until the files are saved.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(FILES_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

// Activate: remove only older VIAR caches, not caches belonging to other sites.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('viar-games-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Network first for fresh pages; use the saved app files when offline.
self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(APP_SCOPE.pathname)) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;

        if (request.mode === 'navigate') {
          const home = await caches.match('./index.html');
          if (home) return home;
        }

        return new Response('غير متصل بالإنترنت والملف غير محفوظ بعد.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
  );
});
