// Uygulama ve Android bildirim servisi aynı süzme mantığını kullanır (tek yerde dursun diye).
(function (g) {
  const E = g.Eslestir, A = g.Arama;
  const low = s => (s || '').toLocaleLowerCase('tr-TR');
  // Profilin kategorileri, özel sektör mesafesi ve süresi geçmemiş ilanlar
  function sonuclar(veri, ozel, profil, arama) {
    const kat = new Set(profil.kategoriler || []);
    const ozelListe = kat.has('ozel') && ozel && low(ozel.il) === low(profil.il) ? ozel.ilanlar || [] : [];
    return [...((veri && veri.ilanlar) || []), ...ozelListe]
      .filter(i => kat.has(E.kategori(i)) || (E.kategori(i) === 'diger' && kat.has('memur')))
      .filter(i => arama ? A.eslesir(i, arama) : true)
      .map(i => ({ i, s: E.eslestir(i, profil) }))
      .filter(x => x.i.sektor !== 'ozel' || profil.ozelKapsam === 'il' || !profil.ilce || x.s.ilceAyni)
      .filter(x => x.i.sonBasvuru == null || E.gun(x.i.sonBasvuru) >= 0);
  }
  // Bildirim için: tam uygun ve kullanıcının aradığı işlere uyan ilanlar
  function bildirimListesi(veri, ozel, profil) {
    return sonuclar(veri, ozel, profil).filter(x => x.s.durum === 'uygun' && A.herhangi(x.i, profil.isler))
      .map(x => ({ id: x.i.id, baslik: x.i.baslik, yer: x.i.ilce || x.i.il || '' }));
  }
  g.Radar = { sonuclar, bildirimListesi };
})(typeof window !== 'undefined' ? window : globalThis);
