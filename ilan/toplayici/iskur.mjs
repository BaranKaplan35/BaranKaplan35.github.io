// İŞKUR e-Şube açık iş ilanları: herkese açık arama sayfası, normal bir ziyaretçi gibi kullanılır.
// Kamu ilanları tüm Türkiye için, özel sektör ilanları seçilen iller için okunur.
import { ucretBul } from './ucret.mjs';
const ARA = 'https://esube.iskur.gov.tr/Istihdam/AcikIsIlanAra.aspx';
const DETAY = (no, tur) => `https://esube.iskur.gov.tr/Istihdam/AcikIsIlanDetay.aspx?uiID=${no}&isyeriTuru=${encodeURIComponent(tur)}`;
const wait = ms => new Promise(r => setTimeout(r, ms));

const OGR = [
  [/okur yazar olmayan|okur yazar|ilkokul/i, 'ilkokul'],
  [/ilköğretim|ortaokul/i, 'ortaokul'],
  [/ortaöğretim|lise/i, 'lise'],
  [/önlisans|ön lisans/i, 'onlisans'],
  [/yüksek lisans|doktora/i, 'yukseklisans'],
  [/lisans/i, 'lisans'],
];
const ogr = s => { if (!s || !s.trim()) return null; for (const [re, v] of OGR) if (re.test(s)) return v; return null; };
const trDate = s => { const m = s && s.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };
const bas = s => s ? s.toLocaleLowerCase('tr-TR').replace(/(^|\s)\S/g, c => c.toLocaleUpperCase('tr-TR')) : s;

/** İŞKUR deneyimi "1 Yıl  3" (+ alt satırda "Ay") ya da "Yıl  5" gibi gelir: yıl ve ay olarak yaz. */
export function deneyimMetni(d) {
  const m = (d || '').match(/(\d+)?\s*Yıl[\s\u00a0]*(\d+)?/i);
  if (!m) return /\d/.test(d || '') ? d.trim() : '';
  const y = +m[1] || 0, a = +m[2] || 0;
  return [y ? y + ' yıl' : '', a ? a + ' ay' : ''].filter(Boolean).join(' ');
}

// İŞKUR'un sitesi bazen saatlerce "The service is unavailable" (503) veriyor ya da hiç açılmıyor.
// Hemen pes etme: aralarda bekleyerek birkaç kez daha dene (toplam en fazla ~20 dakika).
const BEKLE = (process.env.ISKUR_BEKLE || '60,180,360,540').split(',').map(s => +s * 1000);
// İşin tamamının bitmesi gereken an (topla.mjs koyar). Bundan sonraya sarkacak bekleme yapılmaz, eldekiyle yetinilir.
export const sinir = { son: Infinity };
export async function ac(page, url, secici) {
  for (let i = 0; ; i++) {
    try {
      const r = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      if (r && r.status() >= 500) throw new Error('İŞKUR sitesi kapalı (HTTP ' + r.status() + ')');
      await page.waitForSelector(secici, { timeout: 30000 });
      return i;
    } catch (e) {
      if (i >= BEKLE.length || Date.now() + BEKLE[i] > sinir.son) throw e;
      console.log(`İŞKUR açılmadı (${String(e).slice(0, 80)}), ${BEKLE[i] / 1000} sn sonra ${i + 2}. deneme`);
      await wait(BEKLE[i]);
    }
  }
}

/** Liste yarıda kesildiyse listede görünmeyen eski ilanlar kapanmış sayılmaz: süresi dolmamış olanları geri ver.
 *  satir.yarim 'kesin': arada boş/hata sayfası geldi. 'belki': son sayfa görülmeden bitti, %10'dan çok eksikse say.
 *  Hiç işaret yoksa ancak yarısından kısa gelirse şüphelen. */
export function korunacak(eskiler, satir, bugun) {
  const sinir = { kesin: Infinity, belki: 0.9 }[satir.yarim] || 0.5;
  if ((eskiler.length < 30 && satir.yarim !== 'kesin') || satir.length >= eskiler.length * sinir) return [];   // az ilanda oran bir şey söylemez
  const gorulen = new Set(satir.map(r => 'iskur-' + r.no));
  return eskiler.filter(i => !gorulen.has(i.id) && (!i.sonBasvuru || i.sonBasvuru >= bugun));
}

