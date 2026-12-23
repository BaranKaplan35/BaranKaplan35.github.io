// Çevrimdışı çalışma. Uygulama dosyaları önce sunucudan istenir (değişmediyse hızlı 304); internet yoksa ya da
// 4 saniyede cevap gelmezse telefondaki kopya açılır. İlan verisine (veri/) ve APK'ya (indir/) karışmaz:
// veriyi uygulama kendisi "guzelisim-veri" önbelleğinde tutuyor (uygulama.js).
const C = 'guzelisim-v33', VERI = 'guzelisim-veri';
const DOSYALAR = ['./', 'eslestir.js', 'arama.js', 'ortak.js', 'kart.js', 'uygulama.js', 'ikon.svg', 'manifest.json', 'ikon-192.png', '../fontlar/plex.css',
  ...['latin', 'latin-ext'].flatMap(a => [400, 500, 600].map(k => `../fontlar/ibm-plex-sans-${a}-${k}-normal.woff2`))];
// ?v= ve ?t= gibi ekler atılır: aynı dosyanın her adresi için ayrı kopya birikmesin
const anahtar = u => u.origin + u.pathname.replace(/index\.html$/, '');
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => Promise.all(DOSYALAR.map(d => fetch(d, { cache: 'no-cache' }).then(r => { if (r.ok) return c.put(anahtar(new URL(d, location)), r); throw new Error(d); })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => /^(guzelisim|radar|ilan)/.test(x) && x !== C && x !== VERI).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /\/(veri|indir)\//.test(u.pathname)) return;
  const a = anahtar(u);
  const ag = Promise.all([caches.open(C), fetch(e.request, { cache: 'no-cache' })]).then(([c, r]) => { if (r.status === 200) c.put(a, r.clone()); return r; });
  e.waitUntil(ag.catch(() => {}));
  e.respondWith(caches.open(C).then(c => c.match(a)).then(eski => {
    if (!eski) return ag;
    return Promise.race([ag.then(r => (r.ok ? r : eski)), new Promise(r => setTimeout(r, 4000, eski))]).catch(() => eski);
  }));
});
