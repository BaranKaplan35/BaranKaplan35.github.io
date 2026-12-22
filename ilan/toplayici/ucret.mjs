// İlan metninde yazan ücreti bulur. Yazmıyorsa null döner; tahmin etmez.
// Sonuç: { yazi: '34.750 TL + prim', enAz, enCok, donem: 'ay'|'gun', brut?, asgari?, ek?: ['yol 2.000 TL', ...] }
const kucult = s => s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase().replace(/[–—]/g, '-').replace(/[ \t\u00a0]+/g, ' ');
const SAYI = String.raw`(?:\d{1,3}(?:[.,]\d{3})+|\d{4,6}|\d{1,3}(?= ?(?:- ?\d{1,3} ?)?bin))(?:[.,]\d{2}(?!\d))?(?: ?bin)?`;
const PARA = String.raw` ?(?:tl|₺|lira|try)?`;
const deger = s => {
  const bin = /bin/.test(s); s = s.replace(/\s?bin/, '');
  s = s.replace(/^(\d{1,3}(?:[.,]\d{3})+|\d{4,6})[.,]\d{2}$/, '$1');   // kuruş
  return +s.replace(/[.,]/g, '') * (bin ? 1000 : 1);
};
const tl = n => n.toLocaleString('tr-TR') + ' TL';
const ARALIK = new RegExp(`(?<![\\d.,*x])(${SAYI})${PARA} ?(?:(-|/|ile|ila|ve) ?(${SAYI})${PARA})?(?![\\d%])`, 'g');
// Paranın maaş dışında bir şey olduğunu gösteren kelimeler
const BASKA = /(yol|ulaşım|yemek|multinet|sodexo|ticket|setcard|kart\S*|prim\S*|ikramiye|destek\S*|yardım\S*|çek\S*|abonman\S*|devamlılık|toplam\S*|bonus|avans|bayram|yakacak|erzak|mesai ücret\S*|sermaye|ciro\S*)[^\d\n]{0,18}$/;
const BASKA_SON = /^[^\n\d+,.;]{0,6}(yol|ulaşım|yemek|multinet|sodexo|ticket|setcard|market|kart|prim|ikramiye|destek|yardım|çek|devamlılık|erzak|bayram)/;

export function ucretBul(metin) {
  const t = kucult(metin).replace(/(\d)\s?\.\s?-\s?(?=tl|₺|\s|$)/g, '$1 ');
  let bul = null;
  for (const m of t.matchAll(ARALIK)) {
    const once = t.slice(Math.max(0, m.index - 70), m.index).split('\n').pop(), sonra = t.slice(m.index + m[0].length, m.index + m[0].length + 45).split('\n')[0];
    const para = /tl|₺|lira|try/.test(m[0]) || /^\s?(tl|₺|lira)/.test(sonra);
    let a = deger(m[1]), b = m[3] ? deger(m[3]) : null;
    if (b && /bin/.test(m[3]) && a < 1000) a *= 1000;                     // "60-90 bin"
    const gunluk = /(günlük|yevmiye\S*|gündelik)[^\n]{0,25}$/.test(once) || /^[^\n]{0,8}(günlük|yevmiye)/.test(sonra);
    if (gunluk ? a < 500 || a > 10000 : a < 15000 || a > 400000) continue;
    if (b && (b <= a || b > a * 6)) b = null;
    if (/(?<!\p{L})(iso|iatf|ts|en|fssc|as|ohsas|kanun\S*)[ /:]*$/u.test(once)) continue;          // "ISO 22000" ücret değildir
    const capa = /(?<!\p{L})(maaş|ücret|gelir|kazanç|yevmiye|net(?!\p{L}))\S*[^\n]{0,45}$/u.test(once), capaSon = /^[^\n+]{0,14}(maaş|ücret|gelir|net(?!\p{L}))/u.test(sonra);
    const bitisik = /(maaş|ücret)\p{L}* ?(ödemesi|aralığı|skalası)? ?[:=]* ?$/u.test(once) && !BASKA.test(once);
    if (!(capa || (capaSon && para) || (gunluk && para))) continue;
    if (!bitisik && (BASKA.test(once) || BASKA_SON.test(sonra))) continue;
    const brut = /brüt[^\d\n]{0,14}$/.test(once) || /^\s?(tl|₺)?\s?brüt/.test(sonra);
    const aday = { enAz: a, enCok: b || a, donem: gunluk ? 'gun' : 'ay', ...(brut ? { brut: 1 } : {}) };
    if (!bul || (bul.brut && !brut)) bul = aday;                          // net yazıyorsa net esas alınır
    if (!bul.brut) break;
  }
  const asgari = /asgari\s+ücret/.test(t);
  if (!bul && !asgari) return null;
  const ek = [];
  for (const [ad, re] of [['yol', 'yol|ulaşım'], ['yemek', 'yemek|multinet|sodexo|ticket|setcard|market kart']]) {
    const m = t.match(new RegExp(`(?:${re})[^\\d\\n+]{0,22}(\\d{1,2}[.,]\\d{3}|\\d{3,5}|\\d{1,2} ?bin) ?(?:[.,]00)? ?(?:tl|₺|lira)(?! ?\\(? ?günlük)`)) || t.match(new RegExp(`(\\d{1,2}[.,]\\d{3}|\\d{4,5}|\\d{1,2} ?bin) ?(?:tl|₺|lira)\\.? ?(?:${re})`));
    if (m) { const v = deger(m[1]); if (v >= 500 && v < 15000) ek.push(`${ad} ${tl(v)}`); }
  }
  if (/(maaş|ücret)\S*[^\n]{0,30}(\+|ve|,|artı)\s?(?:\S+\s){0,2}?(prim|ikramiye)/.test(t) || /prim\s?(\+|ve)\s?(maaş|asgari)/.test(t)) ek.push('prim');
  if (/(gelir|kazanç)/.test(t) && /prim/.test(t) && bul && !/(maaş|ücret)\S* ?[:=]? ?\d/.test(t) && !ek.includes('prim')) ek.push('prim dahil');
  let yazi;
  if (bul) yazi = (bul.donem === 'gun' ? 'Günlük ' : '') + (bul.enCok > bul.enAz ? `${bul.enAz.toLocaleString('tr-TR')} - ${tl(bul.enCok)}` : tl(bul.enAz)) + (bul.brut ? ' brüt' : '');
  else yazi = /asgari ücret\S* (?:\S+ ){0,2}?(üst|üzer|yüksek|fazla(?! mesai))/.test(t) ? 'Asgari ücretin üstünde' : 'Asgari ücret';
  return { yazi, ...(bul || { asgari: 1 }), ...(ek.length ? { ek } : {}) };
}