/** Listeyi al. Site yavaşken arama formu yarıda kalabiliyor: hiç ilan gelmediyse bir süre bekleyip baştan dene. */
export async function listele(page, ayar) {
  for (let i = 0; ; i++) {
    try { return await tekListele(page, ayar); }
    catch (e) {
      const ms = [60000, 180000][i];
      if (!ms || Date.now() + ms > sinir.son) throw e;
      console.log(`Liste alınamadı (${String(e).slice(0, 120)}), ${ms / 1000} sn sonra ${i + 2}. deneme`);
      await wait(+(process.env.SAYFA_BEKLE || ms));
    }
  }
}

/** Arama sayfasında işyeri türü ve il seçip tüm sayfaları gezer. */
async function tekListele(page, { kamu, il = null, maxSayfa = 120 }) {
  await ac(page, ARA, '#ctl04_ctlIl');
  const radio = kamu ? '#ctl04_kamuRadio' : '#ctl04_ozelSektorRadio';
  if (!(await page.isChecked(radio))) {
    await page.click(radio);
    await page.waitForLoadState('networkidle').catch(() => {});
    await wait(1500);
  }
  if (il) {
    await page.selectOption('#ctl04_ctlIl', { label: il.toLocaleUpperCase('tr-TR') }, { force: true, timeout: 60000 });
    await wait(1500);
  }
  await Promise.all([
    page.waitForNavigation({ timeout: 60000 }).catch(() => {}),
    page.click('a[href*="CommandItem_Search"]', { force: true, timeout: 20000 }).catch(async e => {
      // görünmüyorsa sayfanın kendi arama fonksiyonunu çağır (Ara düğmesine basmakla aynı)
      await page.evaluate(() => window.__doPostBack('ctl04$ctlAcikIsPageCommand$CommandItem_Search', ''));
    }),
  ]);
  const hepsi = new Map();
  let yarim = 'belki', bosDeneme = 0;   // son sayfa düzgün görülürse false olur
  for (let s = 0; s < maxSayfa; s++) {
    if (Date.now() > sinir.son && hepsi.size) { yarim = 'kesin'; break; }   // süre doldu: eldekiyle yetin, kapananları silme
    await page.waitForSelector('a[id*="_flag_"]', { timeout: 20000 }).catch(() => {});
    const satirlar = await page.$$eval('a[id*="_flag_"]', as => as.map(a => {
      const tr = a.closest('tr');
      const q = suf => (tr.querySelector(`[id$="${suf}"]`) || {}).innerText || '';
      // İŞKUR Aralık 2026'dan beri ilan adresinde numara değil şifreli bir kod kullanıyor; adresi bağlantının kendisinden al
      const pm = (a.getAttribute('onclick') || '').match(/PopupJobDetails\('([^']+)'\s*,\s*'([^']*)'/);
      return {
        no: a.id.split('_flag_')[1], unvan: a.innerText.trim(),
        link: pm ? location.origin + pm[1] + '&isyeriTuru=' + encodeURIComponent(pm[2]) : null,
        isveren: q('ctlIsverenDL'), tur: q('ctlIsverenTurDL'), periyot: q('ctlCalismaPeriyotDL'), sekil: q('ctlCalismaSekliDL'),
        sayi: q('Label9'), yer: q('ctlCalismaYeriDL'), son: q('ctlSonBasvuruTarihi'),
      };
    })).catch(() => []);   // sayfa o sırada yeniden yükleniyorsa boş say, aşağıda tekrar istenir
    let yeni = 0;
    for (const r of satirlar) if (!hepsi.has(r.no)) { hepsi.set(r.no, r); yeni++; }
    const sonraki = await page.$('#ctl04_ctlDataPagerDetay_btnNext');
    if (satirlar.length && (satirlar.length < 15 || !sonraki)) { yarim = false; break; }   // gerçek son sayfa
    if (!satirlar.length && hepsi.size && bosDeneme < 3) {   // liste ortasında boş/hata sayfası: bekle, aynı sayfayı yeniden iste
      await wait(+(process.env.SAYFA_BEKLE || 15000) * ++bosDeneme);
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
      s--; continue;
    }
    if (!satirlar.length) { yarim = 'kesin'; break; }
    if (!yeni) break;
    bosDeneme = 0;
    await Promise.all([page.waitForNavigation({ timeout: 60000 }).catch(() => {}), sonraki.click({ force: true })]);
    await wait(1200);
  }
  if (!hepsi.size) throw new Error('İŞKUR listesi boş geldi: ' + (await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300))));
  const liste = [...hepsi.values()];
  liste.yarim = yarim;
  return liste;
}

