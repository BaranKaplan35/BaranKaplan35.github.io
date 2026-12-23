// İlan ile kullanıcı profilini karşılaştırır. Yapay zekâ çağırmaz; telefonda anında çalışır.
// Sonuç: { durum: 'uygun' | 'belki' | 'degil', nedenler: [{t, k:'ok'|'q'|'x'}], kadrolar: [...] }
(function (g) {
  const SEV = { ilkokul: 0, ortaokul: 1, lise: 2, onlisans: 3, lisans: 4, yukseklisans: 5 };
  const SEV_AD = ['İlkokul', 'Ortaokul', 'Lise', 'Ön lisans', 'Lisans', 'Yüksek lisans'];
  const low = s => (s || '').toLocaleLowerCase('tr-TR').trim();
  const puanAd = p => String(p || '').toUpperCase().replace(/^KPSS\s*/, '').replace(/\s/g, '');
  // Uzun puan türü listelerini kısalt: "P1, P2, P3, P4 ve 26 tür daha"
  const turYaz = t => t.length > 5 ? `${t.slice(0, 4).join(', ')} ve ${t.length - 4} tür daha` : t.join(', ');
  // Takvim günü farkı (Türkiye saati): bugün bitiyorsa 0, yarın 1, dün bittiyse -1
  const gun = iso => iso ? Math.floor((new Date(iso + 'T23:59:59+03:00') - Date.now()) / 864e5) : null;
  const tarih = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : '';

  // Bulunma eki ünlü ve ünsüz uyumuyla: Foça'da, Konak'ta, Çeşme'de, Beşiktaş'ta
  const bulunma = ad => {
    const s = low(ad), unlu = (s.match(/[aeıioöuüâîû]/g) || ['e']).pop();
    return `${ad}'${/[fstkçşhp]$/.test(s) ? 't' : 'd'}${/[aıouâû]/.test(unlu) ? 'a' : 'e'}`;
  };
  const oradasin = ad => { const b = bulunma(ad); return b + (b.endsWith('a') ? 'sın' : 'sin'); };   // Ankara'dasın, İzmir'desin

  // Kullanıcının bölümü ilanın istediği bölümle örtüşüyor mu (kelime kökü düzeyinde, kaba bir kontrol)
  const sade = s => (s || '').toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]));
  const bolumUyar = (ilan, benim) => { const m = sade(ilan); return sade(benim).split(/[^a-z]+/).filter(w => w.length >= 4).some(w => m.includes(w.slice(0, 5))); };

  // Araç / iş makinesi kullanılan işler. CNC, torna, pres gibi tezgâh operatörlükleri ehliyet istemez, buraya girmez.
  const ARAC = /şoför|sürücü|kurye|forklift|vinç|kamyon|ekskavatör|greyder|loder|dozer|iş makine|traktör/i;
  // Serbest yazılmış özel sektör metnindeki şartlar. Kesin bilgi değil; ilanı elemez, "kontrol et"e düşürür.
  const ISTEGE_BAGLI = /tercih|artı|avantaj|faydalı|varsa|olabilir|gerekmez|şart değil|aranmaz|aranmamaktadır|önemli değil|olması durumunda|bulunması durumunda/;
  // Küçük Okur'un (kendi modelimiz) ilan metninden çıkardığı şartlar: i.sart. Bunlar da ilanı elemez.
  const BELGE_AD = { src: 'SRC belgesi', psiko: 'psikoteknik belgesi', myk: 'MYK belgesi', mykv: 'MYK belgesi ya da bölüm mezuniyeti', ustalik: 'ustalık belgesi', ustalikv: 'ustalık belgesi ya da bölüm mezuniyeti',
    operator: 'operatörlük belgesi', guvenlik: 'özel güvenlik kimlik kartı', hijyen: 'hijyen belgesi', ing: 'İngilizce' };
  // "SRC ve psikoteknik belgesi", "SRC belgesi ve İngilizce" (aynı biten adlar bir kez yazılır)
  const belgeYaz = l => { const ad = l.map(b => BELGE_AD[b]).filter(Boolean), son = ad.pop(); if (!ad.length) return cap(son || ''); return cap(`${ad.map(a => / belgesi$/.test(a) && / belgesi$/.test(son) ? a.replace(/ belgesi$/, '') : a).join(', ')} ve ${son}`); };
  const belgemVar = (p, b) => (p.belgeler || []).includes(b.replace(/v$/, ''));
  function modelSartlari(i, p) {
    const s = i.sart, n = [], kontrol = t => n.push({ t, k: 'q' });
    const eksikBelge = (s.belge || []).filter(b => !belgemVar(p, b)), tamBelge = (s.belge || []).filter(b => belgemVar(p, b));
    if (eksikBelge.length) kontrol(belgeYaz(eksikBelge) + ' isteniyor');
    if (tamBelge.length) n.push({ t: belgeYaz(tamBelge) + ' isteniyor, sende var', k: 'ok' });
    if (s.yas) {
      const [a, b] = s.yas, yazi = a && b ? `${a}-${b} yaş arası` : b ? `en fazla ${b} yaş` : `en az ${a} yaş`;
      if (!p.yas || (a && p.yas < a) || (b && p.yas > b)) kontrol(`İlanda ${yazi} geçiyor${p.yas ? `, sen ${p.yas}` : ''}`);
    }
    if (s.cinsiyet && s.cinsiyet !== p.cinsiyet) kontrol(`İlan metninde ${s.cinsiyet === 'erkek' ? 'erkek' : 'kadın'} eleman arandığı yazıyor`);
    if (s.ehliyet) {
      const ad = s.ehliyet[0] === '?' ? 'Ehliyet' : s.ehliyet.join(' ve ') + ' sınıfı ehliyet';
      if (p.ehliyet !== 'var') kontrol(ad + ' isteniyor');
      else if (s.ehliyet[0] === '?' || s.ehliyet.includes('B')) n.push({ t: ad + ' isteniyor, ehliyetin var', k: 'ok' });
      else kontrol(ad + ' isteniyor, seninkinin sınıfına bak');
    }
    if (s.askerlik && p.cinsiyet === 'erkek') kontrol('Askerliğini yapmış ya da tecilli olman isteniyor');
    // İŞKUR'un kendi deneyim alanı doluysa o esas alınır
    if (!(i.ekSartlar || []).some(e => /tecrübe|deneyim/i.test(e))) {
      if (s.yil) kontrol(`En az ${s.yil} yıl deneyim isteniyor`);
      else if (s.deneyim === 'gerekli') kontrol('Deneyim isteniyor');
      else if (s.deneyim === 'gerekmez') n.push({ t: 'Deneyim şart değil', k: 'ok' });
    }
    return n;
  }
  function metinSartlari(i, p) {
    const c = Array.isArray(i.ms) ? i.ms.map(low) : low([i.nitelik, i.ozet].filter(Boolean).join('\n')).split(/[\n•*;]|\.\s|,\s|\s-\s/).map(s => s.trim()).filter(Boolean);
    const acemi = etiketler(i).includes('deneyimsiz');
    const n = [], ekle = t => { if (!n.includes(t)) n.push(t); };
    for (const s of c) {
      const yas = s.match(/(\d{2})\s*[-–]\s*(\d{2})\s*yaş/);
      if (yas && p.yas && !ISTEGE_BAGLI.test(s) && (p.yas < +yas[1] || p.yas > +yas[2])) ekle(`İlan metninde ${yas[1]}-${yas[2]} yaş arası yazıyor, sen ${p.yas}`);
      if (p.cinsiyet === 'kadin' && /(^|\s)(erkek|bay)\s+(personel|eleman|çalışan|takım|işçi|aday aran|arkadaş|\S*\s*alınacak)/.test(s) && !/kadın|bayan/.test(s)) ekle('İlan metninde erkek eleman arandığı yazıyor');
      if (p.cinsiyet === 'erkek' && /(^|\s)(kadın|bayan)\s+(personel|eleman|çalışan|takım|işçi|aday aran|arkadaş|prezentabl|üretim)/.test(s) && !/erkek|(^|\s)bay\s/.test(s)) ekle('İlan metninde kadın eleman arandığı yazıyor');
      if (p.ehliyet !== 'var' && /ehliyet|sürücü belge|araç kullan/.test(s) && !ISTEGE_BAGLI.test(s)) ekle('İlan metninde ehliyet ya da araç kullanma geçiyor');
      const yil = s.match(/(\d{1,2})(?:\s*[-–]\s*\d{1,2})?\s*yıl\S*\s*(?:\S+\s+){0,3}?(tecrübe|deneyim)/);
      if (!ISTEGE_BAGLI.test(s)) {
        if (yil) ekle(`En az ${yil[1]} yıl tecrübe isteniyor olabilir`);
        else if (!acemi && /tecrübeli|deneyimli|(tecrübe|deneyim)(si|i|ye|e)?\s*(sahibi|olan|olmak|şart)/.test(s)) ekle('Tecrübe isteniyor olabilir');
      }
    }
    return n.slice(0, 4);
  }

  // İlan metninde açıkça yazan çalışma koşulları. Yazmıyorsa etiket çıkmaz; "yok" yazıyorsa da çıkmaz.
  const ETIKET = [
    ['servis', 'Servis var', /servis(imiz|imkan)|servis(in|i)?\s*(hizmet\S*\s*|araç\S*\s*|imk[aâ]n\S*\s*|güzerg\S*\s*|olana\S*\s*)*(var|mevcut|mecvut|bulunmaktadır|sağlan|güzerg|imk[aâ]n|hizmetimiz)|servis\s*:|personel servisi\s*(var|mevcut|ile|bulun)|(yemek|yol|sgk|maaş|prim|ücret)\s*(\+|,|-|\/|ve)\s*servis(?!\s*(eleman|personel|görevli|şof))|servis\s*(\+|,|\/|ve)\s*yemek\s*(\+|,|var|mevcut|imk|olana|sağlan|\.|$)/,
      /servis\S*\s*:?\s*(hizmet\S*\s*|imk[aâ]n\S*\s*|araç\S*\s*|güzerg\S*\s*|\(ilçeler\)\s*)*:?\s*(yok|bulunmama|mevcut değil|olmadığı|servis ücret)/],
    ['yemek', 'Yemek var', /yemek\s*(kart|ücret|para|imk[aâ]n|olana|destek|desteğ|yardım|çek)\S*|yemek\s*:?\s*(var|mevcut|bizden|dahil|sağlan|verilmekte|verilecek|verilir|firma\w* tarafından|iş\s?yer|şirket)|öğün yemek|(yol|servis|sgk|ücret|maaş|prim|ikramiye)\s*(\+|,|-|\/|ve)\s*yemek|yemek\s*\+|multinet|sodexo|setcard|ticket\s*rest/,
      /yemek\s*:?\s*(imk[aâ]n\S*\s*)?(yok|bulunmama)/],
    ['tekvardiya', 'Vardiya yok', /vardiya\S*\s*(yok|bulunmama)|vardiyasız|tek vardiya/, /vardiyalı\s*(ve|veya|ya da|\/|-)\s*vardiyasız|vardiyasız\s*(ve|veya|ya da|\/|-)\s*vardiyalı/],
    ['vardiya', 'Vardiyalı', /vardiyalı|(2|3|iki|üç|ikili|üçlü)\s*('?l[ıiuü])?\s*vardiya|vardiya\s*(sistem|var|düzen|usul|şeklinde)|vardiyadır|gece vardiya|vardiyalar/, /vardiya\S*\s*(yok|bulunmama)|vardiyasız|tek vardiya/],
    ['deneyimsiz', 'Deneyimsiz olur', /deneyimsiz|tecrübesiz|yetiştirilmek üzere|yetiştirilecek|(deneyim|tecrübe)\S*\s*(şartı\s*)?(aranmıyor|aranmama|aranmaz|gerekmi|gerekmez|gerekmemek|şart değil|önemli değil)/, /(deneyimsiz|tecrübesiz).{0,40}(değerlendirilme|alınma|kabul edilme|başvurma|aramasın)/],
    ['haftasonu', 'Hafta sonu tatil', /cumartesi\s*(-|–|ve|\/|,|\+|&)?\s*pazar\s*(günleri\s*|günü\s*)?(tatil|izin|çalışma yok|çalışılmamak)|hafta\s*sonu\s*(tatil|izin|çalışma yok|çalışılmamak)|hafta\s*sonları\s*(tatil|izin)|h\.\s?sonu\s*tatil|(haftada|haftanın)\s*(5|beş)\s*gün/, null],
  ];
  function etiketler(i) {
    if (Array.isArray(i.et)) return i.et;
    if (i.sektor !== 'ozel') return [];
    const m = low([i.nitelik, i.ozet].filter(Boolean).join('\n') || (i.ms || []).join('\n')).replace(/\s+/g, ' ');
    return ETIKET.filter(([, , var_, yok]) => var_.test(m) && !(yok && yok.test(m))).map(e => e[0]);
  }
  const ETIKET_AD = Object.fromEntries(ETIKET.map(e => [e[0], e[1]]));

  // "En az lise mezunu olmak" bölüm değil öğrenim şartıdır; geriye bölüm adı kalmıyorsa bölüm şartı yok say
  const bolumSarti = b => {
    b = (b || '').replace(/\([^)]*\)/g, ' ').trim();
    if (!b || /^(tüm|her|herhangi|fark etmez|farketmez|belirtilmemiş)|herhangi (bir )?(alan|bölüm|program)|(alan|bölüm) (şartı )?(aranma|yok)/i.test(b)) return '';
    return low(b).replace(/en az|en fazla|(\d+|iki|üç|dört|beş|sekiz) yıllık|dengi|program[ıi]?(?![a-zçğıöşü])|ilkokul|ilköğretim|ortaokul|ortaöğretim|lise|ön ?lisans|yüksek ?lisans|lisans|doktora|mezun\S*|okul\S*|kurum\S*|düzey\S*|olmak|olan|veya|ya da|ve|[^a-zçğıöşüâîû]/g, '').length < 3 ? '' : b;
  };
  function kadroUygun(k, p) {
    // ret: 'ok' | 'q' | 'x' ve sebep
    const min = SEV[k.ogrenimMin];
    if (min == null) return ['q', 'öğrenim şartı henüz okunmadı'];
    if (min > p.egitim) return ['x', SEV_AD[min] + ' mezunu isteniyor'];
    const max = SEV[k.ogrenimMax], bolum = bolumSarti(k.bolum);
    if (max != null && max < p.egitim && max < 2) return max === min && /en az/i.test(k.bolum || '') ? ['q', `${SEV_AD[min]} mezunu yazıyor, senden yüksek mezun alınıyor mu ilandan bak`] : ['x', 'en fazla ' + SEV_AD[max] + ' mezunu isteniyor'];
    if (p.cinsiyet && k.cinsiyet && k.cinsiyet !== 'farketmez' && k.cinsiyet !== p.cinsiyet)
      return ['x', (k.cinsiyet === 'erkek' ? 'erkek' : 'kadın') + ' adaylar için'];
    if (p.ehliyet === 'yok' && ARAC.test(k.unvan || '')) return ['x', 'ehliyet / sürücü belgesi gerektiren iş'];
    // Profilde boş bırakılan bilgi "uyuyor" sayılmaz
    if (!p.cinsiyet && k.cinsiyet && k.cinsiyet !== 'farketmez') return ['q', `sadece ${k.cinsiyet === 'erkek' ? 'erkek' : 'kadın'} adaylar için, profilinde cinsiyet boş`];
    if (!p.ehliyet && ARAC.test(k.unvan || '')) return ['q', 'ehliyet gerekebilir, profilinde ehliyet bilgisi boş'];
    // Bölüm şartı: ön lisans/lisans kadrolarının çoğu belirli bölüm ister
    if (bolum) {
      if (p.bolum && bolumUyar(bolum, p.bolum)) return ['ok', '', bolum];
      return ['q', `Bölüm şartı: ${bolum}`];
    }
    return ['ok', ''];
  }

  // Kadroları birden çok ilde olan kamu alımı (bakanlığın taşra teşkilatı gibi). İlan kurumun merkezinde, Ankara'da görünse de
  // herkes kendi ilinden başvurur. Hangi ilde kaç kişi alınacağı İŞKUR listesinden gelir: i.yerler [{il, ilce, unvan, sayi, ik, url}]
  function cokIlli(i) {
    if (i.sektor === 'ozel' || i.kaynak === 'İŞKUR' || i.tur === 'typ') return false;
    if ((i.yerler || []).length) return new Set(i.yerler.map(y => low(y.il))).size > 1;
    return !i.il || /türkiye|tüm il|çeşitli|farklı|muhtelif|genel/.test(low(i.il)) || /taşra|(çeşitli|farklı|muhtelif|tüm|81) il|illerde/.test(low(`${i.baslik} ${i.ozet || ''}`));
  }
  const yerelYerler = (i, p) => (i.yerler || []).filter(y => low(y.il) === low(p.il));
  const ayniUnvan = (a, b) => { const x = low(a).replace(/[^a-zçğıöşüâîû0-9 ]/g, ' ').trim(), y = low(b).replace(/[^a-zçğıöşüâîû0-9 ]/g, ' ').trim(); return x.includes(y.split(' ')[0]) || y.includes(x.split(' ')[0]); };
  const topla = l => l.reduce((a, y) => a + (y.sayi || 0), 0);

  // ilan.gov.tr ilanlarında grup ayrı alan olarak gelmiyor, başlıkta yazıyor: "Engelli Personel Alımı", "Eski Hükümlü / TMY İşçi Alımı"
  const ozelGrup = i => {
    if (i.ozelGrup || i.sektor === 'ozel') return i.ozelGrup;
    const b = low(i.baslik), l = [/engelli/.test(b) && 'engelli', /eski hükümlü/.test(b) && 'eski hükümlü', /terörle mücadele|(^|[^a-zçğıöşü])tmy([^a-zçğıöşü]|$)/.test(b) && 'tmy'].filter(Boolean);
    return l.join(', ') || null;
  };

  function eslestir(i, p) {
    const n = [];
    const cok = cokIlli(i), yerel = cok ? yerelYerler(i, p) : [];
    let kotu = false, supheli = false;
    if (i.iptal) return { durum: 'degil', nedenler: [{ t: 'Bu bir iptal / düzeltme duyurusu', k: 'x' }], kadrolar: [] };

    // Kadrolar
    // Büyük alımda kişinin ilinde yalnızca bazı unvanlar olabilir: ona göre, o ilin sayılarıyla bak
    const buIlde = (i.kadrolar || []).map(k => ({ k, y: yerel.filter(y => ayniUnvan(y.unvan, k.unvan)) })).filter(x => x.y.length).map(({ k, y }) => ({ ...k, sayi: topla(y) || k.sayi }));
    const ks = (buIlde.length ? buIlde : i.kadrolar || []).map(k => ({ ...k, sonuc: kadroUygun(k, p) }));
    // Kamu ilanı güvenlik görevlisi için kimlik kartı istiyorsa ve kişide yoksa o kadro kesin uygun sayılmaz
    if (!belgemVar(p, 'guvenlik') && (i.ekSartlar || []).some(s => /güvenlik.{0,40}(kimlik|kart|sertifika)/i.test(s))) for (const k of ks) if (k.sonuc[0] === 'ok' && /güvenlik/i.test(k.unvan || '')) k.sonuc = ['q', 'özel güvenlik kimlik kartı gerekiyor'];
    const iyi = ks.filter(k => k.sonuc[0] === 'ok'), belki = ks.filter(k => k.sonuc[0] === 'q');
    if (iyi.length) {
      const sayi = iyi.reduce((a, k) => a + (k.sayi || 0), 0);
      n.push({ t: `${ks.length === 1 ? '' : iyi.length === ks.length ? 'Tüm kadrolar ' : iyi.length === 1 && iyi[0].unvan ? String(iyi[0].unvan).slice(0, 60) + ' kadrosu ' : iyi.length + ' kadro '}${ks.length === 1 ? SEV_AD[p.egitim] : SEV_AD[p.egitim].toLocaleLowerCase('tr-TR')} mezununa açık${sayi ? ` (${sayi} kişi)` : ''}`, k: 'ok' });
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

    if (!p.yas && (i.yasAlt || i.yasUst)) { n.push({ t: `Yaş şartı var (${i.yasAlt && i.yasUst ? i.yasAlt + '-' + i.yasUst : i.yasUst ? 'en fazla ' + i.yasUst : 'en az ' + i.yasAlt}), profilinde yaşın boş`, k: 'q' }); supheli = true; }

    // Engelli / eski hükümlü / TMY gibi özel gruplara açılan ilanlar
    const grup = ozelGrup(i);
    if (grup && !(p.ozelDurum || []).some(d => grup.includes(d))) {
      n.unshift({ t: `Sadece "${grup.replace(/\btmy\b/, 'TMY')}" belgesi olanlar başvurabilir`, k: 'x' }); kotu = true;
    }

    // Yer
    const ilAyni = low(i.il) === low(p.il);
    const ilceAyni = !!(i.ilce && p.ilce && low(i.ilce) === low(p.ilce));
    if (i.sektor === 'ozel') {
      n.push(ilceAyni ? { t: `${bulunma(i.ilce)}, evine yakın`, k: 'ok' } : ilAyni ? { t: `${i.ilce || i.il}, ${i.il} içinde`, k: 'ok' } : { t: `İş yeri ${i.ilce ? i.ilce + ', ' : ''}${i.il}`, k: 'q' });
    } else if (cok) {
      const sart = i.ikamet === 'il' || i.ikamet === 'ilce', ilceler = [...new Set(yerel.map(y => y.ilce).filter(x => x && !/merkez$/i.test(x)))];
      if (yerel.length) {
        const sayi = topla(yerel), ilceSarti = yerel.every(y => y.ik === 'ilce') && ilceler.length;
        const ad = ilceler.length && ilceler.length <= 3 ? ` (${ilceler.join(', ')})` : ilceler.length ? `, ${ilceler.length} ilçede` : '';
        if (ilceSarti && p.ilce && !ilceler.some(x => low(x) === low(p.ilce))) { n.push({ t: `${bulunma(p.il)} kadrolar yalnızca ${ilceler.slice(0, 4).join(', ')} ikametlilerine`, k: 'x' }); kotu = true; }
        else n.push({ t: `${bulunma(p.il)} ${sayi ? sayi + ' kişi alınacak' : 'kadro var'}${ad}`, k: 'ok', o: 1 });
      } else if (i.yerlerTam) {
        n.push({ t: `${bulunma(p.il)} kadro yok, ${new Set(i.yerler.map(y => low(y.il))).size} başka ilde var`, k: sart ? 'x' : 'q' }); if (sart) kotu = true;
      } else if (sart) { n.push({ t: `Kadrolar birçok ilde, herkes yaşadığı ilden başvuruyor. ${bulunma(p.il)} kadro var mı, ilana bak`, k: 'q' }); supheli = true; }
      else n.push({ t: i.ikamet === 'yok' ? 'Kadrolar birçok ilde, ikamet şartı yok' : 'Kadrolar birçok ilde, hangileri olduğu ilanda yazıyor', k: i.ikamet === 'yok' ? 'ok' : 'q' });
    } else if (i.ikamet === 'ilce') {
      if (ilceAyni) n.push({ t: `${i.ilce} ikametlilere, sen de oradasın`, k: 'ok' });
      else { n.push({ t: `Sadece ${i.ilce || i.il} ikametlileri başvurabiliyor`, k: 'x' }); kotu = true; }
    } else if (i.ikamet === 'il') {
      if (ilAyni) n.push({ t: `${i.il} ikametlilere, sen de ${oradasin(p.il)}`, k: 'ok' });
      else { n.push({ t: `Sadece ${i.il} ikametlileri başvurabiliyor`, k: 'x' }); kotu = true; }
    } else if (i.ikamet === 'yok') n.push({ t: ilAyni ? `İş ${bulunma(i.il)}, ikamet şartı yok` : `İkamet şartı yok, iş yeri ${i.il || 'belirtilmemiş'}`, k: 'ok' });
    else { n.push({ t: `İkamet şartı belirsiz, iş yeri ${i.il || '?'}`, k: 'q' }); }


    // Süre
    const g = gun(i.sonBasvuru);
    if (g != null && g < 0) { n.unshift({ t: `Başvuru süresi ${tarih(i.sonBasvuru)} tarihinde doldu`, k: 'x' }); kotu = true; }
    else if (g != null) n.push({ t: g === 0 ? 'Son başvuru bugün!' : `Son başvuru ${tarih(i.sonBasvuru)} (${g} gün)`, k: g <= 3 ? 'q' : 'ok' });

    // Ek şartlar: tecrübe, yabancı dil, sertifika, askerlik gibi şartlar ilanı "kontrol et"e düşürür;
    // adli sicil, sağlık raporu gibi herkesten istenen belgeler gösterilmez.
    const elinde = s => [['src', /\bsrc\b/i], ['psiko', /psikotekn/i], ['guvenlik', /güvenlik.{0,20}(kimlik|kart|sertifika)/i], ['hijyen', /hijyen.{0,12}(belge|sertifika)/i], ['myk', /\bmyk\b|mesleki yeterlilik/i], ['ustalik', /ustalık|kalfalık/i]]
      .filter(([, re]) => re.test(s));
    const sira = l => l.reduce((a, k) => Math.max(a, { ok: 2, q: 1, x: 0 }[k.sonuc[0]]), 0);
    (i.ekSartlar || []).slice(0, 6).forEach(s => {
      // Yalnızca bir kısmı ilgilendiren şart: "Şoförler için D sınıfı ehliyet", "B sınıfı ehliyet (erkek adaylar için)".
      // Kişi başka bir kadroya en az o kadar uyuyorsa başkasının şartı onu elemez.
      const kime = (s.match(/^(.{3,45}?) için\s/i) || s.match(/\(([^)]{3,40}?) için\)/i) || [])[1] || '', kisi = /^(erkek|kadın|bay|bayan)/i.test(kime);
      if (p.cinsiyet === 'kadin' && /^(erkek|bay(?!an))/i.test(kime) || p.cinsiyet === 'erkek' && /^(kadın|bayan)/i.test(kime)) return;
      if (kime && !kisi) {
        const ilgili = ks.filter(k => ayniUnvan(k.unvan, kime)), diger = ks.filter(k => !ilgili.includes(k));
        if (ilgili.length && sira(diger) && sira(diger) >= sira(ilgili)) return;
      }
      if (/(emekli|yaşlılık|malul)\S*.{0,40}aylı|(görev yapıyor|çalışıyor|çalışmıyor) olma|çalışanlar başvuramaz/i.test(s)) return;
      if (/18 yaşını (tamamla|doldur|bitir)/i.test(s) && !(p.yas && p.yas < 18)) return;
      if (/adli sicil|sağlık (kurulu |heyet )?rapor|fotoğraf|nüfus|ikametgah|657 sayılı|48\. madde|genel şart|ilgi beyan|başvuru(lar)? (elden|posta|elektronik|yalnız)|e-posta|elektronik posta|kurye|dilekçe|özgeçmiş|sisteme (gir|yükle)|noter kurası|arşiv araştırması|yalnızca bir (pozisyon|kadro)/i.test(s)) return;
      // Yukarıda zaten bakılan şartların tekrarı: yaş sınırı, KPSS puanı, öğrenim düzeyi, cinsiyet
      if (p.yas && i.yasUst && /yaşı(nı|ndan|n)|yaş aral|yaş aras|doğ(umlu|muş|an)/i.test(s)) return;
      if (kp.gerekli && /kpss/i.test(s)) return;
      if (/güvenlik.{0,40}(kimlik|kart)/i.test(s) && n.some(x => /güvenlik kimlik kartı gerekiyor/i.test(x.t))) return;
      if (/mezun/i.test(s) && !bolumSarti(s)) return;
      if (/^(sadece|yalnızca) (erkek|kadın) aday/i.test(s) && ks.some(k => k.cinsiyet && k.cinsiyet !== 'farketmez')) return;
      const b = elinde(s);
      if (b.length && b.every(([k]) => belgemVar(p, k)) && !/yıl|deneyim|tecrübe/i.test(s)) { n.push({ t: s + ', sende var', k: 'ok' }); return; }
      const ehl = /sürücü belge|ehliyet/i.test(s);
      if (ehl && p.ehliyet === 'yok') {
        // "Hijyen, sürücü belgesi vb." ya da yalnızca bazı kadrolardan istenen ehliyet: ehliyetsiz girilebilecek kadro varsa eleme
        const bazisi = (kime && !kisi) || /bazı|vb\.|gibi|kadro|pozisyon/i.test(s);
        if (bazisi && ks.some(k => k.sonuc[0] !== 'x' && !ARAC.test(k.unvan || ''))) { n.push({ t: s, k: 'q' }); supheli = true; return; }
        n.unshift({ t: 'Ehliyet isteniyor: ' + s, k: 'x' }); kotu = true; return;
      }
      if (/tecrübe|deneyim/i.test(s)) { n.push({ t: s, k: 'q' }); supheli = true; return; }
      if (/yds|yökdil|yabancı dil|ingilizce|almanca|fransızca/i.test(s)) { n.push({ t: s, k: 'q' }); supheli = true; return; }
      if (/sertifika|belgesine sahip|belgesi olmak|kartına sahip|lisansına sahip/i.test(s)) { n.push({ t: s, k: 'q' }); supheli = true; return; }
      if (/askerlik|askerliğini/i.test(s)) { if (p.cinsiyet !== 'kadin') { n.push({ t: s, k: 'q' }); supheli = true; } return; }
      if (ehl && p.ehliyet === 'var') { n.push({ t: s + ' (süresine dikkat)', k: 'q' }); return; }
      n.push({ t: s, k: 'q' });
    });

    if (i.sart) modelSartlari(i, p).forEach(x => { n.push(x); if (x.k === 'q') supheli = true; });
    else if (i.sektor === 'ozel') metinSartlari(i, p).forEach(t => { n.push({ t, k: 'q' }); supheli = true; });

    const durum = kotu ? 'degil' : supheli ? 'belki' : 'uygun';
    return { durum, nedenler: n, kadrolar: ks, yakin: ilAyni || yerel.length > 0, ilceAyni: ilceAyni || yerel.some(y => p.ilce && low(y.ilce) === low(p.ilce)) };
  }
  const cap = s => s ? s[0].toLocaleUpperCase('tr-TR') + s.slice(1) : s;
  // İlanın hangi kategoriye girdiği (profilde açılıp kapatılabilir)
  const kategori = i => i.sektor === 'ozel' ? 'ozel' : i.tur === 'typ' ? 'typ' : i.tur === 'kpss' ? 'kpss' : i.tur === 'isci' ? 'isci' : i.tur === 'memur' ? 'memur' : i.tur === 'sozlesmeli' ? 'sozlesmeli' : 'diger';
  g.Eslestir = { eslestir, cokIlli, yerelYerler, gun, tarih, bulunma, SEV_AD, kategori, etiketler, ETIKET_AD, belgeYaz };
})(window);
