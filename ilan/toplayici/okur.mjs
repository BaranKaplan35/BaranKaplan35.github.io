// Küçük Okur: kendi eğittiğimiz model (../../okur/). İŞKUR özel sektör ilanının serbest metnini okuyup
// yaş, cinsiyet, ehliyet, askerlik, deneyim, vardiya, servis, yemek ve tatil bilgisini çıkarır.
import fs from 'node:fs/promises';
import { yukle } from '../../okur/model.js';
import { ucretBul } from './ucret.mjs';
import { iletisimBul } from './iletisim.mjs';
import { belgeBul } from './belge.mjs';

// Tam metni okunmuş ilanın işareti. Metinden yeni bir bilgi çıkarmaya başlayınca ya da model değişince artırılır:
// metni saklanan ilanlar hemen, saklanmayanlar birkaç çalışmada yeniden okunur.
export const TAM = 4;   // 2: iletişim bilgisi, 3: istenen belgeler, 4: Küçük Okur 3

const model = yukle(JSON.parse(await fs.readFile(new URL('../../okur/model.json', import.meta.url), 'utf8')));
// Yaş ya da cinsiyet ilanı tamamen elediği için model çok emin değilse sadece "kontrol et" denir.
const EMIN = { yas: 0.8, cinsiyet: 0.9 };
const ETIKET = [['servis', 'servis', 'var'], ['yemek', 'yemek', 'var'], ['vardiya', 'tekvardiya', 'yok'], ['vardiya', 'vardiya', 'var'], ['deneyim', 'deneyimsiz', 'gerekmez'], ['tatil', 'haftasonu', 'haftasonu']];

/** İlan sayfasının metninden modelin okuyacağı kısım (eğitimdekiyle aynı biçimde) */
export function govde(sayfa) {
  const m = sayfa.match(/(?:İş Tanımı|Genel Hususlar ve Özel Şartlar)\s*\n([\s\S]*?)\n\s*Meslek Bilgileri/);
  return (m ? m[1] : '').replace(/TALEBE BAŞVURACAK ADAYLARIN DİKKATİNE:[\s\S]*?(?:\n11\)[^\n]*\n|$)/, '')
    .replace(/[ \t\u00a0]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim().slice(0, 5000).replace(/Nitelik ve Beceriler/g, 'Nitelik: ');
}

