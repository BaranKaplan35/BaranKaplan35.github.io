// Oyunları cihaza indirir; internetsiz açılmayı sw.js sağlar. Gözlükte kendiliğinden başlar.
(function () {
  var O = self.VR_OYUNLAR, K = Object.keys(O), kutu = document.getElementById('vrKutu'), yazi = document.getElementById('vrDurum'), dugme = document.getElementById('vrIndir');
  if (!('serviceWorker' in navigator) || !('caches' in window)) return;
  navigator.serviceWorker.register('sw.js').catch(function () {});
  var kok = new URL('./', location.href).href, en = function () { return document.documentElement.lang === 'en'; };
  function adres(k) { return kok + k + '/?s=' + O[k].surum; }
  function durum(anahtar, n) {
    var t = window.PORTFOLIO_DATA.ui[en() ? 'en' : 'tr'][anahtar];
    if (n === undefined) { yazi.setAttribute('data-i18n', anahtar); yazi.textContent = t; }
    else { yazi.removeAttribute('data-i18n'); yazi.textContent = t + (en() ? ' ' + n + '%' : ' %' + n); }
  }
  function bitti() { dugme.hidden = true; kutu.classList.add('tamam'); durum('vrIndi'); }
  async function eksik(c) { var l = []; for (var k of K) if (!(await c.match(adres(k)))) l.push(k); return l; }
  async function indir() {
    dugme.hidden = true;
    try {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      var c = await caches.open(self.VR_KUTU), l = await eksik(c), top = l.reduce(function (a, k) { return a + O[k].boy; }, 0), inen = 0;
      durum('vrIniyor', 0);
      for (var k of l) {
        var r = await fetch(kok + k + '/', { cache: 'no-cache' }); if (!r.ok || !r.body) throw new Error(k);
        var oku = r.body.getReader(), p = [], q;
        while (!(q = await oku.read()).done) { p.push(q.value); inen += q.value.length; durum('vrIniyor', Math.min(99, Math.round(inen / top * 100))); }
        await c.put(adres(k), new Response(new Blob(p), { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
      }
      if ((await eksik(c)).length) throw new Error('eksik'); bitti();
    } catch (e) { durum('vrInmedi'); dugme.hidden = false; }
  }
  dugme.addEventListener('click', indir);
  caches.open(self.VR_KUTU).then(eksik).then(function (l) { kutu.hidden = false; if (!l.length) bitti(); else if (/OculusBrowser|Quest/i.test(navigator.userAgent) && navigator.onLine) indir(); });
})();