/** Liste satırını ve detay sayfasını uygulamanın ilan yapısına çevirir. */
/** Detay sayfası henüz açılmadan, sadece liste satırından kısa kayıt (sonraki çalışmada tamamlanır). */
export function satirdan(r, kamu) {
  const ym = r.yer.match(/Çalışma Yeri:\s*([^/)]+)\/\s*([^)]+)\)/);
  const sayi = parseInt(r.sayi) || null;
  return {
    id: 'iskur-' + r.no, url: r.link || DETAY(r.no, kamu ? 'Kamu' : 'Özel'), kaynak: 'İŞKUR', ilanNo: r.no, kurum: kamu ? r.isveren : null,
    baslik: r.unvan, il: ym ? bas(ym[1].trim()) : null, ilce: ym ? bas(ym[2].trim()) : null,
    tur: kamu ? 'isci' : 'ozel', sektor: kamu ? 'kamu' : 'ozel', calisma: [r.periyot, r.sekil].filter(Boolean).join(' / '),
    kadroSayisi: sayi, kadrolar: [{ unvan: r.unvan, sayi, ogrenimMin: null, ogrenimMax: null, bolum: null, cinsiyet: 'farketmez' }],
    kpss: { gerekli: false, puanTurleri: [], tabanPuan: null }, ikamet: 'belirsiz', basvuruYolu: 'İŞKUR', sonBasvuru: trDate(r.son),
    ozet: `${r.unvan}, ${ym ? bas(ym[2].trim()) : ''}. Ayrıntılar İŞKUR ilanında.`, ekSartlar: [], eksik: true,
  };
}