/** İlanın alanlarını modelin okuduğuyla günceller. tamMetin yoksa kayıtlı kısa metni okur. */
export function oku(i, tamMetin) {
  const metin = i.baslik + '\n' + (tamMetin || [i.ozet, i.nitelik && 'Nitelik: ' + i.nitelik].filter(Boolean).join('\n'));
  const { sonuc: r, kanit: k } = model(metin), kucuk = metin.toLocaleLowerCase('tr-TR');
  const s = {};
  // emniyet: "30-45 arası" yazıp da model aralığın tek ucunu gördüyse diğer ucunu metinden tamamla
  const uc = d => { const m = kucuk.match(new RegExp(d)); return m ? +m[1] : 0; };
  if (r.yas_ust && !r.yas_alt) { const a = uc(`(?<!\\d)(\\d{2})\\s*(?:[-–/]|ile|ila)\\s*${r.yas_ust}(?!\\d)`); if (a >= 15 && a < r.yas_ust) r.yas_alt = a; }
  else if (r.yas_alt && !r.yas_ust) { const b = uc(`(?<!\\d)${r.yas_alt}\\s*(?:[-–/]|ile|ila)\\s*(\\d{2})(?!\\d)`); if (b > r.yas_alt && b <= 70) r.yas_ust = b; }
  const yasEmin = Math.min(k.yas_alt ? k.yas_alt.emin : 1, k.yas_ust ? k.yas_ust.emin : 1);
  i.yasAlt = i.yasUst = null;
  if ((r.yas_alt || r.yas_ust) && /yaş|doğum/.test(kucuk)) {   // "24-48 saat vardiya" yaş değildir
    if (yasEmin >= EMIN.yas && !(r.yas_alt && r.yas_ust && r.yas_alt > r.yas_ust)) { i.yasAlt = r.yas_alt; i.yasUst = r.yas_ust; }
    else s.yas = [r.yas_alt, r.yas_ust];
  }
  // emniyet: model hiç yaş bulmadıysa ama "Yaş: 30-45" ya da "18-35 yaş arası" açıkça yazıyorsa "kontrol et" olsun
  if (!r.yas_alt && !r.yas_ust) {
    const m = kucuk.match(/(?:^|\n)[^\p{L}\d\n]*yaş\s*(?:aralığı|sınırı|grubu)?\s*[:=]?\s*(\d{2})\s*[-–]\s*(\d{2})(?!\d)/u) || kucuk.match(/(?<!terci[^\n]{0,30})(?<!\d)(\d{2})\s*[-–]\s*(\d{2})\s*yaş\S*\s*(?:arası|aralığı|grubu)/);
    if (m && +m[1] >= 15 && +m[2] <= 70 && +m[1] < +m[2]) s.yas = [+m[1], +m[2]];
  }
  const eminC = r.cinsiyet && k.cinsiyet.emin >= EMIN.cinsiyet;
  i.kadrolar.forEach(x => { x.cinsiyet = eminC ? r.cinsiyet : 'farketmez'; });
  if (r.cinsiyet && !eminC) s.cinsiyet = r.cinsiyet;
  if (!r.cinsiyet) {   // emniyet: model kaçırsa da "bayan personel alınacaktır" gibi açık ifadeler "kontrol et" olur
    const c = [...kucuk.matchAll(/(tercihen\s+(?:\S+\s+)?)?(?<![\p{L}])(erkek|bay|kadın|bayan)\s+(?:personel|eleman|çalışan|takım|işçi|arkadaş)(?!\S*\s*(?:için|kuaför|giyim))/gu)].filter(m => !m[1]).map(m => /erkek|^bay$/.test(m[2]) ? 'erkek' : 'kadin');
    const tek = kucuk.match(/\n[^\p{L}\n]*(?:cinsiyet\s*:\s*)?(erkek|bay|kadın|bayan)(?: adaylar?)?[^\p{L}\n]*(?=\n|$)/u);   // tek başına "Erkek" satırı
    if (tek) c.push(/erkek|^bay$/.test(tek[1]) ? 'erkek' : 'kadin');
    if (c.length && new Set(c).size === 1 && !/(kadın|bayan)\W{1,4}(ve|veya|ya da)?\W{0,3}(erkek|bay)(?!an)|(erkek|bay)\W{1,4}(ve|veya|ya da)?\W{0,3}(kadın|bayan)/.test(kucuk)) s.cinsiyet = c[0];
  }
  if (r.ehliyet) s.ehliyet = r.ehliyet;
  else {   // emniyet: tek başına "Ehliyet: B" satırı
    const m = kucuk.match(/(?:^|\n)[^\p{L}\d\n]*(?:ehliyet|sürücü belgesi)\s*(?:sınıfı)?\s*[:=]\s*(a1|a2|b1|be|ce|de|[a-g])(?:\s*sınıfı)?\s*(?=\n|$|[.,;])/u);
    if (m) s.ehliyet = [m[1].toLocaleUpperCase('en-US')];
  }
  if (r.askerlik) s.askerlik = 1;
  if (r.deneyim) s.deneyim = r.deneyim;
  if (r.deneyim_yil && r.deneyim !== 'gerekmez') s.yil = r.deneyim_yil;
  const b = belgeBul(i.baslik, metin.slice(i.baslik.length + 1));
  if (b && b.ister) s.belge = b.ister;
  if (b && b.tercih) s.arti = b.tercih;
  if (/vardiyasız/.test(kucuk) && !/vardiyalı/.test(kucuk)) r.vardiya = 'yok';   // emniyet: "İş vardiyasızdır"
  i.sart = s;
  i.et = ETIKET.filter(([alan, , deger]) => r[alan] === deger).map(e => e[1]);
  const u = ucretBul(metin);
  if (u) i.ucret = u; else delete i.ucret;
  const c = iletisimBul(metin);
  if (c) i.ilet = c; else if (tamMetin) delete i.ilet;
  if (tamMetin) i.tam = TAM;
  return i;
}
