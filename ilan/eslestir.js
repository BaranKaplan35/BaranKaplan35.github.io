// İlan ile kullanıcı profilini karşılaştırır. Yapay zekâ çağırmaz; telefonda anında çalışır.
// Sonuç: { durum: 'uygun' | 'belki' | 'degil', nedenler: [{t, k:'ok'|'q'|'x'}], kadrolar: [...] }
(function (g) {
  const SEV = { ilkokul: 0, ortaokul: 1, lise: 2, onlisans: 3, lisans: 4, yukseklisans: 5 };
  const SEV_AD = ['İlkokul', 'Ortaokul', 'Lise', 'Ön lisans', 'Lisans', 'Yüksek lisans'];
  const low = s => (s || '').toLocaleLowerCase('tr-TR').trim();
  const puanAd = p => String(p || '').toUpperCase().replace(/^KPSS\s*/, '').replace(/\s/g, '');
  // Uzun puan türü listelerini kısalt: "P1, P2, P3, P4 ve 26 tür daha"
  const turYaz = t => t.length > 5 ? `${t.slice(0, 4).join(', ')} ve ${t.length - 4} tür daha` : t.join(', ');
  const gun = iso => iso ? Math.ceil((new Date(iso + 'T23:59:59+03:00') - Date.now()) / 864e5) : null;
  const tarih = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : '';

  // Kullanıcının bölümü ilanın istediği bölümle örtüşüyor mu (kelime kökü düzeyinde, kaba bir kontrol)
  const sade = s => (s || '').toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]));
  const bolumUyar = (ilan, benim) => { const m = sade(ilan); return sade(benim).split(/[^a-z]+/).filter(w => w.length >= 4).some(w => m.includes(w.slice(0, 5))); };

  function kadroUygun(k, p) {
    // ret: 'ok' | 'q' | 'x' ve sebep
    const min = SEV[k.ogrenimMin];
    if (min == null) return ['q', 'öğrenim şartı henüz okunmadı'];
    if (min > p.egitim) return ['x', SEV_AD[min] + ' mezunu isteniyor'];
    const max = SEV[k.ogrenimMax];
    if (max != null && max < p.egitim && max < 2) return ['x', 'en fazla ' + SEV_AD[max] + ' mezunu isteniyor'];
    if (p.cinsiyet && k.cinsiyet && k.cinsiyet !== 'farketmez' && k.cinsiyet !== p.cinsiyet)
      return ['x', (k.cinsiyet === 'erkek' ? 'erkek' : 'kadın') + ' adaylar için'];
    if (p.ehliyet === 'yok' && /şoför|sürücü|kurye|operatör|forklift/i.test(k.unvan || '')) return ['x', 'ehliyet / sürücü belgesi gerektiren iş'];
    // Bölüm şartı: ön lisans/lisans kadrolarının çoğu belirli bölüm ister
    const bolum = (k.bolum || '').trim();
    if (bolum && !/^(tüm|her|herhangi|fark etmez|farketmez|belirtilmemiş)/i.test(bolum)) {
      if (p.bolum && bolumUyar(bolum, p.bolum)) return ['ok', '', bolum];
      return ['q', `Bölüm şartı: ${bolum}`];
    }
    return ['ok', ''];
  }

  function eslestir(i, p) {
    const n = [];
    let kotu = false, supheli = false;
    if (i.iptal) return { durum: 'degil', nedenler: [{ t: 'Bu bir iptal / düzeltme duyurusu', k: 'x' }], kadrolar: [] };

    // Kadrolar
    const ks = (i.kadrolar || []).map(k => ({ ...k, sonuc: kadroUygun(k, p) }));
    const iyi = ks.filter(k => k.sonuc[0] === 'ok'), belki = ks.filter(k => k.sonuc[0] === 'q');
    if (iyi.length) {
      const sayi = iyi.reduce((a, k) => a + (k.sayi || 0), 0);
      n.push({ t: `${ks.length === 1 ? '' : iyi.length === ks.length ? 'Tüm kadrolar ' : iyi.length + ' kadro '}${ks.length === 1 ? SEV_AD[p.egitim] : SEV_AD[p.egitim].toLocaleLowerCase('tr-TR')} mezununa açık${sayi ? ` (${sayi} kişi)` : ''}`, k: 'ok' });
      const bu = iyi.find(k => k.sonuc[2]);
      if (bu) n.push({ t: `Bölüm şartı bölümünle uyuşuyor: ${bu.sonuc[2]}`, k: 'ok' });
    } else if (belki.length) {
      n.push({ t: i.eksik ? 'Ayrıntılar birkaç saat içinde eklenecek, şimdilik ilana bak' : belki[0].sonuc[1] && !/okunmadı/.test(belki[0].sonuc[1]) ? cap(belki[0].sonuc[1]) : 'Öğrenim şartı net değil, ilan metnine bak', k: 'q' }); supheli = true;
    } else {
      n.push({ t: ks.length ? cap(ks[0].sonuc[1]) : 'Kadro bilgisi okunamadı', k: ks.length ? 'x' : 'q' });
      ks.length ? (kotu = true) : (supheli = true);
    }

    // KPSS
    const kp = i.kpss || {};
    if (kp.gerekli) {
      const turler = (kp.puanTurleri || []).map(puanAd);
      const benim = puanAd(p.puanTuru);
      if (!p.puan) { n.push({ t: `KPSS ${turYaz(turler) || ''} isteniyor`, k: 'q' }); supheli = true; }
      else if (!turler.length) { n.push({ t: 'KPSS isteniyor, puan türünü ilanda kontrol et', k: 'q' }); supheli = true; }
      else if (!turler.includes(benim)) { n.push({ t: `KPSS ${turYaz(turler)} isteniyor, seninki ${benim}`, k: 'x' }); kotu = true; }
      else if (kp.tabanPuan && p.puan < kp.tabanPuan) { n.push({ t: `Taban puan ${kp.tabanPuan}, senin puanın ${p.puan}`, k: 'x' }); kotu = true; }
      else n.push({ t: `KPSS ${benim}${kp.tabanPuan ? ' taban ' + kp.tabanPuan : ''}, senin puanın ${p.puan}`, k: 'ok' });
    } else if (kp.gerekli === false && i.sektor !== 'ozel') n.push({ t: 'KPSS şartı yok', k: 'ok' });

    // Yaş
    if (p.yas && i.yasUst && p.yas > i.yasUst) { n.push({ t: `Üst yaş sınırı ${i.yasUst}`, k: 'x' }); kotu = true; }
    if (p.yas && i.yasAlt && p.yas < i.yasAlt) { n.push({ t: `En az ${i.yasAlt} yaş isteniyor`, k: 'x' }); kotu = true; }
    if (i.yasAlt && i.yasUst && p.yas && p.yas >= i.yasAlt && p.yas <= i.yasUst) n.push({ t: `${i.yasAlt}-${i.yasUst} yaş arası, sen ${p.yas}`, k: 'ok' });

    // Engelli / eski hükümlü / TMY gibi özel gruplara açılan ilanlar
    if (i.ozelGrup && !(p.ozelDurum || []).some(d => i.ozelGrup.includes(d))) {
      n.unshift({ t: `Sadece "${i.ozelGrup}" belgesi olanlar başvurabilir`, k: 'x' }); kotu = true;
    }

    // Yer
    const ilAyni = low(i.il) === low(p.il);
    const ilceAyni = !!(i.ilce && p.ilce && low(i.ilce) === low(p.ilce));
    if (i.sektor === 'ozel') {
      n.push(ilceAyni ? { t: `${i.ilce}'de, evine yakın`, k: 'ok' } : ilAyni ? { t: `${i.ilce || i.il}, ${i.il} içinde`, k: 'ok' } : { t: `İş yeri ${i.ilce ? i.ilce + ', ' : ''}${i.il}`, k: 'q' });
    } else if (i.ikamet === 'ilce') {
      if (ilceAyni) n.push({ t: `${i.ilce} ikametlilere, sen de oradasın`, k: 'ok' });
      else { n.push({ t: `Sadece ${i.ilce || i.il} ikametlileri başvurabiliyor`, k: 'x' }); kotu = true; }
    } else if (i.ikamet === 'il') {
      if (ilAyni) n.push({ t: `${i.il} ikametlilere, sen de ${p.il}'desin`, k: 'ok' });
      else { n.push({ t: `Sadece ${i.il} ikametlileri başvurabiliyor`, k: 'x' }); kotu = true; }
    } else if (i.ikamet === 'yok') n.push({ t: ilAyni ? `İş ${i.il}'de, ikamet şartı yok` : `İkamet şartı yok, iş yeri ${i.il || 'belirtilmemiş'}`, k: 'ok' });
    else { n.push({ t: `İkamet şartı belirsiz, iş yeri ${i.il || '?'}`, k: 'q' }); }


    // Süre
    const g = gun(i.sonBasvuru);
    if (g != null) n.push({ t: g <= 0 ? 'Son başvuru bugün!' : `Son başvuru ${tarih(i.sonBasvuru)} (${g} gün)`, k: g <= 3 ? 'q' : 'ok' });

    // Ek şartlar: tecrübe, yabancı dil, sertifika, askerlik gibi şartlar ilanı "kontrol et"e düşürür;
    // adli sicil, sağlık raporu gibi herkesten istenen belgeler gösterilmez.
    (i.ekSartlar || []).slice(0, 6).forEach(s => {
      if (/adli sicil|sağlık rapor|fotoğraf|nüfus|ikametgah|657 sayılı|48\. madde|genel şart|ilgi beyan|başvuru(lar)? (elden|posta)|e-posta|kurye|dilekçe/i.test(s)) return;
      const ehl = /sürücü belge|ehliyet/i.test(s);
      if (ehl && p.ehliyet === 'yok') { n.unshift({ t: 'Ehliyet isteniyor: ' + s, k: 'x' }); kotu = true; return; }
      if (/tecrübe|deneyim/i.test(s)) { n.push({ t: s, k: 'q' }); supheli = true; return; }
      if (/yds|yökdil|yabancı dil|ingilizce|almanca|fransızca/i.test(s)) { n.push({ t: s, k: 'q' }); supheli = true; return; }
      if (/sertifika|belgesine sahip|belgesi olmak|lisansına sahip/i.test(s)) { n.push({ t: s, k: 'q' }); supheli = true; return; }
      if (/askerlik/i.test(s)) { if (p.cinsiyet === 'erkek') { n.push({ t: s, k: 'q' }); supheli = true; } return; }
      if (ehl && p.ehliyet === 'var') { n.push({ t: s + ' (süresine dikkat)', k: 'q' }); return; }
      n.push({ t: s, k: 'q' });
    });

    const durum = kotu ? 'degil' : supheli ? 'belki' : 'uygun';
    return { durum, nedenler: n, kadrolar: ks, yakin: ilAyni, ilceAyni };
  }
  const cap = s => s ? s[0].toLocaleUpperCase('tr-TR') + s.slice(1) : s;
  // İlanın hangi kategoriye girdiği (profilde açılıp kapatılabilir)
  const kategori = i => i.sektor === 'ozel' ? 'ozel' : i.tur === 'typ' ? 'typ' : i.tur === 'kpss' ? 'kpss' : i.tur === 'isci' ? 'isci' : i.tur === 'memur' ? 'memur' : i.tur === 'sozlesmeli' ? 'sozlesmeli' : 'diger';
  g.Eslestir = { eslestir, gun, tarih, SEV_AD, kategori };
})(window);