export async function detay(page, r, kamu) {
  const url = r.link || DETAY(r.no, kamu ? 'Kamu' : 'Özel');
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => /Öğrenim|Meslek Bilgileri/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
  const text = await page.evaluate(() => document.body.innerText);
  const al = (re) => { const m = text.match(re); return m ? m[1].trim() : ''; };
  const min = ogr(al(/En Az Öğrenim Seviyesi\s*:\s*([^\n]*)/));
  const max = ogr(al(/En Fazla Öğrenim Seviyesi\s*:\s*([^\n]*)/));
  const grup = al(/geçerli\s+"([^"]+)"\s+belgesi/i) || null;
  const deneyim = al(/Meslek\s+Deneyim\s*\n[^\t\n]+\t\s*([^\n]*)/);
  // Serbest metin: iş tanımı / özel şartlar (İŞKUR'un standart maddeleri hariç)
  let serbest = al(/(?:İş Tanımı|Genel Hususlar ve Özel Şartlar)\s*\n([\s\S]*?)\n\s*Nitelik ve Beceriler/);
  serbest = serbest.replace(/TALEBE BAŞVURACAK ADAYLARIN DİKKATİNE:[\s\S]*?(?:\n11\)[^\n]*\n|$)/, '').replace(/\n{2,}/g, '\n').trim();
  const nitelik = al(/Nitelik ve Beceriler\s*\n([\s\S]*?)\n\s*Meslek Bilgileri/).trim();
  const buyuk = serbest.toLocaleUpperCase('tr-TR');
  const kadin = /\b(BAYAN|KADIN|KIZ)\b/.test(buyuk), erkek = /\bERKEK\b|\bBAY\b/.test(buyuk);
  const yas = buyuk.match(/(\d{2})\s*[-–]\s*(\d{2})\s*YAŞ/);
  const ym = r.yer.match(/Çalışma Yeri:\s*([^/)]+)\/\s*([^)]+)\)/);
  const il = ym ? bas(ym[1].trim()) : null, ilce = ym ? bas(ym[2].trim()) : null;
  const kapsam = /İlçe Geneli/i.test(r.yer) ? 'ilce' : /İl Geneli/i.test(r.yer) ? 'il' : /Bölge/i.test(r.yer) ? 'il' : 'yok';
  const sayi = parseInt(r.sayi) || null;
  const ek = [];
  const dn = deneyimMetni(deneyim);
  if (dn) ek.push(`${r.unvan} alanında ${dn} deneyim`);
  if (grup) ek.push(`Sadece "${grup}" belgesi olanlar başvurabilir`);
  const mulakat = serbest.match(/[^\n]*(MÜLAKAT|SINAV|KURA)[^\n]*/i);
  if (mulakat && kamu) ek.push(bas(mulakat[0]).slice(0, 140));
  return {
    id: 'iskur-' + r.no, url, kaynak: 'İŞKUR', ilanNo: r.no,
    kurum: kamu ? r.isveren : null,
    baslik: kamu ? `${bas(r.isveren)} · ${r.unvan}` : r.unvan,
    il, ilce, tur: kamu ? 'isci' : 'ozel', sektor: kamu ? 'kamu' : 'ozel',
    calisma: [r.periyot, r.sekil].filter(Boolean).join(' / '),
    kadroSayisi: sayi,
    kadrolar: [{ unvan: r.unvan, sayi, ogrenimMin: min || 'ilkokul', ogrenimMax: max, bolum: null, cinsiyet: kadin && !erkek ? 'kadin' : erkek && !kadin ? 'erkek' : 'farketmez' }],
    kpss: { gerekli: false, puanTurleri: [], tabanPuan: null },
    yasAlt: yas ? +yas[1] : null, yasUst: yas ? +yas[2] : null,
    ikamet: kamu ? kapsam : 'belirsiz', ozelGrup: grup ? grup.toLocaleLowerCase('tr-TR') : null,
    basvuruYolu: 'İŞKUR', sonBasvuru: trDate(r.son),
    ozet: kamu
      ? `${bas(r.isveren)}, ${ilce || il} için ${sayi || ''} ${r.unvan} alacak (${kapsam === 'ilce' ? 'sadece ilçede oturanlar' : kapsam === 'il' ? 'sadece ilde oturanlar' : 'ikamet şartı yok'}). Başvuru İŞKUR e-Şube'den, kura ile.`
      : (serbest.split('\n').filter(s => s.trim()).slice(0, 4).join(' ').slice(0, 320) || `${ilce} bölgesinde ${r.unvan}.`),
    ekSartlar: ek, nitelik: nitelik && nitelik.length > 2 ? nitelik.slice(0, 200) : null,
    ...(kamu ? (ucretBul(serbest) ? { ucret: ucretBul(serbest) } : {}) : { sayfa: text }),   // Küçük Okur tam metni okusun diye; kaydedilmeden önce silinir (topla.mjs)
  };
}

/** Kurum adındaki ayırt edici kelimeler: "TÜRKİYE PETROLLERİ A.O. GENEL MÜDÜRLÜĞÜ" → petrolleri */
const GENEL_KELIME = /^(t|c|a|o|ş|ao|aş|tc|ve|ile|türkiye|genel|merkez|il|ilçe|bölge|bakanlı\S*|başkanlı\S*|müdürlü\S*|rektörlü\S*|belediye\S*|kurum\S*|işletme\S*|kasaba\S*|dosya\S*|anonim|şirket\S*|ortaklı\S*|personel|cumhurbaşkanlı\S*)$/;
const sade = s => (s || '').toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşüâîû0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const kurumKelime = s => sade(s).split(' ').filter(w => w && !GENEL_KELIME.test(w));
/** İŞKUR kamu ilanı ilan.gov.tr'de zaten var mı? (aynı kurum + aynı unvan). Liste satırındaki bilgi yeter. */
export function ayniMi(iskur, ilan) {
  const a = kurumKelime(iskur.kurum), b = kurumKelime(ilan.kurum);
  if (!a.length || !b.length) return false;
  const [kisa, uzun] = a.length <= b.length ? [a, b] : [b, a];
  if (!kisa.every(w => uzun.includes(w))) return false;   // "Türkiye Su Enstitüsü" ile "Türkiye Petrolleri" karışmasın
  const u = sade(iskur.kadrolar[0].unvan);
  return (ilan.kadrolar || []).some(k => sade(k.unvan).includes(u.split(' ')[0]) || u.includes(sade(k.unvan).split(' ')[0]));
}

