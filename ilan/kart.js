// Paylaşılabilir ilan kartı: ilanı 1080×1350 bir görsel olarak çizer (Instagram/WhatsApp için dikey).
// Kişisel bilgi içermez; sadece ilanın kendisi ve kimlerin başvurabileceği yazılır.
(function (g) {
  const W = 1080, H = 1350, KENAR = 84;
  const R = { marka: '#1b3a6b', metin: '#18202c', ikincil: '#5d6878', cizgi: '#e3e7ed', zemin: '#f4f5f7', ok: '#1e7a46' };
  const SEV = { ilkokul: 'İlkokul', ortaokul: 'Ortaokul', lise: 'Lise', onlisans: 'Ön lisans', lisans: 'Lisans', yukseklisans: 'Yüksek lisans' };
  const TUR = { memur: 'Kamu, memur', sozlesmeli: 'Kamu, sözleşmeli', isci: 'Kamu, işçi', gecici: 'Kamu, geçici', ozel: 'Özel sektör', typ: 'Kamu, TYP', diger: 'Kamu' };
  const font = (w, px) => `${w} ${px}px "IBM Plex Sans", system-ui, sans-serif`;
  const bas = s => !s ? '' : s === s.toLocaleUpperCase('tr-TR') ? s.toLocaleLowerCase('tr-TR').replace(/(^|[\s(./-])(\S)/g, (m, a, c) => a + c.toLocaleUpperCase('tr-TR')) : s;

  function sar(c, metin, genislik, enCok) {
    const k = String(metin || '').split(/\s+/), satir = [];
    let s = '';
    for (const w of k) {
      const d = s ? s + ' ' + w : w;
      if (c.measureText(d).width > genislik && s) { satir.push(s); s = w; } else s = d;
    }
    if (s) satir.push(s);
    if (satir.length > enCok) { satir.length = enCok; let son = satir[enCok - 1]; while (c.measureText(son + '…').width > genislik && son.length) son = son.slice(0, -1); satir[enCok - 1] = son.trim() + '…'; }
    return satir;
  }

  function logo(c, x, y, b) {
    c.save(); c.translate(x, y);
    const o = b / 320; c.scale(o, o); c.translate(-96, -102);
    c.strokeStyle = '#fff'; c.lineWidth = 30; c.beginPath(); c.moveTo(196, 192); c.lineTo(196, 168); c.arcTo(196, 132, 232, 132, 36); c.lineTo(280, 132); c.arcTo(316, 132, 316, 168, 36); c.lineTo(316, 192); c.stroke();
    c.fillStyle = '#fff'; yuvarlak(c, 104, 186, 304, 206, 46); c.fill();
    c.fillStyle = R.marka; for (const g of [202, 310]) { c.beginPath(); c.arc(g, 262, 18, 0, 7); c.fill(); }
    c.strokeStyle = R.marka; c.lineWidth = 28; c.lineCap = 'round'; c.beginPath(); c.moveTo(194, 310); c.quadraticCurveTo(256, 366, 318, 310); c.stroke();
    c.restore();
  }
  function yuvarlak(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function tik(c, x, y) { c.save(); c.strokeStyle = R.ok; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x + 11, y + 13); c.lineTo(x + 32, y - 10); c.stroke(); c.restore(); }

  // İlanın herkes için geçerli şartları (kişiye göre değil)
  function sartlar(i) {
    const l = [], k = (i.kadrolar || [])[0] || {};
    const min = (i.kadrolar || []).map(x => x.ogrenimMin).filter(Boolean);
    const sira = ['ilkokul', 'ortaokul', 'lise', 'onlisans', 'lisans', 'yukseklisans'];
    if (min.length) { const en = min.sort((a, b) => sira.indexOf(a) - sira.indexOf(b))[0]; l.push(`${SEV[en]} ve üstü mezunlar başvurabilir`); }
    if (i.yasAlt && i.yasUst) l.push(`${i.yasAlt}-${i.yasUst} yaş arası`); else if (i.yasUst) l.push(`En fazla ${i.yasUst} yaş`);
    if (k.cinsiyet && k.cinsiyet !== 'farketmez') l.push(k.cinsiyet === 'kadin' ? 'Kadın adaylar için' : 'Erkek adaylar için');
    const kp = i.kpss || {};
    if (kp.gerekli) l.push(`KPSS ${(kp.puanTurleri || []).map(p => String(p).replace(/^KPSS\s*/i, '')).join(', ')}${kp.tabanPuan ? ', taban puan ' + kp.tabanPuan : ''}`.replace(/KPSS ,/, 'KPSS,'));
    else if (i.sektor !== 'ozel' && kp.gerekli === false) l.push('KPSS şartı yok');
    if (g.Eslestir && g.Eslestir.cokIlli(i)) l.push(i.ikamet === 'yok' ? 'Birçok ilde, ikamet şartı yok' : i.ikamet === 'belirsiz' ? 'Birçok ilde kadro var' : 'Herkes yaşadığı ilden başvuruyor');
    else if (i.ikamet === 'ilce') l.push(`Yalnızca ${i.ilce || i.il} ikametliler`);
    else if (i.ikamet === 'il') l.push(`Yalnızca ${i.il} ikametliler`);
    else if (i.ikamet === 'yok') l.push('İkamet şartı yok');
    return l.slice(0, 4);
  }

  async function ciz(i) {
    try { await Promise.all([document.fonts.load(font(600, 40)), document.fonts.load(font(400, 30)), document.fonts.load(font(500, 30))]); } catch {}
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);

    // Üst şerit
    c.fillStyle = R.marka; c.fillRect(0, 0, W, 190);
    logo(c, KENAR, 55, 80);
    c.fillStyle = '#fff'; c.font = font(600, 42); c.textBaseline = 'middle'; c.fillText('Güzel İşim', KENAR + 104, 95);
    c.font = font(400, 28); c.fillStyle = '#c3cde0'; c.textAlign = 'right'; c.fillText(TUR[i.sektor === 'ozel' ? 'ozel' : i.tur] || 'İş ilanı', W - KENAR, 95); c.textAlign = 'left';

    let y = 270; c.textBaseline = 'alphabetic';
    // Kurum
    c.font = font(500, 32); c.fillStyle = R.ikincil;
    const kurum = i.sektor === 'ozel' ? 'Özel sektör, İŞKUR ilanı' : bas(i.kurum || '');
    for (const s of sar(c, kurum, W - KENAR * 2, 2)) { c.fillText(s, KENAR, y); y += 44; }
    // Başlık
    y += 40; c.font = font(600, 66); c.fillStyle = R.metin;
    for (const s of sar(c, i.baslik, W - KENAR * 2, 3)) { c.fillText(s, KENAR, y); y += 80; }

    // Bilgi kutuları
    y += 24;
    const gun = i.sonBasvuru ? Math.floor((new Date(i.sonBasvuru + 'T23:59:59+03:00') - Date.now()) / 864e5) : null;
    const tarih = i.sonBasvuru ? new Date(i.sonBasvuru + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : '';
    const kutular = [
      ['Çalışma yeri', g.Eslestir && g.Eslestir.cokIlli(i) ? 'Birçok il' : i.ilce ? `${i.ilce}, ${i.il}` : (i.il || 'Belirtilmemiş')],
      ['Son başvuru', tarih ? `${tarih}${gun != null && gun >= 0 ? ` (${gun ? gun + ' gün' : 'bugün'})` : ''}` : 'Belirtilmemiş'],
      ['Alınacak kişi', i.kadroSayisi ? `${i.kadroSayisi} kişi` : 'Belirtilmemiş'],
    ];
    if (i.ucret) kutular.push(['Ücret', i.ucret.yazi]);
    const tek = kutular.length === 3;
    const kh = 128, kw = (W - KENAR * 2 - 24) / 2;
    kutular.forEach(([a, b], n) => {
      const x = KENAR + (n % 2) * (kw + 24), yy = y + Math.floor(n / 2) * (kh + 20), w = n === 2 && tek ? W - KENAR * 2 : kw;
      c.fillStyle = R.zemin; yuvarlak(c, x, yy, w, kh, 22); c.fill();
      c.fillStyle = R.ikincil; c.font = font(400, 26); c.fillText(a, x + 28, yy + 48);
      c.fillStyle = R.metin; c.font = font(600, 34); c.fillText(sar(c, b, w - 56, 1)[0], x + 28, yy + 96);
    });
    y += kh * 2 + 20 + 64;

    // Kimler başvurabilir
    const ss = sartlar(i);
    if (ss.length) {
      c.fillStyle = R.metin; c.font = font(600, 34); c.fillText('Kimler başvurabilir', KENAR, y); y += 58;
      c.font = font(400, 32);
      for (const s of ss) { tik(c, KENAR, y - 10); c.fillStyle = '#2c3645'; c.fillText(sar(c, s, W - KENAR * 2 - 56, 1)[0], KENAR + 52, y); y += 52; }
    }

    // Alt bilgi
    c.fillStyle = R.cizgi; c.fillRect(KENAR, H - 170, W - KENAR * 2, 2);
    c.fillStyle = R.metin; c.font = font(600, 32); c.fillText('Sana uyan ilanları gör', KENAR, H - 105);
    c.fillStyle = R.ikincil; c.font = font(400, 28); c.fillText('barankaplan35.github.io/guzel-isim', KENAR, H - 62);
    c.fillStyle = R.ikincil; c.font = font(400, 22); c.textAlign = 'right';
    c.fillText(`Kaynak: ${i.kaynak || 'ilan.gov.tr'}`, W - KENAR, H - 105);
    c.fillText('Resmi ilan metni esastır', W - KENAR, H - 66); c.textAlign = 'left';
    return cv;
  }

  g.IlanKarti = { ciz };
})(window);
