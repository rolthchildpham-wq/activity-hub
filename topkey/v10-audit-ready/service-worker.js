const CACHE_NAME = 'topkey-hub-VNext-2026.12.18-v10-audit-ready';
const ASSETS = [
  './',
  './index.html',
  './system-admin.html',
  './release-manifest.json',
  './assets/css/styles.css',
  './assets/js/firebase-config.js',
  './assets/js/rule-engine.js',
  './assets/js/rbac.js',
  './assets/js/storage.js',
  './assets/js/smart-scheduler.js',
  './assets/js/test-data-builder.js',
  './assets/js/h139-extensions.js',
  './assets/js/app.js'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((c) => c || fetch(e.request).catch(() => caches.match('./index.html'))));
});
