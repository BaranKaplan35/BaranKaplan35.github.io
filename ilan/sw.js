// Çevrimdışı önbellek: her dosya önce sunucuya sorulur (değişmediyse hızlı 304), internet yoksa önbellekten gelir.
const C = 'guzelisim-v25';
const DOSYALAR = ['./', 'index.html', 'eslestir.js', 'arama.js', 'ortak.js', 'kart.js', 'uygulama.js', 'ikon.svg', 'manifest.json', 'ikon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(DOSYALAR))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
