// İlanda istenen belgeler: SRC, psikoteknik, MYK, ustalık, özel güvenlik kartı, hijyen, operatörlük ve İngilizce.
// "Tercih sebebi" olanlar ayrı döner; "aranmıyor", "şart değil" denenler hiç sayılmaz.
// Sonuç: { ister: ['src', 'psiko'], tercih: ['ing'] } ya da null
import { jetonla, tercih } from '../../okur/model.js';

const BELGEMI = /^(?:belge|sertif|kart|kiml)/;
const yakin = (t, i, n, re) => t.slice(i + 1, i + 1 + n).some(w => re.test(w));
const TUR = [
  ['src', (w, t, i) => (w === 'src' || w === 'srç') && !/^(?:kurs|eğit)/.test(t[i + 1] || '')],
  ['psiko', w => /^psik[oa]te[kc]?n/.test(w)],
  // "SRC mesleki yeterlilik belgesi" SRC'nin resmi adıdır, MYK sayılmaz
  ['myk', (w, t, i) => w === 'myk' || (w === 'mesleki' && /^yeterli/.test(t[i + 1] || '') && yakin(t, i, 4, /^(?:belge|sertif)/) && !t.slice(Math.max(0, i - 8), i + 5).includes('src'))],
  ['ustalik', (w, t, i) => /^(?:ustalık|kalfalık)$/.test(w) && yakin(t, i, 4, /^(?:belge|sertif)/)],
  ['guvenlik', (w, t, i) => (w === 'güvenlik' && yakin(t, i, 2, /^(?:kimli|kart|sertif)/)) || (w === 'silahsız' || w === 'silahlı') && yakin(t, i, 3, /^(?:kimli|kart|sertif)/)],
  ['hijyen', (w, t, i) => w === 'hijyen' && yakin(t, i, 2, BELGEMI)],
  ['operator', (w, t, i) => /^operatör/.test(w) && yakin(t, i, 1, /^(?:belge|sertif|ehliy)/)],
  ['ing', w => /^ingiliz?c/.test(w)],
];

export function belgeBul(baslik, metin) {
  const { t, a } = jetonla(baslik + '\n' + metin), ister = new Set(), ter = new Set();
  t.forEach((w, i) => {
    const b = TUR.find(([, f]) => f(w, t, i)); if (!b) return;
    // aynı cümlede hemen arkasından "aranmıyor / şart değil"
    for (let d = 1; d < 7 && i + d < t.length && a[i + d] !== 2; d++) {
      if (/^(?:yok|yoktur|aranma(?!k)|aranmı|gerekm(?!ek)|istenme)/.test(t[i + d]) || (/^(?:zorunlu|şart|mecbur|gerekli)/.test(t[i + d]) && /^değil/.test(t[i + d + 1] || ''))) return;
    }
    // "varsa MYK belgesi" tercih sayılır; "meslek lisesi mezunu ya da MYK belgesi olan" ise belge tek yol değildir
    const once = t.slice(Math.max(0, i - 3), i), varsa = once.includes('varsa') || t[i + 1] === 'varsa' || t[i + 2] === 'varsa';
    const secenek = ['myk', 'ustalik'].includes(b[0]) && once.some((w, k) => w === 'veya' || w === 'yada' || w === 'yahut' || (w === 'ya' && once[k + 1] === 'da')) && t.slice(Math.max(0, i - 14), i).some(w => /^(?:mezun|bölüm|lise)/.test(w));
    (varsa || tercih(t, a, i) ? ter : ister).add(secenek ? b[0] + 'v' : b[0]);
  });
  const ad = baslik.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
  if (/özel güvenlik görevli/.test(ad)) ister.add('guvenlik');   // bu iş kanunen kimlik kartı ister (5188)
  if (/ingilizce/.test(ad)) { ister.delete('ing'); ter.delete('ing'); }   // İngilizce öğretmeni ilanı
  for (const k of ['myk', 'ustalik']) if (ister.has(k)) { ister.delete(k + 'v'); ter.delete(k + 'v'); }
  if (ister.has('mykv')) ister.delete('ustalikv');
  ister.forEach(x => { ter.delete(x); ter.delete(x.replace(/v$/, '')); });
  if (ter.has('mykv')) { ter.delete('mykv'); ter.add('myk'); }
  if (ter.has('ustalikv')) { ter.delete('ustalikv'); ter.add('ustalik'); }
  if (!ister.size && !ter.size) return null;
  return { ...(ister.size ? { ister: [...ister] } : {}), ...(ter.size ? { tercih: [...ter] } : {}) };
}
