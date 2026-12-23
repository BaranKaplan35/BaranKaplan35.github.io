// "Ne iş arıyorsun?" araması: Türkçe karakterden bağımsız, eş anlamlı kelimeleri de bulur.
// "kasa" yazan kasiyer ilanlarını, "temizlik" yazan meydancı / kat görevlisi ilanlarını da görür.
(function (g) {
  const sade = s => (s || '').toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâî]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i' }[c]))
    .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

  // Her grup: [görünen ad, eşleşen kelimeler...]
  const GRUPLAR = [
    ['Kasiyer', 'kasiyer', 'kasa', 'vezne', 'tahsilat'],
    ['Satış / mağaza', 'satis', 'reyon', 'magaza', 'tezgahtar', 'pazarlama', 'market', 'perakende'],
    ['Büro / ofis', 'buro', 'ofis', 'sekreter', 'idari', 'evrak', 'veri giris', 'data', 'katip', 'resepsiyon'],
    ['Temizlik', 'temizlik', 'temizlikci', 'hijyen', 'kat gorevlisi', 'meydanci', 'hizmetli', 'destek personeli'],
    ['Garson / servis', 'garson', 'komi', 'barista', 'kafe'],
    ['Mutfak', 'asci', 'mutfak', 'bulasik', 'izgara', 'pastaci', 'firinci', 'kasap'],
    ['Depo / lojistik', 'depo', 'paketleme', 'paketlemeci', 'istif', 'sevkiyat', 'lojistik', 'forklift', 'kurye', 'dagitim'],
    ['Üretim / fabrika', 'uretim', 'operator', 'montaj', 'makine', 'beden iscisi', 'fabrika', 'dikis', 'konfeksiyon', 'kalite'],
    ['Güvenlik', 'guvenlik', 'bekci', 'koruma'],
    ['Sağlık / bakım', 'hemsire', 'saglik', 'hasta bakici', 'ebe', 'bakim elemani', 'yasli bakim', 'eczane'],
    ['Çağrı merkezi', 'cagri merkezi', 'musteri temsilcisi', 'musteri hizmet', 'call center'],
    ['Çocuk / eğitim', 'cocuk', 'kres', 'ogretmen', 'egitmen', 'bakici', 'anaokulu'],
    ['Muhasebe', 'muhasebe', 'on muhasebe', 'finans', 'mali'],
    ['Şoför', 'sofor', 'surucu', 'kurye'],
    ['Teknik / usta', 'elektrik', 'tesisat', 'teknisyen', 'tekniker', 'usta', 'kaynak', 'boya', 'mekanik'],
    ['Bilgisayar / IT', 'bilgisayar', 'bilgi islem', 'yazilim', 'programci', 'grafik'],
    ['Tarım / bahçe', 'tarim', 'bahcivan', 'peyzaj', 'sera', 'ziraat', 'hayvan'],
  ].map(([ad, ...k]) => ({ ad, k }));

  // Bir sorgu kelimesi hangi kelimeleri kapsar?
  function genislet(kelime) {
    const w = sade(kelime);
    if (w.length < 2) return [w];
    const grup = GRUPLAR.find(gr => sade(gr.ad).startsWith(w) || gr.k.some(k => k.startsWith(w) || (w.length >= 4 && w.startsWith(k))));
    return grup ? [w, ...grup.k] : [w];
  }

  // Aranacak metinler ilan başına bir kez hazırlanır; ilanın kendisine yazılmaz ki kayıtlara karışmasın
  const hazirAra = new WeakMap(), hazirMetin = new WeakMap();
  const bir = (m, i, f) => { let v = m.get(i); if (v === undefined) m.set(i, v = f(i)); return v; };
  const metin = i => sade([i.baslik, ...(i.kadrolar || []).map(k => k.unvan + ' ' + (k.bolum || ''))].join(' '));

  // Sorgudaki her kelime ilanda (kendisi ya da eş anlamlısı olarak) geçmeli.
  function eslesir(i, sorgu) {
    const q = sade(sorgu);
    if (!q) return true;
    const m = ' ' + bir(hazirAra, i, metin) + ' ';
    const grup = GRUPLAR.find(gr => sade(gr.ad) === q);
    // kısa eş anlamlılar tam kelime olmalı ("kasa" kasap'ı bulmasın), uzunlar önek olarak yeter
    const tutar = e => e.length >= 5 ? m.includes(' ' + e) : m.includes(' ' + e + ' ');
    if (grup) return grup.k.some(tutar);
    const kel = q.split(' ');
    return kel.every(k => { const [ilk, ...es] = genislet(k); return m.includes(' ' + ilk) || es.some(tutar); });
  }
  // Aranan kelimelerin hepsi ilanın kendi metninde (özet, nitelik, şartlar) geçiyor mu?
  function metinde(i, sorgu) {
    const q = sade(sorgu); if (q.length < 3) return false;
    const m = bir(hazirMetin, i, i => ' ' + sade([i.ozet, i.nitelik, ...(i.ekSartlar || []), i.kurum].filter(Boolean).join(' ')));
    return q.split(' ').every(k => m.includes(' ' + k));
  }
  // Kayıtlı işlerden herhangi biri tutuyorsa
  const herhangi = (i, liste) => !liste || !liste.length || liste.some(s => eslesir(i, s));

  // Yazarken öneri: eşleşen unvanlar (ilan sayısıyla) + grup adları
  function oneriler(ilanlar, sorgu, n = 6) {
    const q = sade(sorgu);
    const say = new Map();
    for (const i of ilanlar) for (const k of i.kadrolar || []) {
      const u = (k.unvan || '').trim(); if (!u || u.length > 60) continue;
      if (q && !genislet(q).some(e => sade(u).includes(e))) continue;
      say.set(u, (say.get(u) || 0) + 1);
    }
    const unvan = [...say].sort((a, b) => b[1] - a[1]).slice(0, n).map(([t, c]) => ({ t, c }));
    const grup = q ? GRUPLAR.filter(gr => sade(gr.ad).includes(q) || gr.k.some(k => k.startsWith(q))).slice(0, 2).map(gr => ({ t: gr.ad, grup: true })) : [];
    return [...grup, ...unvan];
  }
  g.Arama = { eslesir, metinde, herhangi, oneriler, sade, GRUPLAR };
})(window);
