// Uygulama ve Android bildirim servisi aynı süzme mantığını kullanır (tek yerde dursun diye).
(function (g) {
  const E = g.Eslestir, A = g.Arama;
  const low = s => (s || '').toLocaleLowerCase('tr-TR');
  // Yakın ilçeler (komşu / kısa ulaşım). Tablosu olmayan illerde "yakını" bütün il demektir.
  const KOMSU = {
    'İzmir': {
      Menemen: ['Çiğli', 'Aliağa', 'Foça', 'Karşıyaka'], Çiğli: ['Menemen', 'Karşıyaka', 'Bayraklı'], Aliağa: ['Menemen', 'Foça', 'Bergama'],
      Foça: ['Menemen', 'Aliağa'], Karşıyaka: ['Çiğli', 'Bayraklı', 'Bornova', 'Menemen'], Bayraklı: ['Karşıyaka', 'Bornova', 'Konak', 'Çiğli'],
      Bornova: ['Bayraklı', 'Konak', 'Buca', 'Kemalpaşa', 'Karşıyaka'], Konak: ['Bayraklı', 'Bornova', 'Buca', 'Karabağlar', 'Balçova'],
      Buca: ['Konak', 'Bornova', 'Karabağlar', 'Gaziemir', 'Kemalpaşa', 'Torbalı'], Karabağlar: ['Konak', 'Buca', 'Gaziemir', 'Balçova', 'Narlıdere'],
      Gaziemir: ['Karabağlar', 'Buca', 'Menderes', 'Narlıdere'], Balçova: ['Konak', 'Narlıdere', 'Karabağlar'], Narlıdere: ['Balçova', 'Güzelbahçe', 'Gaziemir', 'Karabağlar'],
      Güzelbahçe: ['Narlıdere', 'Urla', 'Seferihisar'], Urla: ['Güzelbahçe', 'Çeşme', 'Karaburun', 'Seferihisar'], Çeşme: ['Urla', 'Karaburun'], Karaburun: ['Urla', 'Çeşme'],
      Seferihisar: ['Urla', 'Güzelbahçe', 'Menderes'], Menderes: ['Gaziemir', 'Seferihisar', 'Torbalı', 'Selçuk'], Torbalı: ['Menderes', 'Buca', 'Kemalpaşa', 'Bayındır', 'Selçuk'],
      Kemalpaşa: ['Bornova', 'Buca', 'Torbalı'], Bayındır: ['Torbalı', 'Tire', 'Ödemiş'], Tire: ['Bayındır', 'Selçuk', 'Ödemiş', 'Torbalı'], Selçuk: ['Torbalı', 'Menderes', 'Tire'],
      Ödemiş: ['Tire', 'Bayındır', 'Kiraz', 'Beydağ'], Kiraz: ['Ödemiş', 'Beydağ'], Beydağ: ['Ödemiş', 'Kiraz'], Bergama: ['Aliağa', 'Dikili', 'Kınık'], Dikili: ['Bergama'], Kınık: ['Bergama'],
    },
    'Manisa': {
      Yunusemre: ['Şehzadeler', 'Saruhanlı', 'Turgutlu'], Şehzadeler: ['Yunusemre', 'Saruhanlı', 'Turgutlu'], Akhisar: ['Gölmarmara', 'Kırkağaç', 'Saruhanlı', 'Gördes'],
      Salihli: ['Alaşehir', 'Ahmetli', 'Köprübaşı', 'Gölmarmara', 'Kula'], Turgutlu: ['Ahmetli', 'Saruhanlı', 'Yunusemre', 'Şehzadeler'], Saruhanlı: ['Yunusemre', 'Şehzadeler', 'Akhisar', 'Gölmarmara', 'Turgutlu'],
      Alaşehir: ['Salihli', 'Sarıgöl'], Soma: ['Kırkağaç'], Kırkağaç: ['Soma', 'Akhisar'], Gölmarmara: ['Akhisar', 'Saruhanlı', 'Salihli', 'Ahmetli'], Ahmetli: ['Salihli', 'Turgutlu', 'Gölmarmara'],
      Demirci: ['Gördes', 'Köprübaşı', 'Selendi'], Gördes: ['Akhisar', 'Demirci', 'Köprübaşı'], Kula: ['Salihli', 'Selendi', 'Köprübaşı'], Sarıgöl: ['Alaşehir'], Selendi: ['Kula', 'Demirci'], Köprübaşı: ['Gördes', 'Demirci', 'Kula', 'Salihli'],
    },
    'Kocaeli': {
      İzmit: ['Derince', 'Kartepe', 'Başiskele', 'Körfez'], Derince: ['İzmit', 'Körfez'], Körfez: ['Derince', 'Dilovası', 'İzmit'], Dilovası: ['Gebze', 'Körfez'],
      Gebze: ['Darıca', 'Çayırova', 'Dilovası'], Darıca: ['Gebze', 'Çayırova'], Çayırova: ['Gebze', 'Darıca'], Başiskele: ['İzmit', 'Kartepe', 'Gölcük'],
      Kartepe: ['İzmit', 'Başiskele'], Gölcük: ['Başiskele', 'Karamürsel'], Karamürsel: ['Gölcük'], Kandıra: ['İzmit'],
    },
    'Bursa': {
      Osmangazi: ['Yıldırım', 'Nilüfer', 'Mudanya', 'Gürsu'], Yıldırım: ['Osmangazi', 'Gürsu', 'Kestel'], Nilüfer: ['Osmangazi', 'Mudanya'], Gürsu: ['Kestel', 'Yıldırım', 'Osmangazi'],
      Kestel: ['Gürsu', 'Yıldırım', 'İnegöl'], İnegöl: ['Kestel', 'Yenişehir'], Yenişehir: ['İnegöl', 'İznik'], İznik: ['Orhangazi', 'Yenişehir'], Orhangazi: ['Gemlik', 'İznik'],
      Gemlik: ['Orhangazi', 'Osmangazi', 'Mudanya'], Mudanya: ['Nilüfer', 'Osmangazi', 'Gemlik'], Karacabey: ['Mustafakemalpaşa', 'Nilüfer'], Mustafakemalpaşa: ['Karacabey'],
      Orhaneli: ['Keles', 'Harmancık', 'Büyükorhan'], Keles: ['Orhaneli'], Harmancık: ['Orhaneli', 'Büyükorhan'], Büyükorhan: ['Orhaneli', 'Harmancık'],
    },
  };
  const ILCELER = { 'İstanbul': ["Adalar", "Arnavutköy", "Ataşehir", "Avcılar", "Bağcılar", "Bahçelievler", "Bakırköy", "Başakşehir", "Bayrampaşa", "Beşiktaş", "Beykoz", "Beylikdüzü", "Beyoğlu", "Büyükçekmece", "Çatalca", "Çekmeköy", "Esenler", "Esenyurt", "Eyüpsultan", "Fatih", "Gaziosmanpaşa", "Güngören", "Kadıköy", "Kağıthane", "Kartal", "Küçükçekmece", "Maltepe", "Pendik", "Sancaktepe", "Sarıyer", "Silivri", "Sultanbeyli", "Sultangazi", "Şile", "Şişli", "Tuzla", "Ümraniye", "Üsküdar", "Zeytinburnu"], 'Ankara': ["Akyurt", "Altındağ", "Ayaş", "Bala", "Beypazarı", "Çamlıdere", "Çankaya", "Çubuk", "Elmadağ", "Etimesgut", "Evren", "Gölbaşı", "Güdül", "Haymana", "Kahramankazan", "Kalecik", "Keçiören", "Kızılcahamam", "Mamak", "Nallıhan", "Polatlı", "Pursaklar", "Sincan", "Şereflikoçhisar", "Yenimahalle"] };
  // İlçe listesi bilinen illerde seçim kutusu gösterilir; yazım hatası yüzünden ilan kaçmasın
  function ilceler(il) {
    const k = Object.keys(KOMSU).find(x => low(x) === low(il)); if (k) return Object.keys(KOMSU[k]).sort((a, b) => a.localeCompare(b, 'tr'));
    return ILCELER[Object.keys(ILCELER).find(x => low(x) === low(il))] || [];
  }
  function yakinlar(il, ilce) {
    const t = Object.entries(KOMSU).find(([k]) => low(k) === low(il)); if (!t) return [];
    const e = Object.entries(t[1]).find(([k]) => low(k) === low(ilce)); return e ? e[1] : [];
  }
  // Kamu ilanı: varsayılan olarak yalnızca kullanıcının ilindekiler; "turkiye" seçilirse hepsi.
  // İli belirtilmemiş ya da Türkiye geneli ilanlar her zaman gösterilir.
  function kamuYerTutar(i, profil) {
    if ((profil.kamuKapsam || 'il') === 'turkiye') return true;
    if (E.cokIlli(i)) return E.yerelYerler(i, profil).length > 0 || !i.yerlerTam || !['il', 'ilce'].includes(i.ikamet);
    if (!i.il || /türkiye|tüm iller|genel/i.test(i.il)) return true;
    return low(i.il) === low(profil.il);
  }
  // Özel sektör ilanı seçilen mesafeye giriyor mu?  ilce | yakin | il
  function mesafeTutar(i, profil, s) {
    if (i.sektor !== 'ozel') return kamuYerTutar(i, profil);
    if (!profil.ilce) return true;
    const k = profil.ozelKapsam || 'yakin';
    if (k === 'il') return true;
    if (s.ilceAyni) return true;
    if (k !== 'yakin') return false;
    // Komşuluk tablosu olmayan illerde (şimdilik İstanbul, Ankara) "yakını" tüm il demek
    if (!Object.keys(KOMSU).some(x => low(x) === low(profil.il))) return true;
    return yakinlar(profil.il, profil.ilce).some(y => low(y) === low(i.ilce));
  }
  // Profilin kategorileri, özel sektör mesafesi ve süresi geçmemiş ilanlar
  function sonuclar(veri, ozel, profil, arama) {
    const kat = new Set(profil.kategoriler || []);
    const ozelListe = kat.has('ozel') && ozel && low(ozel.il) === low(profil.il) ? ozel.ilanlar || [] : [];
    return [...((veri && veri.ilanlar) || []), ...ozelListe]
      .filter(i => kat.has(E.kategori(i)) || (E.kategori(i) === 'diger' && kat.has('memur')))
      .filter(i => arama ? A.eslesir(i, arama) : true)
      .map(i => ({ i, s: E.eslestir(i, profil) }))
      .filter(x => mesafeTutar(x.i, profil, x.s))
      .filter(x => x.i.sonBasvuru == null || E.gun(x.i.sonBasvuru) >= 0);
  }
  // Kullanıcıyı ilgilendiren güncel ÖSYM duyuruları (tercih dönemi 60 gün, sınav başvurusu 45 gün, sonuç 20 gün)
  function duyurular(veri, profil) {
    if (!(profil.kategoriler || []).includes('kpss')) return [];
    const sev = ['lise', 'lise', 'lise', 'onlisans', 'lisans', 'lisans'][profil.egitim] || 'lise';
    const gun = d => d ? (Date.now() - new Date(d + 'T12:00:00')) / 864e5 : 999;
    const uygun = ((veri && veri.duyurular) || []).filter(d => {
      if (d.seviye === 'engelli' && !(profil.ozelDurum || []).includes('engelli')) return false;
      if (d.tip === 'tercih') return gun(d.yayim) <= 60;
      if (d.tip === 'sonuc') return gun(d.yayim) <= 20;
      if (d.tip === 'sinav') return gun(d.yayim) <= 45 && (!d.seviye || d.seviye === sev || d.seviye === 'engelli');
      return false;
    });
    // ÖSYM aynı dönem için birkaç sayfa açıyor (kılavuz, tercihlerin alınması...): dönem başına bir duyuru yeter, işlemin yapıldığı sayfa öncelikli
    const secilen = new Map();
    for (const d of uygun) {
      const a = donem(d) ? d.tip + donem(d) : d.id, islem = /alınması/i.test(d.baslik);
      if (!secilen.has(a) || (islem && !/alınması/i.test(secilen.get(a).baslik))) secilen.set(a, d);
    }
    return [...secilen.values()];
  }
  const donem = d => (String(d.baslik).match(/KPSS[- ]?(\d{4}\/\d+)/i) || [])[1] || '';
  // "KPSS-2026/2: Bazı Kamu Kurum ve Kuruluşlarının Kadro ve Pozisyonlarına Yerleştirme Yapmak İçin..." yerine kısa ad
  const duyuruAdi = d => !donem(d) ? d.baslik : d.tip === 'tercih' ? `KPSS-${donem(d)} tercihleri` : d.tip === 'sonuc' ? `KPSS-${donem(d)} yerleştirme sonuçları` : d.baslik;
  // Bildirim için: tam uygun ve aranan işlere uyan ilanlar
  const uygunlar = (veri, ozel, p) => sonuclar(veri, ozel, p).filter(x => x.s.durum === 'uygun' && A.herhangi(x.i, p.isler));
  // Kaydedilen ilanın bitmesine 2 gün ya da daha az kaldıysa hatırlat
  const hatirlatmalar = takip => (takip || []).map(t => ({ t, g: E.gun(t.s) })).filter(x => x.g != null && x.g >= 0 && x.g <= 2)
    .map(({ t, g: n }) => ({ id: 'son:' + t.id, baslik: (n === 0 ? 'Son gün bugün: ' : `Son ${n} gün: `) + t.b, yer: t.y || '' }));
  // Telefonda kayıtlı diğer kişiler (anne, kardeş...) için yeni çıkanlar; "bilinen" uygulamada zaten görülenlerdir
  const yakinIlanlari = (veri, ozel, l) => (l || []).flatMap(y => {
    const b = new Set(y.bilinen || []);
    return uygunlar(veri, ozel, y.profil).filter(x => !b.has(x.i.id)).map(x => ({ id: y.id + ':' + x.i.id, baslik: `${y.ad} için: ${x.i.baslik}`, yer: bildirimYeri(x.i, y.profil) }));
  });
  const bildirimYeri = (i, p) => E.cokIlli(i) ? (E.yerelYerler(i, p).length ? p.il : 'Birçok il') : i.ilce || i.il || '';
  function bildirimListesi(veri, ozel, profil) {
    return hatirlatmalar(profil.takip).concat(uygunlar(veri, ozel, profil)
      .map(x => ({ id: x.i.id, baslik: x.i.baslik, yer: bildirimYeri(x.i, profil) })))
      .concat(yakinIlanlari(veri, ozel, profil.yakinlar))
      .concat(duyurular(veri, profil).map(d => ({ id: d.id, baslik: 'ÖSYM: ' + duyuruAdi(d), yer: '' })));
  }
  g.GuzelIsim = { ilceler, sonuclar, uygunlar, bildirimListesi, yakinlar, duyurular, duyuruAdi, kamuYerTutar };
  g.Radar = g.GuzelIsim; // telefonunda eski uygulama kalanlar için; herkes yenisine geçince silinebilir
})(typeof window !== 'undefined' ? window : globalThis);
