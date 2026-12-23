// ÖSYM duyuruları: KPSS tercih / yerleştirme dönemlerini yakalar.
// Önce robots.txt'ye bakar; izin yoksa hiç okumaz.
const ANA = 'https://www.osym.gov.tr/';

async function izinVar(yol) {
  try {
    const r = await fetch(ANA + 'robots.txt', { headers: { 'User-Agent': 'ilan-takip (ogrenci projesi)' } });
    if (!r.ok) return true; // robots.txt yoksa kısıt yok sayılır
    let bizim = false; const yasak = [];
    for (const satir of (await r.text()).split(/\r?\n/)) {
      const [k, ...v] = satir.split(':'); const d = v.join(':').trim();
      if (/^user-agent$/i.test(k.trim())) bizim = d === '*';
      else if (bizim && /^disallow$/i.test(k.trim()) && d) yasak.push(d);
    }
    return !yasak.some(y => yol.startsWith(y));
  } catch { return false; }
}

// Kimlik adresin tamamından üretilir. Eskiden yalnızca son 40 harfi alınıyordu; "KPSS-2026/1 tercih" ile "KPSS-2026/2 tercih"
// aynı kimliğe düşüyor, ilkini kapatan ya da ilkinin bildirimini alan kişi ikincisini hiç görmüyordu.
export function kimlik(url) {
  const yol = new URL(url).pathname.replace(/^\/+|\/+$/g, '');
  let h = 2166136261; for (const c of yol) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return 'osym-' + yol.slice(0, 24) + '-' + h.toString(36);
}
/** Liste yeniden eskiye sıralı: tarihi yazmayan duyuruya kendinden sonraki ilk duyurunun tarihi verilir. */
export function tarihTamamla(l) {
  l.forEach((d, k) => { if (!d.yayim) { const s = l.slice(k + 1).find(x => x.yayim); if (s) d.yayim = s.yayim; } });
  return l;
}

export async function kpssDuyurular(page) {
  if (!(await izinVar('/'))) return { atlandi: 'robots.txt izin vermiyor', duyurular: [] };
  await page.goto(ANA, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(2500);
  const topla = () => page.$$eval('a[href]', as => as.map(a => ({ t: a.innerText.replace(/\s+/g, ' ').trim(), h: a.href })));
  let linkler = await topla();
  // Sayfa bazen bağlantıları geç getiriyor: hiç KPSS duyurusu görünmüyorsa biraz bekleyip bir kez daha aç
  if (!linkler.some(l => /KPSS/i.test(l.t))) { await page.waitForTimeout(8000); await page.goto(ANA, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(6000); linkler = await topla(); }
  const tum = linkler.find(l => /tüm duyurular|duyurular/i.test(l.t) && l.h.startsWith('https://www.osym.gov.tr'));
  if (tum) { try { await page.goto(tum.h, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(2000); linkler = linkler.concat(await topla()); } catch {} }
  const gorulen = new Set();
  return {
    duyurular: tarihTamamla(linkler
      .filter(l => /KPSS/i.test(l.t) && /tercih|yerleştirme|kılavuz|kadro|başvuru/i.test(l.t) && l.t.length < 200)
      .filter(l => !gorulen.has(l.h) && gorulen.add(l.h))
      .filter(l => { const y = (l.t.match(/20(\d\d)/) || [])[0]; return !y || +y >= new Date().getFullYear() - (new Date().getMonth() < 2 ? 1 : 0); })
      .slice(0, 12)
      .map(l => {
        const AY = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
        const ta = l.t.match(/(\d{1,2})\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+(\d{4})/i);
        const m = l.t.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/) || (ta && [0, ta[1], String(AY.indexOf(ta[2].toLocaleLowerCase('tr-TR')) + 1), ta[3]]);
        const tip = /tercih|yerleştirme yapmak/i.test(l.t) ? 'tercih' : /sonuç/i.test(l.t) ? 'sonuc' : /kılavuz|başvuru/i.test(l.t) ? 'sinav' : 'diger';
        const seviye = /ortaöğretim/i.test(l.t) ? 'lise' : /ön lisans/i.test(l.t) ? 'onlisans' : /lisans/i.test(l.t) ? 'lisans' : /ekpss|engelli/i.test(l.t) ? 'engelli' : null;
        return {
          id: kimlik(l.h), url: l.h, kaynak: 'ÖSYM', tur: 'kpss', sektor: 'kamu', duyuru: true,
          baslik: l.t.replace(/\d{1,2}\.\d{1,2}\.\d{4}/, '').replace(/^\d{1,2}\s+\S+\s+\d{4}\s*/, '').trim(), kurum: 'ÖSYM', il: null, tip, seviye,
          yayim: m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null,
          ozet: tip === 'tercih' ? 'Merkezi yerleştirme tercih dönemi: P94 (lise), P93 (ön lisans), P3 (lisans) kadroları. Tercih tarihlerini kaçırma.'
            : tip === 'sonuc' ? 'Merkezi yerleştirme sonuçları açıklandı.' : 'Sınav başvuru kılavuzu ve tarihleri.',
          kadrolar: [], kpss: { gerekli: true, puanTurleri: [], tabanPuan: null }, ekSartlar: [],
        };
      })),
  };
}
