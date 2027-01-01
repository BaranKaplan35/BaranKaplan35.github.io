// VR oyunlarının internetsiz açılması. Oyunlar sürümüyle saklanır; yeni sürüm inemezse eskisi açılır.
// sürüm: 5cc06db0e1 14b60815b7 ffebdf40ef 38e93d1474 ac734e81f0 84587ab47c 7ba3c246b2 667f29ba41
importScripts('oyunlar.js');
const C = self.VR_KUTU, OYUN = self.VR_OYUNLAR, KOK = new URL('./', self.location).pathname;
const KABUK = ['./', 'oyunlar.js', 'indir.js', ...Object.keys(self.VR_OYUNLAR).flatMap(k => ['img/' + k + '.jpg', 'img/' + k + '-192.png', k + '/manifest.webmanifest']), ...Object.keys(self.VR_OYUNLAR).map(k => '../bk/vr/' + k + '.jpg'), ...['style.css', 'pages.css', 'kaptorix.css', 'main.js', 'ask.js', 'knowledge.js', 'assets/bk.svg', 'assets/display.woff', 'assets/regular.woff', 'assets/bold.woff'].map(d => '../bk/' + d)];
const yalin = u => u.origin + u.pathname.replace(/index\.html$/, '');
const hangi = u => Object.keys(OYUN).find(k => [KOK + k, KOK + k + '/', KOK + k + '/index.html'].includes(u.pathname));
const anahtar = k => self.location.origin + KOK + k + '/?s=' + OYUN[k].surum;
async function eskisi(c, k) { const l = (await c.keys()).filter(r => new URL(r.url).pathname === KOK + k + '/'); return l.length ? c.match(l[l.length - 1]) : null; }
async function sakla(c, k, r) { await c.put(anahtar(k), r); for (const q of await c.keys()) if (new URL(q.url).pathname === KOK + k + '/' && q.url !== anahtar(k)) await c.delete(q); }
async function oyunAc(k, e) {
  const c = await caches.open(C), var1 = await c.match(anahtar(k)); if (var1) return var1;
  try { const r = await fetch(self.location.origin + KOK + k + '/', { cache: 'no-cache' }); if (r.status === 200) e.waitUntil(sakla(c, k, r.clone())); return r; }
  catch (h) { const o = await eskisi(c, k); if (o) return o; throw h; }
}
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => Promise.all(KABUK.map(d => fetch(d, { cache: 'no-cache' }).then(r => r.ok && c.put(yalin(new URL(d, self.location)), r)).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(x => x.startsWith('bkvr-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { const k = e.data && e.data.sakla && hangi(new URL(e.data.sakla, self.location)); if (!k) return; e.waitUntil(caches.open(C).then(async c => { if (await c.match(anahtar(k))) return; const r = await fetch(self.location.origin + KOK + k + '/'); if (r.status === 200) await sakla(c, k, r); }).catch(() => {})); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  const k = hangi(u); if (k && u.pathname.endsWith('/')) return e.respondWith(oyunAc(k, e));
  const a = yalin(u); const ag = fetch(e.request).then(r => { if (r.status === 200 && !r.redirected) { const y = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(a, y))); } return r; });
  ag.catch(() => {}); e.respondWith(caches.open(C).then(c => c.match(a)).then(o => o ? Promise.race([ag.then(r => r.ok || r.type === 'opaqueredirect' ? r : o), new Promise(r => setTimeout(r, 3500, o))]).catch(() => o) : ag));
});