/** Büyük bir kamu alımının İŞKUR'daki tek satırı: hangi il, ilçe, unvan, kaç kişi */
export function yer(r, kisa) {
  const ik = /İlçe Geneli/i.test(r.yer) ? 'ilce' : /İl Geneli|Bölge/i.test(r.yer) ? 'il' : null;
  return { il: kisa.il, ...(kisa.ilce ? { ilce: kisa.ilce } : {}), unvan: r.unvan, ...(kisa.kadroSayisi ? { sayi: kisa.kadroSayisi } : {}), ...(ik ? { ik } : {}), url: kisa.url };
}

/** TYP (Toplum Yararına Program) başvuruları. Tablo başlıklarına göre okunur (sütun sırası değişse de bozulmaz). */
export async function typ(page, il = null) {
  await ac(page, 'https://esube.iskur.gov.tr/Typ/TypArama.aspx', '#ctl05_ctlAraIl');
  if (il) { await page.selectOption('#ctl05_ctlAraIl', { label: il.toLocaleUpperCase('tr-TR') }); await wait(1500); }
  await Promise.all([
    page.waitForNavigation({ timeout: 60000 }).catch(() => {}),
    page.click('#ctl05_ctlCommandTypKayit_CommandItem_Search', { force: true }),
  ]);
  await wait(1500);
  const satirlar = await page.$$eval('#ctl05_grvTypListe tr', trs => {
    const bas = [...trs[0].querySelectorAll('th,td')].map(c => c.innerText.trim());
    return trs.slice(1).map(tr => Object.fromEntries([...tr.querySelectorAll('td')].map((td, i) => [bas[i] || 'k' + i, td.innerText.trim()])));
  }).catch(() => []);
  const bul = (r, re) => { const k = Object.keys(r).find(k => re.test(k)); return k ? r[k] : ''; };
  return satirlar.filter(r => Object.keys(r).length > 2).map(r => {
    const no = bul(r, /numara|no/i) || Object.values(r).join('|').slice(0, 40);
    const ilAd = bas(bul(r, /(^|\s)il$|başvuru yapılacak il\b|^il\b/i) || il || '');
    const ilce = bas(bul(r, /ilçe/i)) || null;
    const alan = bul(r, /uygulama alan|alan/i) || 'Toplum Yararına Program';
    return {
      id: 'typ-' + no.replace(/\W+/g, ''), url: 'https://esube.iskur.gov.tr/Typ/TypArama.aspx', kaynak: 'İŞKUR TYP', ilanNo: no,
      kurum: bul(r, /işveren|kurum|yüklenici/i) || null,
      baslik: `TYP · ${alan}`, il: ilAd || null, ilce, tur: 'typ', sektor: 'kamu',
      kadroSayisi: parseInt(bul(r, /kişi|sayı|kontenjan|katılımcı/i)) || null,
      kadrolar: [{ unvan: alan, sayi: parseInt(bul(r, /kişi|sayı|kontenjan|katılımcı/i)) || null, ogrenimMin: 'ilkokul', ogrenimMax: null, bolum: null, cinsiyet: 'farketmez' }],
      kpss: { gerekli: false, puanTurleri: [], tabanPuan: null }, ikamet: ilce ? 'ilce' : 'il', basvuruYolu: 'İŞKUR',
      basvuruBaslangic: trDate(bul(r, /başvuru başlangıç/i)), sonBasvuru: trDate(bul(r, /başvuru bitiş/i)),
      ozet: `İŞKUR Toplum Yararına Program: ${alan}${ilce ? ', ' + ilce : ''}. Program süresi ${bul(r, /typ başlangıç/i) || '?'} – ${bul(r, /typ bitiş/i) || '?'}. Başvuru e-Şube'den, kura ile.`,
      ekSartlar: [], ham: r,
    };
  });
}
