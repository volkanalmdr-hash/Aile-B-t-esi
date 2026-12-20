/**
 * Aile Bütçesi · Mobil Kokpit — Service Worker (sw.js)
 *
 * Versiyon değiştirmeye gerek kalmadan her zaman en güncel dosyaları sunan
 * Network-First (Önce Ağ) stratejisi.
 * - İnternet varken: Her zaman sunucudan taze dosyayı çeker ve önbelleği günceller.
 * - İnternet yokken: Önbellekteki son çalışan sürümü sunar.
 * - API istekleri (script.google.com): Asla önbelleğe alınmaz.
 */

const CACHE_NAME = 'aile-butcesi-runtime';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  // Yeni Service Worker'ı beklemeden anında aktif et
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS).catch(() => {});
    })
  );
});

self.addEventListener('activate', (event) => {
  // Açık olan tüm sekmelerin kontrolünü anında devral
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Sadece GET isteklerini işle (POST/API istekleri doğrudan ağa gider)
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Google Apps Script API ve diğer harici API isteklerini önbelleğe alma
  if (
    url.hostname.includes('script.google.com') ||
    url.hostname.includes('script.googleusercontent.com')
  ) {
    return;
  }

  // Aynı origin dosyalar (index.html, manifest.json, ikonlar vb.) için Network-First
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(req, copy).catch(() => {});
            });
          }
          return networkResponse;
        })
        .catch(() => {
          return caches.match(req).then((cached) => {
            if (cached) return cached;
            if (req.mode === 'navigate') return caches.match('./index.html');
          });
        })
    );
    return;
  }

  // Google Fonts gibi harici statik varlıklar için Stale-While-Revalidate
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(req, copy).catch(() => {});
            });
          }
          return networkResponse;
        })
        .catch(() => cached);

      return cached || fetchPromise;
    })
  );
});
