/**
 * Aile Bütçesi · Mobil Kokpit Service Worker
 * Strateji: Network-First (Önce Ağ, Yalnızca Çevrimdışıyken Önbellek)
 * Özellik: Sürüm numarası değiştirmeye gerek kalmadan her açılışta sunucudaki
 *          en güncel index.html ve varlıkları getirir, önbelleği arka planda tazeler.
 */

const CACHE_NAME = 'aile-butcesi-network-first-v1';

// Kurulum sırasında önbelleğe alınacak temel uygulama kabuğu dosyaları
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// 1. Install: Beklemeden hemen yeni Service Worker'ı hazırla
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // HTTP önbelleğini atlayarak (no-store) sunucudan en taze kopyaları al
      const freshRequests = CORE_ASSETS.map((url) => new Request(url, { cache: 'no-store' }));
      return cache.addAll(freshRequests).catch(() => cache.addAll(CORE_ASSETS));
    })
  );
});

// 2. Activate: Eski sürüm önbellekleri temizle ve açık tüm sekmelerin kontrolünü anında devral
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    ).then(() => self.clients.claim())
  );
});

// 3. Fetch: Her zaman Önce Ağ (Network-First) stratejisi uygula
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Sadece GET isteklerini ele al; Apps Script POST API çağrılarına dokunma
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Google Apps Script API isteklerini hiçbir zaman önbelleğe alma
  if (url.hostname.includes('script.google.com') || url.hostname.includes('script.googleusercontent.com')) {
    return;
  }

  // Sayfa gezintileri (index.html) ve aynı origin varlıkları için Network-First
  if (req.mode === 'navigate' || url.origin === self.location.origin) {
    event.respondWith(networkFirstStrategy(req));
  }
});

/**
 * Önce sunucudan (tarayıcı HTTP önbelleğini atlayarak) en güncel dosyayı çeker.
 * Başarılı olursa önbelleği sessizce günceller; internet kesikse önbellekten döner.
 */
async function networkFirstStrategy(request) {
  const cache = await caches.open(CACHE_NAME);

  try {
    // Tarayıcının eski HTTP cache'ini baypas etmek için 'no-cache' kullan
    const networkRequest = new Request(request.url, {
      method: 'GET',
      headers: request.headers,
      mode: request.mode === 'navigate' ? 'same-origin' : request.mode,
      credentials: request.credentials,
      redirect: 'follow',
      cache: 'no-cache'
    });

    const networkResponse = await fetch(networkRequest);

    // Sunucudan geçerli yanıt geldiyse önbelleği tazele
    if (networkResponse && networkResponse.ok) {
      cache.put(request, networkResponse.clone());
      if (request.mode === 'navigate') {
        cache.put('./index.html', networkResponse.clone());
      }
    }

    return networkResponse;
  } catch (err) {
    // İnternet tamamen kesikse veya sunucuya ulaşılamıyorsa önbellekteki son sürümü göster
    const cachedMatch = await cache.match(request, { ignoreSearch: true });
    if (cachedMatch) return cachedMatch;

    if (request.mode === 'navigate') {
      const fallbackHtml = (await cache.match('./index.html')) || (await cache.match('./'));
      if (fallbackHtml) return fallbackHtml;
    }

    throw err;
  }
}
